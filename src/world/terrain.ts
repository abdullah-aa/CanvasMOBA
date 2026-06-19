import { COLORS, WORLD_W, WORLD_H } from "../game/constants";
import {
  ALL_LANES,
  BLUE_BASE,
  CAMPS,
  RED_BASE,
  RIVER,
} from "./map";

let cached: HTMLCanvasElement | null = null;

/** Pre-render the static map (grass, river, lanes, bases) once at world res. */
export function getTerrain(): HTMLCanvasElement {
  if (cached) return cached;

  const cv = document.createElement("canvas");
  cv.width = WORLD_W;
  cv.height = WORLD_H;
  const ctx = cv.getContext("2d")!;

  // Grass / jungle base with a soft checker so the field reads as terrain.
  ctx.fillStyle = COLORS.jungle;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  const cell = 100;
  for (let y = 0; y < WORLD_H; y += cell) {
    for (let x = 0; x < WORLD_W; x += cell) {
      if (((x + y) / cell) % 2 === 0) {
        ctx.fillStyle = COLORS.grass;
        ctx.fillRect(x, y, cell, cell);
      }
    }
  }

  // River band along the anti-diagonal.
  ctx.lineCap = "round";
  ctx.strokeStyle = COLORS.river;
  ctx.lineWidth = RIVER.halfWidth * 2;
  ctx.beginPath();
  ctx.moveTo(RIVER.a.x, RIVER.a.y);
  ctx.lineTo(RIVER.b.x, RIVER.b.y);
  ctx.stroke();

  // Lanes: a wide dirt strip with a lighter edge.
  for (const lane of ALL_LANES) {
    drawPolyline(ctx, lane.points, 50, COLORS.laneEdge);
    drawPolyline(ctx, lane.points, 40, COLORS.lane);
  }

  // Base pads.
  drawBase(ctx, BLUE_BASE.x, BLUE_BASE.y, COLORS.blueDark);
  drawBase(ctx, RED_BASE.x, RED_BASE.y, COLORS.redDark);

  // Camp ground markers.
  for (const camp of CAMPS) {
    ctx.fillStyle = "rgba(120,108,37,0.18)";
    ctx.beginPath();
    ctx.arc(camp.pos.x, camp.pos.y, 42, 0, Math.PI * 2);
    ctx.fill();
  }

  cached = cv;
  return cv;
}

function drawPolyline(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number }[],
  width: number,
  color: string,
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
}

function drawBase(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 95, 0, Math.PI * 2);
  ctx.fill();
}
