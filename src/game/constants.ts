// All gameplay tunables live here so balancing is one-stop. World units are
// abstract; the renderer fits the WORLD_W x WORLD_H rectangle to the screen.

// Portrait field: taller than wide so it fills phones and lanes run long.
export const WORLD_W = 1200;
export const WORLD_H = 2000;

// Colors
export const COLORS = {
  blue: "#3da5ff",
  blueDark: "#1c5fa8",
  red: "#ff5a52",
  redDark: "#a8312c",
  neutral: "#b9a44a",
  neutralDark: "#7a6c25",
  bg: "#0b0e14",
  grass: "#16271b",
  grassAlt: "#1b3022",
  lane: "#3a3320",
  laneEdge: "#4d4327",
  river: "#1f4a63",
  riverEdge: "#2f6f93",
  jungle: "#11231a",
  hud: "#11151f",
  hudEdge: "#222c40",
  text: "#e7ecf5",
  dmg: "#ffffff",
  dmgAbility: "#ffb347",
  dmgCrit: "#ff7676",
  heal: "#6de27a",
};

// Hero (player + AI mirror these)
export const HERO = {
  hp: 620,
  atk: 32,
  range: 52,
  attackInterval: 0.85, // seconds
  moveSpeed: 150, // world units / second
  radius: 16,
  interactRadius: 130, // how close something must be to surface ability buttons
};

// Minions
export const MELEE = {
  hp: 130,
  atk: 13,
  range: 26,
  attackInterval: 1.0,
  moveSpeed: 70,
  radius: 9,
};

export const RANGED = {
  hp: 80,
  atk: 17,
  range: 90,
  attackInterval: 1.2,
  moveSpeed: 68,
  radius: 8,
  projectileSpeed: 320,
};

// Structures
export const TOWER = {
  hp: 850,
  atk: 50,
  range: 140,
  attackInterval: 1.1,
  radius: 20,
  projectileSpeed: 420,
};

// Tower placement relative to each lane's center (the minion meeting point).
// Forward (river-side) towers are pulled back so their ranges DON'T overlap at
// the center, leaving a tower-free pocket for minions to brawl in. An attacker
// must push past center by `brawlMargin` to come under the defending tower.
export const TOWER_LAYOUT = {
  brawlMargin: 35, // forward tower's range edge sits this far short of lane center
  backSpacing: 380, // > 2*range (280) so a ~100u no-fire zone opens between a side's two towers
};

export const THRONE = {
  hp: 1600,
  atk: 95,
  range: 200,
  attackInterval: 1.0,
  radius: 30,
  projectileSpeed: 440,
};

// Neutral jungle monsters
export const JUNGLE = {
  hp: 220,
  atk: 22,
  range: 28,
  attackInterval: 1.1,
  moveSpeed: 60,
  radius: 11,
  aggroRadius: 90, // pulls only at close range, <= leashRadius
  leashRadius: 110, // gives up quickly; < camp-to-lane (~140) so it never enters a lane / tower range
  count: 2, // monsters per camp
};

// Waves
export const WAVE = {
  interval: 22, // seconds between waves
  firstDelay: 4, // seconds before first wave
  spacing: 26, // world-unit gap between minions in a group along the lane
};

// Abilities (cooldowns in seconds)
export const ABILITIES = {
  strikeCooldown: 1.5,
  strikeDamage: 90,
  strikeRange: 55, // Strike (melee) only offered when nearest enemy is this close
  boltCooldown: 2.5,
  boltDamage: 70,
  boltSpeed: 380,
  boltRange: 65, // <= JUNGLE.aggroRadius(90) - boltRadius - jungle radius, so a bolt can't tag a
  // neutral without the hero being close enough to draw its aggro (also still < TOWER.range)
  boltRadius: 14,
  rallyCooldown: 11,
  rallyHeal: 140,
  rallyRadius: 130,
};

export const FIXED_DT = 1 / 60; // logic timestep
