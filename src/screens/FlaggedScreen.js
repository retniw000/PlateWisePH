// FlaggedScreen.js — part of PlateWise PH (moved out of App.js).

import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { FLAG_STATUS } from '../../ApprehensionLog';

import { Card, Chip, FadeIn, ScreenHeader, T } from '../components/ui';
import { DAY_NAME, formatPlate } from '../preprocessing';
import { C, styles } from '../theme';

// ============================================================================
//  FLAGGED VIOLATIONS (Apprehension Flags, see ApprehensionLog.js)
// ============================================================================
// A function, not a constant, so the colors follow light/dark mode.
const flagStyle = (status) =>
  ({
    [FLAG_STATUS.PENDING]: { bg: C.amberBg, fg: C.amber, icon: 'clock', label: 'Pending' },
    [FLAG_STATUS.REVIEWED]: { bg: C.greenBg, fg: C.green, icon: 'check-circle', label: 'Reviewed' },
    [FLAG_STATUS.DISMISSED]: { bg: C.greyBg, fg: C.body, icon: 'x-circle', label: 'Dismissed' },
  })[status] || { bg: C.amberBg, fg: C.amber, icon: 'clock', label: 'Pending' };

const FLAG_FILTERS = [
  ['all', 'All'],
  [FLAG_STATUS.PENDING, 'Pending'],
  [FLAG_STATUS.REVIEWED, 'Reviewed'],
  [FLAG_STATUS.DISMISSED, 'Dismissed'],
];

export const flagDate = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString('en-PH', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
};

function FlagAction({ icon, label, color = C.teal, onPress }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} style={styles.flagAction} accessibilityRole="button">
      <Feather name={icon} size={15} color={color} />
      <T w="s" style={{ fontSize: 13, color, marginLeft: 5 }}>
        {label}
      </T>
    </Pressable>
  );
}

function FlagCard({ flag, onStatus, onDelete }) {
  const st = flagStyle(flag.status);
  const pending = flag.status === FLAG_STATUS.PENDING;
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, paddingBottom: 12 }}>
        <View style={[styles.carIcon, { backgroundColor: C.redBg }]}>
          <Feather name="flag" size={22} color={C.red} />
        </View>
        <View style={{ flex: 1, marginLeft: 14 }}>
          <T w="b" style={{ fontSize: 17, letterSpacing: 0.3 }} numberOfLines={1}>
            {formatPlate(flag.plate)}
          </T>
          <T w="m" style={{ fontSize: 13, color: C.red, marginTop: 2 }} numberOfLines={1}>
            Coding Restriction{flag.codingDay ? ` · ${DAY_NAME[flag.codingDay]} coding` : ''}
          </T>
        </View>
        <View style={[styles.statusPill, { backgroundColor: st.bg }]}>
          <Feather name={st.icon} size={13} color={st.fg} />
          <T w="s" style={{ fontSize: 12, color: st.fg, marginLeft: 5 }}>
            {st.label}
          </T>
        </View>
      </View>

      <View style={styles.flagDetails}>
        <View style={styles.flagDetailRow}>
          <Feather name="calendar" size={14} color={C.muted} />
          <T style={styles.flagDetailText}>
            {flagDate(flag.timestamp)} · {flag.timeLabel}
          </T>
        </View>
        <View style={styles.flagDetailRow}>
          <Feather name="map-pin" size={14} color={C.muted} />
          <T style={styles.flagDetailText}>
            {flag.city} · {flag.source === 'ocr' ? 'Scanned' : 'Typed'}
          </T>
        </View>
      </View>

      <View style={styles.carFoot}>
        {pending ? (
          <>
            <FlagAction icon="check" label="Mark reviewed" onPress={() => onStatus(flag, FLAG_STATUS.REVIEWED)} />
            <FlagAction icon="x" label="Dismiss" color={C.body} onPress={() => onStatus(flag, FLAG_STATUS.DISMISSED)} />
          </>
        ) : (
          <FlagAction icon="rotate-ccw" label="Move back to pending" onPress={() => onStatus(flag, FLAG_STATUS.PENDING)} />
        )}
        <View style={{ flex: 1 }} />
        <Pressable
          onPress={() => onDelete(flag)}
          hitSlop={8}
          style={styles.carAction}
          accessibilityLabel={`Delete flag for ${formatPlate(flag.plate)}`}
        >
          <Feather name="trash-2" size={17} color={C.muted} />
        </Pressable>
      </View>
    </Card>
  );
}

export function FlaggedScreen({ flags, onBack, onStatus, onDelete, onClearAll }) {
  const [filter, setFilter] = useState('all');
  const count = (key) => (key === 'all' ? flags.length : flags.filter((f) => f.status === key).length);
  const shown = filter === 'all' ? flags : flags.filter((f) => f.status === filter);
  const filterLabel = FLAG_FILTERS.find(([key]) => key === filter)[1].toLowerCase();

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <ScreenHeader title="Flagged violations" onBack={onBack} />
      <T style={styles.sub}>
        Live checks that matched a Coding Restriction during coding hours. Each one is logged here for ticketing review.
      </T>

      <View style={[styles.wrap, { marginTop: 18 }]}>
        {FLAG_FILTERS.map(([key, label]) => (
          <Chip key={key} label={`${label} · ${count(key)}`} active={filter === key} onPress={() => setFilter(key)} />
        ))}
      </View>

      {shown.length === 0 ? (
        <Card style={{ alignItems: 'center', paddingVertical: 30, marginTop: 16 }}>
          <View style={[styles.carIcon, { backgroundColor: C.tealSoft, width: 60, height: 60, borderRadius: 18 }]}>
            <Feather name="flag" size={28} color={C.teal} />
          </View>
          <T w="b" style={{ fontSize: 18, marginTop: 14, textAlign: 'center' }}>
            {flags.length === 0 ? 'No flagged violations yet.' : `No ${filterLabel} flags.`}
          </T>
          {flags.length === 0 && (
            <T style={{ fontSize: 13, color: C.muted, marginTop: 6, textAlign: 'center', paddingHorizontal: 20 }}>
              A plate is flagged when a live check finds it in coding.
            </T>
          )}
        </Card>
      ) : (
        <View style={{ gap: 12, marginTop: 16 }}>
          {shown.map((flag, i) => (
            <FadeIn key={flag.id} delay={60 + Math.min(i, 6) * 50}>
              <FlagCard flag={flag} onStatus={onStatus} onDelete={onDelete} />
            </FadeIn>
          ))}
        </View>
      )}

      {flags.length > 0 && (
        <Pressable onPress={onClearAll} style={styles.clearAll} accessibilityRole="button">
          <Feather name="trash-2" size={18} color={C.red} />
          <T w="s" style={{ fontSize: 15, color: C.red, marginLeft: 8 }}>
            Clear all
          </T>
        </Pressable>
      )}
      <T style={[styles.footnote, { marginTop: 14, textAlign: 'center' }]}>
        One flag per plate per coding window. Saved on this phone only.
      </T>
    </ScrollView>
  );
}
