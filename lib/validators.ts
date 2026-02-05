/**
 * @file lib/validators.ts
 * @description Advanced validation utilities for notification conditions
 * Supports date comparisons, area code validation, address validation, etc.
 */

import { parse, isValid, isBefore, isAfter, differenceInDays, parseISO, format } from 'date-fns';

// ================================
// Date Validation Functions
// ================================

const DATE_FORMATS = [
  'yyyy-MM-dd',
  'MM/dd/yyyy',
  'MM-dd-yyyy',
  'dd/MM/yyyy',
  'dd-MM-yyyy',
  'yyyy/MM/dd',
  'MMM dd, yyyy',
  'MMMM dd, yyyy',
];

/**
 * Attempt to parse a date string using multiple formats
 */
export const parseFlexibleDate = (dateString: string): Date | null => {
  if (!dateString) return null;

  // Try ISO format first
  try {
    const isoDate = parseISO(dateString);
    if (isValid(isoDate)) return isoDate;
  } catch {
    // Continue to other formats
  }

  // Try common formats
  for (const formatString of DATE_FORMATS) {
    try {
      const parsed = parse(dateString, formatString, new Date());
      if (isValid(parsed)) return parsed;
    } catch {
      continue;
    }
  }

  return null;
};

/**
 * Check if a date string is before another date
 */
export const isDateBefore = (dateStr: string, compareStr: string): boolean => {
  const date1 = parseFlexibleDate(dateStr);
  const date2 = parseFlexibleDate(compareStr);

  if (!date1 || !date2) return false;
  return isBefore(date1, date2);
};

/**
 * Check if a date string is after another date
 */
export const isDateAfter = (dateStr: string, compareStr: string): boolean => {
  const date1 = parseFlexibleDate(dateStr);
  const date2 = parseFlexibleDate(compareStr);

  if (!date1 || !date2) return false;
  return isAfter(date1, date2);
};

/**
 * Check if a date is within N days from now
 */
export const isWithinDays = (dateStr: string, days: number): boolean => {
  const date = parseFlexibleDate(dateStr);
  if (!date) return false;

  const diff = Math.abs(differenceInDays(new Date(), date));
  return diff <= days;
};

/**
 * Check if a date is older than N days
 */
export const isOlderThanDays = (dateStr: string, days: number): boolean => {
  const date = parseFlexibleDate(dateStr);
  if (!date) return false;

  const diff = differenceInDays(new Date(), date);
  return diff > days;
};

/**
 * Check if a date is in the future
 */
export const isDateInFuture = (dateStr: string): boolean => {
  const date = parseFlexibleDate(dateStr);
  if (!date) return false;
  return isAfter(date, new Date());
};

/**
 * Check if a date is in the past
 */
export const isDateInPast = (dateStr: string): boolean => {
  const date = parseFlexibleDate(dateStr);
  if (!date) return false;
  return isBefore(date, new Date());
};

/**
 * Check if a date falls within a specific range
 */
export const isDateInRange = (dateStr: string, startStr: string, endStr: string): boolean => {
  const date = parseFlexibleDate(dateStr);
  const start = parseFlexibleDate(startStr);
  const end = parseFlexibleDate(endStr);

  if (!date || !start || !end) return false;
  return !isBefore(date, start) && !isAfter(date, end);
};

// ================================
// Canadian Postal Code SLA Validation
// ================================

/**
 * Canadian Postal Code SLA (Service Level Agreement) Categories
 * Based on Lenovo's service delivery zones
 */
export enum CanadianSLA {
  NEXT_DAY = 'next_day',         // Major urban centers (NBD - Next Business Day)
  TWO_DAY = 'two_day',           // Secondary cities (2BD - 2 Business Days)
  EXTENDED = 'extended',         // Remote/rural areas (3-5 Business Days)
  REMOTE = 'remote',             // Very remote areas (5+ Business Days)
}

/**
 * Mapping of Canadian postal code FSA (Forward Sortation Area - first 3 chars) to SLA zones
 * This is a comprehensive mapping for major Canadian regions
 */
