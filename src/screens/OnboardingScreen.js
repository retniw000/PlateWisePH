// OnboardingScreen.js — part of PlateWise PH (moved out of App.js).

import { useEffect, useRef } from 'react';
import { Animated, Easing, Image, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image as AnimatedImage } from 'expo-image';
import Svg, { Path } from 'react-native-svg';

import { LOGO_FULL, LOGO_FULL_DARK, SPLASH_ANIM, SPLASH_ANIM_DARK } from '../assets';
import {
  Brand,
  FadeIn,
  PlateGraphic,
  PopIn,
  PrimaryButton,
  reduceMotion,
  ScanCorners,
  T,
  useFloat,
  useScanLine,
} from '../components/ui';
import { C, styles, useTheme } from '../theme';

// ============================================================================
//  SPLASH + ONBOARDING
// ============================================================================
// The native splash is a plain background, so the logo animates in from nothing here.
// Timeline: logo builds in for 1.1 s, holds, then the splash fades out and onDone fires.
const SPLASH_HOLD_MS = 1700;
const SPLASH_FADE_MS = 280;

export function SplashView({ onDone }) {
  const { scheme } = useTheme();
  const dark = scheme === 'dark';
  const still = reduceMotion; // "reduce motion": show the finished logo, no build-in
  const fade = useRef(new Animated.Value(1)).current;
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    let anim;
    const t = setTimeout(
      () => {
        anim = Animated.timing(fade, {
          toValue: 0,
          duration: SPLASH_FADE_MS,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        });
        anim.start(() => doneRef.current?.());
      },
      still ? 900 : SPLASH_HOLD_MS
    );
    return () => {
      clearTimeout(t);
      anim?.stop();
    };
  }, [fade, still]);

  return (
    <Animated.View
      style={[styles.fill, { alignItems: 'center', justifyContent: 'center', backgroundColor: C.bg, opacity: fade }]}
      accessible
      accessibilityLabel="PlateWise PH. Plan your travel wisely."
    >
      {still ? (
        <Image source={dark ? LOGO_FULL_DARK : LOGO_FULL} style={{ width: 230, height: 249 }} resizeMode="contain" />
      ) : (
        <AnimatedImage
          source={dark ? SPLASH_ANIM_DARK : SPLASH_ANIM}
          style={{ width: 230, height: 249 }}
          contentFit="contain"
          autoplay
          transition={0}
        />
      )}
    </Animated.View>
  );
}

function RoadLines() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 372 300" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
      <Path d="M150 300 C 220 240, 300 230, 372 150" stroke="#2A4462" strokeWidth={34} fill="none" opacity={0.55} />
      <Path d="M150 300 C 220 240, 300 230, 372 150" stroke="#5E7896" strokeWidth={2} strokeDasharray="10 10" fill="none" opacity={0.7} />
      <Path d="M0 250 C 60 230, 110 250, 160 300" stroke="#2A4462" strokeWidth={22} fill="none" opacity={0.45} />
    </Svg>
  );
}

export function OnboardingScreen({ onStart }) {
  const line = useScanLine(true, 60);
  const float = useFloat();
  return (
    <SafeAreaView style={styles.fill} edges={['top', 'bottom']}>
      <ScrollView contentContainerStyle={[styles.page, { flexGrow: 1, paddingBottom: 36 }]}>
        <FadeIn from={-8}>
          <Brand />
        </FadeIn>
        <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 24 }}>
          <PopIn delay={100}>
            <View style={[styles.heroCard, styles.heroCenter, { height: 220 }]}>
              <RoadLines />
              <Animated.View style={[styles.heroFrame, { transform: [{ translateY: float }] }]}>
                <ScanCorners />
                <PlateGraphic width={220} />
                <Animated.View style={[styles.scanLine, { transform: [{ translateY: line }] }]} />
              </Animated.View>
            </View>
          </PopIn>
          <FadeIn delay={260}>
            <T w="b" style={[styles.h1, { marginTop: 30 }]}>
              Is your car coding today?
            </T>
            <T style={styles.sub}>Scan or type a plate and PlateWise checks it against the MMDA number coding schedule.</T>
          </FadeIn>
        </View>
        <FadeIn delay={400}>
          <PrimaryButton label="Get started" onPress={onStart} />
          <T style={[styles.footnote, { textAlign: 'center', marginTop: 14 }]}>Metro Manila · MMDA number coding</T>
        </FadeIn>
      </ScrollView>
    </SafeAreaView>
  );
}
