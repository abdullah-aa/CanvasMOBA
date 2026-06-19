import { TOWER, TOWER_LAYOUT, WORLD_W, WORLD_H } from "../game/constants";
import { LaneId, Team } from "../types";
import { Vec2, dist, lerpVec, roundCorners } from "../util";

// Vertical arena. Blue base bottom-center, Red base top-center.
export const BLUE_BASE: Vec2 = { x: WORLD_W / 2, y: WORLD_H - 160 };
export const RED_BASE: Vec2 = { x: WORLD_W / 2, y: 160 };

// Three lanes of distinct lengths from BLUE_BASE -> RED_BASE: a straight Mid
// (shortest), a Left lane with a medium outward bow, and a Right lane with a
// bigger bow. Each side lane has a long straight vertical run through center so
// the forward towers sit on a straight segment (clean standoff).
const LANE_POINTS: Record<LaneId, Vec2[]> = {
  [LaneId.Left]: [
    BLUE_BASE,
    { x: 320, y: 1560 },
    { x: 320, y: 440 },
    RED_BASE,
  ],
  [LaneId.Mid]: [BLUE_BASE, RED_BASE],
  [LaneId.Right]: [
    BLUE_BASE,
    { x: 1000, y: 1560 },
    { x: 1000, y: 440 },
    RED_BASE,
  ],
};

export interface Lane {
  id: LaneId;
  points: Vec2[];
  segLen: number[]; // length of each segment
  cum: number[]; // cumulative length at each point
  length: number; // total arc length
}

// Sharp lane corners are rounded into smooth fillets; the straight runs (where
// the towers sit) and the base endpoints are left untouched.
const CORNER_CUT = 140;
const CORNER_SAMPLES = 12;

function buildLane(id: LaneId): Lane {
  const points = roundCorners(LANE_POINTS[id], CORNER_CUT, CORNER_SAMPLES);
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
  [LaneId.Left]: buildLane(LaneId.Left),
  [LaneId.Mid]: buildLane(LaneId.Mid),
  [LaneId.Right]: buildLane(LaneId.Right),
};

export const ALL_LANES: Lane[] = [
  LANES[LaneId.Left],
  LANES[LaneId.Mid],
  LANES[LaneId.Right],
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

// River band runs horizontally across the center, between the two bases.
export const RIVER = {
  a: { x: 0, y: WORLD_H / 2 },
  b: { x: WORLD_W, y: WORLD_H / 2 },
  halfWidth: 80,
};

// Jungle camps tucked between the lanes (rotationally symmetric about center).
export interface CampSpec {
  pos: Vec2;
}
export const CAMPS: CampSpec[] = [
  { pos: { x: 460, y: 1240 } }, // left jungle (between Left & Mid, blue side)
  { pos: { x: 740, y: 760 } }, // right jungle (between Mid & Right, red side)
];