const POSTAL_CODE_SLA_MAP: Record<string, CanadianSLA> = {
  // Ontario - Major Cities (Next Day)
  'M1A': CanadianSLA.NEXT_DAY, 'M1B': CanadianSLA.NEXT_DAY, 'M1C': CanadianSLA.NEXT_DAY, 'M1E': CanadianSLA.NEXT_DAY,
  'M1G': CanadianSLA.NEXT_DAY, 'M1H': CanadianSLA.NEXT_DAY, 'M1J': CanadianSLA.NEXT_DAY, 'M1K': CanadianSLA.NEXT_DAY,
  'M1L': CanadianSLA.NEXT_DAY, 'M1M': CanadianSLA.NEXT_DAY, 'M1N': CanadianSLA.NEXT_DAY, 'M1P': CanadianSLA.NEXT_DAY,
  'M1R': CanadianSLA.NEXT_DAY, 'M1S': CanadianSLA.NEXT_DAY, 'M1T': CanadianSLA.NEXT_DAY, 'M1V': CanadianSLA.NEXT_DAY,
  'M1W': CanadianSLA.NEXT_DAY, 'M1X': CanadianSLA.NEXT_DAY, 'M2H': CanadianSLA.NEXT_DAY, 'M2J': CanadianSLA.NEXT_DAY,
  'M2K': CanadianSLA.NEXT_DAY, 'M2L': CanadianSLA.NEXT_DAY, 'M2M': CanadianSLA.NEXT_DAY, 'M2N': CanadianSLA.NEXT_DAY,
  'M2P': CanadianSLA.NEXT_DAY, 'M2R': CanadianSLA.NEXT_DAY, 'M3A': CanadianSLA.NEXT_DAY, 'M3B': CanadianSLA.NEXT_DAY,
  'M3C': CanadianSLA.NEXT_DAY, 'M3H': CanadianSLA.NEXT_DAY, 'M3J': CanadianSLA.NEXT_DAY, 'M3K': CanadianSLA.NEXT_DAY,
  'M3L': CanadianSLA.NEXT_DAY, 'M3M': CanadianSLA.NEXT_DAY, 'M3N': CanadianSLA.NEXT_DAY, 'M4A': CanadianSLA.NEXT_DAY,
  'M4B': CanadianSLA.NEXT_DAY, 'M4C': CanadianSLA.NEXT_DAY, 'M4E': CanadianSLA.NEXT_DAY, 'M4G': CanadianSLA.NEXT_DAY,
  'M4H': CanadianSLA.NEXT_DAY, 'M4J': CanadianSLA.NEXT_DAY, 'M4K': CanadianSLA.NEXT_DAY, 'M4L': CanadianSLA.NEXT_DAY,
  'M4M': CanadianSLA.NEXT_DAY, 'M4N': CanadianSLA.NEXT_DAY, 'M4P': CanadianSLA.NEXT_DAY, 'M4R': CanadianSLA.NEXT_DAY,
  'M4S': CanadianSLA.NEXT_DAY, 'M4T': CanadianSLA.NEXT_DAY, 'M4V': CanadianSLA.NEXT_DAY, 'M4W': CanadianSLA.NEXT_DAY,
  'M4X': CanadianSLA.NEXT_DAY, 'M4Y': CanadianSLA.NEXT_DAY, 'M5A': CanadianSLA.NEXT_DAY, 'M5B': CanadianSLA.NEXT_DAY,
  'M5C': CanadianSLA.NEXT_DAY, 'M5E': CanadianSLA.NEXT_DAY, 'M5G': CanadianSLA.NEXT_DAY, 'M5H': CanadianSLA.NEXT_DAY,
  'M5J': CanadianSLA.NEXT_DAY, 'M5K': CanadianSLA.NEXT_DAY, 'M5L': CanadianSLA.NEXT_DAY, 'M5M': CanadianSLA.NEXT_DAY,
  'M5N': CanadianSLA.NEXT_DAY, 'M5P': CanadianSLA.NEXT_DAY, 'M5R': CanadianSLA.NEXT_DAY, 'M5S': CanadianSLA.NEXT_DAY,
  'M5T': CanadianSLA.NEXT_DAY, 'M5V': CanadianSLA.NEXT_DAY, 'M5W': CanadianSLA.NEXT_DAY, 'M5X': CanadianSLA.NEXT_DAY,
  'M6A': CanadianSLA.NEXT_DAY, 'M6B': CanadianSLA.NEXT_DAY, 'M6C': CanadianSLA.NEXT_DAY, 'M6E': CanadianSLA.NEXT_DAY,
  'M6G': CanadianSLA.NEXT_DAY, 'M6H': CanadianSLA.NEXT_DAY, 'M6J': CanadianSLA.NEXT_DAY, 'M6K': CanadianSLA.NEXT_DAY,
  'M6L': CanadianSLA.NEXT_DAY, 'M6M': CanadianSLA.NEXT_DAY, 'M6N': CanadianSLA.NEXT_DAY, 'M6P': CanadianSLA.NEXT_DAY,
  'M6R': CanadianSLA.NEXT_DAY, 'M6S': CanadianSLA.NEXT_DAY, 'M7A': CanadianSLA.NEXT_DAY, 'M8V': CanadianSLA.NEXT_DAY,
  'M8W': CanadianSLA.NEXT_DAY, 'M8X': CanadianSLA.NEXT_DAY, 'M8Y': CanadianSLA.NEXT_DAY, 'M8Z': CanadianSLA.NEXT_DAY,
  'M9A': CanadianSLA.NEXT_DAY, 'M9B': CanadianSLA.NEXT_DAY, 'M9C': CanadianSLA.NEXT_DAY, 'M9L': CanadianSLA.NEXT_DAY,
  'M9M': CanadianSLA.NEXT_DAY, 'M9N': CanadianSLA.NEXT_DAY, 'M9P': CanadianSLA.NEXT_DAY, 'M9R': CanadianSLA.NEXT_DAY,
  'M9V': CanadianSLA.NEXT_DAY, 'M9W': CanadianSLA.NEXT_DAY,

  // Quebec - Montreal Area (Next Day)
  'H1A': CanadianSLA.NEXT_DAY, 'H1B': CanadianSLA.NEXT_DAY, 'H1C': CanadianSLA.NEXT_DAY, 'H1E': CanadianSLA.NEXT_DAY,
  'H1G': CanadianSLA.NEXT_DAY, 'H1H': CanadianSLA.NEXT_DAY, 'H1J': CanadianSLA.NEXT_DAY, 'H1K': CanadianSLA.NEXT_DAY,
  'H1L': CanadianSLA.NEXT_DAY, 'H1M': CanadianSLA.NEXT_DAY, 'H1N': CanadianSLA.NEXT_DAY, 'H1P': CanadianSLA.NEXT_DAY,
  'H1R': CanadianSLA.NEXT_DAY, 'H1S': CanadianSLA.NEXT_DAY, 'H1T': CanadianSLA.NEXT_DAY, 'H1V': CanadianSLA.NEXT_DAY,
  'H1W': CanadianSLA.NEXT_DAY, 'H1X': CanadianSLA.NEXT_DAY, 'H1Y': CanadianSLA.NEXT_DAY, 'H1Z': CanadianSLA.NEXT_DAY,
  'H2A': CanadianSLA.NEXT_DAY, 'H2B': CanadianSLA.NEXT_DAY, 'H2C': CanadianSLA.NEXT_DAY, 'H2E': CanadianSLA.NEXT_DAY,
  'H2G': CanadianSLA.NEXT_DAY, 'H2H': CanadianSLA.NEXT_DAY, 'H2J': CanadianSLA.NEXT_DAY, 'H2K': CanadianSLA.NEXT_DAY,
  'H2L': CanadianSLA.NEXT_DAY, 'H2M': CanadianSLA.NEXT_DAY, 'H2N': CanadianSLA.NEXT_DAY, 'H2P': CanadianSLA.NEXT_DAY,
  'H2R': CanadianSLA.NEXT_DAY, 'H2S': CanadianSLA.NEXT_DAY, 'H2T': CanadianSLA.NEXT_DAY, 'H2V': CanadianSLA.NEXT_DAY,
  'H2W': CanadianSLA.NEXT_DAY, 'H2X': CanadianSLA.NEXT_DAY, 'H2Y': CanadianSLA.NEXT_DAY, 'H2Z': CanadianSLA.NEXT_DAY,
  'H3A': CanadianSLA.NEXT_DAY, 'H3B': CanadianSLA.NEXT_DAY, 'H3C': CanadianSLA.NEXT_DAY, 'H3E': CanadianSLA.NEXT_DAY,
  'H3G': CanadianSLA.NEXT_DAY, 'H3H': CanadianSLA.NEXT_DAY, 'H3J': CanadianSLA.NEXT_DAY, 'H3K': CanadianSLA.NEXT_DAY,
  'H3L': CanadianSLA.NEXT_DAY, 'H3M': CanadianSLA.NEXT_DAY, 'H3N': CanadianSLA.NEXT_DAY, 'H3P': CanadianSLA.NEXT_DAY,
  'H3R': CanadianSLA.NEXT_DAY, 'H3S': CanadianSLA.NEXT_DAY, 'H3T': CanadianSLA.NEXT_DAY, 'H3V': CanadianSLA.NEXT_DAY,
  'H3W': CanadianSLA.NEXT_DAY, 'H3X': CanadianSLA.NEXT_DAY, 'H3Y': CanadianSLA.NEXT_DAY, 'H3Z': CanadianSLA.NEXT_DAY,
  'H4A': CanadianSLA.NEXT_DAY, 'H4B': CanadianSLA.NEXT_DAY, 'H4C': CanadianSLA.NEXT_DAY, 'H4E': CanadianSLA.NEXT_DAY,
  'H4G': CanadianSLA.NEXT_DAY, 'H4H': CanadianSLA.NEXT_DAY, 'H4J': CanadianSLA.NEXT_DAY, 'H4K': CanadianSLA.NEXT_DAY,
  'H4L': CanadianSLA.NEXT_DAY, 'H4M': CanadianSLA.NEXT_DAY, 'H4N': CanadianSLA.NEXT_DAY, 'H4P': CanadianSLA.NEXT_DAY,
  'H4R': CanadianSLA.NEXT_DAY, 'H4S': CanadianSLA.NEXT_DAY, 'H4T': CanadianSLA.NEXT_DAY, 'H4V': CanadianSLA.NEXT_DAY,
  'H4W': CanadianSLA.NEXT_DAY, 'H4X': CanadianSLA.NEXT_DAY, 'H4Y': CanadianSLA.NEXT_DAY, 'H4Z': CanadianSLA.NEXT_DAY,
  'H5A': CanadianSLA.NEXT_DAY, 'H5B': CanadianSLA.NEXT_DAY,

  // British Columbia - Vancouver Area (Next Day)
  'V5A': CanadianSLA.NEXT_DAY, 'V5B': CanadianSLA.NEXT_DAY, 'V5C': CanadianSLA.NEXT_DAY, 'V5E': CanadianSLA.NEXT_DAY,
  'V5G': CanadianSLA.NEXT_DAY, 'V5H': CanadianSLA.NEXT_DAY, 'V5J': CanadianSLA.NEXT_DAY, 'V5K': CanadianSLA.NEXT_DAY,
  'V5L': CanadianSLA.NEXT_DAY, 'V5M': CanadianSLA.NEXT_DAY, 'V5N': CanadianSLA.NEXT_DAY, 'V5P': CanadianSLA.NEXT_DAY,
  'V5R': CanadianSLA.NEXT_DAY, 'V5S': CanadianSLA.NEXT_DAY, 'V5T': CanadianSLA.NEXT_DAY, 'V5V': CanadianSLA.NEXT_DAY,
  'V5W': CanadianSLA.NEXT_DAY, 'V5X': CanadianSLA.NEXT_DAY, 'V5Y': CanadianSLA.NEXT_DAY, 'V5Z': CanadianSLA.NEXT_DAY,
  'V6A': CanadianSLA.NEXT_DAY, 'V6B': CanadianSLA.NEXT_DAY, 'V6C': CanadianSLA.NEXT_DAY, 'V6E': CanadianSLA.NEXT_DAY,
  'V6G': CanadianSLA.NEXT_DAY, 'V6H': CanadianSLA.NEXT_DAY, 'V6J': CanadianSLA.NEXT_DAY, 'V6K': CanadianSLA.NEXT_DAY,
  'V6L': CanadianSLA.NEXT_DAY, 'V6M': CanadianSLA.NEXT_DAY, 'V6N': CanadianSLA.NEXT_DAY, 'V6P': CanadianSLA.NEXT_DAY,
  'V6R': CanadianSLA.NEXT_DAY, 'V6S': CanadianSLA.NEXT_DAY, 'V6T': CanadianSLA.NEXT_DAY, 'V6V': CanadianSLA.NEXT_DAY,
  'V6W': CanadianSLA.NEXT_DAY, 'V6X': CanadianSLA.NEXT_DAY, 'V6Y': CanadianSLA.NEXT_DAY, 'V6Z': CanadianSLA.NEXT_DAY,
  'V7A': CanadianSLA.NEXT_DAY, 'V7B': CanadianSLA.NEXT_DAY, 'V7C': CanadianSLA.NEXT_DAY, 'V7E': CanadianSLA.NEXT_DAY,
  'V7G': CanadianSLA.NEXT_DAY, 'V7H': CanadianSLA.NEXT_DAY, 'V7J': CanadianSLA.NEXT_DAY, 'V7K': CanadianSLA.NEXT_DAY,
  'V7L': CanadianSLA.NEXT_DAY, 'V7M': CanadianSLA.NEXT_DAY, 'V7N': CanadianSLA.NEXT_DAY, 'V7P': CanadianSLA.NEXT_DAY,
  'V7R': CanadianSLA.NEXT_DAY, 'V7S': CanadianSLA.NEXT_DAY, 'V7T': CanadianSLA.NEXT_DAY, 'V7V': CanadianSLA.NEXT_DAY,
  'V7W': CanadianSLA.NEXT_DAY, 'V7X': CanadianSLA.NEXT_DAY, 'V7Y': CanadianSLA.NEXT_DAY,

  // Alberta - Calgary & Edmonton (Next Day)
  'T1A': CanadianSLA.NEXT_DAY, 'T1B': CanadianSLA.NEXT_DAY, 'T1C': CanadianSLA.NEXT_DAY, 'T1E': CanadianSLA.NEXT_DAY,
  'T1G': CanadianSLA.NEXT_DAY, 'T1H': CanadianSLA.NEXT_DAY, 'T1J': CanadianSLA.NEXT_DAY, 'T1K': CanadianSLA.NEXT_DAY,
  'T1L': CanadianSLA.NEXT_DAY, 'T1M': CanadianSLA.NEXT_DAY, 'T1Y': CanadianSLA.NEXT_DAY, 'T2A': CanadianSLA.NEXT_DAY,
  'T2B': CanadianSLA.NEXT_DAY, 'T2C': CanadianSLA.NEXT_DAY, 'T2E': CanadianSLA.NEXT_DAY, 'T2G': CanadianSLA.NEXT_DAY,
  'T2H': CanadianSLA.NEXT_DAY, 'T2J': CanadianSLA.NEXT_DAY, 'T2K': CanadianSLA.NEXT_DAY, 'T2L': CanadianSLA.NEXT_DAY,
  'T2M': CanadianSLA.NEXT_DAY, 'T2N': CanadianSLA.NEXT_DAY, 'T2P': CanadianSLA.NEXT_DAY, 'T2R': CanadianSLA.NEXT_DAY,
  'T2S': CanadianSLA.NEXT_DAY, 'T2T': CanadianSLA.NEXT_DAY, 'T2V': CanadianSLA.NEXT_DAY, 'T2W': CanadianSLA.NEXT_DAY,
  'T2X': CanadianSLA.NEXT_DAY, 'T2Y': CanadianSLA.NEXT_DAY, 'T2Z': CanadianSLA.NEXT_DAY, 'T3A': CanadianSLA.NEXT_DAY,
  'T3B': CanadianSLA.NEXT_DAY, 'T3C': CanadianSLA.NEXT_DAY, 'T3E': CanadianSLA.NEXT_DAY, 'T3G': CanadianSLA.NEXT_DAY,
  'T3H': CanadianSLA.NEXT_DAY, 'T3J': CanadianSLA.NEXT_DAY, 'T3K': CanadianSLA.NEXT_DAY, 'T3L': CanadianSLA.NEXT_DAY,
  'T3M': CanadianSLA.NEXT_DAY, 'T3N': CanadianSLA.NEXT_DAY, 'T3P': CanadianSLA.NEXT_DAY, 'T3R': CanadianSLA.NEXT_DAY,
  'T3Z': CanadianSLA.NEXT_DAY, 'T5A': CanadianSLA.NEXT_DAY, 'T5B': CanadianSLA.NEXT_DAY, 'T5C': CanadianSLA.NEXT_DAY,
  'T5E': CanadianSLA.NEXT_DAY, 'T5G': CanadianSLA.NEXT_DAY, 'T5H': CanadianSLA.NEXT_DAY, 'T5J': CanadianSLA.NEXT_DAY,
  'T5K': CanadianSLA.NEXT_DAY, 'T5L': CanadianSLA.NEXT_DAY, 'T5M': CanadianSLA.NEXT_DAY, 'T5N': CanadianSLA.NEXT_DAY,
  'T5P': CanadianSLA.NEXT_DAY, 'T5R': CanadianSLA.NEXT_DAY, 'T5S': CanadianSLA.NEXT_DAY, 'T5T': CanadianSLA.NEXT_DAY,
  'T5V': CanadianSLA.NEXT_DAY, 'T5W': CanadianSLA.NEXT_DAY, 'T5X': CanadianSLA.NEXT_DAY, 'T5Y': CanadianSLA.NEXT_DAY,
  'T5Z': CanadianSLA.NEXT_DAY, 'T6A': CanadianSLA.NEXT_DAY, 'T6B': CanadianSLA.NEXT_DAY, 'T6C': CanadianSLA.NEXT_DAY,
  'T6E': CanadianSLA.NEXT_DAY, 'T6G': CanadianSLA.NEXT_DAY, 'T6H': CanadianSLA.NEXT_DAY, 'T6J': CanadianSLA.NEXT_DAY,
  'T6K': CanadianSLA.NEXT_DAY, 'T6L': CanadianSLA.NEXT_DAY, 'T6M': CanadianSLA.NEXT_DAY, 'T6N': CanadianSLA.NEXT_DAY,
  'T6P': CanadianSLA.NEXT_DAY, 'T6R': CanadianSLA.NEXT_DAY, 'T6S': CanadianSLA.NEXT_DAY, 'T6T': CanadianSLA.NEXT_DAY,
  'T6V': CanadianSLA.NEXT_DAY, 'T6W': CanadianSLA.NEXT_DAY, 'T6X': CanadianSLA.NEXT_DAY,

  // Ontario - Ottawa (Next Day)
  'K1A': CanadianSLA.NEXT_DAY, 'K1B': CanadianSLA.NEXT_DAY, 'K1C': CanadianSLA.NEXT_DAY, 'K1E': CanadianSLA.NEXT_DAY,
  'K1G': CanadianSLA.NEXT_DAY, 'K1H': CanadianSLA.NEXT_DAY, 'K1J': CanadianSLA.NEXT_DAY, 'K1K': CanadianSLA.NEXT_DAY,
  'K1L': CanadianSLA.NEXT_DAY, 'K1M': CanadianSLA.NEXT_DAY, 'K1N': CanadianSLA.NEXT_DAY, 'K1P': CanadianSLA.NEXT_DAY,
  'K1R': CanadianSLA.NEXT_DAY, 'K1S': CanadianSLA.NEXT_DAY, 'K1T': CanadianSLA.NEXT_DAY, 'K1V': CanadianSLA.NEXT_DAY,
  'K1W': CanadianSLA.NEXT_DAY, 'K1X': CanadianSLA.NEXT_DAY, 'K1Y': CanadianSLA.NEXT_DAY, 'K1Z': CanadianSLA.NEXT_DAY,
  'K2A': CanadianSLA.NEXT_DAY, 'K2B': CanadianSLA.NEXT_DAY, 'K2C': CanadianSLA.NEXT_DAY, 'K2E': CanadianSLA.NEXT_DAY,
  'K2G': CanadianSLA.NEXT_DAY, 'K2H': CanadianSLA.NEXT_DAY, 'K2J': CanadianSLA.NEXT_DAY, 'K2K': CanadianSLA.NEXT_DAY,
  'K2L': CanadianSLA.NEXT_DAY, 'K2M': CanadianSLA.NEXT_DAY, 'K2P': CanadianSLA.NEXT_DAY, 'K2R': CanadianSLA.NEXT_DAY,
  'K2S': CanadianSLA.NEXT_DAY, 'K2T': CanadianSLA.NEXT_DAY, 'K2V': CanadianSLA.NEXT_DAY, 'K2W': CanadianSLA.NEXT_DAY,

  // Manitoba - Winnipeg (2-Day)
  'R2C': CanadianSLA.TWO_DAY, 'R2E': CanadianSLA.TWO_DAY, 'R2G': CanadianSLA.TWO_DAY, 'R2H': CanadianSLA.TWO_DAY,
  'R2J': CanadianSLA.TWO_DAY, 'R2K': CanadianSLA.TWO_DAY, 'R2L': CanadianSLA.TWO_DAY, 'R2M': CanadianSLA.TWO_DAY,
  'R2N': CanadianSLA.TWO_DAY, 'R2P': CanadianSLA.TWO_DAY, 'R2R': CanadianSLA.TWO_DAY, 'R2V': CanadianSLA.TWO_DAY,
  'R2W': CanadianSLA.TWO_DAY, 'R2X': CanadianSLA.TWO_DAY, 'R2Y': CanadianSLA.TWO_DAY, 'R3A': CanadianSLA.TWO_DAY,
  'R3B': CanadianSLA.TWO_DAY, 'R3C': CanadianSLA.TWO_DAY, 'R3E': CanadianSLA.TWO_DAY, 'R3G': CanadianSLA.TWO_DAY,
  'R3H': CanadianSLA.TWO_DAY, 'R3J': CanadianSLA.TWO_DAY, 'R3K': CanadianSLA.TWO_DAY, 'R3L': CanadianSLA.TWO_DAY,
  'R3M': CanadianSLA.TWO_DAY, 'R3N': CanadianSLA.TWO_DAY, 'R3P': CanadianSLA.TWO_DAY, 'R3R': CanadianSLA.TWO_DAY,
  'R3S': CanadianSLA.TWO_DAY, 'R3T': CanadianSLA.TWO_DAY, 'R3V': CanadianSLA.TWO_DAY, 'R3W': CanadianSLA.TWO_DAY,
  'R3X': CanadianSLA.TWO_DAY, 'R3Y': CanadianSLA.TWO_DAY,

  // Saskatchewan - Regina & Saskatoon (2-Day)
  'S4N': CanadianSLA.TWO_DAY, 'S4P': CanadianSLA.TWO_DAY, 'S4R': CanadianSLA.TWO_DAY, 'S4S': CanadianSLA.TWO_DAY,
  'S4T': CanadianSLA.TWO_DAY, 'S4V': CanadianSLA.TWO_DAY, 'S4W': CanadianSLA.TWO_DAY, 'S4X': CanadianSLA.TWO_DAY,
  'S4Y': CanadianSLA.TWO_DAY, 'S4Z': CanadianSLA.TWO_DAY, 'S7H': CanadianSLA.TWO_DAY, 'S7J': CanadianSLA.TWO_DAY,
  'S7K': CanadianSLA.TWO_DAY, 'S7L': CanadianSLA.TWO_DAY, 'S7M': CanadianSLA.TWO_DAY, 'S7N': CanadianSLA.TWO_DAY,
  'S7P': CanadianSLA.TWO_DAY, 'S7R': CanadianSLA.TWO_DAY, 'S7S': CanadianSLA.TWO_DAY, 'S7T': CanadianSLA.TWO_DAY,
  'S7V': CanadianSLA.TWO_DAY, 'S7W': CanadianSLA.TWO_DAY,

  // Nova Scotia - Halifax (2-Day)
  'B3A': CanadianSLA.TWO_DAY, 'B3B': CanadianSLA.TWO_DAY, 'B3E': CanadianSLA.TWO_DAY, 'B3G': CanadianSLA.TWO_DAY,
  'B3H': CanadianSLA.TWO_DAY, 'B3J': CanadianSLA.TWO_DAY, 'B3K': CanadianSLA.TWO_DAY, 'B3L': CanadianSLA.TWO_DAY,
  'B3M': CanadianSLA.TWO_DAY, 'B3N': CanadianSLA.TWO_DAY, 'B3P': CanadianSLA.TWO_DAY, 'B3R': CanadianSLA.TWO_DAY,
  'B3S': CanadianSLA.TWO_DAY, 'B3T': CanadianSLA.TWO_DAY, 'B3V': CanadianSLA.TWO_DAY, 'B3Z': CanadianSLA.TWO_DAY,

  // New Brunswick - Extended SLA
  'E1A': CanadianSLA.EXTENDED, 'E1B': CanadianSLA.EXTENDED, 'E1C': CanadianSLA.EXTENDED, 'E1E': CanadianSLA.EXTENDED,
  'E1G': CanadianSLA.EXTENDED, 'E1H': CanadianSLA.EXTENDED, 'E1J': CanadianSLA.EXTENDED,

  // Newfoundland & Labrador - Extended SLA
  'A0A': CanadianSLA.EXTENDED, 'A0B': CanadianSLA.EXTENDED, 'A0C': CanadianSLA.EXTENDED, 'A0E': CanadianSLA.EXTENDED,
  'A0G': CanadianSLA.EXTENDED, 'A0H': CanadianSLA.EXTENDED, 'A0J': CanadianSLA.EXTENDED, 'A0K': CanadianSLA.EXTENDED,
  'A0L': CanadianSLA.EXTENDED, 'A0M': CanadianSLA.EXTENDED, 'A0N': CanadianSLA.EXTENDED, 'A0P': CanadianSLA.EXTENDED,
  'A1A': CanadianSLA.EXTENDED, 'A1B': CanadianSLA.EXTENDED, 'A1C': CanadianSLA.EXTENDED, 'A1E': CanadianSLA.EXTENDED,
  'A1G': CanadianSLA.EXTENDED, 'A1H': CanadianSLA.EXTENDED,

  // Northwest Territories, Yukon, Nunavut - Remote SLA
  'X0A': CanadianSLA.REMOTE, 'X0B': CanadianSLA.REMOTE, 'X0C': CanadianSLA.REMOTE, 'X0E': CanadianSLA.REMOTE,
  'X0G': CanadianSLA.REMOTE, 'X1A': CanadianSLA.REMOTE, 'Y0A': CanadianSLA.REMOTE, 'Y0B': CanadianSLA.REMOTE,
  'Y1A': CanadianSLA.REMOTE,
};

