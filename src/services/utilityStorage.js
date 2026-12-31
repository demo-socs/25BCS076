import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SAMPLE_UTILITY_TRANSFERS,
  createUtilityTransfer,
  isValidUtilityTransfer,
} from '../models/utilityTransfer';
import { resolveUserKey } from './taskStorage';

const UTILITIES_KEY_PREFIX = '@movingmate/utilities/';

export function getUtilitiesStorageKey(user) {
  return `${UTILITIES_KEY_PREFIX}${resolveUserKey(user)}`;
}

export async function loadUserUtilities(user) {
  const key = getUtilitiesStorageKey(user);

  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw === null) {
      await AsyncStorage.setItem(key, JSON.stringify(SAMPLE_UTILITY_TRANSFERS));
      return { ok: true, items: SAMPLE_UTILITY_TRANSFERS, error: null };
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      await AsyncStorage.setItem(key, JSON.stringify(SAMPLE_UTILITY_TRANSFERS));
      return {
        ok: false,
        items: SAMPLE_UTILITY_TRANSFERS,
        error: 'Saved utilities looked corrupted, so sample entries were restored.',
      };
    }

    const sanitized = parsed
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        try {
          const normalized = createUtilityTransfer(item);
          return isValidUtilityTransfer(normalized) ? normalized : null;
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    return { ok: true, items: sanitized, error: null };
  } catch {
    return {
      ok: false,
      items: SAMPLE_UTILITY_TRANSFERS,
      error: 'Could not read saved utility transfers from device storage.',
    };
  }
}

export async function saveUserUtilities(user, items) {
  try {
    if (!Array.isArray(items)) {
      return { ok: false, error: 'Utility transfers must be an array.' };
    }
    const key = getUtilitiesStorageKey(user);
    await AsyncStorage.setItem(key, JSON.stringify(items));
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: 'Utility transfer updates could not be saved locally.',
    };
  }
}

export default {
  getUtilitiesStorageKey,
  loadUserUtilities,
  saveUserUtilities,
};
