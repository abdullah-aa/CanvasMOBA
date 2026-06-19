import { HERO } from "../game/constants";
import { Vec2 } from "../util";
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

// Emoji icon per ability id.
const ICONS: Record<string, string> = {
  strike: "⚔️", // crossed swords
  bolt: "⚡", // high voltage
  rally: "✨", // sparkles
};

const BTN = 26; // icon diameter (px)
const GAP = 8; // vertical gap between icons

export function drawHud(
  ctx: CanvasRenderingContext2D,
  renderer: Renderer,
  game: Game,
): void {
  const L = renderer.layout;
  buttons = [];

  // Wave timer, small at top-center.
  ctx.fillStyle = "rgba(231,236,245,0.6)";
  ctx.font = "13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText(`Next wave: ${Math.ceil(game.waveTimer)}s`, L.w / 2, 8);

  if (game.phase !== "playing") return;

  drawAbilityButtons(ctx, renderer, game);
}

/** Floating emoji ability buttons stacked beside the player hero. */
function drawAbilityButtons(
  ctx: CanvasRenderingContext2D,
  renderer: Renderer,
  game: Game,
): void {
  const slots = game.playerAbilities();
  if (slots.length === 0) return; // hero dead / respawning

  const L = renderer.layout;
  const hero = renderer.worldToScreen(game.player.pos);
  // Sit just outside the hero's interaction-range ring so the icons don't
  // crowd the combat happening around the hero.
  const ringR = HERO.interactRadius * L.scale + 12;
  const totalH = slots.length * BTN + (slots.length - 1) * GAP;

  // Default to the hero's right; flip left if that would run off-screen.
  let bx = hero.x + ringR;
  if (bx + BTN > L.w - 4) bx = hero.x - ringR - BTN;
  bx = Math.max(4, Math.min(L.w - BTN - 4, bx));
  // Vertically centered on the hero, clamped on-screen.
  let top = hero.y - totalH / 2;
  top = Math.max(4, Math.min(L.h - totalH - 4, top));

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  slots.forEach((slot, i) => {
    const { ability, ready, cooldownFrac } = slot;
    const radius = BTN / 2;
    const cx = bx + radius;
    const cy = top + i * (BTN + GAP) + radius;

    // Faint disc behind the emoji for a tap affordance.
    ctx.globalAlpha = ready ? 0.32 : 0.18;
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    // Emoji: bright when ready, dim while on cooldown.
    ctx.globalAlpha = ready ? 0.85 : 0.35;
    ctx.font = `${Math.round(BTN * 0.62)}px system-ui, sans-serif`;
    ctx.fillText(ICONS[ability.id] ?? ability.name[0], cx, cy);

    // Cooldown sweep (clockwise from top), reused from the old HUD buttons.
    if (!ready && cooldownFrac > 0) {
      ctx.globalAlpha = 1;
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

    // Outline ring.
    ctx.globalAlpha = ready ? 0.7 : 0.3;
    ctx.strokeStyle = ability.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    buttons.push({ id: ability.id, x: bx, y: cy - radius, w: BTN, h: BTN });
  });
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
