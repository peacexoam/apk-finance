import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { palette, spacing, useTheme } from '../theme';

const BAR_HEIGHT = 60;
const CORNER_RADIUS = 22;
const INNER_HORIZONTAL_PAD = 24;
const BUBBLE_SIZE = 46;
const BUBBLE_TOP = -2;
const CRADLE_RADIUS = BUBBLE_SIZE / 2 + 5; // Concentric 5px gap around bubble
const SHOULDER_OFFSET = CRADLE_RADIUS + 10;

const TAB_ICONS: Record<
  string,
  {
    outline: keyof typeof Ionicons.glyphMap;
    filled: keyof typeof Ionicons.glyphMap;
    label: string;
  }
> = {
  Home: { outline: 'home-outline', filled: 'home', label: 'Home' },
  Transactions: {
    outline: 'swap-horizontal-outline',
    filled: 'swap-horizontal',
    label: 'Transactions',
  },
  Budgets: {
    outline: 'pie-chart-outline',
    filled: 'pie-chart',
    label: 'Budgets',
  },
  Analytics: {
    outline: 'bar-chart-outline',
    filled: 'bar-chart',
    label: 'Analytics',
  },
  Accounts: {
    outline: 'wallet-outline',
    filled: 'wallet',
    label: 'Accounts',
  },
};

function buildNotchPath(
  width: number,
  height: number,
  centerX: number
): string {
  if (width <= 0) {
    return '';
  }

  const r = Math.min(CORNER_RADIUS, height / 2);
  const bubbleCenterY = BUBBLE_TOP + BUBBLE_SIZE / 2;
  const arcLeftX = centerX - CRADLE_RADIUS;
  const arcRightX = centerX + CRADLE_RADIUS;
  const s = Math.max(r, centerX - SHOULDER_OFFSET);
  const e = Math.min(width - r, centerX + SHOULDER_OFFSET);

  return [
    `M 0 ${r}`,
    `A ${r} ${r} 0 0 1 ${r} 0`,
    `L ${s} 0`,
    `C ${s + 8} 0, ${arcLeftX} 6, ${arcLeftX} ${bubbleCenterY}`,
    `A ${CRADLE_RADIUS} ${CRADLE_RADIUS} 0 0 0 ${arcRightX} ${bubbleCenterY}`,
    `C ${arcRightX} 6, ${e - 8} 0, ${e} 0`,
    `L ${width - r} 0`,
    `A ${r} ${r} 0 0 1 ${width} ${r}`,
    `L ${width} ${height - r}`,
    `A ${r} ${r} 0 0 1 ${width - r} ${height}`,
    `L ${r} ${height}`,
    `A ${r} ${r} 0 0 1 0 ${height - r}`,
    'Z',
  ].join(' ');
}

