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
import { Category } from '../types/finance';

const CATEGORY_ICONS: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
}[] = [
  { icon: 'fast-food-outline', label: 'Makan' },
  { icon: 'cart-outline', label: 'Belanja' },
  { icon: 'car-outline', label: 'Transport' },
  { icon: 'home-outline', label: 'Tagihan' },
  { icon: 'medkit-outline', label: 'Kesehatan' },
  { icon: 'sparkles-outline', label: 'Extra' },
];

interface BudgetModalProps {
  visible: boolean;
  editingCategory: Category | null;
  onClose: () => void;
  onCreate: (input: {
    name: string;
    icon: string;
    budgetLimit: number;
  }) => Promise<void>;
  onUpdateLimit: (categoryId: number, budgetLimit: number) => Promise<void>;
  onDelete?: (categoryId: number) => Promise<void>;
}

export function BudgetModal({
  visible,
  editingCategory,
  onClose,
  onCreate,
  onUpdateLimit,
  onDelete,
}: BudgetModalProps) {
  const { colors, components } = useTheme();
  const [name, setName] = useState('');
  const [limitText, setLimitText] = useState('');
  const [selectedIcon, setSelectedIcon] =
    useState<keyof typeof Ionicons.glyphMap>('fast-food-outline');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      if (editingCategory) {
        setName(editingCategory.name);
        setLimitText(
          editingCategory.budgetLimit ? String(editingCategory.budgetLimit) : ''
        );
        setSelectedIcon(
          (editingCategory.icon as keyof typeof Ionicons.glyphMap) ??
            'pricetag-outline'
        );
      } else {
        setName('');
        setLimitText('');
        setSelectedIcon('fast-food-outline');
      }
      setError(null);
    }
  }, [visible, editingCategory]);

  const handleSave = async () => {
    const parsedLimit = Number(limitText.replace(/[^0-9]/g, ''));
    if (Number.isNaN(parsedLimit) || parsedLimit <= 0) {
      setError('Batas budget harus lebih dari 0.');
      return;
    }

    if (!editingCategory && !name.trim()) {
      setError('Nama kategori wajib diisi.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      if (editingCategory) {
        await onUpdateLimit(editingCategory.id, parsedLimit);
      } else {
        await onCreate({
          name: name.trim(),
          icon: selectedIcon,
          budgetLimit: parsedLimit,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan budget.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingCategory || !onDelete) {
      return;
    }
    try {
      setSubmitting(true);
      await onDelete(editingCategory.id);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menghapus kategori.'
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
              {editingCategory ? `Edit Budget: ${editingCategory.name}` : 'Tambah Kategori Budget'}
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
            {!editingCategory && (
              <>
                <Text style={[styles.label, { color: colors.textPrimary }]}>
                  Nama Kategori
                </Text>
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Contoh: Transportasi, Belanja"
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
                  Pilih Ikon
                </Text>
                <View style={styles.chipRow}>
                  {CATEGORY_ICONS.map((item) => {
                    const active = item.icon === selectedIcon;
                    return (
                      <Pressable
                        key={item.icon}
                        accessibilityRole="button"
                        onPress={() => setSelectedIcon(item.icon)}
                        style={[
                          styles.iconChip,
                          {
                            backgroundColor: active
                              ? colors.primary
                              : colors.surface,
                            borderColor: active
                              ? colors.primary
                              : colors.border,
                          },
                        ]}
                      >
                        <Ionicons
                          name={item.icon}
                          size={iconSizes.md}
                          color={active ? colors.onPrimary : colors.textPrimary}
                        />
                        <Text
                          style={[
                            styles.chipText,
                            {
                              color: active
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
              </>
            )}

            <Text style={[styles.label, { color: colors.textPrimary }]}>
              Batas Budget Bulanan (Rp)
            </Text>
            <TextInput
              value={limitText}
              onChangeText={setLimitText}
              keyboardType="numeric"
              placeholder="1000000"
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
                {submitting ? 'Menyimpan...' : 'Simpan Budget'}
              </Text>
            </Pressable>

            {editingCategory && onDelete && (
              <Pressable
                accessibilityRole="button"
                disabled={submitting}
                onPress={handleDelete}
                style={({ pressed }) => [
                  styles.deleteBtn,
                  {
                    borderColor: colors.expense,
                    opacity: submitting ? 0.6 : pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text style={[styles.deleteText, { color: colors.expense }]}>
                  Hapus Kategori
                </Text>
              </Pressable>
            )}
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
  iconChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 40,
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
    marginBottom: spacing.sm,
    borderRadius: radius.md,
    minHeight: touchTarget.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    ...typography.bodyMedium,
  },
  deleteBtn: {
    marginTop: spacing.xs,
    marginBottom: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    minHeight: touchTarget.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: {
    ...typography.bodyMedium,
  },
});