/**
 * Extract and normalize Canadian postal code FSA (first 3 characters)
 */
export const extractPostalCodeFSA = (postalCode: string): string | null => {
  if (!postalCode) return null;

  // Remove spaces and convert to uppercase
  const cleaned = postalCode.replace(/\s/g, '').toUpperCase();

  // Canadian postal code format: A1A 1A1 (or A1A1A1 without space)
  // FSA is the first 3 characters
  if (cleaned.length >= 3) {
    const fsa = cleaned.substring(0, 3);
    // Validate Canadian postal code FSA format: Letter-Digit-Letter
    if (/^[A-Z]\d[A-Z]$/.test(fsa)) {
      return fsa;
    }
  }

  return null;
};

/**
 * Get the SLA category for a Canadian postal code
 */
export const getPostalCodeSLA = (postalCode: string): CanadianSLA | null => {
  const fsa = extractPostalCodeFSA(postalCode);
  if (!fsa) return null;

  return POSTAL_CODE_SLA_MAP[fsa] || CanadianSLA.EXTENDED; // Default to extended if not found
};

/**
 * Check if a postal code has a specific SLA
 */
export const postalCodeHasSLA = (postalCode: string, targetSLA: CanadianSLA): boolean => {
  const sla = getPostalCodeSLA(postalCode);
  return sla === targetSLA;
};

