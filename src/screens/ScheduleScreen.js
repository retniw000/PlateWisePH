// ScheduleScreen.js — part of PlateWise PH (moved out of App.js).

import { useState } from 'react';
import { ScrollView, Switch, TextInput, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { DAY_SYMBOLS, GROUP_CODING_DAY } from '../../DFAEngine';
import { holidayOn, hoursShort, nextDateFor, nextHoliday, timeToSymbol } from '../../CodingRules';

import { Brand, Card, Chip, PrimaryButton, Stepper, T } from '../components/ui';
import {
  DAY_NAME,
  holidayFor,
  JS_DAY_TO_SYMBOL,
  pad,
  plateGroup,
  shortDate,
  standardizeInput,
  to24,
  WEEK,
} from '../preprocessing';
import { SavedPlates } from './MyCarsScreen';
import { C, styles } from '../theme';

// ============================================================================
//  SCHEDULE TAB
// ============================================================================
export function ScheduleScreen({ plateText, setPlateText, holiday, setHoliday, onRunScheduled, cars, city }) {
  const std = standardizeInput(plateText, 'manual');
  const group = plateGroup(std.chars);
  const codingDay = group ? GROUP_CODING_DAY[group] : null;
  const now = new Date();
  const today = JS_DAY_TO_SYMBOL[now.getDay()];
  const todayHol = holidayFor(now, holiday);
  const upcoming = nextHoliday(now);

  const [day, setDay] = useState(today === 'Sat' || today === 'Sun' ? 'Mon' : today);
  const [hour12, setHour12] = useState(8);
  const [minute, setMinute] = useState(0);
  const [mer, setMer] = useState('AM');
  // The picked day means its next date; a national holiday on that date lifts coding automatically.
  const pickedDate = day === 'Hol' ? null : nextDateFor(day, now);
  const pickedHoliday = pickedDate ? holidayOn(pickedDate) : null;
  const presets = [
    ['7:00 AM', 7, 0, 'AM'],
    ['10:00 AM', 10, 0, 'AM'],
    ['10:01 AM', 10, 1, 'AM'],
    ['12:00 PM', 12, 0, 'PM'],
    ['5:00 PM', 5, 0, 'PM'],
    ['8:01 PM', 8, 1, 'PM'],
  ];

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Brand />
      <T w="b" style={[styles.h1, { marginTop: 26 }]}>
        Coding schedule
      </T>
      <T style={styles.sub}>
        {group ? `Coding every ${DAY_NAME[codingDay]}.` : 'Enter a plate.'}
      </T>

      <View style={[styles.plateInputWrap, { marginTop: 18 }]}>
        <TextInput
          value={plateText}
          onChangeText={(t) => setPlateText(t.toUpperCase())}
          placeholder="NCA 1231"
          placeholderTextColor={C.placeholder}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={16}
          style={[styles.plateInput, { fontSize: 20 }]}
        />
        <Feather name="edit-2" size={18} color={C.muted} />
      </View>
      {!!plateText.trim() && !group && <T style={[styles.helper, { color: C.red }]}>Use 3 letters + 4 digits.</T>}
      <SavedPlates cars={cars} current={plateText} onPick={setPlateText} />

      <Card style={{ marginTop: 18, paddingVertical: 4 }}>
        {WEEK.map((d, i) => {
          const isCoding = d === codingDay;
          const isToday = d === today;
          // Each row is the next date that falls on that day (this week's, today included).
          const date = nextDateFor(d, now);
          const liftedName = holidayOn(date);
          const lifted = !!liftedName || (isToday && todayHol.holiday);
          return (
            <View key={d} style={[styles.weekRow, i < WEEK.length - 1 && { borderBottomWidth: 1, borderBottomColor: C.line }]}>
              <View style={{ width: 112, flexDirection: 'row', alignItems: 'center' }}>
                <T w="s" style={{ fontSize: 15 }}>
                  {DAY_NAME[d]}
                </T>
                {isToday && (
                  <View style={styles.todayPill}>
                    <T w="b" style={{ fontSize: 11, color: C.teal }}>
                      Today
                    </T>
                  </View>
                )}
              </View>
              <View style={{ flex: 1, alignItems: 'flex-end' }}>
                {isCoding ? (
                  <>
                    <T w="s" style={{ fontSize: 14, color: lifted ? C.green : C.red }}>
                      {lifted ? 'Lifted (holiday)' : 'Coding'}
                    </T>
                    <T style={{ fontSize: 12, color: C.muted }}>
                      {liftedName ? `${liftedName}, ${shortDate(date)}` : hoursShort(city)}
                    </T>
                  </>
                ) : (
                  <T style={{ fontSize: 14, color: C.muted }}>{group ? 'No coding' : '—'}</T>
                )}
              </View>
            </View>
          );
        })}
      </Card>

      <Card style={[styles.rowBetween, { marginTop: 14 }]}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <T w="s" style={{ fontSize: 15 }}>
            Today is a holiday
          </T>
          <T style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>
            {todayHol.auto
              ? `${todayHol.holidayName} · set automatically`
              : upcoming
              ? `Next: ${upcoming.name}, ${shortDate(upcoming.date)}. Turn on for Eid or local holidays.`
              : 'Turn on for Eid or local holidays.'}
          </T>
        </View>
        <Switch
          value={todayHol.holiday}
          onValueChange={setHoliday}
          disabled={todayHol.auto}
          trackColor={{ true: C.teal, false: C.switchOff }}
          thumbColor="#fff"
        />
      </Card>

      <T w="b" style={{ fontSize: 18, marginTop: 26 }}>
        Check a specific time
      </T>
      <Card style={{ marginTop: 12 }}>
        <T w="s" style={styles.tinyLabel}>
          Day
        </T>
        <View style={[styles.wrap, { marginTop: 8 }]}>
          {DAY_SYMBOLS.map((d) => (
            <Chip key={d} label={d} active={day === d} onPress={() => setDay(d)} />
          ))}
        </View>
        <T w="s" style={[styles.tinyLabel, { marginTop: 16 }]}>
          Time
        </T>
        <View style={[styles.wrap, { marginTop: 8, alignItems: 'center' }]}>
          <Stepper value={String(hour12)} onMinus={() => setHour12((h) => ((h + 10) % 12) + 1)} onPlus={() => setHour12((h) => (h % 12) + 1)} />
          <T w="b" style={{ fontSize: 20 }}>
            :
          </T>
          <Stepper value={pad(minute)} onMinus={() => setMinute((m) => (m + 59) % 60)} onPlus={() => setMinute((m) => (m + 1) % 60)} />
          <Chip label="AM" active={mer === 'AM'} onPress={() => setMer('AM')} />
          <Chip label="PM" active={mer === 'PM'} onPress={() => setMer('PM')} />
        </View>
        <View style={[styles.wrap, { marginTop: 10 }]}>
          {presets.map(([label, h, m, me]) => (
            <Chip
              key={label}
              label={label}
              active={hour12 === h && minute === m && mer === me}
              onPress={() => {
                setHour12(h);
                setMinute(m);
                setMer(me);
              }}
            />
          ))}
        </View>
        <T style={[styles.helper, { marginTop: 10 }]}>
          {timeToSymbol(to24(hour12, mer), minute, city) === 'p' ? 'Peak hours' : 'Off-peak'}
          {` · ${city}`}
          {pickedHoliday ? ` · ${pickedHoliday} (${shortDate(pickedDate)})` : ''}
        </T>
      </Card>
      <PrimaryButton
        label="Check this time"
        disabled={!plateText.trim()}
        onPress={() =>
          onRunScheduled({
            day: day === 'Hol' ? today : day,
            holiday: day === 'Hol' || !!pickedHoliday,
            holidayName: pickedHoliday,
            h24: to24(hour12, mer),
            m: minute,
          })
        }
        style={{ marginTop: 16 }}
      />
    </ScrollView>
  );
}
