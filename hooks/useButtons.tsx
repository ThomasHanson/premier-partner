import { useState, useEffect, useCallback } from 'react';
import { Storage } from '@/lib/storage';
import { v4 as uuidv4 } from 'uuid';
import type {
    AppButton,
    ButtonCategoryConfig,
    UserStoredButtonConfig,
} from 'src/types/buttons';
import { getDefaultBundledButtonConfigs } from '@/config/buttonRegistry';
import { useTabs } from './useTabs';
import type { TabConfig } from 'src/types/tabs';

const storage = new Storage({ area: 'local' });
const USER_BUTTONS_STORAGE_KEY = 'userDefinedButtons_v5';
const USER_CATEGORIES_STORAGE_KEY = 'userDefinedButtonCategories_v3';

export const useButtons = () => {
    const [allButtons, setAllButtons] = useState<AppButton[]>([]);
    const [userCategories, setUserCategories] = useState<ButtonCategoryConfig[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    
    const { allTabs, loading: tabsLoading } = useTabs();

    const loadButtonData = useCallback(async (tabs: TabConfig[]) => {
        if (tabs.length === 0 && !tabsLoading) {
            setAllButtons([]);
            setUserCategories([]);
            setLoading(false);
            return;
        }
        setError(null);
        try {
            const bundledButtonDefs = getDefaultBundledButtonConfigs();
            const storedUserButtonConfigs: UserStoredButtonConfig[] = (await storage.get(USER_BUTTONS_STORAGE_KEY)) || [];
            const storedUserCategories: ButtonCategoryConfig[] = (await storage.get(USER_CATEGORIES_STORAGE_KEY)) || [];
            
            const finalCategories: ButtonCategoryConfig[] = [];
            const categoryMapByNameAndTab = new Map<string, ButtonCategoryConfig>();
            const categoryMapById = new Map<string, ButtonCategoryConfig>();
            const defaultTab = tabs.find(t => t.isDefault)?.value || (tabs[0]?.value || 'default_fallback_tab');

            storedUserCategories.forEach(sc => {
                if (!sc.tabValue) sc.tabValue = defaultTab;
                finalCategories.push(sc);
                categoryMapByNameAndTab.set(`${sc.name.toLowerCase()}@${sc.tabValue}`, sc);
                categoryMapById.set(sc.id, sc);
            });

            const bundledCategoriesProcessed = new Set<string>();
            bundledButtonDefs.forEach(def => {
                const categoryName = def.category;
                const effectiveTabValueForBundledCategory = defaultTab;
                const categoryKey = `${categoryName.toLowerCase()}@${effectiveTabValueForBundledCategory}`;
                if (!categoryMapByNameAndTab.has(categoryKey)) {
                    if (!bundledCategoriesProcessed.has(categoryKey)) {
                        const newCatConfig: ButtonCategoryConfig = {
                            id: `bundledcat_${categoryName.toLowerCase().replace(/\s+/g, '_')}`,
                            name: categoryName, isUserDefined: false, tabValue: effectiveTabValueForBundledCategory,
                        };
                        finalCategories.push(newCatConfig);
                        categoryMapByNameAndTab.set(categoryKey, newCatConfig);
                        categoryMapById.set(newCatConfig.id, newCatConfig);
                        bundledCategoriesProcessed.add(categoryKey);
                    }
                }
            });
            setUserCategories(finalCategories);

            let needsMigrationSave = false;
            storedUserButtonConfigs.forEach(config => {
                const legacyCategoryName = config.category || config.userOverrides?.category;
                if (legacyCategoryName && !config.categoryId && !config.userOverrides?.categoryId) {
                    const matchedCategory = Array.from(categoryMapByNameAndTab.values()).find(c => c.name.toLowerCase() === legacyCategoryName.toLowerCase());
                    if (matchedCategory) {
                        needsMigrationSave = true;
                        if (config.isBundled) {
                            if (!config.userOverrides) config.userOverrides = {};
                            config.userOverrides.categoryId = matchedCategory.id;
                        } else {
                            config.categoryId = matchedCategory.id;
                        }
                    }
                }
            });

            if (needsMigrationSave) {
                console.log("Performing one-time migration of button categories to use categoryId.");
                await storage.set(USER_BUTTONS_STORAGE_KEY, storedUserButtonConfigs);
            }

            const tempProcessedButtons: AppButton[] = [];
            
            for (const bundledDef of bundledButtonDefs) {
                const userOverrideConfig = storedUserButtonConfigs.find(ub => ub.buttonId === bundledDef.buttonId && ub.isBundled);
                const defaultCat = categoryMapByNameAndTab.get(`${(bundledDef.category || '').toLowerCase()}@${defaultTab}`);
                const currentCategoryId = userOverrideConfig?.userOverrides?.categoryId ?? bundledDef.categoryId ?? defaultCat?.id ?? '';
                const currentCategory = categoryMapById.get(currentCategoryId);
                const currentButtonType = userOverrideConfig?.userOverrides?.buttonType ?? bundledDef.buttonType ?? 'action';

                tempProcessedButtons.push({
                    ...bundledDef,
                    currentName: userOverrideConfig?.userOverrides?.name ?? bundledDef.name,
                    currentDescription: userOverrideConfig?.userOverrides?.description ?? bundledDef.description,
                    currentCategory: currentCategory?.name || bundledDef.category || 'Uncategorized',
                    currentCategoryId: currentCategoryId,
                    currentTemplateId: currentButtonType === 'group' ? null : (userOverrideConfig?.userOverrides?.hasOwnProperty('templateId') ? userOverrideConfig.userOverrides.templateId : bundledDef.templateId),
                    currentDisplayOrder: userOverrideConfig?.userOverrides?.hasOwnProperty('displayOrder') ? userOverrideConfig.userOverrides.displayOrder : bundledDef.defaultOrder,
                    currentButtonType,
                    currentParentId: userOverrideConfig?.userOverrides?.hasOwnProperty('parentId') ? userOverrideConfig.userOverrides.parentId : bundledDef.parentId,
                    isUserDefined: false,
                    isEnabled: userOverrideConfig ? userOverrideConfig.isEnabled !== false : true,
                });
            }

            for (const userDef of storedUserButtonConfigs) {
                if (!userDef.isBundled) {
                    const category = categoryMapById.get(userDef.categoryId);
                    tempProcessedButtons.push({
                        buttonId: userDef.buttonId,
                        name: userDef.name!,
                        description: userDef.description,
                        categoryId: userDef.categoryId!,
                        category: category?.name,
                        templateId: userDef.templateId,
                        defaultOrder: userDef.displayOrder,
                        buttonType: userDef.buttonType || 'action',
                        parentId: userDef.parentId,
                        currentName: userDef.name!,
                        currentDescription: userDef.description,
                        currentCategory: category?.name || 'Uncategorized',
                        currentCategoryId: userDef.categoryId!,
                        currentTemplateId: userDef.templateId,
                        currentDisplayOrder: userDef.displayOrder,
                        currentButtonType: userDef.buttonType || 'action',
                        currentParentId: userDef.parentId,
                        isUserDefined: true,
                        isEnabled: userDef.isEnabled !== false,
                    });
                }
            }

            const buttonMap = new Map(tempProcessedButtons.map(b => [b.buttonId, b]));
            
            tempProcessedButtons.forEach(button => {
                if (button.currentParentId) {
                    const parent = buttonMap.get(button.currentParentId);
                    if (parent && parent.currentButtonType === 'group') {
                        button.currentCategoryId = parent.currentCategoryId;
                        button.currentCategory = parent.currentCategory;
                    }
                }
            });
            
            const categoryMapByName = new Map<string, ButtonCategoryConfig>();
            finalCategories.forEach(c => categoryMapByName.set(c.name.toLowerCase(), c));

            tempProcessedButtons.forEach(button => {
                if (button.currentCategory && !button.currentCategoryId) {
                    const foundCategory = categoryMapByName.get(button.currentCategory.toLowerCase());
                    if (foundCategory) {
                        button.currentCategoryId = foundCategory.id;
                    }
                }
            });

            console.group("[useButtons] Final Processed Buttons");
            console.log("This is the complete list of buttons the hook has processed, including bundled, user-defined, and overrides.");
            console.table(tempProcessedButtons.map(b => ({
                name: b.currentName,
                id: b.buttonId,
                category: b.currentCategory,
                categoryId: b.currentCategoryId,
                type: b.currentButtonType,
                parentId: b.currentParentId,
                tab: categoryMapById.get(b.currentCategoryId)?.tabValue,
                enabled: b.isEnabled,
                isUserDefined: b.isUserDefined
            })));
            console.groupEnd();
            
            setAllButtons(tempProcessedButtons);

        } catch (e: any) {
            console.error('[useButtons] Failed to load configurations:', e);
            setError(`Failed to load configurations: ${e.message}`);
        } finally {
            setLoading(false);
        }
    }, [tabsLoading, allTabs]);
    
    useEffect(() => {
        if (!tabsLoading) {
            loadButtonData(allTabs);
        }
    }, [tabsLoading, allTabs, loadButtonData]);
    
    useEffect(() => {
        const watcher = () => { if (!tabsLoading) { loadButtonData(allTabs); } };
        storage.watch({ [USER_BUTTONS_STORAGE_KEY]: watcher, [USER_CATEGORIES_STORAGE_KEY]: watcher });
        return () => {
            storage.unwatch({ [USER_BUTTONS_STORAGE_KEY]: watcher, [USER_CATEGORIES_STORAGE_KEY]: watcher });
        };
    }, [loadButtonData, tabsLoading, allTabs]);

    const saveUserButtonConfigs = useCallback(async (configs: UserStoredButtonConfig[]) => {
        await storage.set(USER_BUTTONS_STORAGE_KEY, configs);
    }, []);

    const saveUserCategories = useCallback(async (categories: ButtonCategoryConfig[]) => {
        await storage.set(USER_CATEGORIES_STORAGE_KEY, categories.filter(c => c.isUserDefined));
    }, []);

    const addUserButton = useCallback(async (newButtonData: Partial<UserStoredButtonConfig>) => {
        const storedUserConfigs = await storage.get<UserStoredButtonConfig[]>(USER_BUTTONS_STORAGE_KEY) || [];
        const newButton: UserStoredButtonConfig = {
            buttonId: `user_${uuidv4()}`,
            isBundled: false,
            name: newButtonData.name!,
            categoryId: newButtonData.categoryId!,
            lastModified: new Date().toISOString(),
            ...newButtonData,
        };
        // @ts-ignore
        delete newButton.category; 
        await saveUserButtonConfigs([...storedUserConfigs, newButton]);
    }, [saveUserButtonConfigs]);

    const updateUserButton = useCallback(async (buttonId: string, updates: Partial<UserStoredButtonConfig>) => {
        const storedUserConfigs = await storage.get<UserStoredButtonConfig[]>(USER_BUTTONS_STORAGE_KEY) || [];
        const configIndex = storedUserConfigs.findIndex(b => b.buttonId === buttonId);
        
        if (configIndex > -1) {
            const targetConfig = storedUserConfigs[configIndex];
            if (targetConfig.isBundled) {
                targetConfig.userOverrides = { ...targetConfig.userOverrides, ...updates };
                if(updates.isEnabled !== undefined) targetConfig.isEnabled = updates.isEnabled;
            } else {
                Object.assign(targetConfig, updates);
            }
            // @ts-ignore
            delete targetConfig.category;
            if(targetConfig.userOverrides){
                 // @ts-ignore
                delete targetConfig.userOverrides.category;
            }
            targetConfig.lastModified = new Date().toISOString();
        } else {
            const bundledDef = getDefaultBundledButtonConfigs().find(b => b.buttonId === buttonId);
            if (bundledDef) {
                storedUserConfigs.push({
                    buttonId,
                    isBundled: true,
                    userOverrides: updates,
                    isEnabled: updates.isEnabled,
                    lastModified: new Date().toISOString(),
                });
            }
        }
        await saveUserButtonConfigs(storedUserConfigs);
    }, [saveUserButtonConfigs]);

    const removeUserButton = useCallback(async (buttonId: string) => {
        let storedUserConfigs = await storage.get<UserStoredButtonConfig[]>(USER_BUTTONS_STORAGE_KEY) || [];
        const children = allButtons.filter(b => b.currentParentId === buttonId).map(b => b.buttonId);
        storedUserConfigs = storedUserConfigs.filter(b => b.buttonId !== buttonId && !children.includes(b.buttonId));
        await saveUserButtonConfigs(storedUserConfigs);
    }, [allButtons, saveUserButtonConfigs]);
    
    const updateButtonOrder = useCallback(async (orderUpdates: { buttonId: string; displayOrder: number }[]) => {
        const storedUserConfigs = await storage.get<UserStoredButtonConfig[]>(USER_BUTTONS_STORAGE_KEY) || [];
        const configsMap = new Map(storedUserConfigs.map(c => [c.buttonId, c]));
        orderUpdates.forEach(({ buttonId, displayOrder }) => {
            let config = configsMap.get(buttonId);
            if (config) {
                if (config.isBundled) {
                    config.userOverrides = config.userOverrides || {};
                    config.userOverrides.displayOrder = displayOrder;
                } else {
                    config.displayOrder = displayOrder;
                }
            } else {
                const bundledDef = getDefaultBundledButtonConfigs().find(b => b.buttonId === buttonId);
                if (bundledDef) {
                    const newOverride: UserStoredButtonConfig = { buttonId, isBundled: true, userOverrides: { displayOrder }, isEnabled: true, categoryId: bundledDef.categoryId };
                    storedUserConfigs.push(newOverride);
                    configsMap.set(buttonId, newOverride);
                }
            }
        });
        await saveUserButtonConfigs(Array.from(configsMap.values()));
    }, [saveUserButtonConfigs]);

    const addCategory = useCallback(async (categoryName: string, tabValue: string) => {
        const currentCategories = await storage.get<ButtonCategoryConfig[]>(USER_CATEGORIES_STORAGE_KEY) || [];
        if (currentCategories.some(c => c.name.toLowerCase() === categoryName.toLowerCase() && c.tabValue === tabValue)) {
            throw new Error(`A category named "${categoryName}" already exists in that tab.`);
        }
        const newCategory: ButtonCategoryConfig = { id: `usercat_${uuidv4()}`, name: categoryName, isUserDefined: true, tabValue, lastModified: new Date().toISOString() };
        await saveUserCategories([...currentCategories, newCategory]);
        return newCategory;
    }, [saveUserCategories]);

    const renameUserCategory = useCallback(async (categoryId: string, newName: string, newTabValue: string) => {
        const currentCategories = await storage.get<ButtonCategoryConfig[]>(USER_CATEGORIES_STORAGE_KEY) || [];
        if (currentCategories.some(c => c.id !== categoryId && c.name.toLowerCase() === newName.toLowerCase() && c.tabValue === newTabValue)) {
            throw new Error(`Another category named "${newName}" already exists in that tab.`);
        }
        const categoryIndex = currentCategories.findIndex(c => c.id === categoryId);
        if (categoryIndex > -1) {
            currentCategories[categoryIndex] = { ...currentCategories[categoryIndex], name: newName, tabValue: newTabValue, lastModified: new Date().toISOString() };
            await saveUserCategories(currentCategories);
        }
    }, [saveUserCategories]);

    const removeUserCategory = useCallback(async (categoryId: string) => {
        const currentCategories = await storage.get<ButtonCategoryConfig[]>(USER_CATEGORIES_STORAGE_KEY) || [];
        await saveUserCategories(currentCategories.filter(c => c.id !== categoryId));
    }, [saveUserCategories]);

    return { allButtons, userCategories, getChildButtons: useCallback((parentId: string) => allButtons.filter(b => b.currentParentId === parentId), [allButtons]), addUserButton, updateUserButton, removeUserButton, addCategory, renameUserCategory, removeUserCategory, updateButtonOrder, loading, error };
};
