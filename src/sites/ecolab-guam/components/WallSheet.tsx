import type { ReactNode } from "react";

/** White kitchen tile. */
export function TileWall({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`eg-wall ${className}`}>{children}</div>;
}

/** A sheet of paper held up with two bits of masking tape. */
export function TapedSheet({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`eg-sheet ${className}`}>
      <span className="eg-tape" data-at="left" aria-hidden="true" />
      <span className="eg-tape" data-at="right" aria-hidden="true" />
      {children}
    </div>
  );
}

const SINKS = [
  { x: 34, water: "#4f8fb8" },
  { x: 218, water: "#9cc3d6" },
  { x: 402, water: "#7ca875" },
];
/** Cut by hand, so no edge is quite straight. */
const basin = (x: number, top: number) =>
  `M${x + 1} ${top}l81-1 82 1.500 1 ${165 - top}c0 12-7 19-19 19.500l-63-1-64 .8c-12 0-19-7-19.500-19Z`;

/** The three sinks under the sheet, cut from paper like the pads: wash, rinse, and a strip dipped in the third. */
export function Sinks() {
  return (
    <svg className="eg-sinks" viewBox="0 0 600 200" aria-hidden="true">
      <defs>
        <filter id="eg-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="9" result="noise" />
          <feColorMatrix in="noise" values="0 0 0 0 0  0 0 0 0 0.02  0 0 0 0 0.1  0 0 0 0.5 -0.19" result="speck" />
          <feComposite in="speck" in2="SourceAlpha" operator="in" result="cut" />
          <feMerge>
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="cut" />
          </feMerge>
        </filter>
        <linearGradient id="eg-steel" x2="0" y2="1">
          <stop stopColor="#dbe3e6" />
          <stop offset="1" stopColor="#b9c6cc" />
        </linearGradient>
        <radialGradient id="eg-damp" cx=".5" cy=".42" r=".72">
          <stop offset=".6" stopColor="#140a28" stopOpacity="0" />
          <stop offset="1" stopColor="#140a28" stopOpacity=".24" />
        </radialGradient>
        {SINKS.map(({ x }) => (
          <clipPath key={x} id={`eg-basin-${x}`}>
            <path d={basin(x, 70)} />
          </clipPath>
        ))}
      </defs>

      {/* Taps, one between each pair. */}
      {[208, 392].map((x) => (
        <g key={x} className="eg-sinks-cut">
          <path d={`M${x} 64V27a21 21 0 0 1 21-21h6a19 19 0 0 1 19 19v11`} className="eg-sinks-tap" />
          <path d={`M${x - 17} 66l1.500-13 31-.5 1.500 13.500Z`} />
          <path d={`M${x - 3.5} 48V27a24 24 0 0 1 10-19`} className="eg-sinks-shine" />
        </g>
      ))}

      <path d="M-2000 74h4600v140h-4600z" fill="url(#eg-steel)" />
      {SINKS.map(({ x, water }) => (
        <g key={x}>
          <path d={basin(x, 70)} className="eg-sinks-lip eg-sinks-cut" />
          <path d={basin(x, 70)} fill="#5f717b" filter="url(#eg-grain)" />
          <g clipPath={`url(#eg-basin-${x})`}>
            <path d={`M${x - 4} 102q22-4 44-1t44-1 44 1 44-1v92h-176Z`} fill={water} filter="url(#eg-grain)" />
          </g>
        </g>
      ))}

      {/* Plates standing in the water. */}
      {[
        { x: 98, y: 134, r: 38, color: "#4f8fb8" },
        { x: 137, y: 139, r: 34, color: "#4f8fb8" },
        { x: 284, y: 134, r: 38, color: "#9cc3d6" },
        { x: 323, y: 139, r: 34, color: "#9cc3d6" },
      ].map(({ x, y, r, color }) => (
        <g key={x} className="eg-sinks-cut">
          <circle cx={x} cy={y} r={r} className="eg-sinks-plate" />
          <circle cx={x} cy={y} r={r - 1} className="eg-sinks-edge" />
          <circle cx={x} cy={y} r={r * 0.66} className="eg-sinks-line" stroke={color} />
        </g>
      ))}
      {/* Suds, cut in one piece. */}
      <path
        className="eg-sinks-plate eg-sinks-cut"
        d="M40 110c-4-12 8-20 17-14 3-13 21-15 27-4 8-8 20-5 22 4 8-7 19-4 21 4 7-10 22-9 26 1 8-9 23-5 24 6 8 0 13 7 9 13-7 6-15 3-19-2-6 7-17 7-22 0-6 7-18 7-23-1-6 6-17 6-22-1-7 8-20 7-25-1-9 8-30 7-35-5Z"
      />
      {SINKS.map(({ x }) => (
        <g key={x}>
          <path d={basin(x, 70)} fill="url(#eg-damp)" />
          <path d={basin(x, 70)} className="eg-sinks-edge" />
        </g>
      ))}
      <g transform="rotate(8 498 90)" className="eg-sinks-cut">
        <path d="M479-22l39 .5.8 170-39.300-.6Z" className="eg-sinks-plate" />
        <path d="M483 103l31-.6.8 39-31.300.5Z" fill="#7ca875" filter="url(#eg-grain)" />
      </g>
      {/* The water covers the pad, a little. */}
      <path d="M405 102q22-4 44-1t44-1 44 1 27-1v40h-159Z" fill="#7ca875" opacity=".28" />

      {/* The rim, with its lit edge. */}
      <g className="eg-sinks-cut">
        <path
          d="M-2000 62h4600v13l-2034 .5-1-6-163 .4-1 5.600-20-.3-1-5.500-163 .6-1 5.200-19-.3-1-5.500-163 .5-1 5.300-2031-.5Z"
          fill="#cdd8dc"
        />
      </g>
      <path d="M-2000 63.500h4600" stroke="#fdfcf9" strokeWidth="2" />
    </svg>
  );
}
