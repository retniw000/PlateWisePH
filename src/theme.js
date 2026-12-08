// theme.js — part of PlateWise PH (moved out of App.js).

import { createContext, useContext } from 'react';
import { Platform, StyleSheet } from 'react-native';

// ============================================================================
//  THEME
// ============================================================================
// Glass look: cards and chips are translucent over a soft colour wash (GlassBackdrop);
// the tab bar is a solid navy notched bar. Sheets stay solid so their text never sits on content.
const LIGHT = {
  bg: '#EEF2F7',
  card: 'rgba(255,255,255,0.62)',
  cardLine: 'rgba(255,255,255,0.95)',
  sheet: '#FFFFFF',
  surfaceAlt: '#F3F6F9',
  rowLine: '#F0F3F6',
  navy: '#152A45',
  navyDeep: '#0F2238',
  ink: '#14263D',
  body: '#3D4B5C',
  muted: '#6B7A8C',
  faint: '#93A0AF',
  placeholder: '#B5BFCB',
  line: '#E3E8EE',
  switchOff: '#CBD3DC',
  backdrop: 'rgba(15,34,56,0.35)',
  teal: '#0F6E73',
  tealBright: '#078A94',
  tealSoft: '#DDEFEF',
  tealLine: '#2F8C8C',
  scan: '#7CCFCB',
  redBg: '#FCEAE5',
  red: '#A8361C',
  amberBg: '#FFF4DC',
  amber: '#8A5A00',
  greenBg: '#E2F3EC',
  green: '#16674A',
  greyBg: '#ECEFF3',
  infoBg: '#E7EDF3',
  nav: '#152A45',
  navMuted: '#93A3B5',
};

const DARK = {
  bg: '#0B1420',
  card: 'rgba(30,46,66,0.55)',
  cardLine: 'rgba(255,255,255,0.10)',
  sheet: '#142131',
  surfaceAlt: '#1C2A3C',
  rowLine: '#1E2D40',
  navy: '#1A3050',
  navyDeep: '#0A1626',
  ink: '#E8EEF5',
  body: '#C3CEDA',
  muted: '#8E9CAD',
  faint: '#66768A',
  placeholder: '#5A6A7E',
  line: '#26354A',
  switchOff: '#3A4A5E',
  backdrop: 'rgba(0,0,0,0.55)',
  teal: '#2A9E9A',
  tealBright: '#3BC3BE',
  tealSoft: '#163A3E',
  tealLine: '#2F8C8C',
  scan: '#7CCFCB',
  redBg: '#3A1F1B',
  red: '#F2917A',
  amberBg: '#36290F',
  amber: '#EDBE62',
  greenBg: '#13312A',
  green: '#6FD1A6',
  greyBg: '#1F2B3A',
  infoBg: '#18263A',
  nav: '#16283F',
  navMuted: '#8597AD',
};

/** Live palette. Mutated in place by applyTheme so every screen reads the current colors. */
export const C = { ...LIGHT };
let currentScheme = 'light';
export function applyTheme(scheme) {
  if (scheme === currentScheme) return;
  currentScheme = scheme;
  Object.assign(C, scheme === 'dark' ? DARK : LIGHT);
  styles = makeStyles();
}

export const THEME_KEY = 'platewise.theme.v1'; // 'system' | 'light' | 'dark'
export const ThemeContext = createContext({ mode: 'system', scheme: 'light', setMode: () => {} });
export const useTheme = () => useContext(ThemeContext);

export const F = {
  r: 'Geist_400Regular',
  m: 'Geist_500Medium',
  s: 'Geist_600SemiBold',
  b: 'Geist_700Bold',
  x: 'Geist_800ExtraBold',
};

export const MONO = Platform.select({ ios: 'Menlo', default: 'monospace' });

// Bottom tab bar sizes (also used by components/TabBar.js)
export const TAB_H = 64; // bar height
export const TAB_R = 27; // radius of the floating circle
const TAB_LIFT = 30; // room above the bar for the circle

