import { ThemeColors } from './colors';
import { radius, spacing } from './primitives';

/**
 * Component tokens: layer ke-3 untuk memetakan semantic tokens ke komponen spesifik.
 */
export function createComponentTokens(colors: ThemeColors) {
  return {
    tabBar: {
      background: colors.background,
      borderColor: colors.border,
      activeTint: colors.primary,
      activePillBg: colors.primarySoft,
      inactiveTint: colors.textSecondary,
      height: 64,
      horizontalInset: spacing.lg,
      bottomOffset: spacing.md,
      borderRadius: radius.full,
      shadowColor: '#000000',
    },
    balanceCard: {
      background: colors.darkCard,
      titleColor: colors.textMutedOnDark,
      valueColor: colors.textOnDark,
      borderRadius: radius.lg,
      padding: spacing.lg,
    },
    transactionRow: {
      background: colors.surface,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
    },
    budgetProgress: {
      trackBackground: colors.surfaceAlt,
      safeFill: colors.safeFill,
      warningFill: colors.warningFill,
      dangerFill: colors.expenseFill,
      height: 8,
      borderRadius: radius.full,
    },
    buttonPrimary: {
      background: colors.primary,
      textColor: colors.onPrimary,
      borderRadius: radius.md,
      minHeight: 48,
    },
  };
}

export type ComponentTokens = ReturnType<typeof createComponentTokens>;
