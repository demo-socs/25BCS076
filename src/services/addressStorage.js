import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  DEFAULT_ADDRESS_DETAILS,
  SAMPLE_ADDRESS_CHANGES,
  createAddressChange,
  isValidAddressChange,
} from '../models/addressChange';
import { resolveUserKey } from './taskStorage';

const ADDRESS_KEY_PREFIX = '@movingmate/addressChanges/';

export function getAddressStorageKey(user) {
  return `${ADDRESS_KEY_PREFIX}${resolveUserKey(user)}`;
}

export async function loadUserAddressData(user) {
  const key = getAddressStorageKey(user);

  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw === null) {
      const seeded = {
        details: DEFAULT_ADDRESS_DETAILS,
        items: SAMPLE_ADDRESS_CHANGES,
      };
      await AsyncStorage.setItem(key, JSON.stringify(seeded));
      return { ok: true, ...seeded, error: null };
    }

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) {
      const recovered = {
        details: DEFAULT_ADDRESS_DETAILS,
        items: SAMPLE_ADDRESS_CHANGES,
      };
      await AsyncStorage.setItem(key, JSON.stringify(recovered));
      return {
        ok: false,
        ...recovered,
        error:
          'Saved address reminders looked corrupted, so sample entries were restored.',
      };
    }

    const sanitizedItems = parsed.items
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        try {
          const normalized = createAddressChange(item);
          return isValidAddressChange(normalized) ? normalized : null;
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    const details = {
      oldAddress:
        typeof parsed.details?.oldAddress === 'string'
          ? parsed.details.oldAddress
          : '',
      newAddress:
        typeof parsed.details?.newAddress === 'string'
          ? parsed.details.newAddress
          : '',
      effectiveDate:
        parsed.details?.effectiveDate || DEFAULT_ADDRESS_DETAILS.effectiveDate,
    };

    return { ok: true, details, items: sanitizedItems, error: null };
  } catch {
    return {
      ok: false,
      details: DEFAULT_ADDRESS_DETAILS,
      items: SAMPLE_ADDRESS_CHANGES,
      error: 'Could not read saved address change reminders from storage.',
    };
  }
}

export async function saveUserAddressData(user, data) {
  try {
    const key = getAddressStorageKey(user);
    await AsyncStorage.setItem(key, JSON.stringify(data));
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: 'Address change updates could not be saved locally.',
    };
  }
}

export default {
  getAddressStorageKey,
  loadUserAddressData,
  saveUserAddressData,
};
