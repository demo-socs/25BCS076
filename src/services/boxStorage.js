import AsyncStorage from '@react-native-async-storage/async-storage';
import { SAMPLE_BOXES, createBox, isValidBox } from '../models/boxLabel';
import { resolveUserKey } from './taskStorage';

const BOXES_KEY_PREFIX = '@movingmate/boxes/';

export function getBoxesStorageKey(user) {
  return `${BOXES_KEY_PREFIX}${resolveUserKey(user)}`;
}

export async function loadUserBoxes(user) {
  const key = getBoxesStorageKey(user);

  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw === null) {
      await AsyncStorage.setItem(key, JSON.stringify(SAMPLE_BOXES));
      return { ok: true, boxes: SAMPLE_BOXES, error: null };
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      await AsyncStorage.setItem(key, JSON.stringify(SAMPLE_BOXES));
      return {
        ok: false,
        boxes: SAMPLE_BOXES,
        error: 'Saved boxes looked corrupted, so sample boxes were restored.',
      };
    }

    const sanitized = parsed
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        try {
          const normalized = createBox(item);
          return isValidBox(normalized) ? normalized : null;
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    return { ok: true, boxes: sanitized, error: null };
  } catch {
    return {
      ok: false,
      boxes: SAMPLE_BOXES,
      error: 'Could not read saved box labels from device storage.',
    };
  }
}

export async function saveUserBoxes(user, boxes) {
  try {
    if (!Array.isArray(boxes)) {
      return { ok: false, error: 'Boxes must be an array.' };
    }
    const key = getBoxesStorageKey(user);
    await AsyncStorage.setItem(key, JSON.stringify(boxes));
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: 'Box label changes could not be saved locally.',
    };
  }
}

export default {
  getBoxesStorageKey,
  loadUserBoxes,
  saveUserBoxes,
};
