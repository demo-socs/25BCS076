/**
 * MovingMate — Moving-Day Task Data Model
 *
 * Task shape:
 * {
 *   id: string,
 *   title: string,
 *   description: string,
 *   category: 'loading' | 'transportation' | 'movers' | 'key-collection' | 'cleaning' | 'final-inspection',
 *   priority: 'low' | 'medium' | 'high',
 *   assignedTo: string,
 *   timeSlot: string,      // e.g. '09:00 AM'
 *   completed: boolean,
 *   createdAt: string,
 *   updatedAt: string,
 * }
 */

import { TASK_PRIORITIES } from './movingTask';
import theme from '../theme/theme';

const { colors } = theme;

export const MOVING_DAY_CATEGORIES = {
  LOADING: 'loading',
  TRANSPORTATION: 'transportation',
  MOVERS: 'movers',
  KEY_COLLECTION: 'key-collection',
  CLEANING: 'cleaning',
  FINAL_INSPECTION: 'final-inspection',
};

export const MOVING_DAY_CATEGORY_META = {
  [MOVING_DAY_CATEGORIES.LOADING]: {
    key: MOVING_DAY_CATEGORIES.LOADING,
    label: 'Loading',
    color: colors.categories.essentials,
    backgroundColor: colors.categories.essentialsSoft,
  },
  [MOVING_DAY_CATEGORIES.TRANSPORTATION]: {
    key: MOVING_DAY_CATEGORIES.TRANSPORTATION,
    label: 'Transportation',
    color: colors.categories.packing,
    backgroundColor: colors.categories.packingSoft,
  },
  [MOVING_DAY_CATEGORIES.MOVERS]: {
    key: MOVING_DAY_CATEGORIES.MOVERS,
    label: 'Movers',
    color: colors.categories.movingDay,
    backgroundColor: colors.categories.movingDaySoft,
  },
  [MOVING_DAY_CATEGORIES.KEY_COLLECTION]: {
    key: MOVING_DAY_CATEGORIES.KEY_COLLECTION,
    label: 'Key Collection',
    color: colors.categories.utilities,
    backgroundColor: colors.categories.utilitiesSoft,
  },
  [MOVING_DAY_CATEGORIES.CLEANING]: {
    key: MOVING_DAY_CATEGORIES.CLEANING,
    label: 'Cleaning',
    color: colors.info,
    backgroundColor: colors.infoSoft,
  },
  [MOVING_DAY_CATEGORIES.FINAL_INSPECTION]: {
    key: MOVING_DAY_CATEGORIES.FINAL_INSPECTION,
    label: 'Final Inspection',
    color: colors.categories.documents,
    backgroundColor: colors.categories.documentsSoft,
  },
};

export const MOVING_DAY_CATEGORY_LIST = Object.values(MOVING_DAY_CATEGORY_META);

export const SUGGESTED_MEMBERS = ['Me', 'Partner', 'Family', 'Movers Crew'];

const VALID_CATEGORIES = new Set(Object.values(MOVING_DAY_CATEGORIES));
const VALID_PRIORITIES = new Set(Object.values(TASK_PRIORITIES));

export function getMovingDayCategoryMeta(category) {
  return (
    MOVING_DAY_CATEGORY_META[category] ||
    MOVING_DAY_CATEGORY_META[MOVING_DAY_CATEGORIES.LOADING]
  );
}

