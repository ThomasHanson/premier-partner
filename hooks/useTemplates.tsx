// src/hooks/useTemplates.ts
import { useState, useEffect, useCallback } from 'react';
import { Storage } from '@/lib/storage';
import {
    type TemplateConfigDefinition,
    type UserStoredTemplateConfig,
    getDefaultBundledTemplateConfigs,
    getBundledTemplateHtml,
    type InternalEmailDetails
} from '@/config/templateRegistry';
import { v4 as uuidv4 } from 'uuid';

const storage = new Storage({
    area: 'local',
});

export interface AppTemplate extends TemplateConfigDefinition {
    htmlContent?: string;
    isUserDefined: boolean;
    isEnabled: boolean;
    userOverriddenName?: string;
    userOverriddenDescription?: string;
    // Note: isInternal and internalEmailDetails are inherited from TemplateConfigDefinition
}

const USER_TEMPLATES_STORAGE_KEY = 'userDefinedTemplates';

export const useTemplates = () => {
    const [allTemplates, setAllTemplates] = useState<AppTemplate[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadTemplates = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const bundledTemplateDefinitions = getDefaultBundledTemplateConfigs();
            const storedUserTemplates: UserStoredTemplateConfig[] = (await storage.get(USER_TEMPLATES_STORAGE_KEY)) || [];
            
            const processedUserTemplates: AppTemplate[] = [];

            // Process user-defined templates first
            for (const userDef of storedUserTemplates) {
                if (!userDef.isBundled) {
                    processedUserTemplates.push({
                        ...userDef, // This will include isInternal and internalEmailDetails
                        isUserDefined: true,
                        isEnabled: userDef.isEnabled !== false, // Default to true if undefined
                        // For user-defined, name & description are directly from userDef, not overrides
                    });
                }
            }

            const bundledTemplatePromises = bundledTemplateDefinitions.map(async (bundledDef) => {
                let htmlContentValue = getBundledTemplateHtml(bundledDef.templateId);
                
                console.log(`[useTemplates] Bundled ID: ${bundledDef.templateId}`);

                // Check if htmlContentValue looks like a URL that needs fetching
                if (htmlContentValue && (htmlContentValue.startsWith('chrome-extension://') || htmlContentValue.startsWith('/'))) {
                    try {
                        const response = await fetch(htmlContentValue);
                        if (!response.ok) throw new Error(`Failed to fetch template ${bundledDef.name} (${response.status})`);
                        htmlContentValue = await response.text();
                    } catch (fetchError) {
                        console.error(`[useTemplates] Error fetching bundled template ${bundledDef.name}:`, fetchError);
                        htmlContentValue = `<p>Error loading template: ${bundledDef.name}.</p>`;
                    }
                } else if (!htmlContentValue) {
                    console.warn(`[useTemplates] No HTML content found for: ${bundledDef.name}`);
                    htmlContentValue = `<p>Content not found for template: ${bundledDef.name}</p>`;
                }

                const userStoredSettingForBundled = storedUserTemplates.find(
                    (ut) => ut.templateId === bundledDef.templateId && ut.isBundled
                );

                return {
                    ...bundledDef, // Base definition (includes default isInternal, internalEmailDetails)
                    htmlContent: htmlContentValue,
                    isUserDefined: false,
                    isEnabled: userStoredSettingForBundled ? userStoredSettingForBundled.isEnabled !== false : true, // Default to true
                    userOverriddenName: userStoredSettingForBundled?.userOverrides?.name,
                    userOverriddenDescription: userStoredSettingForBundled?.userOverrides?.description,
                    // User's settings for isInternal/internalEmailDetails take precedence over bundled defaults
                    isInternal: userStoredSettingForBundled?.isInternal ?? bundledDef.isInternal,
                    internalEmailDetails: userStoredSettingForBundled?.internalEmailDetails ?? bundledDef.internalEmailDetails,
                };
            });

            const resolvedBundledTemplates = await Promise.all(bundledTemplatePromises);
            setAllTemplates([...resolvedBundledTemplates, ...processedUserTemplates]);

        } catch (e) {
            console.error('Failed to load templates:', e);
            setError('Failed to load templates.');
            setAllTemplates([]);
        } finally {
            setLoading(false);
        }
    }, []); // loadTemplates useCallback dependencies

    useEffect(() => {
        loadTemplates();
    }, [loadTemplates]);

    // ... (saveUserTemplates, addUserUploadedTemplate, updateUserTemplate, removeUserDefinedTemplate - ensure these call loadTemplates to refresh)

    const getTemplateById = useCallback((templateId: string | undefined): AppTemplate | undefined => {
        if (!templateId) {
            return undefined;
        }
        return allTemplates.find(t => t.templateId === templateId);
    }, [allTemplates]);

    // Make sure other CRUD functions also use useCallback and have correct dependencies
    const saveUserTemplates = useCallback(async (templatesToSave: UserStoredTemplateConfig[]) => {
        try {
            await storage.set(USER_TEMPLATES_STORAGE_KEY, templatesToSave);
            await loadTemplates(); 
        } catch (e) {
            console.error('Failed to save user templates:', e);
            setError('Failed to save templates.');
            throw e;
        }
    }, [loadTemplates]);

    const addUserUploadedTemplate = useCallback(async (newTemplateData: {
        name: string;
        description: string;
        htmlContent: string;
        isEnabled?: boolean;
        defaultTargetSlot?: string;
        variables?: Record<string, { description: string; required?: boolean }>; // Added for completeness
        isInternal?: boolean; // New
        internalEmailDetails?: InternalEmailDetails; // New
    }) => {
        const storedUserTemplates: UserStoredTemplateConfig[] = (await storage.get(USER_TEMPLATES_STORAGE_KEY)) || [];
        const newTemplate: UserStoredTemplateConfig = {
            templateId: `user_${uuidv4()}`,
            isBundled: false,
            name: newTemplateData.name,
            description: newTemplateData.description,
            htmlContent: newTemplateData.htmlContent,
            variables: newTemplateData.variables,
            isEnabled: newTemplateData.isEnabled !== false, // Default to true
            defaultTargetSlot: newTemplateData.defaultTargetSlot,
            isInternal: newTemplateData.isInternal, // Save new field
            internalEmailDetails: newTemplateData.internalEmailDetails, // Save new field
            lastModified: new Date().toISOString(),
        };
        await saveUserTemplates([...storedUserTemplates, newTemplate]);
    }, [saveUserTemplates]);

    const updateUserTemplate = useCallback(async (updatedTemplate: UserStoredTemplateConfig) => {
        let storedUserTemplates: UserStoredTemplateConfig[] = (await storage.get(USER_TEMPLATES_STORAGE_KEY)) || [];
        const existingIndex = storedUserTemplates.findIndex(t => t.templateId === updatedTemplate.templateId);

        if (existingIndex > -1) {
            storedUserTemplates[existingIndex] = {
                ...storedUserTemplates[existingIndex],
                ...updatedTemplate, // This will correctly spread new isInternal/internalEmailDetails
                lastModified: new Date().toISOString(),
            };
        } else if (updatedTemplate.isBundled) { // Creating user-specific settings for a bundled template
            const bundledDef = getDefaultBundledTemplateConfigs().find(b => b.templateId === updatedTemplate.templateId);
            storedUserTemplates.push({
                // Base properties from bundledDef should ideally not be duplicated if not changed
                // But UserStoredTemplateConfig implies these are the user's specific version of these settings
                templateId: updatedTemplate.templateId,
                isBundled: true,
                // Use bundledDef as the source of truth for non-overridden core fields
                name: bundledDef?.name || updatedTemplate.name, 
                description: bundledDef?.description || updatedTemplate.description,
                filePathForReference: bundledDef?.filePathForReference,
                defaultTargetSlot: bundledDef?.defaultTargetSlot || updatedTemplate.defaultTargetSlot,
                variables: bundledDef?.variables || updatedTemplate.variables,

                // User-specific overrides and settings
                userOverrides: updatedTemplate.userOverrides,
                isEnabled: updatedTemplate.isEnabled,
                isInternal: updatedTemplate.isInternal, // Apply change
                internalEmailDetails: updatedTemplate.internalEmailDetails, // Apply change
                lastModified: new Date().toISOString(),
                // htmlContent is not stored for bundled templates in UserStoredTemplateConfig
            });
        } else {
            console.warn("Attempting to update a non-existent user template. This shouldn't happen if called from UI correctly.");
            return; 
        }
        await saveUserTemplates(storedUserTemplates);
    }, [saveUserTemplates]);

    const removeUserDefinedTemplate = useCallback(async (templateIdToRemove: string) => {
        const storedUserTemplates: UserStoredTemplateConfig[] = (await storage.get(USER_TEMPLATES_STORAGE_KEY)) || [];
        const templateToRemove = storedUserTemplates.find(t => t.templateId === templateIdToRemove);

        if (templateToRemove && templateToRemove.isBundled) {
            console.warn(`To reset overrides for bundled template "${templateIdToRemove}", update its properties to defaults instead of direct removal.`);
            // Potentially, you might want to remove the UserStoredTemplateConfig entry for a bundled template
            // to revert it entirely to its default bundled state.
            // For now, following existing logic.
            return;
        }
        const updatedUserTemplates = storedUserTemplates.filter(t => t.templateId !== templateIdToRemove);
        if (updatedUserTemplates.length < storedUserTemplates.length) {
            await saveUserTemplates(updatedUserTemplates);
        } else {
            console.warn(`User-defined template with ID ${templateIdToRemove} not found.`);
        }
    }, [saveUserTemplates]);

    return {
        allTemplates,
        getTemplateById,
        addUserUploadedTemplate,
        updateUserTemplate,
        removeUserDefinedTemplate,
        loading,
        error,
        refreshTemplates: loadTemplates,
    };
};

export type { UserStoredTemplateConfig };