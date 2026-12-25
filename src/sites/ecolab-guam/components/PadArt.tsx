import type { ReactNode } from "react";
import type { PadId } from "../data";

/**
 * What each pad is for, seen from above and cut out of the same paper as the strip. Shapes are
 * paper white on the pad's color; detail is drawn back in the pad's color.
 */
const ART: Record<PadId, ReactNode> = {
  "dish-machine": (
    <>
      <circle cx="36" cy="92" r="58" />
      <circle cx="36" cy="92" r="38" className="eg-art-line" />
      <circle cx="146" cy="58" r="70" className="eg-art-gap" />
      <circle cx="146" cy="58" r="64" />
      <circle cx="146" cy="58" r="43" className="eg-art-line" />
    </>
  ),
  sinks: (
    <>
      {[26, 78, 130].map((x) => (
        <g key={x}>
          <rect x={x} y="30" width="44" height="84" rx="8" />
          <circle cx={x + 22} cy="76" r="7" className="eg-art-line" />
        </g>
      ))}
      <path d="M72 5h56v13H72z" />
      <path d="M93 12h14v36H93z" className="eg-art-edge" />
    </>
  ),
  bar: (
    <>
      {[0, 1, 2, 3, 4, 5, 6].flatMap((x) =>
        [0, 1, 2, 3, 4].map((y) => <rect key={`${x}${y}`} x={-6 + x * 31} y={-8 + y * 31} width="22" height="22" rx="3" />),
      )}
      <circle cx="78" cy="66" r="40" className="eg-art-gap" />
      <circle cx="78" cy="66" r="34" />
      <circle cx="78" cy="66" r="24" className="eg-art-line" />
      <circle cx="158" cy="98" r="33" className="eg-art-gap" />
      <circle cx="158" cy="98" r="27" />
      <circle cx="158" cy="98" r="18" className="eg-art-line" />
    </>
  ),
  laundry: (
    <>
      {[
        [34, 12, 128],
        [24, 53, 150],
        [30, 94, 136],
      ].map(([x = 0, y = 0, w = 0]) => (
        <g key={y}>
          <rect x={x} y={y} width={w} height="36" rx="15" />
          <path d={`M${x + w - 44} ${y}v36M${x + w - 34} ${y}v36`} className="eg-art-line" />
        </g>
      ))}
    </>
  ),
  hands: (
    <>
      <path d="M137 86 154 56" className="eg-art-stroke" style={{ strokeWidth: 14 }} />
      <path d="M124 74 135 33" className="eg-art-stroke" style={{ strokeWidth: 16 }} />
      <path d="M106 72 108 20" className="eg-art-stroke" style={{ strokeWidth: 17 }} />
      <path d="M88 76 81 30" className="eg-art-stroke" style={{ strokeWidth: 16 }} />
      <path d="M80 74C92 66 120 66 131 74 141 79 147 86 144 94 139 109 134 119 133 128L135 160H86L85 136C74 129 60 113 46 93 41 85 50 77 57 84 64 91 71 99 77 103 81 96 77 84 80 74Z" />
      <path d="M83 127C93 118 97 107 96 96" className="eg-art-line" />
      <path d="M34 12c9 13 14 19 14 27a14 14 0 0 1-28 0c0-8 5-14 14-27Z" />
    </>
  ),
  pests: (
    <>
      <path
        d="M84 52 58 34 40 38M80 74H48L32 88M86 94 62 116l-4 20M116 52l26-18 18 4M120 74h32l16 14M114 94l24 22 4 20M94 28C88 10 74 4 58 6M106 28c6-18 20-24 36-22"
        className="eg-art-stroke"
        style={{ strokeWidth: 5 }}
      />
      <path d="M100 38c21 0 27 21 27 45s-11 47-27 47-27-23-27-47 6-45 27-45Z" />
      <ellipse cx="100" cy="33" rx="15" ry="11" />
      <path d="M100 52v72M80 54q20 11 40 0" className="eg-art-line" />
    </>
  ),
};

export function PadArt({ id }: { id: PadId }) {
  return (
    <svg className="eg-art" viewBox="0 0 200 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {ART[id]}
    </svg>
  );
}

/** Guam, with the Harmon office marked. Drawn by hand from coordinates, so it is a picture, not a map to drive by. */
export function GuamArt() {
  return (
    <svg className="eg-art" viewBox="0 0 124 140" role="img" aria-label="Guam, with Harmon marked in the north">
      <path d="M82.6 7.9 76.8 19.9 73.9 30.1 65.4 42.4 66.0 48.4 61.0 51.4 56.1 53.5 50.5 59.5 43.8 59.2 38.3 61.6 32.4 63.4 24.3 64.3 27.2 68.8 12.6 69.7 17.8 76.0 23.1 85.9 17.0 100.9 24.0 114.1 26.0 124.9 35.3 131.5 50.5 121.9 58.1 102.4 56.6 86.5 63.1 77.5 72.7 72.4 80.0 62.5 89.3 50.5 102.5 37.0 109.7 24.1 102.5 16.9 95.2 12.4Z" stroke="var(--paper)" strokeWidth="6" strokeLinejoin="round" />
      <circle cx="68.9" cy="52.0" r="5.5" className="eg-art-here" />
    </svg>
  );
}
