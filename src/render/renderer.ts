import {
  COLORS,
  HERO,
  HUD_FRACTION,
  HUD_MAX,
  HUD_MIN,
  WORLD,
} from "../game/constants";
import { Team, UnitKind } from "../types";
import { clamp, Vec2 } from "../util";
import { Throne, Unit } from "../entities/units";
import { getTerrain } from "../world/terrain";
import type { Game } from "../game/Game";
import { drawHud } from "../ui/hud";
import { drawScreens } from "../ui/screens";

export interface Layout {
  w: number;
  h: number;
  mapX: number;
  mapY: number;
  mapSize: number;
  scale: number;
  hudY: number;
  hudH: number;
}

export class Renderer {
  ctx: CanvasRenderingContext2D;
  layout: Layout;

  constructor(public canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d")!;
    this.layout = this.computeLayout(canvas.clientWidth, canvas.clientHeight);
  }

  resize(): void {
    const dpr = window.devicePixelRatio || 1;
    const cssW = window.innerWidth;
    const cssH = window.innerHeight;
    this.canvas.width = Math.round(cssW * dpr);
    this.canvas.height = Math.round(cssH * dpr);
    this.canvas.style.width = cssW + "px";
    this.canvas.style.height = cssH + "px";
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.layout = this.computeLayout(cssW, cssH);
  }

  private computeLayout(w: number, h: number): Layout {
    const hudH = clamp(h * HUD_FRACTION, HUD_MIN, HUD_MAX);
    const areaH = h - hudH;
    const mapSize = Math.min(w, areaH);
    const mapX = (w - mapSize) / 2;
    const mapY = (areaH - mapSize) / 2;
    return {
      w,
      h,
      mapX,
      mapY,
      mapSize,
      scale: mapSize / WORLD,
      hudY: h - hudH,
      hudH,
    };
  }

  worldToScreen(p: Vec2): Vec2 {
    return {
      x: this.layout.mapX + p.x * this.layout.scale,
      y: this.layout.mapY + p.y * this.layout.scale,
    };
  }

  screenToWorld(s: Vec2): Vec2 {
    return {
      x: (s.x - this.layout.mapX) / this.layout.scale,
      y: (s.y - this.layout.mapY) / this.layout.scale,
    };
  }

  isInMap(s: Vec2): boolean {
    const L = this.layout;
    return (
      s.x >= L.mapX &&
      s.x <= L.mapX + L.mapSize &&
      s.y >= L.mapY &&
      s.y <= L.mapY + L.mapSize
    );
  }

  render(game: Game): void {
    const ctx = this.ctx;
    const L = this.layout;

    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, L.w, L.h);

    // Terrain (pre-rendered) scaled into the map rect.
    ctx.drawImage(getTerrain(), L.mapX, L.mapY, L.mapSize, L.mapSize);

    // Player interaction radius hint.
    if (game.player.alive) {
      const c = this.worldToScreen(game.player.pos);
      ctx.strokeStyle = "rgba(61,165,255,0.18)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(c.x, c.y, HERO.interactRadius * L.scale, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Move-target marker.
    if (game.player.moveTarget) {
      const m = this.worldToScreen(game.player.moveTarget);
      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 8, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Entities, back-to-front by world Y.
    const sorted = [...game.units].filter((u) => u.alive);
    sorted.sort((a, b) => a.pos.y - b.pos.y);
    for (const u of sorted) this.drawUnit(u);

    // Projectiles.
    for (const p of game.projectiles) {
      const s = this.worldToScreen(p.pos);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, Math.max(2, p.radius * L.scale * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }

    // Damage numbers.
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const d of game.damageNumbers) {
      const s = this.worldToScreen(d.pos);
      const a = clamp(1 - d.age / d.lifetime, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = d.color;
      ctx.font = `bold ${Math.round(d.size)}px system-ui, sans-serif`;
      ctx.fillText(d.text, s.x, s.y);
    }
    ctx.globalAlpha = 1;

    // HUD + overlays.
    drawHud(ctx, this, game);
    drawScreens(ctx, this.layout, game);
  }

  private teamColor(team: Team, dark = false): string {
    if (team === Team.Blue) return dark ? COLORS.blueDark : COLORS.blue;
    if (team === Team.Red) return dark ? COLORS.redDark : COLORS.red;
    return dark ? COLORS.neutralDark : COLORS.neutral;
  }

  private drawUnit(u: Unit): void {
    const ctx = this.ctx;
    const s = this.worldToScreen(u.pos);
    const r = Math.max(3, u.radius * this.layout.scale);
    const fill = this.teamColor(u.team);
    const dark = this.teamColor(u.team, true);

    ctx.lineWidth = 2;

    switch (u.kind) {
      case UnitKind.Hero: {
        ctx.fillStyle = fill;
        ctx.strokeStyle = "#fff";
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // facing nub
        ctx.strokeStyle = "#fff";
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x + Math.cos(u.facing) * r, s.y + Math.sin(u.facing) * r);
        ctx.stroke();
        break;
      }
      case UnitKind.MeleeMinion: {
        ctx.fillStyle = fill;
        ctx.strokeStyle = dark;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }
      case UnitKind.RangedMinion: {
        ctx.fillStyle = fill;
        ctx.strokeStyle = dark;
        this.triangle(s.x, s.y, r + 1);
        ctx.fill();
        ctx.stroke();
        break;
      }
      case UnitKind.Tower: {
        ctx.fillStyle = dark;
        ctx.strokeStyle = fill;
        ctx.beginPath();
        ctx.rect(s.x - r, s.y - r, r * 2, r * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }
      case UnitKind.Throne: {
        const throne = u as Throne;
        ctx.fillStyle = dark;
        ctx.strokeStyle = fill;
        this.diamond(s.x, s.y, r);
        ctx.fill();
        ctx.stroke();
        if (!throne.vulnerable) {
          ctx.strokeStyle = "rgba(255,255,255,0.6)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(s.x, s.y, r + 6, 0, Math.PI * 2);
          ctx.stroke();
        }
        break;
      }
      case UnitKind.Jungle: {
        ctx.fillStyle = fill;
        ctx.strokeStyle = dark;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }
    }

    this.drawHealthBar(u, s, r);
  }

  private drawHealthBar(u: Unit, s: Vec2, r: number): void {
    if (!u.alive) return;
    const frac = clamp(u.hp / u.maxHp, 0, 1);
    const w = Math.max(16, r * 2.4);
    const h = 4;
    const x = s.x - w / 2;
    const y = s.y - r - 9;
    const ctx = this.ctx;
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle =
      u.team === Team.Blue
        ? COLORS.blue
        : u.team === Team.Red
          ? COLORS.red
          : COLORS.neutral;
    ctx.fillRect(x, y, w * frac, h);
  }

  private triangle(x: number, y: number, r: number): void {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y + r);
    ctx.lineTo(x - r, y + r);
    ctx.closePath();
  }

  private diamond(x: number, y: number, r: number): void {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
  }
}
