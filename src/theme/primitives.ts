/**
 * Primitive design tokens: raw values only (never reference directly in UI components).
 * Mengikuti ritme spacing 4/8dp dan target sentuh minimum mobile (48dp).
 */
export const palette = {
  white: '#FFFFFF',
  black: '#000000',

  // Brand Teal (sesuai identitas Figma)
  teal50: '#EBF5F4',
  teal100: '#D7F3F0',
  teal400: '#2DD4BF',
  teal500: '#12B5A6',
  teal600: '#14B8A6',
  teal700: '#0F766E', // WCAG AA >= 4.5:1 di atas putih & untuk teks putih di atas tombol
  teal900: '#134E4A',

  // Neutrals
  slate50: '#F8FAFA',
  slate100: '#F4F7F7',
  slate200: '#E5E7EB',
  slate400: '#9CA3AF',
  slate500: '#6B7280',
  slate800: '#2D3737',
  slate900: '#111827',

  // Dark Surfaces
  charcoal800: '#1F2424',
  charcoal900: '#1C2222',
  charcoal925: '#172827',
  charcoal950: '#111616',
  obsidian: '#0B0E0E',

  // Semantic Status (Light mode text menggunakan shade 700 agar >= 4.5:1)
  emerald400: '#34D399',
  emerald500: '#10B981',
  emerald700: '#047857',

  red400: '#F87171',
  red500: '#EF4444',
  red700: '#B91C1C',

  amber400: '#FBBF24',
  amber500: '#F59E0B',
  amber700: '#B45309',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

export const iconSizes = {
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
} as const;

export const touchTarget = {
  minSize: 48,
  hitSlop: { top: 8, bottom: 8, left: 8, right: 8 },
} as const;

export const motion = {
  pressDurationMs: 120,
  transitionDurationMs: 220,
} as const;
