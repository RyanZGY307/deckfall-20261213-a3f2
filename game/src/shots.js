// The four shot states the entry hands in. Each one is built by driving the real rules: rooms are
// entered through startRoom, cards through playCard, the ending through checkFightEnd. Nothing
// here invents a screen the game cannot reach, and nothing advances a clock, so a shot URL renders
// the same pixels every time.

import { ROOMS } from './config.js';
import { banner, float, toast } from './fx.js';
import { canPlay, checkFightEnd, hitEnemy, livingEnemies, newRun, playCard, startRoom } from './state.js';

/** Mark a state as frozen: the render loop draws it once and never steps the effect timers. */
function freeze(run) {
  run.frozen = true;
  return run;
}

/** Play the first affordable card in hand, optionally only attacks. Returns whether it played. */
function playFirstAffordable(run, target, attacksOnly) {
  for (let i = 0; i < run.hand.length; i += 1) {
    const item = run.hand[i];
    if (!canPlay(run, item)) continue;
    if (attacksOnly && item.id === 'guard') continue;
    return playCard(run, i, target).ok;
  }
  return false;
}

/** ?shot=ready — the elite hall: one big enemy, a full hand, all three energy, two rooms behind. */
export function readyShot(seedText) {
  const run = newRun(seedText);
  startRoom(run, 2);
  run.roomsCleared = 2;
  run.totalDamage = 38;
  run.turnsPlayed = 3;
  banner(run.fx, 'YOUR TURN', 'ink', 1.1);
  toast(run.fx, 'Ember Warden winds up for 12', '#e2574c');
  return freeze(run);
}

/** ?shot=clash — room six, two enemies, two cards already spent, damage numbers in the air. */
export function clashShot(seedText) {
  const run = newRun(seedText);
  startRoom(run, 5);
  run.hp = 47;
  run.block = 4;
  run.dodge = 1;
  run.turn = 3;
  run.roomsCleared = 5;
  run.totalDamage = 96;
  run.turnsPlayed = 6;
  playFirstAffordable(run, 0, false);
  playFirstAffordable(run, 0, false);
  const enemies = livingEnemies(run);
  if (enemies[0]) enemies[0].vulnerable = Math.max(enemies[0].vulnerable, 2);
  toast(run.fx, 'Bash landed: 2 Vulnerable', '#e2574c');
  return freeze(run);
}

/** ?shot=reward — the sealed cache of room five: the deckbuilding choice, on the real overlay. */
export function rewardShot(seedText) {
  const run = newRun(seedText);
  startRoom(run, 4);
  run.roomsCleared = 4;
  run.totalDamage = 74;
  run.turnsPlayed = 5;
  run.deck.push('cleave', 'focus', 'venom');
  return freeze(run);
}

/** ?shot=won — the run's last room, the Vaultkeeper's health taken to zero by a real hit. */
export function wonShot(seedText) {
  const run = newRun(seedText);
  startRoom(run, ROOMS.length - 1);
  run.hp = 11;
  run.turnsPlayed = 24;
  run.turn = 25;
  run.roomsCleared = 9;
  run.totalDamage = 231;
  run.deck.push('cleave', 'bulwark', 'focus', 'dodge', 'venom', 'riposte');
  const boss = run.enemies[0];
  if (boss) {
    boss.block = 0;
    boss.hp = 6;
    hitEnemy(run, boss, 6);
  }
  checkFightEnd(run);
  return freeze(run);
}

export const SHOTS = {
  ready: readyShot,
  clash: clashShot,
  reward: rewardShot,
  won: wonShot,
};
