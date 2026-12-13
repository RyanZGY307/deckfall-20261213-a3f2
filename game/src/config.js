// Table data for Deckfall: the palette, the card catalogue, the bestiary and the ten-room vault.
// Every other module reads its numbers from here, so balance lives in one place.

export const VIEW = { width: 1280, height: 800 };

export const PALETTE = {
  bg: '#0d1017',
  card: '#1a212e',
  ink: '#e8eefc',
  muted: '#7d8aa8',
  attack: '#e2574c',
  defense: '#4c8ce2',
  skill: '#57c78a',
  energy: '#f0b429',
  hp: '#e2574c',
  panel: '#121722',
  edge: '#2a3040',
  gold: '#f0b429',
};

export const TYPE_STYLE = {
  attack: { color: PALETTE.attack, label: 'ATTACK', dark: '#3a1a19' },
  defense: { color: PALETTE.defense, label: 'SKILL·BLOCK', dark: '#152234' },
  skill: { color: PALETTE.skill, label: 'SKILL', dark: '#14261f' },
};

// A card effect list is data, not code: the resolver in state.js walks it in order.
// damage / damageAll hit enemies, block guards the player, draw adds cards to the hand,
// poison and vulnerable stack debuffs, dodge halves the next hit the player takes.
export const CARDS = {
  strike: {
    name: 'Strike',
    type: 'attack',
    cost: 1,
    text: 'Deal 6 damage.',
    effects: [{ kind: 'damage', amount: 6 }],
  },
  spark: {
    name: 'Spark',
    type: 'attack',
    cost: 0,
    text: 'Deal 3 damage.',
    effects: [{ kind: 'damage', amount: 3 }],
  },
  flurry: {
    name: 'Flurry',
    type: 'attack',
    cost: 1,
    text: 'Deal 3 damage twice.',
    effects: [{ kind: 'damage', amount: 3 }, { kind: 'damage', amount: 3 }],
  },
  bash: {
    name: 'Bash',
    type: 'attack',
    cost: 2,
    text: 'Deal 12. Apply 2 Vulnerable.',
    effects: [{ kind: 'damage', amount: 12 }, { kind: 'vulnerable', amount: 2 }],
  },
  cleave: {
    name: 'Cleave',
    type: 'attack',
    cost: 2,
    text: 'Deal 6 to every enemy.',
    effects: [{ kind: 'damageAll', amount: 6 }],
  },
  guard: {
    name: 'Guard',
    type: 'defense',
    cost: 1,
    text: 'Gain 5 Block.',
    effects: [{ kind: 'block', amount: 5 }],
  },
  bulwark: {
    name: 'Bulwark',
    type: 'defense',
    cost: 2,
    text: 'Gain 10 Block.',
    effects: [{ kind: 'block', amount: 10 }],
  },
  riposte: {
    name: 'Riposte',
    type: 'defense',
    cost: 1,
    text: 'Gain 4 Block. Deal 4.',
    effects: [{ kind: 'block', amount: 4 }, { kind: 'damage', amount: 4 }],
  },
  focus: {
    name: 'Focus',
    type: 'skill',
    cost: 1,
    text: 'Draw 2 cards.',
    effects: [{ kind: 'draw', amount: 2 }],
  },
  dodge: {
    name: 'Dodge',
    type: 'skill',
    cost: 1,
    text: 'The next hit you take is halved.',
    effects: [{ kind: 'dodge', amount: 1 }],
  },
  venom: {
    name: 'Venom',
    type: 'skill',
    cost: 1,
    text: 'Apply 4 Poison.',
    effects: [{ kind: 'poison', amount: 4 }],
  },
  ember: {
    name: 'Ember',
    type: 'skill',
    cost: 0,
    text: 'Gain 1 Energy. Exhaust.',
    effects: [{ kind: 'energy', amount: 1 }, { kind: 'exhaust' }],
  },
};

// The starting deck: a flat list, shuffled into the draw pile when a run begins.
export const STARTER_DECK = [
  'strike', 'strike', 'strike', 'strike',
  'guard', 'guard', 'guard',
  'spark', 'flurry', 'bash',
];

