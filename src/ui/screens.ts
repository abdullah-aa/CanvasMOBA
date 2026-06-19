import { COLORS } from "../game/constants";
import type { GamePhase } from "../types";
import type { Layout } from "../render/renderer";
import type { Game } from "../game/Game";

export function drawScreens(
  ctx: CanvasRenderingContext2D,
  layout: Layout,
  game: Game,
): void {
  if (game.phase === "playing") return;

  const { w, h } = layout;
  ctx.fillStyle = "rgba(5,7,12,0.72)";
  ctx.fillRect(0, 0, w, h);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  let title = "Canvas MOBA";
  let subtitle = "Tap to start";
  let color = COLORS.text;

  const phase: GamePhase = game.phase;
  if (phase === "victory") {
    title = "Victory!";
    subtitle = "Tap to play again";
    color = COLORS.blue;
  } else if (phase === "defeat") {
    title = "Defeat";
    subtitle = "Tap to play again";
    color = COLORS.red;
  }

  ctx.fillStyle = color;
  ctx.font = `bold ${Math.round(Math.min(w, h) * 0.09)}px system-ui, sans-serif`;
  ctx.fillText(title, w / 2, h / 2 - 30);

  ctx.fillStyle = COLORS.text;
  ctx.font = `${Math.round(Math.min(w, h) * 0.035)}px system-ui, sans-serif`;
  ctx.fillText(subtitle, w / 2, h / 2 + 24);

  if (phase === "start") {
    ctx.fillStyle = "rgba(231,236,245,0.6)";
    ctx.font = `${Math.round(Math.min(w, h) * 0.026)}px system-ui, sans-serif`;
    ctx.fillText(
      "Tap the map to move. Down a lane's two towers to expose the throne.",
      w / 2,
      h / 2 + 64,
    );
  }
}
