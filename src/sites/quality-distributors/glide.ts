/** How the ship moves when a word, an arrow or a key sends it: slow to start, long to settle, like something heavy on water. */
export interface Course {
  /** How far there still is to go, in pixels, `t` seconds in. */
  left: (t: number) => number;
  /** Pixels a second, `t` seconds in. */
  speed: (t: number) => number;
  seconds: number;
}

/**
 * From `far` pixels short, already moving at `speed`, to rest. One curve with no joins: it picks up whatever speed the
 * ship has, so sending it somewhere else half way there never makes it stumble.
 */
export function course(far: number, speed: number, seconds: number): Course {
  const w = 10 / seconds;
  // Place and speed carry over from what came before. The two that follow start at nothing, which is what makes it heavy.
  const a = far;
  const b = w * a - speed;
  const c = 2 * w * b - w * w * a;
  const e = w ** 3 * a - 3 * w * w * b + 3 * w * c;
  const left = (t: number) => Math.exp(-w * t) * (a + b * t + (c * t * t) / 2 + (e * t ** 3) / 6);
  const going = (t: number) => -Math.exp(-w * t) * (b + c * t + (e * t * t) / 2) + w * left(t);
  // It's there when what's left is less than a pixel on the sharpest screen.
  let end = seconds;
  while (Math.abs(left(end)) > 0.2 && end < seconds * 3) end += 0.05;
  return { left, speed: going, seconds: end };
}

/** Longer trips take longer, but nowhere near in proportion. */
export const timeFor = (far: number) => 0.38 + 0.0215 * Math.sqrt(Math.abs(far));

/** A course as keyframes, so the whole of it is handed to the compositor at the start and nothing on the page can hold it up. */
export function frames(run: Course, transform: (left: number) => string): Keyframe[] {
  const count = Math.ceil(run.seconds * 60);
  return Array.from({ length: count + 1 }, (_, i) => ({ transform: transform(i === count ? 0 : run.left((i / count) * run.seconds)) }));
}
