/**
 * MovingMate — Address Change Reminders Data Model
 *
 * Entry shape:
 * {
 *   id: string,
 *   provider: string,          // Service or provider name
 *   category: 'postal' | 'banks' | 'workplaces' | 'subscriptions',
 *   status: 'not-started' | 'submitted' | 'confirmed',
 *   deadline: string,          // ISO date string
 *   reminder: 'none' | '1d' | '3d' | '1w' | '2w',
 *   notes: string,             // Optional reference / account note
 *   createdAt: string,
 *   updatedAt: string,
 * }
 */

import theme from '../theme/theme';

const { colors } = theme;

export const ADDRESS_CATEGORIES = {
  POSTAL: 'postal',
  BANKS: 'banks',
  WORKPLACES: 'workplaces',
  SUBSCRIPTIONS: 'subscriptions',
};

export const ADDRESS_CATEGORY_META = {
  [ADDRESS_CATEGORIES.POSTAL]: {
    key: ADDRESS_CATEGORIES.POSTAL,
    label: 'Postal Services',
    shortLabel: 'Postal',
    color: colors.categories.packing,
    backgroundColor: colors.categories.packingSoft,
  },
  [ADDRESS_CATEGORIES.BANKS]: {
    key: ADDRESS_CATEGORIES.BANKS,
    label: 'Banks',
    shortLabel: 'Banks',
    color: colors.categories.movingDay,
    backgroundColor: colors.categories.movingDaySoft,
  },
  [ADDRESS_CATEGORIES.WORKPLACES]: {
    key: ADDRESS_CATEGORIES.WORKPLACES,
    label: 'Workplaces',
    shortLabel: 'Work',
    color: colors.categories.documents,
    backgroundColor: colors.categories.documentsSoft,
  },
  [ADDRESS_CATEGORIES.SUBSCRIPTIONS]: {
    key: ADDRESS_CATEGORIES.SUBSCRIPTIONS,
    label: 'Subscriptions',
    shortLabel: 'Subs',
    color: colors.categories.essentials,
    backgroundColor: colors.categories.essentialsSoft,
  },
};

export const ADDRESS_CATEGORY_LIST = Object.values(ADDRESS_CATEGORY_META);

export const ADDRESS_STATUS = {
  NOT_STARTED: 'not-started',
  SUBMITTED: 'submitted',
  CONFIRMED: 'confirmed',
};

export const ADDRESS_STATUS_META = {
  [ADDRESS_STATUS.NOT_STARTED]: {
    key: ADDRESS_STATUS.NOT_STARTED,
    label: 'Pending',
    color: colors.warning,
    backgroundColor: colors.warningSoft,
  },
  [ADDRESS_STATUS.SUBMITTED]: {
    key: ADDRESS_STATUS.SUBMITTED,
    label: 'Submitted',
    color: colors.info,
    backgroundColor: colors.infoSoft,
  },
  [ADDRESS_STATUS.CONFIRMED]: {
    key: ADDRESS_STATUS.CONFIRMED,
    label: 'Confirmed',
    color: colors.success,
    backgroundColor: colors.successSoft,
  },
};

export const ADDRESS_STATUS_LIST = Object.values(ADDRESS_STATUS_META);

export const REMINDER_OPTIONS = [
  { key: 'none', label: 'No reminder', shortLabel: 'Off' },
  { key: '1d', label: '1 day before', shortLabel: '1d before' },
  { key: '3d', label: '3 days before', shortLabel: '3d before' },
  { key: '1w', label: '1 week before', shortLabel: '1w before' },
  { key: '2w', label: '2 weeks before', shortLabel: '2w before' },
];

const VALID_CATEGORIES = new Set(Object.values(ADDRESS_CATEGORIES));
const VALID_STATUSES = new Set(Object.values(ADDRESS_STATUS));
const VALID_REMINDERS = new Set(REMINDER_OPTIONS.map((r) => r.key));

