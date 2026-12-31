import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { ADDRESS_STATUS } from '../models/addressChange';
import { UTILITY_STATUS } from '../models/utilityTransfer';
import { resolveUserKey } from './taskStorage';
import theme from '../theme/theme';

const { colors } = theme;

const SCHEDULED_KEY_PREFIX = '@movingmate/scheduledReminders/';
const PREFS_KEY_PREFIX = '@movingmate/reminderPrefs/';
const ANDROID_CHANNEL_ID = 'movingmate-reminders';

export const REMINDER_CATEGORIES = {
  TIMELINE: 'timeline',
  ADDRESS: 'address',
  UTILITY: 'utility',
  MOVING_DAY: 'moving-day',
};

export const REMINDER_CATEGORY_META = {
  [REMINDER_CATEGORIES.TIMELINE]: {
    key: REMINDER_CATEGORIES.TIMELINE,
    label: 'Moving Deadlines',
    color: colors.categories.packing,
    backgroundColor: colors.categories.packingSoft,
  },
  [REMINDER_CATEGORIES.ADDRESS]: {
    key: REMINDER_CATEGORIES.ADDRESS,
    label: 'Address Changes',
    color: colors.categories.essentials,
    backgroundColor: colors.categories.essentialsSoft,
  },
  [REMINDER_CATEGORIES.UTILITY]: {
    key: REMINDER_CATEGORIES.UTILITY,
    label: 'Utility Transfers',
    color: colors.categories.utilities,
    backgroundColor: colors.categories.utilitiesSoft,
  },
  [REMINDER_CATEGORIES.MOVING_DAY]: {
    key: REMINDER_CATEGORIES.MOVING_DAY,
    label: 'Moving-Day Tasks',
    color: colors.categories.movingDay,
    backgroundColor: colors.categories.movingDaySoft,
  },
};

export const DEFAULT_REMINDER_PREFS = {
  enabled: true,
  categories: {
    [REMINDER_CATEGORIES.TIMELINE]: true,
    [REMINDER_CATEGORIES.ADDRESS]: true,
    [REMINDER_CATEGORIES.UTILITY]: true,
    [REMINDER_CATEGORIES.MOVING_DAY]: true,
  },
  lastSyncedAt: null,
};

function getScheduledKey(user) {
  return `${SCHEDULED_KEY_PREFIX}${resolveUserKey(user)}`;
}

function getPrefsKey(user) {
  return `${PREFS_KEY_PREFIX}${resolveUserKey(user)}`;
}

let handlerConfigured = false;

/**
 * Configures foreground notification presentation behavior once on startup.
 */
export function configureNotificationHandler() {
  if (handlerConfigured) return;
  try {
    if (Platform.OS === 'web') return;
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    handlerConfigured = true;
  } catch {
    // Fail gracefully if native notification module is unavailable
  }
}

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'MovingMate Reminders',
      description:
        'Local reminders for moving deadlines, address changes, utilities, and moving-day tasks.',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 120, 200],
      lightColor: colors.primary,
    });
  } catch {
    // Ignore channel errors on older or unsupported environments
  }
}

/**
 * Checks current notification permission status without prompting.
 */
export async function getNotificationPermissionStatus() {
  if (Platform.OS === 'web') {
    return {
      supported: false,
      granted: false,
      status: 'unavailable',
      canAskAgain: false,
      message: 'Local notifications are available on iOS and Android devices.',
    };
  }

  try {
    const permissions = await Notifications.getPermissionsAsync();
    const granted = Boolean(permissions.granted);
    return {
      supported: true,
      granted,
      status: permissions.status || (granted ? 'granted' : 'undetermined'),
      canAskAgain: permissions.canAskAgain !== false,
      message: granted
        ? 'Notifications are enabled for your move reminders.'
        : 'Enable notifications to receive timely relocation alerts.',
    };
  } catch {
    return {
      supported: false,
      granted: false,
      status: 'error',
      canAskAgain: false,
      message: 'Notification service is currently unavailable on this device.',
    };
  }
}

/**
 * Requests local notification permissions and configures the Android channel.
 */
export async function requestNotificationPermissions() {
  if (Platform.OS === 'web') {
    return getNotificationPermissionStatus();
  }

  try {
    const existing = await Notifications.getPermissionsAsync();
    let finalStatus = existing;

    if (!existing.granted && existing.canAskAgain !== false) {
      finalStatus = await Notifications.requestPermissionsAsync();
    }

    const granted = Boolean(finalStatus.granted);
    if (granted) {
      await ensureAndroidChannel();
    }

    return {
      supported: true,
      granted,
      status: finalStatus.status || (granted ? 'granted' : 'denied'),
      canAskAgain: finalStatus.canAskAgain !== false,
      message: granted
        ? 'Notifications enabled! Your upcoming reminders are ready.'
        : finalStatus.canAskAgain === false
          ? 'Notifications are blocked in device settings. Enable them in Settings to get alerts.'
          : 'Permission was not granted. You can enable notifications anytime.',
    };
  } catch {
    return {
      supported: false,
      granted: false,
      status: 'error',
      canAskAgain: false,
      message: 'Unable to request notification permission on this device.',
    };
  }
}

