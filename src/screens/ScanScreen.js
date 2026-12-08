// ScanScreen.js — part of PlateWise PH (moved out of App.js).

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { Feather } from '@expo/vector-icons';
import { ML_KIT_AVAILABLE, recognizeWithMlKit } from '../../PlateOCR';

import { PrimaryButton, ScanCorners, ScreenHeader, T, useScanLine } from '../components/ui';
import { formatPlate, plateCandidates, standardizeInput, votePlate } from '../preprocessing';
import { clearStep, markStep } from '../storage';
import { C, styles } from '../theme';

// ============================================================================
//  SCAN PLATE
// ============================================================================
export function ScanScreen({ onBack, onConfirm }) {
  const [permission, requestPermission] = useCameraPermissions();
  const camRef = useRef(null);
  const [box, setBox] = useState(null);
  const [phase, setPhase] = useState('aim'); // aim | reading | detected | notfound
  const [photo, setPhoto] = useState(null);
  const [torch, setTorch] = useState(false);
  const [plate, setPlate] = useState('');
  const [ocrRaw, setOcrRaw] = useState('');
  const [agreement, setAgreement] = useState(null);
  const [step, setStep] = useState('');

  // Crash note: set only while the camera is starting or a photo is being taken or
  // read, and cleared once that step is done. Sitting idle on this screen leaves no
  // note, so swiping the app away here (or Android closing it in the background)
  // is not reported as a crash on the next launch.
  const cameraOn = !!(permission?.granted && !photo);
  useEffect(() => {
    if (cameraOn) markStep('opening the camera');
  }, [cameraOn]);
  useEffect(
    () => () => {
      clearStep(); // leaving the screen normally
    },
    []
  );

  const frame = useMemo(() => {
    if (!box) return null;
    const w = box.w * 0.8;
    const h = w * 0.42;
    return { x: (box.w - w) / 2, y: box.h * 0.43 - h / 2, w, h };
  }, [box]);

  const line = useScanLine(phase === 'aim' || phase === 'capturing' || phase === 'reading', frame ? frame.h * 0.8 : 40);

  const BURST = 3; // shots per scan; each is read separately and the results are voted

  // One shot → { plate (best guess or null), raw (for the pipeline), text (what to show) }
  const readShot = async (pic, crop) => {
    await markStep('reading a photo with ML Kit');
    const r = await recognizeWithMlKit(pic.uri, { width: pic.width, height: pic.height, crop });
    let raw = (r.text || '').trim();
    // Nothing plate-shaped inside the frame? Read the whole photo before giving up.
    if (crop && !plateCandidates(raw).length) {
      const whole = (await r.fullText()).trim();
      if (plateCandidates(whole).length) raw = whole;
    }
    return { plate: plateCandidates(raw)[0]?.plate || null, raw, text: raw.replace(/\n/g, ' / ') || '(nothing)' };
  };

  // pics = [{ uri, base64? }, ...], crop = scan frame in preview coordinates (camera only)
  const runOcr = async (pics, crop) => {
    setPhase('reading');
    try {
      const shots = [];
      for (let i = 0; i < pics.length; i += 1) {
        setStep(`Reading ${i + 1} of ${pics.length}`);
        shots.push(await readShot(pics[i], crop));
      }
      const vote = votePlate(shots.map((r) => r.plate));
      if (vote) {
        // keep the raw text of a shot that matches the vote, so the result keeps its OCR cleanup steps
        const match = shots.find((r) => r.plate === vote.plate);
        setOcrRaw(match ? match.raw : '');
        setAgreement(vote);
        setPlate(formatPlate(vote.plate));
        setPhase('detected');
      } else {
        const std = standardizeInput(shots[0]?.raw || '', 'ocr');
        setOcrRaw(shots[0]?.raw || '');
        setAgreement(null);
        setPlate(formatPlate(std.plate));
        setPhase('notfound');
      }
    } catch (e) {
      setPhase('notfound');
      Alert.alert('OCR failed', String(e?.message || e));
    } finally {
      clearStep(); // reading finished; idle again
    }
  };

  const ensureEngine = () => {
    if (ML_KIT_AVAILABLE) return true;
    Alert.alert(
      'Scanning needs the PlateWise app',
      'Plate scanning uses Google ML Kit, which only runs in the installed PlateWise app (APK), not in Expo Go. You can still type the plate below.'
    );
    return false;
  };

  const capture = async () => {
    if (!ensureEngine()) return;
    try {
      const pics = [];
      for (let i = 0; i < BURST; i += 1) {
        setStep(`Hold steady… ${i + 1}/${BURST}`);
        setPhase('capturing');
        await markStep(`taking photo ${i + 1} of ${BURST}`);
        const pic = await camRef.current?.takePictureAsync({ quality: 0.92, shutterSound: false });
        if (!pic?.uri) throw new Error('No photo was captured.');
        pics.push(pic);
      }
      setTorch(false);
      setPhoto(pics[0].uri);
      await runOcr(pics, { boxW: box.w, boxH: box.h, ...frame, pad: 0.15 });
    } catch (e) {
      clearStep();
      Alert.alert('Camera error', String(e?.message || e));
      setPhase('aim');
    }
  };

  const fromGallery = async () => {
    if (!ensureEngine()) return;
    await markStep('opening the photo picker');
    let picked;
    try {
      picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.9,
        allowsEditing: true,
      });
    } catch (e) {
      clearStep();
      Alert.alert('Could not open photos', String(e?.message || e));
      return;
    }
    if (picked.canceled || !picked.assets?.length) {
      clearStep();
      return;
    }
    setPhoto(picked.assets[0].uri);
    await runOcr([picked.assets[0]], null);
  };

  const reset = () => {
    setPhoto(null);
    setPlate('');
    setOcrRaw('');
    setAgreement(null);
    setPhase('aim');
  };

  const granted = permission?.granted;

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <ScreenHeader title="Scan plate" onBack={onBack} />

      <View style={styles.cameraCard} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {granted && !photo && (
          <CameraView
            ref={camRef}
            style={StyleSheet.absoluteFill}
            facing="back"
            enableTorch={torch}
            animateShutter={false}
            onCameraReady={() => clearStep()}
          />
        )}
        {photo && <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} resizeMode="cover" />}
        {(granted || photo) && <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(15,34,56,0.28)' }]} />}

        <View style={styles.camTop}>
          <View style={styles.camPill}>
            <T w="b" style={styles.camPillText}>
              {photo ? 'Captured photo' : ML_KIT_AVAILABLE ? 'Live camera' : 'Scanning unavailable'}
            </T>
          </View>
          {granted && !photo && (
            <Pressable onPress={() => setTorch((t) => !t)} hitSlop={10}>
              <Feather name={torch ? 'zap' : 'zap-off'} size={22} color="#fff" />
            </Pressable>
          )}
        </View>

        {!granted && !photo ? (
          <View style={styles.camPermission}>
            <Feather name="camera" size={30} color={C.scan} />
            <T w="s" style={{ color: '#fff', fontSize: 16, marginTop: 10 }}>
              Camera access needed
            </T>
            <T style={{ color: '#C3CEDA', fontSize: 13, marginTop: 4, textAlign: 'center' }}>
              Nothing is uploaded.
            </T>
            <Pressable onPress={requestPermission} style={styles.camAllow}>
              <T w="s" style={{ color: C.navy }}>
                Allow camera
              </T>
            </Pressable>
          </View>
        ) : (
          frame && (
            <>
              <View style={[styles.frameBox, { left: frame.x, top: frame.y, width: frame.w, height: frame.h }]}>
                <ScanCorners />
                {(phase === 'aim' || phase === 'capturing' || phase === 'reading') && (
                  <Animated.View style={[styles.scanLine, { transform: [{ translateY: line }] }]} />
                )}
              </View>
              <View style={[styles.camStatus, { top: frame.y + frame.h + 14 }]}>
                {phase === 'aim' && (
                  <T style={styles.camStatusSub}>Fit the plate in the frame</T>
                )}
                {(phase === 'capturing' || phase === 'reading') && (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <ActivityIndicator color={C.scan} size="small" />
                    <T w="s" style={styles.camStatusTitle}>
                      {step || 'Reading plate…'}
                    </T>
                  </View>
                )}
                {phase === 'detected' && (
                  <>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Feather name="check" size={18} color={C.scan} />
                      <T w="s" style={styles.camStatusTitle}>
                        Plate detected
                      </T>
                    </View>
                    {agreement && agreement.total > 1 && (
                      <T style={styles.camStatusSub}>
                        {agreement.agree}/{agreement.total} reads agree
                      </T>
                    )}
                  </>
                )}
                {phase === 'notfound' && (
                  <>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Feather name="alert-circle" size={18} color="#F4B9A8" />
                      <T w="s" style={styles.camStatusTitle}>
                        No valid plate found
                      </T>
                    </View>
                    <T style={styles.camStatusSub}>Move closer or type it below</T>
                  </>
                )}
              </View>
              {phase === 'aim' && granted && (
                <Pressable onPress={capture} style={styles.shutter} accessibilityLabel="Capture plate">
                  <View style={styles.shutterInner} />
                </Pressable>
              )}
            </>
          )
        )}
      </View>

      {!ML_KIT_AVAILABLE && (
        <T style={{ fontSize: 12, color: C.red, marginTop: 10 }}>
          Scanning only works in the installed app. Type the plate below.
        </T>
      )}

      <T w="b" style={{ fontSize: 20, marginTop: 26 }}>
        Confirm plate
      </T>
      <View style={[styles.plateInputWrap, { borderColor: C.line, marginTop: 12 }]}>
        <TextInput
          value={plate}
          onChangeText={(t) => setPlate(t.toUpperCase())}
          placeholder={phase === 'reading' || phase === 'capturing' ? 'Reading…' : 'Waiting for scan'}
          placeholderTextColor={C.placeholder}
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={16}
          style={styles.plateInput}
        />
        <Feather name="edit-2" size={20} color={C.muted} />
      </View>
      <View style={[styles.topRow, { marginTop: 12 }]}>
        <Pressable onPress={reset} hitSlop={8}>
          <T w="s" style={styles.link}>
            Scan again
          </T>
        </Pressable>
        <Pressable onPress={fromGallery} hitSlop={8}>
          <T w="s" style={styles.link}>
            Use a photo instead
          </T>
        </Pressable>
      </View>
      <PrimaryButton
        label="Confirm & check"
        arrow={false}
        disabled={!plate.trim() || phase === 'reading' || phase === 'capturing'}
        onPress={() => onConfirm(plate, ocrRaw)}
        style={{ marginTop: 22 }}
      />
    </ScrollView>
  );
}
