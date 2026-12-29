import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import type { Metrics, Place, Row } from "./layout";
import type { Piece } from "./pieces";

const STEP = 12;
const seen = { swell: false };

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * One wave runs under every piece in a row, straight across the joins. A finger or pointer raises
 * a crest that follows it, scrolling rolls the water along, and each drawing floats at the height
 * and tilt of the water below it. Everything is worked out from the wave, so with motion turned
 * off the page is the same picture, holding still.
 */
export function useSwell(root: RefObject<HTMLElement | null>, pieces: readonly Piece[], places: readonly Place[], rows: readonly Row[], m: Metrics, width: number) {
  const crest = useRef({ x: 0, y: 0, toX: 0, toY: 0, up: 0, to: 0 });
  const sweep = useRef<number | null>(null);
  const frame = useRef(0);
  const last = useRef(0);
  const paint = useRef<(all?: boolean) => void>(() => undefined);

  useLayoutEffect(() => {
    const items = [...(root.current?.querySelectorAll<HTMLElement>("[data-piece]") ?? [])].map((el) => ({
      art: el.querySelector<HTMLElement>(".swl-art"),
      sea: el.querySelector("[data-sea]"),
      foam: el.querySelector("[data-foam]"),
    }));
    const { line } = m;
    const reach = Math.max(m.length * 0.3, 90);
    paint.current = (all = false) => {
      const box = root.current?.getBoundingClientRect();
      if (!box) return;
      const roll = still() ? 0 : window.scrollY / 210;
      const c = crest.current;
      const height = (x: number, row: number) => {
        let y = Math.sin((x / m.length) * Math.PI * 2 + row * 2.1 + roll) * m.rise + Math.sin((x / m.length) * Math.PI * 3.3 - row * 1.3) * m.rise * 0.35;
        if (c.up > 0.002) {
          const dy = (rows[row]!.top + line * 0.6 - c.y) / ((line + m.sea) * 0.75);
          y += c.up * m.lift * Math.exp(-(((x - c.x) / reach) ** 2) - dy * dy);
        }
        if (sweep.current !== null) y += m.lift * 0.9 * Math.exp(-(((x - sweep.current + row * m.length * 0.35) / reach) ** 2));
        return line - y;
      };
      places.forEach((place, i) => {
        const item = items[i];
        if (!item) return;
        const row = rows[place.row]!;
        const top = box.top + row.top;
        if (!all && (top > window.innerHeight + row.height || top + row.height < -row.height)) return;
        let d = "";
        for (let x = 0; ; x = Math.min(place.width, x + STEP)) {
          d += `${x ? "L" : "M"}${x} ${height(place.x + x, place.row).toFixed(1)}`;
          if (!(x < place.width)) break;
        }
        item.foam?.setAttribute("d", d);
        item.sea?.setAttribute("d", `${d}V${row.height}H0Z`);
        const mid = place.x + place.width / 2;
        const half = Math.max(20, place.art.width * 0.3);
        const [a, b] = [height(mid - half, place.row), height(mid + half, place.row)];
        const tilt = (Math.atan2(b - a, half * 2) * 180) / Math.PI;
        const sink = pieces[i]!.sink * place.art.height;
        const turn = tilt * 0.8;
        // However high the crest, the drawing's top corner stays in its place. The water comes up over it instead.
        const angle = Math.abs((turn * Math.PI) / 180);
        const corner = place.art.height * Math.cos(angle) + (place.art.width / 2) * Math.sin(angle) - place.art.height;
        const y = Math.max(corner + 3, (a + b) / 2 - place.art.height + sink);
        if (item.art) item.art.style.transform = `translate3d(0,${y.toFixed(1)}px,0) rotate(${turn.toFixed(2)}deg)`;
      });
    };
    paint.current(true);
  }, [root, pieces, places, rows, m]);

  const run = useCallback(() => {
    if (frame.current) return;
    const tick = (now: number) => {
      const dt = Math.min(0.05, last.current ? (now - last.current) / 1000 : 0.016);
      last.current = now;
      const c = crest.current;
      const near = 1 - Math.exp(-dt * 11);
      c.x += (c.toX - c.x) * near;
      c.y += (c.toY - c.y) * near;
      c.up += (c.to - c.up) * (1 - Math.exp(-dt * (c.to ? 9 : 5)));
      if (sweep.current !== null) {
        sweep.current += dt * Math.max(620, width * 0.85);
        if (sweep.current > width + m.length * 2.5) sweep.current = null;
      }
      paint.current();
      const moving = sweep.current !== null || Math.abs(c.to - c.up) > 0.003 || (c.to > 0 && Math.hypot(c.toX - c.x, c.toY - c.y) > 0.4);
      frame.current = moving ? requestAnimationFrame(tick) : 0;
      if (!moving) last.current = 0;
    };
    frame.current = requestAnimationFrame(tick);
  }, [m, width]);

  useEffect(() => {
    let asked = 0;
    const roll = () => {
      if (asked || frame.current) return;
      asked = requestAnimationFrame(() => {
        asked = 0;
        paint.current();
      });
    };
    window.addEventListener("scroll", roll, { passive: true });
    return () => {
      window.removeEventListener("scroll", roll);
      cancelAnimationFrame(asked);
    };
  }, []);

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      last.current = 0;
    },
    [run],
  );

  // On the first visit one swell passes under everything, left to right.
  useEffect(() => {
    if (seen.swell || still() || window.scrollY > 40) return;
    seen.swell = true;
    sweep.current = -m.length;
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const raise = useCallback(
    (x: number, y: number) => {
      const c = crest.current;
      if (c.up < 0.05) Object.assign(c, { x, y });
      Object.assign(c, { toX: x, toY: y, to: 1 });
      if (still()) {
        Object.assign(c, { up: 0 });
        return;
      }
      run();
    },
    [run],
  );
  const settle = useCallback(() => {
    crest.current.to = 0;
    if (!still()) run();
  }, [run]);
  return { raise, settle };
}
