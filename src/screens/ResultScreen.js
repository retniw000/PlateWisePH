// ResultScreen.js — part of PlateWise PH (moved out of App.js).

import { useRef, useState } from 'react';
import { Animated, Easing, LayoutAnimation, Pressable, ScrollView, View } from 'react-native';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { VERDICT } from '../../DFAEngine';
import { hoursShort } from '../../CodingRules';

import {
  FadeIn,
  PopIn,
  PrimaryButton,
  reduceMotion,
  RestrictedHours,
  ScreenHeader,
  T,
  WeekGuide,
} from '../components/ui';
import { DAY_ENDINGS, DAY_NAME } from '../preprocessing';
import { C, styles } from '../theme';

// ============================================================================
//  CODING RESULT
// ============================================================================
function statusFor(check) {
  const { result, day, holiday, timeLabel, mode, lastDigit } = check;
  const when = mode === 'live' ? 'today' : `on ${DAY_NAME[day]}`;
  const codingDayName = result.codingDay ? DAY_NAME[result.codingDay] : null;

  if (result.verdict === VERDICT.REJECTED) {
    return {
      kind: 'invalid',
      bg: C.greyBg,
      fg: C.body,
      icon: 'help-circle',
      title: 'Plate not recognized',
      sub: 'Use 3 letters + 4 digits, like NCA 1231.',
    };
  }
  if (result.verdict === VERDICT.CODING) {
    return {
      kind: 'restricted',
      bg: C.redBg,
      fg: C.red,
      icon: 'alert-triangle',
      title: `Restricted at ${timeLabel}`,
      sub: `Plate ending ${lastDigit} · ${codingDayName} coding`,
      hours: true,
    };
  }
  if (result.path.includes('SR')) {
    return {
      kind: 'caution',
      bg: C.amberBg,
      fg: C.amber,
      icon: 'clock',
      title: `Allowed at ${timeLabel}`,
      sub: `${codingDayName} coding · avoid these hours`,
      hours: true,
    };
  }
  if (holiday) {
    return {
      kind: 'allowed',
      bg: C.greenBg,
      fg: C.green,
      icon: 'check-circle',
      title: 'Allowed · holiday',
      sub: check.holidayName ? `${check.holidayName} · coding is lifted.` : 'Coding is lifted on holidays.',
    };
  }
  const weekend = day === 'Sat' || day === 'Sun';
  return {
    kind: 'allowed',
    bg: C.greenBg,
    fg: C.green,
    icon: 'check-circle',
    title: `Allowed ${when}`,
    sub: weekend ? 'No coding on weekends.' : `Your coding day is ${codingDayName}.`,
  };
}

/** Plain-language reason behind a verdict, shown under "Know why?". */
function whyText(check, st) {
  const { result, day, holiday, holidayName, timeLabel, lastDigit, city } = check;
  const cd = result.codingDay;
  const rule = `Plates ending in ${DAY_ENDINGS[cd].replace(' · ', ' or ')} are coded on ${DAY_NAME[cd]}s, ${hoursShort(city, ' and ')}${check.rules.note ? ` in ${city}` : ''}.`;
  let mine;
  if (st.kind === 'restricted') mine = `Yours ends in ${lastDigit}, and ${timeLabel} is inside those hours.`;
  else if (st.kind === 'caution') mine = `${timeLabel} is outside those hours.`;
  else if (holiday) mine = holidayName ? `${holidayName} is a holiday, so coding is lifted.` : 'Holidays are exempt.';
  else if (day === 'Sat' || day === 'Sun') mine = 'Weekends are exempt.';
  else mine = `Yours ends in ${lastDigit}, so ${DAY_NAME[day]} is free.`;
  return `${rule} ${mine}`;
}

/** Small line under a live Coding Restriction result: was an Apprehension Flag logged? */
function FlagNote({ note, onView }) {
  if (!note) return null;
  let icon = 'flag';
  let color = C.red;
  let text = 'Logged for review';
  if (note.error) {
    icon = 'alert-circle';
    color = C.muted;
    text = 'Could not log this for review';
  } else if (!note.added) {
    icon = 'check';
    color = C.body;
    text = 'Already logged for this coding window';
  }
  return (
    <FadeIn delay={220} style={[styles.card, styles.flagNote]}>
      <Feather name={icon} size={16} color={color} />
      <T w="s" style={{ flex: 1, marginLeft: 10, fontSize: 13, color }}>
        {text}
      </T>
      {!note.error && (
        <Pressable onPress={onView} hitSlop={8} style={styles.carCheck} accessibilityLabel="View flagged violations">
          <T w="s" style={{ fontSize: 13, color: C.teal }}>
            View
          </T>
          <Feather name="chevron-right" size={16} color={C.teal} />
        </Pressable>
      )}
    </FadeIn>
  );
}

