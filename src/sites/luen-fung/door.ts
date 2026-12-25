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
  if (u < 1) return 0.014 + 0.986 * (0.12 * (u - 2 * u * u + u ** 3) + (3 * u * u - 2 * u ** 3) + 0.75 * (u ** 3 - u * u));
  const v = (t - 0.78) / 0.22;
  return 1 - 0.026 * Math.sin(Math.PI * Math.min(1, v / 0.62)) - (v > 0.62 ? 0.006 * Math.sin((Math.PI * (v - 0.62)) / 0.38) : 0);
}

/** Coming down it falls faster than it rose, and lands. */
function dropped(t: number): number {
  const u = Math.min(1, t / 0.76);
  if (u < 1) return 1 - (0.35 * (u - 2 * u * u + u ** 3) + (3 * u * u - 2 * u ** 3) + 1.35 * (u ** 3 - u * u));
  return 0.011 * Math.sin(Math.PI * ((t - 0.76) / 0.24));
}

/** Where a point of the door sits once it has been drawn up to `y` below the lintel. */
function onTrack(y: number, r: number): { y: number; z: number } {
  if (y >= r) return { y, z: 0 };
  const angle = (r - y) / r;
  if (angle < Math.PI / 2) return { y: r - r * Math.sin(angle), z: -r * (1 - Math.cos(angle)) };
  return { y: 0, z: -r - (r * (angle - Math.PI / 2)) };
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
}

/** Runs the door up or down. Returns a function that finishes it at once. */
export function runDoor({ sign, height, bar, roll }: DoorParts, up: boolean, onDone: () => void): () => void {
  // One board per slat, or two where the slats are tall, so the bend stays round.
  const slats = Number(getComputedStyle(sign).getPropertyValue("--slats")) || 10;
  const count = height / slats > 60 ? slats * 2 : slats;
  const slat = height / count;
  const bend = Math.min(92, height * 0.17);
  const duration = up ? 720 : 520;
  const frames = Math.round((duration / 1000) * PER_SECOND);
  const at = Array.from({ length: frames + 1 }, (_, i) => (up ? lifted : dropped)(i / frames));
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
      // Shut, the door hangs flat. It takes up the bend as the first slats reach the track.
      const drawn = Math.min(1, Math.max(0, (p * height) / (bend * 1.4)));
      const r = Math.max(0.5, bend * drawn * (2 - drawn));
      const a = onTrack(i * slat - p * height, r);
      const b = onTrack((i + 1) * slat - p * height, r);
      const tilt = Math.atan2(b.z - a.z, b.y - a.y);
      const reach = Math.hypot(b.y - a.y, b.z - a.z) / slat;
      moves.push({ transform: `translate3d(0, ${a.y.toFixed(2)}px, ${a.z.toFixed(2)}px) rotateX(${tilt.toFixed(4)}rad) scaleY(${reach.toFixed(4)})` });
      shades.push({ opacity: Math.min(1, tilt / 1.25).toFixed(3) });
    }
    running.push(board.animate(moves, timing), shade.animate(shades, timing));
  }
  const dark = document.createElement("div");
  dark.className = "lf-roll-dark";
  roll.replaceChildren(dark, boards);
  roll.hidden = false;

  // Going up, the page has already put the rail at the top, so it starts a door's height below. Coming down, the reverse.
  const rail = (p: number) => (up ? 1 - p : -p) * height;
  running.push(bar.animate(at.map((p) => ({ transform: `translateY(${rail(p).toFixed(2)}px)` })), { ...timing, fill: "none" }));

  let over = false;
  const finish = () => {
    if (over) return;
    over = true;
    for (const a of running) a.cancel();
    roll.hidden = true;
    roll.replaceChildren();
    onDone();
  };
  const last = running[running.length - 1];
  if (last) last.onfinish = finish;
  return finish;
}
