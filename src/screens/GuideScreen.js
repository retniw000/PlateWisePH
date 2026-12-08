// GuideScreen.js — part of PlateWise PH (moved out of App.js).

import { ScrollView, View } from 'react-native';

import { Brand, Card, Chip, RestrictedHours, T, WeekGuide } from '../components/ui';
import { ThemeToggle } from './HomeScreen';
import { C, styles, useTheme } from '../theme';

// ============================================================================
//  GUIDE TAB
// ============================================================================
function AppearanceCard() {
  const { mode, setMode } = useTheme();
  const options = [
    ['system', 'System'],
    ['light', 'Light'],
    ['dark', 'Dark'],
  ];
  return (
    <View style={[styles.rowBetween, styles.sectionRule, { marginTop: 26, paddingTop: 18 }]}>
      <T w="s" style={{ fontSize: 16 }}>
        Appearance
      </T>
      <View style={[styles.wrap, { gap: 6 }]}>
        {options.map(([key, label]) => (
          <Chip key={key} label={label} active={mode === key} onPress={() => setMode(key)} />
        ))}
      </View>
    </View>
  );
}

export function GuideScreen() {
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.topRow}>
        <Brand />
        <ThemeToggle />
      </View>
      <T w="b" style={[styles.h1, { marginTop: 26 }]}>
        How coding works
      </T>
      <T style={styles.sub}>Your plate’s last digit sets your coding day.</T>

      <View style={[styles.accentBlock, { marginTop: 22 }]}>
        <T w="s" style={styles.tinyLabel}>
          Restricted hours, Monday to Friday
        </T>
        <RestrictedHours color={C.ink} />
      </View>

      <T w="b" style={styles.sectionTitle}>
        Which day is yours?
      </T>
      <WeekGuide highlightDay={null} />

      <T w="b" style={styles.sectionTitle}>
        When coding doesn’t apply
      </T>
      {[
        'Weekends',
        'Regular and special non-working holidays (detected automatically, 2026–2027)',
        'Outside 7–10 AM and 5–8 PM',
        'In Makati: outside 7 AM–7 PM (no window hours)',
      ].map((line, i) => (
        <View key={line} style={[styles.listRow, i === 0 && { borderTopWidth: 1, borderTopColor: C.line }]}>
          <T style={[styles.guideLine, { fontSize: 14 }]}>{line}</T>
        </View>
      ))}

      <AppearanceCard />

      <Card style={{ marginTop: 22, backgroundColor: C.navy, borderColor: C.navy }}>
        <T w="s" style={{ fontSize: 12, color: C.scan }}>
          COSC 302 · Automata and Language Theory
        </T>
        <T w="s" style={{ color: '#fff', fontSize: 15, marginTop: 8 }}>
          Group 12 · BSCS 3-5
        </T>
        <T style={{ color: '#93A3B5', fontSize: 12, marginTop: 10 }}>
          Polytechnic University of the Philippines · CCIS
        </T>
      </Card>
      <T style={[styles.footnote, { marginTop: 12 }]}>Plate reading powered by Google ML Kit (on-device).</T>
    </ScrollView>
  );
}
