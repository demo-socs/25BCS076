import {
  TASK_CATEGORIES,
  TASK_PRIORITIES,
  createMovingTask,
  filterTasksByCategory,
  getTaskStats,
  isValidMovingTask,
  sortTasksByDueDate,
  toggleTaskCompletion,
  updateMovingTask,
} from '../models/movingTask';
import {
  createPackingItem,
  getPackingStats,
  groupItemsByBox,
  groupItemsByRoom,
  isValidPackingItem,
} from '../models/packingItem';
import {
  buildPrintableLabelText,
  createBox,
  generateBoxId,
  getBoxStats,
  searchBoxes,
} from '../models/boxLabel';
import {
  ADDRESS_STATUS,
  getNextStatus,
  updateAddressChange,
  createAddressChange,
} from '../models/addressChange';
import {
  UTILITY_STATUS,
  getNextUtilityStatus,
  createUtilityTransfer,
  updateUtilityTransfer,
} from '../models/utilityTransfer';
import {
  buildMemberShareText,
  getInitials,
  getMemberResponsibilities,
} from '../models/householdMember';
import { TASK_ACTIONS, tasksReducer } from '../context/TasksContext';
import { PACKING_ACTIONS, packingReducer } from '../context/PackingContext';

describe('MovingTask model & TasksContext reducer', () => {
  it('creates valid tasks and safely rejects empty titles/invalid dates on update', () => {
    const task = createMovingTask({
      id: 't1',
      title: '  Book movers  ',
      category: TASK_CATEGORIES.PRE_MOVE,
      priority: TASK_PRIORITIES.HIGH,
      dueDate: '2027-01-20T09:00:00.000Z',
    });

    expect(task.title).toBe('Book movers');
    expect(isValidMovingTask(task)).toBe(true);

    const updated = updateMovingTask(task, {
      title: '   ',
      dueDate: 'not-a-date',
    });
    expect(updated.title).toBe('Book movers');
    expect(updated.dueDate).toBe(task.dueDate);
  });

  it('handles ADD_TASK, UPDATE_TASK, TOGGLE_COMPLETE, and DELETE_TASK actions', () => {
    let state = { tasks: [], isLoading: false };

    state = tasksReducer(state, {
      type: TASK_ACTIONS.ADD_TASK,
      payload: { id: 't1', title: 'Pack kitchen', dueDate: '2027-02-01' },
    });
    expect(state.tasks).toHaveLength(1);
    expect(state.tasks[0].completed).toBe(false);

    state = tasksReducer(state, {
      type: TASK_ACTIONS.UPDATE_TASK,
      payload: { id: 't1', updates: { title: 'Pack kitchen glasses' } },
    });
    expect(state.tasks[0].title).toBe('Pack kitchen glasses');

    state = tasksReducer(state, {
      type: TASK_ACTIONS.TOGGLE_COMPLETE,
      payload: { id: 't1' },
    });
    expect(state.tasks[0].completed).toBe(true);
    expect(state.tasks[0].completedAt).toBeTruthy();

    state = tasksReducer(state, {
      type: TASK_ACTIONS.DELETE_TASK,
      payload: { id: 't1' },
    });
    expect(state.tasks).toHaveLength(0);
  });

  it('filters, sorts, toggles, and computes stats accurately', () => {
    const t1 = createMovingTask({
      id: '1',
      title: 'Later',
      category: TASK_CATEGORIES.POST_MOVE,
      dueDate: '2027-03-01',
    });
    const t2 = toggleTaskCompletion(
      createMovingTask({
        id: '2',
        title: 'Earlier',
        category: TASK_CATEGORIES.PRE_MOVE,
        dueDate: '2027-01-15',
      })
    );
    const sorted = sortTasksByDueDate([t1, t2]);
    expect(sorted[0].id).toBe('2');
    expect(filterTasksByCategory(sorted, TASK_CATEGORIES.PRE_MOVE)).toHaveLength(1);

    const stats = getTaskStats(sorted);
    expect(stats.total).toBe(2);
    expect(stats.completed).toBe(1);
    expect(stats.percent).toBe(50);
  });
});

