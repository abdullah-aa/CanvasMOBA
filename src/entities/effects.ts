import { Team } from "../types";
import { Vec2 } from "../util";
import { Unit } from "./units";

let nextId = 1;

/**
 * Projectile. Either homing (has `target`) or a skillshot (has `dir` + travel
 * range). Skillshots hit the first valid enemy they overlap.
 */
export class Projectile {
  id = nextId++;
  pos: Vec2;
  dead = false;

  constructor(
    pos: Vec2,
    public team: Team,
    public damage: number,
    public speed: number,
    public color: string,
    public radius: number,
    public target: Unit | null, // homing target
    public dir: Vec2 | null = null, // skillshot direction (unit vector)
    public rangeLeft = 0, // remaining travel distance for skillshots
    public isAbility = false,
  ) {
    this.pos = { x: pos.x, y: pos.y };
  }

  get isSkillshot(): boolean {
    return this.dir !== null;
  }
}

export class DamageNumber {
  pos: Vec2;
  age = 0;
  lifetime = 0.75;

  constructor(
    pos: Vec2,
    public text: string,
    public color: string,
    public size = 11,
  ) {
    // jitter a touch so stacked numbers don't perfectly overlap
    this.pos = { x: pos.x, y: pos.y };
  }
}
