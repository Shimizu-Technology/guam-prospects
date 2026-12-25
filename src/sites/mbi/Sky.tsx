import { memo } from "react";
import { ACROSS, along, colorsAt, css, DOWN, mix, PICTURES, type PictureName, type Rgb } from "./light";

/** Brush dabs: x, y, length, thickness. Clouds and sea light are made of these. */
const CLOUDS = [
  [0.1, 0.3, 0.22, 0.05], [0.06, 0.34, 0.33, 0.06], [0.16, 0.26, 0.1, 0.05], [0.12, 0.385, 0.2, 0.03],
  [0.6, 0.18, 0.2, 0.045], [0.56, 0.22, 0.31, 0.05], [0.67, 0.14, 0.09, 0.04],
  [0.78, 0.6, 0.2, 0.035], [0.72, 0.635, 0.3, 0.035], [0.36, 0.72, 0.16, 0.025], [0.3, 0.75, 0.25, 0.025],
] as const;
const STARS = [[0.07, 0.12], [0.19, 0.24], [0.31, 0.09], [0.38, 0.32], [0.52, 0.14], [0.61, 0.38], [0.7, 0.1], [0.86, 0.08], [0.95, 0.44], [0.26, 0.5], [0.47, 0.55]] as const;
const GLINTS = [[0, 0.1, 0.05], [0.012, 0.3, 0.09], [-0.014, 0.5, 0.075], [0.02, 0.68, 0.12], [-0.02, 0.86, 0.1]] as const;
const BANDS = 9;

/** The sky, the sea and whatever is up at time t. Painted flat, in the same shapes as the still life. */
export const Sky = memo(function Sky({ t, picture, hint }: { t: number; picture: PictureName; hint: boolean }) {
  const { w, h, pane, horizon, body } = PICTURES[picture];
  const [top, middle, low, far, near, cloud, light] = colorsAt(t) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
  const X = (f: number) => pane.x + f * pane.w;
  const deep = horizon - pane.y;
  const Y = (f: number) => pane.y + f * deep;
  const cx = X(along(ACROSS, t));
  const cy = Y(along(DOWN, t));
  const sun = t > 0.47 && t < 3.55;
  const starry = Math.max(0, t < 0.5 ? 1 - t / 0.35 : t - 3.5 > 0 ? Math.min(1, (t - 3.55) * 2.5) : 0);
  const glow = sun ? mix(low, light, 0.6) : mix(middle, light, 0.35);
  const wave = (y: number, i: number) =>
    `M${pane.x - 4} ${y}q${pane.w * 0.13} ${i % 2 ? 9 : -9} ${pane.w * 0.3} ${i % 2 ? -2 : 3}t${pane.w * 0.34} ${i % 3 ? 3 : -4}t${pane.w * 0.4} 0V${h}H${pane.x - 4}z`;
  return (
    <svg className="mbi-sky" viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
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
      <g fill={css(glow)}>
        <circle cx={cx} cy={cy} r={body * 4.4} opacity={0.16} />
        <circle cx={cx} cy={cy} r={body * 2.9} opacity={0.24} />
        <circle cx={cx} cy={cy} r={body * 1.75} opacity={0.42} />
      </g>
      <g fill={css(cloud)} transform={`translate(${(t - 2) * 9} 0)`}>
        {CLOUDS.map(([x, y, l, k], i) => (
          <rect key={i} x={X(x)} y={Y(y)} width={l * pane.w} height={k * deep} rx={(k * deep) / 2} opacity={i % 3 === 1 ? 0.92 : 0.7} />
        ))}
      </g>
      {t < 0.47 ? (
        <path d={`M${cx - 6} ${cy - body * 0.8}a${body * 0.8} ${body * 0.8} 0 1 1 0 ${body * 1.6}a${body} ${body} 0 0 0 0 ${-body * 1.6}z`} fill={css(light)} />
      ) : (
        <circle cx={cx} cy={cy} r={sun ? body : body * 0.82} fill={css(light)} />
      )}
      {!sun && t > 3 && (
        <g fill={css(mix(light, middle, 0.28))} transform={`translate(${cx} ${cy})`}>
          <ellipse cx={-7} cy={-6} rx={8} ry={6} />
          <ellipse cx={8} cy={7} rx={6} ry={4.5} />
          <ellipse cx={7} cy={-13} rx={4} ry={3} />
        </g>
      )}
      <rect x={pane.x - 4} y={horizon} width={pane.w + 8} height={pane.y + pane.h - horizon + 6} fill={css(far)} />
      {[0.22, 0.5, 0.76].map((f, i) => (
        <path key={f} d={wave(horizon + (pane.y + pane.h - horizon) * f, i + 1)} fill={css(mix(far, near, f + 0.15))} />
      ))}
      <g fill={css(glow)} opacity={cy > horizon ? 0.35 : 0.8}>
        {GLINTS.map(([dx, y, l], i) => (
          <rect key={i} x={cx + (dx - l / 2) * pane.w} y={horizon + (pane.y + pane.h - horizon) * y} width={l * pane.w} height={4} rx={2} />
        ))}
      </g>
      {hint && (
        <g className="mbi-hint" fill="none" stroke={css(sun ? [52, 27, 15] : light)} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round">
          {t < 4.5 && <path d={`M${cx + body + 16} ${cy - 11}l11 11l-11 11`} />}
          {t > 0.5 && <path d={`M${cx - body - 16} ${cy - 11}l-11 11l11 11`} />}
        </g>
      )}
    </svg>
  );
});
