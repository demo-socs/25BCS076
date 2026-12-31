import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SAMPLE_MOVING_DAY_TASKS,
  createMovingDayTask,
  isValidMovingDayTask,
} from '../models/movingDayTask';
import { resolveUserKey } from './taskStorage';

const MOVING_DAY_KEY_PREFIX = '@movingmate/movingDay/';

export function getMovingDayStorageKey(user) {
  return `${MOVING_DAY_KEY_PREFIX}${resolveUserKey(user)}`;
}

export async function loadUserMovingDayTasks(user) {
  const key = getMovingDayStorageKey(user);

  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw === null) {
      await AsyncStorage.setItem(key, JSON.stringify(SAMPLE_MOVING_DAY_TASKS));
      return { ok: true, tasks: SAMPLE_MOVING_DAY_TASKS, error: null };
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      await AsyncStorage.setItem(key, JSON.stringify(SAMPLE_MOVING_DAY_TASKS));
      return {
        ok: false,
        tasks: SAMPLE_MOVING_DAY_TASKS,
        error: 'Saved moving-day tasks looked corrupted, so defaults were restored.',
      };
    }

    const sanitized = parsed
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        try {
          const normalized = createMovingDayTask(item);
          return isValidMovingDayTask(normalized) ? normalized : null;
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    return { ok: true, tasks: sanitized, error: null };
  } catch {
    return {
      ok: false,
      tasks: SAMPLE_MOVING_DAY_TASKS,
      error: 'Could not load moving-day checklist from storage.',
    };
  }
}

export async function saveUserMovingDayTasks(user, tasks) {
  try {
    if (!Array.isArray(tasks)) {
      return { ok: false, error: 'Moving-day tasks must be an array.' };
    }
    const key = getMovingDayStorageKey(user);
    await AsyncStorage.setItem(key, JSON.stringify(tasks));
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: 'Moving-day updates could not be saved locally.',
    };
  }
}

export default {
  getMovingDayStorageKey,
  loadUserMovingDayTasks,
  saveUserMovingDayTasks,
};