describe('Packing, BoxLabels & PackingContext reducer', () => {
  it('validates finite positive quantities and groups items numerically by box', () => {
    const itemA = createPackingItem({ id: 'p1', name: 'Plates', quantity: 4, room: 'Kitchen', boxNumber: '10' });
    const itemB = createPackingItem({ id: 'p2', name: 'Cups', quantity: 2, room: 'Kitchen', boxNumber: '2', packed: true });

    expect(isValidPackingItem({ ...itemA, quantity: Infinity })).toBe(false);
    expect(groupItemsByRoom([itemA, itemB])).toHaveLength(1);

    const byBox = groupItemsByBox([itemA, itemB]);
    expect(byBox[0].title).toBe('Box #2');
    expect(byBox[1].title).toBe('Box #10');

    const stats = getPackingStats([itemA, itemB]);
    expect(stats.totalQuantity).toBe(6);
    expect(stats.percent).toBe(50);
  });

  it('generates sequential unique box IDs and avoids single-letter fragile false positives', () => {
    const b1 = createBox({ id: 'BOX-101', room: 'Kitchen', destinationRoom: 'Kitchen', contents: 'Pots', fragile: true });
    expect(generateBoxId([b1])).toBe('BOX-102');

    // Single letter 'f' should NOT match fragile keyword alone
    expect(searchBoxes([b1], 'f')).toHaveLength(0);
    expect(searchBoxes([b1], 'fragile')).toHaveLength(1);
    expect(searchBoxes([b1], '101')).toHaveLength(1);
    expect(buildPrintableLabelText(b1)).toContain('FRAGILE');
    expect(getBoxStats([b1]).percent).toBe(0);
  });

  it('supports both string and object payloads in packingReducer', () => {
    let state = { items: [], boxes: [], isLoading: false };

    state = packingReducer(state, {
      type: PACKING_ACTIONS.ADD_ITEM,
      payload: { id: 'p1', name: 'Kettle', quantity: 1, room: 'Kitchen' },
    });
    state = packingReducer(state, {
      type: PACKING_ACTIONS.TOGGLE_ITEM_PACKED,
      payload: { id: 'p1' },
    });
    expect(state.items[0].packed).toBe(true);

    state = packingReducer(state, {
      type: PACKING_ACTIONS.DELETE_ITEM,
      payload: 'p1',
    });
    expect(state.items).toHaveLength(0);

    state = packingReducer(state, {
      type: PACKING_ACTIONS.ADD_BOX,
      payload: { id: 'BOX-200', room: 'Office', destinationRoom: 'Study', contents: 'Books' },
    });
    state = packingReducer(state, {
      type: PACKING_ACTIONS.TOGGLE_BOX_PACKED,
      payload: { id: 'BOX-200' },
    });
    expect(state.boxes[0].packed).toBe(true);

    state = packingReducer(state, {
      type: PACKING_ACTIONS.DELETE_BOX,
      payload: { id: 'BOX-200' },
    });
    expect(state.boxes).toHaveLength(0);
  });
});

describe('Address, Utilities & Household helpers', () => {
  it('cycles statuses and preserves dates on invalid update inputs', () => {
    expect(getNextStatus(ADDRESS_STATUS.NOT_STARTED)).toBe(ADDRESS_STATUS.SUBMITTED);
    expect(getNextStatus(ADDRESS_STATUS.SUBMITTED)).toBe(ADDRESS_STATUS.CONFIRMED);
    expect(getNextStatus(ADDRESS_STATUS.CONFIRMED)).toBe(ADDRESS_STATUS.NOT_STARTED);

    const addr = createAddressChange({ provider: 'Bank', deadline: '2027-02-10T09:00:00.000Z' });
    expect(updateAddressChange(addr, { deadline: 'invalid' }).deadline).toBe(addr.deadline);

    expect(getNextUtilityStatus(UTILITY_STATUS.NOT_STARTED)).toBe(UTILITY_STATUS.SCHEDULED);
    expect(getNextUtilityStatus(UTILITY_STATUS.SCHEDULED)).toBe(UTILITY_STATUS.COMPLETED);

    const util = createUtilityTransfer({ providerName: 'Power Co', transferDate: '2027-02-12T09:00:00.000Z' });
    expect(updateUtilityTransfer(util, { transferDate: 'invalid' }).transferDate).toBe(util.transferDate);
  });

  it('computes household initials, responsibilities, and share summary', () => {
    expect(getInitials('Sam Rivera')).toBe('SR');
    expect(getInitials('Me')).toBe('ME');

    const tasks = [
      { id: '1', title: 'Load truck', assignedTo: 'Sam Rivera', completed: true, timeSlot: '9:00 AM' },
      { id: '2', title: 'Final sweep', assignedTo: 'sam rivera', completed: false },
    ];
    const resp = getMemberResponsibilities('Sam Rivera', tasks);
    expect(resp.total).toBe(2);
    expect(resp.completed).toBe(1);
    expect(resp.percent).toBe(50);

    const text = buildMemberShareText({ name: 'Sam Rivera' }, tasks);
    expect(text).toContain('[x] Load truck (9:00 AM)');
    expect(text).toContain('[ ] Final sweep');
  });
});
