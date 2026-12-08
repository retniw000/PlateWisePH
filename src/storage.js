// storage.js — part of PlateWise PH (moved out of App.js).

import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Directory, File, Paths } from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { releaseQuietly } from '../PlateOCR';

// ---------------------------------------------------------------------------
//  Crash note: if the app closes during a native step, the next launch says
//  which step it was (native crashes can't be caught in JavaScript).
// ---------------------------------------------------------------------------
export const CRASH_KEY = 'platewise.lastStep.v1';
export const SAVED_KEY = 'platewise.savedPlates.v1';
export const LAST_PLATE_KEY = 'platewise.lastPlate.v1';
export const CARS_KEY = 'platewise.cars.v1';
export const MAX_SAVED = 12;
export const MAX_NAME = 24;
export async function markStep(step) {
  try {
    await AsyncStorage.setItem(CRASH_KEY, step);
  } catch {
    /* best effort */
  }
}
export async function clearStep() {
  try {
    await AsyncStorage.removeItem(CRASH_KEY);
  } catch {
    /* best effort */
  }
}
// ---------------------------------------------------------------------------
//  Car photos: kept in the app's own storage (the picker hands back a temp file
//  that Android may clear). Only the file's URI is stored with the car.
// ---------------------------------------------------------------------------
const PHOTO_DIR = 'car-photos';

/** Lets the user take or pick a photo; resolves to a stored file URI, or null if cancelled. */
export function pickCarPhoto() {
  return new Promise((resolve) => {
    const run = async (useCamera) => {
      try {
        if (useCamera) {
          const perm = await ImagePicker.requestCameraPermissionsAsync();
          if (!perm.granted) {
            Alert.alert('Camera not allowed', 'Allow camera access in Settings, or choose a photo instead.');
            return resolve(null);
          }
        }
        await markStep(useCamera ? 'opening the camera for a car photo' : 'opening the photo picker');
        const opts = { mediaTypes: ['images'], allowsEditing: true, aspect: [16, 9], quality: 0.9 };
        const picked = useCamera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
        await clearStep();
        if (picked.canceled || !picked.assets?.length) return resolve(null);
        resolve(await storeCarPhoto(picked.assets[0]));
      } catch (e) {
        await clearStep();
        Alert.alert('Could not add photo', String(e?.message || e));
        resolve(null);
      }
    };
    Alert.alert('Car photo', undefined, [
      { text: 'Take photo', onPress: () => run(true) },
      { text: 'Choose from gallery', onPress: () => run(false) },
      { text: 'Cancel', style: 'cancel', onPress: () => resolve(null) },
    ], { cancelable: true, onDismiss: () => resolve(null) });
  });
}

/** Shrinks the photo (about 900 px wide) and saves it under the app's documents folder. */
async function storeCarPhoto(asset) {
  const dir = new Directory(Paths.document, PHOTO_DIR);
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
  let ctx = ImageManipulator.manipulate(asset.uri);
  if (!asset.width || asset.width > 900) ctx = ctx.resize({ width: 900 });
  let out;
  try {
    const ref = await ctx.renderAsync();
    try {
      out = await ref.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
    } finally {
      releaseQuietly(ref);
    }
  } finally {
    releaseQuietly(ctx); // the context keeps its bitmap in native memory until released
  }
  const dest = new File(dir, `car-${Date.now()}-${Math.round(Math.random() * 1e6)}.jpg`);
  await new File(out.uri).move(dest);
  return dest.uri;
}

/** Deletes a stored car photo (best effort; ignores anything outside our folder). */
export function deleteCarPhoto(uri) {
  if (!uri || !uri.includes(`/${PHOTO_DIR}/`)) return;
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    /* ignore */
  }
}
