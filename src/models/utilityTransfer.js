/**
 * MovingMate — Utility Transfer Data Model
 *
 * Utility transfer shape:
 * {
 *   id: string,
 *   type: 'electricity' | 'water' | 'gas' | 'internet' | 'other',
 *   providerName: string,
 *   accountNumber: string,
 *   contactPhone: string,
 *   oldAddress: string,
 *   newAddress: string,
 *   transferDate: string, // ISO timestamp
 *   status: 'not-started' | 'scheduled' | 'completed',
 *   completed: boolean,
 *   notes: string,
 *   createdAt: string,
 *   updatedAt: string,
 * }
 */

import theme from '../theme/theme';

const { colors } = theme;

export const UTILITY_TYPES = {
  ELECTRICITY: 'electricity',
  WATER: 'water',
  GAS: 'gas',
  INTERNET: 'internet',
  OTHER: 'other',
};

export const UTILITY_TYPE_META = {
  [UTILITY_TYPES.ELECTRICITY]: {
    key: UTILITY_TYPES.ELECTRICITY,
    label: 'Electricity',
    color: colors.categories.utilities,
    backgroundColor: colors.categories.utilitiesSoft,
  },
  [UTILITY_TYPES.WATER]: {
    key: UTILITY_TYPES.WATER,
    label: 'Water',
    color: colors.info,
    backgroundColor: colors.infoSoft,
  },
  [UTILITY_TYPES.GAS]: {
    key: UTILITY_TYPES.GAS,
    label: 'Gas',
    color: colors.categories.essentials,
    backgroundColor: colors.categories.essentialsSoft,
  },
  [UTILITY_TYPES.INTERNET]: {
    key: UTILITY_TYPES.INTERNET,
    label: 'Internet',
    color: colors.categories.movingDay,
    backgroundColor: colors.categories.movingDaySoft,
  },
  [UTILITY_TYPES.OTHER]: {
    key: UTILITY_TYPES.OTHER,
    label: 'Other',
    color: colors.categories.documents,
    backgroundColor: colors.categories.documentsSoft,
  },
};

export const UTILITY_TYPE_LIST = Object.values(UTILITY_TYPE_META);

export const UTILITY_STATUS = {
  NOT_STARTED: 'not-started',
  SCHEDULED: 'scheduled',
  COMPLETED: 'completed',
};

export const UTILITY_STATUS_META = {
  [UTILITY_STATUS.NOT_STARTED]: {
    key: UTILITY_STATUS.NOT_STARTED,
    label: 'Pending',
    color: colors.warning,
    backgroundColor: colors.warningSoft,
  },
  [UTILITY_STATUS.SCHEDULED]: {
    key: UTILITY_STATUS.SCHEDULED,
    label: 'Scheduled',
    color: colors.info,
    backgroundColor: colors.infoSoft,
  },
  [UTILITY_STATUS.COMPLETED]: {
    key: UTILITY_STATUS.COMPLETED,
    label: 'Completed',
    color: colors.success,
    backgroundColor: colors.successSoft,
  },
};

export const UTILITY_STATUS_LIST = Object.values(UTILITY_STATUS_META);

const VALID_TYPES = new Set(Object.values(UTILITY_TYPES));
const VALID_STATUSES = new Set(Object.values(UTILITY_STATUS));

export function getUtilityTypeMeta(type) {
  return UTILITY_TYPE_META[type] || UTILITY_TYPE_META[UTILITY_TYPES.OTHER];
}

export function getUtilityStatusMeta(status) {
  return (
    UTILITY_STATUS_META[status] ||
    UTILITY_STATUS_META[UTILITY_STATUS.NOT_STARTED]
  );
}

export function getNextUtilityStatus(currentStatus) {
  if (currentStatus === UTILITY_STATUS.NOT_STARTED) {
    return UTILITY_STATUS.SCHEDULED;
  }
  if (currentStatus === UTILITY_STATUS.SCHEDULED) {
    return UTILITY_STATUS.COMPLETED;
  }
  return UTILITY_STATUS.NOT_STARTED;
}

