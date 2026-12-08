// ui.js — part of PlateWise PH (moved out of App.js).

import { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  UIManager,
  View,
} from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { Feather } from '@expo/vector-icons';
import { clockLabel, rulesFor } from '../../CodingRules';

import { LOGO_MARK } from '../assets';
import { DAY_ENDINGS, WEEKDAYS } from '../preprocessing';
import { C, F, styles, useTheme } from '../theme';

// ============================================================================
//  SHARED UI
// ============================================================================
export function T({ style, w = 'r', children, ...rest }) {
  return (
    <Text style={[{ fontFamily: F[w], color: C.ink }, style]} {...rest}>
      {children}
    </Text>
  );
}

export function Brand({ size = 34 }) {
  return (
    <View style={styles.brand}>
      <Image source={LOGO_MARK} style={{ width: size, height: size * 0.8 }} resizeMode="contain" />
      <T w="b" style={{ fontSize: size * 0.68, marginLeft: 8, letterSpacing: -0.3 }}>
        PlateWise
      </T>
      <T w="b" style={{ fontSize: size * 0.26, color: C.teal, marginLeft: 3, marginTop: -size * 0.3 }}>
        PH
      </T>
    </View>
  );
}

export function PrimaryButton({ label, onPress, disabled, arrow = true, style }) {
  return (
    <PressScale
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.primaryBtn, disabled && { opacity: 0.45 }, pressed && { opacity: 0.9 }, style]}
    >
      <T w="s" style={styles.primaryBtnText}>
        {label}
      </T>
      {arrow && <Feather name="arrow-right" size={22} color="#fff" style={styles.primaryBtnArrow} />}
    </PressScale>
  );
}

export function ScreenHeader({ title, onBack }) {
  return (
    <View style={styles.screenHeader}>
      <Pressable onPress={onBack} hitSlop={12} style={{ paddingRight: 14 }}>
        <Feather name="arrow-left" size={24} color={C.ink} />
      </Pressable>
      <T w="s" style={{ fontSize: 20 }}>
        {title}
      </T>
    </View>
  );
}

export function Card({ style, children }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Background behind every screen: faint roads with dashed lane lines, the same motif as the onboarding card. */
export function GlassBackdrop() {
  const { scheme } = useTheme();
  const dark = scheme === 'dark';
  const road = dark ? '#FFFFFF' : C.navy;
  const roadOp = dark ? 0.035 : 0.045;
  const lane = C.tealLine;
  const laneOp = dark ? 0.22 : 0.2;
  const roads = [
    { d: 'M430 70 C 300 120, 250 230, 120 270 S -40 330, -60 420', w: 46 },
    { d: 'M-40 640 C 80 600, 170 650, 250 740 S 380 880, 460 860', w: 40 },
    { d: 'M300 -40 C 290 120, 330 300, 450 420', w: 26 },
  ];
  return (
    <Svg style={StyleSheet.absoluteFill} pointerEvents="none" width="100%" height="100%" viewBox="0 0 400 880" preserveAspectRatio="xMidYMid slice">
      <Rect x="-100" y="-100" width="600" height="1080" fill={C.bg} />
      {roads.map((r, i) => (
        <Path key={`r${i}`} d={r.d} stroke={road} strokeOpacity={roadOp} strokeWidth={r.w} strokeLinecap="round" fill="none" />
      ))}
      {roads.map((r, i) => (
        <Path key={`l${i}`} d={r.d} stroke={lane} strokeOpacity={laneOp} strokeWidth={1.6} strokeDasharray="9 11" fill="none" />
      ))}
    </Svg>
  );
}

export function ScanCorners({ color = C.scan, size = 26, thickness = 3 }) {
  const base = { position: 'absolute', width: size, height: size, borderColor: color };
  return (
    <>
      <View style={[base, { top: 0, left: 0, borderTopWidth: thickness, borderLeftWidth: thickness }]} />
      <View style={[base, { top: 0, right: 0, borderTopWidth: thickness, borderRightWidth: thickness }]} />
      <View style={[base, { bottom: 0, left: 0, borderBottomWidth: thickness, borderLeftWidth: thickness }]} />
      <View style={[base, { bottom: 0, right: 0, borderBottomWidth: thickness, borderRightWidth: thickness }]} />
    </>
  );
}

export function PlateGraphic({ plate = 'NCA 1231', width = 240 }) {
  return (
    <View style={[styles.plate, { width }]}>
      <T w="s" style={styles.plateTop}>
        PILIPINAS
      </T>
      <T w="x" style={[styles.plateText, { fontSize: width * 0.165 }]}>
        {plate}
      </T>
    </View>
  );
}

export function useScanLine(active, distance) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) {
      v.stopAnimation();
      v.setValue(0.5);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [active, v]);
  return v.interpolate({ inputRange: [0, 1], outputRange: [-distance / 2, distance / 2] });
}

