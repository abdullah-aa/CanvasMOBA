import { AiState, LaneId, UnitKind } from "../types";
import { dist } from "../util";
import { Hero, Minion, Tower, Unit } from "../entities/units";
import { ALL_LANES, LANES, pointAtArc } from "../world/map";
import { castAbility } from "./abilities";
import { minionsCovering } from "./targeting";
import type { Game } from "../game/Game";

const THINK_INTERVAL = 0.3;
const ENGAGE_RANGE = 230;

export function updateAi(game: Game, dt: number): void {
  const ai = game.enemy;
  if (!ai.alive) return;

  ai.aiThink -= dt;
  if (ai.aiThink > 0) return;
  ai.aiThink = THINK_INTERVAL;

  decide(game, ai);
}

function decide(game: Game, ai: Hero): void {
  const player = game.player;
  const hpFrac = ai.hp / ai.maxHp;
  const playerDist =
    player.alive ? dist(ai.pos, player.pos) : Infinity;

  ai.assignedLane = pickLane(game, ai);

  // Bail from a tower only when low, or when diving it without minion cover.
  // With cover, stay and let the auto-attacker batter the tower (minions tank).
  const towerOver = enemyTowerOver(game, ai);
  const exposed = towerOver !== null && !minionsCovering(game, ai.team, towerOver);

  if (hpFrac < 0.3 || exposed) {
    ai.aiState = AiState.Retreat;
    ai.moveTarget = retreatPoint(game, ai);
    castAbility(game, ai, "rally");
  } else if (
    player.alive &&
    playerDist < ENGAGE_RANGE &&
    hpFrac > 0.45 &&
    hasSupport(game, ai)
  ) {
    ai.aiState = AiState.Engage;
    ai.moveTarget = { ...player.pos };
    castAbility(game, ai, "strike");
    castAbility(game, ai, "bolt");
  } else {
    ai.aiState = AiState.LanePush;
    ai.moveTarget = pushPoint(game, ai);
    // Harass anything that wandered into range while pushing.
    castAbility(game, ai, "strike");
    castAbility(game, ai, "bolt");
  }
}

/** Lane with the most friendly minions (ties -> mid). */
function pickLane(game: Game, ai: Hero): LaneId {
  const counts: Record<LaneId, number> = {
    [LaneId.Left]: 0,
    [LaneId.Mid]: 0,
    [LaneId.Right]: 0,
  };
  for (const u of game.units) {
    if (u instanceof Minion && u.team === ai.team && u.alive) {
      counts[u.lane.id]++;
    }
  }
  let best: LaneId = LaneId.Mid;
  let bestN = -1;
  for (const lane of ALL_LANES) {
    const n = counts[lane.id] + (lane.id === LaneId.Mid ? 0.1 : 0);
    if (n > bestN) {
      bestN = n;
      best = lane.id;
    }
  }
  return best;
}

/** Advance just ahead of our frontmost minion on the assigned lane. */
function pushPoint(game: Game, ai: Hero): { x: number; y: number } {
  const lane = LANES[ai.assignedLane];
  let front: Minion | null = null;
  for (const u of game.units) {
    if (u instanceof Minion && u.team === ai.team && u.alive && u.lane.id === lane.id) {
      // Red advances toward progress 0; frontmost = smallest progress.
      if (front === null || u.progress < front.progress) front = u;
    }
  }
  if (front) {
    const ahead = Math.max(0, front.progress - 40);
    return pointAtArc(lane, ahead);
  }
  return pointAtArc(lane, lane.length * 0.5);
}

/** Fall back toward the nearest friendly structure. */
function retreatPoint(game: Game, ai: Hero): { x: number; y: number } {
  let best: Unit | null = null;
  let bestD = Infinity;
  for (const u of game.units) {
    if (!u.alive || u.team !== ai.team) continue;
    if (u.kind !== UnitKind.Tower && u.kind !== UnitKind.Throne) continue;
    const d = dist(ai.pos, u.pos);
    if (d < bestD) {
      bestD = d;
      best = u;
    }
  }
  return best ? { ...best.pos } : { ...ai.spawnPos };
}

/** The enemy tower currently covering `ai` with its range, if any. */
function enemyTowerOver(game: Game, ai: Hero): Tower | null {
  for (const u of game.units) {
    if (u instanceof Tower && u.alive && u.team !== ai.team) {
      if (dist(ai.pos, u.pos) <= u.range) return u;
    }
  }
  return null;
}

function hasSupport(game: Game, ai: Hero): boolean {
  for (const u of game.units) {
    if (u instanceof Minion && u.team === ai.team && u.alive) {
      if (dist(ai.pos, u.pos) <= 170) return true;
    }
  }
  return false;
}
