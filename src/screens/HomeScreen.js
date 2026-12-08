// HomeScreen.js — part of PlateWise PH (moved out of App.js).

import { Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import { rulesFor } from '../../CodingRules';

import { Brand, PressScale, PrimaryButton, T } from '../components/ui';
import { holidayFor, NCR_CITIES } from '../preprocessing';
import { SavedPlates } from './MyCarsScreen';
import { C, styles, useTheme } from '../theme';

/** Sun/moon button that flips between light and dark mode. */
export function ThemeToggle() {
  const { scheme, setMode } = useTheme();
  const dark = scheme === 'dark';
  return (
    <Pressable
      onPress={() => setMode(dark ? 'light' : 'dark')}
      hitSlop={10}
      style={styles.iconBtn}
      accessibilityLabel={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      <Feather name={dark ? 'sun' : 'moon'} size={20} color={C.ink} />
    </Pressable>
  );
}

export function HomeScreen({ plateText, setPlateText, city, onPickCity, onScan, onCheck, onHelp, onFlags, pendingFlags, holiday, cars }) {
  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <View style={styles.topRow}>
        <Brand />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable
            onPress={onFlags}
            hitSlop={10}
            style={styles.iconBtn}
            accessibilityLabel={pendingFlags ? `Flagged violations, ${pendingFlags} pending` : 'Flagged violations'}
          >
            <Feather name="flag" size={19} color={C.ink} />
            {pendingFlags > 0 && (
              <View style={styles.badge}>
                <T w="b" style={styles.badgeText}>
                  {pendingFlags > 99 ? '99+' : pendingFlags}
                </T>
              </View>
            )}
          </Pressable>
          <ThemeToggle />
          <Pressable onPress={onHelp} hitSlop={10} style={styles.iconBtn} accessibilityLabel="How coding works">
            <Feather name="help-circle" size={20} color={C.ink} />
          </Pressable>
        </View>
      </View>

      <T w="b" style={[styles.h1, { marginTop: 26 }]}>
        Check a plate
      </T>

      <PressScale onPress={onScan} style={({ pressed }) => [styles.scanCard, pressed && { opacity: 0.94 }]}>
        <View style={styles.scanIconTile}>
          <MaterialCommunityIcons name="scan-helper" size={26} color={C.scan} />
        </View>
        <View style={{ flex: 1, marginLeft: 16 }}>
          <T w="s" style={{ fontSize: 18, color: '#fff' }}>
            Scan your plate
          </T>
          <T style={{ fontSize: 13, color: '#C3CEDA', marginTop: 4 }}>Use your camera</T>
        </View>
        <Feather name="chevron-right" size={24} color="#fff" />
      </PressScale>

      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <T style={styles.dividerText}>or type it</T>
        <View style={styles.dividerLine} />
      </View>

      <T w="s" style={styles.fieldLabel}>
        Plate number
      </T>
      <View style={styles.plateInputWrap}>
        <TextInput
          value={plateText}
          onChangeText={(t) => setPlateText(t.toUpperCase())}
          placeholder="NCA 1231"
          placeholderTextColor={C.placeholder}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={16}
          returnKeyType="done"
          onSubmitEditing={onCheck}
          style={styles.plateInput}
        />
        <Feather name="edit-2" size={20} color={C.muted} />
      </View>
      <SavedPlates cars={cars} current={plateText} onPick={setPlateText} />

      <Pressable onPress={onPickCity} style={[styles.card, styles.locationCard]}>
        <Feather name="map-pin" size={22} color={C.teal} />
        <View style={{ flex: 1, marginLeft: 14 }}>
          <T w="s" style={styles.tinyLabel}>
            Location
          </T>
          <T w="m" style={{ fontSize: 15, marginTop: 2 }}>
            {city}, Metro Manila
          </T>
        </View>
        <Feather name="chevron-down" size={20} color={C.muted} />
      </Pressable>
      {rulesFor(city).note && <T style={styles.helper}>{rulesFor(city).note}</T>}
      {(() => {
        const hol = holidayFor(new Date(), holiday);
        if (!hol.holiday) return null;
        return <T style={styles.helper}>{hol.holidayName ? `Today is ${hol.holidayName} · no coding` : 'Holiday mode on'}</T>;
      })()}

      <PrimaryButton label="Check restrictions" onPress={onCheck} disabled={!plateText.trim()} style={{ marginTop: 22 }} />
    </ScrollView>
  );
}

export function CityPicker({ visible, city, onSelect, onClose }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.sheetBackdrop} onPress={onClose} />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
        <View style={styles.sheetHandle} />
        <T w="b" style={{ fontSize: 18, marginBottom: 4 }}>
          Check location
        </T>
        <T style={{ fontSize: 13, color: C.muted, marginBottom: 10 }}>All cities use the MMDA baseline schedule here.</T>
        <ScrollView style={{ maxHeight: 380 }}>
          {NCR_CITIES.map((c) => (
            <Pressable key={c} onPress={() => onSelect(c)} style={styles.sheetRow}>
              <T w={c === city ? 's' : 'r'} style={{ fontSize: 16, color: c === city ? C.teal : C.ink }}>
                {c}
              </T>
              {c === city && <Feather name="check" size={20} color={C.teal} />}
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}
