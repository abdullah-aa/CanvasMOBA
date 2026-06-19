import { FIXED_DT } from "./game/constants";
import { Game } from "./game/Game";
import { Renderer } from "./render/renderer";
import { attachInput } from "./input/input";

const canvas = document.getElementById("game") as HTMLCanvasElement;
const renderer = new Renderer(canvas);
const game = new Game();

renderer.resize();
window.addEventListener("resize", () => renderer.resize());
window.addEventListener("orientationchange", () => renderer.resize());

attachInput(canvas, renderer, game);

// Fixed-timestep logic, variable render.
let last = performance.now();
let accumulator = 0;
const MAX_FRAME = 0.25; // clamp huge gaps (tab switches)

function frame(now: number): void {
  let dt = (now - last) / 1000;
  last = now;
  if (dt > MAX_FRAME) dt = MAX_FRAME;

  accumulator += dt;
  while (accumulator >= FIXED_DT) {
    game.update(FIXED_DT);
    accumulator -= FIXED_DT;
  }

  renderer.render(game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
