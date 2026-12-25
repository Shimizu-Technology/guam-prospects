import lettering from "./lettering.json";

export type Lettering = keyof typeof lettering;

/** The dry strokes a brush leaves, laid over the paint. Rendered once per page. */
export function BristleDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
      <defs>
        <pattern id="lf-bristle" width="172" height="760" patternUnits="userSpaceOnUse" patternTransform="rotate(2.5)">
          <g fill="none" stroke="#fff" strokeLinecap="round">
            <path d="M14-20c5 180-7 360 1 520M58 90c-6 190 6 380 0 640M101-10c4 120-6 260 1 330M139 210c-5 150 5 330-1 520" strokeWidth="5" opacity=".2" />
            <path d="M33 160c4 170-5 330 0 480M80-10c-4 210 5 420 0 560M122 60c4 190-5 260 0 420M160-10c-3 160 4 290 0 380" strokeWidth="2.5" opacity=".28" />
          </g>
          <path d="M46-10c5 220-5 420 1 780M112 330c-4 150 4 260 0 430M151 0c4 120-4 200 0 310" fill="none" stroke="#000" strokeWidth="4" opacity=".1" />
        </pattern>
      </defs>
    </svg>
  );
}

/**
 * A word painted by hand (see art/README.md). Its height follows --cap, the height of a capital.
 * Decorative: put the words in text beside it.
 */
export function Painted({ word, className = "" }: { word: Lettering; className?: string }) {
  const { w, bottom, d } = lettering[word];
  const top = -40;
  const height = Math.max(740, bottom + 12) - top;
  return (
    <svg
      className={`lf-painted ${className}`}
      viewBox={`-10 ${top} ${w + 20} ${height}`}
      style={{ height: `calc(var(--cap) * ${(height / 700).toFixed(4)})`, width: `calc(var(--cap) * ${((w + 20) / 700).toFixed(4)})` }}
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} fill="currentColor" />
      <path d={d} fill="url(#lf-bristle)" />
    </svg>
  );
}
