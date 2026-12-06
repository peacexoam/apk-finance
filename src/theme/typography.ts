/**
 * Typography scale dengan lineHeight eksplisit dan tabular-nums untuk angka keuangan.
 */
export const typography = {
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '700' as const,
  },
  sectionTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700' as const,
  },
  balanceLarge: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '700' as const,
    fontVariant: ['tabular-nums'] as ['tabular-nums'],
  },
  amount: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '600' as const,
    fontVariant: ['tabular-nums'] as ['tabular-nums'],
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400' as const,
  },
  bodyMedium: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600' as const,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400' as const,
  },
} as const;
