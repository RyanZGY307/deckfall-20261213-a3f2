// The run and the fight: deck, hand, energy, block, damage, room progression and the ending.
// Rules live here; enemies only choose intents (enemy.js) and rendering only reads this state.

import { CARDS, ENEMIES, LAYOUT, REWARD_POOL, ROOMS, RULES, STARTER_DECK } from './config.js';
import { createFx, float, flash, shake, toast, banner } from './fx.js';
import { makeStream, pick, seedFromParam, shuffle } from './random.js';
import { rollIntent } from './enemy.js';
import { enemySlots } from './layout.js';

let nextUid = 1;

/** A fresh run: starting deck, full health, room one, first hand already drawn. */
export function newRun(seedText) {
  const seed = seedFromParam(seedText);
  const run = {
    seed,
    seedText: seedText === null || seedText === '' ? '1' : String(seedText),
    rand: makeStream(seed, 11),
    rewardRand: makeStream(seed, 23),
    status: 'fight',
    room: 0,
    roomsCleared: 0,
    hp: RULES.startHp,
    maxHp: RULES.startHp,
    block: 0,
    dodge: 0,
    vulnerable: 0,
    energy: RULES.energyPerTurn,
    maxEnergy: RULES.maxEnergy,
    turn: 1,
    totalDamage: 0,
    turnsPlayed: 0,
    deck: STARTER_DECK.slice(),
    draw: [],
    hand: [],
    discard: [],
    exhaust: [],
    enemies: [],
    reward: null,
    lastRoom: null,
    fx: createFx(),
    log: [],
    time: 0,
  };
  startRoom(run, 0);
  return run;
}

function makeCard(id) {
  return { uid: nextUid++, id };
}

function shuffleDeck(run, cards) {
  return shuffle(cards, run.rand);
}

/** Enter room `index`: build enemies, shuffle the deck, deal the opening hand. */
export function startRoom(run, index) {
  run.room = index;
  run.status = 'fight';
  run.reward = null;
  run.block = 0;
  run.dodge = 0;
  run.energy = run.maxEnergy;
  run.turn = 1;
  run.hand = [];
  run.discard = [];
  run.exhaust = [];
  run.enemies = ROOMS[index].enemies.map((key, slot) => spawnEnemy(run, key, slot));
  const pile = shuffleDeck(run, run.deck.map(makeCard));
  run.draw = pile;
  run.lastRoom = index;
  if (ROOMS[index].kind === 'treasure') {
    run.status = 'treasure';
    run.reward = pick([ROOMS[index].reward, 'focus', 'dodge'], run.rewardRand);
    run.log.push(`Room ${index + 1}: a sealed cache holds ${CARDS[run.reward].name}.`);
    return;
  }
  drawCards(run, RULES.handSize);
  run.log.push(`Room ${index + 1}: ${ROOMS[index].name}.`);
}

function spawnEnemy(run, key, slot) {
  const base = ENEMIES[key];
  const enemy = {
    key,
    slot,
    name: base.name,
    art: base.art,
    tint: base.tint,
    elite: Boolean(base.elite),
    boss: Boolean(base.boss),
    hp: base.hp,
    maxHp: base.hp,
    block: 0,
    vulnerable: 0,
    poison: 0,
    power: 0,
    step: slot % base.moves.length,
    intent: null,
    dead: false,
    shakeHint: 0,
  };
  enemy.intent = rollIntent(enemy, base);
  return enemy;
}

/** Draw up to `count` cards, reshuffling the discard pile when the draw pile runs dry. */
export function drawCards(run, count) {
  let drawn = 0;
  for (let i = 0; i < count; i += 1) {
    if (run.draw.length === 0) {
      if (run.discard.length === 0) break;
      run.draw = shuffleDeck(run, run.discard);
      run.discard = [];
    }
    const card = run.draw.pop();
    if (!card) break;
    if (run.hand.length >= 8) {
      run.discard.push(card);
      continue;
    }
    run.hand.push(card);
    drawn += 1;
  }
  return drawn;
}

export function cardOf(handItem) {
  return CARDS[handItem.id];
}

export function canPlay(run, handItem) {
  return Boolean(handItem) && run.status === 'fight' && cardOf(handItem).cost <= run.energy;
}

