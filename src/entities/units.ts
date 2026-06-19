import {
  HERO,
  MELEE,
  RANGED,
  TOWER,
  THRONE,
  JUNGLE,
} from "../game/constants";
import { AiState, LaneId, Team, UnitKind } from "../types";
import { Vec2 } from "../util";
import { Lane } from "../world/map";

let nextId = 1;

export abstract class Unit {
  id = nextId++;
  pos: Vec2;
  hp: number;
  maxHp: number;
  alive = true;
  facing = 0; // radians

  // Combat stats
  atk = 0;
  range = 0;
  attackInterval = 1;
  attackCooldown = 0; // counts down to 0
  projectileSpeed = 0; // 0 => instant/melee hit
  radius = 10;
  moveSpeed = 0;

  target: Unit | null = null;

  constructor(
    public kind: UnitKind,
    public team: Team,
    pos: Vec2,
    hp: number,
  ) {
    this.pos = { x: pos.x, y: pos.y };
    this.hp = hp;
    this.maxHp = hp;
  }

  get isStructure(): boolean {
    return this.kind === UnitKind.Tower || this.kind === UnitKind.Throne;
  }
}

export class Hero extends Unit {
  moveTarget: Vec2 | null = null;
  cooldowns: Record<string, number> = {};
  isPlayer: boolean;
  spawnPos: Vec2;
  respawnTimer = 0;

  // AI bookkeeping (unused for the player hero)
  aiState: AiState = AiState.LanePush;
  assignedLane: LaneId = LaneId.Mid;
  aiThink = 0;

  constructor(team: Team, pos: Vec2, isPlayer: boolean) {
    super(UnitKind.Hero, team, pos, HERO.hp);
    this.atk = HERO.atk;
    this.range = HERO.range;
    this.attackInterval = HERO.attackInterval;
    this.moveSpeed = HERO.moveSpeed;
    this.radius = HERO.radius;
    this.isPlayer = isPlayer;
    this.spawnPos = { x: pos.x, y: pos.y };
  }
}

export class Minion extends Unit {
  lane: Lane;
  progress: number; // arc length along the lane
  dir: 1 | -1; // +1 = travelling toward Red base, -1 = toward Blue base

  constructor(
    team: Team,
    ranged: boolean,
    lane: Lane,
    progress: number,
    pos: Vec2,
  ) {
    const s = ranged ? RANGED : MELEE;
    super(
      ranged ? UnitKind.RangedMinion : UnitKind.MeleeMinion,
      team,
      pos,
      s.hp,
    );
    this.atk = s.atk;
    this.range = s.range;
    this.attackInterval = s.attackInterval;
    this.moveSpeed = s.moveSpeed;
    this.radius = s.radius;
    this.projectileSpeed = ranged ? RANGED.projectileSpeed : 0;
    this.lane = lane;
    this.progress = progress;
    this.dir = team === Team.Blue ? 1 : -1;
  }
}

export class Tower extends Unit {
  constructor(
    team: Team,
    pos: Vec2,
    public lane: LaneId,
    public tier: 0 | 1,
  ) {
    super(UnitKind.Tower, team, pos, TOWER.hp);
    this.atk = TOWER.atk;
    this.range = TOWER.range;
    this.attackInterval = TOWER.attackInterval;
    this.projectileSpeed = TOWER.projectileSpeed;
    this.radius = TOWER.radius;
  }
}

export class Throne extends Unit {
  vulnerable = false;

  constructor(team: Team, pos: Vec2) {
    super(UnitKind.Throne, team, pos, THRONE.hp);
    this.atk = THRONE.atk;
    this.range = THRONE.range;
    this.attackInterval = THRONE.attackInterval;
    this.projectileSpeed = THRONE.projectileSpeed;
    this.radius = THRONE.radius;
  }
}

export class JungleMonster extends Unit {
  home: Vec2;
  leashing = false;

  constructor(pos: Vec2) {
    super(UnitKind.Jungle, Team.Neutral, pos, JUNGLE.hp);
    this.atk = JUNGLE.atk;
    this.range = JUNGLE.range;
    this.attackInterval = JUNGLE.attackInterval;
    this.moveSpeed = JUNGLE.moveSpeed;
    this.radius = JUNGLE.radius;
    this.home = { x: pos.x, y: pos.y };
  }
}
