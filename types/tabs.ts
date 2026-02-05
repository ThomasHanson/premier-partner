import type React from 'react';

/**
 * Defines a single source-to-destination mapping for the Claymore tab.
 * This allows users to configure multiple fields to be pasted in bulk.
 */
export interface ClaymoreMapping {
    id: string; // A unique ID for this specific mapping row (e.g., uuidv4)
    sourceVariableId: string; // A user-defined label, e.g., "First Name", "Email Address"
    destinationVariableId: string; // The ID of the 'selector' variable where the value will be pasted
}

/**
 * The final, fully processed shape of a tab that is used throughout the application's UI.
 * This is the type returned by the `useTabs` hook in its `allTabs` array.
 */
export interface TabConfig {
    value: string;
    label: string;
    component: React.ComponentType<any> | null; 
    layout: 'email' | 'default';
    isDefault: boolean;
    isEnabled: boolean;
    isUserDefined: boolean;
    
    // --- Layout-specific properties ---
    // For 'email' layout:
    baseTemplate?: string;
    allowMultipleChoices?: boolean;
    
    // --- Special component-specific properties ---
    // For 'tracking' tab:
    trackingVariableId?: string; 

    // For 'claymore' tab:
    claymoreMappings?: ClaymoreMapping[];
}

/**
 * This is the shape of the object stored in `chrome.storage` for a user's custom settings.
 * It can represent a brand new user-defined tab or an override for a bundled tab.
 */
export interface UserStoredTabConfig {
    value: string; // For a bundled tab, this matches the original `value`. For a new tab, it's a UUID.
    
    // Core properties that can be set by the user
    label: string;
    layout: 'email' | 'default';
    isDefault?: boolean;
    isEnabled?: boolean;
    
    // --- Optional, type-specific properties ---
    baseTemplate?: string;
    allowMultipleChoices?: boolean;
    trackingVariableId?: string;
    claymoreMappings?: ClaymoreMapping[];
}
