export interface ThemeColors {
  background: string;
  surface: string;
  surfaceAlt: string;
  darkCard: string;
  primary: string;
  primaryLight: string;
  primarySoft: string;
  textPrimary: string;
  textSecondary: string;
  textOnDark: string;
  textMutedOnDark: string;
  border: string;
  income: string;
  expense: string;
  warning: string;
  safe: string;
}

export const lightColors: ThemeColors = {
  background: '#FFFFFF',
  surface: '#F4F7F7',
  surfaceAlt: '#EBF5F4',
  darkCard: '#1F2424',
  primary: '#12B5A6',
  primaryLight: '#2DD4BF',
  primarySoft: '#D7F3F0',
  textPrimary: '#111827',
  textSecondary: '#6B7280',
  textOnDark: '#FFFFFF',
  textMutedOnDark: '#9CA3AF',
  border: '#E5E7EB',
  income: '#10B981',
  expense: '#EF4444',
  warning: '#F59E0B',
  safe: '#12B5A6',
};

export const darkColors: ThemeColors = {
  background: '#111616',
  surface: '#1C2222',
  surfaceAlt: '#172827',
  darkCard: '#0B0E0E',
  primary: '#14B8A6',
  primaryLight: '#2DD4BF',
  primarySoft: '#134E4A',
  textPrimary: '#F9FAFB',
  textSecondary: '#9CA3AF',
  textOnDark: '#FFFFFF',
  textMutedOnDark: '#9CA3AF',
  border: '#2D3737',
  income: '#34D399',
  expense: '#F87171',
  warning: '#FBBF24',
  safe: '#2DD4BF',
};
