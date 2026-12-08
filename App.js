/**
 * ============================================================================
 *  App.js — PlateWise PH: app shell (state, navigation, live checks)
 * ============================================================================
 *  Project : Design and Verification of a Regular Language Parser for
 *            MMDA Coding Rules Using Finite State Automata
 *  Course  : COSC 302 – Automata and Language Theory
 *  Group 12
 *
 *  Pipeline (unchanged):
 *    1. Visual Extraction Layer  – src/screens/ScanScreen.js → PlateOCR.js (ML Kit)
 *    2. String Standardization   – src/preprocessing.js (standardizeInput)
 *    3. Calendar + Time symbols  – CodingRules.js (timeToSymbol, holidayOn)
 *    4. Automata Acceptor        – DFAEngine.js (delta, runDFA)
 *    5. Rule Compliance Engine   – runLive() below → ApprehensionLog.js (addFlag)
 *
 *  Layout:
 *    App.js                    app shell: state, tabs, runLive / runScheduled, root
 *    src/preprocessing.js      standardizeInput, buildCheck, carStatus, …
 *    src/theme.js              light/dark palette, fonts, styles
 *    src/storage.js            AsyncStorage keys, crash note, car photos
 *    src/assets.js             logo and splash images
 *    src/components/           shared UI + animations, TabBar, ErrorBoundary
 *    src/screens/              Onboarding, Home (Check plate), Scan, Result,
 *                              Flagged, Schedule, MyCars, Guide
 * ============================================================================
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, BackHandler, useColorScheme, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { VERDICT } from './DFAEngine';
import { addFlag, clearFlags, deleteFlag, FLAG_STATUS, getFlags, setFlagStatus } from './ApprehensionLog';

import { ErrorBoundary } from './src/components/ErrorBoundary';
import { TabBar } from './src/components/TabBar';
import { FadeIn, GlassBackdrop } from './src/components/ui';
import {
  buildCheck,
  formatPlate,
  holidayFor,
  JS_DAY_TO_SYMBOL,
  standardizeInput,
} from './src/preprocessing';
import { flagDate, FlaggedScreen } from './src/screens/FlaggedScreen';
import { GuideScreen } from './src/screens/GuideScreen';
import { CityPicker, HomeScreen } from './src/screens/HomeScreen';
import { CarEditor, MyCarsScreen } from './src/screens/MyCarsScreen';
import { OnboardingScreen, SplashView } from './src/screens/OnboardingScreen';
import { ResultScreen } from './src/screens/ResultScreen';
import { ScanScreen } from './src/screens/ScanScreen';
import { ScheduleScreen } from './src/screens/ScheduleScreen';
import {
  CARS_KEY,
  clearStep,
  CRASH_KEY,
  deleteCarPhoto,
  LAST_PLATE_KEY,
  MAX_SAVED,
  SAVED_KEY,
} from './src/storage';
import { applyTheme, C, styles, THEME_KEY, ThemeContext } from './src/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

// ============================================================================
//  MAIN SHELL
// ============================================================================
function MainApp() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState('check');
  const [route, setRoute] = useState('home'); // home | scan | result | flags
  const [plateText, setPlateText] = useState('');
  const [city, setCity] = useState('Quezon City');
  const [cityOpen, setCityOpen] = useState(false);
  const [holiday, setHoliday] = useState(false);
  const [check, setCheck] = useState(null);
  const [cars, setCars] = useState([]);
  const [editor, setEditor] = useState(null); // { mode: 'add'|'save'|'rename', id?, plate, name }
  const [flags, setFlags] = useState([]); // Apprehension Flags, newest first
  const [flagNote, setFlagNote] = useState(null); // { added, flag, error? } for the result on screen
  const checkSeq = useRef(0); // which check the flag note belongs to

  const refreshFlags = useCallback(() => {
    getFlags().then(setFlags);
  }, []);
  useEffect(refreshFlags, [refreshFlags]);

  // Load saved cars (migrating plates saved by the older version) and the last plate checked
  useEffect(() => {
    AsyncStorage.multiGet([CARS_KEY, SAVED_KEY, LAST_PLATE_KEY])
      .then(([[, carsJson], [, oldJson], [, last]]) => {
        let list = null;
        try {
          const parsed = JSON.parse(carsJson || 'null');
          if (Array.isArray(parsed)) list = parsed.filter((c) => c && typeof c.plate === 'string');
        } catch {
          /* ignore bad data */
        }
        if (!list) {
          let old = [];
          try {
            old = JSON.parse(oldJson || '[]');
          } catch {
            old = [];
          }
          list = (Array.isArray(old) ? old : [])
            .filter((p) => typeof p === 'string')
            .map((p, i) => ({ id: `m${i}-${p}`, plate: p, name: `Car ${i + 1}` }));
          AsyncStorage.setItem(CARS_KEY, JSON.stringify(list)).catch(() => {});
        }
        setCars(list);
        if (last) setPlateText((t) => t || formatPlate(last));
      })
      .catch(() => {});
  }, []);

  const persistCars = (list) => {
    setCars(list);
    AsyncStorage.setItem(CARS_KEY, JSON.stringify(list)).catch(() => {});
  };
  const submitCar = ({ id, plate, name, photo = null }) => {
    if (id) {
      const old = cars.find((c) => c.id === id);
      if (old?.photo && old.photo !== photo) deleteCarPhoto(old.photo); // replaced or removed
      persistCars(cars.map((c) => (c.id === id ? { ...c, name, plate, photo } : c)));
    } else if (cars.length >= MAX_SAVED) {
      Alert.alert('Garage full', `You can save up to ${MAX_SAVED} cars. Remove one in My cars first.`);
      return;
    } else persistCars([...cars, { id: `${Date.now()}-${Math.round(Math.random() * 1e6)}`, plate, name, photo }]);
    setEditor(null);
  };
  const deleteCar = (car) =>
    Alert.alert('Remove car?', `Remove “${car.name}” (${formatPlate(car.plate)}) from My cars?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          deleteCarPhoto(car.photo);
          persistCars(cars.filter((c) => c.id !== car.id));
        },
      },
    ]);
  const openSave = (plate, existing) =>
    setEditor(
      existing
        ? { mode: 'rename', id: existing.id, plate: existing.plate, name: existing.name, photo: existing.photo }
        : { mode: 'save', plate, name: cars.length ? '' : 'My car' }
    );
  const rememberLast = (c) => {
    if (c.valid) AsyncStorage.setItem(LAST_PLATE_KEY, c.std.plate).catch(() => {});
  };


  const runLive = (raw, source, ocrRaw) => {
    const now = new Date();
    // If the user kept the OCR reading unchanged, run the pipeline on the raw OCR text so the
    // OCR standardization steps are applied; if they corrected it, use what they typed.
    const useOcr =
      source === 'ocr' && !!ocrRaw && standardizeInput(raw, 'manual').plate === standardizeInput(ocrRaw, 'ocr').plate;
    const c = {
      ...buildCheck({
        raw: useOcr ? ocrRaw : raw,
        source: useOcr ? 'ocr' : 'manual',
        day: JS_DAY_TO_SYMBOL[now.getDay()],
        h24: now.getHours(),
        m: now.getMinutes(),
        ...holidayFor(now, holiday),
        mode: 'live',
        city,
      }),
      source, // how the plate was entered (scanned or typed), recorded on the flag
    };
    rememberLast(c);
    setCheck(c);
    setTab('check');
    setRoute('result');

    // Rule Compliance Engine: M ended in S_Coding on a live check → log an Apprehension Flag.
    const seq = ++checkSeq.current;
    setFlagNote(null);
    if (c.result.verdict === VERDICT.CODING) {
      addFlag(c, now).then((res) => {
        if (res.added) refreshFlags();
        if (checkSeq.current === seq) setFlagNote(res);
      });
    }
  };

  // Scheduled checks are hypothetical times, so they never log a flag.
  const runScheduled = ({ day, holiday: hol, holidayName, h24, m }) => {
    const c = buildCheck({ raw: plateText, source: 'manual', day, h24, m, holiday: hol, holidayName, mode: 'scheduled', city });
    checkSeq.current += 1;
    setFlagNote(null);
    rememberLast(c);
    setCheck(c);
    setTab('check');
    setRoute('result');
  };

  const changeFlagStatus = (flag, status) => {
    setFlags((list) => list.map((f) => (f.id === flag.id ? { ...f, status } : f)));
    setFlagStatus(flag.id, status).then((updated) => {
      if (!updated) refreshFlags(); // not saved: show what is really stored
    });
  };
  const removeFlag = (flag) =>
    Alert.alert('Delete flag?', `Delete the flag for ${formatPlate(flag.plate)} (${flagDate(flag.timestamp)}, ${flag.timeLabel})?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          setFlags((list) => list.filter((f) => f.id !== flag.id));
          deleteFlag(flag.id).then(refreshFlags);
        },
      },
    ]);
  const clearAllFlags = () =>
    Alert.alert('Clear all flags?', `Delete all ${flags.length} flagged violation${flags.length === 1 ? '' : 's'}? This can’t be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear all',
        style: 'destructive',
        onPress: () => {
          setFlags([]);
          clearFlags().then(refreshFlags);
        },
      },
    ]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (tab === 'check' && route !== 'home') {
        setRoute('home');
        return true;
      }
      if (tab !== 'check') {
        setTab('check');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [tab, route]);

  let body;
  if (tab === 'schedule') {
    body = (
      <ScheduleScreen
        plateText={plateText}
        setPlateText={setPlateText}
        holiday={holiday}
        setHoliday={setHoliday}
        onRunScheduled={runScheduled}
        cars={cars}
        city={city}
      />
    );
  } else if (tab === 'guide') {
    body = <GuideScreen />;
  } else if (tab === 'cars') {
    body = (
      <MyCarsScreen
        cars={cars}
        holiday={holiday}
        city={city}
        onAdd={() => setEditor({ mode: 'add', plate: '', name: cars.length ? '' : 'My car' })}
        onRename={(car) => setEditor({ mode: 'rename', id: car.id, plate: car.plate, name: car.name, photo: car.photo })}
        onDelete={deleteCar}
        onCheck={(car) => {
          setPlateText(formatPlate(car.plate));
          runLive(car.plate, 'manual');
        }}
      />
    );
  } else if (route === 'scan') {
    body = (
      <ScanScreen
        onBack={() => setRoute('home')}
        onConfirm={(plate, ocrRaw) => {
          setPlateText(plate);
          runLive(plate, 'ocr', ocrRaw);
        }}
      />
    );
  } else if (route === 'flags') {
    body = (
      <FlaggedScreen
        flags={flags}
        onBack={() => setRoute('home')}
        onStatus={changeFlagStatus}
        onDelete={removeFlag}
        onClearAll={clearAllFlags}
      />
    );
  } else if (route === 'result' && check) {
    body = (
      <ResultScreen
        check={check}
        cars={cars}
        onSave={openSave}
        flagNote={check.mode === 'live' ? flagNote : null}
        onViewFlags={() => setRoute('flags')}
        onBack={() => setRoute('home')}
        onAnother={() => {
          setPlateText('');
          setRoute('home');
        }}
      />
    );
  } else {
    body = (
      <HomeScreen
        plateText={plateText}
        setPlateText={setPlateText}
        city={city}
        holiday={holiday}
        onPickCity={() => setCityOpen(true)}
        onScan={() => setRoute('scan')}
        onCheck={() => plateText.trim() && runLive(plateText, 'manual')}
        onHelp={() => setTab('guide')}
        onFlags={() => setRoute('flags')}
        pendingFlags={flags.filter((f) => f.status === FLAG_STATUS.PENDING).length}
        cars={cars}
      />
    );
  }

  return (
    <View style={styles.fill}>
      {/* Screens scroll underneath the floating tab bar, which blurs them. */}
      <View style={styles.fill}>
        <GlassBackdrop />
        <FadeIn key={`${tab}:${route}`} from={10} duration={260} style={[styles.fill, { paddingTop: insets.top }]}>
          {body}
        </FadeIn>
      </View>
      <TabBar
        tab={tab}
        onTab={(t) => {
          if (t === 'check' && (tab === 'check' || route === 'scan')) setRoute('home'); // re-tap returns home
          setTab(t);
        }}
      />
      <CarEditor editor={editor} cars={cars} onClose={() => setEditor(null)} onSubmit={submitCar} />
      <CityPicker
        visible={cityOpen}
        city={city}
        onClose={() => setCityOpen(false)}
        onSelect={(c) => {
          setCity(c);
          setCityOpen(false);
        }}
      />
    </View>
  );
}

// ============================================================================
//  ROOT
// ============================================================================
const ONBOARD_KEY = 'platewise.onboarded.v1';

export default function App() {
  const [fontsLoaded] = useFonts({
    Geist_400Regular: require('@expo-google-fonts/geist/400Regular/Geist_400Regular.ttf'),
    Geist_500Medium: require('@expo-google-fonts/geist/500Medium/Geist_500Medium.ttf'),
    Geist_600SemiBold: require('@expo-google-fonts/geist/600SemiBold/Geist_600SemiBold.ttf'),
    Geist_700Bold: require('@expo-google-fonts/geist/700Bold/Geist_700Bold.ttf'),
    Geist_800ExtraBold: require('@expo-google-fonts/geist/800ExtraBold/Geist_800ExtraBold.ttf'),
  });
  const [splashDone, setSplashDone] = useState(false);
  const [onboarded, setOnboarded] = useState(null); // null = still reading storage

  // Light / dark mode: follows the phone unless the user picked one.
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState('system');
  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY)
      .then((v) => {
        if (v === 'light' || v === 'dark' || v === 'system') setModeState(v);
      })
      .catch(() => {});
  }, []);
  const scheme = mode === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : mode;
  applyTheme(scheme); // swaps C and styles before this render's children read them
  const theme = useMemo(
    () => ({
      mode,
      scheme,
      setMode: (m) => {
        setModeState(m);
        AsyncStorage.setItem(THEME_KEY, m).catch(() => {});
      },
    }),
    [mode, scheme]
  );

  // If the app closed unexpectedly last time, say where.
  useEffect(() => {
    AsyncStorage.getItem(CRASH_KEY)
      .then((step) => {
        if (!step) return;
        clearStep();
        setTimeout(
          () =>
            Alert.alert(
              'PlateWise closed unexpectedly',
              `Last time, the app closed while ${step}.\n\nSend this message to the developers so they can fix it.`
            ),
          1800
        );
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(ONBOARD_KEY)
      .then((v) => setOnboarded(v === '1'))
      .catch(() => setOnboarded(false));
  }, []);

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync().catch(() => {});
  }, [fontsLoaded]);

  const finishOnboarding = () => {
    setOnboarded(true);
    AsyncStorage.setItem(ONBOARD_KEY, '1').catch(() => {});
  };

  let screen;
  if (!fontsLoaded) screen = null;
  else if (!splashDone || onboarded === null) screen = <SplashView onDone={() => setSplashDone(true)} />;
  else if (!onboarded) screen = <OnboardingScreen onStart={finishOnboarding} />;
  else
    screen = (
      <ErrorBoundary>
        <MainApp />
      </ErrorBoundary>
    );

  return (
    <ThemeContext.Provider value={theme}>
      <SafeAreaProvider>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <View style={[styles.fill, { backgroundColor: C.bg }]}>
          <GlassBackdrop />
          {screen}
        </View>
      </SafeAreaProvider>
    </ThemeContext.Provider>
  );
}
