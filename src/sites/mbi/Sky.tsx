import { memo, useId, useState } from "react";
import { getPrivateImage } from "../../lib/privateAssets";
import { ACROSS, along, colorsAt, css, DOWN, HINTS, mix, paneStyle, PICTURES, SKY_AT, type PictureName, type Rgb } from "./light";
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
const GLINTS = [[0, 0.1, 0.05], [0.012, 0.3, 0.09], [-0.014, 0.5, 0.075], [0.02, 0.68, 0.12], [-0.02, 0.86, 0.1]] as const;
const BANDS = 9;

const sprite = (name: string) => getPrivateImage("mbi", name)?.src;

/**
 * The sky painted at eight moments, one dissolving into the next. `all` fetches the whole day, once the visitor
 * starts moving through it. Whatever hasn't arrived leaves the drawn sky showing.
 */
function PaintedSky({ t, picture, all }: { t: number; picture: PictureName; all: boolean }) {
  const [loaded, setLoaded] = useState<ReadonlySet<number>>(new Set());
  const lo = SKY_AT.filter((at) => at <= t).length - 1;
  const from = SKY_AT[lo] as number;
  const f = (t - from) / ((SKY_AT[lo + 1] ?? from + 1) - from);
  const opacity = (i: number) => {
    if (!loaded.has(i)) return 0;
    if (i === lo) return loaded.has(lo + 1) ? 1 : 1 - f;
    return i === lo + 1 ? f : 0;
  };
  return (
    <div className="mbi-skies" data-in={loaded.size > 0 || undefined} style={paneStyle(picture)}>
      {SKY_AT.map(
        (at, i) =>
          (all || loaded.has(i) || i === lo || (i === lo + 1 && f > 0)) && (
            <Painting
              key={at}
              name={`sky-${i}`}
              width={890}
              height={326}
              sizes="(max-width: 759px) 57vw, 56vw"
              priority="low"
              opacity={opacity(i)}
              onReady={() => setLoaded((was) => new Set(was).add(i))}
            />
          ),
      )}
    </div>
  );
}

/**
 * The sky and the sea at time t, and whatever is up, with its light on the water. The paintings wait for `painted`,
 * and so does the light on the water. `orb` paints the sun or moon before that, for the picture that opens the page.
 */
