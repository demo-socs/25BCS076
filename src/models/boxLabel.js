/**
 * MovingMate — Box Label & Box Management Data Model
 *
 * Box shape:
 * {
 *   id: string,              // Unique human-readable ID, e.g. 'BOX-101'
 *   room: string,            // Origin room name
 *   destinationRoom: string, // Destination room in the new home
 *   contents: string,        // Comma/newline-separated contents description
 *   fragile: boolean,        // Whether box needs fragile handling label
 *   packed: boolean,         // Whether box is sealed and packed
 *   createdAt: string,
 *   updatedAt: string,
 * }
 */

import { PACKING_ROOMS } from './packingItem';

export const BOX_ROOMS = PACKING_ROOMS.map((room) => room.label);

/**
 * Generates the next unique sequential box ID (e.g. BOX-101, BOX-102, ...).
 */
export function generateBoxId(existingBoxes = []) {
  let maxNumber = 100;
  const used = new Set();

  existingBoxes.forEach((box) => {
    if (!box?.id) return;
    used.add(String(box.id).toUpperCase());
    const match = String(box.id).match(/BOX-(\d+)/i);
    if (match) {
      const num = parseInt(match[1], 10);
      if (Number.isFinite(num) && num > maxNumber) {
        maxNumber = num;
      }
    }
  });

  let nextNum = maxNumber + 1;
  let candidate = `BOX-${nextNum}`;
  while (used.has(candidate)) {
    nextNum += 1;
    candidate = `BOX-${nextNum}`;
  }
  return candidate;
}

export function createBox(
  {
    id,
    room = 'Living Room',
    destinationRoom = 'Living Room',
    contents = '',
    fragile = false,
    packed = false,
    createdAt,
    updatedAt,
  } = {},
  existingBoxes = []
) {
  const nowIso = new Date().toISOString();
  const safeId = id ? String(id).trim().toUpperCase() : generateBoxId(existingBoxes);

  return {
    id: safeId,
    room: String(room || 'Other').trim(),
    destinationRoom: String(destinationRoom || room || 'Other').trim(),
    contents: String(contents || '').trim(),
    fragile: Boolean(fragile),
    packed: Boolean(packed),
    createdAt: createdAt || nowIso,
    updatedAt: updatedAt || nowIso,
  };
}

export function updateBox(box, updates = {}) {
  return {
    ...box,
    room:
      typeof updates.room === 'string' && updates.room.trim()
        ? updates.room.trim()
        : box.room,
    destinationRoom:
      typeof updates.destinationRoom === 'string' &&
      updates.destinationRoom.trim()
        ? updates.destinationRoom.trim()
        : box.destinationRoom,
    contents:
      typeof updates.contents === 'string'
        ? updates.contents.trim()
        : box.contents,
    fragile:
      typeof updates.fragile === 'boolean' ? updates.fragile : box.fragile,
    packed:
      typeof updates.packed === 'boolean' ? updates.packed : Boolean(box.packed),
    updatedAt: new Date().toISOString(),
  };
}

export function toggleBoxPackedStatus(box) {
  return {
    ...box,
    packed: !box.packed,
    updatedAt: new Date().toISOString(),
  };
}

export function getBoxStats(boxes = []) {
  const totalBoxes = boxes.length;
  const packedBoxes = boxes.filter((b) => b.packed).length;
  const unpackedBoxes = totalBoxes - packedBoxes;
  const fragileBoxes = boxes.filter((b) => b.fragile).length;
  const progress = totalBoxes > 0 ? packedBoxes / totalBoxes : 0;

  return {
    totalBoxes,
    packedBoxes,
    unpackedBoxes,
    fragileBoxes,
    progress,
    percent: Math.round(progress * 100),
  };
}

export function isValidBox(box) {
  if (!box || typeof box !== 'object') return false;
  return (
    typeof box.id === 'string' &&
    box.id.trim().length > 0 &&
    typeof box.room === 'string' &&
    box.room.trim().length > 0 &&
    typeof box.destinationRoom === 'string' &&
    box.destinationRoom.trim().length > 0 &&
    typeof box.contents === 'string' &&
    typeof box.fragile === 'boolean'
  );
}

/**
 * Case-insensitive search across box ID, origin room, destination room,
 * contents, and the keyword "fragile".
 */
export function searchBoxes(boxes = [], query = '') {
  const trimmed = String(query || '').trim().toLowerCase();
  if (!trimmed) return boxes;

  return boxes.filter((box) => {
    const idMatch = String(box.id || '').toLowerCase().includes(trimmed);
    const roomMatch = String(box.room || '').toLowerCase().includes(trimmed);
    const destMatch = String(box.destinationRoom || '')
      .toLowerCase()
      .includes(trimmed);
    const contentsMatch = String(box.contents || '')
      .toLowerCase()
      .includes(trimmed);
    const fragileMatch =
      box.fragile &&
      trimmed.length >= 3 &&
      ('fragile'.includes(trimmed) || trimmed.includes('fragile'));

    return idMatch || roomMatch || destMatch || contentsMatch || fragileMatch;
  });
}

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Formats box label contents as clean print-ready HTML (for expo-print / PDF export).
 */
