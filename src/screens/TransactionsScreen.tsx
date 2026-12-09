import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import {
  CompositeNavigationProp,
  useNavigation,
} from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppDialog } from '../components/AppDialog';
import { TransactionModal } from '../components/TransactionModal';
import { useFinance } from '../context/FinanceContext';
import { TransactionWithMeta } from '../db/repositories';
import { MainTabParamList, RootStackParamList } from '../navigation/RootNavigator';
import {
  iconSizes,
  radius,
  spacing,
  touchTarget,
  typography,
  useTheme,
} from '../theme';
import { TransactionType } from '../types/finance';
import { formatDateID, formatRupiah } from '../utils/formatters';

type TransactionsNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Transactions'>,
  NativeStackNavigationProp<RootStackParamList>
>;

type FilterOption = 'all' | TransactionType;

const FILTER_OPTIONS: { value: FilterOption; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'expense', label: 'Pengeluaran' },
  { value: 'income', label: 'Pemasukan' },
  { value: 'transfer', label: 'Transfer' },
];

export function TransactionsScreen() {
  const navigation = useNavigation<TransactionsNavProp>();
  const insets = useSafeAreaInsets();
  const { colors, components } = useTheme();
  const {
    accounts,
    categories,
    recentTransactions,
    totalBalance,
    showBalance,
    loading,
    refreshing,
    error,
    refreshAll,
    addTransaction,
    editTransaction,
    removeTransaction,
  } = useFinance();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<FilterOption>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTx, setEditingTx] = useState<TransactionWithMeta | null>(null);
  const [selectedTx, setSelectedTx] = useState<TransactionWithMeta | null>(
    null
  );
  const [confirmDeleteTx, setConfirmDeleteTx] =
    useState<TransactionWithMeta | null>(null);
  const [infoDialog, setInfoDialog] = useState<{
    title: string;
    message: string;
  } | null>(null);

  const filteredTransactions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return recentTransactions.filter((tx) => {
      if (filterType !== 'all' && tx.type !== filterType) {
        return false;
      }
      if (!query) {
        return true;
      }
      return (
        tx.title.toLowerCase().includes(query) ||
        tx.accountName.toLowerCase().includes(query) ||
        (tx.categoryName?.toLowerCase().includes(query) ?? false) ||
        (tx.note?.toLowerCase().includes(query) ?? false)
      );
    });
  }, [recentTransactions, filterType, searchQuery]);

  const bottomClearance =
    Math.max(insets.bottom, 8) +
    components.tabBar.bottomOffset +
    components.tabBar.height +
    spacing.xl;

  const handleTransactionPress = (tx: TransactionWithMeta) => {
    setSelectedTx(tx);
  };

  const formatTxDetailMessage = (tx: TransactionWithMeta) => {
    const typeLabel =
      tx.type === 'income'
        ? 'Pemasukan'
        : tx.type === 'transfer'
          ? 'Transfer'
          : 'Pengeluaran';
    return [
      `Jenis: ${typeLabel}`,
      `Nominal: ${showBalance ? formatRupiah(tx.amount) : '***'}`,
      `Akun: ${tx.accountName}`,
      `Tanggal: ${formatDateID(tx.date)}`,
      tx.categoryName ? `Kategori: ${tx.categoryName}` : null,
      tx.note ? `Catatan: ${tx.note}` : null,
    ]
      .filter(Boolean)
      .join('\n');
  };

  if (loading && !refreshing) {
    return (
      <View
        style={[
          styles.centered,
          { backgroundColor: colors.background, paddingTop: insets.top },
        ]}
      >
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.stateText, { color: colors.textSecondary }]}>
          Memuat daftar transaksi...
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View
        style={[
          styles.centered,
          { backgroundColor: colors.background, paddingTop: insets.top },
        ]}
      >
        <Ionicons
          name="alert-circle-outline"
          size={iconSizes.xl}
          color={colors.expense}
        />
        <Text style={[styles.stateText, { color: colors.expense }]}>
          {error}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => refreshAll(false)}
          style={({ pressed }) => [
            styles.retryButton,
            {
              backgroundColor: components.buttonPrimary.background,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text
            style={[
              styles.retryText,
              { color: components.buttonPrimary.textColor },
            ]}
          >
            Coba Lagi
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={{
        paddingTop: insets.top + spacing.lg,
        paddingHorizontal: spacing.lg,
        paddingBottom: bottomClearance,
      }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => refreshAll(true)}
          tintColor={colors.primary}
        />
      }
      keyboardShouldPersistTaps="handled"
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          Transactions
        </Text>

        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit Profil"
            hitSlop={touchTarget.hitSlop}
            onPress={() => navigation.navigate('EditProfile')}
            style={({ pressed }) => [
              styles.iconButton,
              {
                backgroundColor: colors.primarySoft,
                borderColor: colors.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Ionicons
              name="person-outline"
              size={iconSizes.md}
              color={colors.primary}
            />
          </Pressable>
        </View>
      </View>

      {/* Summary & Add Button */}
      <View
        style={[
          styles.summaryCard,
          {
            backgroundColor: components.balanceCard.background,
            borderRadius: components.balanceCard.borderRadius,
          },
        ]}
      >
        <View>
          <Text
            style={[
              styles.summaryLabel,
              { color: components.balanceCard.titleColor },
            ]}
          >
            Total Saldo
          </Text>
          <Text
            style={[
              styles.summaryBalance,
              { color: components.balanceCard.valueColor },
            ]}
          >
            {showBalance ? formatRupiah(totalBalance) : '***'}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            if (accounts.length === 0) {
              setInfoDialog({
                title: 'Belum Ada Akun',
                message:
                  'Buat minimal 1 akun di tab Accounts terlebih dahulu.',
              });
              return;
            }
            setEditingTx(null);
            setShowAddModal(true);
          }}
          style={({ pressed }) => [
            styles.addButton,
            {
              backgroundColor: components.buttonPrimary.background,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Ionicons
            name="add"
            size={iconSizes.md}
            color={components.buttonPrimary.textColor}
          />
          <Text
            style={[
              styles.addButtonText,
              { color: components.buttonPrimary.textColor },
            ]}
          >
            Tambah
          </Text>
        </Pressable>
      </View>

      {/* Search Bar */}
      <View
        style={[
          styles.searchBox,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Ionicons
          name="search-outline"
          size={iconSizes.md}
          color={colors.textSecondary}
        />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Cari transaksi, akun, atau kategori..."
          placeholderTextColor={colors.textSecondary}
          style={[styles.searchInput, { color: colors.textPrimary }]}
        />
        {searchQuery.length > 0 && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Hapus pencarian"
            hitSlop={touchTarget.hitSlop}
            onPress={() => setSearchQuery('')}
          >
            <Ionicons
              name="close-circle"
              size={iconSizes.md}
              color={colors.textSecondary}
            />
          </Pressable>
        )}
      </View>

      {/* Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTER_OPTIONS.map((item) => {
          const selected = item.value === filterType;
          return (
            <Pressable
              key={item.value}
              accessibilityRole="button"
              onPress={() => setFilterType(item.value)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: selected ? colors.primary : colors.surface,
                  borderColor: selected ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: selected ? colors.onPrimary : colors.textPrimary },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Transaction List */}
      {filteredTransactions.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Ionicons
            name="receipt-outline"
            size={iconSizes.lg}
            color={colors.textSecondary}
          />
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
            {recentTransactions.length === 0
              ? 'Belum ada transaksi'
              : 'Tidak ada transaksi yang cocok'}
          </Text>
          <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
            {recentTransactions.length === 0
              ? 'Tekan tombol "+ Tambah" di atas untuk mencatat pemasukan atau pengeluaran.'
              : 'Coba ubah kata kunci pencarian atau pilih filter "Semua".'}
          </Text>
        </View>
      ) : (
        <View style={styles.listStack}>
          {filteredTransactions.map((tx) => {
            const isIncome = tx.type === 'income';
            const isTransfer = tx.type === 'transfer';
            const amountColor = isIncome
              ? colors.income
              : isTransfer
                ? colors.primary
                : colors.expense;
            const prefix = isIncome ? '+' : isTransfer ? '' : '-';
            const iconName = isTransfer
              ? 'swap-horizontal-outline'
              : ((tx.categoryIcon as keyof typeof Ionicons.glyphMap) ??
                'cash-outline');

            return (
              <Pressable
                key={tx.id}
                accessibilityRole="button"
                onPress={() => handleTransactionPress(tx)}
                style={({ pressed }) => [
                  styles.txRow,
                  {
                    backgroundColor: components.transactionRow.background,
                    borderColor: components.transactionRow.borderColor,
                    borderRadius: components.transactionRow.borderRadius,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <View
                  style={[
                    styles.txIconBox,
                    { backgroundColor: colors.surfaceAlt },
                  ]}
                >
                  <Ionicons
                    name={iconName}
                    size={iconSizes.md}
                    color={colors.primary}
                  />
                </View>

                <View style={styles.txMeta}>
                  <Text
                    numberOfLines={1}
                    style={[styles.txTitle, { color: colors.textPrimary }]}
                  >
                    {tx.title}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.txSub, { color: colors.textSecondary }]}
                  >
                    {formatDateID(tx.date)} • {tx.accountName}
                  </Text>
                </View>

                <Text style={[styles.txAmount, { color: amountColor }]}>
                  {showBalance ? `${prefix}${formatRupiah(tx.amount)}` : '***'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <TransactionModal
        visible={showAddModal}
        accounts={accounts}
        categories={categories}
        editingTransaction={editingTx}
        onClose={() => {
          setShowAddModal(false);
          setEditingTx(null);
        }}
        onSubmit={async (input) => {
          if (editingTx) {
            await editTransaction(editingTx.id, input);
          } else {
            await addTransaction(input);
          }
        }}
      />

      <AppDialog
        visible={selectedTx !== null}
        tone="info"
        icon="receipt-outline"
        title={selectedTx?.title ?? ''}
        message={selectedTx ? formatTxDetailMessage(selectedTx) : ''}
        onClose={() => setSelectedTx(null)}
        actions={[
          {
            label: 'Tutup',
            variant: 'secondary',
            onPress: () => setSelectedTx(null),
          },
          {
            label: 'Edit',
            variant: 'primary',
            onPress: () => {
              const target = selectedTx;
              setSelectedTx(null);
              if (target) {
                setEditingTx(target);
                setShowAddModal(true);
              }
            },
          },
          {
            label: 'Hapus',
            variant: 'danger',
            onPress: () => {
              const target = selectedTx;
              setSelectedTx(null);
              if (target) {
                setConfirmDeleteTx(target);
              }
            },
          },
        ]}
      />

      <AppDialog
        visible={confirmDeleteTx !== null}
        tone="danger"
        title="Hapus Transaksi?"
        message="Saldo akun terkait akan dikembalikan otomatis."
        onClose={() => setConfirmDeleteTx(null)}
        actions={[
          {
            label: 'Batal',
            variant: 'secondary',
            onPress: () => setConfirmDeleteTx(null),
          },
          {
            label: 'Ya, Hapus',
            variant: 'danger',
            onPress: () => {
              const target = confirmDeleteTx;
              setConfirmDeleteTx(null);
              if (target) {
                removeTransaction(target.id).catch((err) =>
                  setInfoDialog({
                    title: 'Gagal',
                    message:
                      err instanceof Error
                        ? err.message
                        : 'Tidak bisa menghapus transaksi.',
                  })
                );
              }
            },
          },
        ]}
      />

      <AppDialog
        visible={infoDialog !== null}
        tone="warning"
        title={infoDialog?.title ?? ''}
        message={infoDialog?.message ?? ''}
        onClose={() => setInfoDialog(null)}
        actions={[{ label: 'Mengerti', onPress: () => setInfoDialog(null) }]}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.md,
  },
  stateText: {
    ...typography.body,
    textAlign: 'center',
  },
  retryButton: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    minHeight: touchTarget.minSize,
    justifyContent: 'center',
  },
  retryText: {
    ...typography.bodyMedium,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.title,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  iconButton: {
    width: touchTarget.minSize,
    height: touchTarget.minSize,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  summaryLabel: {
    ...typography.caption,
    marginBottom: 2,
  },
  summaryBalance: {
    ...typography.title,
    fontVariant: ['tabular-nums'],
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    minHeight: touchTarget.minSize,
    borderRadius: radius.md,
  },
  addButtonText: {
    ...typography.bodyMedium,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: touchTarget.minSize,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
  },
  filterRow: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  filterChip: {
    borderWidth: 1,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 40,
    justifyContent: 'center',
  },
  filterText: {
    ...typography.caption,
    fontWeight: '600',
  },
  listStack: {
    gap: spacing.sm,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.xl,
    alignItems: 'center',
    gap: spacing.xs,
  },
  emptyTitle: {
    ...typography.bodyMedium,
    marginTop: spacing.xs,
  },
  emptyDesc: {
    ...typography.caption,
    textAlign: 'center',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.md,
  },
  txIconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  txMeta: {
    flex: 1,
  },
  txTitle: {
    ...typography.bodyMedium,
  },
  txSub: {
    ...typography.caption,
    marginTop: 2,
  },
  txAmount: {
    ...typography.amount,
  },
});
