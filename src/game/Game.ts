import { GamePhase, Team } from "../types";
import { Vec2 } from "../util";
import { DamageNumber, Projectile } from "../entities/effects";
import {
  Hero,
  JungleMonster,
  Throne,
  Tower,
  Unit,
} from "../entities/units";
import {
  ALL_LANES,
  BLUE_BASE,
  CAMPS,
  RED_BASE,
  towerSpecs,
} from "../world/map";
import { COLORS, HERO, JUNGLE, WAVE } from "./constants";
import { updateSpawner } from "../systems/spawner";
import { updateAi } from "../systems/ai";
import { acquireTargets } from "../systems/targeting";
import { updateJungle, updateMovement } from "../systems/movement";
import { updateCombat, updateProjectiles } from "../systems/combat";
import {
  ABILITY_LIST,
  Ability,
  buildContext,
  castAbility,
  tickCooldowns,
} from "../systems/abilities";

const RESPAWN_TIME = 6;

export interface AbilitySlot {
  ability: Ability;
  ready: boolean;
  cooldownFrac: number; // 0 = ready, 1 = just used
}

export class Game {
  phase: GamePhase = "start";
  time = 0;
  waveTimer = WAVE.firstDelay;

  units: Unit[] = [];
  projectiles: Projectile[] = [];
  damageNumbers: DamageNumber[] = [];

  player!: Hero;
  enemy!: Hero;
  blueThrone!: Throne;
  redThrone!: Throne;

  constructor() {
    this.reset();
  }

  reset(): void {
    this.phase = "start";
    this.time = 0;
    this.waveTimer = WAVE.firstDelay;
    this.units = [];
    this.projectiles = [];
    this.damageNumbers = [];

    // Heroes
    this.player = new Hero(Team.Blue, BLUE_BASE, true);
    this.enemy = new Hero(Team.Red, RED_BASE, false);
    this.units.push(this.player, this.enemy);

    // Towers
    for (const spec of towerSpecs()) {
      this.units.push(new Tower(spec.team, spec.pos, spec.lane, spec.tier));
    }

    // Thrones
    this.blueThrone = new Throne(Team.Blue, BLUE_BASE);
    this.redThrone = new Throne(Team.Red, RED_BASE);
    this.units.push(this.blueThrone, this.redThrone);

    // Jungle camps
    for (const camp of CAMPS) {
      for (let i = 0; i < JUNGLE.count; i++) {
        const a = (i / JUNGLE.count) * Math.PI * 2;
        const pos: Vec2 = {
          x: camp.pos.x + Math.cos(a) * 18,
          y: camp.pos.y + Math.sin(a) * 18,
        };
        this.units.push(new JungleMonster(pos));
      }
    }
  }

  start(): void {
    if (this.phase === "start") this.phase = "playing";
  }

  interactRadius(_hero: Hero): number {
    return HERO.interactRadius;
  }

  // ---- mutations used by systems ----

  damageUnit(target: Unit, amount: number, color: string): void {
    if (!target.alive) return;
    target.hp -= amount;
    this.addDamageNumber(target.pos, Math.round(amount).toString(), color);
    if (target.hp <= 0) {
      target.hp = 0;
      this.onDeath(target);
    }
  }

  healUnit(target: Unit, amount: number): void {
    if (!target.alive) return;
    const before = target.hp;
    target.hp = Math.min(target.maxHp, target.hp + amount);
    const healed = Math.round(target.hp - before);
    if (healed > 0) {
      this.addDamageNumber(target.pos, "+" + healed, COLORS.heal);
    }
  }

  addDamageNumber(pos: Vec2, text: string, color: string): void {
    this.damageNumbers.push(
      new DamageNumber(
        { x: pos.x + (this.time * 53) % 7 - 3, y: pos.y },
        text,
        color,
      ),
    );
  }

  private onDeath(u: Unit): void {
    u.alive = false;
    u.target = null;
    if (u instanceof Hero) {
      u.respawnTimer = RESPAWN_TIME;
      u.moveTarget = null;
    } else if (u instanceof Throne) {
      this.phase = u.team === Team.Blue ? "defeat" : "victory";
    }
    // Towers / minions / monsters are pruned in cleanup().
  }

  // ---- player input hooks ----

  setPlayerMove(world: Vec2): void {
    if (this.phase !== "playing" || !this.player.alive) return;
    this.player.moveTarget = { x: world.x, y: world.y };
  }

  playerAbilities(): AbilitySlot[] {
    const slots: AbilitySlot[] = [];
    if (!this.player.alive) return slots; // hidden while respawning
    const ctx = buildContext(this, this.player, this.interactRadius(this.player));
    for (const ability of ABILITY_LIST) {
      // Only surface an ability that's currently castable (target/ally in
      // range); on-cooldown ones still show (dimmed) since they stay available.
      if (!ability.available(ctx)) continue;
      const cd = this.player.cooldowns[ability.id] ?? 0;
      slots.push({
        ability,
        ready: cd <= 0,
        cooldownFrac: cd / ability.cooldown,
      });
    }
    return slots;
  }

  castPlayerAbility(id: string): void {
    if (this.phase !== "playing") return;
    castAbility(this, this.player, id);
  }

  // ---- main update ----

  update(dt: number): void {
    if (this.phase !== "playing") return;
    this.time += dt;

    updateSpawner(this, dt);
    updateAi(this, dt);
    acquireTargets(this);
    updateJungle(this, dt);
    updateMovement(this, dt);
    updateCombat(this, dt);
    updateProjectiles(this, dt);

    tickCooldowns(this.player, dt);
    tickCooldowns(this.enemy, dt);

    this.updateEffects(dt);
    this.updateThrones();
    this.handleRespawns(dt);
    this.cleanup();
  }

  private updateEffects(dt: number): void {
    for (const d of this.damageNumbers) {
      d.age += dt;
      d.pos.y -= 22 * dt;
    }
    this.damageNumbers = this.damageNumbers.filter((d) => d.age < d.lifetime);
  }

  private updateThrones(): void {
    for (const throne of [this.blueThrone, this.redThrone]) {
      let exposed = false;
      for (const lane of ALL_LANES) {
        const towersLeft = this.units.filter(
          (u) =>
            u instanceof Tower &&
            u.alive &&
            u.team === throne.team &&
            u.lane === lane.id,
        ).length;
        if (towersLeft === 0) exposed = true;
      }
      throne.vulnerable = exposed;
    }
  }

  private handleRespawns(dt: number): void {
    for (const hero of [this.player, this.enemy]) {
      if (hero.alive) continue;
      hero.respawnTimer -= dt;
      if (hero.respawnTimer <= 0) {
        hero.alive = true;
        hero.hp = hero.maxHp;
        hero.pos = { ...hero.spawnPos };
        hero.moveTarget = null;
        hero.target = null;
        hero.attackCooldown = 0;
      }
    }
  }

  private cleanup(): void {
    this.units = this.units.filter((u) => {
      if (u.alive) return true;
      // Heroes persist (they respawn); everything else is removed when dead.
      return u instanceof Hero;
    });
  }
}