export function buildPrintableLabelHtml(box) {
  const safeId = escapeHtml(box.id);
  const safeRoom = escapeHtml(box.room);
  const safeDest = escapeHtml(box.destinationRoom);
  const safeContents = escapeHtml(box.contents).replace(/\n/g, '<br/>');
  const dateText = new Date(box.updatedAt || Date.now()).toLocaleDateString();

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      body { font-family: -apple-system, Helvetica, Arial, sans-serif; padding: 24px; color: #1E2A28; }
      .label { border: 3px dashed #1E2A28; border-radius: 12px; padding: 24px; max-width: 520px; margin: 0 auto; }
      .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #2E6F65; padding-bottom: 12px; }
      .brand { font-size: 14px; font-weight: 700; letter-spacing: 1px; color: #2E6F65; text-transform: uppercase; }
      .box-id { font-size: 28px; font-weight: 800; letter-spacing: 1px; }
      .fragile { margin-top: 14px; background: #C24B4B; color: #FFFFFF; text-align: center; font-weight: 800; font-size: 16px; letter-spacing: 2px; padding: 10px; border-radius: 6px; }
      .route { margin-top: 18px; padding: 14px; background: #F1EFEA; border-radius: 8px; }
      .dest-label { font-size: 11px; font-weight: 700; color: #556461; text-transform: uppercase; letter-spacing: 1px; }
      .dest { font-size: 24px; font-weight: 800; margin-top: 2px; color: #1F4F48; }
      .origin { font-size: 13px; color: #556461; margin-top: 6px; }
      .contents-box { margin-top: 18px; }
      .contents-title { font-size: 11px; font-weight: 700; color: #556461; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; }
      .contents { font-size: 14px; line-height: 1.5; border: 1px solid #CFC9BC; border-radius: 6px; padding: 10px 12px; }
      .footer { margin-top: 16px; font-size: 11px; color: #7B8885; display: flex; justify-content: space-between; }
    </style>
  </head>
  <body>
    <div class="label">
      <div class="header">
        <div class="brand">MovingMate Label</div>
        <div class="box-id">${safeId}</div>
      </div>
      ${box.fragile ? '<div class="fragile">FRAGILE &bull; HANDLE WITH CARE</div>' : ''}
      <div class="route">
        <div class="dest-label">Deliver To (Destination Room)</div>
        <div class="dest">${safeDest}</div>
        <div class="origin">From: ${safeRoom}</div>
      </div>
      <div class="contents-box">
        <div class="contents-title">Contents</div>
        <div class="contents">${safeContents || 'No contents listed.'}</div>
      </div>
      <div class="footer">
        <span>Keep dry &amp; upright</span>
        <span>Updated ${escapeHtml(dateText)}</span>
      </div>
    </div>
  </body>
</html>`;
}

/**
 * Plain-text printable fallback for React Native's built-in Share sheet.
 */
export function buildPrintableLabelText(box) {
  const lines = [
    '==============================',
    `MOVINGMATE BOX LABEL · ${box.id}`,
    '==============================',
  ];
  if (box.fragile) {
    lines.push('*** FRAGILE — HANDLE WITH CARE ***');
  }
  lines.push(`DESTINATION: ${box.destinationRoom.toUpperCase()}`);
  lines.push(`FROM ROOM:   ${box.room}`);
  lines.push('------------------------------');
  lines.push('CONTENTS:');
  lines.push(box.contents || '(No contents listed)');
  lines.push('==============================');
  return lines.join('\n');
}

export const SAMPLE_BOXES = [
  createBox({
    id: 'BOX-101',
    room: 'Kitchen',
    destinationRoom: 'Kitchen',
    contents: 'Dinner plates, bowls, drinking glasses, ceramic mugs',
    fragile: true,
    packed: true,
  }),
  createBox({
    id: 'BOX-102',
    room: 'Kitchen',
    destinationRoom: 'Kitchen',
    contents: 'Pots, pans, chopping boards, cooking utensils',
    fragile: false,
    packed: true,
  }),
  createBox({
    id: 'BOX-103',
    room: 'Living Room',
    destinationRoom: 'Living Room',
    contents: 'Framed wall art, decorative vase, glass candle holders',
    fragile: true,
    packed: false,
  }),
  createBox({
    id: 'BOX-104',
    room: 'Bedroom',
    destinationRoom: 'Master Bedroom',
    contents: 'Bed linens, pillowcases, bath towels, extra blankets',
    fragile: false,
    packed: true,
  }),
  createBox({
    id: 'BOX-105',
    room: 'Office',
    destinationRoom: 'Study',
    contents: 'Monitor, stand, keyboard, chargers, important binders',
    fragile: true,
    packed: false,
  }),
];

export default {
  BOX_ROOMS,
  generateBoxId,
  createBox,
  updateBox,
  toggleBoxPackedStatus,
  getBoxStats,
  isValidBox,
  searchBoxes,
  buildPrintableLabelHtml,
  buildPrintableLabelText,
  SAMPLE_BOXES,
};
