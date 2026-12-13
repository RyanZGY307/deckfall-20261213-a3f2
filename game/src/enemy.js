// Enemy behaviour: what each enemy will do next turn, and how that intent reads on its card.
// Intents are announced one turn ahead, so the hand can be played around them.

/** The move an enemy will take on its next turn: its cycle position, or the first move as a fallback. */
export function rollIntent(enemy, base) {
  const moves = base.moves;
  if (!moves || moves.length === 0) return null;
  const index = ((enemy.step ?? 0) % moves.length + moves.length) % moves.length;
  const move = moves[index];
  return {
    kind: move.kind,
    value: move.value,
    hits: move.hits ?? 1,
    label: move.label ?? move.kind,
  };
}

/** The damage an attack intent will really deal once the enemy's power is counted. */
export function intentDamage(enemy) {
  if (!enemy.intent || enemy.intent.kind !== 'attack') return 0;
  return (enemy.intent.value + enemy.power) * (enemy.intent.hits ?? 1);
}

/** Short intent text for the ribbon, with the icon drawn separately in render.js. */
export function intentText(enemy) {
  const intent = enemy.intent;
  if (!intent) return 'waiting';
  if (intent.kind === 'attack') {
    const per = intent.value + enemy.power;
    return intent.hits > 1 ? `${per} x${intent.hits}` : `${per}`;
  }
  if (intent.kind === 'defend') return `${intent.value}`;
  return `+${intent.value}`;
}

/** A sentence for the intent ribbon's second line, so the plan is readable without the numbers. */
export function intentNote(enemy) {
  const intent = enemy.intent;
  if (!intent) return 'idle';
  if (intent.kind === 'attack') return intent.hits > 1 ? 'multi-hit' : 'attack';
  if (intent.kind === 'defend') return 'gains block';
  return 'grows stronger';
}

/** How dangerous this intent is, used to tint the ribbon. */
export function intentTone(enemy) {
  const intent = enemy.intent;
  if (!intent) return 'muted';
  if (intent.kind === 'attack') return intentDamage(enemy) >= 12 ? 'attack' : 'warn';
  if (intent.kind === 'defend') return 'defense';
  return 'energy';
}
