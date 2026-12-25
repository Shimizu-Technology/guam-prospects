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
      <path
        d="M70 150V76M91 150V36M113 150V28M134 150V42M154 150V68"
        className="eg-art-stroke"
        style={{ strokeWidth: 17 }}
      />
      <path d="M62 86h101v64H62zM62 150 62 128 38 98a9 9 0 0 1 14-12l24 26z" />
      <path d="M36 14c9 13 14 19 14 27a14 14 0 0 1-28 0c0-8 5-14 14-27Z" />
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
