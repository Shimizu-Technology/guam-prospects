import { memo, useImperativeHandle, useLayoutEffect, useRef, useState, type CSSProperties, type Ref } from "react";
import { getPrivateImage } from "../../lib/privateAssets";
import { ACROSS, along, colorsAt, css, DOWN, mix, paneStyle, PICTURES, SKY_AT, type PictureName, type Rgb } from "./light";
import { Painting } from "./Painting";

/** One loaded brush pulled left to right: blunt where it lands, thinning where it lifts. Drawn 1 wide and 1 thick. */
function dab(seed: number): string {
  const r = (n: number) => {
    const v = Math.sin(seed * 12.9898 + n * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  const p = (x: number, y: number) => `${(x * 100).toFixed(1)} ${(y * 100).toFixed(1)}`;
  const top = [0.12, 0.34, 0.58, 0.8].map((x, i) => [x + r(i) * 0.06, 0.04 + r(i + 5) * 0.2 + x * x * 0.22] as const);
  const under = [0.84, 0.6, 0.36, 0.14].map((x, i) => [x + r(i + 10) * 0.06, 0.98 - r(i + 15) * 0.22 - x * x * 0.2] as const);
  const line = [...top, [1, 0.5 + (r(20) - 0.5) * 0.3] as const, ...under, [0, 0.5] as const];
  let d = `M${p(0, 0.5)}`;
  line.forEach(([x, y], i) => {
    const [nx, ny] = line[i + 1] ?? [0, 0.5];
    d += `Q${p(x, y)} ${p((x + nx) / 2, (y + ny) / 2)}`;
  });
  return `${d}Z`;
}
const DABS = Array.from({ length: 9 }, (_, i) => dab(i + 1));

/** For the drawn sky. Where the brush went: x, y, length, thickness, tilt. */
const CLOUDS: [number, number, number, number, number][] = [
  [0.05, 0.36, 0.3, 0.075, -2], [0.1, 0.29, 0.19, 0.09, -4], [0.17, 0.23, 0.1, 0.07, 3], [0.2, 0.32, 0.17, 0.06, 2], [0.02, 0.41, 0.2, 0.035, 0],
  [0.55, 0.2, 0.28, 0.07, -1], [0.62, 0.13, 0.16, 0.085, -5], [0.7, 0.1, 0.08, 0.05, 2], [0.71, 0.18, 0.16, 0.055, 3],
  [0.7, 0.62, 0.29, 0.045, -1], [0.79, 0.57, 0.17, 0.05, -2], [0.3, 0.745, 0.24, 0.035, 0], [0.38, 0.71, 0.13, 0.035, -2],
];
const STARS = [[0.07, 0.12], [0.19, 0.24], [0.31, 0.09], [0.38, 0.32], [0.52, 0.14], [0.61, 0.38], [0.7, 0.1], [0.86, 0.08], [0.95, 0.44], [0.26, 0.5], [0.47, 0.55]] as const;
const BANDS = 9;

const sprite = (name: string) => getPrivateImage("mbi", name)?.src;

/** The sky at one hour, drawn: what a build without the private paintings shows, and what stands in until they come. It never moves. */
const DrawnSky = memo(function DrawnSky({ hour, picture }: { hour: number; picture: PictureName }) {
  const { w, h, pane, horizon, table, bars, bar, body } = PICTURES[picture];
  const [top, middle, low, far, near, cloud, light] = colorsAt(hour) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
  const X = (f: number) => pane.x + f * pane.w;
  const deep = horizon - pane.y;
  const Y = (f: number) => pane.y + f * deep;
  const sea = pane.y + pane.h - horizon;
  const cx = X(along(ACROSS[picture], hour));
  const cy = Y(along(DOWN, hour));
  const wave = (y: number, i: number) =>
    `M${pane.x - 4} ${y}q${pane.w * 0.13} ${i % 2 ? 9 : -9} ${pane.w * 0.3} ${i % 2 ? -2 : 3}t${pane.w * 0.34} ${i % 3 ? 3 : -4}t${pane.w * 0.4} 0V${h}H${pane.x - 4}z`;
  return (
    <svg className="mbi-sky" viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
      {/* Its own window, so no brush runs over the wall. */}
      <svg x={pane.x - 4} y={pane.y - 4} width={pane.w + 8} height={pane.h + 8} viewBox={`${pane.x - 4} ${pane.y - 4} ${pane.w + 8} ${pane.h + 8}`}>
        <rect x={pane.x - 4} y={pane.y - 4} width={pane.w + 8} height={pane.h + 8} fill={css(top)} />
        {Array.from({ length: BANDS }, (_, i) => {
          const f = (i + 1) / BANDS;
          const c = f < 0.55 ? mix(top, middle, f / 0.55) : mix(middle, low, (f - 0.55) / 0.45);
          return <path key={i} d={wave(pane.y + deep * (f - 0.06), i)} fill={css(c)} />;
        })}
        {(hour === 0 || hour > 3) && (
          <g fill={css(mix(middle, [255, 250, 230], 0.85))}>
            {STARS.map(([x, y], i) => (
              <circle key={i} cx={X(x)} cy={Y(y)} r={i % 3 ? 1.7 : 2.6} />
            ))}
          </g>
        )}
        <g fill={css(cloud)}>
          {CLOUDS.map(([x, y, l, k, tilt], i) => (
            <path
              key={i}
              d={DABS[i % DABS.length]}
              opacity={i % 3 === 1 ? 0.9 : 0.62}
              transform={`translate(${X(x)} ${Y(y)}) rotate(${tilt}) scale(${(l * pane.w) / 100} ${(k * deep) / 100})`}
            />
          ))}
        </g>
        {!sprite("sun") &&
          (hour === 0 ? (
            <path d={`M${cx - 6} ${cy - body * 0.8}a${body * 0.8} ${body * 0.8} 0 1 1 0 ${body * 1.6}a${body} ${body} 0 0 0 0 ${-body * 1.6}z`} fill={css(light)} />
          ) : (
            <circle cx={cx} cy={cy} r={body} fill={css(light)} />
          ))}
        <rect x={pane.x - 4} y={horizon} width={pane.w + 8} height={sea + 6} fill={css(far)} />
        {[0.22, 0.5, 0.76].map((f, i) => (
          <path key={f} d={wave(horizon + sea * f, i + 1)} fill={css(mix(far, near, f + 0.15))} />
        ))}
      </svg>
      {/* The bare room, in case the painting that covers it is still on its way. */}
      <path
        fill="none"
        stroke="#3b2012"
        strokeWidth={12}
        d={`M${pane.x + 6} ${pane.y + 6}h${pane.w - 12}v${pane.h - 12}h${12 - pane.w}zM${pane.x} ${bar}h${pane.w}${bars.map((x) => `M${x} ${pane.y}v${pane.h}`).join("")}`}
      />
      <rect x={pane.x - 40} y={pane.y + pane.h - 2} width={pane.w + 80} height={18} fill="#3b2012" />
      <rect y={table} width={w} height={h - table} fill="#5c2e16" />
    </svg>
  );
});

/** The three things that are ever up, and how much each shows at time t. */
const UP = [
  { name: "crescent", at: (t: number) => t <= 0.47 },
  { name: "sun", at: (t: number) => t > 0.47 && t < 3.55 },
  { name: "moon", at: (t: number) => t >= 3.55 },
] as const;

/** Moves the light to time t. */
export type Light = (t: number) => void;

/**
 * The sky, the sea and whatever is up. `light` moves it all to a time of day by sliding and fading pictures that are
 * already in place, so nothing is drawn again and no frame waits for React. The paintings come once `painted`.
 */
export function Sky({ hour, picture, painted, at, light }: { hour: number; picture: PictureName; painted: boolean; at: { readonly current: number }; light: Ref<Light> }) {
  const { pane, horizon, body } = PICTURES[picture];
  const skies = useRef<(HTMLDivElement | null)[]>([]);
  const orbs = useRef<(HTMLDivElement | null)[]>([]);
  const glint = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState<ReadonlySet<number>>(new Set());
  const [up, setUp] = useState<ReadonlySet<string>>(new Set());
  const arrived = (name: string) => () => setUp((was) => new Set(was).add(name));

  const show = (t: number) => {
    // Each sky lies over the one before it, so only the later one of a pair fades.
    const lo = SKY_AT.filter((from) => from <= t).length - 1;
    const from = SKY_AT[lo] as number;
    const f = (t - from) / ((SKY_AT[lo + 1] ?? from + 1) - from);
    skies.current.forEach((sky, i) => {
      if (!sky) return;
      const opacity = i === lo ? 1 : i === lo + 1 ? f : 0;
      sky.style.opacity = String(opacity);
      sky.style.visibility = opacity ? "visible" : "hidden";
    });
    const across = along(ACROSS[picture], t);
    const down = along(DOWN, t);
    orbs.current.forEach((orb, i) => {
      if (!orb) return;
      orb.style.transform = `translate3d(${across * 100}%, ${down * 100}%, 0)`;
      orb.style.visibility = UP[i]?.at(t) ? "visible" : "hidden";
    });
    if (glint.current) {
      glint.current.style.transform = `translate3d(${(across - 0.21) * 100}%, 0, 0)`;
      glint.current.style.opacity = String(0.8 - 0.55 * Math.max(0, Math.min(1, (down - 0.75) / 0.4)));
    }
  };
  useImperativeHandle(light, () => show);
  // Whatever has just arrived goes straight to where the light is now.
  useLayoutEffect(() => show(at.current));

  const { left, top, width, height } = paneStyle(picture);
  const share = (horizon - pane.y) / pane.h;
  const size = { "--orb": `${((body * 2.16) / pane.w) * 100}%` } as CSSProperties;
  // The sky of the hour it opened at comes first and fades in over the drawn one, which goes once nothing can show it.
  const [opening] = useState(() => SKY_AT.indexOf(hour));
  const [covered, setCovered] = useState(false);
  return (
    <>
      {!(covered && loaded.size === SKY_AT.length) && <DrawnSky hour={hour} picture={picture} />}
      <div className="mbi-pane" aria-hidden="true" style={{ left, top, width, height }}>
        {painted && sprite("sky-0") && (
          <div className="mbi-skies" data-in={loaded.has(opening) || undefined} onTransitionEnd={() => setCovered(true)}>
            {SKY_AT.map((from, i) => (
              <div key={from} ref={(el) => void (skies.current[i] = el)}>
                <Painting name={`sky-${i}`} width={890} height={326} sizes="(max-width: 759px) 76vw, 56vw" priority={i === opening ? "high" : "low"} onReady={() => setLoaded((was) => new Set(was).add(i))} />
              </div>
            ))}
          </div>
        )}
        <div className="mbi-up" style={{ height: `${share * 100}%`, ...size }}>
          {UP.map(
            ({ name }, i) =>
              sprite(name) && (
                <div key={name} ref={(el) => void (orbs.current[i] = el)} data-up={name} data-painted={up.has(name) || undefined}>
                  <img src={sprite(name)} alt="" width={160} height={160} decoding="async" draggable={false} onLoad={arrived(name)} />
                </div>
              ),
          )}
        </div>
        {painted && sprite("glint") && (
          <div className="mbi-sea" style={{ top: `${share * 100}%` }}>
            <div ref={glint} data-painted={up.has("glint") || undefined}>
              <img src={sprite("glint")} alt="" width={600} height={132} decoding="async" draggable={false} onLoad={arrived("glint")} />
            </div>
          </div>
        )}
      </div>
    </>
  );
}
