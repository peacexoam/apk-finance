import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  LayoutChangeEvent,
  Platform,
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
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient as SvgLinearGradient,
  Path,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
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

const CHART_HEIGHT = 190;
const CHART_TOP_PAD = 18;
const CHART_BOTTOM_PAD = 28;
const CHART_LEFT_PAD = 44;
const CHART_RIGHT_PAD = 12;

interface Point {
  x: number;
  y: number;
  label: string;
  balance: number;
}

function formatCompactRp(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(1).replace(/\.0$/, '')}jt`;
  }
  if (abs >= 1_000) {
    return `${sign}${Math.round(abs / 1_000)}rb`;
  }
  return `${sign}${Math.round(abs)}`;
}

/** Membuat kurva halus (smooth cubic bezier) melewati seluruh titik */
function buildSmoothLinePath(points: Point[]): string {
  if (points.length === 0) {
    return '';
  }
  if (points.length === 1) {
    return `M ${points[0].x} ${points[0].y}`;
  }

  const parts: string[] = [`M ${points[0].x} ${points[0].y}`];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = (p0.x + p1.x) / 2;
    parts.push(`C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`);
  }
  return parts.join(' ');
}

function buildSmoothAreaPath(points: Point[], baselineY: number): string {
  if (points.length === 0) {
    return '';
  }
  const line = buildSmoothLinePath(points);
  const last = points[points.length - 1];
  const first = points[0];
  return `${line} L ${last.x} ${baselineY} L ${first.x} ${baselineY} Z`;
}

export function AnalyticsScreen() {
  const navigation = useNavigation<AnalyticsNavProp>();
  const insets = useSafeAreaInsets();
  const { colors, components, isDark } = useTheme();
  const { recentTransactions, totalBalance, showBalance, refreshAll } =
    useFinance();

  const [period, setPeriod] = useState<AnalyticsPeriod>('daily');
  const [summary, setSummary] = useState<AnalyticsSummary>({
    totalIncome: 0,
    totalExpense: 0,
    currentBalance: totalBalance,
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
  }, [period, recentTransactions, totalBalance, loadAnalytics]);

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

  const netCashFlow = summary.totalIncome - summary.totalExpense;
  const plotHeight = CHART_HEIGHT - CHART_TOP_PAD - CHART_BOTTOM_PAD;
  const baselineY = CHART_TOP_PAD + plotHeight;
  const plotWidth = Math.max(1, chartWidth - CHART_LEFT_PAD - CHART_RIGHT_PAD);

  const balances = summary.buckets.map((b) => b.balance);
  const rawMin = balances.length > 0 ? Math.min(...balances) : 0;
  const rawMax = balances.length > 0 ? Math.max(...balances) : 0;
  const span = rawMax - rawMin;
  const yPad = span > 0 ? span * 0.25 : Math.max(50_000, Math.abs(rawMax) * 0.1);
  const yMin = rawMin - yPad;
  const yMax = rawMax + yPad;
  const yRange = Math.max(1, yMax - yMin);

  const points: Point[] = summary.buckets.map((bucket, idx) => {
    const x =
      summary.buckets.length <= 1
        ? CHART_LEFT_PAD + plotWidth / 2
        : CHART_LEFT_PAD + (idx / (summary.buckets.length - 1)) * plotWidth;
    const ratio = (bucket.balance - yMin) / yRange;
    const y = baselineY - ratio * plotHeight;
    return { x, y, label: bucket.label, balance: bucket.balance };
  });

  const linePath = buildSmoothLinePath(points);
  const areaPath = buildSmoothAreaPath(points, baselineY);
  const midYVal = (yMin + yMax) / 2;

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

      {/* Adaptive Line Chart Card (Putih + Border + Shadow di Light Mode, Gelap di Dark Mode) */}
      <View
        style={[
          styles.chartCard,
          {
            backgroundColor: isDark ? colors.surface : colors.background,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: components.balanceCard.borderRadius,
            padding: components.balanceCard.padding,
          },
          Platform.select({
            ios: {
              shadowColor: '#000000',
              shadowOffset: { width: 0, height: 6 },
              shadowOpacity: isDark ? 0.35 : 0.06,
              shadowRadius: 14,
            },
            android: {
              elevation: 4,
            },
          }),
        ]}
      >
        <View style={styles.chartHeader}>
          <View>
            <Text style={[styles.chartTitle, { color: colors.textPrimary }]}>
              Perkembangan Saldo
            </Text>
            <Text
              style={[styles.chartSubtitle, { color: colors.textSecondary }]}
            >
              Saldo saat ini:{' '}
              {showBalance ? formatRupiah(summary.currentBalance) : '***'}
            </Text>
          </View>
        </View>

        <View onLayout={handleChartLayout} style={styles.chartArea}>
          {loading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : error ? (
            <Text style={[styles.chartMessage, { color: colors.expense }]}>
              {error}
            </Text>
          ) : points.length === 0 ? (
            <Text style={[styles.chartMessage, { color: colors.textSecondary }]}>
              Belum ada data saldo untuk periode ini.
            </Text>
          ) : (
            chartWidth > 0 && (
              <Svg width={chartWidth} height={CHART_HEIGHT}>
                <Defs>
                  <SvgLinearGradient
                    id="balanceAreaGrad"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <Stop
                      offset="0%"
                      stopColor={colors.primaryAccent}
                      stopOpacity={isDark ? '0.35' : '0.26'}
                    />
                    <Stop
                      offset="100%"
                      stopColor={colors.primaryAccent}
                      stopOpacity="0.02"
                    />
                  </SvgLinearGradient>
                </Defs>

                {/* Gridlines + Y-axis labels */}
                {[
                  { y: CHART_TOP_PAD, val: yMax },
                  { y: CHART_TOP_PAD + plotHeight / 2, val: midYVal },
                  { y: baselineY, val: yMin },
                ].map((tick, i) => (
                  <React.Fragment key={`y-${i}`}>
                    <Line
                      x1={CHART_LEFT_PAD}
                      y1={tick.y}
                      x2={chartWidth - CHART_RIGHT_PAD}
                      y2={tick.y}
                      stroke={colors.border}
                      strokeDasharray="4 4"
                      strokeWidth={1}
                    />
                    <SvgText
                      x={CHART_LEFT_PAD - 6}
                      y={tick.y + 4}
                      fill={colors.textSecondary}
                      fontSize={10}
                      textAnchor="end"
                    >
                      {showBalance ? formatCompactRp(tick.val) : '***'}
                    </SvgText>
                  </React.Fragment>
                ))}

                {/* Area gradient + Smooth single line */}
                <Path d={areaPath} fill="url(#balanceAreaGrad)" />
                <Path
                  d={linePath}
                  fill="none"
                  stroke={isDark ? colors.primaryAccent : colors.primary}
                  strokeWidth={2.5}
                />

                {/* Data points & X-axis labels */}
                {points.map((pt, index) => {
                  const isLast = index === points.length - 1;
                  const lineStroke = isDark
                    ? colors.primaryAccent
                    : colors.primary;
                  return (
                    <React.Fragment key={`${pt.label}-${index}`}>
                      <Circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isLast ? 4.5 : 3}
                        fill={
                          isLast
                            ? isDark
                              ? colors.surface
                              : colors.background
                            : lineStroke
                        }
                        stroke={lineStroke}
                        strokeWidth={isLast ? 2.5 : 0}
                      />
                      <SvgText
                        x={pt.x}
                        y={CHART_HEIGHT - 6}
                        fill={colors.textSecondary}
                        fontSize={11}
                        textAnchor="middle"
                      >
                        {pt.label}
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
            {showBalance ? formatRupiah(summary.totalIncome) : '***'}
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
            {showBalance ? formatRupiah(summary.totalExpense) : '***'}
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
          {showBalance
            ? `${netCashFlow >= 0 ? '+' : ''}${formatRupiah(netCashFlow)}`
            : '***'}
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
  chartSubtitle: {
    ...typography.caption,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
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
