/**
 * Design System Constants
 *
 * Centralized constants for consistent theming, spacing, and styling
 * across the entire extension.
 */

// Spacing System (based on Tailwind's spacing scale)
export const Spacing = {
  xs: '0.25rem',    // 4px
  sm: '0.5rem',     // 8px
  md: '1rem',       // 16px
  lg: '1.5rem',     // 24px
  xl: '2rem',       // 32px
  '2xl': '3rem',    // 48px
  '3xl': '4rem',    // 64px
} as const;

// Tailwind spacing classes for component props
export const SpacingClasses = {
  xs: 'space-y-1',
  sm: 'space-y-2',
  md: 'space-y-4',
  lg: 'space-y-6',
  xl: 'space-y-8',
  '2xl': 'space-y-12',
  '3xl': 'space-y-16',
} as const;

// Gap classes for flex/grid
export const GapClasses = {
  xs: 'gap-1',
  sm: 'gap-2',
  md: 'gap-4',
  lg: 'gap-6',
  xl: 'gap-8',
} as const;

// Padding classes
export const PaddingClasses = {
  xs: 'p-1',
  sm: 'p-2',
  md: 'p-4',
  lg: 'p-6',
  xl: 'p-8',
} as const;

// Border Radius
export const BorderRadius = {
  none: '0',
  sm: 'calc(var(--radius) - 4px)',
  md: 'calc(var(--radius) - 2px)',
  lg: 'var(--radius)',
  full: '9999px',
} as const;

// Font Sizes
export const FontSizes = {
  xs: '0.75rem',      // 12px
  sm: '0.875rem',     // 14px
  base: '1rem',       // 16px
  lg: '1.125rem',     // 18px
  xl: '1.25rem',      // 20px
  '2xl': '1.5rem',    // 24px
  '3xl': '1.875rem',  // 30px
  '4xl': '2.25rem',   // 36px
} as const;

// Font Weight
export const FontWeights = {
  normal: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

// Z-Index layers
export const ZIndex = {
  base: 0,
  dropdown: 10,
  sticky: 20,
  fixed: 30,
  overlay: 40,
  modal: 50,
  popover: 60,
  tooltip: 70,
} as const;

// Animation Durations
export const Durations = {
  fast: '150ms',
  normal: '300ms',
  slow: '500ms',
} as const;

// Transitions
export const Transitions = {
  default: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
  fast: 'all 0.15s cubic-bezier(0.4, 0, 0.2, 1)',
  slow: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
} as const;

// Breakpoints (for responsive design if needed)
export const Breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
} as const;

// Component-specific constants
export const Components = {
  // Card
  card: {
    padding: PaddingClasses.lg,
    spacing: SpacingClasses.md,
    borderRadius: BorderRadius.lg,
  },

  // Button
  button: {
    paddingX: 'px-4',
    paddingY: 'py-2',
    height: 'h-10',
    heightSm: 'h-9',
    heightLg: 'h-11',
    gap: GapClasses.sm,
  },

  // Input
  input: {
    height: 'h-10',
    padding: 'px-3 py-2',
    borderRadius: BorderRadius.md,
  },

  // Dialog/Modal
  dialog: {
    maxWidth: 'max-w-lg',
    padding: PaddingClasses.lg,
    spacing: SpacingClasses.md,
  },

  // Table
  table: {
    cellPadding: 'p-4',
    headerPadding: 'px-4 py-3',
    spacing: SpacingClasses.xs,
  },

  // Tabs
  tabs: {
    listPadding: 'p-1',
    triggerPadding: 'px-3 py-1.5',
    contentPadding: 'p-6',
    spacing: SpacingClasses.md,
  },

  // Form
  form: {
    fieldSpacing: SpacingClasses.md,
    labelSpacing: SpacingClasses.xs,
    sectionSpacing: SpacingClasses.lg,
  },

  // List
  list: {
    itemPadding: 'p-3',
    itemSpacing: SpacingClasses.sm,
    gap: GapClasses.md,
  },
} as const;

// Layout constants
export const Layout = {
  containerMaxWidth: '1200px',
  sidebarWidth: '256px',
  headerHeight: '64px',
  footerHeight: '80px',
  contentPadding: PaddingClasses.lg,

  // Tab and page-specific layouts
  tabContainer: 'p-4',
  emailLayout: 'p-4',
  preferencePage: 'p-6',
  sectionGap: 'space-y-6',
  cardGap: 'space-y-4',
} as const;

// Extension-specific constants
export const Extension = {
  minWidth: 400,
  defaultWidth: 800,
  maxWidth: 1200,
  popupMinHeight: '400px',
  popupMaxHeight: '600px',
} as const;

// Icon sizes
export const IconSizes = {
  xs: 'h-3 w-3',
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
  xl: 'h-8 w-8',
} as const;

// Theme-aware component classes
export const ThemeClasses = {
  // Card with proper theming
  card: 'bg-card text-card-foreground border border-border rounded-lg',

  // Page/section backgrounds
  pageBackground: 'bg-background text-foreground',
  sectionBackground: 'bg-muted/10',

  // Interactive elements
  hover: 'hover:bg-accent hover:text-accent-foreground transition-colors',
  active: 'active:bg-accent/90',

  // Inputs and form elements
  input: 'bg-background border-input text-foreground placeholder:text-muted-foreground',

  // Separators and dividers
  separator: 'bg-border',

  // Status colors
  success: 'bg-green-500/10 text-green-700 dark:text-green-400',
  warning: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  error: 'bg-red-500/10 text-red-700 dark:text-red-400',
  info: 'bg-blue-500/10 text-blue-700 dark:text-blue-400',
} as const;

// Helper to generate consistent class strings
export const classHelper = {
  card: () => `${ThemeClasses.card} ${Components.card.padding} ${Components.card.spacing}`,
  button: (size: 'sm' | 'md' | 'lg' = 'md') => {
    const height = size === 'sm' ? Components.button.heightSm :
                   size === 'lg' ? Components.button.heightLg :
                   Components.button.height;
    return `${height} ${Components.button.paddingX} ${Components.button.paddingY}`;
  },
  input: () => `${ThemeClasses.input} ${Components.input.height} ${Components.input.padding}`,
  formField: () => Components.form.fieldSpacing,
  listItem: () => `${Components.list.itemPadding} ${Components.list.itemSpacing}`,

  // Layout helpers
  pageContainer: () => `${ThemeClasses.pageBackground} ${Layout.preferencePage} ${Layout.sectionGap}`,
  tabContent: () => `${Layout.tabContainer}`,
  section: () => Layout.sectionGap,
};

// Export types for TypeScript
export type SpacingKey = keyof typeof Spacing;
export type FontSizeKey = keyof typeof FontSizes;
export type ZIndexKey = keyof typeof ZIndex;
