// Drawing: the vault backdrop, the header, enemy cards with their intent ribbons, the hand, and
// the right rail with the map, the deck and the controls. Pure reads of the run: no state changes.

import { CARDS, LAYOUT, PALETTE, ROOMS, RULES, TYPE_STYLE, VIEW } from './config.js';
import { deckCounts, livingEnemies, mapNodes } from './state.js';
import { intentDamage, intentNote, intentText, intentTone } from './enemy.js';
import { endTurnButton, enemySlots, handSlots, inside, headerSlots, railSections } from './layout.js';
import { flashOf, shakeOffset } from './fx.js';

const FONT_STACK = '"Segoe UI", system-ui, -apple-system, "Helvetica Neue", sans-serif';

function font(size, weight = 600) {
  return `${weight} ${size}px ${FONT_STACK}`;
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
}

function verticalGradient(ctx, x, y, w, h, from, to) {
  const gradient = ctx.createLinearGradient(x, y, x, y + h);
  gradient.addColorStop(0, from);
  gradient.addColorStop(1, to);
  return gradient;
}

/* ------------------------------------------------------------------ icons */

function iconSword(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.12);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-size * 0.34, size * 0.34);
  ctx.lineTo(size * 0.34, -size * 0.34);
  ctx.moveTo(-size * 0.1, -size * 0.12);
  ctx.lineTo(size * 0.16, size * 0.14);
  ctx.moveTo(-size * 0.42, size * 0.12);
  ctx.lineTo(-size * 0.12, size * 0.42);
  ctx.stroke();
  ctx.restore();
}