function leadDaysFromReminderCode(code) {
  switch (code) {
    case '1d':
      return 1;
    case '3d':
      return 3;
    case '1w':
      return 7;
    case '2w':
      return 14;
    default:
      return null;
  }
}

function computeTriggerDate(dueIso, leadDays = 0, hour = 9, minute = 0) {
  const due = new Date(dueIso);
  if (Number.isNaN(due.getTime())) return null;
  const trigger = new Date(due);
  trigger.setDate(trigger.getDate() - leadDays);
  trigger.setHours(hour, minute, 0, 0);
  return trigger;
}

function parseTimeSlotToHourMinute(timeSlot = '') {
  const match = String(timeSlot || '').match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return { hour: 8, minute: 30 };
  let hour = parseInt(match[1], 10);
  const minute = parseInt(match[2], 10);
  const meridiem = (match[3] || '').toUpperCase();
  if (meridiem === 'PM' && hour < 12) hour += 12;
  if (meridiem === 'AM' && hour === 12) hour = 0;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return { hour: 8, minute: 30 };
  }
  return { hour, minute };
}

/**
 * Builds a unified sorted list of upcoming reminder descriptors across all
 * MovingMate modules.
 */
export function buildUpcomingReminders({
  tasks = [],
  addressItems = [],
  utilityItems = [],
  movingDayTasks = [],
  moveDate,
  prefs = DEFAULT_REMINDER_PREFS,
} = {}) {
  const now = Date.now();
  const enabledCategories = prefs?.categories || DEFAULT_REMINDER_PREFS.categories;
  const list = [];

  // 1. Moving timeline tasks (remind 1 day before due date at 9:00 AM)
  if (enabledCategories[REMINDER_CATEGORIES.TIMELINE]) {
    tasks
      .filter((t) => !t.completed && t.dueDate)
      .forEach((task) => {
        const triggerDate = computeTriggerDate(task.dueDate, 1, 9, 0);
        if (!triggerDate) return;
        list.push({
          key: `timeline_${task.id}`,
          category: REMINDER_CATEGORIES.TIMELINE,
          title: `Upcoming Task: ${task.title}`,
          body: task.description || 'Check your MovingMate timeline to stay on schedule.',
          dueDate: task.dueDate,
          triggerDate: triggerDate.toISOString(),
          isFuture: triggerDate.getTime() > now + 5000,
        });
      });
  }

  // 2. Address change reminders (respects each item's selected lead time)
  if (enabledCategories[REMINDER_CATEGORIES.ADDRESS]) {
    addressItems
      .filter(
        (item) =>
          item.status !== ADDRESS_STATUS.CONFIRMED &&
          item.reminder &&
          item.reminder !== 'none'
      )
      .forEach((item) => {
        const leadDays = leadDaysFromReminderCode(item.reminder);
        if (leadDays === null) return;
        const triggerDate = computeTriggerDate(item.deadline, leadDays, 9, 30);
        if (!triggerDate) return;
        list.push({
          key: `address_${item.id}`,
          category: REMINDER_CATEGORIES.ADDRESS,
          title: `Address Change: ${item.provider}`,
          body: `Deadline approaching — remember to update your address with ${item.provider}.`,
          dueDate: item.deadline,
          triggerDate: triggerDate.toISOString(),
          isFuture: triggerDate.getTime() > now + 5000,
        });
      });
  }

  // 3. Utility transfers (remind 2 days before transfer date at 10:00 AM)
  if (enabledCategories[REMINDER_CATEGORIES.UTILITY]) {
    utilityItems
      .filter((item) => item.status !== UTILITY_STATUS.COMPLETED)
      .forEach((item) => {
        const triggerDate = computeTriggerDate(item.transferDate, 2, 10, 0);
        if (!triggerDate) return;
        list.push({
          key: `utility_${item.id}`,
          category: REMINDER_CATEGORIES.UTILITY,
          title: `Utility Transfer: ${item.providerName}`,
          body: `Confirm disconnect/activation schedule for your ${item.type} service.`,
          dueDate: item.transferDate,
          triggerDate: triggerDate.toISOString(),
          isFuture: triggerDate.getTime() > now + 5000,
        });
      });
  }

  // 4. Moving-day tasks (remind on move day at parsed timeSlot, 30 min prior when possible)
  if (enabledCategories[REMINDER_CATEGORIES.MOVING_DAY]) {
    const baseMoveDate =
      moveDate && !Number.isNaN(new Date(moveDate).getTime())
        ? new Date(moveDate)
        : (() => {
            const d = new Date();
            d.setDate(d.getDate() + 28);
            return d;
          })();

    movingDayTasks
      .filter((task) => !task.completed)
      .forEach((task) => {
        const { hour, minute } = parseTimeSlotToHourMinute(task.timeSlot);
        const triggerDate = new Date(baseMoveDate);
        triggerDate.setHours(hour, minute, 0, 0);
        triggerDate.setMinutes(triggerDate.getMinutes() - 15);
        list.push({
          key: `mday_${task.id}`,
          category: REMINDER_CATEGORIES.MOVING_DAY,
          title: `Moving Day: ${task.title}`,
          body: task.assignedTo
            ? `Assigned to ${task.assignedTo}${task.timeSlot ? ` · ${task.timeSlot}` : ''}`
            : task.description || 'Moving-day task coming up soon.',
          dueDate: baseMoveDate.toISOString(),
          triggerDate: triggerDate.toISOString(),
          isFuture: triggerDate.getTime() > now + 5000,
        });
      });
  }

  return list.sort(
    (a, b) =>
      new Date(a.triggerDate).getTime() - new Date(b.triggerDate).getTime()
  );
}

