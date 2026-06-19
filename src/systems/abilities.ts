import { ABILITIES, COLORS } from "../game/constants";
import { UnitKind } from "../types";
import { dist, norm, sub } from "../util";
import { Projectile } from "../entities/effects";
import { Hero, Throne, Unit } from "../entities/units";
import type { Game } from "../game/Game";

export interface AbilityContext {
  hasEnemy: boolean; // an enemy unit/structure within interact radius
  hasAlly: boolean; // a friendly unit/structure within interact radius
  nearestEnemy: Unit | null;
  nearestEnemyDist: number; // distance to nearestEnemy (Infinity if none)
}

export interface Ability {
  id: string;
  name: string;
  color: string;
  cooldown: number;
  available(ctx: AbilityContext): boolean;
  execute(game: Game, caster: Hero, ctx: AbilityContext): void;
}

export const ABILITY_LIST: Ability[] = [
  {
    id: "strike",
    name: "Strike",
    color: "#ff8c42",
    cooldown: ABILITIES.strikeCooldown,
    available: (c) =>
      c.nearestEnemy !== null && c.nearestEnemyDist <= ABILITIES.strikeRange,
    execute: (game, _caster, ctx) => {
      if (ctx.nearestEnemy) {
        game.damageUnit(ctx.nearestEnemy, ABILITIES.strikeDamage, COLORS.dmgAbility);
      }
    },
  },
  {
    id: "bolt",
    name: "Bolt",
    color: "#ffd166",
    cooldown: ABILITIES.boltCooldown,
    available: (c) => c.hasEnemy && c.nearestEnemy !== null,
    execute: (game, caster, ctx) => {
      const target = ctx.nearestEnemy;
      if (!target) return;
      const dir = norm(sub(target.pos, caster.pos));
      game.projectiles.push(
        new Projectile(
          caster.pos,
          caster.team,
          ABILITIES.boltDamage,
          ABILITIES.boltSpeed,
          "#ffd166",
          ABILITIES.boltRadius,
          null,
          dir,
          ABILITIES.boltRange,
          true,
        ),
      );
    },
  },
  {
    id: "rally",
    name: "Rally",
    color: COLORS.heal,
    cooldown: ABILITIES.rallyCooldown,
    available: (c) => c.hasAlly,
    execute: (game, caster) => {
      for (const u of game.units) {
        if (!u.alive || u.team !== caster.team) continue;
        if (u.isStructure) continue;
        if (dist(caster.pos, u.pos) <= ABILITIES.rallyRadius) {
          game.healUnit(u, ABILITIES.rallyHeal);
        }
      }
    },
  },
];

export function buildContext(game: Game, hero: Hero, radius: number): AbilityContext {
  let hasEnemy = false;
  let hasAlly = false;
  let nearestEnemy: Unit | null = null;
  let nearestD = Infinity;
  for (const u of game.units) {
    if (!u.alive || u === hero) continue;
    const d = dist(hero.pos, u.pos);
    if (d > radius + u.radius) continue;
    if (u.team === hero.team) {
      hasAlly = true;
    } else {
      // Throne counts as an enemy only when exposed; everything else counts.
      const targetable =
        u.kind !== UnitKind.Throne || (u as Throne).vulnerable;
      if (targetable) {
        hasEnemy = true;
        if (d < nearestD) {
          nearestD = d;
          nearestEnemy = u;
        }
      }
    }
  }
  return { hasEnemy, hasAlly, nearestEnemy, nearestEnemyDist: nearestD };
}

/** Try to cast `abilityId`. Returns true if it fired. */
export function castAbility(game: Game, hero: Hero, abilityId: string): boolean {
  const ability = ABILITY_LIST.find((a) => a.id === abilityId);
  if (!ability) return false;
  if ((hero.cooldowns[abilityId] ?? 0) > 0) return false;
  const ctx = buildContext(game, hero, game.interactRadius(hero));
  if (!ability.available(ctx)) return false;
  ability.execute(game, hero, ctx);
  hero.cooldowns[abilityId] = ability.cooldown;
  return true;
}

export function tickCooldowns(hero: Hero, dt: number): void {
  for (const k of Object.keys(hero.cooldowns)) {
    if (hero.cooldowns[k] > 0) {
      hero.cooldowns[k] = Math.max(0, hero.cooldowns[k] - dt);
    }
  }
}
