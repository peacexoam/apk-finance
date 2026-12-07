import React, { useMemo, useState } from 'react';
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
import { AppDialog } from '../components/AppDialog';
import { BudgetModal } from '../components/BudgetModal';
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
import { BudgetStatus, Category } from '../types/finance';
import { formatRupiah, getBudgetStatus } from '../utils/formatters';

type BudgetsNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Budgets'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const STATUS_LABELS: Record<BudgetStatus, string> = {
  still_safe: 'Still Safe',
  near_limit: 'Near Limit',
  over_budget: 'Over Budget',
};

export function BudgetsScreen() {
  const navigation = useNavigation<BudgetsNavProp>();
  const insets = useSafeAreaInsets();
  const { colors, components } = useTheme();
  const {
    budgets,
    showBalance,
    loading,
    refreshing,
    error,
    refreshAll,
    addCategory,
    editCategoryBudget,
    removeCategory,
  } = useFinance();

  const [modalVisible, setModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deleteCatId, setDeleteCatId] = useState<number | null>(null);

  const summary = useMemo(() => {
    let totalLimit = 0;
    let totalSpent = 0;
    let safeCount = 0;
    let nearCount = 0;
    let overCount = 0;

    for (const item of budgets) {
      totalLimit += item.limit;
      totalSpent += item.spent;
      const status = getBudgetStatus(item.spent, item.limit);
      if (status === 'still_safe') {
        safeCount += 1;
      } else if (status === 'near_limit') {
        nearCount += 1;
      } else {
        overCount += 1;
      }
    }

    return { totalLimit, totalSpent, safeCount, nearCount, overCount };
  }, [budgets]);

  const bottomClearance =
    Math.max(insets.bottom, 8) +
    components.tabBar.bottomOffset +
    components.tabBar.height +
    spacing.xl;

  const overallPct =
    summary.totalLimit > 0
      ? Math.min(100, Math.round((summary.totalSpent / summary.totalLimit) * 100))
      : 0;

  const getStatusVisual = (status: BudgetStatus) => {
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
          Memuat anggaran...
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
          Budgets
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

      {/* Summary Card */}
      <View
        style={[
          styles.summaryCard,
          {
            backgroundColor: components.balanceCard.background,
            borderRadius: components.balanceCard.borderRadius,
            padding: components.balanceCard.padding,
          },
        ]}
      >
        <View style={styles.summaryTop}>
          <Text
            style={[
              styles.summaryLabel,
              { color: components.balanceCard.titleColor },
            ]}
          >
            Total Budget Bulan Ini
          </Text>
          <Text style={[styles.summaryPct, { color: colors.primaryAccent }]}>
            {overallPct}% terpakai
          </Text>
        </View>

        <Text
          style={[
            styles.summaryTotal,
            { color: components.balanceCard.valueColor },
          ]}
        >
          {showBalance ? formatRupiah(summary.totalLimit) : '***'}
        </Text>

        <View
          style={[
            styles.progressTrack,
            {
              backgroundColor: 'rgba(255,255,255,0.14)',
              height: components.budgetProgress.height,
              borderRadius: components.budgetProgress.borderRadius,
            },
          ]}
        >
          <View
            style={{
              width: `${overallPct}%`,
              height: '100%',
              backgroundColor:
                overallPct > 100
                  ? components.budgetProgress.dangerFill
                  : colors.primaryAccent,
              borderRadius: components.budgetProgress.borderRadius,
            }}
          />
        </View>

        <Text
          style={[
            styles.usedLabel,
            { color: components.balanceCard.titleColor },
          ]}
        >
          Digunakan: {showBalance ? formatRupiah(summary.totalSpent) : '***'}
        </Text>
      </View>

      {/* 3 Status Counters */}
      <View style={styles.statusGrid}>
        <View
          style={[
            styles.statusBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.statusLabel, { color: colors.textSecondary }]}>
            Still Safe
          </Text>
          <Text style={[styles.statusValue, { color: colors.safe }]}>
            {summary.safeCount}
          </Text>
        </View>

        <View
          style={[
            styles.statusBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.statusLabel, { color: colors.textSecondary }]}>
            Near Limit
          </Text>
          <Text style={[styles.statusValue, { color: colors.warning }]}>
            {summary.nearCount}
          </Text>
        </View>

        <View
          style={[
            styles.statusBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.statusLabel, { color: colors.textSecondary }]}>
            Over Budget
          </Text>
          <Text style={[styles.statusValue, { color: colors.expense }]}>
            {summary.overCount}
          </Text>
        </View>
      </View>

      {/* Categories List */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Categories
        </Text>
        <Pressable
          accessibilityRole="button"
          hitSlop={touchTarget.hitSlop}
          onPress={() => {
            setEditingCategory(null);
            setModalVisible(true);
          }}
          style={({ pressed }) => [
            styles.addCategoryBtn,
            {
              backgroundColor: colors.primarySoft,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Ionicons name="add" size={iconSizes.sm} color={colors.primary} />
          <Text style={[styles.addCategoryText, { color: colors.primary }]}>
            Add Category
          </Text>
        </Pressable>
      </View>

      {budgets.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons
            name="pie-chart-outline"
            size={iconSizes.lg}
            color={colors.textSecondary}
          />
          <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
            Belum ada kategori budget
          </Text>
          <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
            Tekan "+ Add Category" untuk menetapkan batas pengeluaran bulanan.
          </Text>
        </View>
      ) : (
        <View style={styles.listStack}>
          {budgets.map(({ category, spent, limit }) => {
            const status = getBudgetStatus(spent, limit);
            const visual = getStatusVisual(status);
            const pct =
              limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;

            return (
              <Pressable
                key={category.id}
                accessibilityRole="button"
                onPress={() => {
                  setEditingCategory(category);
                  setModalVisible(true);
                }}
                style={({ pressed }) => [
                  styles.budgetCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <View style={styles.budgetTop}>
                  <View style={styles.budgetTitleRow}>
                    <View
                      style={[
                        styles.catIconBox,
                        { backgroundColor: colors.surfaceAlt },
                      ]}
                    >
                      <Ionicons
                        name={
                          (category.icon as keyof typeof Ionicons.glyphMap) ??
                          'pricetag-outline'
                        }
                        size={iconSizes.md}
                        color={colors.primary}
                      />
                    </View>
                    <View>
                      <Text
                        style={[
                          styles.budgetName,
                          { color: colors.textPrimary },
                        ]}
                      >
                        {category.name}
                      </Text>
                      <Text
                        style={[
                          styles.budgetAmounts,
                          { color: colors.textSecondary },
                        ]}
                      >
                        {showBalance
                          ? `${formatRupiah(spent)} / ${formatRupiah(limit)}`
                          : '*** / ***'}
                      </Text>
                    </View>
                  </View>

                  <Text style={[styles.statusBadge, { color: visual.text }]}>
                    {STATUS_LABELS[status]}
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
                      width: `${pct}%`,
                      height: '100%',
                      backgroundColor: visual.fill,
                      borderRadius: components.budgetProgress.borderRadius,
                    }}
                  />
                </View>
              </Pressable>
            );
          })}
        </View>
      )}

      <BudgetModal
        visible={modalVisible}
        editingCategory={editingCategory}
        onClose={() => setModalVisible(false)}
        onCreate={async ({ name, icon, budgetLimit }) => {
          await addCategory({
            name,
            type: 'expense',
            icon,
            budgetLimit,
          });
        }}
        onUpdateLimit={editCategoryBudget}
        onDelete={async (categoryId) => {
          setModalVisible(false);
          setDeleteCatId(categoryId);
        }}
      />

      <AppDialog
        visible={deleteCatId !== null}
        tone="danger"
        title="Hapus Kategori?"
        message="Transaksi lama tetap tersimpan tanpa kategori."
        onClose={() => setDeleteCatId(null)}
        actions={[
          {
            label: 'Batal',
            variant: 'secondary',
            onPress: () => setDeleteCatId(null),
          },
          {
            label: 'Hapus',
            variant: 'danger',
            onPress: () => {
              const targetId = deleteCatId;
              setDeleteCatId(null);
              if (targetId !== null) {
                removeCategory(targetId).catch(() => undefined);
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
  summaryCard: {
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    ...typography.body,
  },
  summaryPct: {
    ...typography.caption,
    fontWeight: '600',
  },
  summaryTotal: {
    ...typography.balanceLarge,
  },
  usedLabel: {
    ...typography.caption,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    width: '100%',
    overflow: 'hidden',
  },
  statusGrid: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  statusBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    alignItems: 'center',
    gap: spacing.xs,
  },
  statusLabel: {
    ...typography.caption,
    fontWeight: '600',
  },
  statusValue: {
    ...typography.title,
    fontVariant: ['tabular-nums'],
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
  addCategoryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    minHeight: 36,
  },
  addCategoryText: {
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
  budgetCard: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.md,
  },
  budgetTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  budgetTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  catIconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  budgetName: {
    ...typography.bodyMedium,
  },
  budgetAmounts: {
    ...typography.caption,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  statusBadge: {
    ...typography.caption,
    fontWeight: '700',
  },
});
