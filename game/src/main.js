// Boot: read the query, build a run, fit the stage to the window, and drive the frame loop.
// ?shot=<name>&seed=<n> renders one frozen frame of a prepared state (used for the screenshots);
// otherwise the game runs live from the keyboard and mouse.

import { VIEW } from './config.js';
import { stepFx } from './fx.js';
import { drawScene } from './render.js';
import { bindInput, createSession } from './input.js';
import { SHOTS } from './shots.js';
import { describe } from './state.js';

const canvas = document.getElementById('game');
const stage = document.getElementById('stage');
const statusLine = document.getElementById('status');
const ctx = canvas.getContext('2d', { alpha: false });

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedText = params.get('seed') ?? '1';

const session = createSession(seedText);
const view = bindInput(canvas, session);

/** Fit the fixed 1280x800 stage into the window, keeping its aspect ratio. */
function fitStage() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  stage.style.width = `${Math.floor(VIEW.width * scale)}px`;
  stage.style.height = `${Math.floor(VIEW.height * scale)}px`;
}

const shot = shotName && SHOTS[shotName] ? SHOTS[shotName] : null;
if (shot) {
  session.run = shot(seedText);
  view.hoverCard = -1;
  view.hoverEnemy = -1;
  view.target = 0;
  view.time = 0;
}

/** Announce the turn for screen readers, and keep a compact state in the title for checks. */
function announce() {
  const run = session.run;
  const enemies = run.enemies
    .filter((enemy) => !enemy.dead)
    .map((enemy) => `${enemy.name} ${enemy.hp} of ${enemy.maxHp}`)
    .join(', ');
  statusLine.textContent = run.status === 'fight'
    ? `Your turn ${run.turn}. ${run.energy} energy. Hand: ${run.hand.length} cards. Facing ${enemies || 'nothing'}.`
    : `${run.status}. Room ${run.room + 1} of 10.`;
  const state = describe(run);
  document.title = `Deckfall — ${state.status} · room ${state.room}/10 · hp ${state.hp} · energy ${state.energy} · hand ${state.hand.length}`;
}

let last = 0;
let drawn = 0;

function frame(now) {
  const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  last = now;
  const run = session.run;
  if (run.frozen) {
    // A shot draws one frame and holds it: its pixels must not drift between renders.
    if (drawn === 0) {
      drawScene(ctx, run, view);
      announce();
      drawn += 1;
    }
    window.requestAnimationFrame(frame);
    return;
  }
  view.time = now / 1000;
  stepFx(run.fx, dt);
  drawScene(ctx, run, view);
  if (drawn % 12 === 0) announce();
  drawn += 1;
  window.requestAnimationFrame(frame);
}

window.addEventListener('resize', () => {
  fitStage();
  if (session.run.frozen) {
    drawn = 0;
    drawScene(ctx, session.run, view);
    drawn = 1;
  }
});

fitStage();
window.requestAnimationFrame(frame);

// A small handle for poking at the run while developing; the game never reads it back.
window.deckfall = {
  state: () => describe(session.run),
  run: () => session.run,
  restart: (nextSeed) => session.restart(nextSeed),
};