/**
 * Check if a postal code is in a list of SLAs
 */
export const postalCodeInSLAList = (postalCode: string, slaList: CanadianSLA[]): boolean => {
  const sla = getPostalCodeSLA(postalCode);
  if (!sla) return false;
  return slaList.includes(sla);
};

/**
 * Check if a postal code is valid Canadian format
 */
export const isValidCanadianPostalCode = (postalCode: string): boolean => {
  return extractPostalCodeFSA(postalCode) !== null;
};

// ================================
// Address Validation
// ================================

interface AddressComponents {
  street?: string;
  city?: string;
  state?: string;
  zip?: string;
  country?: string;
}

/**
 * Parse a basic address string into components
 * Handles common formats:
 * - "123 Main St, Springfield, IL 62701"
 * - "123 Main St, Springfield IL 62701"
 * - "123 Main St\nSpringfield, IL 62701"
 */
export const parseAddress = (address: string): AddressComponents => {
  if (!address) return {};

  const components: AddressComponents = {};

  // Normalize newlines and multiple spaces
  const normalized = address.replace(/\n/g, ', ').replace(/\s+/g, ' ').trim();

  // Try to extract ZIP code (5 digits or 5+4 format)
  const zipMatch = normalized.match(/\b(\d{5})(?:-\d{4})?\b/);
  if (zipMatch) {
    components.zip = zipMatch[1];
  }

  // Try to extract state (2-letter abbreviation)
  const stateMatch = normalized.match(/\b([A-Z]{2})\b/);
  if (stateMatch) {
    components.state = stateMatch[1];
  }

  // Split by comma to get parts
  const parts = normalized.split(',').map(p => p.trim());

  if (parts.length >= 1) {
    components.street = parts[0];
  }

  if (parts.length >= 2) {
    components.city = parts[1].replace(/\s+[A-Z]{2}\b/, '').trim();
  }

  return components;
};