function iconShield(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.46);
  ctx.lineTo(size * 0.4, -size * 0.24);
  ctx.lineTo(size * 0.34, size * 0.16);
  ctx.quadraticCurveTo(0, size * 0.52, -size * 0.34, size * 0.16);
  ctx.lineTo(-size * 0.4, -size * 0.24);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function iconStar(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const radius = i % 2 === 0 ? size * 0.5 : size * 0.19;
    const angle = (Math.PI / 4) * i - Math.PI / 2;
    const px = Math.cos(angle) * radius;
    const py = Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function iconHeart(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  const s = size * 0.5;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.75);
  ctx.bezierCurveTo(-s * 1.5, -s * 0.2, -s * 0.55, -s * 1.15, 0, -s * 0.35);
  ctx.bezierCurveTo(s * 0.55, -s * 1.15, s * 1.5, -s * 0.2, 0, s * 0.75);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function iconBolt(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(size * 0.12, -size * 0.5);
  ctx.lineTo(-size * 0.3, size * 0.06);
  ctx.lineTo(size * 0.02, size * 0.06);
  ctx.lineTo(-size * 0.1, size * 0.5);
  ctx.lineTo(size * 0.34, -size * 0.08);
  ctx.lineTo(size * 0.02, -size * 0.08);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawIcon(ctx, kind, x, y, size, color) {
  if (kind === 'attack' || kind === 'sword') iconSword(ctx, x, y, size, color);
  else if (kind === 'defend' || kind === 'shield') iconShield(ctx, x, y, size, color);
  else if (kind === 'buff' || kind === 'star') iconStar(ctx, x, y, size, color);
  else if (kind === 'heart') iconHeart(ctx, x, y, size, color);
  else if (kind === 'energy') iconBolt(ctx, x, y, size, color);
}

/* -------------------------------------------------------------- backdrop */

function drawBackdrop(ctx, run) {
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  const glow = ctx.createRadialGradient(470, 210, 40, 470, 320, 720);
  glow.addColorStop(0, 'rgba(64, 82, 116, 0.30)');
  glow.addColorStop(0.55, 'rgba(22, 29, 42, 0.18)');
  glow.addColorStop(1, 'rgba(8, 10, 15, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Faint vault pillars, so the battlefield reads as a room rather than an empty box.
  ctx.save();
  ctx.strokeStyle = 'rgba(125, 138, 168, 0.10)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    const x = 60 + i * 148;
    ctx.beginPath();
    ctx.moveTo(x, 96);
    ctx.lineTo(x + 16, 500);
    ctx.stroke();
  }
  const floor = ctx.createLinearGradient(0, 470, 0, 520);
  floor.addColorStop(0, 'rgba(125, 138, 168, 0.16)');
  floor.addColorStop(1, 'rgba(125, 138, 168, 0)');
  ctx.fillStyle = floor;
  ctx.fillRect(LAYOUT.field.x, 468, LAYOUT.field.w, 46);
  ctx.restore();

  const room = ROOMS[run.room];
  if (room && room.kind === 'boss') {
    ctx.save();
    ctx.fillStyle = 'rgba(240, 180, 41, 0.05)';
    ctx.fillRect(LAYOUT.field.x, LAYOUT.field.y, LAYOUT.field.w, LAYOUT.field.h);
    ctx.restore();
  }
}

/* ---------------------------------------------------------------- header */

function drawHeader(ctx, run) {
  const head = LAYOUT.header;
  const slots = headerSlots();
  ctx.save();
  ctx.fillStyle = verticalGradient(ctx, head.x, head.y, head.w, head.h, '#151c28', '#10151f');
  roundRect(ctx, head.x, head.y, head.w, head.h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125, 138, 168, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Title block
  ctx.fillStyle = PALETTE.ink;
  ctx.font = font(23, 700);
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('DECKFALL', slots.title.x, slots.title.y + 16);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = font(13, 600);
  ctx.fillText('ASHFALL VAULT', slots.title.x, slots.title.y + 38);

  // Room counter + ten-step progress bar
  const roomLabel = `ROOM ${run.room + 1}/${ROOMS.length}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.font = font(20, 700);
  ctx.fillText(roomLabel, slots.progress.x, slots.progress.y - 4);
  const barY = slots.progress.y + 6;
  const stepW = slots.progress.w / ROOMS.length;
  for (let i = 0; i < ROOMS.length; i += 1) {
    const x = slots.progress.x + i * stepW;
    const cleared = i < run.room || run.status === 'victory';
    const current = i === run.room;
    ctx.fillStyle = cleared ? PALETTE.skill : current ? PALETTE.energy : 'rgba(125, 138, 168, 0.22)';
    roundRect(ctx, x + 1, barY, stepW - 4, 12, 4);
    ctx.fill();
    if (ROOMS[i].kind === 'boss') {
      ctx.fillStyle = cleared ? '#0d1017' : 'rgba(13, 16, 23, 0.55)';
      ctx.fillRect(x + stepW - 9, barY + 3, 4, 6);
    }
  }

  // Health: the number on its own line, the bar beneath it, block under the heart.
  const hp = slots.health;
  ctx.fillStyle = 'rgba(226, 87, 76, 0.12)';
  roundRect(ctx, hp.x, hp.y, hp.w, hp.h, 10);
  ctx.fill();
  iconHeart(ctx, hp.x + 20, hp.y + 20, 20, PALETTE.hp);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = font(22, 700);
  ctx.fillText(`${run.hp}`, hp.x + 38, hp.y + 20);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = font(12, 600);
  ctx.fillText(`/ ${run.maxHp}`, hp.x + 38 + ctx.measureText(`${run.hp}`).width + 4, hp.y + 22);
  const hpBar = { x: hp.x + 96, y: hp.y + 10, w: hp.w - 110, h: 9 };
  ctx.fillStyle = 'rgba(13, 16, 23, 0.75)';
  roundRect(ctx, hpBar.x, hpBar.y, hpBar.w, hpBar.h, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.hp;
  roundRect(ctx, hpBar.x, hpBar.y, Math.max(3, hpBar.w * (run.hp / run.maxHp)), hpBar.h, 5);
  ctx.fill();
  if (run.block > 0) {
    iconShield(ctx, hp.x + 20, hp.y + 38, 15, PALETTE.defense);
    ctx.fillStyle = PALETTE.defense;
    ctx.font = font(13, 700);
    ctx.fillText(`${run.block}`, hp.x + 34, hp.y + 40);
  }

  // Energy: a big number and one pip per point, so it reads at any size.
  const en = slots.energy;
  ctx.fillStyle = 'rgba(240, 180, 41, 0.12)';
  roundRect(ctx, en.x, en.y, en.w, en.h, 10);
  ctx.fill();
  iconBolt(ctx, en.x + 20, en.y + 22, 26, PALETTE.energy);
  ctx.fillStyle = PALETTE.energy;
  ctx.font = font(26, 700);
  ctx.fillText(`${run.energy}`, en.x + 38, en.y + 20);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = font(14, 600);
  ctx.fillText(`/${RULES.maxEnergy}`, en.x + 38 + ctx.measureText(`${run.energy}`).width + 4, en.y + 21);
  for (let i = 0; i < RULES.maxEnergy; i += 1) {
    const cx = en.x + 108 + i * 24;
    const cy = en.y + 22;
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < run.energy ? PALETTE.energy : 'rgba(240, 180, 41, 0.18)';
    ctx.fill();
    if (i < run.energy) {
      ctx.strokeStyle = 'rgba(255, 236, 190, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = font(12, 600);
  ctx.fillText('ENERGY', en.x + 12, en.y + 44);

  // Turn counter
  const turn = slots.turn;
  ctx.fillStyle = 'rgba(125, 138, 168, 0.12)';
  roundRect(ctx, turn.x, turn.y, turn.w, turn.h, 10);
  ctx.fill();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = font(12, 600);
  ctx.fillText('TURN', turn.x + 14, turn.y + 16);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = font(26, 700);
  ctx.fillText(`${run.turn}`, turn.x + 14, turn.y + 38);
  ctx.restore();
}

/* ------------------------------------------------------------ enemy card */

function drawEnemyArt(ctx, enemy, slot) {
  const cx = slot.x + slot.w / 2;
  const cy = slot.y + 92;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, 52, 0, Math.PI * 2);
  const halo = ctx.createRadialGradient(cx, cy - 10, 6, cx, cy, 56);
  halo.addColorStop(0, `${enemy.tint}44`);
  halo.addColorStop(1, 'rgba(10, 13, 19, 0)');
  ctx.fillStyle = halo;
  ctx.fill();

  ctx.fillStyle = enemy.tint;
  if (enemy.art === 'blob') {
    // A puddle of embers: ground shadow, dome, a hot core, two eyes, one tongue of flame.
    ctx.fillStyle = 'rgba(10, 13, 19, 0.4)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 44, 38, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = enemy.tint;
    ctx.beginPath();
    ctx.moveTo(cx - 40, cy + 26);
    ctx.bezierCurveTo(cx - 52, cy - 12, cx - 22, cy - 46, cx, cy - 40);
    ctx.bezierCurveTo(cx + 24, cy - 46, cx + 52, cy - 10, cx + 38, cy + 26);
    ctx.quadraticCurveTo(cx, cy + 46, cx - 40, cy + 26);
    ctx.fill();
    ctx.fillStyle = PALETTE.energy;
    ctx.beginPath();
    ctx.moveTo(cx - 6, cy - 34);
    ctx.quadraticCurveTo(cx - 14, cy - 54, cx - 2, cy - 62);
    ctx.quadraticCurveTo(cx + 6, cy - 46, cx + 4, cy - 34);
    ctx.fill();
    ctx.fillStyle = '#0d1017';
    ctx.beginPath();
    ctx.arc(cx - 12, cy - 6, 5, 0, Math.PI * 2);
    ctx.arc(cx + 12, cy - 6, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.energy;
    ctx.beginPath();
    ctx.arc(cx - 12, cy - 6, 2.4, 0, Math.PI * 2);
    ctx.arc(cx + 12, cy - 6, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0d1017';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy + 10, 8, 0.25, Math.PI - 0.25);
    ctx.stroke();
  } else if (enemy.art === 'beast') {
    // A low hound: body, four legs, jaw and a ridge of spikes.
    ctx.fillStyle = 'rgba(10, 13, 19, 0.4)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 34, 40, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = enemy.tint;
    ctx.beginPath();
    ctx.ellipse(cx - 2, cy + 8, 34, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    roundRect(ctx, cx - 30, cy + 20, 9, 18, 4);
    ctx.fill();
    roundRect(ctx, cx - 6, cy + 22, 9, 16, 4);
    ctx.fill();
    roundRect(ctx, cx + 18, cy + 20, 9, 18, 4);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - 24, cy - 4);
    ctx.lineTo(cx - 34, cy - 26);
    ctx.lineTo(cx - 14, cy - 14);
    ctx.moveTo(cx + 20, cy - 4);
    ctx.lineTo(cx + 30, cy - 26);
    ctx.lineTo(cx + 12, cy - 14);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 26, cy - 2, 13, 12, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0d1017';
    ctx.beginPath();
    ctx.moveTo(cx + 30, cy + 4);
    ctx.lineTo(cx + 40, cy + 12);
    ctx.lineTo(cx + 32, cy + 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.energy;
    ctx.beginPath();
    ctx.arc(cx + 26, cy - 5, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (enemy.art === 'knight') {
    // Pauldrons under a crested helm with a slit visor: the Ember Warden.
    ctx.fillStyle = 'rgba(10, 13, 19, 0.4)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 48, 30, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // shoulders
    ctx.fillStyle = enemy.tint;
    roundRect(ctx, cx - 38, cy + 14, 24, 20, 8);
    ctx.fill();
    roundRect(ctx, cx + 14, cy + 14, 24, 20, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(10, 13, 19, 0.45)';
    roundRect(ctx, cx - 38, cy + 24, 24, 10, 8);
    ctx.fill();
    roundRect(ctx, cx + 14, cy + 24, 24, 10, 8);
    ctx.fill();

    // torso: narrow, tapering into the shoulders
    ctx.fillStyle = enemy.tint;
    ctx.beginPath();
    ctx.moveTo(cx - 17, cy + 40);
    ctx.lineTo(cx - 20, cy + 6);
    ctx.quadraticCurveTo(cx, cy - 2, cx + 20, cy + 6);
    ctx.lineTo(cx + 17, cy + 40);
    ctx.closePath();
    ctx.fill();

    // neck gap, then the helm
    ctx.fillStyle = '#0b0e14';
    roundRect(ctx, cx - 12, cy - 6, 24, 12, 4);
    ctx.fill();
    ctx.fillStyle = enemy.tint;
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy + 2);
    ctx.lineTo(cx - 22, cy - 18);
    ctx.quadraticCurveTo(cx - 20, cy - 40, cx, cy - 40);
    ctx.quadraticCurveTo(cx + 20, cy - 40, cx + 22, cy - 18);
    ctx.lineTo(cx + 22, cy + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(10, 13, 19, 0.55)';
    roundRect(ctx, cx - 24, cy - 2, 48, 7, 3);
    ctx.fill();

    ctx.fillStyle = '#0b0e14';
    roundRect(ctx, cx - 21, cy - 14, 42, 13, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.energy;
    roundRect(ctx, cx - 16, cy - 10, 11, 4, 2);
    ctx.fill();
    roundRect(ctx, cx + 5, cy - 10, 11, 4, 2);
    ctx.fill();

    ctx.strokeStyle = PALETTE.energy;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 1, cy - 43);
    ctx.quadraticCurveTo(cx + 8, cy - 58, cx + 18, cy - 48);
    ctx.stroke();
  } else if (enemy.art === 'eye') {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 46, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(10, 13, 19, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 6, 46, 22, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#0d1017';
    ctx.beginPath();
    ctx.arc(cx, cy, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = enemy.tint;
    ctx.beginPath();
    ctx.arc(cx, cy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0d1017';
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.beginPath();
    ctx.arc(cx - 4, cy - 5, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // boss: a horned mask with a slit visor
    ctx.beginPath();
    ctx.moveTo(cx - 44, cy + 40);
    ctx.lineTo(cx - 36, cy - 26);
    ctx.lineTo(cx - 16, cy - 44);
    ctx.lineTo(cx, cy - 30);
    ctx.lineTo(cx + 16, cy - 44);
    ctx.lineTo(cx + 36, cy - 26);
    ctx.lineTo(cx + 44, cy + 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0d1017';
    ctx.fillRect(cx - 26, cy - 6, 52, 10);
    ctx.fillStyle = PALETTE.energy;
    ctx.fillRect(cx - 22, cy - 4, 12, 6);
    ctx.fillRect(cx + 10, cy - 4, 12, 6);
  }
  ctx.restore();
}

function drawIntentRibbon(ctx, enemy, slot) {
  const tone = intentTone(enemy);
  const color = tone === 'attack' ? PALETTE.attack
    : tone === 'warn' ? '#f0a04b'
      : tone === 'defense' ? PALETTE.defense
        : tone === 'energy' ? PALETTE.energy : PALETTE.muted;
  const ribbon = { x: slot.x + 2, y: slot.y - 56, w: slot.w - 4, h: 48 };
  ctx.save();
  ctx.shadowColor = `${color}66`;
  ctx.shadowBlur = 14;
  ctx.fillStyle = 'rgba(13, 16, 23, 0.92)';
  roundRect(ctx, ribbon.x, ribbon.y, ribbon.w, ribbon.h, 10);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  roundRect(ctx, ribbon.x, ribbon.y, ribbon.w, ribbon.h, 10);
  ctx.stroke();

  const iconKind = enemy.intent ? enemy.intent.kind : 'star';
  drawIcon(ctx, iconKind, ribbon.x + 24, ribbon.y + ribbon.h / 2, 24, color);
  ctx.fillStyle = color;
  ctx.font = font(26, 700);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(intentText(enemy), ribbon.x + 44, ribbon.y + 18);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = font(12, 600);
  ctx.fillText(intentNote(enemy).toUpperCase(), ribbon.x + 44, ribbon.y + 37);
  if (enemy.intent && enemy.intent.kind === 'attack' && intentDamage(enemy) >= 12) {
    ctx.fillStyle = PALETTE.attack;
    ctx.font = font(12, 700);
    ctx.textAlign = 'right';
    ctx.fillText('DANGER', ribbon.x + ribbon.w - 12, ribbon.y + 20);
    ctx.textAlign = 'left';
  }
  ctx.restore();
}

function drawEnemyCard(ctx, enemy, slot) {
  const boss = enemy.boss;
  const fill = verticalGradient(ctx, slot.x, slot.y, slot.w, slot.h, '#1a212e', '#12161f');
  ctx.save();
  ctx.fillStyle = fill;
  roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 16);
  ctx.fill();
  ctx.strokeStyle = boss ? PALETTE.energy : enemy.elite ? PALETTE.attack : 'rgba(125, 138, 168, 0.34)';
  ctx.lineWidth = boss ? 2.4 : enemy.elite ? 2 : 1.4;
  ctx.stroke();

  if (boss || enemy.elite) {
    ctx.fillStyle = boss ? PALETTE.energy : PALETTE.attack;
    roundRect(ctx, slot.x + slot.w - 74, slot.y + 10, 62, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#0d1017';
    ctx.font = font(11, 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(boss ? 'BOSS' : 'ELITE', slot.x + slot.w - 43, slot.y + 21);
    ctx.textAlign = 'left';
  }

  drawEnemyArt(ctx, enemy, slot);

  ctx.fillStyle = PALETTE.ink;
  ctx.font = font(boss ? 19 : 17, 700);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(enemy.name, slot.x + slot.w / 2, slot.y + 158);

  // Health bar with its number inside
  const bar = { x: slot.x + 14, y: slot.y + 178, w: slot.w - 28, h: 18 };
  ctx.fillStyle = 'rgba(13, 16, 23, 0.85)';
  roundRect(ctx, bar.x, bar.y, bar.w, bar.h, 9);
  ctx.fill();
  const ratio = enemy.hp / enemy.maxHp;
  ctx.fillStyle = ratio > 0.5 ? PALETTE.hp : ratio > 0.25 ? '#f0a04b' : '#c23a30';
  roundRect(ctx, bar.x + 2, bar.y + 2, Math.max(4, (bar.w - 4) * ratio), bar.h - 4, 7);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = font(12, 700);
  ctx.fillText(`${enemy.hp}/${enemy.maxHp}`, bar.x + bar.w / 2, bar.y + bar.h / 2 + 1);

  // Status chips: block, poison, vulnerable, power
  let chipX = slot.x + 14;
  const chipY = slot.y + 208;
  const chip = (label, color, glyph) => {
    ctx.font = font(12, 700);
    const width = ctx.measureText(label).width + (glyph ? 22 : 12);
    ctx.fillStyle = `${color}26`;
    roundRect(ctx, chipX, chipY, width, 20, 10);
    ctx.fill();
    ctx.strokeStyle = `${color}88`;
    ctx.lineWidth = 1;
    ctx.stroke();
    if (glyph) drawIcon(ctx, glyph, chipX + 11, chipY + 10, 14, color);
    ctx.fillStyle = color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, chipX + (glyph ? 22 : 8), chipY + 11);
    chipX += width + 6;
  };
  if (enemy.block > 0) chip(`${enemy.block}`, PALETTE.defense, 'shield');
  if (enemy.poison > 0) chip(`${enemy.poison}`, PALETTE.skill, 'star');
  if (enemy.vulnerable > 0) chip(`${enemy.vulnerable}`, PALETTE.attack, 'sword');
  if (enemy.power > 0) chip(`+${enemy.power}`, PALETTE.energy, 'star');

  ctx.fillStyle = PALETTE.muted;
  ctx.font = font(11, 600);
  ctx.textAlign = 'center';
  ctx.fillText(enemy.intent ? enemy.intent.label.toUpperCase() : 'WAITING', slot.x + slot.w / 2, slot.y + slot.h - 12);
  ctx.textAlign = 'left';
  ctx.restore();

  const hit = flashOf(ctx.__fx ?? null, `enemy:${enemy.slot}`);
  if (hit > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255, 255, 255, ${hit * 0.22})`;
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 16);
    ctx.fill();
    ctx.restore();
  }
}

function drawField(ctx, run, view) {
  const field = LAYOUT.field;
  const room = ROOMS[run.room];
  const living = livingEnemies(run);
  const slots = enemySlots(living.length);

  // Room identity in the corner, so the frame says where in the run you are.
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = font(12, 800);
  ctx.fillText(`${room.kind.toUpperCase()} · ${room.name.toUpperCase()}`, field.x + 24, field.y + 22);
  ctx.fillStyle = 'rgba(125, 138, 168, 0.62)';
  ctx.font = font(12, 500);
  ctx.fillText(room.flavor ?? '', field.x + 24, field.y + 42);
  const phase = run.status === 'fight'
    ? `TURN ${run.turn} · ${run.hand.length} IN HAND · ${run.energy} ENERGY LEFT`
    : `${run.status.toUpperCase()} · ROOM ${run.room + 1} OF ${ROOMS.length}`;
  ctx.fillText(phase, field.x + 24, field.y + field.h - 18);
  ctx.restore();

  for (let i = 0; i < living.length; i += 1) {
    if (view.target === i && run.status === 'fight') {
      ctx.save();
      ctx.strokeStyle = PALETTE.energy;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      roundRect(ctx, slots[i].x - 7, slots[i].y - 7, slots[i].w + 14, slots[i].h + 14, 19);
      ctx.stroke();
      ctx.restore();
    }
    drawIntentRibbon(ctx, living[i], slots[i]);
    drawEnemyCard(ctx, living[i], slots[i]);
  }
  if (run.status === 'reward' || run.status === 'treasure') {
    ctx.fillStyle = 'rgba(13, 16, 23, 0.55)';
    ctx.fillRect(field.x, field.y, field.w, field.h);
  }
}

/* ------------------------------------------------------------- hand tray */

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawCardFace(ctx, item, slot, run, unusual) {
  const definition = CARDS[item.id];
  const style = TYPE_STYLE[definition.type];
  const affordable = definition.cost <= run.energy;
  const lift = unusual.hover ? 18 : 0;
  const x = slot.x;
  const y = slot.y - lift;
  const w = slot.w;
  const h = slot.h;

  ctx.save();
  if (!affordable) ctx.globalAlpha = 0.62;
  ctx.shadowColor = unusual.hover ? `${style.color}99` : 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = unusual.hover ? 26 : 12;
  ctx.shadowOffsetY = unusual.hover ? 4 : 6;

  ctx.fillStyle = verticalGradient(ctx, x, y, w, h, '#1a212e', '#12161f');
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // Type stripe along the top and a matching hairline border
  ctx.fillStyle = style.color;
  roundRect(ctx, x + 1, y + 1, w - 2, 8, 5);
  ctx.fill();
  ctx.strokeStyle = affordable ? style.color : 'rgba(125, 138, 168, 0.5)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();

  ctx.fillStyle = style.color;
  ctx.font = font(11, 800);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(style.label, x + 42, y + 22);

  ctx.fillStyle = PALETTE.ink;
  ctx.font = font(19, 700);
  ctx.fillText(definition.name, x + 14, y + 52);

  // Type glyph, big and centred, echoing the enemy art so cards read at a glance
  ctx.save();
  ctx.globalAlpha = affordable ? 0.9 : 0.55;
  drawIcon(ctx, definition.type === 'attack' ? 'sword' : definition.type === 'defense' ? 'shield' : 'star',
    x + w / 2, y + 116, 54, style.color);
  ctx.restore();

  ctx.strokeStyle = 'rgba(125, 138, 168, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 150);
  ctx.lineTo(x + w - 14, y + 150);
  ctx.stroke();

  ctx.fillStyle = affordable ? '#c8d3e8' : PALETTE.muted;
  ctx.font = font(15, 500);
  ctx.textBaseline = 'top';
  const lines = wrapText(ctx, definition.text, w - 26);
  lines.slice(0, 3).forEach((line, i) => {
    ctx.fillText(line, x + 14, y + 162 + i * 19);
  });

  // Cost gem, top-left, energy-coloured
  const gem = { x: x + 4, y: y + 4, r: 21 };
  ctx.save();
  ctx.shadowColor = 'rgba(240, 180, 41, 0.55)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(gem.x, gem.y, gem.r, 0, Math.PI * 2);
  ctx.fillStyle = affordable ? PALETTE.energy : '#4a4330';
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = affordable ? '#171206' : '#8a8574';
  ctx.font = font(21, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${definition.cost}`, gem.x, gem.y + 1);

  if (!affordable) {
    ctx.fillStyle = 'rgba(13, 16, 23, 0.62)';
    roundRect(ctx, x + 1, y + 1, w - 2, h - 2, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = font(12, 800);
    ctx.fillText('NOT ENOUGH ENERGY', gem.x + 4, y + h - 18);
  }
  ctx.restore();
}

function drawHandTray(ctx, run, view) {
  const tray = LAYOUT.hand;
  ctx.save();
  ctx.fillStyle = verticalGradient(ctx, tray.x, tray.y, tray.w, tray.h, 'rgba(21, 28, 40, 0.92)', 'rgba(13, 16, 23, 0.92)');
  roundRect(ctx, tray.x, tray.y, tray.w, tray.h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125, 138, 168, 0.2)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = PALETTE.muted;
  ctx.font = font(12, 700);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`HAND ${run.hand.length}`, tray.x + 16, tray.y + 16);
  ctx.restore();

  const slots = handSlots(run.hand.length);
  for (let i = 0; i < run.hand.length; i += 1) {
    drawCardFace(ctx, run.hand[i], slots[i], run, { hover: view.hoverCard === i });
  }
}

/* ------------------------------------------------------------------ rail */

function drawMapPanel(ctx, run) {
  const panel = railSections().map;
  ctx.save();
  ctx.fillStyle = verticalGradient(ctx, panel.x, panel.y, panel.w, panel.h, '#151c28', '#10151f');
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125, 138, 168, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = PALETTE.muted;
  ctx.font = font(12, 800);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('VAULT MAP', panel.x + 16, panel.y + 20);

  const nodes = mapNodes(run);
  const top = panel.y + 46;
  const step = (panel.h - 66) / (nodes.length - 1);
  const points = nodes.map((node, i) => ({
    node,
    x: panel.x + panel.w / 2 + (i % 2 === 0 ? -56 : 56),
    y: panel.y + panel.h - 24 - i * step,
  }));

  // Connectors first, so nodes sit on top of them
  ctx.lineWidth = 3;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    ctx.strokeStyle = b.node.state === 'ahead' ? 'rgba(125, 138, 168, 0.3)' : 'rgba(87, 199, 138, 0.75)';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  for (const point of points) {
    const { node } = point;
    const current = node.state === 'current';
    const done = node.state === 'done';
    const radius = node.kind === 'boss' ? 15 : node.kind === 'elite' ? 12 : 10;
    if (current) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius + 8, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(240, 180, 41, 0.22)';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
    ctx.fillStyle = done ? PALETTE.skill
      : current ? PALETTE.energy
        : node.kind === 'boss' ? 'rgba(226, 87, 76, 0.25)' : 'rgba(26, 33, 46, 1)';
    ctx.fill();
    ctx.strokeStyle = done ? '#2f7a55'
      : current ? '#fff0c2'
        : node.kind === 'boss' ? PALETTE.attack : 'rgba(125, 138, 168, 0.5)';
    ctx.lineWidth = current ? 3 : 2;
    ctx.stroke();

    if (node.kind === 'boss') {
      drawIcon(ctx, 'sword', point.x, point.y, 16, done ? '#0d1017' : PALETTE.attack);
    } else if (node.kind === 'treasure') {
      drawIcon(ctx, 'star', point.x, point.y, 14, done ? '#0d1017' : PALETTE.energy);
    }

    ctx.fillStyle = done ? PALETTE.skill : current ? PALETTE.energy : PALETTE.muted;
    ctx.font = font(11, 700);
    ctx.textAlign = point.x < panel.x + panel.w / 2 ? 'right' : 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${node.index + 1}`, point.x + (point.x < panel.x + panel.w / 2 ? -radius - 8 : radius + 8), point.y);
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.muted;
  ctx.font = font(10, 600);
  ctx.fillText('FILLED = CLEARED   RING = HERE', panel.x + 16, panel.y + panel.h - 10);
  ctx.restore();
}

function drawDeckPanel(ctx, run) {
  const panel = railSections().deck;
  ctx.save();
  ctx.fillStyle = verticalGradient(ctx, panel.x, panel.y, panel.w, panel.h, '#151c28', '#10151f');
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125, 138, 168, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = PALETTE.muted;
  ctx.font = font(12, 800);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('DECK', panel.x + 16, panel.y + 20);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = font(20, 700);
  ctx.textAlign = 'right';
  ctx.fillText(`${run.deck.length}`, panel.x + panel.w - 16, panel.y + 20);

  const counts = deckCounts(run);
  ctx.textAlign = 'left';
  const shown = counts.slice(0, 5);
  shown.forEach((row, i) => {
    const y = panel.y + 46 + i * 22;
    const style = TYPE_STYLE[row.type];
    ctx.fillStyle = style.color;
    ctx.beginPath();
    ctx.arc(panel.x + 24, y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = font(13, 600);
    ctx.fillText(`${row.count}x  ${row.name}`, panel.x + 34, y);
    ctx.fillStyle = PALETTE.energy;
    ctx.font = font(12, 700);
    ctx.textAlign = 'right';
    ctx.fillText(`${row.cost}`, panel.x + panel.w - 20, y);
    ctx.textAlign = 'left';
  });
  const footY = panel.y + panel.h - 16;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = font(11, 600);
  ctx.fillText('DRAW', panel.x + 16, footY);
  ctx.fillStyle = PALETTE.defense;
  ctx.font = font(17, 700);
  ctx.fillText(`${run.draw.length}`, panel.x + 60, footY);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = font(11, 600);
  ctx.fillText('DISCARD', panel.x + 118, footY);
  ctx.fillStyle = PALETTE.attack;
  ctx.font = font(17, 700);
  ctx.fillText(`${run.discard.length}`, panel.x + 190, footY);
  ctx.restore();
}

function drawControls(ctx) {
  const panel = railSections().controls;
  ctx.save();
  ctx.fillStyle = verticalGradient(ctx, panel.x, panel.y, panel.w, panel.h, '#151c28', '#10151f');
  roundRect(ctx, panel.x, panel.y, panel.w, panel.h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125, 138, 168, 0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = PALETTE.muted;
  ctx.font = font(12, 800);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('CONTROLS', panel.x + 16, panel.y + 20);

  const rows = [
    ['CLICK CARD', 'play it'],
    ['CLICK ENEMY', 'aim next card'],
    ['1 – 5', 'play card in slot'],
    ['SPACE', 'end turn'],
    ['R', 'restart the run'],
  ];
  rows.forEach((row, i) => {
    const y = panel.y + 42 + i * 18;
    ctx.fillStyle = PALETTE.ink;
    ctx.font = font(11, 700);
    ctx.fillText(row[0], panel.x + 16, y);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = font(11, 500);
    ctx.fillText(row[1], panel.x + 124, y);
  });
  ctx.restore();
}

/** The end-turn button sits under the rail, where no card can ever land on it. */
function drawEndTurnPanel(ctx, run) {
  const button = endTurnButton();
  const active = run.status === 'fight';
  ctx.save();
  ctx.fillStyle = active
    ? verticalGradient(ctx, button.x, button.y, button.w, button.h, '#2b3748', '#212a3a')
    : 'rgba(40, 48, 64, 0.6)';
  roundRect(ctx, button.x, button.y, button.w, button.h, 14);
  ctx.fill();
  ctx.strokeStyle = active ? 'rgba(240, 180, 41, 0.75)' : 'rgba(125, 138, 168, 0.28)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = active ? PALETTE.energy : PALETTE.muted;
  ctx.font = font(17, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('END TURN', button.x + button.w / 2 - 18, button.y + button.h / 2);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = font(11, 700);
  ctx.textAlign = 'right';
  ctx.fillText('SPACE', button.x + button.w - 18, button.y + button.h / 2);
  ctx.restore();
}

/* -------------------------------------------------------------- overlays */

function drawBanner(ctx, run) {
  const bannerFx = run.fx.banner;
  if (!bannerFx) return;
  const alpha = Math.min(1, bannerFx.life / bannerFx.max * 1.6);
  const color = bannerFx.tone === 'attack' ? PALETTE.attack : PALETTE.ink;
  const field = LAYOUT.field;
  const w = 440;
  const x = field.x + field.w / 2 - w / 2;
  const y = field.y + field.h - 58;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(13, 16, 23, 0.88)';
  roundRect(ctx, x, y, w, 44, 12);
  ctx.fill();
  ctx.strokeStyle = bannerFx.tone === 'attack' ? PALETTE.attack : 'rgba(125, 138, 168, 0.4)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.font = font(24, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(bannerFx.text, field.x + field.w / 2, y + 23);
  ctx.restore();
}

function drawToasts(ctx, run) {
  const field = LAYOUT.field;
  const x = field.x + 24;
  run.fx.toasts.slice(-3).forEach((item, i) => {
    const y = field.y + field.h - 104 - i * 30;
    ctx.save();
    ctx.font = font(13, 700);
    const width = Math.min(268, ctx.measureText(item.text).width + 26);
    ctx.globalAlpha = Math.min(1, item.life / item.max * 2);
    ctx.fillStyle = 'rgba(13, 16, 23, 0.86)';
    roundRect(ctx, x, y, width, 26, 13);
    ctx.fill();
    ctx.strokeStyle = 'rgba(125, 138, 168, 0.24)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = item.color;
    ctx.font = font(13, 700);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.text, x + 12, y + 14);
    ctx.restore();
  });
}

function drawFloats(ctx, run) {
  for (const item of run.fx.floats) {
    const alpha = Math.max(0, Math.min(1, item.life / item.max * 1.4));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = item.color;
    ctx.font = font(item.size, 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
    ctx.shadowBlur = 8;
    ctx.fillText(item.text, item.x, item.y);
    ctx.restore();
  }
}

function drawReward(ctx, run, view) {
  if (run.status !== 'reward' && run.status !== 'treasure') return;
  const card = CARDS[run.reward];
  ctx.save();
  ctx.fillStyle = 'rgba(8, 10, 15, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 520;
  const h = 300;
  const x = (VIEW.width - w) / 2;
  const y = 210;
  ctx.fillStyle = verticalGradient(ctx, x, y, w, h, '#1c2433', '#10151f');
  roundRect(ctx, x, y, w, h, 20);
  ctx.fill();
  ctx.strokeStyle = PALETTE.energy;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.energy;
  ctx.font = font(15, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(run.status === 'treasure' ? 'SEALED CACHE OPENED' : 'ROOM CLEARED', VIEW.width / 2, y + 34);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = font(26, 700);
  ctx.fillText(card.name, VIEW.width / 2, y + 74);
  ctx.fillStyle = TYPE_STYLE[card.type].color;
  ctx.font = font(13, 700);
  ctx.fillText(`${TYPE_STYLE[card.type].label} · COST ${card.cost}`, VIEW.width / 2, y + 102);
  ctx.fillStyle = '#c8d3e8';
  ctx.font = font(16, 500);
  ctx.fillText(card.text, VIEW.width / 2, y + 134);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = font(12, 600);
  ctx.fillText('ADD IT TO THE DECK, OR WALK ON WITHOUT IT', VIEW.width / 2, y + 166);

  const take = { x: VIEW.width / 2 - 198, y: y + h - 82, w: 180, h: 52 };
  const skip = { x: VIEW.width / 2 + 18, y: y + h - 82, w: 180, h: 52 };
  ctx.fillStyle = PALETTE.skill;
  roundRect(ctx, take.x, take.y, take.w, take.h, 12);
  ctx.fill();
  ctx.fillStyle = '#08130d';
  ctx.font = font(16, 800);
  ctx.fillText('TAKE  [1]', take.x + take.w / 2, take.y + take.h / 2);
  ctx.fillStyle = 'rgba(125, 138, 168, 0.24)';
  roundRect(ctx, skip.x, skip.y, skip.w, skip.h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(125, 138, 168, 0.6)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('SKIP  [2]', skip.x + skip.w / 2, skip.y + skip.h / 2);
  ctx.restore();
}

function drawEnding(ctx, run) {
  if (run.status !== 'victory' && run.status !== 'defeat') return;
  const win = run.status === 'victory';
  ctx.save();
  ctx.fillStyle = 'rgba(8, 10, 15, 0.86)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const w = 660;
  const h = 420;
  const x = (VIEW.width - w) / 2;
  const y = 170;
  const accent = win ? PALETTE.energy : PALETTE.attack;
  ctx.fillStyle = verticalGradient(ctx, x, y, w, h, '#1c2433', '#0d1017');
  roundRect(ctx, x, y, w, h, 22);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accent;
  ctx.font = font(64, 800);
  ctx.fillText(win ? 'VICTORY' : 'DEFEAT', VIEW.width / 2, y + 92);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = font(14, 700);
  ctx.fillText(win ? 'THE VAULTKEEPER FALLS' : 'THE VAULT KEEPS ITS OWN', VIEW.width / 2, y + 138);

  const rows = [
    ['ROOMS CLEARED', `${run.roomsCleared} / ${ROOMS.length}`],
    ['DAMAGE DEALT', `${run.totalDamage}`],
    ['TURNS TAKEN', `${run.turnsPlayed}`],
    ['DECK SIZE', `${run.deck.length}`],
  ];
  rows.forEach((row, i) => {
    const ry = y + 190 + i * 38;
    ctx.fillStyle = 'rgba(125, 138, 168, 0.14)';
    roundRect(ctx, x + 80, ry - 15, w - 160, 30, 8);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = font(13, 700);
    ctx.fillText(row[0], x + 96, ry);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.ink;
    ctx.font = font(17, 700);
    ctx.fillText(row[1], x + w - 96, ry);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = font(14, 700);
  ctx.fillText('PRESS R TO DESCEND AGAIN', VIEW.width / 2, y + h - 34);
  ctx.restore();
}

/* ------------------------------------------------------------- top level */

/** Draw one frame. `view` carries hover/target/time hints; nothing here mutates the run. */
export function drawScene(ctx, run, view) {
  ctx.__fx = run.fx;
  const shake = shakeOffset(run.fx, view.time ?? 0);
  ctx.save();
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawBackdrop(ctx, run);
  ctx.translate(shake.x, shake.y);
  drawBanner(ctx, run);
  drawField(ctx, run, view);
  drawHandTray(ctx, run, view);
  drawMapPanel(ctx, run);
  drawDeckPanel(ctx, run);
  drawControls(ctx);
  drawEndTurnPanel(ctx, run);
  drawHeader(ctx, run);
  drawFloats(ctx, run);
  drawToasts(ctx, run);
  drawReward(ctx, run, view);
  drawEnding(ctx, run);
  ctx.restore();
}

/** Hit-test helpers the input module needs, re-exported so it depends on one place. */
export { inside, enemySlots, handSlots, endTurnButton };
