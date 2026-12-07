import React, { useEffect, useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CreateTransactionInput } from '../db/repositories';
import {
  iconSizes,
  radius,
  spacing,
  touchTarget,
  typography,
  useTheme,
} from '../theme';
import { Account, Category, TransactionType } from '../types/finance';

interface TransactionModalProps {
  visible: boolean;
  accounts: Account[];
  categories: Category[];
  onClose: () => void;
  onSubmit: (input: CreateTransactionInput) => Promise<void>;
}

const TX_TYPES: { value: TransactionType; label: string }[] = [
  { value: 'expense', label: 'Pengeluaran' },
  { value: 'income', label: 'Pemasukan' },
  { value: 'transfer', label: 'Transfer' },
];

export function TransactionModal({
  visible,
  accounts,
  categories,
  onClose,
  onSubmit,
}: TransactionModalProps) {
  const { colors, components } = useTheme();

  const [type, setType] = useState<TransactionType>('expense');
  const [title, setTitle] = useState('');
  const [amountText, setAmountText] = useState('');
  const [accountId, setAccountId] = useState<number | null>(null);
  const [toAccountId, setToAccountId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [date, setDate] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const filteredCategories = useMemo(
    () =>
      type === 'transfer'
        ? []
        : categories.filter((cat) => cat.type === type),
    [categories, type]
  );

  useEffect(() => {
    if (visible) {
      const today = new Date().toISOString().slice(0, 10);
      setType('expense');
      setTitle('');
      setAmountText('');
      setAccountId(accounts[0]?.id ?? null);
      setToAccountId(accounts[1]?.id ?? accounts[0]?.id ?? null);
      const firstExpense = categories.find((c) => c.type === 'expense');
      setCategoryId(firstExpense?.id ?? null);
      setDate(today);
      setNote('');
      setError(null);
    }
  }, [visible, accounts, categories]);

  useEffect(() => {
    if (type === 'transfer') {
      setCategoryId(null);
    } else {
      const firstMatch = categories.find((c) => c.type === type);
      setCategoryId(firstMatch?.id ?? null);
    }
  }, [type, categories]);

  const handleSave = async () => {
    const parsedAmount = Number(amountText.replace(/[^0-9]/g, ''));
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Nominal harus lebih dari 0.');
      return;
    }
    if (!accountId) {
      setError('Pilih akun terlebih dahulu.');
      return;
    }
    if (type === 'transfer') {
      if (!toAccountId || toAccountId === accountId) {
        setError('Akun tujuan transfer harus berbeda dari akun asal.');
        return;
      }
    }

    const trimmedTitle =
      title.trim() ||
      (type === 'transfer'
        ? 'Transfer Antar Akun'
        : categories.find((c) => c.id === categoryId)?.name ?? 'Transaksi');

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
      setError('Format tanggal harus YYYY-MM-DD (contoh: 2026-12-07).');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      await onSubmit({
        type,
        amount: parsedAmount,
        title: trimmedTitle,
        note: note.trim() || null,
        categoryId: type === 'transfer' ? null : categoryId,
        accountId,
        toAccountId: type === 'transfer' ? toAccountId : null,
        date: date.trim(),
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan transaksi.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.backdrop}
      >
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.background,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.textPrimary }]}>
              Tambah Transaksi
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Tutup"
              hitSlop={touchTarget.hitSlop}
              onPress={onClose}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
            >
              <Ionicons
                name="close"
                size={iconSizes.lg}
                color={colors.textSecondary}
              />
            </Pressable>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={[styles.label, { color: colors.textPrimary }]}>
              Jenis Transaksi
            </Text>
            <View style={styles.chipRow}>
              {TX_TYPES.map((item) => {
                const selected = item.value === type;
                return (
                  <Pressable
                    key={item.value}
                    accessibilityRole="button"
                    onPress={() => setType(item.value)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected
                          ? colors.primary
                          : colors.surface,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: selected
                            ? colors.onPrimary
                            : colors.textPrimary,
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.textPrimary }]}>
              Nominal (Rp)
            </Text>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="numeric"
              placeholder="50000"
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.textPrimary }]}>
              Judul / Keterangan
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Contoh: Makan Siang, Gaji Bulanan"
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />

            {type !== 'transfer' && filteredCategories.length > 0 && (
              <>
                <Text style={[styles.label, { color: colors.textPrimary }]}>
                  Kategori
                </Text>
                <View style={styles.chipRow}>
                  {filteredCategories.map((cat) => {
                    const selected = cat.id === categoryId;
                    return (
                      <Pressable
                        key={cat.id}
                        accessibilityRole="button"
                        onPress={() => setCategoryId(cat.id)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: selected
                              ? colors.primary
                              : colors.surface,
                            borderColor: selected
                              ? colors.primary
                              : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            {
                              color: selected
                                ? colors.onPrimary
                                : colors.textPrimary,
                            },
                          ]}
                        >
                          {cat.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}

            <Text style={[styles.label, { color: colors.textPrimary }]}>
              {type === 'transfer' ? 'Dari Akun' : 'Akun / Dompet'}
            </Text>
            <View style={styles.chipRow}>
              {accounts.map((acc) => {
                const selected = acc.id === accountId;
                return (
                  <Pressable
                    key={`acc-${acc.id}`}
                    accessibilityRole="button"
                    onPress={() => setAccountId(acc.id)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: selected
                          ? colors.primary
                          : colors.surface,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        {
                          color: selected
                            ? colors.onPrimary
                            : colors.textPrimary,
                        },
                      ]}
                    >
                      {acc.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {type === 'transfer' && (
              <>
                <Text style={[styles.label, { color: colors.textPrimary }]}>
                  Ke Akun
                </Text>
                <View style={styles.chipRow}>
                  {accounts.map((acc) => {
                    const selected = acc.id === toAccountId;
                    return (
                      <Pressable
                        key={`to-${acc.id}`}
                        accessibilityRole="button"
                        onPress={() => setToAccountId(acc.id)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: selected
                              ? colors.primary
                              : colors.surface,
                            borderColor: selected
                              ? colors.primary
                              : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            {
                              color: selected
                                ? colors.onPrimary
                                : colors.textPrimary,
                            },
                          ]}
                        >
                          {acc.name}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}

            <Text style={[styles.label, { color: colors.textPrimary }]}>
              Tanggal (YYYY-MM-DD)
            </Text>
            <TextInput
              value={date}
              onChangeText={setDate}
              placeholder="2026-12-07"
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />

            <Text style={[styles.label, { color: colors.textPrimary }]}>
              Catatan (Opsional)
            </Text>
            <TextInput
              value={note}
              onChangeText={setNote}
              placeholder="Tambahkan catatan jika perlu"
              placeholderTextColor={colors.textSecondary}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />

            {error ? (
              <Text style={[styles.errorText, { color: colors.expense }]}>
                {error}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              disabled={submitting}
              onPress={handleSave}
              style={({ pressed }) => [
                styles.submitBtn,
                {
                  backgroundColor: components.buttonPrimary.background,
                  opacity: submitting ? 0.6 : pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.submitText,
                  { color: components.buttonPrimary.textColor },
                ]}
              >
                {submitting ? 'Menyimpan...' : 'Simpan Transaksi'}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: 1,
    padding: spacing.lg,
    maxHeight: '90%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  sheetTitle: {
    ...typography.sectionTitle,
  },
  label: {
    ...typography.bodyMedium,
    marginBottom: spacing.xs,
    marginTop: spacing.md,
  },
  input: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: touchTarget.minSize,
    ...typography.body,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 40,
    justifyContent: 'center',
  },
  chipText: {
    ...typography.caption,
    fontWeight: '600',
  },
  errorText: {
    ...typography.caption,
    marginTop: spacing.md,
    fontWeight: '600',
  },
  submitBtn: {
    marginTop: spacing.xl,
    marginBottom: spacing.md,
    borderRadius: radius.md,
    minHeight: touchTarget.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    ...typography.bodyMedium,
  },
});
