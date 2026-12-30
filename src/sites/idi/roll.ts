/**
 * How one food takes over from another. The new one comes in from the side over the old one, and its picture moves
 * against that, larger and turned a little, so it rolls to rest behind its own edge. Then the sticker is slapped on and the food gives.
 * Only transforms and opacity move, and the browser runs them, so work on the page can't hold them up.
 */
const ROLL = 520;
const SLAP = 330;
const OUT = "cubic-bezier(0.22, 0.9, 0.24, 1)";

type Side = 1 | -1;
interface Parts {
  print: HTMLElement;
  food: HTMLElement;
  spot: HTMLElement;
}
const parts = (print: HTMLElement): Parts => ({ print, food: print.querySelector(".print-food") as HTMLElement, spot: print.querySelector(".spot") as HTMLElement });

/** With `far` of the new one showing, 0 to 1. */
const at = (side: Side, far: number) => {
  const left = 1 - far;
  return {
    print: { transform: `translate3d(${side * 100 * left}%, 0, 0)` },
    food: { transform: `translate3d(${-side * 58 * left}%, 0, 0) scale(${1 + 0.22 * left}) rotate(${side * 7 * left}deg)` },
    out: { transform: `translate3d(${-side * 26 * far}%, 0, 0)` },
    shade: { opacity: `${0.34 * far}` },
  };
};

const under = (print: HTMLElement | undefined) => ({ out: print?.querySelector<HTMLElement>(".print-out"), shade: print?.querySelector<HTMLElement>(".print-shade") });

/** Under a finger: exactly where the finger has it. */
export function rollTo(node: HTMLElement, old: HTMLElement | undefined, side: Side, far: number): void {
  const { food, spot } = parts(node);
  const place = at(side, far);
  node.style.visibility = "visible";
  node.style.transform = place.print.transform;
  food.style.transform = place.food.transform;
  spot.style.opacity = "0";
  const below = under(old);
  if (below.out) below.out.style.transform = place.out.transform;
  if (below.shade) below.shade.style.opacity = place.shade.opacity;
}
/** Takes a finger's hold off both again. */
export function letGo(node: HTMLElement, old: HTMLElement | undefined): void {
  const below = under(old);
  for (const el of [node, parts(node).food, parts(node).spot, below.out, below.shade]) el?.style.removeProperty("transform");
  for (const el of [parts(node).spot, below.shade]) el?.style.removeProperty("opacity");
}

const move = (el: Element | null | undefined, from: Keyframe, to: Keyframe, duration: number) => el?.animate([from, to], { duration, easing: OUT, fill: "both" });

/** Not far enough: both go back to where they were. */
export async function rollBack(node: HTMLElement, old: HTMLElement | undefined, side: Side, far: number): Promise<void> {
  const [here, home] = [at(side, far), at(side, 0)];
  const below = under(old);
  const all = [move(node, here.print, home.print, 260), move(parts(node).food, here.food, home.food, 260), move(below.out, here.out, home.out, 260), move(below.shade, here.shade, home.shade, 260)];
  await Promise.all(all.map((a) => a?.finished));
  letGo(node, old);
  node.style.removeProperty("visibility");
  all.forEach((a) => a?.cancel());
}

/** The sticker comes down onto the food. Resolves once it lies still. */
export function slap(spot: Element, side: Side, delay: number): Promise<unknown> {
  return spot.animate(
    [
      { opacity: 0, transform: `translate3d(0, -16%, 0) scale(1.6) rotate(${side * -15}deg)`, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" },
      { opacity: 1, offset: 0.2 },
      { opacity: 1, transform: `translate3d(0, 0, 0) scale(0.955) rotate(${side * 1.2}deg)`, offset: 0.55, easing: "ease-out" },
      { opacity: 1, transform: `translate3d(0, 0, 0) scale(1.018) rotate(${side * -0.4}deg)`, offset: 0.8, easing: "ease-in-out" },
      { opacity: 1, transform: "none" },
    ],
    { duration: SLAP, delay, fill: "backwards" },
  ).finished;
}

/** Lays `node` over everything in `below`, from `far` if a finger had already brought it part of the way. */
export async function rollIn(node: HTMLElement, below: HTMLElement[], side: Side, far: number): Promise<unknown> {
  const { food, spot } = parts(node);
  const [here, home] = [at(side, far), at(side, 1)];
  const time = ROLL * (1 - 0.45 * far);
  node.style.visibility = "visible";
  letGo(node, undefined);
  node.animate([here.print, home.print], { duration: time, easing: OUT });
  food.animate([here.food, home.food], { duration: time, easing: OUT });
  for (const old of below) {
    const { out, shade } = under(old);
    // One already on its way out keeps going.
    if (!out || out.dataset.leaving !== undefined) continue;
    out.dataset.leaving = "";
    move(out, here.out, home.out, time);
    move(shade, here.shade, home.shade, time);
  }
  const lands = time * 0.5;
  food.querySelector("img")?.animate([{ transform: "scale(1)" }, { transform: "scale(1.02)", easing: "ease-out" }, { transform: "scale(1)" }], { duration: 230, delay: lands + SLAP * 0.52, easing: "ease-out" });
  await Promise.all([slap(spot, side, lands), new Promise((done) => setTimeout(done, time))]);
  return undefined;
}
