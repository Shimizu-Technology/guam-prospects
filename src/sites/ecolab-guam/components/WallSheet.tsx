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
  { x: 34, water: "#4f8fb8", back: "#2f6c94" },
  { x: 218, water: "#9cc3d6", back: "#6fa2bb" },
  { x: 402, water: "#7ca875", back: "#58865a" },
];
/** Cut by hand, so no edge is quite straight. */
const basin = (x: number, top: number) =>
  `M${x + 1} ${top}l81-1 82 1.500 1 ${165 - top}c0 12-7 19-19 19.500l-63-1-64 .8c-12 0-19-7-19.500-19Z`;

function Plate({ x, y, r, color }: { x: number; y: number; r: number; color: string }) {
  return (
    <g className="eg-sinks-cut">
      <g filter="url(#eg-cut)">
        <circle cx={x} cy={y} r={r} className="eg-sinks-plate" />
        <circle cx={x} cy={y} r={r - 1} className="eg-sinks-edge" />
        <circle cx={x} cy={y} r={r * 0.66} className="eg-sinks-line" stroke={color} />
      </g>
    </g>
  );
}

/**
 * The three sinks under the sheet, cut from the same paper as the pads: grain on every piece, and edges that
 * wander the way scissors do. Wash, rinse, and a third with the dishes under and a strip dipped in.
 */
