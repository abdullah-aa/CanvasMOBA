import { TOWER, TOWER_LAYOUT, WORLD } from "../game/constants";
import { LaneId, Team } from "../types";
import { Vec2, dist, lerpVec } from "../util";

// Classic diagonal square. Blue base bottom-left, Red base top-right.
export const BLUE_BASE: Vec2 = { x: 140, y: WORLD - 140 };
export const RED_BASE: Vec2 = { x: WORLD - 140, y: 140 };

const TL: Vec2 = { x: 140, y: 140 }; // top-left corner
const BR: Vec2 = { x: WORLD - 140, y: WORLD - 140 }; // bottom-right corner

// Each lane is a polyline from BLUE_BASE -> RED_BASE.
const LANE_POINTS: Record<LaneId, Vec2[]> = {
  [LaneId.Top]: [BLUE_BASE, TL, RED_BASE],
  [LaneId.Mid]: [BLUE_BASE, RED_BASE],
  [LaneId.Bot]: [BLUE_BASE, BR, RED_BASE],
};

export interface Lane {
  id: LaneId;
  points: Vec2[];
  segLen: number[]; // length of each segment
  cum: number[]; // cumulative length at each point
  length: number; // total arc length
}

function buildLane(id: LaneId): Lane {
  const points = LANE_POINTS[id];
  const segLen: number[] = [];
  const cum: number[] = [0];
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const l = dist(points[i], points[i + 1]);
    segLen.push(l);
    total += l;
    cum.push(total);
  }
  return { id, points, segLen, cum, length: total };
}

export const LANES: Record<LaneId, Lane> = {
  [LaneId.Top]: buildLane(LaneId.Top),
  [LaneId.Mid]: buildLane(LaneId.Mid),
  [LaneId.Bot]: buildLane(LaneId.Bot),
};

export const ALL_LANES: Lane[] = [
  LANES[LaneId.Top],
  LANES[LaneId.Mid],
  LANES[LaneId.Bot],
];

/** World position at a given arc length `s` along the lane (clamped). */
export function pointAtArc(lane: Lane, s: number): Vec2 {
  if (s <= 0) return { ...lane.points[0] };
  if (s >= lane.length) return { ...lane.points[lane.points.length - 1] };
  for (let i = 0; i < lane.segLen.length; i++) {
    if (s <= lane.cum[i + 1]) {
      const t = (s - lane.cum[i]) / lane.segLen[i];
      return lerpVec(lane.points[i], lane.points[i + 1], t);
    }
  }
  return { ...lane.points[lane.points.length - 1] };
}

export interface TowerSpec {
  team: Team;
  lane: LaneId;
  tier: 0 | 1; // 1 = forward (river-side) tower, 0 = back (base-side) tower
  pos: Vec2;
}

// Towers are placed by world-distance from each lane's center (the minion
// meeting point). The forward tower's range edge stops `brawlMargin` short of
// center, so opposing forward ranges leave a tower-free brawl pocket; the back
// tower layers coverage behind it toward the base. Because each forward tower
// sits on the straight segment leading into center, arc-distance from center
// equals world-distance, so a symmetric arc offset gives an exact world gap.
export function towerSpecs(): TowerSpec[] {
  const specs: TowerSpec[] = [];
  const fwd = TOWER.range + TOWER_LAYOUT.brawlMargin;
  const back = fwd + TOWER_LAYOUT.backSpacing;
  for (const lane of ALL_LANES) {
    const center = lane.length / 2;
    // Blue base sits at arc 0, Red base at arc lane.length.
    specs.push({
      team: Team.Blue,
      lane: lane.id,
      tier: 1,
      pos: pointAtArc(lane, center - fwd),
    });
    specs.push({
      team: Team.Blue,
      lane: lane.id,
      tier: 0,
      pos: pointAtArc(lane, center - back),
    });
    specs.push({
      team: Team.Red,
      lane: lane.id,
      tier: 1,
      pos: pointAtArc(lane, center + fwd),
    });
    specs.push({
      team: Team.Red,
      lane: lane.id,
      tier: 0,
      pos: pointAtArc(lane, center + back),
    });
  }
  return specs;
}

// River band runs along the anti-diagonal (TL <-> BR), perpendicular to mid.
export const RIVER = { a: TL, b: BR, halfWidth: 70 };

// Jungle camps tucked between the lanes.
export interface CampSpec {
  pos: Vec2;
}
export const CAMPS: CampSpec[] = [
  { pos: { x: 330, y: 380 } }, // upper river camp
  { pos: { x: 670, y: 620 } }, // lower river camp
];
