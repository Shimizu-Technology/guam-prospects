import { PeelEngine, type PeelHooks } from "./engine";

/** Browsers allow a page only so many drawing contexts, so every sticker borrows this one instead of making its own. */
let one: { canvas: HTMLCanvasElement; engine: PeelEngine } | null = null;
let leaving = 0;

/** Null when this browser has no graphics to draw with. */
export function borrow(into: HTMLElement, hooks: PeelHooks): { canvas: HTMLCanvasElement; engine: PeelEngine } | null {
  clearTimeout(leaving);
  if (!one || one.engine.lost) {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    const engine = PeelEngine.create(canvas, hooks);
    if (!engine) return null;
    one = { canvas, engine };
  }
  one.engine.hooks = hooks;
  into.append(one.canvas);
  return one;
}

/** Puts it down. If no other sticker picks it up, the page has moved on, so its memory goes back too. */
export function release(engine: PeelEngine): void {
  engine.idle();
  clearTimeout(leaving);
  leaving = window.setTimeout(() => {
    if (!one || one.engine !== engine || one.canvas.isConnected) return;
    one = null;
    engine.destroy();
  }, 1500);
}