export function Sinks() {
  return (
    <svg className="eg-sinks" viewBox="0 0 600 200" aria-hidden="true">
      <defs>
        {/* Moves an edge a little off true, then prints the pads' speck on the piece. */}
        <filter id="eg-cut" x="-25%" y="-15%" width="150%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="1" seed="5" result="hand" />
          <feDisplacementMap in="SourceGraphic" in2="hand" scale="6" xChannelSelector="R" yChannelSelector="G" result="cut" />
          <feTurbulence type="fractalNoise" baseFrequency=".7 1" numOctaves="3" seed="4" result="fiber" />
          <feColorMatrix in="fiber" values="0 0 0 0 .22  0 0 0 0 .2  0 0 0 0 .2  0 0 0 .6 -.235" result="speck" />
          <feComposite in="speck" in2="cut" operator="in" result="grain" />
          <feMerge>
            <feMergeNode in="cut" />
            <feMergeNode in="grain" />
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
          <g filter="url(#eg-cut)">
            <path d={`M${x} 64V27a21 21 0 0 1 21-21h6a19 19 0 0 1 19 19v11`} className="eg-sinks-tap" />
            <path d={`M${x - 17} 66l1.500-13 31-.5 1.500 13.500Z`} />
            <path d={`M${x - 3.5} 48V27a24 24 0 0 1 10-19`} className="eg-sinks-shine" />
          </g>
        </g>
      ))}

      <path d="M-2000 74h4600v140h-4600z" fill="url(#eg-steel)" />
      {/* Each basin, and the water behind: a darker sheet, then the front one after the dishes. */}
      {SINKS.map(({ x, back }) => (
        <g key={x}>
          <path d={basin(x, 70)} className="eg-sinks-lip eg-sinks-cut" />
          <path d={basin(x, 70)} fill="#5f717b" />
          <g clipPath={`url(#eg-basin-${x})`}>
            <path d={`M${x - 6} 97q14-6 29-1t29-1 29 1 29-1 29 1 29-1v96h-176Z`} fill={back} filter="url(#eg-cut)" />
          </g>
        </g>
      ))}

      {/* Wash: a pan, a whisk and a spatula left to soak. */}
      <g className="eg-sinks-cut">
        <g filter="url(#eg-cut)">
          <path d="M55 20l8-1.500 14 92-8 1.500Z" fill="#e2a33b" />
          <path d="M66 100l16-2.500 5 34-16 2.500Z" className="eg-sinks-plate" />
          <path d="M160 14l7 1.500-13 74-7-1.500Z" fill="#8698a1" />
          <path d="M150 88c-13 9-18 26-13 38 13 2 27-9 31-25 1-6-6-12-11-12Zm1 3c-5 10-9 22-12 34m13-33c0 11-3 23-10 33m13-32c5 8 0 20-10 30" className="eg-sinks-wire" />
        </g>
      </g>
      <Plate x={104} y={136} r={36} color="#4f8fb8" />
      <Plate x={142} y={143} r={31} color="#4f8fb8" />
      {/* Rinse: plates, a glass and a fork. */}
      <g className="eg-sinks-cut">
        <g filter="url(#eg-cut)">
          <path d="M349 132l6 .4 2-26c6-1 9-5 9.500-10l1-17-4-.3-1 15-3-.2.8-15-4-.2-.8 15-3-.2.8-15-4-.2-1 17c-.4 5 2 9 6 10Z" fill="#8698a1" />
        </g>
      </g>
      <Plate x={270} y={135} r={37} color="#9cc3d6" />
      <Plate x={306} y={141} r={33} color="#9cc3d6" />
      <g className="eg-sinks-cut">
        <g filter="url(#eg-cut)">
          <path d="M330 118l37 2-5 48c-8 3-19 3-27-.500Z" fill="#dcebf1" />
          <path d="M333 134l32 1.500" className="eg-sinks-edge" />
        </g>
      </g>
      {/* Third: everything is under the water. */}
      <Plate x={442} y={146} r={29} color="#7ca875" />
      <Plate x={468} y={150} r={27} color="#7ca875" />
      <g className="eg-sinks-cut">
        <g filter="url(#eg-cut)">
          <path d="M534 128l20 1c1 14-3 24-10 28l1 17-9-.500V157c-6-6-5-18-2-29Z" fill="#8698a1" />
        </g>
      </g>

      {/* The front sheet of water. */}
      {SINKS.map(({ x, water }) => (
        <g key={x} clipPath={`url(#eg-basin-${x})`}>
          <path
            d={`M${x - 6} ${x === 402 ? 107 : 141}q22-6 44-1.500t44-1.500 44 1.500 50-1.500v90h-182Z`}
            fill={water}
            opacity={x === 402 ? 0.72 : 0.9}
            filter="url(#eg-cut)"
          />
        </g>
      ))}

      {/* Suds, cut in one piece, and a few that got away. */}
      <g className="eg-sinks-cut">
        <g filter="url(#eg-cut)">
          <path
            className="eg-sinks-plate"
            d="M40 113c-4-12 8-20 17-14 3-13 21-15 27-4 8-8 20-5 22 4 8-7 19-4 21 4 7-10 22-9 26 1 8-9 23-5 24 6 8 0 13 7 9 13-7 6-15 3-19-2-6 7-17 7-22 0-6 7-18 7-23-1-6 6-17 6-22-1-7 8-20 7-25-1-9 8-30 7-35-5Z"
          />
          {[[62, 146, 6], [76, 158, 4], [178, 150, 5], [168, 164, 3.5], [54, 162, 3]].map(([x, y, r]) => (
            <circle key={x} cx={x} cy={y} r={r} className="eg-sinks-plate" />
          ))}
          <path d="M60 105c5-3 11-2 14 2M92 101c5-3 11-1 13 3M134 108c5-3 10-2 13 1" className="eg-sinks-edge" />
        </g>
      </g>
      {SINKS.map(({ x }) => (
        <g key={x}>
          <path d={basin(x, 70)} fill="url(#eg-damp)" />
          <path d={basin(x, 70)} className="eg-sinks-edge" />
        </g>
      ))}

      <g transform="rotate(8 498 90)" className="eg-sinks-cut">
        <g filter="url(#eg-cut)">
          <path d="M479-22l39 .5.8 170-39.300-.6Z" className="eg-sinks-plate" />
          <path d="M483 103l31-.6.8 39-31.300.5Z" fill="#7ca875" />
        </g>
      </g>
      {/* The water covers the pad, a little. */}
      <path d="M404 107q22-6 44-1.500t44-1.500 44 1.500 28-1v40h-160Z" fill="#7ca875" opacity=".28" />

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
