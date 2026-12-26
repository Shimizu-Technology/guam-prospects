import type { ReactNode } from "react";
import type { PadId } from "../data";

/**
 * What each pad is for, cut out of the same paper as the strip. Shapes are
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
      {/* Three open basins cut through the counter, water standing in each: wash, rinse, and a strip dipped in the third. */}
      <path d="M69 60V22a11 11 0 0 1 22 0v10M131 60V22a11 11 0 0 0-22 0v10" className="eg-art-stroke" style={{ strokeWidth: 9 }} />
      <path d="M3 50h194v72c0 8-4 12-12 12H15c-8 0-12-4-12-12Z" />
      {[10, 73, 136].map((x) => (
        <g key={x}>
          <path d={`M${x} 46h54v60c0 12-6 18-18 18h-18c-12 0-18-6-18-18Z`} className="eg-art-gap" />
          <path d={`M${x} 77q6.700-6 13.500 0t13.500 0 13.500 0 13.500 0v29c0 12-6 18-18 18h-18c-12 0-18-6-18-18Z`} opacity=".42" />
        </g>
      ))}
      {[37, 100].map((x) => (
        <g key={x}>
          <circle cx={x} cy="88" r="21" />
          <circle cx={x} cy="88" r="12.500" className="eg-art-line" />
        </g>
      ))}
      <path d="M154 8h19v98h-19z" />
      <path d="M157.500 86h12v16h-12z" className="eg-art-gap" />
    </>
  ),
  bar: (
    <>
      {[0, 1, 2, 3, 4, 5, 6].flatMap((x) =>
        [0, 1, 2, 3, 4].map((y) => (
          <rect key={`${x}${y}`} x={-6 + x * 31} y={-8 + y * 31} width="22" height="22" rx="3" />
        ))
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

/** Guam's coast, from U.S. Census shorelines, in the paper of the strip. */
const LAND =
  "M12.6 67.9l.9 2.2 1.2 1 0 18.7 7.9-.3-.5 2.7-.8 1.2-.1 1.2-.7 1.5-2.1-1.5-.6 .4 2.4 1.8-.3 .9-1.3 1.8-1.9 .2 2 .9 1.5 .3 1.4 1.7 .4 .9-.3 0 .2 2.2 .5 .5 .6 2.4-.2 .3 .4 .4 .1 .9 1 2.2-.2 2.9 .9 1.2 .6 2-.2 2.3 1 1.3-.6 .5-.3 2.4-1.5 .8-.8 1.5-1.9 0-.2 .3-1.2 2.4 .3 1.6-.3 .5 2-.5 2.7-1.5 5.5 0 2.1-2.4 .7 .9 1.9 .4 1.1-.2 .4-.8 2 .4 .5-.2 .6 1.2 .1-1.4 .3 0 1.3 .9 1.6-.8 .8 .3 1-.1 1.4-1.1 0-.2-.7 0 .5 0-.2-.2 .2-.3 .5 .1 .6-1.7 .3-.4 .4 0-.1-.4 .3-.8 .9 .2 .6-.7-.3-.6-1.2 0 0-.4 1 0 1.1-.8 .7 0 .1-.4 .3 .2 2.3-1.7 1.7-2.1 .5-2.3 1.6-1.6 .6-1.9-.3-3.4 .5-1.5 0-2.5-.6-1.2 .5-2.7-.3-.3 .3-.2-.3-5 .3-5.1 .8-3.1 .7-.2 0-2.7 1.2-1.4-.2-1.1 .7-1.5 7-5.2 .9-2.1 2.3-2.4 2.2-.2 .2-.8 .4 .1 .3-.6 .8-.3 .5-.9-.1-.5 .4 0 .5-.5 .7-1.1 .6-.2-.1-.4 .8 0 .8-.7 1.6-.4 5.2-5.7 .4-.9 1.8-1.1 2.9-.8 1.5-1.8-.3-.9 .3-1.5 1.2-.2 .4-.8 1.5-1 .9-.1 1.5-.7 .8 .1 3.6-1.8 1.8-3.8 .1-1.6 2.3-4-.1-.9-.5-.6 .6-3.1 1.9-1.3 .8-1.3 .6-3.2 1.5-3.2-.3-.5-1.3-.4-3.7 .3-2.1-.5-1.2 .5-5.7-1.6-.5-.3 .2-.3-.4 .1-.3-1.6-1.4-2.9-2.7-2.7-2.9-4-3.5-2.5-2.6-.5-2.3 1.9-1.4 3.4-2.9 3.8-.5 3.9 .5 2 0 1.8 .3 .5-.4 1.5-1.5 2.5-.2 1.1-2.5 3-.1 .9-1.2 2.3-1.9 1.3 .3 .5-.5 1.7-2.4 3.5 .6 3.1-.3 .9 .9 .8-.4 1.3-1.7 2.3-2.6 1-.7-.1-1.3-1.1-2.6 .6-1.5 2 .2 1.3-4.8 4.1-.3-.2-4.9 .2-1.1 .4 .1 .3-1-.5-5.9 1.6-.3-.4-.2 .4-6.6 2.4-2.5 1.4-3.8-.9-.3 .4-6.8-.1-3.4 2.2z";
/** Apra Harbor and the smaller bays, cut out of the land. */
const BAYS =
  "M14.6 84.8l.2-13.7 2.2 .9 1.6 1.1 .5 1.8-.2 1 .8 .8 1.7 1.2 1.4-.2 1.3 .6 1.1 1.6-.2 1 .6 .3 .1 .8 .4 0-.3 0-.8 3.1-1.4 1.3-1.2 2.6 .1 .3-7.8 .5zM12.6 67.9l2.6-2.8 3.4-2.1 2.1 0 .8 .4 .1-.4 .1 .4 .3-.4 2.8 0 .3 .3 .2-.3 .4 1-.5 .4 1.2-.7 .4 .5 2.9 0 2.2-1.2 0 .5 .9-.1-1 .5 0 .5 0-.7-.8 .1 .6 .1 0 1-4.5-.1-.4 .3 .2 .7-.4 .5 .5 .2 .1-1.3 .5 .6 1 .5 1-1.1 1.5 .2 0 1.3 .4 .9-.4 1.4-.4 .2 .3 .2-.7-.3-.2 .8-1.2-1.5-1.4 .1 .4 .7-1 .3 .1 1.6 1.7-.2 .1 .4 .5 .1 .2 1.1 0 1.2-.5 .2-.1 .8-.5 .1-.7 2-.8-.1-1.6-2.5 .7-.7-1.1-.6 .9-1.3-.8-.4 1.2-.7-.2-1.1-.1 .3-1-.4-.4 .4 .1-.6-.5 .1-.4 .6 .3 .2-.6 .3 .4 .9-.3 .1-.4-1 .8-1.1-.4 .1-.5 1.1 .1-1.2-2.8 .1-1.2 .5-2.4-.6-.3-.5-.5 0-.6-.6-1.5-.2-.5 .4 .6 .1-1.1 0 .7-.7zM29.4 64.6l2.3 0-.1-.3zM52.1 57.8l4.8-4.1 1.3 .3 .1 1.6-1.8 2.5-4 1.1zM61.0 75.8l.7-.9 2.1-.5 1.2-.7 .8 .6 1.6 0-5 3.9-.2-.6-.9-.3zM32.5 61.9l6-2.3 0 1.2-.4 .4-.8 .6-3.1 .9-.3 .4-1.1-.3zM32.3 127.6l.6-1 .5 .4 1.2 0 1.7 1.1-.4 .7-1.1 .2-1.9-.4zM45.8 58.2l1.1-.4 4.9-.2-.4 .4-1.2-.2 0 .4 .4 0 0 .8-2.9-.5-1.8 .2zM39.0 59.6l5.9-1.6 .1 .5-1.8 .6-1.8 1.2-1.8-.3zM57.1 84.1l.3 .1 .4-.5 1 .1 .4-.5 0 2.7-.5-.1-.7-1.2zM54.5 100.8l1.3-.3 1.3 .4 .4-.5-.2 1.6-.3-.4-.4 .4 0-.5-1.4-.1zM18.1 95.3l.4-.5 2 1.3-.3 .7zM22.4 106.5l1.6 .7 .1 .6-1.2 .2 0 .2zM40.2 128.1l1.1-.2 .1 .3 1.1-.4 .2 .3-1.6 .8-.7-.3zM24.0 114.2l.3-1.7 1.3 .1-.3 .7zM50.4 119.2l.4-.6 1.4 1.2-1 .8 .1-.8zM21.8 103.6l.8 .3-.7 1.8zM40.9 127.8l1.2-.9 .6 .6-.2 .3-.8 .1-.1-.3zM50.7 58.5l0-.4 .9 0-.1-.5 .5 .2-.7 1.1-.7 .1zM44.3 127.6l.9-.6 .7 0-1.4 1.3z";
/** Cocos Lagoon, a thinner sheet inside its reef, with Cocos Island at the foot. */
const LAGOON =
  "M19.9 130.6l.5-1.7 .9-1.6 1.9 0 .8-1.5 1.5-.8 .3-2.4 .6-.5 2.4 1.4 .3 1.7 .8 .7 1 .1 .4 .6 1.6 0-2.7 3.4-5.6 .1-.6-.6-3.8 2.1z";

export function GuamArt() {
  return (
    <svg className="eg-art" viewBox="0 0 124 140" role="img" aria-label="Guam, with Harmon marked">
      <mask id="eg-guam-coast">
        <path d={LAND} fill="#fff" />
        <path d={BAYS + LAGOON} fill="#000" stroke="#000" strokeWidth=".5" fillRule="evenodd" />
      </mask>
      <path d={LAGOON} fillRule="evenodd" opacity=".35" />
      <path d="M0 0h124v140H0z" mask="url(#eg-guam-coast)" />
      <circle cx="69.9" cy="49.7" r="2.7" className="eg-art-here" />
    </svg>
  );
}
