/**
 * @file config/variableRegistry.ts
 * @description Registry of bundled (default) variables that ship with the extension
 */

import type { AppVariable } from '@/types/variables';
import { BuiltInFormatter } from '@/types/variables';

/**
 * Returns the default bundled variables.
 * These are essential variables needed for bundled notifications and core functionality.
 */
export const getDefaultBundledVariables = (): Omit<AppVariable, 'id' | 'lastModified'>[] => [
  // Purchase date selector - used for 30-day RMA notification
  {
    name: 'purchase_date',
    description: 'Date of purchase for warranty/RMA calculations',
    type: 'selector',
    selector: 'selector-for-purchase-date-field', // User will need to configure this
    action: 'getText',
    isEnabled: true,
  },

  // Machine type selector - used for special machine type notification
  {
    name: 'machine_type_long',
    description: 'Full machine type/model identifier',
    type: 'selector',
    selector: 'selector-for-machine-type-field', // User will need to configure this
    action: 'getText',
    isEnabled: true,
  },

  // Vendor ID selector - used for IBM vendor notification
  {
    name: 'vendor_id',
    description: 'Vendor identifier code',
    type: 'selector',
    selector: 'selector-for-vendor-id-field', // User will need to configure this
    action: 'getText',
    isEnabled: true,
  },

  // E-ticket detection selector - used for e-ticket notification
  {
    name: 'eticket_detect',
    description: 'Detects if case involves an e-ticket',
    type: 'selector',
    selector: 'selector-for-eticket-indicator', // User will need to configure this
    action: 'getText',
    isEnabled: true,
  },

  // Contact country selector - used for Canada SLA notification
  {
    name: 'contact.country',
    description: 'Customer contact country',
    type: 'selector',
    selector: 'selector-for-country-field', // User will need to configure this
    action: 'getText',
    isEnabled: true,
  },

  // Contact postal code selector - used for Canada SLA notification
  {
    name: 'contact.postal_code',
    description: 'Customer postal/ZIP code',
    type: 'selector',
    selector: 'selector-for-postal-code-field', // User will need to configure this
    action: 'getText',
    isEnabled: true,
  },

  // --- Phone Number Variables (8 total) ---

  // Primary phone number (raw)
  {
    name: 'contact.phone',
    description: 'Primary contact phone number (raw)',
    type: 'selector',
    selector: 'selector-for-primary-phone', // User will need to configure this
    action: 'getText',
    isEnabled: true,
  },

  // Primary phone extension
  {
    name: 'contact.phone_ext',
    description: 'Primary contact phone extension',
    type: 'selector',
    selector: 'selector-for-primary-phone-ext', // User will need to configure this
    action: 'getText',
    isEnabled: true,
  },

  // Alternate phone number (raw)
  {
    name: 'contact.phone_alternate',
    description: 'Alternate contact phone number (raw)',
    type: 'selector',
    selector: 'selector-for-alternate-phone', // User will need to configure this
    action: 'getText',
    isEnabled: true,
  },

  // Alternate phone extension
  {
    name: 'contact.phone_alternate_ext',
    description: 'Alternate contact phone extension',
    type: 'selector',
    selector: 'selector-for-alternate-phone-ext', // User will need to configure this
    action: 'getText',
    isEnabled: true,
  },

];

/**
 * Generate unique IDs for bundled variables.
 * Uses a predictable prefix to identify bundled variables.
 */
export const generateBundledVariableId = (variableName: string): string => {
  return `bundled_var_${variableName.replace(/\./g, '_')}`;
};

/**
 * Get formatted phone variables that depend on the base variables.
 * These must be added after base variables are loaded so IDs are available.
 */
export const getFormattedPhoneVariables = (): Omit<AppVariable, 'id' | 'lastModified'>[] => [
  // Primary phone number (formatted)
  {
    name: 'contact.phone_formatted',
    description: 'Primary contact phone number formatted as (XXX) XXX-XXXX',
    type: 'formatted',
    sourceVariableId: generateBundledVariableId('contact.phone'),
    formatterConfig: {
      type: 'built-in',
      key: BuiltInFormatter.US_PHONE_FORMAT
    },
    isEnabled: true,
  },

  // Alternate phone number (formatted)
  {
    name: 'contact.phone_alternate_formatted',
    description: 'Alternate contact phone number formatted as (XXX) XXX-XXXX',
    type: 'formatted',
    sourceVariableId: generateBundledVariableId('contact.phone_alternate'),
    formatterConfig: {
      type: 'built-in',
      key: BuiltInFormatter.US_PHONE_FORMAT
    },
    isEnabled: true,
  },
];