// ============================================================================
//  STYLES
// ============================================================================
// Built from the live palette C; rebuilt by applyTheme when light/dark mode changes.
export let styles = makeStyles();
function makeStyles() {
  return StyleSheet.create({
  fill: { flex: 1 }, // transparent so the glass backdrop shows through
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.cardLine,
  },
  page: { paddingHorizontal: 20, paddingTop: 14, paddingBottom: 130 }, // room to scroll past the floating tab bar
  brand: { flexDirection: 'row', alignItems: 'center' },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },

  h1: { fontSize: 31, lineHeight: 39, letterSpacing: -0.6, color: C.ink },
  sub: { fontSize: 14, color: C.muted, marginTop: 10, lineHeight: 20 },
  helper: { fontSize: 12, color: C.muted, marginTop: 8 },
  footnote: { fontSize: 11, color: C.muted, lineHeight: 17 },
  tinyLabel: { fontSize: 13, color: C.muted },
  fieldLabel: { fontSize: 14, marginBottom: 10 },
  link: { fontSize: 13, color: C.teal },

  card: { backgroundColor: C.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.cardLine },

  primaryBtn: {
    height: 56,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)', // glass rim
    backgroundColor: C.teal,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  primaryBtnText: { color: '#fff', fontSize: 16 },
  primaryBtnArrow: { position: 'absolute', right: 20 },

  screenHeader: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },

  // hero / onboarding
  heroCard: { backgroundColor: C.navy, borderRadius: 18, overflow: 'hidden', padding: 18 },
  heroCenter: { alignItems: 'center', justifyContent: 'center' },
  heroFrame: { padding: 16, alignItems: 'center', justifyContent: 'center' },
  plate: {
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#CBD3DC',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 6,
  },
  // the plate graphic is always a white plate, so its text keeps light-mode colors
  plateTop: { fontSize: 9, color: LIGHT.muted, letterSpacing: 1 },
  plateText: { color: LIGHT.ink, letterSpacing: 0.5, marginTop: 2 },
  scanLine: { position: 'absolute', left: -6, right: -6, height: 2, backgroundColor: C.scan, top: '50%' },

  // home
  scanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.navy,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)', // glass rim
    padding: 18,
    marginTop: 24,
  },
  scanIconTile: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 22 },
  dividerLine: { flex: 1, height: 1, backgroundColor: C.line },
  dividerText: { fontSize: 12, color: C.muted, marginHorizontal: 12 },
  plateInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: C.tealLine,
    borderRadius: 16,
    backgroundColor: C.card,
    paddingHorizontal: 16,
  },
  plateInput: { flex: 1, minWidth: 0, fontFamily: F.b, fontSize: 26, color: C.ink, paddingVertical: 14, letterSpacing: 0.5 },
  locationCard: { flexDirection: 'row', alignItems: 'center', marginTop: 20 },

  // sheet
  sheetBackdrop: { flex: 1, backgroundColor: C.backdrop },
  sheet: { backgroundColor: C.sheet, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingHorizontal: 20, paddingTop: 10 },
  sheetHandle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: C.line, marginBottom: 14 },
  sheetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: C.rowLine,
  },

  // scan
  cameraCard: { height: 310, borderRadius: 18, backgroundColor: C.navy, overflow: 'hidden', marginTop: 20 },
  camTop: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 2,
  },
  camPill: { backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  camPillText: { fontSize: 12, color: '#E3EAF2' },
  camPermission: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 30 },
  camAllow: { marginTop: 16, backgroundColor: '#fff', borderRadius: 12, paddingHorizontal: 18, paddingVertical: 10 },
  frameBox: { position: 'absolute' },
  camStatus: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  camStatusTitle: { color: '#fff', fontSize: 15 },
  camStatusSub: { color: '#C3CEDA', fontSize: 12, marginTop: 4, textAlign: 'center' },
  shutter: {
    position: 'absolute',
    bottom: 14,
    alignSelf: 'center',
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 3,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#fff' },

  // result
  statusCard: { borderRadius: 14, padding: 18, marginTop: 14 },
  statusRule: { height: 1, opacity: 0.18, marginVertical: 14 },
  hoursRow: { flexDirection: 'row', marginTop: 8 },
  hoursTime: { fontSize: 19 },
  hoursLabel: { fontSize: 12, marginTop: 3, opacity: 0.85 },
  weekGuide: {
    flexDirection: 'row',
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 6,
    borderWidth: 1,
    borderColor: C.cardLine,
  },
  weekCell: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: 12 },
  weekDay: { fontSize: 12, color: C.muted },
  weekEnd: { fontSize: 15, color: C.ink, marginTop: 6 },
  whyCard: { marginTop: 18, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.line, overflow: 'hidden' },
  whyHead: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 2, paddingVertical: 15 },
  whyBody: { paddingHorizontal: 2, paddingBottom: 18, paddingTop: 2 },
  plateHead: { marginTop: 8, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: C.line },


  // saved plates
  savedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.card,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  savedChipOn: { backgroundColor: C.teal, borderColor: C.teal },
  sheetInput: {
    borderWidth: 1.5,
    borderColor: C.tealLine,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: F.m,
    fontSize: 17,
    color: C.ink,
    marginTop: 6,
    backgroundColor: C.card,
  },

  // my cars
  carIcon: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  carPhoto: { width: '100%', aspectRatio: 16 / 9, backgroundColor: C.surfaceAlt },
  editorPhoto: { width: '100%', aspectRatio: 16 / 9, borderRadius: 16, backgroundColor: C.surfaceAlt },
  addPhoto: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 54,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: C.tealLine,
    borderStyle: 'dashed',
    marginTop: 16,
  },
  statusPill: { flexDirection: 'row', alignItems: 'center', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  carFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: C.line,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  carAction: { paddingHorizontal: 8, paddingVertical: 4 },
  carCheck: { flexDirection: 'row', alignItems: 'center', marginLeft: 6 },
  summary: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, padding: 14, marginTop: 18 },
  addCar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 54,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: C.tealLine,
    borderStyle: 'dashed',
    marginTop: 16,
  },
  saveBtn: { flexDirection: 'row', alignItems: 'center', marginTop: 10, alignSelf: 'flex-start' },

  // flagged violations
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: C.red,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: C.bg,
  },
  badgeText: { fontSize: 10, color: currentScheme === 'dark' ? C.bg : '#fff', lineHeight: 13 },
  flagNote: { flexDirection: 'row', alignItems: 'center', marginTop: 12, paddingVertical: 12 },
  flagDetails: { paddingHorizontal: 16, paddingBottom: 12, gap: 6 },
  flagDetailRow: { flexDirection: 'row', alignItems: 'center' },
  flagDetailText: { fontSize: 13, color: C.body, marginLeft: 8, flex: 1 },
  flagAction: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4, marginRight: 16 },
  clearAll: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 54,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: C.red,
    marginTop: 20,
  },

  // schedule
  weekRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  todayPill: { backgroundColor: C.tealSoft, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, marginLeft: 6 },
  stepper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.line, borderRadius: 12, overflow: 'hidden' },
  stepBtn: { paddingHorizontal: 12, paddingVertical: 9, backgroundColor: C.surfaceAlt },
  stepValue: { minWidth: 38, textAlign: 'center', fontSize: 17 },
  chip: { paddingVertical: 8, paddingHorizontal: 13, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  chipActive: { backgroundColor: C.teal, borderColor: C.teal },
  chipText: { fontSize: 13, color: C.ink },

  // guide
  guideLine: { fontSize: 13, color: C.body, lineHeight: 19 },
  sectionTitle: { fontSize: 18, marginTop: 28, marginBottom: 10, color: C.ink },
  sectionRule: { borderTopWidth: 1, borderTopColor: C.line },
  listRow: { paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: C.line },
  accentBlock: { borderLeftWidth: 3, borderLeftColor: C.teal, paddingLeft: 14, paddingVertical: 2 },

  // tabs
  tabBarWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 14, paddingTop: TAB_LIFT },
  tabBar: { flexDirection: 'row', height: TAB_H, borderRadius: 24, overflow: 'hidden' },
  tabItem: { flex: 1, alignItems: 'center', paddingTop: 11 },
  tabIcon: { height: 26, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { fontSize: 11, color: C.navMuted, marginTop: 5 },
  tabLabelOn: { color: '#fff' },
  tabBubble: {
    position: 'absolute',
    left: 14,
    top: TAB_LIFT + 1 - TAB_R,
    width: TAB_R * 2,
    height: TAB_R * 2,
    borderRadius: TAB_R,
    backgroundColor: C.teal,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  });
}
