jest.mock('@react-native-community/datetimepicker', () => () => null);

jest.mock('@react-native-async-storage/async-storage', () => {
  let store = {};
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (key) => (key in store ? store[key] : null)),
      setItem: jest.fn(async (key, value) => {
        store[key] = value;
      }),
      removeItem: jest.fn(async (key) => {
        delete store[key];
      }),
      clear: jest.fn(async () => {
        store = {};
      }),
    },
  };
});

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  clearUserTasks,
  getMoveDateStorageKey,
  getTasksStorageKey,
  loadUserMoveDate,
  loadUserTasks,
  parseStoredTasks,
  resolveUserKey,
  saveUserMoveDate,
  saveUserTasks,
} from '../services/taskStorage';
import {
  clampDate,
  formatDisplayDate,
  isValidDate,
} from '../components/AppDatePicker';

describe('Task storage persistence & date helpers', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  it('generates isolated user-specific storage keys', () => {
    expect(resolveUserKey({ id: 'User 1' })).toBe('user_1');
    expect(getTasksStorageKey({ email: 'Alex@Test.COM' })).toBe(
      '@movingmate/tasks/alex@test.com'
    );
    expect(getMoveDateStorageKey(null)).toBe('@movingmate/moveDate/guest');
  });

  it('sanitizes malformed entries and detects corrupted JSON safely', () => {
    expect(parseStoredTasks('{bad json').valid).toBe(false);
    expect(parseStoredTasks('{"not":"an array"}').valid).toBe(false);

    const parsed = parseStoredTasks(
      JSON.stringify([
        { id: 't1', title: 'Valid', description: '', category: 'pre-move', dueDate: '2027-02-01T09:00:00.000Z', completed: false, createdAt: '2027-01-01T00:00:00.000Z', updatedAt: '2027-01-01T00:00:00.000Z' },
        { broken: true },
        null,
      ])
    );
    expect(parsed.valid).toBe(true);
    expect(parsed.tasks).toHaveLength(1);
    expect(parsed.tasks[0].id).toBe('t1');
  });

  it('seeds sample tasks on first launch and preserves empty arrays after deletion', async () => {
    const user = { id: 'u1', email: 'u1@example.com' };

    const first = await loadUserTasks(user);
    expect(first.ok).toBe(true);
    expect(first.seeded).toBe(true);
    expect(first.tasks.length).toBeGreaterThan(0);

    await saveUserTasks(user, []);
    const afterDeleteAll = await loadUserTasks(user);
    expect(afterDeleteAll.ok).toBe(true);
    expect(afterDeleteAll.seeded).toBe(false);
    expect(afterDeleteAll.tasks).toEqual([]);

    await clearUserTasks(user);
    const afterClear = await loadUserTasks(user);
    expect(afterClear.seeded).toBe(true);
  });

  it('recovers gracefully from corrupted AsyncStorage payloads', async () => {
    const user = { id: 'corrupt_user' };
    await AsyncStorage.setItem(getTasksStorageKey(user), '{{{not-json');

    const result = await loadUserTasks(user);
    expect(result.ok).toBe(false);
    expect(result.seeded).toBe(true);
    expect(result.tasks.length).toBeGreaterThan(0);
    expect(result.error).toBeTruthy();
  });

  it('saves and validates moving dates safely', async () => {
    const user = { id: 'date_user' };
    const date = new Date(2027, 4, 15, 9, 0, 0, 0);

    expect((await saveUserMoveDate(user, 'bad')).ok).toBe(false);
    expect((await saveUserMoveDate(user, date)).ok).toBe(true);

    const loaded = await loadUserMoveDate(user);
    expect(loaded.ok).toBe(true);
    expect(isValidDate(loaded.date)).toBe(true);
    expect(formatDisplayDate(loaded.date)).toBeTruthy();
  });

  it('clamps dates safely including inverted min/max edge cases', () => {
    const min = new Date(2027, 1, 10);
    const max = new Date(2027, 1, 20);
    const before = new Date(2027, 1, 1);
    const after = new Date(2027, 1, 28);

    expect(clampDate(before, min, max).getDate()).toBe(10);
    expect(clampDate(after, min, max).getDate()).toBe(20);
    // Inverted bounds should still return a valid deterministic date (min)
    expect(clampDate(before, max, min).getDate()).toBe(20);
  });
});
