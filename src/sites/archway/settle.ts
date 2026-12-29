/**
 * The layers of the drink on a phone: the page lays out at once, and what moved slides there from
 * where it was. Only transforms animate, so nothing is laid out or painted again on the way.
 */
const STIFF = 13;
const DAMP = 0.84;
export const SETTLE_MS = 620;

/** A spring that goes past by about a hundredth and comes back, like something with weight. */
const SPRING = (() => {
  const wide = STIFF * Math.sqrt(1 - DAMP * DAMP);
  const at = (t: number) => 1 - Math.exp(-DAMP * STIFF * t) * (Math.cos(wide * t) + ((DAMP * STIFF) / wide) * Math.sin(wide * t));
  const points = Array.from({ length: 33 }, (_, i) => (i === 32 ? 1 : at((i / 32) * (SETTLE_MS / 1000))).toFixed(4));
  const curve = `linear(${points.join(", ")})`;
  return typeof CSS !== "undefined" && CSS.supports("transition-timing-function", curve) ? curve : "cubic-bezier(0.22, 1, 0.3, 1)";
})();

export type Places = Map<HTMLElement, number>;

/** Where each one is on the screen now, halfway through a slide or not. */
export const placesOf = (all: HTMLElement[]): Places => new Map(all.map((el) => [el, el.getBoundingClientRect().top]));

let running: Animation[] = [];
/** Ends any slide where it was going, so the layout can be measured. */
export function stopSliding() {
  running.forEach((one) => one.cancel());
  running = [];
}

/** Slides each from where it was to where it is. `done` runs once, when the last has settled or another tap took over. */
export function slideFrom(before: Places, done: () => void) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return done();
  const bottom = window.innerHeight;
  const now = [...before].map(([el, was]) => ({ el, was, box: el.getBoundingClientRect() }));
  running = now
    // What starts and ends off the screen has nothing to show.
    .filter(({ was, box }) => Math.abs(was - box.top) > 0.5 && (box.top < bottom || was < bottom) && (box.bottom > 0 || was + box.height > 0))
    .map(({ el, was, box }) => el.animate([{ transform: `translateY(${was - box.top}px)` }, { transform: "translateY(0)" }], { duration: SETTLE_MS, easing: SPRING }));
  const mine = running;
  void Promise.allSettled(mine.map((one) => one.finished)).then(() => {
    if (running === mine || running.length === 0) done();
  });
}
