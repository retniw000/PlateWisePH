// TabBar.js — part of PlateWise PH (moved out of App.js).

import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';

import { reduceMotion, T } from './ui';
import { C, styles, TAB_H, TAB_R } from '../theme';

// ============================================================================
//  BOTTOM TABS
// ============================================================================
// Notched bar: the active tab's icon floats in a teal circle that sits in a
// curved notch cut into the navy bar; both slide to the tapped tab.
const NOTCH_W = 58; // half-width of the notch at the bar's top edge
const NOTCH_D = 36; // depth of the notch

/** Bar outline with the notch centred at x = cx (drawn wide, then slid under the bar's clipped window). */
function notchedBarPath(width, cx) {
  return [
    'M0 0',
    `H${cx - NOTCH_W}`,
    `C${cx - NOTCH_W + 20} 0 ${cx - TAB_R - 6} ${NOTCH_D} ${cx} ${NOTCH_D}`,
    `C${cx + TAB_R + 6} ${NOTCH_D} ${cx + NOTCH_W - 20} 0 ${cx + NOTCH_W} 0`,
    `H${width}V${TAB_H}H0Z`,
  ].join(' ');
}

const TABS = [
  ['check', 'Check plate', (c) => <MaterialCommunityIcons name="car-outline" size={24} color={c} />],
  ['cars', 'My cars', (c) => <MaterialCommunityIcons name="car-multiple" size={23} color={c} />],
  ['schedule', 'Schedule', (c) => <Feather name="calendar" size={22} color={c} />],
  ['guide', 'Guide', (c) => <Feather name="help-circle" size={22} color={c} />],
];

export function TabBar({ tab, onTab }) {
  const insets = useSafeAreaInsets();
  const [barW, setBarW] = useState(0);
  const notchX = useRef(new Animated.Value(0)).current; // centre of the notch, in bar coordinates
  const pop = useRef(new Animated.Value(1)).current;
  const placed = useRef(false);
  const index = Math.max(0, TABS.findIndex(([key]) => key === tab));
  const active = TABS[index];

  useEffect(() => {
    if (!barW) return;
    const cx = ((index + 0.5) * barW) / TABS.length;
    if (!placed.current || reduceMotion) {
      notchX.setValue(cx);
      placed.current = true;
      return;
    }
    pop.setValue(0.6);
    Animated.parallel([
      Animated.spring(notchX, { toValue: cx, speed: 14, bounciness: 6, useNativeDriver: true }),
      Animated.spring(pop, { toValue: 1, speed: 12, bounciness: 10, useNativeDriver: true }),
    ]).start();
  }, [index, barW, notchX, pop]);

  return (
    <View pointerEvents="box-none" style={[styles.tabBarWrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      <View style={styles.tabBar} onLayout={(e) => setBarW(e.nativeEvent.layout.width)}>
        {barW > 0 && (
          <Animated.View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: barW * 3,
              height: TAB_H,
              transform: [{ translateX: Animated.subtract(notchX, barW * 1.5) }],
            }}
          >
            <Svg width={barW * 3} height={TAB_H}>
              <Path d={notchedBarPath(barW * 3, barW * 1.5)} fill={C.nav} />
            </Svg>
          </Animated.View>
        )}
        {TABS.map(([key, label, icon]) => {
          const on = tab === key;
          return (
            <Pressable
              key={key}
              onPress={() => onTab(key)}
              style={styles.tabItem}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: on }}
            >
              <View style={[styles.tabIcon, on && { opacity: 0 }]}>{icon(C.navMuted)}</View>
              <T w={on ? 's' : 'm'} style={[styles.tabLabel, on && styles.tabLabelOn]} numberOfLines={1}>
                {label}
              </T>
            </Pressable>
          );
        })}
      </View>
      {barW > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[styles.tabBubble, { transform: [{ translateX: Animated.subtract(notchX, TAB_R) }, { scale: pop }] }]}
        >
          {active[2]('#fff')}
        </Animated.View>
      )}
    </View>
  );
}
