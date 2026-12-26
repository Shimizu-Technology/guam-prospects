/**
 * The roll-up door. The painted sign is cut into slats, and each slat is a stiff board that rides up
 * a straight track, bends back round the top, and disappears along the ceiling of the truck.
 * Everything moves by transform and opacity alone, so the list behind is already laid out and still.
 */
const PER_SECOND = 45;

/** How far up the door is, 0 to 1. Spring-loaded: a tug to free it, a run, and a knock against the stop. */
function lifted(t: number): number {
  if (t < 0.07) return 0.014 * Math.sin((t / 0.07) * (Math.PI / 2));
  const u = Math.min(1, (t - 0.07) / 0.71);
  if (u < 1)
    return 0.014 + 0.986 * (0.12 * (u - 2 * u * u + u ** 3) + (3 * u * u - 2 * u ** 3) + 0.75 * (u ** 3 - u * u));
  const v = (t - 0.78) / 0.22;
  return (
    1 -
    0.026 * Math.sin(Math.PI * Math.min(1, v / 0.62)) -
    (v > 0.62 ? 0.006 * Math.sin((Math.PI * (v - 0.62)) / 0.38) : 0)
  );
}

/** Coming down it falls faster than it rose, and lands. */
function dropped(t: number): number {
  const u = Math.min(1, t / 0.76);
  if (u < 1) return 1 - (0.35 * (u - 2 * u * u + u ** 3) + (3 * u * u - 2 * u ** 3) + 1.35 * (u ** 3 - u * u));
  return 0.011 * Math.sin(Math.PI * ((t - 0.76) / 0.24));
}

/**
 * Where a point of the door sits once it has been drawn up to `y` below the lintel. `bent` is how much of
 * the bend the door has taken up: at 0 it hangs straight and simply passes up behind the lintel.
 */
function onTrack(y: number, r: number, bent: number): { y: number; z: number } {
  if (y >= r) return { y, z: 0 };
  const angle = (r - y) / r;
  const round =
    angle < Math.PI / 2
      ? { y: r - r * Math.sin(angle), z: -r * (1 - Math.cos(angle)) }
      : { y: 0, z: -r - r * (angle - Math.PI / 2) };
  return { y: y + (round.y - y) * bent, z: round.z * bent };
}

export interface DoorParts {
  /** The painted panel, still in the page (hidden or not). */
  sign: HTMLElement;
  /** Its height when shut. */
  height: number;
  /** The bottom rail, which carries the search. */
  bar: HTMLElement;
  /** An empty box over the opening where the slats go. */
  roll: HTMLElement;
  /** The rear bumper and the page below it. They're solid, and drop out of sight together before the door is halfway up. */
  under: HTMLElement[];
  /** How far they have to go to be off the screen. */
  drop: number;
}

/** How long a run takes from where the door is now. */
export function runTime(up: boolean, from: number): number {
  return Math.round(up ? Math.max(240, 720 * Math.sqrt(1 - from)) : Math.max(200, 520 * Math.sqrt(from)));
}

/** Every part of the door is placed by one number, so it can turn round anywhere without a jump. */
const bumperAt = (p: number, drop: number) => drop * Math.min(1, Math.max(0, p) / 0.42) ** 1.6;