/** Play the hand card at `handIndex`, aimed at the living enemy at `targetIndex` (or the first). */
export function playCard(run, handIndex, targetIndex) {
  if (run.status !== 'fight') return { ok: false, reason: 'not fighting' };
  const handItem = run.hand[handIndex];
  if (!handItem) return { ok: false, reason: 'no such card' };
  const definition = cardOf(handItem);
  if (definition.cost > run.energy) {
    toast(run.fx, `Need ${definition.cost} energy`, '#f0b429');
    return { ok: false, reason: 'energy' };
  }
  const target = livingEnemies(run)[targetIndex] ?? livingEnemies(run)[0] ?? null;
  run.energy -= definition.cost;
  run.hand.splice(handIndex, 1);
  if (definition.effects.some((e) => e.kind === 'exhaust')) {
    run.exhaust.push(handItem);
  } else {
    run.discard.push(handItem);
  }
  applyEffects(run, definition, target);
  run.log.push(`Played ${definition.name}.`);
  checkFightEnd(run);
  return { ok: true, card: definition, target: target ? target.name : null };
}

function applyEffects(run, definition, target) {
  for (const effect of definition.effects) {
    switch (effect.kind) {
      case 'damage':
        if (target) hitEnemy(run, target, effect.amount);
        break;
      case 'damageAll':
        for (const enemy of livingEnemies(run)) hitEnemy(run, enemy, effect.amount);
        break;
      case 'block':
        run.block += effect.amount;
        float(run.fx, LAYOUT.field.x + 96, LAYOUT.field.y + LAYOUT.field.h - 120, `+${effect.amount}`, '#4c8ce2', 26);
        break;
      case 'draw':
        drawCards(run, effect.amount);
        break;
      case 'dodge':
        run.dodge += effect.amount;
        break;
      case 'poison':
        if (target) {
          target.poison += effect.amount;
          float(run.fx, enemyCardCentre(run, target).x, enemyCardCentre(run, target).y + 20, `${effect.amount} poison`, '#57c78a', 24);
        }
        break;
      case 'vulnerable':
        if (target) target.vulnerable += effect.amount;
        break;
      case 'energy':
        run.energy += effect.amount;
        break;
      default:
        break;
    }
  }
}

export function livingEnemies(run) {
  return run.enemies.filter((enemy) => !enemy.dead);
}

/** Damage an enemy: vulnerable widens it, block soaks it, the rest comes off health. */
export function hitEnemy(run, enemy, amount) {
  const scaled = enemy.vulnerable > 0 ? Math.round(amount * RULES.vulnerableFactor) : amount;
  const soaked = Math.min(enemy.block, scaled);
  enemy.block -= soaked;
  const dealt = scaled - soaked;
  enemy.hp = Math.max(0, enemy.hp - dealt);
  run.totalDamage += dealt;
  const centre = enemyCardCentre(run, enemy);
  flash(run.fx, `enemy:${enemy.slot}`, '#ffffff', 0.3);
  float(run.fx, centre.x, centre.y - 84, `-${dealt}`, '#e2574c', 34);
  shake(run.fx, Math.min(7, 2 + dealt * 0.22));
  if (enemy.hp <= 0) {
    enemy.dead = true;
    toast(run.fx, `${enemy.name} falls`, '#f0b429');
  }
}

/** Damage the player, through block and Dodge. Returns the health actually lost. */
export function hitPlayer(run, amount, source) {
  let incoming = amount;
  if (run.dodge > 0) {
    incoming = Math.max(1, Math.round(incoming * RULES.dodgeFactor));
    run.dodge -= 1;
    toast(run.fx, 'Dodged — half damage', '#57c78a');
  }
  const soaked = Math.min(run.block, incoming);
  run.block -= soaked;
  const lost = incoming - soaked;
  run.hp = Math.max(0, run.hp - lost);
  flash(run.fx, 'player', '#e2574c', 0.35);
  float(run.fx, LAYOUT.field.x + 120, LAYOUT.field.y + 150, `-${lost}`, '#e2574c', 32);
  shake(run.fx, Math.min(9, 3 + lost * 0.3));
  if (run.hp <= 0) {
    run.status = 'defeat';
    run.log.push(`Felled by ${source}.`);
  }
  return lost;
}

function enemyCardCentre(run, enemy) {
  const living = livingEnemies(run);
  const index = Math.max(0, living.indexOf(enemy));
  const slot = enemySlots(living.length)[index];
  return slot ? { x: slot.cx, y: slot.cy } : { x: LAYOUT.field.x + LAYOUT.field.w / 2, y: 250 };
}

