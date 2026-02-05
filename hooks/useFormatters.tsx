/**
 * @file /src/hooks/useFormatters.ts
 * @description A React hook to manage the lifecycle (CRUD) of user-defined formatters.
 */
import { useState, useEffect, useCallback } from 'react';
import { Storage } from '@/lib/storage';
import { v4 as uuidv4 } from 'uuid';
import type { UserDefinedFormatter } from '@/types/variables';

const storage = new Storage({
  area: 'local',
});

const USER_FORMATTERS_STORAGE_KEY = 'userDefinedFormatters';

export const useFormatters = () => {
  const [allFormatters, setAllFormatters] = useState<UserDefinedFormatter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // --- Data Loading ---
  const loadFormatters = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const storedFormatters: UserDefinedFormatter[] = (await storage.get(USER_FORMATTERS_STORAGE_KEY)) || [];
      // Validate and sort the loaded formatters by name
      const validatedFormatters = storedFormatters.map(f => ({
        ...f,
        id: f.id || uuidv4(),
      })).sort((a, b) => a.name.localeCompare(b.name));
      
      setAllFormatters(validatedFormatters);
    } catch (e) {
      console.error('Failed to load formatters:', e);
      setError('Failed to load formatters.');
      setAllFormatters([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFormatters();
    // It's good practice to also watch storage for changes from other tabs/windows.
    storage.watch({
      [USER_FORMATTERS_STORAGE_KEY]: () => loadFormatters(),
    });
  }, [loadFormatters]);

  // --- Data Manipulation ---
  const saveFormattersToStorage = async (formattersToSave: UserDefinedFormatter[]) => {
    try {
      await storage.set(USER_FORMATTERS_STORAGE_KEY, formattersToSave);
    } catch (e) {
      console.error('Failed to save formatters to storage:', e);
      setError('Failed to save formatters.');
      throw e;
    }
  };

  const addFormatter = useCallback(async (formatterData: Omit<UserDefinedFormatter, 'id'>) => {
    setLoading(true);
    try {
      const newFormatter: UserDefinedFormatter = {
        ...formatterData,
        id: uuidv4(),
      };
      const currentFormatters = [...allFormatters, newFormatter]
        .sort((a, b) => a.name.localeCompare(b.name));
      
      await saveFormattersToStorage(currentFormatters);
      setAllFormatters(currentFormatters);
      return newFormatter;
    } catch (e) {
      console.error('Failed to add formatter:', e);
      setError('Failed to add formatter.');
      throw e;
    } finally {
      setLoading(false);
    }
  }, [allFormatters]);

  const updateFormatter = useCallback(async (formatterId: string, updates: Partial<Omit<UserDefinedFormatter, 'id'>>) => {
    setLoading(true);
    try {
      const updatedFormatters = allFormatters.map(formatter =>
        formatter.id === formatterId
          ? { ...formatter, ...updates }
          : formatter
      ).sort((a, b) => a.name.localeCompare(b.name));
      
      await saveFormattersToStorage(updatedFormatters);
      setAllFormatters(updatedFormatters);
    } catch (e) {
      console.error('Failed to update formatter:', e);
      setError('Failed to update formatter.');
      throw e;
    } finally {
      setLoading(false);
    }
  }, [allFormatters]);

  const removeFormatter = useCallback(async (formatterId: string) => {
    setLoading(true);
    try {
      const remainingFormatters = allFormatters.filter(formatter => formatter.id !== formatterId);
      await saveFormattersToStorage(remainingFormatters);
      setAllFormatters(remainingFormatters);
    } catch (e) {
      console.error('Failed to remove formatter:', e);
      setError('Failed to remove formatter.');
    } finally {
      setLoading(false);
    }
  }, [allFormatters]);

  return { allFormatters, loading, error, addFormatter, updateFormatter, removeFormatter };
};
