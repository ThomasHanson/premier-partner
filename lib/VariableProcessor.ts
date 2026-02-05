/**
 * @file /src/services/variableProcessor.ts
 * @description A pure utility service for processing variables. It is decoupled
 * from storage and React hooks, receiving all necessary data as arguments.
 */

import { z } from 'zod';
import {
  type AppVariable,
  type UserDefinedFormatter,
  BuiltInFormatter
} from '@/types/variables';
import { type FormSchema } from '@/hooks/useUserPreferences';
import { topologicalSort } from './dependencyUtils';
// --- Type Aliases for Clarity ---
type Preferences = z.infer<typeof FormSchema>;

// --- Built-in Formatter Implementations ---

async function validateAddressWithGoogle(address: string, apiKey?: string): Promise<any> {
  if (!apiKey) {
    throw new Error("Google Maps API key is not configured in preferences.");
  }
  console.log(`[VariableProcessor] SIMULATING Google Maps API call for address: "${address}"`);
  // In a real implementation:
  // const endpoint = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}`;
  // const response = await fetch(endpoint);
  // const data = await response.json();
  // if (data.status !== 'OK') throw new Error(`Address validation failed: ${data.status}`);
  // return { is_valid: true, formatted_address: data.results[0].formatted_address }; // Example response object
  return { is_valid: true, value: `VALIDATED: ${address.toUpperCase()}, USA` }; // Dummy object response
}

/**
 * Formats a US phone number to (XXX) XXX-XXXX format.
 * Handles 10-digit numbers with or without country code, extensions, and various separators.
 *
 * @param phone - Raw phone number string
 * @returns Object with is_valid flag and formatted value
 */
function formatAsUSPhone(phone: string): any {
    if (!phone || typeof phone !== 'string') {
        return { is_valid: false, value: phone || '' };
    }

    // Remove all non-digit characters
    const cleaned = phone.replace(/\D/g, '');

    // Handle different lengths:
    // 10 digits: XXX-XXX-XXXX
    // 11 digits starting with 1: 1-XXX-XXX-XXXX (US country code)
    let phoneDigits = cleaned;

    if (cleaned.length === 11 && cleaned[0] === '1') {
        phoneDigits = cleaned.substring(1); // Remove leading 1
    } else if (cleaned.length !== 10) {
        return { is_valid: false, value: phone };
    }

    const match = phoneDigits.match(/^(\d{3})(\d{3})(\d{4})$/);
    if (match) {
        return {
            is_valid: true,
            value: `(${match[1]}) ${match[2]}-${match[3]}`,
            raw: phoneDigits
        };
    }

    return { is_valid: false, value: phone };
}

// --- Core Formatter Logic ---

async function applyFormatter(
  value: any,
  config: AppVariable['formatterConfig'],
  userDefinedFormatters: UserDefinedFormatter[],
  preferences: Preferences
): Promise<any> {
  if (!config) return value;
  const inputValue = String(value?.value || value); // Handle potential object inputs from other formatters

  if (config.type === 'built-in') {
    switch (config.key) {
      case BuiltInFormatter.GOOGLE_MAPS_VALIDATE:
        return validateAddressWithGoogle(inputValue, preferences.google_api_key);
      case BuiltInFormatter.US_PHONE_FORMAT:
        return formatAsUSPhone(inputValue);
      default:
        return inputValue;
    }
  }

  if (config.type === 'user-defined') {
    const formatter = userDefinedFormatters.find(f => f.id === config.key);
    if (!formatter) {
        console.warn(`[VariableProcessor] User-defined formatter with ID ${config.key} not found.`);
        return inputValue;
    }
    try {
      const regex = new RegExp(formatter.pattern, formatter.flags || '');
      if (formatter.replacement !== undefined) {
        return inputValue.replace(regex, formatter.replacement);
      } else {
        return regex.test(inputValue);
      }
    } catch (e) {
      console.error(`Error in user-defined formatter "${formatter.name}":`, e);
      return inputValue;
    }
  }

  return inputValue;
}

// --- Main Processing Engine ---

export async function processVariables(
  variables: AppVariable[],
  userDefinedFormatters: UserDefinedFormatter[],
  preferences: Preferences
): Promise<Map<string, any>> {
  const sortedVariableIds = topologicalSort(variables);
  if (variables.length > 0 && sortedVariableIds.length !== variables.length) {
      throw new Error("A circular dependency was detected. Please check your variable dependencies.");
  }

  const resolvedValues = new Map<string, any>();
  const variableMap = new Map(variables.map(v => [v.id, v]));

  for (const variableId of sortedVariableIds) {
    const variable = variableMap.get(variableId);
    if (!variable || !variable.isEnabled) continue;

    let value: any = null;

    try {
      switch (variable.type) {
        case 'static':
          value = variable.staticValue;
          break;

        case 'preference':
          if (variable.preferenceKey) {
            value = preferences[variable.preferenceKey];
            console.log(variable + ": " + value);
          }
          break;

        case 'selector':
          const element = document.querySelector(variable.selector);
          if (element) {
            if (variable.action === 'click') {
              (element as HTMLElement).click();
              await new Promise(resolve => setTimeout(resolve, preferences.sequential_click_delay));
              value = true;
            } else {
              value = (element as HTMLElement).innerText ?? (element as HTMLInputElement).value;
            }
          }
          break;
        
        case 'formatted':
          const sourceValue = resolvedValues.get(variable.sourceVariableId);
          value = await applyFormatter(sourceValue, variable.formatterConfig, userDefinedFormatters, preferences);
          break;
      }
    } catch (error) {
      console.error(`[VariableProcessor] Failed to process variable "${variable.name}":`, error);
      resolvedValues.set(variable.id, null);
      continue;
    }
    
    resolvedValues.set(variable.id, value);
  }
  
  return resolvedValues;
}