/**
 * Check if an address string has all required components
 */
export const hasCompleteAddress = (address: string): boolean => {
  const components = parseAddress(address);
  return !!(components.street && components.city && components.state && components.zip);
};

/**
 * Check if an address has a valid ZIP code format
 */
export const hasValidZip = (address: string): boolean => {
  const components = parseAddress(address);
  return !!components.zip;
};

/**
 * Check if an address matches a specific state
 */
export const addressInState = (address: string, state: string): boolean => {
  const components = parseAddress(address);
  return components.state?.toUpperCase() === state.toUpperCase();
};

/**
 * Check if ZIP code is in a specific range
 */
export const zipInRange = (address: string, minZip: string, maxZip: string): boolean => {
  const components = parseAddress(address);
  if (!components.zip) return false;

  const zip = parseInt(components.zip, 10);
  const min = parseInt(minZip, 10);
  const max = parseInt(maxZip, 10);

  return zip >= min && zip <= max;
};

/**
 * Check if an address appears to be an apartment/unit
 * Looks for common apartment indicators
 */
export const isApartment = (address: string): boolean => {
  if (!address) return false;

  const normalized = address.toLowerCase();
  const apartmentIndicators = [
    /\bapt\.?\s*\d+/i,
    /\bunit\.?\s*\d+/i,
    /\b#\s*\d+/i,
    /\bsuite\.?\s*\d+/i,
    /\broom\.?\s*\d+/i,
    /\bfloor\.?\s*\d+/i,
    /\blot\.?\s*\d+/i,
    /\bbuilding\.?\s*[a-z0-9]+/i,
  ];

  return apartmentIndicators.some(pattern => pattern.test(normalized));
};

