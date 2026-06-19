import { COLORS } from "../game/constants";
import { clamp, Vec2 } from "../util";
import type { Game } from "../game/Game";
import type { Renderer } from "../render/renderer";

interface ButtonRect {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

// Updated every frame; read by input hit-testing.
let buttons: ButtonRect[] = [];

export function drawHud(
  ctx: CanvasRenderingContext2D,
  renderer: Renderer,
  game: Game,
): void {
  const L = renderer.layout;
  buttons = [];

  // Strip background.
  ctx.fillStyle = COLORS.hud;
  ctx.fillRect(0, L.hudY, L.w, L.hudH);
  ctx.fillStyle = COLORS.hudEdge;
  ctx.fillRect(0, L.hudY, L.w, 2);

  drawTopBars(ctx, L, game);

  // Ability buttons (contextual).
  const slots = game.playerAbilities();
  const btnSize = clamp(L.hudH * 0.46, 56, 92);
  const gap = btnSize * 0.28;
  const totalW = slots.length * btnSize + Math.max(0, slots.length - 1) * gap;
  let bx = (L.w - totalW) / 2;
  const by = L.hudY + L.hudH - btnSize - 14;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (const slot of slots) {
    const { ability, ready, cooldownFrac } = slot;
    const cx = bx + btnSize / 2;
    const cy = by + btnSize / 2;
    const radius = btnSize / 2;

    // base
    ctx.fillStyle = ready ? ability.color : "#3a3f4d";
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    // cooldown sweep (clockwise from top)
    if (!ready && cooldownFrac > 0) {
      ctx.fillStyle = "rgba(0,0,0,0.55)";
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(
        cx,
        cy,
        radius,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * cooldownFrac,
        false,
      );
      ctx.closePath();
      ctx.fill();
    }

    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#fff";
    ctx.font = `bold ${Math.round(btnSize * 0.22)}px system-ui, sans-serif`;
    ctx.fillText(ability.name, cx, cy);

    buttons.push({ id: ability.id, x: bx, y: by, w: btnSize, h: btnSize });
    bx += btnSize + gap;
  }

  if (slots.length === 0) {
    ctx.fillStyle = "rgba(231,236,245,0.4)";
    ctx.font = "14px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      game.player.alive
        ? "Move near an enemy or ally for abilities"
        : "Respawning...",
      L.w / 2,
      L.hudY + L.hudH - 34,
    );
  }
}

function drawTopBars(
  ctx: CanvasRenderingContext2D,
  L: { w: number; hudY: number; hudH: number },
  game: Game,
): void {
  const pad = 12;
  const barW = L.w / 2 - pad * 1.5;
  const barH = 14;
  const y = L.hudY + 10;

  throneBar(ctx, pad, y, barW, barH, game.blueThrone, "Your Throne", COLORS.blue);
  throneBar(
    ctx,
    L.w - pad - barW,
    y,
    barW,
    barH,
    game.redThrone,
    "Enemy Throne",
    COLORS.red,
  );

  // Wave timer.
  ctx.fillStyle = "rgba(231,236,245,0.65)";
  ctx.font = "12px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText(
    `Next wave: ${Math.ceil(game.waveTimer)}s`,
    L.w / 2,
    y + barH + 6,
  );
}

function throneBar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  throne: { hp: number; maxHp: number; vulnerable: boolean },
  label: string,
  color: string,
): void {
  const frac = clamp(throne.hp / throne.maxHp, 0, 1);
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * frac, h);
  ctx.strokeStyle = throne.vulnerable ? "#fff" : "rgba(255,255,255,0.25)";
  ctx.lineWidth = throne.vulnerable ? 2 : 1;
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = COLORS.text;
  ctx.font = "11px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "bottom";
  ctx.fillText(
    `${label}${throne.vulnerable ? " (exposed!)" : ""}`,
    x + 2,
    y - 2,
  );
}

/** Returns the ability id at a screen point, or null. */
export function hudHitTest(p: Vec2): string | null {
  for (const b of buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      return b.id;
    }
  }
  return null;
}
