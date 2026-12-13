// Input: mouse hover, card clicks, enemy targeting, the end-turn button and the keyboard.
// The module only translates events into calls on state.js; it draws nothing.

import { canPlay, claimReward, endTurn, livingEnemies, newRun, playCard, advanceRoom } from './state.js';
import { endTurnButton, enemyIndexAt, handIndexAt, inside } from './layout.js';
import { VIEW } from './config.js';

/** Wire the canvas and window to a run. `restart(text)` swaps in a fresh run. */
export function bindInput(canvas, session) {
  const view = { hoverCard: -1, hoverEnemy: -1, target: 0, time: 0 };

  const toStage = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = VIEW.width / rect.width;
    const scaleY = VIEW.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  };

  canvas.addEventListener('mousemove', (event) => {
    const point = toStage(event);
    const run = session.run;
    view.hoverCard = handIndexAt(run.hand.length, point.x, point.y);
    view.hoverEnemy = enemyIndexAt(livingEnemies(run).length, point.x, point.y);
    if (view.hoverEnemy >= 0) view.target = view.hoverEnemy;
    canvas.style.cursor = view.hoverCard >= 0 || view.hoverEnemy >= 0 ? 'pointer' : 'default';
  });

  canvas.addEventListener('mouseleave', () => {
    view.hoverCard = -1;
    view.hoverEnemy = -1;
  });

  canvas.addEventListener('mousedown', (event) => {
    if (event.button === 2) return;
    const point = toStage(event);
    const run = session.run;
    if (run.status === 'reward' || run.status === 'treasure') {
      const take = point.x < VIEW.width / 2;
      claimReward(run, take);
      return;
    }
    if (run.status === 'victory' || run.status === 'defeat') {
      session.restart(run.seedText);
      return;
    }
    const enemies = enemyIndexAt(livingEnemies(run).length, point.x, point.y);
    if (enemies >= 0) {
      view.target = enemies;
      return;
    }
    const hand = handIndexAt(run.hand.length, point.x, point.y);
    if (hand >= 0) {
      playCard(run, hand, view.target);
      view.hoverCard = -1;
      return;
    }
    if (inside(endTurnButton(), point.x, point.y)) {
      endTurn(run);
    }
  });

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    const run = session.run;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      if (run.status === 'reward' || run.status === 'treasure') claimReward(run, true);
      else endTurn(run);
      return;
    }
    if (key === '1' && (run.status === 'reward' || run.status === 'treasure')) {
      claimReward(run, true);
      return;
    }
    if (key === '2' && (run.status === 'reward' || run.status === 'treasure')) {
      claimReward(run, false);
      return;
    }
    if (key === 'r') {
      session.restart(run.seedText);
      return;
    }
    if (key === 'tab') {
      event.preventDefault();
      view.target = (view.target + 1) % Math.max(1, livingEnemies(run).length);
      return;
    }
    const digit = Number(key);
    if (Number.isInteger(digit) && digit >= 1 && digit <= 9) {
      const index = digit - 1;
      const item = run.hand[index];
      if (item && canPlay(run, item)) {
        playCard(run, index, view.target);
        view.hoverCard = -1;
      }
    }
  });

  return view;
}

/** A fresh session around a run, so restart keeps the seed and the input view. */
export function createSession(seedText) {
  return {
    run: newRun(seedText),
    restart(nextSeed) {
      this.run = newRun(nextSeed ?? this.run.seed);
      advanceRoom; // referenced so the run always starts at room one through newRun
      return this.run;
    },
  };
}