export function getAddressCategoryMeta(category) {
  return (
    ADDRESS_CATEGORY_META[category] ||
    ADDRESS_CATEGORY_META[ADDRESS_CATEGORIES.POSTAL]
  );
}

export function getAddressStatusMeta(status) {
  return (
    ADDRESS_STATUS_META[status] ||
    ADDRESS_STATUS_META[ADDRESS_STATUS.NOT_STARTED]
  );
}

export function getReminderMeta(reminder) {
  return (
    REMINDER_OPTIONS.find((opt) => opt.key === reminder) || REMINDER_OPTIONS[0]
  );
}

export function getNextStatus(currentStatus) {
  if (currentStatus === ADDRESS_STATUS.NOT_STARTED) {
    return ADDRESS_STATUS.SUBMITTED;
  }
  if (currentStatus === ADDRESS_STATUS.SUBMITTED) {
    return ADDRESS_STATUS.CONFIRMED;
  }
  return ADDRESS_STATUS.NOT_STARTED;
}

export function generateAddressChangeId() {
  return `addr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function toIsoDate(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return new Date().toISOString();
  date.setHours(9, 0, 0, 0);
  return date.toISOString();
}

function offsetDaysIso(offsetDays) {
  const date = new Date();
  date.setHours(9, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString();
}

export function createAddressChange({
  id,
  provider = '',
  category = ADDRESS_CATEGORIES.POSTAL,
  status = ADDRESS_STATUS.NOT_STARTED,
  deadline,
  reminder = '3d',
  notes = '',
  createdAt,
  updatedAt,
} = {}) {
  const nowIso = new Date().toISOString();
  return {
    id: id || generateAddressChangeId(),
    provider: String(provider).trim(),
    category: VALID_CATEGORIES.has(category)
      ? category
      : ADDRESS_CATEGORIES.POSTAL,
    status: VALID_STATUSES.has(status) ? status : ADDRESS_STATUS.NOT_STARTED,
    deadline: toIsoDate(deadline),
    reminder: VALID_REMINDERS.has(reminder) ? reminder : '3d',
    notes: String(notes || '').trim(),
    createdAt: createdAt || nowIso,
    updatedAt: updatedAt || nowIso,
  };
}

export function updateAddressChange(item, updates = {}) {
  return {
    ...item,
    provider:
      typeof updates.provider === 'string' && updates.provider.trim()
        ? updates.provider.trim()
        : item.provider,
    category:
      updates.category && VALID_CATEGORIES.has(updates.category)
        ? updates.category
        : item.category,
    status:
      updates.status && VALID_STATUSES.has(updates.status)
        ? updates.status
        : item.status,
    deadline: (() => {
      if (!updates.deadline) return item.deadline;
      const parsed = new Date(updates.deadline);
      return Number.isNaN(parsed.getTime())
        ? item.deadline
        : toIsoDate(updates.deadline);
    })(),
    reminder:
      updates.reminder && VALID_REMINDERS.has(updates.reminder)
        ? updates.reminder
        : item.reminder,
    notes:
      typeof updates.notes === 'string' ? updates.notes.trim() : item.notes,
    updatedAt: new Date().toISOString(),
  };
}

export function isValidAddressChange(item) {
  if (!item || typeof item !== 'object') return false;
  return (
    typeof item.id === 'string' &&
    item.id.length > 0 &&
    typeof item.provider === 'string' &&
    item.provider.trim().length > 0 &&
    VALID_CATEGORIES.has(item.category) &&
    VALID_STATUSES.has(item.status) &&
    typeof item.deadline === 'string' &&
    !Number.isNaN(new Date(item.deadline).getTime())
  );
}

export function getAddressStats(items = []) {
  const total = items.length;
  const confirmed = items.filter(
    (i) => i.status === ADDRESS_STATUS.CONFIRMED
  ).length;
  const submitted = items.filter(
    (i) => i.status === ADDRESS_STATUS.SUBMITTED
  ).length;
  const pending = items.filter(
    (i) => i.status === ADDRESS_STATUS.NOT_STARTED
  ).length;
  const remindersOn = items.filter((i) => i.reminder && i.reminder !== 'none').length;
  const progress = total > 0 ? confirmed / total : 0;

  return {
    total,
    confirmed,
    submitted,
    pending,
    remindersOn,
    progress,
    percent: Math.round(progress * 100),
  };
}

export const DEFAULT_ADDRESS_DETAILS = {
  oldAddress: '',
  newAddress: '',
  effectiveDate: offsetDaysIso(28),
};

export const SAMPLE_ADDRESS_CHANGES = [
  createAddressChange({
    id: 'addr_1',
    provider: 'National Postal Mail Forwarding',
    category: ADDRESS_CATEGORIES.POSTAL,
    status: ADDRESS_STATUS.SUBMITTED,
    deadline: offsetDaysIso(10),
    reminder: '1w',
    notes: 'Set up 12-month mail redirection starting move day.',
  }),
  createAddressChange({
    id: 'addr_2',
    provider: 'Primary Bank & Credit Cards',
    category: ADDRESS_CATEGORIES.BANKS,
    status: ADDRESS_STATUS.NOT_STARTED,
    deadline: offsetDaysIso(14),
    reminder: '3d',
    notes: 'Update billing address and request new checks if needed.',
  }),
  createAddressChange({
    id: 'addr_3',
    provider: 'Auto & Home Insurance',
    category: ADDRESS_CATEGORIES.BANKS,
    status: ADDRESS_STATUS.CONFIRMED,
    deadline: offsetDaysIso(7),
    reminder: 'none',
    notes: 'New policy effective on move-in date.',
  }),
  createAddressChange({
    id: 'addr_4',
    provider: 'Employer HR & Payroll',
    category: ADDRESS_CATEGORIES.WORKPLACES,
    status: ADDRESS_STATUS.NOT_STARTED,
    deadline: offsetDaysIso(18),
    reminder: '1w',
    notes: 'Update tax withholding, emergency contact, and W-2/payslip address.',
  }),
  createAddressChange({
    id: 'addr_5',
    provider: 'Government ID & Vehicle Registry',
    category: ADDRESS_CATEGORIES.WORKPLACES,
    status: ADDRESS_STATUS.NOT_STARTED,
    deadline: offsetDaysIso(30),
    reminder: '2w',
    notes: 'Check local residency deadline after moving in.',
  }),
  createAddressChange({
    id: 'addr_6',
    provider: 'Streaming & Delivery Subscriptions',
    category: ADDRESS_CATEGORIES.SUBSCRIPTIONS,
    status: ADDRESS_STATUS.NOT_STARTED,
    deadline: offsetDaysIso(21),
    reminder: '3d',
    notes: 'Update shipping address on shopping apps and recurring boxes.',
  }),
  createAddressChange({
    id: 'addr_7',
    provider: 'Internet & Mobile Plan',
    category: ADDRESS_CATEGORIES.SUBSCRIPTIONS,
    status: ADDRESS_STATUS.SUBMITTED,
    deadline: offsetDaysIso(12),
    reminder: '1d',
    notes: 'Confirm router transfer and billing address.',
  }),
];

export default {
  ADDRESS_CATEGORIES,
  ADDRESS_CATEGORY_META,
  ADDRESS_CATEGORY_LIST,
  ADDRESS_STATUS,
  ADDRESS_STATUS_META,
  ADDRESS_STATUS_LIST,
  REMINDER_OPTIONS,
  getAddressCategoryMeta,
  getAddressStatusMeta,
  getReminderMeta,
  getNextStatus,
  generateAddressChangeId,
  createAddressChange,
  updateAddressChange,
  isValidAddressChange,
  getAddressStats,
  DEFAULT_ADDRESS_DETAILS,
  SAMPLE_ADDRESS_CHANGES,
};
