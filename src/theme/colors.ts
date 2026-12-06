import { palette } from './primitives';

/**
 * Semantic color tokens: memetakan warna primitif ke tujuan UI
 * dengan jaminan kontras WCAG AA (>= 4.5:1 teks normal, >= 3:1 non-teks).
 */
export interface ThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  darkCard: string;
  primary: string;
  primaryAccent: string;
  primarySoft: string;
  onPrimary: string;
  textPrimary: string;
  textSecondary: string;
  textOnDark: string;
  textMutedOnDark: string;
  border: string;
  income: string;
  incomeFill: string;
  expense: string;
  expenseFill: string;
  warning: string;
  warningFill: string;
  safe: string;
  safeFill: string;
}

export const lightColors: ThemeColors = {
  background: palette.white,
  surface: palette.slate100,
  surfaceAlt: palette.teal50,
  darkCard: palette.charcoal800,
  primary: palette.teal700, // 5.47:1 vs white (WCAG AA PASS)
  primaryAccent: palette.teal500, // Untuk progress bar / grafik non-teks
  primarySoft: palette.teal100,
  onPrimary: palette.white,
  textPrimary: palette.slate900, // 17.74:1 vs white
  textSecondary: palette.slate500, // 4.83:1 vs white
  textOnDark: palette.white,
  textMutedOnDark: palette.slate400,
  border: palette.slate200,
  income: palette.emerald700, // 5.48:1 vs white
  incomeFill: palette.emerald500,
  expense: palette.red700, // 6.47:1 vs white
  expenseFill: palette.red500,
  warning: palette.amber700, // 5.02:1 vs white
  warningFill: palette.amber500,
  safe: palette.teal700,
  safeFill: palette.teal500,
};

export const darkColors: ThemeColors = {
  background: palette.charcoal950,
  surface: palette.charcoal900,
  surfaceAlt: palette.charcoal925,
  darkCard: palette.obsidian,
  primary: palette.teal600, // 7.33:1 vs #111616
  primaryAccent: palette.teal400,
  primarySoft: palette.teal900,
  onPrimary: palette.charcoal950,
  textPrimary: palette.slate50,
  textSecondary: palette.slate400, // 7.19:1 vs #111616, 6.36:1 vs #1C2222
  textOnDark: palette.white,
  textMutedOnDark: palette.slate400,
  border: palette.slate800,
  income: palette.emerald400,
  incomeFill: palette.emerald400,
  expense: palette.red400,
  expenseFill: palette.red400,
  warning: palette.amber400,
  warningFill: palette.amber400,
  safe: palette.teal400,
  safeFill: palette.teal400,
};
