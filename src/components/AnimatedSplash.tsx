import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { palette, spacing, useTheme } from '../theme';

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface AnimatedSplashProps {
  ready: boolean;
  onFinish: () => void;
}

export function AnimatedSplash({ ready, onFinish }: AnimatedSplashProps) {
  const { colors, isDark } = useTheme();

  const logoScale = useRef(new Animated.Value(0.72)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const logoTranslateY = useRef(new Animated.Value(12)).current;
  const lineDash = useRef(new Animated.Value(120)).current;
  const headOpacity = useRef(new Animated.Value(0)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const titleTranslateY = useRef(new Animated.Value(10)).current;
  const overlayOpacity = useRef(new Animated.Value(1)).current;

  const readyRef = useRef(ready);
  readyRef.current = ready;

  const animDoneRef = useRef(false);
  const exitedRef = useRef(false);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const triggerExit = useRef(() => {
    if (exitedRef.current) {
      return;
    }
    exitedRef.current = true;
    Animated.timing(overlayOpacity, {
      toValue: 0,
      duration: 320,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      onFinishRef.current();
    });
  }).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          damping: 12,
          stiffness: 150,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 380,
          useNativeDriver: true,
        }),
        Animated.timing(logoTranslateY, {
          toValue: 0,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(lineDash, {
        toValue: 0,
        duration: 550,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
      Animated.parallel([
        Animated.timing(headOpacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(titleOpacity, {
          toValue: 1,
          duration: 360,
          useNativeDriver: true,
        }),
        Animated.timing(titleTranslateY, {
          toValue: 0,
          duration: 360,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(650),
    ]).start(({ finished }) => {
      if (!finished) {
        return;
      }
      animDoneRef.current = true;
      if (readyRef.current) {
        triggerExit();
      }
    });
    // Jalankan sekuens animasi sekali saat splash mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (ready && animDoneRef.current) {
      triggerExit();
    }
  }, [ready, triggerExit]);

  const bg = colors.background;
  const darkPart = isDark ? palette.obsidian : palette.charcoal800;
  const arrowColor = isDark ? palette.teal400 : palette.charcoal800;
  const titleColor = isDark ? palette.teal400 : colors.textPrimary;

  return (
    <Animated.View
      style={[
        styles.overlay,
        { backgroundColor: bg, opacity: overlayOpacity },
      ]}
    >
      <View style={styles.centerBox}>
        <Animated.View
          style={{
            opacity: logoOpacity,
            transform: [
              { scale: logoScale },
              { translateY: logoTranslateY },
            ],
          }}
        >
          <Svg width={116} height={116} viewBox="0 0 112 112" fill="none">
            <Defs>
              <SvgLinearGradient
                id="splashWalletGrad"
                x1="16"
                y1="88"
                x2="88"
                y2="34"
                gradientUnits="userSpaceOnUse"
              >
                <Stop offset="0%" stopColor={palette.teal700} />
                <Stop offset="100%" stopColor={palette.teal500} />
              </SvgLinearGradient>
            </Defs>

            {/* Back flap */}
            <Path
              d="M24 34L66 22C69.5 21 73 23.6 73 27.2V34H24Z"
              fill={darkPart}
            />
            {/* Wallet body */}
            <Rect
              x={16}
              y={34}
              width={66}
              height={50}
              rx={12}
              fill="url(#splashWalletGrad)"
            />
            {/* Clasp */}
            <Rect
              x={64}
              y={52}
              width={22}
              height={14}
              rx={7}
              fill={darkPart}
            />
            <Circle cx={71} cy={59} r={2.6} fill={palette.white} />

            {/* Cutout channel */}
            <AnimatedPath
              d="M12 84L34 62L46 72L87 25"
              stroke={bg}
              strokeWidth={11}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={[120, 120]}
              strokeDashoffset={lineDash}
            />
            <AnimatedPath
              d="M74 24H88V38"
              stroke={bg}
              strokeWidth={11}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={headOpacity}
            />

            {/* High-contrast growth arrow */}
            <AnimatedPath
              d="M12 84L34 62L46 72L87 25"
              stroke={arrowColor}
              strokeWidth={5.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={[120, 120]}
              strokeDashoffset={lineDash}
            />
            <AnimatedPath
              d="M74 24H88V38"
              stroke={arrowColor}
              strokeWidth={5.5}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={headOpacity}
            />
          </Svg>
        </Animated.View>

        <Animated.Text
          style={[
            styles.title,
            {
              color: titleColor,
              opacity: titleOpacity,
              transform: [{ translateY: titleTranslateY }],
            },
          ]}
        >
          DompetKu
        </Animated.Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
  },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginTop: spacing.md,
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
});