export async function loadReminderPrefs(user) {
  try {
    const raw = await AsyncStorage.getItem(getPrefsKey(user));
    if (!raw) return DEFAULT_REMINDER_PREFS;
    const parsed = JSON.parse(raw);
    return {
      enabled:
        typeof parsed.enabled === 'boolean'
          ? parsed.enabled
          : DEFAULT_REMINDER_PREFS.enabled,
      categories: {
        ...DEFAULT_REMINDER_PREFS.categories,
        ...(parsed.categories || {}),
      },
      lastSyncedAt: parsed.lastSyncedAt || null,
    };
  } catch {
    return DEFAULT_REMINDER_PREFS;
  }
}

export async function saveReminderPrefs(user, prefs) {
  try {
    await AsyncStorage.setItem(getPrefsKey(user), JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}

export async function loadScheduledMap(user) {
  try {
    const raw = await AsyncStorage.getItem(getScheduledKey(user));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

async function saveScheduledMap(user, map) {
  try {
    await AsyncStorage.setItem(getScheduledKey(user), JSON.stringify(map));
  } catch {
    // Non-fatal
  }
}

/**
 * Cancels all previously scheduled notifications tracked for the current user.
 */
export async function cancelAllUserReminders(user) {
  const existingMap = await loadScheduledMap(user);
  const notificationIds = Object.values(existingMap).filter(Boolean);

  if (Platform.OS !== 'web') {
    await Promise.all(
      notificationIds.map((id) =>
        Notifications.cancelScheduledNotificationAsync(id).catch(() => {})
      )
    );
  }

  await saveScheduledMap(user, {});
  return { ok: true, cancelledCount: notificationIds.length };
}

/**
 * Safely cancels outdated reminders and schedules all future upcoming reminders
 * using `expo-notifications`.
 */
export async function syncScheduledReminders(user, upcomingReminders = []) {
  const permission = await requestNotificationPermissions();
  if (!permission.granted) {
    return {
      ok: false,
      permission,
      scheduledCount: 0,
      skippedCount: upcomingReminders.length,
      scheduledMap: {},
      error: permission.message,
    };
  }

  await cancelAllUserReminders(user);

  const nextMap = {};
  let scheduledCount = 0;
  let skippedCount = 0;
  const now = Date.now();

  for (const reminder of upcomingReminders) {
    const triggerDate = new Date(reminder.triggerDate);
    if (
      Number.isNaN(triggerDate.getTime()) ||
      triggerDate.getTime() <= now + 5000
    ) {
      skippedCount += 1;
      continue;
    }

    try {
      const id = await Notifications.scheduleNotificationAsync({
        content: {
          title: reminder.title,
          body: reminder.body,
          sound: true,
          data: {
            reminderKey: reminder.key,
            category: reminder.category,
          },
          ...(Platform.OS === 'android'
            ? { channelId: ANDROID_CHANNEL_ID }
            : {}),
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes?.DATE || 'date',
          date: triggerDate,
        },
      });

      if (id) {
        nextMap[reminder.key] = id;
        scheduledCount += 1;
      } else {
        skippedCount += 1;
      }
    } catch {
      skippedCount += 1;
    }
  }

  await saveScheduledMap(user, nextMap);

  return {
    ok: true,
    permission,
    scheduledCount,
    skippedCount,
    scheduledMap: nextMap,
    error: null,
  };
}

/**
 * Schedules a brief local preview notification to verify device alerts work.
 */
export async function sendTestNotification() {
  const permission = await requestNotificationPermissions();
  if (!permission.granted) {
    return { ok: false, error: permission.message };
  }

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'MovingMate Reminder Preview',
        body: 'Notifications are working! We will alert you before your upcoming moving deadlines.',
        sound: true,
        ...(Platform.OS === 'android' ? { channelId: ANDROID_CHANNEL_ID } : {}),
      },
      trigger: {
        type:
          Notifications.SchedulableTriggerInputTypes?.TIME_INTERVAL ||
          'timeInterval',
        seconds: 2,
      },
    });
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: 'Could not schedule a test notification on this device.',
    };
  }
}

export default {
  REMINDER_CATEGORIES,
  REMINDER_CATEGORY_META,
  DEFAULT_REMINDER_PREFS,
  configureNotificationHandler,
  getNotificationPermissionStatus,
  requestNotificationPermissions,
  buildUpcomingReminders,
  loadReminderPrefs,
  saveReminderPrefs,
  loadScheduledMap,
  cancelAllUserReminders,
  syncScheduledReminders,
  sendTestNotification,
};