export function generateUtilityId() {
  return `util_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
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

export function createUtilityTransfer({
  id,
  type = UTILITY_TYPES.ELECTRICITY,
  providerName = '',
  accountNumber = '',
  contactPhone = '',
  oldAddress = '',
  newAddress = '',
  transferDate,
  status = UTILITY_STATUS.NOT_STARTED,
  completed,
  notes = '',
  createdAt,
  updatedAt,
} = {}) {
  const nowIso = new Date().toISOString();
  const safeStatus = VALID_STATUSES.has(status)
    ? status
    : completed
      ? UTILITY_STATUS.COMPLETED
      : UTILITY_STATUS.NOT_STARTED;

  return {
    id: id || generateUtilityId(),
    type: VALID_TYPES.has(type) ? type : UTILITY_TYPES.OTHER,
    providerName: String(providerName).trim(),
    accountNumber: String(accountNumber || '').trim(),
    contactPhone: String(contactPhone || '').trim(),
    oldAddress: String(oldAddress || '').trim(),
    newAddress: String(newAddress || '').trim(),
    transferDate: toIsoDate(transferDate),
    status: safeStatus,
    completed: safeStatus === UTILITY_STATUS.COMPLETED,
    notes: String(notes || '').trim(),
    createdAt: createdAt || nowIso,
    updatedAt: updatedAt || nowIso,
  };
}

export function updateUtilityTransfer(item, updates = {}) {
  const nextStatus =
    updates.status && VALID_STATUSES.has(updates.status)
      ? updates.status
      : typeof updates.completed === 'boolean'
        ? updates.completed
          ? UTILITY_STATUS.COMPLETED
          : UTILITY_STATUS.NOT_STARTED
        : item.status;

  return {
    ...item,
    type:
      updates.type && VALID_TYPES.has(updates.type) ? updates.type : item.type,
    providerName:
      typeof updates.providerName === 'string' && updates.providerName.trim()
        ? updates.providerName.trim()
        : item.providerName,
    accountNumber:
      typeof updates.accountNumber === 'string'
        ? updates.accountNumber.trim()
        : item.accountNumber,
    contactPhone:
      typeof updates.contactPhone === 'string'
        ? updates.contactPhone.trim()
        : item.contactPhone,
    oldAddress:
      typeof updates.oldAddress === 'string'
        ? updates.oldAddress.trim()
        : item.oldAddress,
    newAddress:
      typeof updates.newAddress === 'string'
        ? updates.newAddress.trim()
        : item.newAddress,
    transferDate: (() => {
      if (!updates.transferDate) return item.transferDate;
      const parsed = new Date(updates.transferDate);
      return Number.isNaN(parsed.getTime())
        ? item.transferDate
        : toIsoDate(updates.transferDate);
    })(),
    status: nextStatus,
    completed: nextStatus === UTILITY_STATUS.COMPLETED,
    notes:
      typeof updates.notes === 'string' ? updates.notes.trim() : item.notes,
    updatedAt: new Date().toISOString(),
  };
}

export function toggleUtilityCompleted(item) {
  const nextStatus = item.completed
    ? UTILITY_STATUS.NOT_STARTED
    : UTILITY_STATUS.COMPLETED;
  return updateUtilityTransfer(item, { status: nextStatus });
}

export function isValidUtilityTransfer(item) {
  if (!item || typeof item !== 'object') return false;
  return (
    typeof item.id === 'string' &&
    item.id.length > 0 &&
    VALID_TYPES.has(item.type) &&
    typeof item.providerName === 'string' &&
    item.providerName.trim().length > 0 &&
    VALID_STATUSES.has(item.status) &&
    typeof item.transferDate === 'string' &&
    !Number.isNaN(new Date(item.transferDate).getTime())
  );
}

export function getUtilityStats(items = []) {
  const total = items.length;
  const completed = items.filter(
    (i) => i.status === UTILITY_STATUS.COMPLETED
  ).length;
  const scheduled = items.filter(
    (i) => i.status === UTILITY_STATUS.SCHEDULED
  ).length;
  const pending = items.filter(
    (i) => i.status === UTILITY_STATUS.NOT_STARTED
  ).length;
  const progress = total > 0 ? completed / total : 0;

  return {
    total,
    completed,
    scheduled,
    pending,
    progress,
    percent: Math.round(progress * 100),
  };
}

export const SAMPLE_UTILITY_TRANSFERS = [
  createUtilityTransfer({
    id: 'util_1',
    type: UTILITY_TYPES.ELECTRICITY,
    providerName: 'Metro Grid Power',
    accountNumber: 'EL-849201',
    contactPhone: '1-800-555-0192',
    oldAddress: 'Current Residence',
    newAddress: 'New Home Address',
    transferDate: offsetDaysIso(27),
    status: UTILITY_STATUS.SCHEDULED,
    notes: 'Disconnect old meter at 5 PM after final walk-through.',
  }),
  createUtilityTransfer({
    id: 'util_2',
    type: UTILITY_TYPES.WATER,
    providerName: 'City Water & Sewer',
    accountNumber: 'WT-33108',
    contactPhone: '1-800-555-0144',
    oldAddress: 'Current Residence',
    newAddress: 'New Home Address',
    transferDate: offsetDaysIso(28),
    status: UTILITY_STATUS.NOT_STARTED,
    notes: 'Submit final meter photo on moving day.',
  }),
  createUtilityTransfer({
    id: 'util_3',
    type: UTILITY_TYPES.GAS,
    providerName: 'ClearFlame Natural Gas',
    accountNumber: 'GS-77214',
    contactPhone: '1-800-555-0188',
    oldAddress: 'Current Residence',
    newAddress: 'New Home Address',
    transferDate: offsetDaysIso(26),
    status: UTILITY_STATUS.NOT_STARTED,
    notes: 'Schedule pilot-light safety inspection at new house.',
  }),
  createUtilityTransfer({
    id: 'util_4',
    type: UTILITY_TYPES.INTERNET,
    providerName: 'FiberWave Broadband',
    accountNumber: 'FW-904512',
    contactPhone: '1-800-555-0123',
    oldAddress: 'Current Residence',
    newAddress: 'New Home Address',
    transferDate: offsetDaysIso(29),
    status: UTILITY_STATUS.COMPLETED,
    notes: 'Router transfer approved — technician slot confirmed 10 AM–12 PM.',
  }),
  createUtilityTransfer({
    id: 'util_5',
    type: UTILITY_TYPES.OTHER,
    providerName: 'Waste & Recycling Collection',
    accountNumber: 'RC-4402',
    contactPhone: '1-800-555-0167',
    oldAddress: 'Current Residence',
    newAddress: 'New Home Address',
    transferDate: offsetDaysIso(31),
    status: UTILITY_STATUS.NOT_STARTED,
    notes: 'Check pickup schedule days for the new neighborhood.',
  }),
];

export default {
  UTILITY_TYPES,
  UTILITY_TYPE_META,
  UTILITY_TYPE_LIST,
  UTILITY_STATUS,
  UTILITY_STATUS_META,
  UTILITY_STATUS_LIST,
  getUtilityTypeMeta,
  getUtilityStatusMeta,
  getNextUtilityStatus,
  generateUtilityId,
  createUtilityTransfer,
  updateUtilityTransfer,
  toggleUtilityCompleted,
  isValidUtilityTransfer,
  getUtilityStats,
  SAMPLE_UTILITY_TRANSFERS,
};
