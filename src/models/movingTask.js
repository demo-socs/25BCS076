/**
 * MovingMate — Moving Task Data Model & Sample Timeline Tasks
 *
 * Task shape:
 * {
 *   id: string,
 *   title: string,
 *   description: string,
 *   category: 'pre-move' | 'moving-day' | 'post-move',
 *   dueDate: string,          // ISO timestamp (YYYY-MM-DDTHH:mm:ss.sssZ)
 *   completed: boolean,
 *   status: 'pending' | 'completed',
 *   createdAt: string,        // ISO timestamp
 *   updatedAt: string,        // ISO timestamp
 *   completedAt: string|null, // ISO timestamp when marked completed
 * }
 */

import theme from '../theme/theme';

const { colors } = theme;

export const TASK_CATEGORIES = {
  PRE_MOVE: 'pre-move',
  MOVING_DAY: 'moving-day',
  POST_MOVE: 'post-move',
};

export const TASK_STATUS = {
  PENDING: 'pending',
  COMPLETED: 'completed',
};

export const TASK_PRIORITIES = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
};

export const TASK_PRIORITY_META = {
  [TASK_PRIORITIES.LOW]: {
    key: TASK_PRIORITIES.LOW,
    label: 'Low',
    color: colors.info,
    backgroundColor: colors.infoSoft,
  },
  [TASK_PRIORITIES.MEDIUM]: {
    key: TASK_PRIORITIES.MEDIUM,
    label: 'Medium',
    color: colors.warning,
    backgroundColor: colors.warningSoft,
  },
  [TASK_PRIORITIES.HIGH]: {
    key: TASK_PRIORITIES.HIGH,
    label: 'High',
    color: colors.error,
    backgroundColor: colors.errorSoft,
  },
};

export const TASK_PRIORITY_LIST = Object.values(TASK_PRIORITY_META);
const VALID_PRIORITIES = new Set(Object.values(TASK_PRIORITIES));

export function getPriorityMeta(priority) {
  return (
    TASK_PRIORITY_META[priority] ||
    TASK_PRIORITY_META[TASK_PRIORITIES.MEDIUM]
  );
}

export const TASK_CATEGORY_META = {
  [TASK_CATEGORIES.PRE_MOVE]: {
    key: TASK_CATEGORIES.PRE_MOVE,
    label: 'Pre-Move',
    description: 'Planning, packing, and utility prep before moving day.',
    color: colors.categories.packing,
    backgroundColor: colors.categories.packingSoft,
  },
  [TASK_CATEGORIES.MOVING_DAY]: {
    key: TASK_CATEGORIES.MOVING_DAY,
    label: 'Moving Day',
    description: 'Walk-throughs, handoffs, and unloading on move day.',
    color: colors.categories.movingDay,
    backgroundColor: colors.categories.movingDaySoft,
  },
  [TASK_CATEGORIES.POST_MOVE]: {
    key: TASK_CATEGORIES.POST_MOVE,
    label: 'Post-Move',
    description: 'Unpacking essentials and settling comfortably into your home.',
    color: colors.categories.completed,
    backgroundColor: colors.categories.completedSoft,
  },
};

export const TASK_CATEGORY_LIST = Object.values(TASK_CATEGORY_META);

const VALID_CATEGORIES = new Set(Object.values(TASK_CATEGORIES));

export function getCategoryMeta(category) {
  return (
    TASK_CATEGORY_META[category] ||
    TASK_CATEGORY_META[TASK_CATEGORIES.PRE_MOVE]
  );
}

