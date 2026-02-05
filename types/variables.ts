/**
 * @file /src/types/variables.ts
 * @description Defines the core data structures for variables and formatters.
 */

// The different kinds of variables a user can create.
export type VariableType = 'static' | 'selector' | 'preference' | 'formatted';

// A strict list of developer-defined formatters that have special, hard-coded logic.
export enum BuiltInFormatter {
  GOOGLE_MAPS_VALIDATE = 'google-maps-validate',
  US_PHONE_FORMAT = 'us-phone-format',
  // Add other special formatters here in the future.
}

// The structure for a formatter that the *user* creates (e.g., using regex).
// These will be stored under their own key in storage, e.g., 'userDefinedFormatters'.
export interface UserDefinedFormatter {
  id: string; // e.g., 'uuid-for-trim-formatter'
  name: string; // e.g., 'Trim Whitespace'
  type: 'regex'; // The mechanism for the formatter. Only regex for now.
  pattern: string; // The regex pattern string (e.g., '^\\s+|\\s+$')
  flags?: string; // e.g., 'g', 'i'
  // If 'replacement' is present, it's a find-and-replace.
  // If absent, it's a validation (returns true/false).
  replacement?: string;
}

// The main interface for a variable.
export interface AppVariable {
  id: string;
  name: string;
  description?: string;
  type: VariableType;
  isEnabled: boolean;
  lastModified: string; // ISO string
  dependsOn?: string | null; // ID of another AppVariable this one depends on.

  // --- Type-specific properties ---
  staticValue?: string; // for type: 'static'
  
  selector?: string; // for type: 'selector'
  action?: 'getText' | 'click' | 'scrollIntoView'; // for type: 'selector'

  // The key for the preference, which matches a key in your Zod schema.
  preferenceKey?: keyof z.infer<typeof FormSchema>; // for type: 'preference'

  // --- Formatter-specific properties (for type: 'formatted') ---
  sourceVariableId?: string; // ID of the variable to get input from.
  
  // A discriminated union to determine which kind of formatter to apply.
  formatterConfig?: 
    | { type: 'built-in', key: BuiltInFormatter }
    | { type: 'user-defined', key: string }; // The key is the ID of a UserDefinedFormatter.
}

// You'll need to import the Zod schema to make the preferenceKey type-safe.
// This line would typically be at the top of the file.
import { z } from 'zod';
import { FormSchema } from '@//hooks/useUserPreferences';
