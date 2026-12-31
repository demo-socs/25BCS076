import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SAMPLE_HOUSEHOLD_MEMBERS,
  createHouseholdMember,
  isValidHouseholdMember,
} from '../models/householdMember';
import { resolveUserKey } from './taskStorage';

const HOUSEHOLD_KEY_PREFIX = '@movingmate/household/';

export function getHouseholdStorageKey(user) {
  return `${HOUSEHOLD_KEY_PREFIX}${resolveUserKey(user)}`;
}

export async function loadUserHouseholdMembers(user) {
  const key = getHouseholdStorageKey(user);

  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw === null) {
      await AsyncStorage.setItem(key, JSON.stringify(SAMPLE_HOUSEHOLD_MEMBERS));
      return { ok: true, members: SAMPLE_HOUSEHOLD_MEMBERS, error: null };
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      await AsyncStorage.setItem(key, JSON.stringify(SAMPLE_HOUSEHOLD_MEMBERS));
      return {
        ok: false,
        members: SAMPLE_HOUSEHOLD_MEMBERS,
        error:
          'Saved household members looked corrupted, so defaults were restored.',
      };
    }

    const sanitized = parsed
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        try {
          const normalized = createHouseholdMember(item);
          return isValidHouseholdMember(normalized) ? normalized : null;
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    return { ok: true, members: sanitized, error: null };
  } catch {
    return {
      ok: false,
      members: SAMPLE_HOUSEHOLD_MEMBERS,
      error: 'Could not load household members from device storage.',
    };
  }
}

export async function saveUserHouseholdMembers(user, members) {
  try {
    if (!Array.isArray(members)) {
      return { ok: false, error: 'Household members must be an array.' };
    }
    const key = getHouseholdStorageKey(user);
    await AsyncStorage.setItem(key, JSON.stringify(members));
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: 'Household member updates could not be saved locally.',
    };
  }
}

export default {
  getHouseholdStorageKey,
  loadUserHouseholdMembers,
  saveUserHouseholdMembers,
};
