import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { radius, spacing, touchTarget, typography, useTheme } from '../theme';
import { formatThousandsInput } from '../utils/formatters';

interface CurrencyInputProps {
  value: string;
  onChangeText: (formatted: string) => void;
  placeholder?: string;
}

export function CurrencyInput({
  value,
  onChangeText,
  placeholder = '0',
}: CurrencyInputProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      <Text style={[styles.prefix, { color: colors.textSecondary }]}>Rp.</Text>
      <TextInput
        value={value}
        onChangeText={(raw) => onChangeText(formatThousandsInput(raw))}
        keyboardType="numeric"
        placeholder={placeholder}
        placeholderTextColor={colors.textSecondary}
        style={[styles.input, { color: colors.textPrimary }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: touchTarget.minSize,
    gap: spacing.xs,
  },
  prefix: {
    ...typography.bodyMedium,
  },
  input: {
    flex: 1,
    ...typography.bodyMedium,
    fontVariant: ['tabular-nums'],
    paddingVertical: spacing.sm,
  },
});
