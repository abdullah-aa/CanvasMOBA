import { Vec2 } from "../util";
import type { Game } from "../game/Game";
import type { Renderer } from "../render/renderer";
import { hudHitTest } from "../ui/hud";

export function attachInput(
  canvas: HTMLCanvasElement,
  renderer: Renderer,
  game: Game,
): void {
  const handle = (clientX: number, clientY: number): void => {
    const rect = canvas.getBoundingClientRect();
    const p: Vec2 = { x: clientX - rect.left, y: clientY - rect.top };

    // Start / restart on any tap when not playing.
    if (game.phase === "start") {
      game.start();
      return;
    }
    if (game.phase === "victory" || game.phase === "defeat") {
      game.reset();
      return;
    }

    // Floating ability buttons (beside the hero) take taps first, since they
    // overlap the map region.
    const id = hudHitTest(p);
    if (id) {
      game.castPlayerAbility(id);
      return;
    }

    // Otherwise a tap on the map issues a move command.
    if (renderer.isInMap(p)) {
      game.setPlayerMove(renderer.screenToWorld(p));
    }
  };

  canvas.addEventListener(
    "pointerdown",
    (e) => {
      e.preventDefault();
      handle(e.clientX, e.clientY);
    },
    { passive: false },
  );
}