export function ResultScreen({ check, onBack, onAnother, cars, onSave, flagNote, onViewFlags }) {
  const savedCar = cars.find((c) => c.plate === check.std.plate);
  const st = statusFor(check);
  const [why, setWhy] = useState(false);
  const chevron = useRef(new Animated.Value(0)).current;
  const toggleWhy = () => {
    if (!reduceMotion) LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    Animated.timing(chevron, { toValue: why ? 0 : 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    setWhy((w) => !w);
  };
  const dayText = `${DAY_NAME[check.day]}${check.holiday ? ' (holiday)' : ''}, ${check.timeLabel}`;
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <ScreenHeader title="Coding result" onBack={onBack} />
      <T w="s" style={[styles.tinyLabel, { marginTop: 22 }]}>
        {check.mode === 'live' ? 'Checked now' : 'Scheduled check'} · {dayText}
      </T>

      <View style={[styles.rowBetween, styles.plateHead]}>
        <View style={{ flex: 1 }}>
          <T w="b" style={{ fontSize: 34, letterSpacing: 0.3 }} numberOfLines={1}>
            {check.plateDisplay}
          </T>
          {check.valid && (
            <Pressable onPress={() => onSave(check.std.plate, savedCar)} style={styles.saveBtn} hitSlop={6}>
              <MaterialCommunityIcons name={savedCar ? 'bookmark-check' : 'bookmark-outline'} size={18} color={C.teal} />
              <T w="s" style={{ fontSize: 13, color: C.teal, marginLeft: 6 }} numberOfLines={1}>
                {savedCar ? `Saved as “${savedCar.name}” · Rename` : 'Save this plate'}
              </T>
            </Pressable>
          )}
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <T w="s" style={styles.tinyLabel}>
            Last digit
          </T>
          <T w="b" style={{ fontSize: 34, color: C.teal, marginTop: 0 }}>
            {check.lastDigit}
          </T>
        </View>
      </View>

      <PopIn delay={140} style={[styles.statusCard, { backgroundColor: st.bg }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <PopIn delay={320}>
            <Feather name={st.icon} size={24} color={st.fg} />
          </PopIn>
          <T w="b" style={{ fontSize: 22, color: st.fg, marginLeft: 10, flex: 1 }}>
            {st.title}
          </T>
        </View>
        <T w="m" style={{ fontSize: 14, color: st.fg, marginTop: 8 }}>
          {st.sub}
        </T>
        {st.kind === 'invalid' && !!check.std.plate && (
          <T style={{ fontSize: 13, color: C.body, marginTop: 8 }}>Read as “{check.std.plate}”.</T>
        )}
        {st.hours && (
          <>
            <View style={[styles.statusRule, { backgroundColor: st.fg }]} />
            <T w="s" style={{ fontSize: 13, color: st.fg }}>
              Restricted hours
            </T>
            <RestrictedHours color={st.fg} city={check.city} />
          </>
        )}
      </PopIn>

      {st.kind === 'restricted' && <FlagNote note={flagNote} onView={onViewFlags} />}

      {st.kind !== 'invalid' && (
        <FadeIn delay={280} style={styles.whyCard}>
          <Pressable
            onPress={toggleWhy}
            style={styles.whyHead}
            accessibilityRole="button"
            accessibilityState={{ expanded: why }}
          >
            <Feather name="help-circle" size={20} color={C.teal} />
            <T w="s" style={{ flex: 1, marginLeft: 10, fontSize: 15, color: C.teal }}>
              Know why?
            </T>
            <Animated.View style={{ transform: [{ rotate: chevron.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}>
              <Feather name="chevron-down" size={20} color={C.teal} />
            </Animated.View>
          </Pressable>

          {why && (
            <FadeIn from={6} duration={260} style={styles.whyBody}>
              <T style={styles.guideLine}>{whyText(check, st)}</T>

              <T w="s" style={[styles.tinyLabel, { marginTop: 18, marginBottom: 8 }]}>
                Plate endings by day
              </T>
              <WeekGuide highlightDay={check.result.codingDay} restricted={st.kind === 'restricted'} />

              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 16 }}>
                <Feather name="map-pin" size={16} color={C.muted} />
                <T style={{ fontSize: 13, color: C.muted, marginLeft: 8, flex: 1 }}>
                  {check.city} · {check.rules.source === 'MMDA UVVRP' ? 'MMDA UVVRP (Mitra, 2026)' : check.rules.source}
                </T>
              </View>
              <T style={[styles.footnote, { marginTop: 8 }]}>
                {check.rules.note || 'Local rules may differ.'}
              </T>
            </FadeIn>
          )}
        </FadeIn>
      )}

      <FadeIn delay={360}>
        <PrimaryButton label="Check another plate" arrow={false} onPress={onAnother} style={{ marginTop: 20 }} />
      </FadeIn>
    </ScrollView>
  );
}
