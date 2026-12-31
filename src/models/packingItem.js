/**
 * MovingMate — Packing Inventory Data Model & Sample Items
 *
 * Item shape:
 * {
 *   id: string,
 *   name: string,
 *   quantity: number,
 *   room: string,         // e.g. 'Kitchen', 'Bedroom', ...
 *   boxNumber: string,    // e.g. '1', '2A', or '' if unassigned
 *   fragile: boolean,
 *   packed: boolean,
 *   createdAt: string,
 *   updatedAt: string,
 * }
 */

import theme from '../theme/theme';

const { colors } = theme;

export const PACKING_ROOMS = [
  { key: 'Kitchen', label: 'Kitchen', color: colors.categories.essentials, bg: colors.categories.essentialsSoft },
  { key: 'Living Room', label: 'Living Room', color: colors.categories.packing, bg: colors.categories.packingSoft },
  { key: 'Bedroom', label: 'Bedroom', color: colors.categories.movingDay, bg: colors.categories.movingDaySoft },
  { key: 'Bathroom', label: 'Bathroom', color: colors.info, bg: colors.infoSoft },
  { key: 'Office', label: 'Office', color: colors.categories.documents, bg: colors.categories.documentsSoft },
  { key: 'Other', label: 'Other', color: colors.categories.utilities, bg: colors.categories.utilitiesSoft },
];

export function getRoomMeta(room) {
  return (
    PACKING_ROOMS.find(
      (item) => item.key.toLowerCase() === String(room || '').toLowerCase()
    ) || PACKING_ROOMS[PACKING_ROOMS.length - 1]
  );
}

export function generatePackingItemId() {
  return `pack_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createPackingItem({
  id,
  name = '',
  quantity = 1,
  room = 'Living Room',
  boxNumber = '',
  fragile = false,
  packed = false,
  createdAt,
  updatedAt,
} = {}) {
  const nowIso = new Date().toISOString();
  const parsedQty = parseInt(quantity, 10);
  const safeQty = Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 1;

  return {
    id: id || generatePackingItemId(),
    name: String(name).trim(),
    quantity: safeQty,
    room: String(room || 'Other').trim(),
    boxNumber: String(boxNumber || '').trim(),
    fragile: Boolean(fragile),
    packed: Boolean(packed),
    createdAt: createdAt || nowIso,
    updatedAt: updatedAt || nowIso,
  };
}

export function togglePackedStatus(item) {
  return {
    ...item,
    packed: !item.packed,
    updatedAt: new Date().toISOString(),
  };
}

export function toggleFragileStatus(item) {
  return {
    ...item,
    fragile: !item.fragile,
    updatedAt: new Date().toISOString(),
  };
}

export function isValidPackingItem(item) {
  if (!item || typeof item !== 'object') return false;
  return (
    typeof item.id === 'string' &&
    item.id.length > 0 &&
    typeof item.name === 'string' &&
    item.name.trim().length > 0 &&
    typeof item.quantity === 'number' &&
    Number.isFinite(item.quantity) &&
    item.quantity > 0 &&
    typeof item.room === 'string' &&
    typeof item.fragile === 'boolean' &&
    typeof item.packed === 'boolean'
  );
}

export function getPackingStats(items = []) {
  const totalItems = items.length;
  const packedItems = items.filter((i) => i.packed).length;
  const unpackedItems = totalItems - packedItems;
  const fragileItems = items.filter((i) => i.fragile).length;
  const totalQuantity = items.reduce((sum, i) => sum + (i.quantity || 1), 0);

  const uniqueBoxes = new Set(
    items.map((i) => String(i.boxNumber || '').trim()).filter(Boolean)
  );
  const progress = totalItems > 0 ? packedItems / totalItems : 0;

  return {
    totalItems,
    totalQuantity,
    packedItems,
    unpackedItems,
    fragileItems,
    boxesCount: uniqueBoxes.size,
    progress,
    percent: Math.round(progress * 100),
  };
}

export function groupItemsByRoom(items = []) {
  const map = new Map();
  items.forEach((item) => {
    const key = item.room || 'Other';
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  });

  const roomOrder = PACKING_ROOMS.map((r) => r.key);
  const sortedKeys = Array.from(map.keys()).sort((a, b) => {
    const ia = roomOrder.indexOf(a);
    const ib = roomOrder.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  return sortedKeys.map((room) => {
    const data = map.get(room);
    const meta = getRoomMeta(room);
    return {
      key: `room_${room}`,
      title: room,
      color: meta.color,
      backgroundColor: meta.bg,
      packedCount: data.filter((i) => i.packed).length,
      totalCount: data.length,
      data,
    };
  });
}

export function groupItemsByBox(items = []) {
  const map = new Map();
  items.forEach((item) => {
    const cleanBox = String(item.boxNumber || '').trim();
    const key = cleanBox ? `Box #${cleanBox}` : 'Unassigned';
    if (!map.has(key)) map.set(key, { label: key, boxNumber: cleanBox, data: [] });
    map.get(key).data.push(item);
  });

  const groups = Array.from(map.values()).sort((a, b) => {
    if (!a.boxNumber && b.boxNumber) return 1;
    if (a.boxNumber && !b.boxNumber) return -1;
    return a.boxNumber.localeCompare(b.boxNumber, undefined, { numeric: true });
  });

  return groups.map((group) => ({
    key: `box_${group.label}`,
    title: group.label,
    color: group.boxNumber ? colors.primaryDark : colors.textMuted,
    backgroundColor: group.boxNumber ? colors.primarySoft : colors.surfaceMuted,
    packedCount: group.data.filter((i) => i.packed).length,
    totalCount: group.data.length,
    data: group.data,
  }));
}

