// Small math / vector helpers used across the game.

export interface Vec2 {
  x: number;
  y: number;
}

export const v = (x: number, y: number): Vec2 => ({ x, y });

export const add = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x + b.x, y: a.y + b.y });
export const sub = (a: Vec2, b: Vec2): Vec2 => ({ x: a.x - b.x, y: a.y - b.y });
export const scale = (a: Vec2, s: number): Vec2 => ({ x: a.x * s, y: a.y * s });

export const len = (a: Vec2): number => Math.hypot(a.x, a.y);

export const dist = (a: Vec2, b: Vec2): number => Math.hypot(a.x - b.x, a.y - b.y);
export const dist2 = (a: Vec2, b: Vec2): number => {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
};

export const norm = (a: Vec2): Vec2 => {
  const l = len(a);
  return l > 1e-6 ? { x: a.x / l, y: a.y / l } : { x: 0, y: 0 };
};

export const clamp = (x: number, lo: number, hi: number): number =>
  x < lo ? lo : x > hi ? hi : x;

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const lerpVec = (a: Vec2, b: Vec2, t: number): Vec2 => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
});

export const angle = (a: Vec2): number => Math.atan2(a.y, a.x);

/**
 * Round the interior corners of a polyline with quadratic-Bézier fillets,
 * leaving the straight runs between corners (and the endpoints) exactly as-is.
 * `cut` is how far back along each leg the fillet starts; `samples` is the
 * number of points used to draw each rounded corner.
 */
export function roundCorners(pts: Vec2[], cut: number, samples: number): Vec2[] {
  if (pts.length < 3) return pts.map((p) => ({ ...p }));
  const out: Vec2[] = [{ ...pts[0] }];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const c = pts[i + 1];
    // Clamp the cutback so neighbouring fillets never overlap on short legs.
    const ci = Math.min(cut, 0.49 * dist(a, b), 0.49 * dist(b, c));
    const b1 = add(b, scale(norm(sub(a, b)), ci));
    const b2 = add(b, scale(norm(sub(c, b)), ci));
    out.push(b1);
    for (let s = 1; s < samples; s++) {
      const t = s / samples;
      const u = 1 - t;
      // Quadratic Bézier b1 -> b (control) -> b2.
      out.push({
        x: u * u * b1.x + 2 * u * t * b.x + t * t * b2.x,
        y: u * u * b1.y + 2 * u * t * b.y + t * t * b2.y,
      });
    }
    out.push(b2);
  }
  out.push({ ...pts[pts.length - 1] });
  return out;
}

/** Distance from point p to segment ab. */
export function distToSegment(p: Vec2, a: Vec2, b: Vec2): number {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const apx = p.x - a.x;
  const apy = p.y - a.y;
  const len2 = abx * abx + aby * aby;
  let t = len2 > 1e-9 ? (apx * abx + apy * aby) / len2 : 0;
  t = clamp(t, 0, 1);
  const cx = a.x + abx * t;
  const cy = a.y + aby * t;
  return Math.hypot(p.x - cx, p.y - cy);
}
