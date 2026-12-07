import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  LayoutChangeEvent,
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
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';
import { useFinance } from '../context/FinanceContext';
import {
  AnalyticsPeriod,
  AnalyticsSummary,
  getAnalyticsSummary,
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
import { formatRupiah } from '../utils/formatters';

type AnalyticsNavProp = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Analytics'>,
  NativeStackNavigationProp<RootStackParamList>
>;

const PERIOD_OPTIONS: { value: AnalyticsPeriod; label: string }[] = [
  { value: 'daily', label: 'Harian' },
  { value: 'weekly', label: 'Mingguan' },
  { value: 'monthly', label: 'Bulanan' },
  { value: 'yearly', label: 'Tahunan' },
];

const CHART_HEIGHT = 170;
const CHART_TOP_PAD = 14;
const CHART_BOTTOM_PAD = 26;

export function AnalyticsScreen() {
  const navigation = useNavigation<AnalyticsNavProp>();
  const insets = useSafeAreaInsets();
  const { colors, components } = useTheme();
  const { recentTransactions, refreshAll } = useFinance();

  const [period, setPeriod] = useState<AnalyticsPeriod>('daily');
  const [summary, setSummary] = useState<AnalyticsSummary>({
    totalIncome: 0,
    totalExpense: 0,
    buckets: [],
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chartWidth, setChartWidth] = useState(0);

  const loadAnalytics = useCallback(
    async (selectedPeriod: AnalyticsPeriod, isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setError(null);
        const result = await getAnalyticsSummary(selectedPeriod);
        setSummary(result);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Gagal memuat data analitik.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    loadAnalytics(period, false);
  }, [period, recentTransactions, loadAnalytics]);

  const handleRefresh = async () => {
    await refreshAll(true);
    await loadAnalytics(period, true);
  };

  const handleChartLayout = (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    if (width > 0 && width !== chartWidth) {
      setChartWidth(width);
    }
  };

  const bottomClearance =
    Math.max(insets.bottom, 8) +
    components.tabBar.bottomOffset +
    components.tabBar.height +
    spacing.xl;

  const hasData = summary.totalIncome > 0 || summary.totalExpense > 0;
  const netCashFlow = summary.totalIncome - summary.totalExpense;
  const maxBucketVal = Math.max(
    1,
    ...summary.buckets.map((b) => Math.max(b.income, b.expense))
  );
  const plotHeight = CHART_HEIGHT - CHART_TOP_PAD - CHART_BOTTOM_PAD;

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
          onRefresh={handleRefresh}
          tintColor={colors.primary}
        />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          Analytics Dashboard
        </Text>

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

      {/* Period Filter */}
      <View style={styles.periodRow}>
        {PERIOD_OPTIONS.map((item) => {
          const active = item.value === period;
          return (
            <Pressable
              key={item.value}
              accessibilityRole="button"
              onPress={() => setPeriod(item.value)}
              style={[
                styles.periodChip,
                {
                  backgroundColor: active ? colors.primary : colors.surface,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.periodText,
                  { color: active ? colors.onPrimary : colors.textPrimary },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Dark Chart Card */}
      <View
        style={[
          styles.chartCard,
          {
            backgroundColor: components.balanceCard.background,
            borderRadius: components.balanceCard.borderRadius,
            padding: components.balanceCard.padding,
          },
        ]}
      >
        <View style={styles.chartHeader}>
          <Text
            style={[
              styles.chartTitle,
              { color: components.balanceCard.valueColor },
            ]}
          >
            Pemasukan & Pengeluaran
          </Text>
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: colors.incomeFill },
                ]}
              />
              <Text
                style={[
                  styles.legendText,
                  { color: components.balanceCard.titleColor },
                ]}
              >
                Masuk
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: colors.expenseFill },
                ]}
              />
              <Text
                style={[
                  styles.legendText,
                  { color: components.balanceCard.titleColor },
                ]}
              >
                Keluar
              </Text>
            </View>
          </View>
        </View>

        <View onLayout={handleChartLayout} style={styles.chartArea}>
          {loading ? (
            <ActivityIndicator size="small" color={colors.primaryAccent} />
          ) : error ? (
            <Text style={[styles.chartMessage, { color: colors.expenseFill }]}>
              {error}
            </Text>
          ) : !hasData ? (
            <Text
              style={[
                styles.chartMessage,
                { color: components.balanceCard.titleColor },
              ]}
            >
              Belum ada pemasukan atau pengeluaran pada periode ini.
            </Text>
          ) : (
            chartWidth > 0 && (
              <Svg width={chartWidth} height={CHART_HEIGHT}>
                <Line
                  x1={0}
                  y1={CHART_TOP_PAD + plotHeight}
                  x2={chartWidth}
                  y2={CHART_TOP_PAD + plotHeight}
                  stroke="rgba(255,255,255,0.16)"
                  strokeWidth={1}
                />
                {summary.buckets.map((bucket, index) => {
                  const groupWidth = chartWidth / summary.buckets.length;
                  const barWidth = Math.min(14, Math.max(6, groupWidth * 0.24));
                  const groupCenter = groupWidth * index + groupWidth / 2;
                  const incomeHeight =
                    bucket.income > 0
                      ? Math.max(4, (bucket.income / maxBucketVal) * plotHeight)
                      : 0;
                  const expenseHeight =
                    bucket.expense > 0
                      ? Math.max(
                          4,
                          (bucket.expense / maxBucketVal) * plotHeight
                        )
                      : 0;

                  return (
                    <React.Fragment key={`${bucket.label}-${index}`}>
                      {incomeHeight > 0 && (
                        <Rect
                          x={groupCenter - barWidth - 2}
                          y={CHART_TOP_PAD + plotHeight - incomeHeight}
                          width={barWidth}
                          height={incomeHeight}
                          rx={4}
                          fill={colors.incomeFill}
                        />
                      )}
                      {expenseHeight > 0 && (
                        <Rect
                          x={groupCenter + 2}
                          y={CHART_TOP_PAD + plotHeight - expenseHeight}
                          width={barWidth}
                          height={expenseHeight}
                          rx={4}
                          fill={colors.expenseFill}
                        />
                      )}
                      <SvgText
                        x={groupCenter}
                        y={CHART_HEIGHT - 6}
                        fill={components.balanceCard.titleColor}
                        fontSize={11}
                        textAnchor="middle"
                      >
                        {bucket.label}
                      </SvgText>
                    </React.Fragment>
                  );
                })}
              </Svg>
            )
          )}
        </View>
      </View>

      {/* Income vs Expense Summary */}
      <View style={styles.summaryGrid}>
        <View
          style={[
            styles.metricCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.metricHeader}>
            <Ionicons
              name="arrow-down-circle-outline"
              size={iconSizes.md}
              color={colors.income}
            />
            <Text
              style={[styles.metricLabel, { color: colors.textSecondary }]}
            >
              Pemasukan
            </Text>
          </View>
          <Text style={[styles.metricValue, { color: colors.income }]}>
            {formatRupiah(summary.totalIncome)}
          </Text>
        </View>

        <View
          style={[
            styles.metricCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.metricHeader}>
            <Ionicons
              name="arrow-up-circle-outline"
              size={iconSizes.md}
              color={colors.expense}
            />
            <Text
              style={[styles.metricLabel, { color: colors.textSecondary }]}
            >
              Pengeluaran
            </Text>
          </View>
          <Text style={[styles.metricValue, { color: colors.expense }]}>
            {formatRupiah(summary.totalExpense)}
          </Text>
        </View>
      </View>

      {/* Net Cash Flow */}
      <View
        style={[
          styles.netCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.netLabel, { color: colors.textSecondary }]}>
          Arus Kas Bersih (Non-Transfer)
        </Text>
        <Text
          style={[
            styles.netValue,
            {
              color: netCashFlow >= 0 ? colors.income : colors.expense,
            },
          ]}
        >
          {netCashFlow >= 0 ? '+' : ''}
          {formatRupiah(netCashFlow)}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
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
  iconButton: {
    width: touchTarget.minSize,
    height: touchTarget.minSize,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  periodChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.full,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodText: {
    ...typography.caption,
    fontWeight: '600',
  },
  chartCard: {
    marginBottom: spacing.lg,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  chartTitle: {
    ...typography.bodyMedium,
  },
  legendRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    ...typography.caption,
  },
  chartArea: {
    minHeight: CHART_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chartMessage: {
    ...typography.caption,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  metricCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  metricHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  metricLabel: {
    ...typography.caption,
    fontWeight: '600',
  },
  metricValue: {
    ...typography.sectionTitle,
    fontVariant: ['tabular-nums'],
  },
  netCard: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  netLabel: {
    ...typography.bodyMedium,
  },
  netValue: {
    ...typography.sectionTitle,
    fontVariant: ['tabular-nums'],
  },
});
