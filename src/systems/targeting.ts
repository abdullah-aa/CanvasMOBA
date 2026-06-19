import { Team, UnitKind } from "../types";
import { dist } from "../util";
import { Throne, Unit } from "../entities/units";
import type { Game } from "../game/Game";

/** Can `attacker` (a Blue/Red combat unit) legally attack `target`? */
export function isAttackable(attacker: Unit, target: Unit): boolean {
  if (!target.alive || target === attacker) return false;
  if (target.team === attacker.team) return false;
  // Neutrals fight only via their own aggro logic, never auto-targeted here,
  // and player units ignore neutrals for normal auto-attacks.
  if (attacker.team === Team.Neutral || target.team === Team.Neutral)
    return false;
  // Structures don't attack other structures.
  if (attacker.isStructure && target.isStructure) return false;
  // Throne is only attackable once exposed.
  if (target.kind === UnitKind.Throne && !(target as Throne).vulnerable)
    return false;
  return true;
}

/** Can a projectile from `team` damage `target`? (includes neutrals) */
export function canDamage(team: Team, target: Unit): boolean {
  if (!target.alive) return false;
  if (target.team === team) return false;
  if (target.kind === UnitKind.Throne && !(target as Throne).vulnerable)
    return false;
  return true;
}

/** True if `team` has a living minion standing in `tower`'s range (cover). */
export function minionsCovering(game: Game, team: Team, tower: Unit): boolean {
  for (const u of game.units) {
    if (u.kind !== UnitKind.MeleeMinion && u.kind !== UnitKind.RangedMinion)
      continue;
    if (!u.alive || u.team !== team) continue;
    if (dist(u.pos, tower.pos) <= tower.range + u.radius) return true;
  }
  return false;
}

// Target preference, by attacker:
//   minions     -> enemy minions(0) > towers/throne(1) > hero(2)
//   towers/hero -> enemy minions(0) > hero(1) > structures(2)
// Exception: a hero whose own minions are covering an enemy tower focuses that
// tower (-1) so it can wear the tower down from behind the minion line.
function priority(game: Game, attacker: Unit, t: Unit): number {
  if (
    attacker.kind === UnitKind.Hero &&
    t.kind === UnitKind.Tower &&
    minionsCovering(game, attacker.team, t)
  ) {
    return -1;
  }
  if (!t.isStructure && t.kind !== UnitKind.Hero) return 0; // enemy minion
  const minionAttacker =
    attacker.kind === UnitKind.MeleeMinion ||
    attacker.kind === UnitKind.RangedMinion;
  if (minionAttacker) {
    return t.isStructure ? 1 : 2;
  }
  return t.kind === UnitKind.Hero ? 1 : 2;
}

/** Nearest valid target for `u` within `range` (by priority then distance). */
export function acquire(game: Game, u: Unit, range: number): Unit | null {
  let best: Unit | null = null;
  let bestScore = Infinity;
  for (const t of game.units) {
    if (!isAttackable(u, t)) continue;
    const d = dist(u.pos, t.pos);
    if (d > range + t.radius) continue;
    const score = priority(game, u, t) * 1e6 + d;
    if (score < bestScore) {
      bestScore = score;
      best = t;
    }
  }
  return best;
}

/** Assign auto-attack targets to all Blue/Red combat units for this tick. */
export function acquireTargets(game: Game): void {
  for (const u of game.units) {
    if (!u.alive || u.atk <= 0) continue;
    if (u.team === Team.Neutral) continue; // jungle handled separately
    // Acquire a little beyond attack range so units lock on as they approach.
    const reach = u.isStructure ? u.range : u.range + 50;
    u.target = acquire(game, u, reach);
  }
}

/** Nearest Blue/Red hero to a neutral monster (for aggro). */
export function nearestPlayerUnit(
  game: Game,
  from: Unit,
  range: number,
): Unit | null {
  let best: Unit | null = null;
  let bestD = range;
  for (const t of game.units) {
    if (!t.alive) continue;
    if (t.team === Team.Neutral) continue;
    if (t.kind !== UnitKind.Hero) continue; // neutrals only engage heroes
    const d = dist(from.pos, t.pos);
    if (d <= bestD) {
      bestD = d;
      best = t;
    }
  }
  return best;
}
