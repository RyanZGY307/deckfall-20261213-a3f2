// Transient effects: floating numbers, hit flashes, toasts and the shake offset. They are data on
// the run, so a frozen shot can hold a fixed frame of them and still look like a live game.

export function createFx() {
  return { floats: [], flashes: new Map(), banner: null, shake: { power: 0, angle: 0 }, toasts: [] };
}

/** A number that rises and fades where it was dealt. */
export function float(fx, x, y, text, color, size = 30) {
  fx.floats.push({ x, y, text, color, size, life: 0.9, max: 0.9, drift: fx.floats.length % 2 === 0 ? 1 : -1 });
}

/** Outline a card or enemy for a moment after it takes a hit. */
export function flash(fx, key, color = '#ffffff', life = 0.28) {
  fx.flashes.set(key, { color, life, max: life });
}

/** A short line across the field, such as "ENEMY TURN". */
export function banner(fx, text, tone = 'ink', life = 1.1) {
  fx.banner = { text, tone, life, max: life };
}

export function toast(fx, text, color = '#e8eefc') {
  fx.toasts.push({ text, color, life: 1.6, max: 1.6 });
}

export function shake(fx, power) {
  fx.shake.power = Math.max(fx.shake.power, power);
  fx.shake.angle = (fx.shake.angle + 1.7) % (Math.PI * 2);
}

/** Advance every timer. A frozen shot never calls this, which is what keeps its pixels identical. */
export function stepFx(fx, dt) {
  for (let i = fx.floats.length - 1; i >= 0; i -= 1) {
    const f = fx.floats[i];
    f.life -= dt;
    f.y -= dt * 42;
    if (f.life <= 0) fx.floats.splice(i, 1);
  }
  for (const [key, value] of fx.flashes) {
    value.life -= dt;
    if (value.life <= 0) fx.flashes.delete(key);
  }
  for (let i = fx.toasts.length - 1; i >= 0; i -= 1) {
    fx.toasts[i].life -= dt;
    if (fx.toasts[i].life <= 0) fx.toasts.splice(i, 1);
  }
  if (fx.banner) {
    fx.banner.life -= dt;
    if (fx.banner.life <= 0) fx.banner = null;
  }
  fx.shake.power = Math.max(0, fx.shake.power - dt * 26);
}

export function flashOf(fx, key) {
  const hit = fx.flashes.get(key);
  if (!hit) return 0;
  return Math.max(0, hit.life / hit.max);
}

export function shakeOffset(fx, time) {
  if (fx.shake.power <= 0) return { x: 0, y: 0 };
  const amp = fx.shake.power;
  return {
    x: Math.sin(time * 62 + fx.shake.angle) * amp,
    y: Math.cos(time * 71 + fx.shake.angle) * amp * 0.6,
  };
}
