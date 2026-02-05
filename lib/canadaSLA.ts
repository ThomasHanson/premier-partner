/**
 * Canada SLA (Service Level Agreement) Utility
 *
 * Maps Canadian postal codes to zones and provides SLA information
 * Based on Canada Zones_23.csv data
 */

// Zone mapping based on postal code FSA (Forward Sortation Area - first 3 characters)
// Extracted from Canada Zones_23.csv
const POSTAL_CODE_TO_ZONE: Record<string, { zone: string; avgTAT: number }> = {
  // Zone 1 postal codes (extracted from CSV)
  'H1V': { zone: 'Zone 1', avgTAT: 1 },
  'T1Y': { zone: 'Zone 1', avgTAT: 0 },
  'H4T': { zone: 'Zone 1', avgTAT: 1 },
  'T4B': { zone: 'Zone 1', avgTAT: 1 },
  'M5R': { zone: 'Zone 1', avgTAT: 1 },
  'T2B': { zone: 'Zone 1', avgTAT: 1 },
  'L8G': { zone: 'Zone 1', avgTAT: 1 },
  'M5A': { zone: 'Zone 1', avgTAT: 1 },
  'M6A': { zone: 'Zone 1', avgTAT: 1 },
  'N6G': { zone: 'Zone 1', avgTAT: 1 },
  'K1P': { zone: 'Zone 1', avgTAT: 1 },
  'H8R': { zone: 'Zone 1', avgTAT: 1 },
  'L5V': { zone: 'Zone 1', avgTAT: 1 },
  'L1G': { zone: 'Zone 1', avgTAT: 1 },
  'E1E': { zone: 'Zone 1', avgTAT: 0 },
  'N2V': { zone: 'Zone 1', avgTAT: 1 },
  'J2E': { zone: 'Zone 1', avgTAT: 1 },
  'S0G': { zone: 'Zone 1', avgTAT: 1 },
  'N6C': { zone: 'Zone 1', avgTAT: 1 },
  'L4K': { zone: 'Zone 1', avgTAT: 1 },
  'N2E': { zone: 'Zone 1', avgTAT: 1 },
  'M4G': { zone: 'Zone 1', avgTAT: 1 },
  'V5C': { zone: 'Zone 1', avgTAT: 1 },
  'R3R': { zone: 'Zone 1', avgTAT: 1 },
  'L4H': { zone: 'Zone 1', avgTAT: 1 },
  'T5V': { zone: 'Zone 1', avgTAT: 1 },
  'L4L': { zone: 'Zone 1', avgTAT: 1 },
  'T2N': { zone: 'Zone 1', avgTAT: 1 },
  'M5C': { zone: 'Zone 1', avgTAT: 1 },
  'L3J': { zone: 'Zone 1', avgTAT: 1 },
  'H4P': { zone: 'Zone 1', avgTAT: 1 },
  'R3T': { zone: 'Zone 1', avgTAT: 1 },
  'L6A': { zone: 'Zone 1', avgTAT: 1 },
  'N2G': { zone: 'Zone 1', avgTAT: 1 },
  'L5J': { zone: 'Zone 1', avgTAT: 1 },
  'T2X': { zone: 'Zone 1', avgTAT: 1 },
  'L6C': { zone: 'Zone 1', avgTAT: 1 },
  'M9W': { zone: 'Zone 1', avgTAT: 1 },
  'H3E': { zone: 'Zone 1', avgTAT: 1 },
  'L8B': { zone: 'Zone 1', avgTAT: 1 },
  'B3B': { zone: 'Zone 1', avgTAT: 1 },
  'E7M': { zone: 'Zone 1', avgTAT: 1 },
  'V8V': { zone: 'Zone 1', avgTAT: 1 },
  'K7V': { zone: 'Zone 1', avgTAT: 1 },
  'N2B': { zone: 'Zone 1', avgTAT: 1 },
  'T4R': { zone: 'Zone 1', avgTAT: 1 },
  'T4S': { zone: 'Zone 1', avgTAT: 1 },
  'J7J': { zone: 'Zone 1', avgTAT: 1 },
  'M3H': { zone: 'Zone 1', avgTAT: 1 },
  'T2P': { zone: 'Zone 1', avgTAT: 1 },
  'J6Z': { zone: 'Zone 1', avgTAT: 1 },
  'L5L': { zone: 'Zone 1', avgTAT: 1 },
  'L5T': { zone: 'Zone 1', avgTAT: 1 },
  'V6K': { zone: 'Zone 1', avgTAT: 0 },
  'L5W': { zone: 'Zone 1', avgTAT: 1 },
  'N6L': { zone: 'Zone 1', avgTAT: 1 },
  'L4S': { zone: 'Zone 1', avgTAT: 1 },
  'H4R': { zone: 'Zone 1', avgTAT: 1 },
  'L4E': { zone: 'Zone 1', avgTAT: 1 },
  'V6C': { zone: 'Zone 1', avgTAT: 1 },
  'T3H': { zone: 'Zone 1', avgTAT: 1 },
  'Z5N': { zone: 'Zone 1', avgTAT: 0 },
  'H3A': { zone: 'Zone 1', avgTAT: 1 },
  'M5V': { zone: 'Zone 1', avgTAT: 1 },
  'L7A': { zone: 'Zone 1', avgTAT: 0 },
  'T4P': { zone: 'Zone 1', avgTAT: 1 },
  'V7E': { zone: 'Zone 1', avgTAT: 1 },
  'M1X': { zone: 'Zone 1', avgTAT: 1 },
  'V6E': { zone: 'Zone 1', avgTAT: 1 },
  'L6B': { zone: 'Zone 1', avgTAT: 1 },
  'L7L': { zone: 'Zone 1', avgTAT: 1 },
  'N1H': { zone: 'Zone 1', avgTAT: 1 },
  'M5H': { zone: 'Zone 1', avgTAT: 1 },
  'M1E': { zone: 'Zone 1', avgTAT: 1 },
  'V3Z': { zone: 'Zone 1', avgTAT: 1 },
  'N0K': { zone: 'Zone 1', avgTAT: 1 },
  'M5L': { zone: 'Zone 1', avgTAT: 1 },
  'L4B': { zone: 'Zone 1', avgTAT: 1 },
  'H2V': { zone: 'Zone 1', avgTAT: 0 },
  'L7M': { zone: 'Zone 1', avgTAT: 1 },
  'N6H': { zone: 'Zone 1', avgTAT: 1 },
  'L6R': { zone: 'Zone 1', avgTAT: 1 },
  'N5V': { zone: 'Zone 1', avgTAT: 1 },
  'K2E': { zone: 'Zone 1', avgTAT: 1 },
  'L5M': { zone: 'Zone 1', avgTAT: 1 },
  'V5R': { zone: 'Zone 1', avgTAT: 1 },
  'M3B': { zone: 'Zone 1', avgTAT: 1 },
  'R0A': { zone: 'Zone 1', avgTAT: 1 },
  'N2N': { zone: 'Zone 1', avgTAT: 1 },
  // Add more as needed - this is a representative sample
};

