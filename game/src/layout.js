// Screen geometry in one place: where enemy cards, hand cards and rail sections sit on the
// 1280x800 stage. Render and the damage numbers both read these, so they never disagree.

import { LAYOUT, VIEW } from './config.js';

/** Enemy card rectangles, centred in the battlefield for however many are alive. */
export function enemySlots(count) {
  const field = LAYOUT.field;
  const card = LAYOUT.enemy;
  const gap = 26;
  const total = count * card.w + Math.max(0, count - 1) * gap;
  const startX = field.x + (field.w - total) / 2;
  const y = field.y + 84;
  const slots = [];
  for (let i = 0; i < count; i += 1) {
    const x = startX + i * (card.w + gap);
    slots.push({
      x,
      y,
      w: card.w,
      h: card.h,
      cx: x + card.w / 2,
      cy: y + card.h / 2,
    });
  }
  return slots;
}

/** Hand card rectangles: one centred row, never more than five across. */
export function handSlots(count) {
  const tray = LAYOUT.hand;
  const card = LAYOUT.card;
  const gap = LAYOUT.card.gap;
  const shown = Math.max(1, count);
  const total = shown * card.w + (shown - 1) * gap;
  const startX = tray.x + (tray.w - total) / 2;
  const y = tray.y + 26;
  const slots = [];
  for (let i = 0; i < shown; i += 1) {
    const x = startX + i * (card.w + gap);
    slots.push({
      x,
      y,
      w: card.w,
      h: card.h,
      cx: x + card.w / 2,
      cy: y + card.h / 2,
    });
  }
  return slots;
}

/** The right rail: the map, the deck, the controls, and the end-turn button beneath them. */
export function railSections() {
  const rail = LAYOUT.rail;
  return {
    map: { x: rail.x, y: rail.y, w: rail.w, h: 292 },
    deck: { x: rail.x, y: rail.y + 304, w: rail.w, h: 190 },
    controls: { x: rail.x, y: rail.y + 506, w: rail.w, h: 124 },
    endTurn: { x: rail.x, y: rail.y + 642, w: rail.w, h: 52 },
  };
}

/** The header's inner rectangles: title, room progress, health, energy. */
export function headerSlots() {
  const head = LAYOUT.header;
  return {
    title: { x: head.x + 10, y: head.y + 8, w: 214, h: head.h - 16 },
    progress: { x: head.x + 246, y: head.y + 12, w: 340, h: 20 },
    health: { x: head.x + 616, y: head.y + 6, w: 220, h: head.h - 12 },
    energy: { x: head.x + 858, y: head.y + 6, w: 190, h: head.h - 12 },
    turn: { x: head.x + 1064, y: head.y + 6, w: 166, h: head.h - 12 },
  };
}

/** The end-turn button lives at the foot of the rail, clear of every card. */
export function endTurnButton() {
  return railSections().endTurn;
}

/** Where the reward / ending overlay's confirm button sits. */
export function overlayButton() {
  return { x: VIEW.width / 2 - 130, y: 560, w: 260, h: 52 };
}

export function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

/** Which hand index, if any, a point lands on. */
export function handIndexAt(count, x, y) {
  const slots = handSlots(count);
  for (let i = 0; i < slots.length; i += 1) {
    const slot = slots[i];
    if (x >= slot.x && x <= slot.x + slot.w && y >= slot.y - 24 && y <= slot.y + slot.h) return i;
  }
  return -1;
}

/** Which living-enemy index, if any, a point lands on. */
export function enemyIndexAt(count, x, y) {
  const slots = enemySlots(count);
  for (let i = 0; i < slots.length; i += 1) {
    const slot = slots[i];
    if (x >= slot.x && x <= slot.x + slot.w && y >= slot.y - 56 && y <= slot.y + slot.h) return i;
  }
  return -1;
}
