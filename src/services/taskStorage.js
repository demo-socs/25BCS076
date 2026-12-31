import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createMovingTask,
  createSampleTasks,
  isValidMovingTask,
} from '../models/movingTask';

const TASKS_KEY_PREFIX = '@movingmate/tasks/';
const MOVE_DATE_KEY_PREFIX = '@movingmate/moveDate/';

/**
 * Produces a safe, deterministic user identifier for AsyncStorage keys.
 */
export function resolveUserKey(user) {
  const raw = user?.id || user?.email || 'guest';
  return String(raw)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9@._-]/g, '_');
}

export function getTasksStorageKey(user) {
  return `${TASKS_KEY_PREFIX}${resolveUserKey(user)}`;
}

export function getMoveDateStorageKey(user) {
  return `${MOVE_DATE_KEY_PREFIX}${resolveUserKey(user)}`;
}

/**
 * Safely parses and sanitizes a serialized task array from AsyncStorage.
 * Drops malformed entries instead of crashing the app.
 */
export function parseStoredTasks(rawJson) {
  if (!rawJson) return { valid: true, tasks: null };

  try {
    const parsed = JSON.parse(rawJson);
    if (!Array.isArray(parsed)) {
      return { valid: false, tasks: null };
    }

    const sanitized = parsed
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        try {
          const normalized = createMovingTask(item);
          return isValidMovingTask(normalized) ? normalized : null;
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    return {
      valid: true,
      tasks: sanitized,
    };
  } catch {
    return { valid: false, tasks: null };
  }
}

export async function loadUserMoveDate(user) {
  try {
    const key = getMoveDateStorageKey(user);
    const saved = await AsyncStorage.getItem(key);
    if (!saved) return { ok: true, date: null, error: null };

    const parsed = new Date(saved);
    if (Number.isNaN(parsed.getTime())) {
      return {
        ok: false,
        date: null,
        error: 'Saved moving date was unreadable and has been reset.',
      };
    }

    return { ok: true, date: parsed, error: null };
  } catch {
    return {
      ok: false,
      date: null,
      error: 'Unable to load your saved moving date.',
    };
  }
}

export async function saveUserMoveDate(user, date) {
  try {
    if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
      return { ok: false, error: 'Invalid moving date.' };
    }
    const key = getMoveDateStorageKey(user);
    await AsyncStorage.setItem(key, date.toISOString());
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: 'Unable to save your moving date locally.',
    };
  }
}

/**
 * Restores tasks for a specific user from AsyncStorage.
 * Seeds sample tasks only when no saved entry exists yet.
 * Handles corrupted data and storage errors safely without throwing.
 */
export async function loadUserTasks(user) {
  const tasksKey = getTasksStorageKey(user);

  try {
    const [savedRaw, moveDateResult] = await Promise.all([
      AsyncStorage.getItem(tasksKey),
      loadUserMoveDate(user),
    ]);

    if (savedRaw !== null) {
      const parsed = parseStoredTasks(savedRaw);
      if (parsed.valid && Array.isArray(parsed.tasks)) {
        return {
          ok: true,
          tasks: parsed.tasks,
          seeded: false,
          error: null,
        };
      }

      // Corrupted JSON/shape — recover safely with sample tasks
      const recovered = createSampleTasks(moveDateResult.date || undefined);
      await saveUserTasks(user, recovered);
      return {
        ok: false,
        tasks: recovered,
        seeded: true,
        error: 'Saved tasks looked corrupted, so default sample tasks were restored.',
      };
    }

    // First launch for this user — seed sample timeline tasks
    const seededTasks = createSampleTasks(moveDateResult.date || undefined);
    const saveResult = await saveUserTasks(user, seededTasks);
    return {
      ok: saveResult.ok,
      tasks: seededTasks,
      seeded: true,
      error: saveResult.error,
    };
  } catch {
    return {
      ok: false,
      tasks: createSampleTasks(),
      seeded: false,
      error: 'Could not read saved tasks from device storage.',
    };
  }
}

/**
 * Saves the given task array under the user's AsyncStorage key.
 */
export async function saveUserTasks(user, tasks) {
  try {
    if (!Array.isArray(tasks)) {
      return { ok: false, error: 'Task list must be an array.' };
    }
    const tasksKey = getTasksStorageKey(user);
    await AsyncStorage.setItem(tasksKey, JSON.stringify(tasks));
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: 'Changes could not be saved to device storage. Please try again.',
    };
  }
}

/**
 * Removes saved tasks for a specific user (useful for reset/debug flows).
 */
export async function clearUserTasks(user) {
  try {
    const tasksKey = getTasksStorageKey(user);
    await AsyncStorage.removeItem(tasksKey);
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: 'Unable to clear saved tasks from device storage.',
    };
  }
}

export default {
  resolveUserKey,
  getTasksStorageKey,
  getMoveDateStorageKey,
  parseStoredTasks,
  loadUserMoveDate,
  saveUserMoveDate,
  loadUserTasks,
  saveUserTasks,
  clearUserTasks,
};
