import React, { useEffect, useState } from 'react';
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
import {
  iconSizes,
  radius,
  spacing,
  touchTarget,
  typography,
  useTheme,
} from '../theme';
import { Account, AccountType } from '../types/finance';
import { formatRupiah } from '../utils/formatters';

const ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'cash', label: 'Tunai' },
  { value: 'bank', label: 'Bank' },
  { value: 'ewallet', label: 'E-Wallet' },
  { value: 'other', label: 'Lainnya' },
];

interface CreateAccountModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (input: {
    name: string;
    type: AccountType;
    balance: number;
  }) => Promise<void>;
}

export function CreateAccountModal({
  visible,
  onClose,
  onSubmit,
}: CreateAccountModalProps) {
  const { colors, components } = useTheme();
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('bank');
  const [balanceText, setBalanceText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setName('');
      setType('bank');
      setBalanceText('');
      setError(null);
    }
  }, [visible]);

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Nama akun wajib diisi.');
      return;
    }
    const parsedBalance = balanceText.trim()
      ? Number(balanceText.replace(/[^0-9]/g, ''))
      : 0;
    if (Number.isNaN(parsedBalance) || parsedBalance < 0) {
      setError('Saldo awal tidak valid.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      await onSubmit({ name: trimmed, type, balance: parsedBalance });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan akun.');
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
              Tambah Akun Baru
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
              Nama Akun
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Contoh: BCA, GoPay, Dompet"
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
              Jenis Akun
            </Text>
            <View style={styles.chipRow}>
              {ACCOUNT_TYPES.map((item) => {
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
              Saldo Awal (Rp)
            </Text>
            <TextInput
              value={balanceText}
              onChangeText={setBalanceText}
              keyboardType="numeric"
              placeholder="0"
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
                {submitting ? 'Menyimpan...' : 'Simpan Akun'}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

interface TransferModalProps {
  visible: boolean;
  accounts: Account[];
  onClose: () => void;
  onSubmit: (input: {
    fromAccountId: number;
    toAccountId: number;
    amount: number;
    note: string;
  }) => Promise<void>;
}

export function TransferModal({
  visible,
  accounts,
  onClose,
  onSubmit,
}: TransferModalProps) {
  const { colors, components } = useTheme();
  const [fromId, setFromId] = useState<number | null>(null);
  const [toId, setToId] = useState<number | null>(null);
  const [amountText, setAmountText] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setFromId(accounts[0]?.id ?? null);
      setToId(accounts[1]?.id ?? accounts[0]?.id ?? null);
      setAmountText('');
      setNote('');
      setError(null);
    }
  }, [visible, accounts]);

  const handleTransfer = async () => {
    if (!fromId || !toId) {
      setError('Pilih akun asal dan akun tujuan.');
      return;
    }
    if (fromId === toId) {
      setError('Akun tujuan harus berbeda dari akun asal.');
      return;
    }
    const parsedAmount = Number(amountText.replace(/[^0-9]/g, ''));
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      setError('Nominal transfer harus lebih dari 0.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      await onSubmit({
        fromAccountId: fromId,
        toAccountId: toId,
        amount: parsedAmount,
        note: note.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses transfer.');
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
              Transfer Antar Akun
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
              Dari Akun
            </Text>
            <View style={styles.chipRow}>
              {accounts.map((acc) => {
                const selected = acc.id === fromId;
                return (
                  <Pressable
                    key={`from-${acc.id}`}
                    accessibilityRole="button"
                    onPress={() => setFromId(acc.id)}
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
                      {acc.name} ({formatRupiah(acc.balance)})
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={[styles.label, { color: colors.textPrimary }]}>
              Ke Akun
            </Text>
            <View style={styles.chipRow}>
              {accounts.map((acc) => {
                const selected = acc.id === toId;
                return (
                  <Pressable
                    key={`to-${acc.id}`}
                    accessibilityRole="button"
                    onPress={() => setToId(acc.id)}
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

            <Text style={[styles.label, { color: colors.textPrimary }]}>
              Nominal (Rp)
            </Text>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="numeric"
              placeholder="100000"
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
              placeholder="Contoh: Tarik tunai ATM"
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
              onPress={handleTransfer}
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
                {submitting ? 'Memproses...' : 'Kirim Transfer'}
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
    maxHeight: '85%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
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
