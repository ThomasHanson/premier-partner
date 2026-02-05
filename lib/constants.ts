/**
 * Application Constants
 *
 * Centralized constants for consistent UX across the extension
 */

// ==================== MODAL/DIALOG SIZES ====================

/**
 * Standard modal width classes
 * Use these consistently across all modals for professional appearance
 */
export const MODAL_SIZES = {
  /** Small modals - Simple confirmations, category creation */
  SMALL: 'sm:max-w-lg',

  /** Medium modals - Standard forms (buttons, variables, notifications) */
  MEDIUM: 'sm:max-w-2xl',

  /** Large modals - Rich content editors (templates) */
  LARGE: 'sm:max-w-4xl',
} as const;

/**
 * Standard modal heights for content-heavy dialogs
 */
export const MODAL_HEIGHTS = {
  /** Standard height for scrollable modals */
  STANDARD: 'h-[85vh]',

  /** Max height for form content areas */
  FORM_CONTENT: 'max-h-[70vh]',
} as const;

// ==================== SEVERITY/NOTIFICATION COLORS ====================

/**
 * Notification/Alert severity color classes
 * Consistent across AddNotificationModal and NotificationArea
 *
 * These use Tailwind classes but are centralized to prevent duplication
 */
export const SEVERITY_COLORS = {
  info: 'bg-blue-50 border-blue-300 text-blue-800 dark:bg-blue-900/20 dark:border-blue-700/50 dark:text-blue-300',
  warning: 'bg-yellow-50 border-yellow-300 text-yellow-800 dark:bg-yellow-900/20 dark:border-yellow-700/50 dark:text-yellow-300',
  error: '', // Uses Alert variant="destructive" from shadcn
  success: 'bg-green-50 border-green-300 text-green-800 dark:bg-green-900/20 dark:border-green-700/50 dark:text-green-300',
} as const;

/**
 * Icon colors using theme-aware classes when possible
 */
export const ICON_COLORS = {
  destructive: 'text-destructive',
  muted: 'text-muted-foreground',
  primary: 'text-primary',
  success: 'text-green-600 dark:text-green-400',
  warning: 'text-yellow-600 dark:text-yellow-400',
} as const;

// ==================== SPACING ====================

/**
 * Standard spacing for form elements
 */
export const FORM_SPACING = {
  /** Spacing between form fields */
  FIELD_GAP: 'space-y-4',

  /** Padding for form containers */
  CONTAINER_PADDING: 'py-4',

  /** Padding for scrollable form content */
  SCROLLABLE_PADDING: 'pr-3',

  /** Margin for error alerts in forms */
  ERROR_MARGIN: 'mb-4',
} as const;

/**
 * Standard spacing for lists and grids
 */
export const LIST_SPACING = {
  ITEM_GAP: 'space-y-2',
  GRID_GAP: 'gap-4',
} as const;

// ==================== BORDER/VISUAL ====================

/**
 * Standard border classes for consistency
 */
export const BORDERS = {
  DEFAULT: 'border',
  MUTED: 'border border-border',
  ACCENT: 'border-2 border-primary',
} as const;

// ==================== ELEMENT PICKER ====================

/**
 * Element picker configuration
 */
export const ELEMENT_PICKER = {
  /** Max elements to highlight during selector test */
  MAX_HIGHLIGHT_COUNT: 10,

  /** How long to show highlight (ms) */
  HIGHLIGHT_DURATION: 2000,

  /** Z-index for overlay */
  OVERLAY_Z_INDEX: 999998,

  /** Z-index for highlight box */
  HIGHLIGHT_Z_INDEX: 999999,

  /** Highlight border color */
  HIGHLIGHT_COLOR: '#3b82f6',

  /** Success highlight color */
  SUCCESS_COLOR: '#10b981',
} as const;

// ==================== ANIMATION ====================

/**
 * Standard animation durations (in ms)
 */
export const ANIMATION = {
  FAST: 150,
  NORMAL: 300,
  SLOW: 500,
} as const;

// ==================== ICONS ====================

/**
 * Standard icon sizes
 */
export const ICON_SIZES = {
  SMALL: 'h-4 w-4',
  MEDIUM: 'h-5 w-5',
  LARGE: 'h-6 w-6',
} as const;

/**
 * Standard icon spacing in buttons
 */
export const ICON_BUTTON_SPACING = {
  /** Icon to the left of text */
  LEFT: 'mr-2',

  /** Icon to the right of text */
  RIGHT: 'ml-2',
} as const;

// ==================== VALIDATION ====================

/**
 * Common validation patterns
 */
export const VALIDATION = {
  /** Min length for names/titles */
  MIN_NAME_LENGTH: 1,

  /** Max length for names/titles */
  MAX_NAME_LENGTH: 100,

  /** Max length for descriptions */
  MAX_DESCRIPTION_LENGTH: 500,
} as const;
