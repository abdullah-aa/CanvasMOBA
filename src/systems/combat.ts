import { COLORS } from "../game/constants";
import { Team } from "../types";
import { angle, dist, norm, sub } from "../util";
import { Projectile } from "../entities/effects";
import { canDamage } from "./targeting";
import type { Game } from "../game/Game";

function projectileColor(team: Team): string {
  if (team === Team.Blue) return COLORS.blue;
  if (team === Team.Red) return COLORS.red;
  return COLORS.neutral;
}

/** Resolve every unit's auto-attack for this tick. */
export function updateCombat(game: Game, dt: number): void {
  for (const u of game.units) {
    if (!u.alive || u.atk <= 0) continue;
    if (u.attackCooldown > 0) u.attackCooldown -= dt;

    const t = u.target;
    if (!t || !t.alive) continue;
    const er = u.range + u.radius + t.radius;
    if (dist(u.pos, t.pos) > er) continue;
    if (u.attackCooldown > 0) continue;

    u.attackCooldown = u.attackInterval;
    u.facing = angle(sub(t.pos, u.pos));

    if (u.projectileSpeed > 0) {
      game.projectiles.push(
        new Projectile(
          u.pos,
          u.team,
          u.atk,
          u.projectileSpeed,
          projectileColor(u.team),
          5,
          t,
        ),
      );
    } else {
      game.damageUnit(t, u.atk, COLORS.dmg);
    }
  }
}

export function updateProjectiles(game: Game, dt: number): void {
  for (const p of game.projectiles) {
    if (p.dead) continue;
    const step = p.speed * dt;

    if (!p.isSkillshot) {
      // Homing.
      const t = p.target;
      if (!t || !t.alive) {
        p.dead = true;
        continue;
      }
      const d = dist(p.pos, t.pos);
      if (d <= step + t.radius) {
        game.damageUnit(t, p.damage, p.isAbility ? COLORS.dmgAbility : COLORS.dmg);
        p.dead = true;
      } else {
        const dir = norm(sub(t.pos, p.pos));
        p.pos.x += dir.x * step;
        p.pos.y += dir.y * step;
      }
    } else {
      // Skillshot: travel straight, hit the first enemy overlapped.
      p.pos.x += p.dir!.x * step;
      p.pos.y += p.dir!.y * step;
      p.rangeLeft -= step;
      for (const u of game.units) {
        if (!canDamage(p.team, u)) continue;
        if (dist(p.pos, u.pos) <= u.radius + p.radius) {
          game.damageUnit(u, p.damage, COLORS.dmgAbility);
          p.dead = true;
          break;
        }
      }
      if (p.rangeLeft <= 0) p.dead = true;
    }
  }
  game.projectiles = game.projectiles.filter((p) => !p.dead);
}