export const Sky = memo(function Sky({ t, picture, hint, painted, all = false, orb: early = false }: { t: number; picture: PictureName; hint: boolean; painted: boolean; all?: boolean; orb?: boolean }) {
  const { w, h, pane, horizon, table, bars, bar, body } = PICTURES[picture];
  const [top, middle, low, far, near, cloud, light] = colorsAt(t) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
  const X = (f: number) => pane.x + f * pane.w;
  const deep = horizon - pane.y;
  const Y = (f: number) => pane.y + f * deep;
  const cx = X(along(ACROSS[picture], t));
  const cy = Y(along(DOWN, t));
  const sun = t > 0.47 && t < 3.55;
  const crescent = t <= 0.47;
  const starry = Math.max(0, t < 0.5 ? 1 - t / 0.35 : t - 3.5 > 0 ? Math.min(1, (t - 3.55) * 2.5) : 0);
  const glow = sun ? mix(low, light, 0.6) : mix(middle, light, 0.35);
  const [hx, hy] = HINTS[picture][Math.round(t)] ?? [cx, cy];
  const id = useId();
  const orb = (painted || early) && sprite(sun ? "sun" : crescent ? "crescent" : "moon");
  const glint = sprite("glint");
  const lit = glint && painted;
  const sea = pane.y + pane.h - horizon;
  // Where the light lies on the water.
  const path = { x: cx - pane.w * 0.21, y: horizon + 1, width: pane.w * 0.42, height: sea * 0.98 };
  const wave = (y: number, i: number) =>
    `M${pane.x - 4} ${y}q${pane.w * 0.13} ${i % 2 ? 9 : -9} ${pane.w * 0.3} ${i % 2 ? -2 : 3}t${pane.w * 0.34} ${i % 3 ? 3 : -4}t${pane.w * 0.4} 0V${h}H${pane.x - 4}z`;
  return (
    <>
      <svg className="mbi-sky" viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
        <clipPath id={`${id}w`}>
          <rect x={pane.x} y={pane.y} width={pane.w} height={pane.h} />
        </clipPath>
        <g clipPath={`url(#${id}w)`}>
          <rect x={pane.x - 4} y={pane.y - 4} width={pane.w + 8} height={pane.h + 8} fill={css(top)} />
          {Array.from({ length: BANDS }, (_, i) => {
            const f = (i + 1) / BANDS;
            const c = f < 0.55 ? mix(top, middle, f / 0.55) : mix(middle, low, (f - 0.55) / 0.45);
            return <path key={i} d={wave(pane.y + deep * (f - 0.06), i)} fill={css(c)} />;
          })}
          <g fill={css(mix(middle, [255, 250, 230], 0.85))} opacity={starry}>
            {STARS.map(([x, y], i) => (
              <circle key={i} cx={X(x)} cy={Y(y)} r={i % 3 ? 1.7 : 2.6} />
            ))}
          </g>
          <g fill={css(cloud)} transform={`translate(${(t - 2) * 9} 0)`}>
            {CLOUDS.map(([x, y, l, k, tilt], i) => (
              <path
                key={i}
                d={DABS[i % DABS.length]}
                opacity={i % 3 === 1 ? 0.9 : 0.62}
                transform={`translate(${X(x)} ${Y(y)}) rotate(${tilt}) scale(${(l * pane.w) / 100} ${(k * deep) / 100})`}
              />
            ))}
          </g>
          <rect x={pane.x - 4} y={horizon} width={pane.w + 8} height={sea + 6} fill={css(far)} />
          {[0.22, 0.5, 0.76].map((f, i) => (
            <path key={f} d={wave(horizon + sea * f, i + 1)} fill={css(mix(far, near, f + 0.15))} />
          ))}
        </g>
        {/* The bare room, in case the painting that covers it is still on its way. */}
        <path
          fill="none"
          stroke="#3b2012"
          strokeWidth={12}
          d={`M${pane.x + 6} ${pane.y + 6}h${pane.w - 12}v${pane.h - 12}h${12 - pane.w}zM${pane.x} ${bar}h${pane.w}${bars.map((x) => `M${x} ${pane.y}v${pane.h}`).join("")}`}
        />
        <rect y={table} width={w} height={h - table} fill="#5c2e16" />
      </svg>
      {painted && <PaintedSky t={t} picture={picture} all={all} />}
      <svg className="mbi-sky" viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
        <defs>
          <radialGradient id={`${id}g`}>
            <stop offset="0.15" stopColor={css(glow)} stopOpacity={0.75} />
            <stop offset="0.45" stopColor={css(glow)} stopOpacity={0.3} />
            <stop offset="1" stopColor={css(glow)} stopOpacity={0} />
          </radialGradient>
          <clipPath id={`${id}a`}>
            <rect x={pane.x} y={pane.y} width={pane.w} height={deep} />
          </clipPath>
          <clipPath id={`${id}s`}>
            <rect x={pane.x} y={horizon} width={pane.w} height={sea} />
          </clipPath>
          {lit && (
            <mask id={`${id}m`} maskUnits="userSpaceOnUse" {...path}>
              <image href={glint} preserveAspectRatio="none" {...path} />
            </mask>
          )}
        </defs>
        <g clipPath={`url(#${id}a)`}>
          <circle cx={cx} cy={cy} r={body * 5} fill={`url(#${id}g)`} />
          {orb ? (
            <image href={orb} x={cx - body * 1.08} y={cy - body * 1.08} width={body * 2.16} height={body * 2.16} />
          ) : crescent ? (
            <path d={`M${cx - 6} ${cy - body * 0.8}a${body * 0.8} ${body * 0.8} 0 1 1 0 ${body * 1.6}a${body} ${body} 0 0 0 0 ${-body * 1.6}z`} fill={css(light)} />
          ) : (
            <circle cx={cx} cy={cy} r={body} fill={css(light)} />
          )}
        </g>
        <g clipPath={`url(#${id}s)`} fill={css(glow)} opacity={cy > horizon ? 0.35 : 0.8}>
          {lit && <rect {...path} mask={`url(#${id}m)`} />}
          {!glint &&
            GLINTS.map(([dx, y, l], i) => (
              <path key={i} d={DABS[i + 2]} transform={`translate(${cx + (dx - l / 2) * pane.w} ${horizon + sea * y}) scale(${(l * pane.w) / 100} 0.07)`} />
            ))}
        </g>
        {hint && (
          <g className="mbi-hint" fill={css(sun ? [52, 27, 15] : light)}>
            <text x={hx} y={hy}>
              {t > 0 && <tspan>‹ </tspan>}
              {sun ? "Drag the sun" : "Drag the moon"}
              {t < 5 && <tspan> ›</tspan>}
            </text>
          </g>
        )}
      </svg>
    </>
  );
});
