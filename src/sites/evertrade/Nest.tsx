/** Flat things drawn to scale from one corner, with an inch rule up the side and along the bottom. */
export interface Flat {
  key: string;
  w: number;
  h: number;
  label: string;
}

export function Nest({
  shapes,
  value,
  onChange,
  across,
  up,
  every,
  label,
  light,
}: {
  shapes: Flat[];
  value: string;
  onChange?: (key: string) => void;
  /** Inches shown on each rule. */
  across: number;
  up: number;
  /** Inches between numbers. */
  every: number;
  label: string;
  /** White lettering, for dark boards. */
  light?: boolean;
}) {
  const t = Math.max(across, up) * 0.066;
  const marks = (n: number, step: number) => Array.from({ length: Math.floor(n / step) + 1 }, (_, i) => i * step);
  const fine = every / 4;
  const size = t * 0.5;
  const ordered = [...shapes].sort((a, b) => b.w * b.h - a.w * a.h);
  // Smaller shapes are drawn on top of the chosen one, as outlines.
  const cut = ordered.findIndex((s) => s.key === value);
  const inside = (i: number) => (cut >= 0 && i > cut ? "" : undefined);
  return (
    <svg className="nest" viewBox={`${-t} ${-up - t * 0.5} ${across + t * 1.5} ${up + t * 1.5}`} role="img" aria-label={label}>
      {ordered.map((s, i) => {
        const on = s.key === value;
        return (
          <g key={s.key} className="flat" data-on={on ? "" : undefined} data-inside={inside(i)} onClick={onChange && (() => onChange(s.key))}>
            <rect x="0" y={-s.h} width={s.w} height={s.h} rx={t * 0.08} />
          </g>
        );
      })}
      {ordered.map((s, i) => (
        <text key={s.key} className="flat-label" data-on={s.key === value || light || inside(i) === "" ? "" : undefined} x={s.w - t * 0.3} y={-s.h + t * 0.72} textAnchor="end" fontSize={t * 0.56}>
          {s.label}
        </text>
      ))}
      <path className="rule" d={`M${-t} ${-up - t * 0.5}H0V0H${across + t * 0.5}V${t}H${-t}Z`} />
      <path
        className="rule-tick"
        strokeWidth={t * 0.045}
        d={[
          ...marks(across, fine).map((i) => `M${i} 0V${t * (i % every === 0 ? 0.36 : 0.2)}`),
          ...marks(up, fine).map((i) => `M0 ${-i}H${-t * (i % every === 0 ? 0.36 : 0.2)}`),
        ].join("")}
      />
      {marks(across, every)
        .slice(1)
        .map((i) => (
          <text key={i} className="rule-number" x={i} y={t * 0.85} textAnchor="middle" fontSize={size}>
            {i}
          </text>
        ))}
      {marks(up, every)
        .slice(1)
        .map((i) => (
          <text key={i} className="rule-number" transform={`translate(${-t * 0.48} ${-i}) rotate(-90)`} textAnchor="middle" fontSize={size}>
            {i}
          </text>
        ))}
    </svg>
  );
}

const BAGS: Flat[] = [
  { key: "7–10 gal", w: 24, h: 24, label: "7–10 gal" },
  { key: "12–16 gal", w: 24, h: 33, label: "12–16" },
  { key: "33 gal", w: 33, h: 40, label: "33 gal" },
  { key: "45 gal", w: 40, h: 48, label: "45 gal" },
  { key: "55 gal", w: 36, h: 60, label: "55 gal" },
];
export function BagNest({ value, onChange }: { value: string; onChange?: (key: string) => void }) {
  return <Nest shapes={BAGS} value={value} onChange={onChange} across={44} up={60} every={12} label="Trash bags laid flat from one corner: 24 by 24, 24 by 33, 33 by 40, 40 by 48 and 36 by 60 inches" />;
}

const BOXES: Flat[] = [5, 6, 7, 8, 9].map((n) => ({ key: `${n}″`, w: n, h: n, label: `${n}″` }));
export function BoxNest({ value, onChange }: { value: string; onChange: (key: string) => void }) {
  return <Nest shapes={BOXES} value={value} onChange={onChange} across={9.6} up={9.6} every={1} label="Takeout boxes from one corner: 5, 6, 7, 8 and 9 inches" />;
}

const BOARDS: Flat[] = [
  { key: "a", w: 12, h: 18, label: "12 × 18″" },
  { key: "b", w: 15, h: 20, label: "15 × 20″" },
  { key: "c", w: 18, h: 24, label: "18 × 24″" },
];
export function BoardNest({ fill, light }: { fill: string; light: boolean }) {
  return (
    <div className="boards" style={{ ["--board" as string]: fill }}>
      <Nest shapes={BOARDS} value="" across={19.5} up={24.5} every={6} label="Cutting boards from one corner: 12 by 18, 15 by 20 and 18 by 24 inches" light={light} />
    </div>
  );
}