// Enemy moves are cycles: the intent shown now is the move the enemy will take on its turn.
// kind is attack | defend | buff | drain, value is damage or block, hits repeats an attack.
export const ENEMIES = {
  cinderling: {
    name: 'Cinderling',
    hp: 18,
    art: 'blob',
    tint: '#e2574c',
    moves: [
      { kind: 'attack', value: 6, hits: 1, label: 'Strike' },
      { kind: 'defend', value: 5, label: 'Shell' },
      { kind: 'buff', value: 2, label: 'Stoke' },
    ],
  },
  puddle: {
    name: 'Gutter Slime',
    hp: 22,
    art: 'blob',
    tint: '#57c78a',
    moves: [
      { kind: 'attack', value: 4, hits: 2, label: 'Splash' },
      { kind: 'attack', value: 8, hits: 1, label: 'Slam' },
      { kind: 'defend', value: 6, label: 'Coil' },
    ],
  },
  rat: {
    name: 'Ash Rat',
    hp: 14,
    art: 'beast',
    tint: '#c9b489',
    moves: [
      { kind: 'attack', value: 3, hits: 2, label: 'Gnaw' },
      { kind: 'attack', value: 7, hits: 1, label: 'Lunge' },
    ],
  },
  husk: {
    name: 'Husk Sentry',
    hp: 26,
    art: 'knight',
    tint: '#7d8aa8',
    moves: [
      { kind: 'defend', value: 8, label: 'Brace' },
      { kind: 'attack', value: 10, hits: 1, label: 'Cleave' },
      { kind: 'attack', value: 5, hits: 2, label: 'Jab' },
    ],
  },
  warden: {
    name: 'Ember Warden',
    hp: 42,
    art: 'knight',
    tint: '#e2574c',
    elite: true,
    moves: [
      { kind: 'attack', value: 12, hits: 1, label: 'Pyre' },
      { kind: 'defend', value: 9, label: 'Bulwark' },
      { kind: 'attack', value: 5, hits: 3, label: 'Cinder Volley' },
    ],
  },
  seer: {
    name: 'Glass Seer',
    hp: 38,
    art: 'eye',
    tint: '#4c8ce2',
    elite: true,
    moves: [
      { kind: 'buff', value: 3, label: 'Refract' },
      { kind: 'attack', value: 11, hits: 1, label: 'Prism' },
      { kind: 'defend', value: 10, label: 'Lattice' },
    ],
  },
  vaultkeeper: {
    name: 'The Vaultkeeper',
    hp: 96,
    art: 'boss',
    tint: '#f0b429',
    boss: true,
    moves: [
      { kind: 'attack', value: 14, hits: 1, label: 'Hammerfall' },
      { kind: 'attack', value: 6, hits: 3, label: 'Tribunal' },
      { kind: 'defend', value: 14, label: 'Seal' },
      { kind: 'attack', value: 9, hits: 2, label: 'Censure' },
    ],
  },
};

// Ten rooms, walked in order: fights, two elites, a treasure room, and the Vaultkeeper.
export const ROOMS = [
  { kind: 'fight', name: 'Cracked Landing', enemies: ['cinderling'], flavor: 'Ash falls through a hole in the roof.' },
  { kind: 'fight', name: 'Dripping Stair', enemies: ['puddle', 'rat'], flavor: 'Water finds its way down. So does everything else.' },
  { kind: 'elite', name: 'Ember Hall', enemies: ['warden'], flavor: 'Something in here has been keeping the fire lit.' },
  { kind: 'fight', name: 'Bone Gallery', enemies: ['husk', 'rat'], flavor: 'The portraits were taken down. The hooks were not.' },
  { kind: 'treasure', name: 'Sealed Cache', enemies: [], reward: 'ember', flavor: 'A cache the vault never opened twice.' },
  { kind: 'fight', name: 'Guttering Nave', enemies: ['puddle', 'cinderling'], flavor: 'The candles are still warm.' },
  { kind: 'elite', name: 'Prism Chamber', enemies: ['seer'], flavor: 'Light bends here. So does attention.' },
  { kind: 'fight', name: 'Ash Choir', enemies: ['husk', 'husk'], flavor: 'Two throats, one hymn, no mouths.' },
  { kind: 'fight', name: 'Last Threshold', enemies: ['warden'], flavor: 'The door ahead has no handle on this side.' },
  { kind: 'boss', name: 'The Vault', enemies: ['vaultkeeper'], flavor: 'Everything the vault kept is in this room.' },
];

// Cards a room can hand out when it is cleared, so runs differ by what you are offered.
export const REWARD_POOL = ['flurry', 'cleave', 'riposte', 'bulwark', 'focus', 'dodge', 'venom', 'bash'];

export const RULES = {
  handSize: 5,
  energyPerTurn: 3,
  startHp: 60,
  maxEnergy: 3,
  dodgeFactor: 0.5,
  vulnerableFactor: 1.5,
};

// Fixed screen split for the 1280x800 stage: header strip, battlefield, hand tray, right rail.
export const LAYOUT = {
  header: { x: 20, y: 14, w: 1240, h: 62 },
  field: { x: 20, y: 88, w: 920, h: 424 },
  hand: { x: 20, y: 524, w: 920, h: 258 },
  rail: { x: 952, y: 88, w: 308, h: 698 },
  card: { w: 168, h: 224, gap: 12 },
  enemy: { w: 208, h: 268 },
};