/**
 * Check if an address appears to be a business
 * Looks for common business indicators
 */
export const isBusiness = (address: string): boolean => {
  if (!address) return false;

  const normalized = address.toLowerCase();
  const businessIndicators = [
    /\bllc\b/,
    /\binc\.?\b/,
    /\bcorp\.?\b/,
    /\bltd\.?\b/,
    /\bco\.?\b/,
    /\bcompany\b/,
    /\bassociates\b/,
    /\bpartners\b/,
    /\boffice\b/,
    /\bdept\.?\b/,
    /\bdepartment\b/,
    /\battn:?\b/,
    /\bc\/o\b/,
  ];

  return businessIndicators.some(pattern => pattern.test(normalized));
};

/**
 * Check if an address is a PO Box
 */
export const isPOBox = (address: string): boolean => {
  if (!address) return false;

  const normalized = address.toLowerCase();
  return /\bp\.?o\.?\s*box\s*\d+/i.test(normalized) || /\bpost\s*office\s*box\s*\d+/i.test(normalized);
};

// ================================
// Regex Pattern Validation
// ================================

/**
 * Check if a string matches a regex pattern
 */
export const matchesPattern = (value: string, pattern: string): boolean => {
  try {
    const regex = new RegExp(pattern);
    return regex.test(value);
  } catch {
    return false;
  }
};

// ================================
// Export validator map for dynamic execution
// ================================

export const VALIDATORS = {
  // Date validators
  date_is_before: isDateBefore,
  date_is_after: isDateAfter,
  date_within_days: isWithinDays,
  date_older_than_days: isOlderThanDays,
  date_in_future: isDateInFuture,
  date_in_past: isDateInPast,
  date_in_range: isDateInRange,

  // Canadian Postal Code SLA validators
  postal_code_has_sla: postalCodeHasSLA,
  postal_code_in_sla_list: postalCodeInSLAList,
  is_valid_canadian_postal_code: isValidCanadianPostalCode,

  // Address validators
  has_complete_address: hasCompleteAddress,
  has_valid_zip: hasValidZip,
  address_in_state: addressInState,
  zip_in_range: zipInRange,
  is_apartment: isApartment,
  is_business: isBusiness,
  is_po_box: isPOBox,

  // Pattern validator
  matches_pattern: matchesPattern,
} as const;

export type ValidatorKey = keyof typeof VALIDATORS;
