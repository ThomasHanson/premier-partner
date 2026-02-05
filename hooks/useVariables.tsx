import { useState, useEffect, useCallback } from 'react';
import { Storage } from '@/lib/storage';
import { v4 as uuidv4 } from 'uuid';
import type { AppVariable } from '@/types/variables';
import { getDefaultBundledVariables, getFormattedPhoneVariables, generateBundledVariableId } from '@/config/variableRegistry';

const storage = new Storage({
  area: 'local',
});

const USER_VARIABLES_STORAGE_KEY = 'userDefinedVariables';
const BUNDLED_VARIABLES_STORAGE_KEY = 'bundledVariableSettings';

/**
 * Checks for a circular dependency starting from a target variable.
 * This is crucial to prevent infinite loops during variable processing.
 */
const checkForCircularDependency = (
  targetVariableId: string,
  newDependencyId: string | null,
  allVariables: AppVariable[]
): boolean => {
  if (!newDependencyId) {
    return false;
  }

  const variableMap = new Map(allVariables.map(v => [v.id, v]));
  let currentIdInChain = newDependencyId;

  for (let i = 0; i <= allVariables.length; i++) {
    if (currentIdInChain === targetVariableId) {
      return true; // Cycle detected
    }

    const nextVarInChain = variableMap.get(currentIdInChain);
    
    const nextDependency = nextVarInChain?.dependsOn || (nextVarInChain?.type === 'formatted' ? nextVarInChain.sourceVariableId : null);
    if (!nextVarInChain || !nextDependency) {
      return false; // No more dependencies in the chain
    }

    currentIdInChain = nextDependency;
  }

  return false; // No cycle found
};

export const useVariables = () => {
  const [allVariables, setAllVariables] = useState<AppVariable[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadVariables = useCallback(async () => {
    // This function is now the single source of truth for loading data into state.
    setError(null);
    try {
      // Load base bundled variables first
      const bundledDefinitions = getDefaultBundledVariables();
      const bundledSettings: Record<string, Partial<AppVariable>> = (await storage.get(BUNDLED_VARIABLES_STORAGE_KEY)) || {};

      const bundledVariables: AppVariable[] = bundledDefinitions.map(def => {
        const varId = generateBundledVariableId(def.name);
        const userSettings = bundledSettings[varId] || {};

        return {
          ...def,
          ...userSettings,
          id: varId,
          lastModified: userSettings.lastModified || new Date().toISOString(),
        };
      });

      // Load formatted phone variables (which depend on base variables)
      const formattedPhoneDefinitions = getFormattedPhoneVariables();
      const formattedPhoneVariables: AppVariable[] = formattedPhoneDefinitions.map(def => {
        const varId = generateBundledVariableId(def.name);
        const userSettings = bundledSettings[varId] || {};

        return {
          ...def,
          ...userSettings,
          id: varId,
          lastModified: userSettings.lastModified || new Date().toISOString(),
        };
      });

      // Load user-defined variables
      const storedVariables: AppVariable[] = (await storage.get(USER_VARIABLES_STORAGE_KEY)) || [];
      const userVariables = storedVariables.map(v => ({
        ...{ isEnabled: true }, // Default isEnabled if not present
        ...v,
        id: v.id || uuidv4(),
        lastModified: v.lastModified || new Date().toISOString(),
      }));

      // Combine and sort
      const allVars = [...bundledVariables, ...formattedPhoneVariables, ...userVariables].sort((a, b) => a.name.localeCompare(b.name));

      setAllVariables(allVars);
    } catch (e) {
      console.error('Failed to load variables:', e);
      setError('Failed to load variables.');
      setAllVariables([]);
    } finally {
      // Always turn off the loading state after an attempt to load.
      setLoading(false);
    }
  }, []);

  // ✨ FIX: This useEffect now loads data on mount AND watches for any changes in storage.
  useEffect(() => {
    // Set initial loading state to true
    setLoading(true);
    loadVariables();

    const storageWatcher = () => {
      console.log(`[useVariables] Storage change detected. Reloading...`);
      loadVariables();
    };

    // Set up watchers for both bundled and user variables
    storage.watch({
      [USER_VARIABLES_STORAGE_KEY]: storageWatcher,
      [BUNDLED_VARIABLES_STORAGE_KEY]: storageWatcher
    });

    // Return a cleanup function to remove the watcher when the component unmounts.
    return () => {
      storage.unwatch({
        [USER_VARIABLES_STORAGE_KEY]: storageWatcher,
        [BUNDLED_VARIABLES_STORAGE_KEY]: storageWatcher
      });
    };
  }, [loadVariables]);

  // The save function is now internal and doesn't need to be exported.
  const saveVariablesToStorage = async (variablesToSave: AppVariable[]) => {
    try {
      await storage.set(USER_VARIABLES_STORAGE_KEY, variablesToSave);
    } catch (e) {
      console.error('Failed to save variables to storage:', e);
      setError('Failed to save variables to storage.');
      throw e;
    }
  };

  // ✨ FIX: All CRUD functions now fetch the latest data from storage first
  // to prevent race conditions, and they no longer set state directly.
  // The storage.watch listener will handle all state updates.
  const addVariable = useCallback(async (variableData: Omit<AppVariable, 'id' | 'lastModified'>) => {
    const currentVariables = await storage.get<AppVariable[]>(USER_VARIABLES_STORAGE_KEY) || [];
    const tempId = uuidv4();
    const dependency = variableData.dependsOn || (variableData.type === 'formatted' ? variableData.sourceVariableId : null);
    
    if (checkForCircularDependency(tempId, dependency, currentVariables)) {
      throw new Error("Circular dependency detected. A variable cannot depend on a step that also depends on it.");
    }

    const newVariable: AppVariable = {
      ...variableData,
      id: tempId,
      isEnabled: variableData.isEnabled === undefined ? true : variableData.isEnabled,
      lastModified: new Date().toISOString(),
    };
    
    await saveVariablesToStorage([...currentVariables, newVariable]);
    return newVariable;
  }, []);

  const updateVariable = useCallback(async (variableId: string, updates: Partial<Omit<AppVariable, 'id' | 'lastModified'>>) => {
    const currentVariables = await storage.get<AppVariable[]>(USER_VARIABLES_STORAGE_KEY) || [];
    const updatedSimulatedList = currentVariables.map(v => v.id === variableId ? { ...v, ...updates } : v);
    const updatedVariable = updatedSimulatedList.find(v => v.id === variableId);
    
    if (!updatedVariable) {
        throw new Error("Variable to update not found.");
    }

    const dependency = updatedVariable.dependsOn || (updatedVariable.type === 'formatted' ? updatedVariable.sourceVariableId : null);

    if (checkForCircularDependency(variableId, dependency, updatedSimulatedList)) {
      throw new Error("Circular dependency detected. This change would create an infinite loop.");
    }

    const updatedVariables = currentVariables.map(variable =>
      variable.id === variableId
        ? { ...variable, ...updates, lastModified: new Date().toISOString() }
        : variable
    );
    
    await saveVariablesToStorage(updatedVariables);
  }, []);

  const removeVariable = useCallback(async (variableId: string) => {
    const currentVariables = await storage.get<AppVariable[]>(USER_VARIABLES_STORAGE_KEY) || [];
    const remainingVariables = currentVariables.filter(variable => variable.id !== variableId);
    await saveVariablesToStorage(remainingVariables);
  }, []);

  return { allVariables, loading, error, addVariable, updateVariable, removeVariable };
};