// ============================================================================
//  MOTION (built-in Animated, native driver; off when "reduce motion" is on)
// ============================================================================
export let reduceMotion = false;
AccessibilityInfo.isReduceMotionEnabled?.()
  .then((v) => {
    reduceMotion = !!v;
  })
  .catch(() => {});
AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v) => {
  reduceMotion = !!v;
});

// Old-architecture Android needs this for LayoutAnimation ("Know why?" expand).
if (Platform.OS === 'android' && !global.nativeFabricUIManager && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

/** Fades and slides its children up into place when it mounts. */
export function FadeIn({ delay = 0, from = 12, duration = 320, style, children }) {
  const v = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) return undefined;
    const a = Animated.timing(v, { toValue: 1, duration, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [v, delay, duration]);
  const translateY = v.interpolate({ inputRange: [0, 1], outputRange: [from, 0] });
  return <Animated.View style={[style, { opacity: v, transform: [{ translateY }] }]}>{children}</Animated.View>;
}

/** Springs in from slightly smaller, for cards that deliver a result. */
export function PopIn({ delay = 0, style, children }) {
  const v = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  useEffect(() => {
    if (reduceMotion) return undefined;
    const a = Animated.spring(v, { toValue: 1, delay, speed: 14, bounciness: 9, useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [v, delay]);
  const scale = v.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] });
  const opacity = v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' });
  return <Animated.View style={[style, { opacity, transform: [{ scale }] }]}>{children}</Animated.View>;
}

/** Pressable that shrinks a little while held. `style` may be a function of { pressed }. */
export function PressScale({ style, children, scaleTo = 0.97, ...rest }) {
  const s = useRef(new Animated.Value(1)).current;
  const go = (toValue) => Animated.spring(s, { toValue, speed: 40, bounciness: 6, useNativeDriver: true }).start();
  return (
    <Pressable {...rest} onPressIn={() => !reduceMotion && go(scaleTo)} onPressOut={() => go(1)}>
      {(state) => (
        <Animated.View style={[typeof style === 'function' ? style(state) : style, { transform: [{ scale: s }] }]}>
          {children}
        </Animated.View>
      )}
    </Pressable>
  );
}

/** Slow up-and-down drift, for the welcome illustration. */
export function useFloat(distance = 5, duration = 2200) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduceMotion) return undefined;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [v, duration]);
  return v.interpolate({ inputRange: [0, 1], outputRange: [-distance, distance] });
}

export function Stepper({ value, onMinus, onPlus }) {
  return (
    <View style={styles.stepper}>
      <Pressable onPress={onMinus} style={styles.stepBtn} hitSlop={6}>
        <Feather name="minus" size={18} color={C.ink} />
      </Pressable>
      <T w="s" style={styles.stepValue}>
        {value}
      </T>
      <Pressable onPress={onPlus} style={styles.stepBtn} hitSlop={6}>
        <Feather name="plus" size={18} color={C.ink} />
      </Pressable>
    </View>
  );
}

export function Chip({ label, active, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <T w="s" style={[styles.chipText, active && { color: '#fff' }]}>
        {label}
      </T>
    </Pressable>
  );
}

/** "7:00–10:00 AM", or "7:00 AM–7:00 PM" when the window crosses noon. */
function rangeLabel(w) {
  const start = clockLabel(w.start);
  const sameMer = (w.start >= 720) === (w.end >= 720);
  return `${sameMer ? start.slice(0, -3) : start}–${clockLabel(w.end)}`;
}

export function RestrictedHours({ color, city }) {
  return (
    <View style={styles.hoursRow}>
      {rulesFor(city).windows.map((w) => (
        <View key={w.start} style={{ flex: 1 }}>
          <T w="s" style={[styles.hoursTime, { color }]}>
            {rangeLabel(w)}
          </T>
          <T style={[styles.hoursLabel, { color }]}>{w.label}</T>
        </View>
      ))}
    </View>
  );
}

export function WeekGuide({ highlightDay, restricted }) {
  return (
    <View style={styles.weekGuide}>
      {WEEKDAYS.map((d) => {
        const on = d === highlightDay;
        return (
          <View key={d} style={[styles.weekCell, on && { backgroundColor: restricted ? C.redBg : C.tealSoft }]}>
            <T w="s" style={[styles.weekDay, on && { color: restricted ? C.red : C.teal }]}>
              {d}
            </T>
            <T w="s" style={[styles.weekEnd, on && { color: restricted ? C.red : C.teal }]}>
              {DAY_ENDINGS[d]}
            </T>
          </View>
        );
      })}
    </View>
  );
}
