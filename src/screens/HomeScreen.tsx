import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BudgetSummary,
  getAccounts,
  getBudgetSummaries,
  getRecentTransactions,
  getTotalBalance,
  getUserProfile,
  TransactionWithMeta,
} from '../db/repositories';
import { MainTabParamList, RootStackParamList } from '../navigation/RootNavigator';
import {
  iconSizes,
  radius,
  spacing,
  touchTarget,
  typography,
  useTheme,
} from '../theme';
import { BudgetStatus } from '../types/finance';
import { formatDateID, formatRupiah, getBudgetStatus } from '../utils/formatters';

type HomeNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const BUDGET_STATUS_LABEL: Record<BudgetStatus, string> = {
  still_safe: 'Aman',
  near_limit: 'Hampir Batas',
  over_budget: 'Melebihi',
};

export function HomeScreen() {
  const navigation = useNavigation<HomeNavProp>();
  const insets = useSafeAreaInsets();
  const { colors, components } = useTheme();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [username, setUsername] = useState('Pengguna');
  const [totalBalance, setTotalBalance] = useState(0);
  const [accountCount, setAccountCount] = useState(0);
  const [transactions, setTransactions] = useState<TransactionWithMeta[]>([]);
  const [budgets, setBudgets] = useState<BudgetSummary[]>([]);

  const loadHomeData = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const [profile, balance, accounts, recentTx, budgetList] =
        await Promise.all([
          getUserProfile(),
          getTotalBalance(),
          getAccounts(),
          getRecentTransactions(4),
          getBudgetSummaries(),
        ]);

      if (profile?.username) {
        setUsername(profile.username);
      }
      setTotalBalance(balance);
      setAccountCount(accounts.length);
      setTransactions(recentTx);
      setBudgets(budgetList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data Home');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHomeData(false);
    }, [loadHomeData])
  );

  const bottomClearance =
    Math.max(insets.bottom, 8) +
    components.tabBar.bottomOffset +
    components.tabBar.height +
    spacing.xl;

  const renderBudgetColor = (status: BudgetStatus) => {
    if (status === 'over_budget') {
      return { text: colors.expense, fill: components.budgetProgress.dangerFill };
    }
    if (status === 'near_limit') {
      return { text: colors.warning, fill: components.budgetProgress.warningFill };
    }
    return { text: colors.safe, fill: components.budgetProgress.safeFill };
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
          Memuat ringkasan keuangan...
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
          onPress={() => loadHomeData(false)}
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
          onRefresh={() => loadHomeData(true)}
          tintColor={colors.primary}
        />
      }
    >
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerTitleGroup}>
          <Text style={[styles.greeting, { color: colors.textPrimary }]}>
            Halo, {username}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Ringkasan keuangan offline
          </Text>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Notifikasi"
            hitSlop={touchTarget.hitSlop}
            onPress={() =>
              Alert.alert(
                'Notifikasi',
                'Peringatan batas budget akan muncul di sini saat mendekati limit.'
              )
            }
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
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.navigate('Accounts')}
            hitSlop={touchTarget.hitSlop}
            style={({ pressed }) => [
              styles.accountBadge,
              { opacity: pressed ? 0.8 : 1 },
            ]}
          >
            <Ionicons
              name="wallet-outline"
              size={iconSizes.sm}
              color={colors.textOnDark}
            />
            <Text style={[styles.accountBadgeText, { color: colors.textOnDark }]}>
              {accountCount} Akun
            </Text>
          </Pressable>
        </View>

        <Text
          style={[
            styles.balanceValue,
            { color: components.balanceCard.valueColor },
          ]}
        >
          {formatRupiah(totalBalance)}
        </Text>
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

        {transactions.length === 0 ? (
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
              Belum ada transaksi
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              Catat pemasukan atau pengeluaran pertamamu di tab Transactions.
            </Text>
          </View>
        ) : (
          <View style={styles.listStack}>
            {transactions.map((tx) => {
              const isIncome = tx.type === 'income';
              const isTransfer = tx.type === 'transfer';
              const amountColor = isIncome
                ? colors.income
                : isTransfer
                  ? colors.primary
                  : colors.expense;
              const prefix = isIncome ? '+' : isTransfer ? '' : '-';
              const iconName =
                (tx.categoryIcon as keyof typeof Ionicons.glyphMap) ??
                (isTransfer ? 'swap-horizontal-outline' : 'cash-outline');

              return (
                <View
                  key={tx.id}
                  style={[
                    styles.txRow,
                    {
                      backgroundColor: components.transactionRow.background,
                      borderColor: components.transactionRow.borderColor,
                      borderRadius: components.transactionRow.borderRadius,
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
                    {prefix}
                    {formatRupiah(tx.amount)}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Ringkasan Budget */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Ringkasan Budget
          </Text>
          <Pressable
            accessibilityRole="button"
            hitSlop={touchTarget.hitSlop}
            onPress={() => navigation.navigate('Budgets')}
            style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
          >
            <Text style={[styles.sectionLink, { color: colors.primary }]}>
              Manage
            </Text>
          </Pressable>
        </View>

        {budgets.length === 0 ? (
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
              Belum ada kategori budget
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
              Atur batas pengeluaran per kategori di tab Budgets.
            </Text>
          </View>
        ) : (
          <View style={styles.listStack}>
            {budgets.map(({ category, spent, limit }) => {
              const status = getBudgetStatus(spent, limit);
              const statusColors = renderBudgetColor(status);
              const progressPct = Math.min(
                100,
                limit > 0 ? Math.round((spent / limit) * 100) : 0
              );

              return (
                <View
                  key={category.id}
                  style={[
                    styles.budgetCard,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <View style={styles.budgetTop}>
                    <View style={styles.budgetTitleRow}>
                      <Ionicons
                        name={
                          (category.icon as keyof typeof Ionicons.glyphMap) ??
                          'pricetag-outline'
                        }
                        size={iconSizes.md}
                        color={colors.primary}
                      />
                      <Text
                        style={[
                          styles.budgetName,
                          { color: colors.textPrimary },
                        ]}
                      >
                        {category.name}
                      </Text>
                    </View>

                    <Text
                      style={[
                        styles.budgetStatusText,
                        { color: statusColors.text },
                      ]}
                    >
                      {BUDGET_STATUS_LABEL[status]}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.progressTrack,
                      {
                        backgroundColor:
                          components.budgetProgress.trackBackground,
                        height: components.budgetProgress.height,
                        borderRadius: components.budgetProgress.borderRadius,
                      },
                    ]}
                  >
                    <View
                      style={{
                        width: `${progressPct}%`,
                        height: '100%',
                        backgroundColor: statusColors.fill,
                        borderRadius: components.budgetProgress.borderRadius,
                      }}
                    />
                  </View>

                  <Text
                    style={[
                      styles.budgetAmounts,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {formatRupiah(spent)} / {formatRupiah(limit)}
                  </Text>
                </View>
              );
            })}
          </View>
        )}
      </View>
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
  headerTitleGroup: {
    flex: 1,
    marginRight: spacing.md,
  },
  greeting: {
    ...typography.title,
  },
  subtitle: {
    ...typography.caption,
    marginTop: 2,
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
  accountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  accountBadgeText: {
    ...typography.caption,
    fontWeight: '600',
  },
  balanceValue: {
    ...typography.balanceLarge,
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
  budgetCard: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  budgetTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  budgetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  budgetName: {
    ...typography.bodyMedium,
  },
  budgetStatusText: {
    ...typography.caption,
    fontWeight: '600',
  },
  progressTrack: {
    width: '100%',
    overflow: 'hidden',
  },
  budgetAmounts: {
    ...typography.caption,
    fontVariant: ['tabular-nums'],
  },
});