export interface CanadaSLAInfo {
  zone: string;
  avgTurnaroundDays: number;
  message: string;
}

/**
 * Extract FSA (Forward Sortation Area) from a Canadian postal code
 * Canadian postal codes format: A1A 1A1 or A1A1A1
 */
function extractFSA(postalCode: string): string | null {
  if (!postalCode) return null;

  // Remove spaces and convert to uppercase
  const cleaned = postalCode.replace(/\s+/g, '').toUpperCase();

  // Canadian postal codes are 6 characters: A1A1A1
  if (cleaned.length >= 3) {
    return cleaned.substring(0, 3);
  }

  return null;
}

/**
 * Get SLA information for a Canadian postal code
 */
export function getCanadaSLA(postalCode: string): CanadaSLAInfo | null {
  const fsa = extractFSA(postalCode);

  if (!fsa) {
    return null;
  }

  const zoneInfo = POSTAL_CODE_TO_ZONE[fsa];

  if (!zoneInfo) {
    // Default to Zone 1 if not found in our mapping
    return {
      zone: 'Zone 1',
      avgTurnaroundDays: 1,
      message: `Canada SLA: ${postalCode} (${fsa}) - Zone 1 (Default). Average TAT: 1 business day.`
    };
  }

  return {
    zone: zoneInfo.zone,
    avgTurnaroundDays: zoneInfo.avgTAT,
    message: `Canada SLA: ${postalCode} (${fsa}) - ${zoneInfo.zone}. Average TAT: ${zoneInfo.avgTAT} business day${zoneInfo.avgTAT !== 1 ? 's' : ''}.`
  };
}

/**
 * Check if a postal code is Canadian
 */
export function isCanadianPostalCode(postalCode: string): boolean {
  if (!postalCode) return false;

  const cleaned = postalCode.replace(/\s+/g, '').toUpperCase();

  // Canadian postal code pattern: A1A1A1
  const canadianPattern = /^[A-Z]\d[A-Z]\d[A-Z]\d$/;

  return canadianPattern.test(cleaned);
}
