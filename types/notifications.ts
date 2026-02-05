/**
 * @file /src/types/notifications.ts
 * @description Defines the data structures for notification rules and their conditions.
 */

export enum NotificationSeverity {
  INFO = 'info',
  WARNING = 'warning',
  ERROR = 'error'
}

/**
 * Defines the available comparison operators for notification conditions.
 */
export enum ConditionOperator {
  // String and General Comparison
  EQUALS = 'equals',
  NOT_EQUALS = 'not_equals',
  CONTAINS = 'contains',
  DOES_NOT_CONTAIN = 'does_not_contain',
  IS_EMPTY = 'is_empty',
  IS_NOT_EMPTY = 'is_not_empty',
  STARTS_WITH = 'starts_with',
  ENDS_WITH = 'ends_with',

  // Element Existence
  EXISTS = 'exists',
  DOES_NOT_EXIST = 'does_not_exist',

  // Length Comparison
  LENGTH_EQUALS = 'length_equals',
  LENGTH_GREATER_THAN = 'length_greater_than',
  LENGTH_LESS_THAN = 'length_less_than',

  // Date Comparison
  DATE_IS_BEFORE = 'date_is_before',
  DATE_IS_AFTER = 'date_is_after',
  DATE_WITHIN_DAYS = 'date_within_days',
  DATE_OLDER_THAN_DAYS = 'date_older_than_days',
  DATE_IN_FUTURE = 'date_in_future',
  DATE_IN_PAST = 'date_in_past',
  DATE_IN_RANGE = 'date_in_range',

  // Canadian Postal Code SLA Validation
  POSTAL_CODE_HAS_SLA = 'postal_code_has_sla',
  POSTAL_CODE_IN_SLA_LIST = 'postal_code_in_sla_list',
  IS_VALID_CANADIAN_POSTAL_CODE = 'is_valid_canadian_postal_code',

  // Address Validation
  HAS_COMPLETE_ADDRESS = 'has_complete_address',
  HAS_VALID_ZIP = 'has_valid_zip',
  ADDRESS_IN_STATE = 'address_in_state',
  ZIP_IN_RANGE = 'zip_in_range',
  IS_APARTMENT = 'is_apartment',
  IS_BUSINESS = 'is_business',
  IS_PO_BOX = 'is_po_box',

  // Pattern Matching
  MATCHES_PATTERN = 'matches_pattern',
}

/**
 * Represents a single condition within a notification rule.
 */
export interface NotificationCondition {
  // The property of the trigger variable's resolved value to check.
  // e.g., 'value', 'element', 'length', 'is_valid'
  property: string;
  operator: ConditionOperator;
  value: string; // The value to compare against.
  value2?: string; // Optional second value for range operators (e.g., date_in_range, zip_in_range)
  valueList?: string[]; // Optional list of values for list operators (e.g., area_code_in_list)
}

/**
 * Represents a complete notification rule.
 */
export interface AppNotification {
  id: string;
  name: string;
  isEnabled: boolean;
  triggerVariableId: string; // The ID of the variable that triggers this check.
  conditions: NotificationCondition[]; // All conditions must pass (AND logic).
  severity: NotificationSeverity;
  message: string; // Supports template strings, e.g., "Address for {contact.name} is invalid."
}
