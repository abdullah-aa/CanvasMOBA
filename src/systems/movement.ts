import { JUNGLE } from "../game/constants";
import { angle, dist, sub } from "../util";
import { Hero, JungleMonster, Minion, Unit } from "../entities/units";
import { pointAtArc } from "../world/map";
import { nearestPlayerUnit } from "./targeting";
import type { Game } from "../game/Game";

const ARRIVE_EPS = 4;

function effectiveRange(u: Unit, t: Unit): number {
  return u.range + u.radius + t.radius;
}

function stepToward(u: Unit, tx: number, ty: number, dt: number): void {
  const dx = tx - u.pos.x;
  const dy = ty - u.pos.y;
  const d = Math.hypot(dx, dy);
  if (d <= ARRIVE_EPS) return;
  const step = Math.min(d, u.moveSpeed * dt);
  u.pos.x += (dx / d) * step;
  u.pos.y += (dy / d) * step;
  u.facing = Math.atan2(dy, dx);
}

export function updateMovement(game: Game, dt: number): void {
  for (const u of game.units) {
    if (!u.alive) continue;
    if (u instanceof Hero) {
      // Heroes always obey their move target; attacks happen automatically
      // (in combat) whenever a target is in range.
      if (u.moveTarget) {
        const d = dist(u.pos, u.moveTarget);
        if (d <= ARRIVE_EPS) {
          u.moveTarget = null;
        } else {
          stepToward(u, u.moveTarget.x, u.moveTarget.y, dt);
        }
      }
    } else if (u instanceof Minion) {
      updateMinion(u, dt);
    }
  }
}

function updateMinion(m: Minion, dt: number): void {
  // Hold position and fight if a target is within striking distance.
  if (m.target && m.target.alive) {
    const er = effectiveRange(m, m.target);
    if (dist(m.pos, m.target.pos) <= er) {
      const dir = sub(m.target.pos, m.pos);
      m.facing = angle(dir);
      return; // stop to attack
    }
  }
  // Otherwise march along the lane toward the enemy base.
  m.progress += m.dir * m.moveSpeed * dt;
  if (m.progress < 0) m.progress = 0;
  if (m.progress > m.lane.length) m.progress = m.lane.length;
  const prev = { ...m.pos };
  const p = pointAtArc(m.lane, m.progress);
  m.pos.x = p.x;
  m.pos.y = p.y;
  m.facing = angle(sub(p, prev));
}

/** Neutral camp behaviour: idle, aggro on approach, chase, leash home. */
export function updateJungle(game: Game, dt: number): void {
  for (const u of game.units) {
    if (!(u instanceof JungleMonster) || !u.alive) continue;
    updateMonster(game, u, dt);
  }
}

function updateMonster(game: Game, mon: JungleMonster, dt: number): void {
  if (mon.leashing) {
    // Return home, regenerating, until back at the camp.
    stepToward(mon, mon.home.x, mon.home.y, dt);
    mon.hp = Math.min(mon.maxHp, mon.hp + mon.maxHp * dt); // fast regen
    if (dist(mon.pos, mon.home) <= ARRIVE_EPS) {
      mon.leashing = false;
      mon.hp = mon.maxHp;
      mon.target = null;
    }
    return;
  }

  // Drop target if it died or we've strayed too far from home.
  if (mon.target && !mon.target.alive) mon.target = null;
  if (dist(mon.pos, mon.home) > JUNGLE.leashRadius) {
    mon.leashing = true;
    mon.target = null;
    return;
  }

  // Acquire a new victim if idle.
  if (!mon.target) {
    mon.target = nearestPlayerUnit(game, mon, JUNGLE.aggroRadius);
  }

  // Chase: move into melee range (the actual attack happens in combat).
  if (mon.target) {
    const er = effectiveRange(mon, mon.target);
    if (dist(mon.pos, mon.target.pos) > er) {
      stepToward(mon, mon.target.pos.x, mon.target.pos.y, dt);
    } else {
      mon.facing = angle(sub(mon.target.pos, mon.pos));
    }
  } else if (dist(mon.pos, mon.home) > ARRIVE_EPS) {
    stepToward(mon, mon.home.x, mon.home.y, dt);
  }
}