export function generateTaskId() {
  return `task_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function toIsoDate(value, fallbackDate = new Date()) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  if (typeof value === 'string') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toISOString();
    }
  }
  return fallbackDate.toISOString();
}

function offsetDateIso(baseDate, dayOffset) {
  const date = new Date(baseDate);
  date.setHours(9, 0, 0, 0);
  date.setDate(date.getDate() + dayOffset);
  return date.toISOString();
}

/**
 * Factory to create a normalized moving task object.
 */
export function createMovingTask({
  id,
  title = '',
  description = '',
  category = TASK_CATEGORIES.PRE_MOVE,
  priority = TASK_PRIORITIES.MEDIUM,
  dueDate,
  completed = false,
  createdAt,
  updatedAt,
  completedAt = null,
} = {}) {
  const nowIso = new Date().toISOString();
  const isCompleted = Boolean(completed);
  const safeCategory = VALID_CATEGORIES.has(category)
    ? category
    : TASK_CATEGORIES.PRE_MOVE;
  const safePriority = VALID_PRIORITIES.has(priority)
    ? priority
    : TASK_PRIORITIES.MEDIUM;

  return {
    id: id || generateTaskId(),
    title: String(title).trim(),
    description: String(description).trim(),
    category: safeCategory,
    priority: safePriority,
    dueDate: toIsoDate(dueDate),
    completed: isCompleted,
    status: isCompleted ? TASK_STATUS.COMPLETED : TASK_STATUS.PENDING,
    createdAt: createdAt ? toIsoDate(createdAt) : nowIso,
    updatedAt: updatedAt ? toIsoDate(updatedAt) : nowIso,
    completedAt: isCompleted
      ? completedAt
        ? toIsoDate(completedAt)
        : nowIso
      : null,
  };
}

/**
 * Immutably toggles completion status and updates timestamps.
 */
export function toggleTaskCompletion(task) {
  const nextCompleted = !task.completed;
  const nowIso = new Date().toISOString();

  return {
    ...task,
    completed: nextCompleted,
    status: nextCompleted ? TASK_STATUS.COMPLETED : TASK_STATUS.PENDING,
    completedAt: nextCompleted ? nowIso : null,
    updatedAt: nowIso,
  };
}

/**
 * Immutably updates task fields while keeping status and timestamps consistent.
 */
export function updateMovingTask(task, updates = {}) {
  const nowIso = new Date().toISOString();
  const nextCompleted =
    typeof updates.completed === 'boolean' ? updates.completed : task.completed;
  const nextCategory =
    updates.category && VALID_CATEGORIES.has(updates.category)
      ? updates.category
      : task.category;
  const nextPriority =
    updates.priority && VALID_PRIORITIES.has(updates.priority)
      ? updates.priority
      : task.priority || TASK_PRIORITIES.MEDIUM;

  const nextDueDate = (() => {
    if (!updates.dueDate) return task.dueDate;
    const candidate = new Date(updates.dueDate);
    if (Number.isNaN(candidate.getTime())) return task.dueDate;
    return candidate.toISOString();
  })();

  const nextTitle =
    typeof updates.title === 'string' && updates.title.trim().length > 0
      ? updates.title.trim()
      : task.title;

  return {
    ...task,
    title: nextTitle,
    description:
      typeof updates.description === 'string'
        ? updates.description.trim()
        : task.description,
    category: nextCategory,
    priority: nextPriority,
    dueDate: nextDueDate,
    completed: nextCompleted,
    status: nextCompleted ? TASK_STATUS.COMPLETED : TASK_STATUS.PENDING,
    completedAt: nextCompleted
      ? task.completedAt || nowIso
      : null,
    updatedAt: nowIso,
  };
}

/**
 * Validates that an object conforms to the moving-task schema.
 */
export function isValidMovingTask(task) {
  if (!task || typeof task !== 'object') return false;
  return (
    typeof task.id === 'string' &&
    task.id.length > 0 &&
    typeof task.title === 'string' &&
    task.title.trim().length > 0 &&
    typeof task.description === 'string' &&
    VALID_CATEGORIES.has(task.category) &&
    typeof task.dueDate === 'string' &&
    !Number.isNaN(new Date(task.dueDate).getTime()) &&
    typeof task.completed === 'boolean' &&
    typeof task.createdAt === 'string' &&
    !Number.isNaN(new Date(task.createdAt).getTime()) &&
    typeof task.updatedAt === 'string' &&
    !Number.isNaN(new Date(task.updatedAt).getTime())
  );
}

/**
 * Filters tasks by category ('all' returns all tasks).
 */
export function filterTasksByCategory(tasks = [], category = 'all') {
  if (!category || category === 'all') return tasks;
  return tasks.filter((task) => task.category === category);
}

/**
 * Returns a new array sorted chronologically by dueDate ascending.
 */
export function sortTasksByDueDate(tasks = []) {
  return [...tasks].sort(
    (a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
  );
}

/**
 * Calculates overall and per-category completion stats.
 */
export function getTaskStats(tasks = []) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const pending = total - completed;
  const progress = total > 0 ? completed / total : 0;

  const byCategory = Object.values(TASK_CATEGORIES).reduce((acc, key) => {
    const items = tasks.filter((t) => t.category === key);
    const done = items.filter((t) => t.completed).length;
    acc[key] = {
      total: items.length,
      completed: done,
      pending: items.length - done,
      progress: items.length > 0 ? done / items.length : 0,
    };
    return acc;
  }, {});

  return {
    total,
    completed,
    pending,
    progress,
    percent: Math.round(progress * 100),
    byCategory,
  };
}

/**
 * Generates sample moving tasks relative to a target move date.
 * Defaults to 28 days from today to align with the Dashboard countdown.
 */
export function createSampleTasks(moveDate) {
  const baseDate = moveDate ? new Date(moveDate) : new Date();
  if (!moveDate) {
    baseDate.setDate(baseDate.getDate() + 28);
  }
  baseDate.setHours(9, 0, 0, 0);

  const createdAt = offsetDateIso(new Date(), -2);

  const seed = [
    // Pre-Move Tasks
    {
      id: 'sample_pre_1',
      title: 'Book movers or rental truck',
      description:
        'Compare at least two quotes, confirm insurance coverage, and reserve your preferred time slot.',
      category: TASK_CATEGORIES.PRE_MOVE,
      dueDate: offsetDateIso(baseDate, -21),
      completed: true,
    },
    {
      id: 'sample_pre_2',
      title: 'Declutter & donate unused items',
      description:
        'Sort closets, pantry, and storage shelves into keep, donate, sell, and recycle piles.',
      category: TASK_CATEGORIES.PRE_MOVE,
      dueDate: offsetDateIso(baseDate, -14),
      completed: true,
    },
    {
      id: 'sample_pre_3',
      title: 'Transfer utilities & internet',
      description:
        'Schedule disconnection at your current address and activation of power, water, gas, and Wi-Fi at your new home.',
      category: TASK_CATEGORIES.PRE_MOVE,
      dueDate: offsetDateIso(baseDate, -10),
      completed: false,
    },
    {
      id: 'sample_pre_4',
      title: 'Pack non-essentials & label boxes',
      description:
        'Box up books, decor, and out-of-season clothes. Label every box with its destination room and fragile notes.',
      category: TASK_CATEGORIES.PRE_MOVE,
      dueDate: offsetDateIso(baseDate, -5),
      completed: false,
    },
    {
      id: 'sample_pre_5',
      title: 'Pack first-night essentials bag',
      description:
        'Set aside toiletries, chargers, medications, basic kitchen gear, bedding, and key documents to travel with you.',
      category: TASK_CATEGORIES.PRE_MOVE,
      dueDate: offsetDateIso(baseDate, -1),
      completed: false,
    },

    // Moving Day Tasks
    {
      id: 'sample_day_1',
      title: 'Confirm arrival & inventory with crew',
      description:
        'Review the box count, fragile items, and unloading plan with the moving team lead before loading starts.',
      category: TASK_CATEGORIES.MOVING_DAY,
      dueDate: offsetDateIso(baseDate, 0),
      completed: false,
    },
    {
      id: 'sample_day_2',
      title: 'Record utility meter readings',
      description:
        'Take clear timestamped photos of electricity, gas, and water meters before handing over the old keys.',
      category: TASK_CATEGORIES.MOVING_DAY,
      dueDate: offsetDateIso(baseDate, 0),
      completed: false,
    },
    {
      id: 'sample_day_3',
      title: 'Final walk-through of old home',
      description:
        'Check every cupboard, balcony, closet, and outlet; lock windows and doors securely.',
      category: TASK_CATEGORIES.MOVING_DAY,
      dueDate: offsetDateIso(baseDate, 0),
      completed: false,
    },
    {
      id: 'sample_day_4',
      title: 'Guide unloading & furniture placement',
      description:
        'Direct movers to place labeled boxes in matching rooms and verify nothing is missing from the inventory.',
      category: TASK_CATEGORIES.MOVING_DAY,
      dueDate: offsetDateIso(baseDate, 0),
      completed: false,
    },

    // Post-Move Tasks
    {
      id: 'sample_post_1',
      title: 'Unpack kitchen & bedroom essentials',
      description:
        'Set up beds, bathroom basics, coffee/cooking gear, and clear walkways for a restful first night.',
      category: TASK_CATEGORIES.POST_MOVE,
      dueDate: offsetDateIso(baseDate, 1),
      completed: false,
    },
    {
      id: 'sample_post_2',
      title: 'Update postal address & official records',
      description:
        'Forward mail and update your address with banks, employer, healthcare providers, and ID records.',
      category: TASK_CATEGORIES.POST_MOVE,
      dueDate: offsetDateIso(baseDate, 3),
      completed: false,
    },
    {
      id: 'sample_post_3',
      title: 'Test safety checks & change locks',
      description:
        'Verify smoke/CO detectors, locate the main water shut-off and breaker panel, and re-key exterior locks if needed.',
      category: TASK_CATEGORIES.POST_MOVE,
      dueDate: offsetDateIso(baseDate, 5),
      completed: false,
    },
  ];

  return seed.map((item) =>
    createMovingTask({
      ...item,
      createdAt,
      updatedAt: item.completed ? offsetDateIso(new Date(), -1) : createdAt,
      completedAt: item.completed ? offsetDateIso(new Date(), -1) : null,
    })
  );
}

export const SAMPLE_MOVING_TASKS = createSampleTasks();

export default {
  TASK_CATEGORIES,
  TASK_STATUS,
  TASK_PRIORITIES,
  TASK_PRIORITY_META,
  TASK_PRIORITY_LIST,
  getPriorityMeta,
  TASK_CATEGORY_META,
  TASK_CATEGORY_LIST,
  getCategoryMeta,
  generateTaskId,
  createMovingTask,
  toggleTaskCompletion,
  updateMovingTask,
  isValidMovingTask,
  filterTasksByCategory,
  sortTasksByDueDate,
  getTaskStats,
  createSampleTasks,
  SAMPLE_MOVING_TASKS,
};
