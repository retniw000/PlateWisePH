// MyCarsScreen.js — part of PlateWise PH (moved out of App.js).

import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';

import { Brand, Card, FadeIn, PopIn, PrimaryButton, T } from '../components/ui';
import {
  carStatus,
  collapse,
  DAY_NAME,
  formatPlate,
  holidayFor,
  JS_DAY_TO_SYMBOL,
  label12,
  plateGroup,
  standardizeInput,
} from '../preprocessing';
import { deleteCarPhoto, MAX_NAME, pickCarPhoto } from '../storage';
import { C, F, styles } from '../theme';

// ============================================================================
//  CHECK PLATE (home)
// ============================================================================
/** Saved cars as tappable chips that fill the plate field. */
export function SavedPlates({ cars, current, onPick, title = 'My cars' }) {
  if (!cars.length) return null;
  const cur = collapse((current || '').toUpperCase());
  return (
    <View style={{ marginTop: 16 }}>
      <T w="s" style={styles.tinyLabel}>
        {title}
      </T>
      <View style={[styles.wrap, { marginTop: 8 }]}>
        {cars.map((car) => {
          const on = car.plate === cur;
          return (
            <Pressable
              key={car.id}
              onPress={() => onPick(formatPlate(car.plate))}
              style={[styles.savedChip, on && styles.savedChipOn]}
              hitSlop={4}
            >
              <MaterialCommunityIcons name="car-outline" size={16} color={on ? '#fff' : C.teal} />
              <T w="s" style={{ fontSize: 14, marginLeft: 6, color: on ? '#fff' : C.ink }} numberOfLines={1}>
                {car.name}
              </T>
              <T w="m" style={{ fontSize: 12, marginLeft: 6, color: on ? '#D9ECEC' : C.muted }}>
                {formatPlate(car.plate)}
              </T>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** Bottom sheet to add a car, save a checked plate under a name, or rename a car. */
export function CarEditor({ editor, cars, onClose, onSubmit }) {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState('');
  const [plate, setPlate] = useState('');
  const [photo, setPhoto] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (editor) {
      setName(editor.name || '');
      setPlate(editor.plate ? formatPlate(editor.plate) : '');
      setPhoto(editor.photo || null);
    }
  }, [editor]);

  if (!editor) return null;
  // A photo taken in this sheet but not saved is thrown away (the car keeps its old one).
  const dropUnsaved = () => {
    if (photo && photo !== editor.photo) deleteCarPhoto(photo);
  };
  const close = () => {
    dropUnsaved();
    onClose();
  };
  const choosePhoto = async () => {
    setBusy(true);
    const uri = await pickCarPhoto();
    setBusy(false);
    if (!uri) return;
    dropUnsaved();
    setPhoto(uri);
  };
  const removePhoto = () => {
    dropUnsaved();
    setPhoto(null);
  };
  const plateEditable = editor.mode === 'add';
  const std = standardizeInput(plate, 'manual');
  const validPlate = !!plateGroup(std.chars);
  const duplicate = cars.find((c) => c.plate === std.plate && c.id !== editor.id);
  const trimmed = name.trim();
  const canSave = trimmed.length > 0 && validPlate && !duplicate;
  const titles = { add: 'Add a car', save: 'Save this car', rename: 'Edit car' };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.sheetBackdrop} onPress={close} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.sheetHandle} />
          <T w="b" style={{ fontSize: 20 }}>
            {titles[editor.mode]}
          </T>

          {photo ? (
            <View style={{ marginTop: 16 }}>
              <Image source={{ uri: photo }} style={styles.editorPhoto} resizeMode="cover" accessibilityLabel="Car photo" />
              <View style={[styles.rowBetween, { marginTop: 8 }]}>
                <Pressable onPress={choosePhoto} disabled={busy} hitSlop={8}>
                  <T w="s" style={styles.link}>
                    {busy ? 'Saving photo…' : 'Change photo'}
                  </T>
                </Pressable>
                <Pressable onPress={removePhoto} disabled={busy} hitSlop={8}>
                  <T w="s" style={[styles.link, { color: C.red }]}>
                    Remove photo
                  </T>
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable onPress={choosePhoto} disabled={busy} style={styles.addPhoto} accessibilityRole="button">
              {busy ? <ActivityIndicator color={C.teal} /> : <Feather name="camera" size={20} color={C.teal} />}
              <T w="s" style={{ fontSize: 14, color: C.teal, marginLeft: 8 }}>
                {busy ? 'Saving photo…' : 'Add a photo (optional)'}
              </T>
            </Pressable>
          )}

          <T w="s" style={[styles.tinyLabel, { marginTop: 18 }]}>
            Car name
          </T>
          <TextInput
            value={name}
            onChangeText={(t) => setName(t.slice(0, MAX_NAME))}
            placeholder="e.g. Dad’s Vios"
            placeholderTextColor={C.placeholder}
            autoFocus={editor.mode !== 'rename'}
            maxLength={MAX_NAME}
            returnKeyType="done"
            style={styles.sheetInput}
          />

          <T w="s" style={[styles.tinyLabel, { marginTop: 14 }]}>
            Plate number
          </T>
          {plateEditable ? (
            <TextInput
              value={plate}
              onChangeText={(t) => setPlate(t.toUpperCase())}
              placeholder="NCA 1231"
              placeholderTextColor={C.placeholder}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={16}
              style={[styles.sheetInput, { fontFamily: F.b, letterSpacing: 0.5 }]}
            />
          ) : (
            <T w="b" style={{ fontSize: 20, marginTop: 6 }}>
              {formatPlate(std.plate)}
            </T>
          )}
          {plateEditable && !!plate.trim() && !validPlate && (
            <T style={[styles.helper, { color: C.red }]}>Use 3 letters + 4 digits.</T>
          )}
          {!!duplicate && <T style={[styles.helper, { color: C.red }]}>Already saved as “{duplicate.name}”.</T>}

          <PrimaryButton
            label={editor.mode === 'rename' ? 'Save changes' : 'Save car'}
            arrow={false}
            disabled={!canSave || busy}
            onPress={() => onSubmit({ id: editor.id, plate: std.plate, name: trimmed, photo })}
            style={{ marginTop: 20 }}
          />
          <Pressable onPress={close} style={{ alignSelf: 'center', marginTop: 14 }} hitSlop={8}>
            <T w="s" style={{ color: C.muted }}>
              Cancel
            </T>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// A function, not a constant, so the colors follow light/dark mode.
const statusStyle = (kind) =>
  ({
    coding: { bg: C.redBg, fg: C.red, icon: 'alert-triangle' },
    codingDay: { bg: C.amberBg, fg: C.amber, icon: 'clock' },
    free: { bg: C.greenBg, fg: C.green, icon: 'check-circle' },
    holiday: { bg: C.greenBg, fg: C.green, icon: 'check-circle' },
    invalid: { bg: C.greyBg, fg: C.body, icon: 'help-circle' },
  })[kind];

function CarCard({ car, status, onCheck, onRename, onDelete }) {
  const st = statusStyle(status.kind);
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      {!!car.photo && (
        <Pressable onPress={onRename} accessibilityLabel={`Change photo of ${car.name}`}>
          <Image source={{ uri: car.photo }} style={styles.carPhoto} resizeMode="cover" />
        </Pressable>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
        {!car.photo && (
          <Pressable
            onPress={onRename}
            style={[styles.carIcon, { backgroundColor: st.bg }]}
            accessibilityLabel={`Add a photo of ${car.name}`}
          >
            <MaterialCommunityIcons name="car-side" size={26} color={st.fg} />
          </Pressable>
        )}
        <View style={{ flex: 1, marginLeft: car.photo ? 0 : 14 }}>
          <T w="b" style={{ fontSize: 17 }} numberOfLines={1}>
            {car.name}
          </T>
          <T w="m" style={{ fontSize: 14, color: C.muted, marginTop: 2, letterSpacing: 0.3 }}>
            {formatPlate(car.plate)}
          </T>
        </View>
        <View style={[styles.statusPill, { backgroundColor: st.bg }]}>
          <Feather name={st.icon} size={13} color={st.fg} />
          <T w="s" style={{ fontSize: 12, color: st.fg, marginLeft: 5 }}>
            {status.label}
          </T>
        </View>
      </View>
      <View style={styles.carFoot}>
        <T style={{ flex: 1, fontSize: 13, color: status.kind === 'coding' ? C.red : C.body }}>{status.sub}</T>
        <Pressable onPress={onRename} hitSlop={8} style={styles.carAction} accessibilityLabel={`Edit ${car.name}`}>
          <Feather name="edit-2" size={17} color={C.muted} />
        </Pressable>
        <Pressable onPress={onDelete} hitSlop={8} style={styles.carAction} accessibilityLabel={`Delete ${car.name}`}>
          <Feather name="trash-2" size={17} color={C.muted} />
        </Pressable>
        <Pressable onPress={onCheck} hitSlop={6} style={styles.carCheck}>
          <T w="s" style={{ fontSize: 13, color: C.teal }}>
            Details
          </T>
          <Feather name="chevron-right" size={16} color={C.teal} />
        </Pressable>
      </View>
    </Card>
  );
}

export function MyCarsScreen({ cars, holiday, city, onAdd, onRename, onDelete, onCheck }) {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const rows = cars.map((car) => ({ car, status: carStatus(car.plate, now, holiday, city) }));
  const hol = holidayFor(now, holiday);
  const inCoding = rows.filter((r) => r.status.kind === 'coding').length;
  const dayLabel = `${DAY_NAME[JS_DAY_TO_SYMBOL[now.getDay()]]}, ${label12(now.getHours(), now.getMinutes())}`;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Brand />
      <T w="b" style={[styles.h1, { marginTop: 26 }]}>
        My cars
      </T>

      {cars.length > 0 && (
        <PopIn style={[styles.summary, inCoding ? { backgroundColor: C.redBg } : { backgroundColor: C.greenBg }]}>
          <Feather name={inCoding ? 'alert-triangle' : 'check-circle'} size={18} color={inCoding ? C.red : C.green} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <T w="s" style={{ fontSize: 15, color: inCoding ? C.red : C.green }}>
              {inCoding
                ? cars.length === 1
                  ? 'Your car is in coding now'
                  : `${inCoding} of ${cars.length} cars ${inCoding === 1 ? 'is' : 'are'} in coding now`
                : cars.length === 1
                ? 'Your car is free to drive now'
                : 'All your cars are free to drive now'}
            </T>
            <T style={{ fontSize: 12, color: C.body, marginTop: 2 }}>
              As of {dayLabel} · {city}
              {hol.holiday ? ` · ${hol.holidayName || 'Holiday mode on'}` : ''}
            </T>
          </View>
        </PopIn>
      )}

      {cars.length === 0 ? (
        <Card style={{ alignItems: 'center', paddingVertical: 30, marginTop: 20 }}>
          <View style={[styles.carIcon, { backgroundColor: C.tealSoft, width: 60, height: 60, borderRadius: 18 }]}>
            <MaterialCommunityIcons name="car-multiple" size={30} color={C.teal} />
          </View>
          <T w="b" style={{ fontSize: 18, marginTop: 14 }}>
            No cars yet
          </T>
          <T style={{ fontSize: 13, color: C.muted, marginTop: 6, textAlign: 'center', paddingHorizontal: 20 }}>
            Add one to see its status here.
          </T>
        </Card>
      ) : (
        <View style={{ gap: 12, marginTop: 16 }}>
          {rows.map(({ car, status }, i) => (
            <FadeIn key={car.id} delay={80 + Math.min(i, 6) * 60}>
              <CarCard
                car={car}
                status={status}
                onCheck={() => onCheck(car)}
                onRename={() => onRename(car)}
                onDelete={() => onDelete(car)}
              />
            </FadeIn>
          ))}
        </View>
      )}

      <Pressable onPress={onAdd} style={styles.addCar}>
        <Feather name="plus" size={20} color={C.teal} />
        <T w="s" style={{ fontSize: 15, color: C.teal, marginLeft: 8 }}>
          Add a car
        </T>
      </Pressable>
      <T style={[styles.footnote, { marginTop: 14, textAlign: 'center' }]}>Saved on this phone only.</T>
    </ScrollView>
  );
}
