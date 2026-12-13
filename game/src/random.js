// Deterministic randomness. A run is fully described by its seed, so a URL with ?seed= replays
// the same vault, and the screenshots taken from ?shot= never drift between renders.

/** mulberry32: a small, fast, well-distributed 32-bit generator (public-domain algorithm). */
export function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    const t = state;
    let r = Math.imul(t ^ (t >>> 15), t | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

/** A named stream, so separate concerns (map, enemies, rewards) do not steal each other's rolls. */
export function makeStream(seed, salt) {
  const mixed = (seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0;
  return mulberry32(mixed);
}

/** Fisher-Yates over a copy: the caller's array is never mutated. */
export function shuffle(list, rand) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const swap = out[i];
    out[i] = out[j];
    out[j] = swap;
  }
  return out;
}

/** Pick one element from a list with a given stream. */
export function pick(list, rand) {
  return list[Math.floor(rand() * list.length)];
}

/** Parse ?seed= into a stable 32-bit integer; a missing or odd value falls back to 1. */
export function seedFromParam(raw) {
  if (raw === null || raw === '') return 1;
  let h = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
