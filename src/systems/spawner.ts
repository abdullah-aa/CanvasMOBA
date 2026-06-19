import { WAVE } from "../game/constants";
import { Team } from "../types";
import { Minion } from "../entities/units";
import { ALL_LANES, Lane, pointAtArc } from "../world/map";
import type { Game } from "../game/Game";

// Group composition: two melee, one ranged (ranged trails behind).
const GROUP: { ranged: boolean }[] = [
  { ranged: false },
  { ranged: false },
  { ranged: true },
];

function spawnGroup(game: Game, team: Team, lane: Lane): void {
  const dir = team === Team.Blue ? 1 : -1;
  const base = team === Team.Blue ? 0 : lane.length;
  GROUP.forEach((spec, i) => {
    const progress = base - dir * i * WAVE.spacing;
    const clamped = Math.max(0, Math.min(lane.length, progress));
    const pos = pointAtArc(lane, clamped);
    game.units.push(new Minion(team, spec.ranged, lane, clamped, pos));
  });
}

export function spawnWave(game: Game): void {
  for (const lane of ALL_LANES) {
    spawnGroup(game, Team.Blue, lane);
    spawnGroup(game, Team.Red, lane);
  }
}

export function updateSpawner(game: Game, dt: number): void {
  game.waveTimer -= dt;
  if (game.waveTimer <= 0) {
    game.waveTimer = WAVE.interval;
    spawnWave(game);
  }
}