export function generateMovingDayTaskId() {
  return `mday_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createMovingDayTask({
  id,
  title = '',
  description = '',
  category = MOVING_DAY_CATEGORIES.LOADING,
  priority = TASK_PRIORITIES.MEDIUM,
  assignedTo = 'Me',
  timeSlot = '',
  completed = false,
  createdAt,
  updatedAt,
} = {}) {
  const nowIso = new Date().toISOString();
  return {
    id: id || generateMovingDayTaskId(),
    title: String(title).trim(),
    description: String(description || '').trim(),
    category: VALID_CATEGORIES.has(category)
      ? category
      : MOVING_DAY_CATEGORIES.LOADING,
    priority: VALID_PRIORITIES.has(priority)
      ? priority
      : TASK_PRIORITIES.MEDIUM,
    assignedTo: String(assignedTo || 'Unassigned').trim() || 'Unassigned',
    timeSlot: String(timeSlot || '').trim(),
    completed: Boolean(completed),
    createdAt: createdAt || nowIso,
    updatedAt: updatedAt || nowIso,
  };
}

export function updateMovingDayTask(task, updates = {}) {
  return {
    ...task,
    title:
      typeof updates.title === 'string' && updates.title.trim()
        ? updates.title.trim()
        : task.title,
    description:
      typeof updates.description === 'string'
        ? updates.description.trim()
        : task.description,
    category:
      updates.category && VALID_CATEGORIES.has(updates.category)
        ? updates.category
        : task.category,
    priority:
      updates.priority && VALID_PRIORITIES.has(updates.priority)
        ? updates.priority
        : task.priority,
    assignedTo:
      typeof updates.assignedTo === 'string'
        ? updates.assignedTo.trim() || 'Unassigned'
        : task.assignedTo,
    timeSlot:
      typeof updates.timeSlot === 'string'
        ? updates.timeSlot.trim()
        : task.timeSlot,
    completed:
      typeof updates.completed === 'boolean'
        ? updates.completed
        : task.completed,
    updatedAt: new Date().toISOString(),
  };
}

export function toggleMovingDayTask(task) {
  return updateMovingDayTask(task, { completed: !task.completed });
}

export function isValidMovingDayTask(task) {
  if (!task || typeof task !== 'object') return false;
  return (
    typeof task.id === 'string' &&
    task.id.length > 0 &&
    typeof task.title === 'string' &&
    task.title.trim().length > 0 &&
    VALID_CATEGORIES.has(task.category) &&
    VALID_PRIORITIES.has(task.priority) &&
    typeof task.completed === 'boolean'
  );
}

export function getMovingDayStats(tasks = []) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const pending = total - completed;
  const highPriorityPending = tasks.filter(
    (t) => !t.completed && t.priority === TASK_PRIORITIES.HIGH
  ).length;
  const progress = total > 0 ? completed / total : 0;

  const byCategory = Object.values(MOVING_DAY_CATEGORIES).reduce((acc, key) => {
    const items = tasks.filter((t) => t.category === key);
    acc[key] = {
      total: items.length,
      completed: items.filter((t) => t.completed).length,
    };
    return acc;
  }, {});

  return {
    total,
    completed,
    pending,
    highPriorityPending,
    progress,
    percent: Math.round(progress * 100),
    byCategory,
  };
}

export const SAMPLE_MOVING_DAY_TASKS = [
  createMovingDayTask({
    id: 'mday_1',
    title: 'Confirm movers arrival & walk-through',
    description: 'Greet the moving crew, point out fragile boxes, and confirm the inventory sheet.',
    category: MOVING_DAY_CATEGORIES.MOVERS,
    priority: TASK_PRIORITIES.HIGH,
    assignedTo: 'Me',
    timeSlot: '08:00 AM',
    completed: false,
  }),
  createMovingDayTask({
    id: 'mday_2',
    title: 'Load heavy furniture & labeled boxes',
    description: 'Protect floors and doorways, load heavy items first, and secure straps tightly.',
    category: MOVING_DAY_CATEGORIES.LOADING,
    priority: TASK_PRIORITIES.HIGH,
    assignedTo: 'Movers Crew',
    timeSlot: '08:45 AM',
    completed: false,
  }),
  createMovingDayTask({
    id: 'mday_3',
    title: 'Keep essentials bag in personal car',
    description: 'Load medications, chargers, snacks, documents, and bedding separately.',
    category: MOVING_DAY_CATEGORIES.TRANSPORTATION,
    priority: TASK_PRIORITIES.HIGH,
    assignedTo: 'Partner',
    timeSlot: '10:00 AM',
    completed: false,
  }),
  createMovingDayTask({
    id: 'mday_4',
    title: 'Confirm truck route & parking access',
    description: 'Share gate codes and reserve curbside or loading-dock space at the new home.',
    category: MOVING_DAY_CATEGORIES.TRANSPORTATION,
    priority: TASK_PRIORITIES.MEDIUM,
    assignedTo: 'Me',
    timeSlot: '11:00 AM',
    completed: false,
  }),
  createMovingDayTask({
    id: 'mday_5',
    title: 'Collect new home keys & garage remotes',
    description: 'Meet landlord or agent, test every key/lock, and collect mailbox codes.',
    category: MOVING_DAY_CATEGORIES.KEY_COLLECTION,
    priority: TASK_PRIORITIES.HIGH,
    assignedTo: 'Partner',
    timeSlot: '12:00 PM',
    completed: false,
  }),
  createMovingDayTask({
    id: 'mday_6',
    title: 'Clean kitchen, bathrooms & sweep floors',
    description: 'Wipe counters, empty fridge, clear trash bags, and vacuum all bedrooms.',
    category: MOVING_DAY_CATEGORIES.CLEANING,
    priority: TASK_PRIORITIES.MEDIUM,
    assignedTo: 'Family',
    timeSlot: '01:30 PM',
    completed: false,
  }),
  createMovingDayTask({
    id: 'mday_7',
    title: 'Final inspection & meter photos',
    description: 'Check every cabinet, closet, and window; photograph utility meters and lock up.',
    category: MOVING_DAY_CATEGORIES.FINAL_INSPECTION,
    priority: TASK_PRIORITIES.HIGH,
    assignedTo: 'Me',
    timeSlot: '03:00 PM',
    completed: false,
  }),
  createMovingDayTask({
    id: 'mday_8',
    title: 'Settle movers tip & sign delivery receipt',
    description: 'Verify all numbered boxes arrived safely before signing the bill of lading.',
    category: MOVING_DAY_CATEGORIES.MOVERS,
    priority: TASK_PRIORITIES.LOW,
    assignedTo: 'Me',
    timeSlot: '04:30 PM',
    completed: false,
  }),
];

export default {
  MOVING_DAY_CATEGORIES,
  MOVING_DAY_CATEGORY_META,
  MOVING_DAY_CATEGORY_LIST,
  SUGGESTED_MEMBERS,
  getMovingDayCategoryMeta,
  generateMovingDayTaskId,
  createMovingDayTask,
  updateMovingDayTask,
  toggleMovingDayTask,
  isValidMovingDayTask,
  getMovingDayStats,
  SAMPLE_MOVING_DAY_TASKS,
};
