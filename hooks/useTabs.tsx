import { useState, useEffect, useCallback } from 'react';
import { Storage } from '@/lib/storage';
import { v4 as uuidv4 } from 'uuid';

import { getDefaultBundledTabConfigs } from '@/config/tabRegistry';
import type { TabConfig, UserStoredTabConfig } from 'src/types/tabs';

const storage = new Storage({ area: 'local' });
const USER_TABS_STORAGE_KEY = 'userDefinedTabs_v1';

export const useTabs = () => {
    const [allTabs, setAllTabs] = useState<TabConfig[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadTabs = useCallback(async () => {
        setError(null);
        try {
            const bundledTabs = getDefaultBundledTabConfigs();
            const userTabs: UserStoredTabConfig[] = (await storage.get(USER_TABS_STORAGE_KEY)) || [];

            // ✅ FIX: Use object spreading to correctly merge user overrides.
            // This now applies ALL saved properties, not just a few.
            const processedTabs: TabConfig[] = bundledTabs.map(bundledDef => {
                const userOverride = userTabs.find(u => u.value === bundledDef.value);
                
                // Merge the bundled definition with the user override.
                // Properties from `userOverride` will overwrite those from `bundledDef`.
                const mergedTab: TabConfig = {
                    ...bundledDef,
                    ...userOverride,
                    isUserDefined: false, 
                    isEnabled: userOverride?.isEnabled ?? true,
                    // ✅ FIX: Explicitly define `isDefault` to satisfy the TabConfig type.
                    isDefault: userOverride?.isDefault ?? bundledDef.isDefault ?? false,
                };
                return mergedTab;
            });

            // This part for handling purely user-created tabs is correct and remains unchanged.
            userTabs.forEach(userTab => {
                if (!processedTabs.some(pt => pt.value === userTab.value)) {
                    processedTabs.push({
                        ...userTab,
                        component: null,
                        isUserDefined: true,
                        isEnabled: userTab.isEnabled ?? true,
                        isDefault: userTab.isDefault ?? false,
                    });
                }
            });

            setAllTabs(processedTabs.filter(t => t.isEnabled));

        } catch (e) {
            console.error("Failed to load tabs:", e);
            setError("Failed to load tab configurations.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        setLoading(true);
        loadTabs();

        const watcher = () => loadTabs();
        
        storage.watch({ [USER_TABS_STORAGE_KEY]: watcher });
        
        return () => {
          storage.unwatch({ [USER_TABS_STORAGE_KEY]: watcher });
        };
    }, [loadTabs]);

    const saveUserTabs = useCallback(async (tabsToSave: UserStoredTabConfig[]) => {
        await storage.set(USER_TABS_STORAGE_KEY, tabsToSave);
    }, []);

    const addTab = useCallback(async (newTabData: Omit<UserStoredTabConfig, 'value'>) => {
        const userTabs = await storage.get<UserStoredTabConfig[]>(USER_TABS_STORAGE_KEY) || [];
        
        if (newTabData.isDefault) {
            userTabs.forEach(tab => tab.isDefault = false);
        }

        const newTab: UserStoredTabConfig = {
            ...newTabData,
            value: `usertab_${uuidv4()}`,
        };
        await saveUserTabs([...userTabs, newTab]);
    }, [saveUserTabs]);

    const updateTab = useCallback(async (tabId: string, updates: Partial<UserStoredTabConfig>) => {
        const userTabs = await storage.get<UserStoredTabConfig[]>(USER_TABS_STORAGE_KEY) || [];
        
        if (updates.isDefault) {
            userTabs.forEach(tab => tab.isDefault = false);
        }
        
        const tabIndex = userTabs.findIndex(t => t.value === tabId);
        if (tabIndex > -1) {
            userTabs[tabIndex] = { ...userTabs[tabIndex], ...updates };
        } else {
            const bundledDef = getDefaultBundledTabConfigs().find(b => b.value === tabId);
            if (!bundledDef) throw new Error("Cannot create override for unknown bundled tab.");
            
            userTabs.push({
                value: tabId,
                label: updates.label || bundledDef.label,
                layout: updates.layout || bundledDef.layout,
                ...updates,
            });
        }
        await saveUserTabs(userTabs);
    }, [saveUserTabs]);

    const removeTab = useCallback(async (tabId: string) => {
        const userTabs = await storage.get<UserStoredTabConfig[]>(USER_TABS_STORAGE_KEY) || [];
        const filteredTabs = userTabs.filter(t => t.value !== tabId);
        await saveUserTabs(filteredTabs);
    }, [saveUserTabs]);

    return { allTabs, loading, error, addTab, updateTab, removeTab };
};