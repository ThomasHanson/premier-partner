/**
 * @file config/notificationRegistry.ts
 * @description Registry of bundled (default) notification rules that ship with the extension
 */

import type { AppNotification } from '@/types/notifications';
import { NotificationSeverity, ConditionOperator } from '@/types/notifications';
import { generateBundledVariableId } from './variableRegistry';

/**
 * Returns the default bundled notification rules.
 * These notifications provide helpful alerts based on case data.
 */
export const getDefaultBundledNotifications = (): Omit<AppNotification, 'id'>[] => [
  // 1. E-ticket Detection Notification
  {
    name: 'E-Ticket Detected',
    isEnabled: true,
    triggerVariableId: generateBundledVariableId('eticket_detect'),
    conditions: [
      {
        property: 'value',
        operator: ConditionOperator.IS_NOT_EMPTY,
        value: '',
      },
    ],
    severity: NotificationSeverity.WARNING,
    message: '⚠️ E-Ticket detected! Please follow e-ticket procedures.',
  },

  // 2. Special Machine Type Notification
  {
    name: 'Special Machine Type Alert',
    isEnabled: true,
    triggerVariableId: generateBundledVariableId('machine_type_long'),
    conditions: [
      {
        property: 'value',
        operator: ConditionOperator.CONTAINS,
        value: 'SPECIAL', // User can configure this to match their system
      },
    ],
    severity: NotificationSeverity.INFO,
    message: 'ℹ️ Special machine type detected: {machine_type_long}. Review special handling requirements.',
  },

  // 3. 30-Day RMA Notification
  {
    name: '30-Day RMA Check',
    isEnabled: true,
    triggerVariableId: generateBundledVariableId('purchase_date'),
    conditions: [
      {
        property: 'value',
        operator: ConditionOperator.IS_NOT_EMPTY,
        value: '',
      },
    ],
    severity: NotificationSeverity.INFO,
    message: 'ℹ️ Purchase date found: {purchase_date}. Verify if within 30-day RMA window.',
  },

  // 4. IBM Vendor Notification
  {
    name: 'IBM Vendor Alert',
    isEnabled: true,
    triggerVariableId: generateBundledVariableId('vendor_id'),
    conditions: [
      {
        property: 'value',
        operator: ConditionOperator.EQUALS,
        value: 'IBM', // Adjust based on actual vendor ID format
      },
    ],
    severity: NotificationSeverity.WARNING,
    message: '⚠️ IBM vendor detected! Follow IBM-specific procedures and escalation paths.',
  },

  // 5. Canada SLA Notification
  {
    name: 'Canada SLA Information',
    isEnabled: true,
    triggerVariableId: generateBundledVariableId('contact.country'),
    conditions: [
      {
        property: 'value',
        operator: ConditionOperator.EQUALS,
        value: 'Canada',
      },
    ],
    severity: NotificationSeverity.INFO,
    message: '🇨🇦 Canadian customer detected. SLA will be calculated based on postal code: {contact.postal_code}',
  },

  // 6. Canadian Extended/Remote SLA Alert
  {
    name: 'Canadian Extended/Remote SLA Alert',
    isEnabled: false, // Disabled by default - enable if needed
    triggerVariableId: generateBundledVariableId('contact.postal_code'),
    conditions: [
      {
        property: 'postal_code_value',
        operator: ConditionOperator.POSTAL_CODE_IN_SLA_LIST,
        value: 'extended,remote', // Will be parsed as list
        valueList: ['extended', 'remote'],
      },
    ],
    severity: NotificationSeverity.WARNING,
    message: '⚠️ Extended or Remote SLA area detected for postal code {contact.postal_code}. Parts delivery may take 3-5+ business days.',
  },
];

/**
 * Generate unique IDs for bundled notifications.
 * Uses a predictable prefix to identify bundled notifications.
 */
export const generateBundledNotificationId = (notificationName: string): string => {
  return `bundled_notif_${notificationName.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')}`;
};
