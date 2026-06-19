// Shared enums / type aliases.

export enum Team {
  Blue = "blue",
  Red = "red",
  Neutral = "neutral",
}

export enum UnitKind {
  Hero = "hero",
  MeleeMinion = "melee",
  RangedMinion = "ranged",
  Tower = "tower",
  Throne = "throne",
  Jungle = "jungle",
}

export enum LaneId {
  Top = 0,
  Mid = 1,
  Bot = 2,
}

export enum AiState {
  LanePush = "lanePush",
  Engage = "engage",
  Retreat = "retreat",
}

export type GamePhase = "start" | "playing" | "victory" | "defeat";

export const enemyTeam = (t: Team): Team =>
  t === Team.Blue ? Team.Red : Team.Blue;