/** The player's turn is over: discard the hand, let every enemy act, tick poison, redraw. */
export function endTurn(run) {
  if (run.status !== 'fight') return;
  run.turnsPlayed += 1;
  for (const card of run.hand) run.discard.push(card);
  run.hand = [];
  banner(run.fx, 'ENEMY TURN', 'attack', 0.9);
  run.block = 0;

  for (const enemy of livingEnemies(run)) {
    enemy.block = 0;
    executeIntent(run, enemy);
  }
  if (run.status === 'defeat') return;

  for (const enemy of livingEnemies(run)) {
    if (enemy.poison > 0) {
      enemy.hp = Math.max(0, enemy.hp - enemy.poison);
      run.totalDamage += enemy.poison;
      float(run.fx, enemyCardCentre(run, enemy).x, enemyCardCentre(run, enemy).y - 30, `${enemy.poison}`, '#57c78a', 26);
      enemy.poison = Math.max(0, enemy.poison - 1);
      if (enemy.hp <= 0) enemy.dead = true;
    }
    if (enemy.dead) continue;
    enemy.vulnerable = Math.max(0, enemy.vulnerable - 1);
  }

  checkFightEnd(run);
  if (run.status !== 'fight') return;

  run.turn += 1;
  run.energy = run.maxEnergy;
  drawCards(run, RULES.handSize);
}

function executeIntent(run, enemy) {
  const base = ENEMIES[enemy.key];
  const move = enemy.intent;
  if (!move) return;
  if (move.kind === 'attack') {
    const hits = move.hits ?? 1;
    for (let i = 0; i < hits; i += 1) {
      if (run.status === 'defeat') break;
      hitPlayer(run, move.value + enemy.power, enemy.name);
    }
  } else if (move.kind === 'defend') {
    enemy.block += move.value;
    float(run.fx, enemyCardCentre(run, enemy).x, enemyCardCentre(run, enemy).y - 30, `+${move.value}`, '#4c8ce2', 26);
  } else if (move.kind === 'buff') {
    enemy.power += move.value;
    float(run.fx, enemyCardCentre(run, enemy).x, enemyCardCentre(run, enemy).y - 30, `+${move.value} ATK`, '#f0b429', 24);
  }
  enemy.step = (enemy.step + 1) % base.moves.length;
  enemy.intent = rollIntent({ ...enemy, step: enemy.step }, base);
}

/** After any damage: a cleared room pays out, and the last room ends the run. */
export function checkFightEnd(run) {
  if (run.status !== 'fight') return;
  if (livingEnemies(run).length > 0) return;
  run.roomsCleared += 1;
  if (run.room >= ROOMS.length - 1) {
    run.status = 'victory';
    run.log.push('The Vaultkeeper falls. The vault is still.');
    return;
  }
  run.status = 'reward';
  run.reward = pick(REWARD_POOL, run.rewardRand);
  run.log.push(`Cleared ${ROOMS[run.room].name}; offered ${CARDS[run.reward].name}.`);
}

/** Take the offered card into the deck, then walk on to the next room. */
export function claimReward(run, take) {
  if (run.reward && take) {
    run.deck.push(run.reward);
    toast(run.fx, `${CARDS[run.reward].name} added`, '#57c78a');
  }
  run.reward = null;
  advanceRoom(run);
}

export function advanceRoom(run) {
  const next = run.room + 1;
  if (next >= ROOMS.length) {
    run.status = 'victory';
    return;
  }
  startRoom(run, next);
}

/** Deck composition for the rail: how many of each card the run owns. */
export function deckCounts(run) {
  const counts = new Map();
  for (const id of run.deck) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts.entries()]
    .map(([id, count]) => ({ id, count, name: CARDS[id].name, type: CARDS[id].type, cost: CARDS[id].cost }))
    .sort((a, b) => a.type.localeCompare(b.type) || a.cost - b.cost || a.name.localeCompare(b.name));
}

/** Map nodes for the rail: cleared, current, ahead. */
export function mapNodes(run) {
  return ROOMS.map((room, index) => ({
    index,
    kind: room.kind,
    name: room.name,
    state: index < run.room || (run.status === 'victory' && index === ROOMS.length - 1)
      ? 'done'
      : index === run.room ? 'current' : 'ahead',
  }));
}

/** A compact, comparable snapshot — used by the check script to assert the shot states. */
export function describe(run) {
  return {
    status: run.status,
    room: run.room + 1,
    rooms: ROOMS.length,
    hp: run.hp,
    maxHp: run.maxHp,
    energy: run.energy,
    maxEnergy: run.maxEnergy,
    block: run.block,
    turn: run.turn,
    hand: run.hand.map((item) => item.id),
    draw: run.draw.length,
    discard: run.discard.length,
    deck: run.deck.length,
    enemies: run.enemies.map((enemy) => ({
      name: enemy.name,
      hp: enemy.hp,
      maxHp: enemy.maxHp,
      block: enemy.block,
      intent: enemy.intent ? `${enemy.intent.kind}:${enemy.intent.value}` : null,
    })),
    totalDamage: run.totalDamage,
    turnsPlayed: run.turnsPlayed,
  };
}