export const SAMPLE_PACKING_ITEMS = [
  createPackingItem({
    id: 'pack_1',
    name: 'Dinner plates & bowls',
    quantity: 12,
    room: 'Kitchen',
    boxNumber: '1',
    fragile: true,
    packed: true,
  }),
  createPackingItem({
    id: 'pack_2',
    name: 'Drinking glasses & mugs',
    quantity: 10,
    room: 'Kitchen',
    boxNumber: '1',
    fragile: true,
    packed: false,
  }),
  createPackingItem({
    id: 'pack_3',
    name: 'Pots, pans & utensils',
    quantity: 8,
    room: 'Kitchen',
    boxNumber: '2',
    fragile: false,
    packed: true,
  }),
  createPackingItem({
    id: 'pack_4',
    name: 'Framed wall art',
    quantity: 4,
    room: 'Living Room',
    boxNumber: '3',
    fragile: true,
    packed: false,
  }),
  createPackingItem({
    id: 'pack_5',
    name: 'Throw pillows & blankets',
    quantity: 6,
    room: 'Living Room',
    boxNumber: '4',
    fragile: false,
    packed: true,
  }),
  createPackingItem({
    id: 'pack_6',
    name: 'Bed linens & towels',
    quantity: 5,
    room: 'Bedroom',
    boxNumber: '5',
    fragile: false,
    packed: true,
  }),
  createPackingItem({
    id: 'pack_7',
    name: 'Bedside table lamps',
    quantity: 2,
    room: 'Bedroom',
    boxNumber: '6',
    fragile: true,
    packed: false,
  }),
  createPackingItem({
    id: 'pack_8',
    name: 'Toiletries & bath essentials',
    quantity: 7,
    room: 'Bathroom',
    boxNumber: '7',
    fragile: false,
    packed: false,
  }),
  createPackingItem({
    id: 'pack_9',
    name: 'Laptop monitor & stand',
    quantity: 2,
    room: 'Office',
    boxNumber: '8',
    fragile: true,
    packed: false,
  }),
  createPackingItem({
    id: 'pack_10',
    name: 'Notebooks & important files',
    quantity: 4,
    room: 'Office',
    boxNumber: '8',
    fragile: false,
    packed: true,
  }),
];

export default {
  PACKING_ROOMS,
  getRoomMeta,
  generatePackingItemId,
  createPackingItem,
  togglePackedStatus,
  toggleFragileStatus,
  isValidPackingItem,
  getPackingStats,
  groupItemsByRoom,
  groupItemsByBox,
  SAMPLE_PACKING_ITEMS,
};