export function FloatingBubbleTabBar({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const [barWidth, setBarWidth] = useState(0);

  const animIndex = useRef(new Animated.Value(state.index)).current;
  const pathRef = useRef<Path>(null);
  const shadowPathRef = useRef<Path>(null);

  const tabCount = state.routes.length;
  const tabsAreaWidth = Math.max(0, barWidth - INNER_HORIZONTAL_PAD * 2);
  const tabWidth = tabCount > 0 ? tabsAreaWidth / tabCount : 0;

  const getCenterX = (index: number) =>
    INNER_HORIZONTAL_PAD + tabWidth * index + tabWidth / 2;

  useEffect(() => {
    Animated.spring(animIndex, {
      toValue: state.index,
      useNativeDriver: false,
      damping: 18,
      stiffness: 165,
      mass: 0.85,
    }).start();
  }, [state.index, animIndex]);

  useEffect(() => {
    if (barWidth <= 0) {
      return;
    }
    const listenerId = animIndex.addListener(({ value }) => {
      const cx = getCenterX(value);
      const nextPath = buildNotchPath(barWidth, BAR_HEIGHT, cx);
      pathRef.current?.setNativeProps({ d: nextPath });
      shadowPathRef.current?.setNativeProps({ d: nextPath });
    });

    return () => {
      animIndex.removeListener(listenerId);
    };
  }, [barWidth, tabWidth, animIndex]);

  const handleLayout = (event: LayoutChangeEvent) => {
    const measuredWidth = event.nativeEvent.layout.width;
    if (measuredWidth > 0 && measuredWidth !== barWidth) {
      setBarWidth(measuredWidth);
    }
  };

  const bottomOffset = Math.max(insets.bottom, 8) + spacing.md;
  const activeRoute = state.routes[state.index];
  const activeIconMeta = TAB_ICONS[activeRoute.name] ?? {
    outline: 'ellipse-outline',
    filled: 'ellipse',
    label: activeRoute.name,
  };

  const bubbleTranslateX =
    barWidth > 0
      ? animIndex.interpolate({
          inputRange: state.routes.map((_, idx) => idx),
          outputRange: state.routes.map(
            (_, idx) => getCenterX(idx) - BUBBLE_SIZE / 2
          ),
        })
      : 0;

  const barFill = isDark ? colors.surface : palette.white;
  const initialPath =
    barWidth > 0
      ? buildNotchPath(barWidth, BAR_HEIGHT, getCenterX(state.index))
      : '';

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          bottom: bottomOffset,
          left: spacing.lg,
          right: spacing.lg,
        },
      ]}
    >
      <View onLayout={handleLayout} style={styles.container}>
        {barWidth > 0 && (
          <>
            <Svg
              width={barWidth}
              height={BAR_HEIGHT + 10}
              style={styles.svgCanvas}
            >
              <Path
                ref={shadowPathRef}
                d={initialPath}
                fill={isDark ? 'rgba(0, 0, 0, 0.35)' : 'rgba(15, 23, 42, 0.08)'}
                transform="translate(0, 4)"
              />
              <Path
                ref={pathRef}
                d={initialPath}
                fill={barFill}
                stroke={colors.border}
                strokeWidth={1.2}
              />
            </Svg>

            {/* Floating Gradient Bubble */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.bubbleContainer,
                {
                  transform: [{ translateX: bubbleTranslateX }],
                },
                Platform.select({
                  ios: {
                    shadowColor: palette.teal700,
                    shadowOffset: { width: 0, height: 6 },
                    shadowOpacity: 0.32,
                    shadowRadius: 10,
                  },
                  android: {
                    elevation: 8,
                  },
                }),
              ]}
            >
              <LinearGradient
                colors={[palette.teal700, palette.teal500, palette.teal400]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.bubbleGradient}
              >
                <Ionicons
                  name={activeIconMeta.outline}
                  size={22}
                  color={palette.white}
                />
              </LinearGradient>
            </Animated.View>
          </>
        )}

        {/* Tab Touch Targets */}
        <View style={styles.tabsRow}>
          {state.routes.map((route, index) => {
            const { options } = descriptors[route.key];
            const isFocused = state.index === index;
            const iconMeta = TAB_ICONS[route.name] ?? {
              outline: 'ellipse-outline',
              filled: 'ellipse',
              label: route.name,
            };

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name, route.params);
              }
            };

            const onLongPress = () => {
              navigation.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={
                  options.tabBarAccessibilityLabel ?? iconMeta.label
                }
                onPress={onPress}
                onLongPress={onLongPress}
                style={({ pressed }) => [
                  styles.tabButton,
                  { opacity: pressed ? 0.7 : 1 },
                ]}
              >
                {!isFocused && (
                  <Ionicons
                    name={iconMeta.outline}
                    size={22}
                    color={colors.textSecondary}
                  />
                )}
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    height: BAR_HEIGHT + 22,
    justifyContent: 'flex-end',
  },
  container: {
    height: BAR_HEIGHT,
    width: '100%',
    justifyContent: 'center',
  },
  svgCanvas: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  bubbleContainer: {
    position: 'absolute',
    top: BUBBLE_TOP,
    left: 0,
    width: BUBBLE_SIZE,
    height: BUBBLE_SIZE,
    borderRadius: BUBBLE_SIZE / 2,
  },
  bubbleGradient: {
    width: BUBBLE_SIZE,
    height: BUBBLE_SIZE,
    borderRadius: BUBBLE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: BAR_HEIGHT,
    paddingHorizontal: INNER_HORIZONTAL_PAD,
  },
  tabButton: {
    flex: 1,
    height: '100%',
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
