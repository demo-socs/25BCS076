import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SAMPLE_PACKING_ITEMS,
  createPackingItem,
  isValidPackingItem,
} from '../models/packingItem';
import { resolveUserKey } from './taskStorage';

const PACKING_KEY_PREFIX = '@movingmate/packing/';

export function getPackingStorageKey(user) {
  return `${PACKING_KEY_PREFIX}${resolveUserKey(user)}`;
}

export async function loadUserPackingItems(user) {
  const key = getPackingStorageKey(user);

  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw === null) {
      await AsyncStorage.setItem(key, JSON.stringify(SAMPLE_PACKING_ITEMS));
      return { ok: true, items: SAMPLE_PACKING_ITEMS, error: null };
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      await AsyncStorage.setItem(key, JSON.stringify(SAMPLE_PACKING_ITEMS));
      return {
        ok: false,
        items: SAMPLE_PACKING_ITEMS,
        error: 'Saved packing data was corrupted, so sample items were restored.',
      };
    }

    const sanitized = parsed
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        try {
          const normalized = createPackingItem(item);
          return isValidPackingItem(normalized) ? normalized : null;
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    return { ok: true, items: sanitized, error: null };
  } catch {
    return {
      ok: false,
      items: SAMPLE_PACKING_ITEMS,
      error: 'Could not read saved packing inventory from device storage.',
    };
  }
}

export async function saveUserPackingItems(user, items) {
  try {
    if (!Array.isArray(items)) {
      return { ok: false, error: 'Packing list must be an array.' };
    }
    const key = getPackingStorageKey(user);
    await AsyncStorage.setItem(key, JSON.stringify(items));
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: 'Packing changes could not be saved locally.',
    };
  }
}

export default {
  getPackingStorageKey,
  loadUserPackingItems,
  saveUserPackingItems,
};