/** Hangs the slats and gives every part its places for the positions in `at`. Returns the animations, and how to clear them away. */
function hang(
  { sign, height, bar, roll, under, drop }: DoorParts,
  at: number[],
  duration: number
): { running: Animation[]; clear: () => void } {
  // One board per slat, or two where the slats are tall, so the bend stays round.
  const slats = Number(getComputedStyle(sign).getPropertyValue("--slats")) || 10;
  const count = height / slats > 60 ? slats * 2 : slats;
  const slat = height / count;
  const bend = Math.min(92, height * 0.17);
  const timing: KeyframeAnimationOptions = { duration, easing: "linear", fill: "both" };
  const running: Animation[] = [];

  roll.style.height = `${height}px`;
  roll.style.perspective = `${Math.round(height * 1.7)}px`;
  const boards = document.createDocumentFragment();
  for (let i = 0; i < count; i += 1) {
    const board = document.createElement("div");
    board.className = "lf-slat";
    board.style.height = `${slat + 0.5}px`;
    const face = sign.cloneNode(true) as HTMLElement;
    face.removeAttribute("hidden");
    face.removeAttribute("id");
    face.className = `${sign.className} lf-slat-face`;
    face.style.height = `${height}px`;
    face.style.transform = `translateY(${-i * slat}px)`;
    const shade = document.createElement("i");
    board.append(face, shade);
    boards.append(board);
    const moves: Keyframe[] = [];
    const shades: Keyframe[] = [];
    for (const p of at) {
      // Shut, the door hangs flat. It takes up the bend as the first slats reach the track, and lets go of it
      // as the last ones do, so what hangs down in the knock at the top is flat against the rail.
      const drawn = Math.min(1, Math.max(0, (Math.min(p, 1 - p) * height) / (bend * 1.4)));
      const bent = drawn * (2 - drawn);
      const r = Math.max(0.5, bend * bent);
      const a = onTrack(i * slat - p * height, r, bent);
      const b = onTrack((i + 1) * slat - p * height, r, bent);
      const tilt = Math.atan2(b.z - a.z, b.y - a.y);
      const reach = Math.hypot(b.y - a.y, b.z - a.z) / slat;
      moves.push({
        transform: `translate3d(0, ${a.y.toFixed(2)}px, ${a.z.toFixed(2)}px) rotateX(${tilt.toFixed(4)}rad) scaleY(${reach.toFixed(4)})`,
      });
      shades.push({ opacity: Math.min(1, tilt / 1.25).toFixed(3) });
    }
    running.push(board.animate(moves, timing), shade.animate(shades, timing));
  }
  // The dark under the roof, down to the rail, so nothing shows over the top of the slats.
  const dark = document.createElement("div");
  dark.className = "lf-roll-dark";
  roll.replaceChildren(dark, boards);
  roll.hidden = false;

  // The page is laid out open the whole time, with the rail at the top, so the rail hangs from there.
  const rail = at.map((p) => (1 - p) * height);
  running.push(
    dark.animate(
      rail.map((y) => ({ transform: `translateY(${(y - height).toFixed(2)}px)` })),
      timing
    ),
    ...under.map((el) =>
      el.animate(
        at.map((p) => ({ transform: `translateY(${bumperAt(p, drop).toFixed(2)}px)` })),
        timing
      )
    ),
    bar.animate(
      rail.map((y) => ({ transform: `translateY(${y.toFixed(2)}px)` })),
      timing
    )
  );

  return {
    running,
    clear: () => {
      for (const a of running) a.cancel();
      roll.hidden = true;
      roll.replaceChildren();
    },
  };
}

/** Where the door is at each step of a run, 0 shut to 1 open. */
export function course(up: boolean, from: number): number[] {
  const frames = Math.round((runTime(up, from) / 1000) * PER_SECOND);
  return Array.from({ length: frames + 1 }, (_, i) => (up ? from + (1 - from) * lifted(i / frames) : from * dropped(i / frames)));
}

/** Runs the door up or down from where it is, 0 shut to 1 open. Returns a function that clears it away and says how far it had got. */
export function runDoor(parts: DoorParts, up: boolean, from: number, onDone: () => void): () => number {
  const duration = runTime(up, from);
  const at = course(up, from);
  const frames = at.length - 1;
  const { running, clear } = hang(parts, at, duration);
  const last = running[running.length - 1];
  const stop = () => {
    const along = Math.min(1, Math.max(0, Number(last?.currentTime ?? 0) / duration)) * frames;
    const i = Math.min(frames - 1, Math.floor(along));
    const here = at[i] ?? 0;
    clear();
    return here + ((at[i + 1] ?? here) - here) * (along - i);
  };
  if (last)
    last.onfinish = () => {
      onDone();
      stop();
    };
  return stop;
}

/** Holds the door by its handle. `set` puts it anywhere from 0 shut to 1 open; `stop` clears it away and says where it was. */
export function holdDoor(parts: DoorParts, from: number): { set: (p: number) => void; stop: () => number } {
  const steps = 72;
  const { running, clear } = hang(
    parts,
    Array.from({ length: steps + 1 }, (_, i) => i / steps),
    1000
  );
  let held = from;
  const set = (p: number) => {
    held = Math.min(1, Math.max(0, p));
    for (const a of running) a.currentTime = held * 1000;
  };
  for (const a of running) a.pause();
  set(from);
  return {
    set,
    stop: () => {
      clear();
      return held;
    },
  };
}
