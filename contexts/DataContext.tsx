import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { sendToContentScript } from '@/lib/messaging';
import { createLogger } from '@/lib/logger';

// Import all the hooks and types needed for data fetching and processing
import { useVariables } from '@/hooks/useVariables';
import { useFormatters } from '@/hooks/useFormatters';
import { useUserPreferences } from '@/hooks/useUserPreferences';
import { useNotifications } from '@/hooks/useNotifications';
import { useButtons } from '@/hooks/useButtons';
import type { AppVariable, UserDefinedFormatter } from '@/types/variables';
import type { z } from 'zod';
import type { FormSchema } from '@/hooks/useUserPreferences';
import type { AppNotification } from '@/types/notifications';
import type { AppButton, ButtonCategoryConfig } from '@/types/buttons';

const logger = createLogger('DataContext');

// --- Define the shape of our context ---
interface DataContextType {
    // Raw Data
    allVariables: AppVariable[];
    allFormatters: UserDefinedFormatter[];
    preferences: z.infer<typeof FormSchema> | null;
    rules: AppNotification[];
    allButtons: AppButton[];
    userCategories: ButtonCategoryConfig[];

    // Processed Data
    resolvedVariables: Map<string, any>;

    // Loading & Error States
    isLoading: boolean;
    processingError: string | null;
}

// Create the context with a default undefined value
const DataContext = createContext<DataContextType | undefined>(undefined);

// --- Create the Provider Component ---
export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    // 1. Fetch all raw data using your existing hooks
    const { allVariables, loading: variablesLoading } = useVariables();
    const { allFormatters, loading: formattersLoading } = useFormatters();
    const { preferences, loading: preferencesLoading } = useUserPreferences();
    const { notifications: rules, loading: rulesLoading } = useNotifications();
    const { allButtons, userCategories, loading: buttonsLoading } = useButtons();

    // 2. State to hold the results of the expensive processing
    const [resolvedVariables, setResolvedVariables] = useState<Map<string, any>>(new Map());
    const [processingError, setProcessingError] = useState<string | null>(null);

    const isInitialLoading = variablesLoading || formattersLoading || preferencesLoading || rulesLoading || buttonsLoading;

    // 3. This is the crucial useEffect. It runs ONLY when the raw data changes.
    useEffect(() => {
        // Don't run if the initial data isn't ready yet.
        if (isInitialLoading) return;

        const processData = async () => {
            const startTime = Date.now();
            logger.info('Core data changed. Re-processing variables...');
            setProcessingError(null);
            try {
                const response = await sendToContentScript({
                    name: "process-variables",
                    body: { variables: allVariables, userDefinedFormatters: allFormatters, preferences: preferences }
                });

                if (!response || !response.success) {
                    throw new Error(response?.error || "An unknown error occurred during variable processing.");
                }

                setResolvedVariables(new Map(Object.entries(response.data)));
                logger.performance('Variable processing', startTime);
            } catch (err: any) {
                // Don't treat "no tab available" as a critical error
                // The extension can still function, just without dynamic variables from page content
                if (err.message?.includes('Receiving end does not exist') ||
                    err.message?.includes('No suitable tab found')) {
                    logger.warn("No web page available for variable processing. Extension will work with static data.");
                    setResolvedVariables(new Map()); // Set empty resolved variables
                } else {
                    logger.error("Error processing variables", err);
                    setProcessingError(err.message);
                }
            }
        };

        processData();
    }, [isInitialLoading, allVariables, allFormatters, preferences]); // Dependency array ensures this runs only when needed

    // 4. Memoize the context value to prevent unnecessary re-renders in consumer components
    const value = useMemo(() => ({
        allVariables,
        allFormatters,
        preferences,
        rules,
        allButtons,
        userCategories,
        resolvedVariables,
        isLoading: isInitialLoading,
        processingError,
    }), [
        allVariables, allFormatters, preferences, rules, allButtons, userCategories,
        resolvedVariables, isInitialLoading, processingError
    ]);

    return (
        <DataContext.Provider value={value}>
            {children}
        </DataContext.Provider>
    );
};

// --- Create a custom hook for easy consumption ---
export const useData = () => {
    const context = useContext(DataContext);
    if (context === undefined) {
        throw new Error('useData must be used within a DataProvider');
    }
    return context;
};
