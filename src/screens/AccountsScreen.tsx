import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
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
import {
  CreateAccountModal,
  TransferModal,
} from '../components/AccountModals';
import { AppDialog } from '../components/AppDialog';
import { useFinance } from '../context/FinanceContext';
import { MainTabParamList, RootStackParamList } from '../navigation/RootNavigator';
import {
  iconSizes,
  radius,
  spacing,
  touchTarget,
  typography,
  useTheme,
} from '../theme';
import { Account, AccountType } from '../types/finance';
import {
  buildBudgetAlertSummary,
  formatDateID,
  formatRupiah,
} from '../utils/formatters';

type AccountsNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Accounts'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const ACCOUNT_TYPE_META: Record<
  AccountType,
  { label: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  cash: { label: 'Tunai', icon: 'cash-outline' },
  bank: { label: 'Bank', icon: 'card-outline' },
  ewallet: { label: 'E-Wallet', icon: 'phone-portrait-outline' },
  other: { label: 'Lainnya', icon: 'wallet-outline' },
};

export function AccountsScreen() {
  const navigation = useNavigation<AccountsNavProp>();
  const insets = useSafeAreaInsets();
  const { colors, components } = useTheme();
  const {
    accounts,
    budgets,
    recentTransactions,
    totalBalance,
    showBalance,
    loading,
    refreshing,
    error,
    refreshAll,
    addAccount,
    editAccount,
    removeAccount,
    addTransaction,
  } = useFinance();

  const [showAddAccount, setShowAddAccount] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [showTransfer, setShowTransfer] = useState(false);
  const [dialogInfo, setDialogInfo] = useState<{
    tone: 'info' | 'success' | 'warning' | 'danger';
    title: string;
    message: string;
  } | null>(null);

  const bottomClearance =
    Math.max(insets.bottom, 8) +
    components.tabBar.bottomOffset +
    components.tabBar.height +
    spacing.xl;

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
          Memuat daftar akun...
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
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          Accounts
        </Text>

        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notifikasi"
            hitSlop={touchTarget.hitSlop}
            onPress={() => setDialogInfo(buildBudgetAlertSummary(budgets, showBalance))}
            style={({ pressed }) => [
              styles.iconButton,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Ionicons
              name="notifications-outline"
              size={iconSizes.md}
              color={colors.textPrimary}
            />
          </Pressable>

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

      {/* Total Saldo Card */}
      <View
        style={[
          styles.balanceCard,
          {
            backgroundColor: components.balanceCard.background,
            borderRadius: components.balanceCard.borderRadius,
            padding: components.balanceCard.padding,
          },
        ]}
      >
        <View style={styles.balanceHeader}>
          <Text
            style={[
              styles.balanceLabel,
              { color: components.balanceCard.titleColor },
            ]}
          >
            Total Saldo
          </Text>
        </View>

        <Text
          style={[
            styles.balanceValue,
            { color: components.balanceCard.valueColor },
          ]}
        >
          {showBalance ? formatRupiah(totalBalance) : '***'}
        </Text>
      </View>

      {/* Action Buttons: Tambah Akun & Transfer */}
      <View style={styles.actionRow}>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setEditingAccount(null);
            setShowAddAccount(true);
          }}
          style={({ pressed }) => [
            styles.actionBtn,
            {
              backgroundColor: components.buttonPrimary.background,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Ionicons
            name="add-circle-outline"
            size={iconSizes.md}
            color={components.buttonPrimary.textColor}
          />
          <Text
            style={[
              styles.actionBtnText,
              { color: components.buttonPrimary.textColor },
            ]}
          >
            Tambah Akun
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => {
            if (accounts.length < 2) {
              setDialogInfo({
                tone: 'warning',
                title: 'Transfer Belum Tersedia',
                message:
                  'Minimal harus ada 2 akun untuk melakukan transfer antar akun.',
              });
              return;
            }
            setShowTransfer(true);
          }}
          style={({ pressed }) => [
            styles.actionBtn,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderWidth: 1,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Ionicons
            name="swap-horizontal-outline"
            size={iconSizes.md}
            color={colors.primary}
          />
          <Text style={[styles.actionBtnText, { color: colors.primary }]}>
            Transfer
          </Text>
        </Pressable>
      </View>

      {/* Daftar Dompet & Rekening */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Dompet & Rekening
          </Text>
          <Text style={[styles.accountCount, { color: colors.textSecondary }]}>
            {accounts.length} Akun
          </Text>
        </View>

        {accounts.length === 0 ? (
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
              name="wallet-outline"
              size={iconSizes.lg}
              color={colors.textSecondary}
            />
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              Belum ada akun
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              Tambahkan dompet tunai, rekening bank, atau e-wallet pertamamu.
            </Text>
          </View>
        ) : (
          <View style={styles.listStack}>
            {accounts.map((acc) => {
              const meta = ACCOUNT_TYPE_META[acc.type];
              return (
                <Pressable
                  key={acc.id}
                  accessibilityRole="button"
                  onPress={() => {
                    setEditingAccount(acc);
                    setShowAddAccount(true);
                  }}
                  style={({ pressed }) => [
                    styles.rowCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.rowIconBox,
                      { backgroundColor: colors.primarySoft },
                    ]}
                  >
                    <Ionicons
                      name={meta.icon}
                      size={iconSizes.md}
                      color={colors.primary}
                    />
                  </View>

                  <View style={styles.rowMeta}>
                    <Text
                      numberOfLines={1}
                      style={[styles.rowTitle, { color: colors.textPrimary }]}
                    >
                      {acc.name}
                    </Text>
                    <Text
                      style={[styles.rowSub, { color: colors.textSecondary }]}
                    >
                      {meta.label}
                    </Text>
                  </View>

                  <Text
                    style={[styles.rowAmount, { color: colors.textPrimary }]}
                  >
                    {showBalance ? formatRupiah(acc.balance) : '***'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      {/* Riwayat Transaksi */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Riwayat Transaksi
          </Text>
          <Pressable
            accessibilityRole="button"
            hitSlop={touchTarget.hitSlop}
            onPress={() => navigation.navigate('Transactions')}
            style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
          >
            <Text style={[styles.sectionLink, { color: colors.primary }]}>
              Lihat Semua
            </Text>
          </Pressable>
        </View>

        {recentTransactions.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              Belum ada aktivitas transaksi
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              Transaksi pemasukan, pengeluaran, atau transfer antar akun akan tampil di sini.
            </Text>
          </View>
        ) : (
          <View style={styles.listStack}>
            {recentTransactions.slice(0, 5).map((tx) => {
              const isIncome = tx.type === 'income';
              const isTransfer = tx.type === 'transfer';
              const amountColor = isIncome
                ? colors.income
                : isTransfer
                  ? colors.primary
                  : colors.expense;
              const prefix = isIncome ? '+' : isTransfer ? '' : '-';

              return (
                <View
                  key={tx.id}
                  style={[
                    styles.rowCard,
                    {
                      backgroundColor: components.transactionRow.background,
                      borderColor: components.transactionRow.borderColor,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.rowIconBox,
                      { backgroundColor: colors.surfaceAlt },
                    ]}
                  >
                    <Ionicons
                      name={
                        isTransfer
                          ? 'swap-horizontal-outline'
                          : ((tx.categoryIcon as keyof typeof Ionicons.glyphMap) ??
                            'cash-outline')
                      }
                      size={iconSizes.md}
                      color={colors.primary}
                    />
                  </View>

                  <View style={styles.rowMeta}>
                    <Text
                      numberOfLines={1}
                      style={[styles.rowTitle, { color: colors.textPrimary }]}
                    >
                      {tx.title}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[styles.rowSub, { color: colors.textSecondary }]}
                    >
                      {formatDateID(tx.date)} • {tx.accountName}
                    </Text>
                  </View>

                  <Text style={[styles.rowAmount, { color: amountColor }]}>
                    {showBalance ? `${prefix}${formatRupiah(tx.amount)}` : '***'}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      <CreateAccountModal
        visible={showAddAccount}
        editingAccount={editingAccount}
        onClose={() => {
          setShowAddAccount(false);
          setEditingAccount(null);
        }}
        onSubmit={async (input) => {
          if (editingAccount) {
            await editAccount(editingAccount.id, input);
          } else {
            await addAccount(input);
          }
        }}
        onDelete={(accountId) => {
          setShowAddAccount(false);
          setEditingAccount(null);
          setConfirmDeleteId(accountId);
        }}
      />

      <TransferModal
        visible={showTransfer}
        accounts={accounts}
        onClose={() => setShowTransfer(false)}
        onSubmit={async ({ fromAccountId, toAccountId, amount, note }) => {
          const fromAcc = accounts.find((a) => a.id === fromAccountId);
          const toAcc = accounts.find((a) => a.id === toAccountId);
          const today = new Date().toISOString().slice(0, 10);
          await addTransaction({
            type: 'transfer',
            amount,
            title: `Transfer ${fromAcc?.name ?? ''} → ${toAcc?.name ?? ''}`,
            note: note || null,
            accountId: fromAccountId,
            toAccountId,
            date: today,
          });
        }}
      />

      <AppDialog
        visible={dialogInfo !== null}
        tone={dialogInfo?.tone ?? 'info'}
        title={dialogInfo?.title ?? ''}
        message={dialogInfo?.message ?? ''}
        onClose={() => setDialogInfo(null)}
        actions={[{ label: 'Mengerti', onPress: () => setDialogInfo(null) }]}
      />

      <AppDialog
        visible={confirmDeleteId !== null}
        tone="danger"
        title="Hapus Akun?"
        message="Seluruh transaksi yang terkait dengan akun ini juga akan ikut terhapus."
        onClose={() => setConfirmDeleteId(null)}
        actions={[
          {
            label: 'Batal',
            variant: 'secondary',
            onPress: () => setConfirmDeleteId(null),
          },
          {
            label: 'Ya, Hapus',
            variant: 'danger',
            onPress: () => {
              const targetId = confirmDeleteId;
              setConfirmDeleteId(null);
              if (targetId !== null) {
                removeAccount(targetId).catch(() => undefined);
              }
            },
          },
        ]}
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
  balanceCard: {
    marginBottom: spacing.xl,
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  balanceLabel: {
    ...typography.body,
  },
  hidePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  hidePillText: {
    ...typography.caption,
    fontWeight: '600',
  },
  balanceValue: {
    ...typography.balanceLarge,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: touchTarget.minSize,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
  },
  actionBtnText: {
    ...typography.bodyMedium,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.sectionTitle,
  },
  accountCount: {
    ...typography.caption,
    fontWeight: '600',
  },
  sectionLink: {
    ...typography.bodyMedium,
  },
  listStack: {
    gap: spacing.sm,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.lg,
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
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.md,
  },
  rowIconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowMeta: {
    flex: 1,
  },
  rowTitle: {
    ...typography.bodyMedium,
  },
  rowSub: {
    ...typography.caption,
    marginTop: 2,
  },
  rowAmount: {
    ...typography.amount,
  },
});
