// src/types/buttons.ts

export interface ButtonCategoryConfig {
  id: string;
  name: string;
  isUserDefined: boolean;
  tabValue: string;
  lastModified?: string;
}

export type ButtonType = 'action' | 'group'; // 'action' is a clickable button, 'group' is a dropdown parent

export interface ButtonConfigDefinition {
  buttonId: string;
  name: string;
  description?: string;
  category: string; 
  // ✨ ADDED: The new ID field, which will eventually replace 'category'.
  categoryId?: string; 
  templateId?: string | null;
  defaultOrder?: number;
  buttonType?: ButtonType;
  parentId?: string | null;
}

export interface UserStoredButtonConfig {
  buttonId: string;
  isBundled: boolean;
  name?: string;
  description?: string;
  category?: string;
  // ✨ ADDED: The new ID field for user storage.
  categoryId?: string;
  templateId?: string | null;
  displayOrder?: number;
  buttonType?: ButtonType;
  parentId?: string | null;

  userOverrides?: {
    name?: string;
    description?: string;
    category?: string; 
    // ✨ ADDED: The new ID field for overrides.
    categoryId?: string;
    templateId?: string | null;
    icon?: string;
    displayOrder?: number;
    buttonType?: ButtonType;
    parentId?: string | null;
  };

  isEnabled?: boolean;
  lastModified?: string;
}

export interface AppButton extends ButtonConfigDefinition {
  currentName: string;
  currentDescription?: string;
  currentCategory: string; 
  // ✨ ADDED: The new hydrated ID field for runtime use.
  currentCategoryId?: string;
  currentTemplateId?: string | null;
  currentDisplayOrder?: number;
  currentButtonType: ButtonType;
  currentParentId?: string | null;

  isUserDefined: boolean;
  isEnabled: boolean;

  isNameOverridden?: boolean;
  isDescriptionOverridden?: boolean;
  isCategoryOverridden?: boolean;
  // ✨ ADDED: The new override flag for the ID field.
  isCategoryIdOverridden?: boolean; 
  isTemplateIdOverridden?: boolean;
  isTabPlacementOverridden?: boolean;
  isButtonTypeOverridden?: boolean;
  isParentIdOverridden?: boolean;
  targetSlot?: string;

  children?: AppButton[]; // Runtime property for rendering hierarchy
}