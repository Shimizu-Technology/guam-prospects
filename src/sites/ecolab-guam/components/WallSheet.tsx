import type { CSSProperties, ReactNode } from "react";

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

/** Drawn like the pads: paper white on a color, every edge a clean cut. The middle shows on a phone, and all of it from 860. */
const Basin = ({ color, water, art, over }: { color: string; water: number; art: ReactNode; over?: ReactNode }) => (
  <div className="eg-basin" style={{ "--pad": color } as CSSProperties}>
    <span className="eg-stop-pad">
      <svg className="eg-art" viewBox="0 0 240 140" preserveAspectRatio="xMidYMid slice">
        {/* The far wall of the basin, dry above the water. */}
        <path d={`M-4-4h248v${water + 4}q-10 5-20.700 0t-20.700 0-20.700 0-20.700 0-20.700 0-20.700 0-20.700 0-20.700 0-20.700 0-20.700 0-20.700 0-20.700 0Z`} className="eg-basin-wall" />
        {art}
      </svg>
    </span>
    {over && (
      <svg className="eg-basin-over" viewBox="0 0 240 240" preserveAspectRatio="xMidYMax slice">
        {over}
      </svg>
    )}
  </div>
);

const Plate = ({ x, y, r }: { x: number; y: number; r: number }) => (
  <>
    <circle cx={x} cy={y} r={r + 4.5} className="eg-art-gap" />
    <circle cx={x} cy={y} r={r} />
    <circle cx={x} cy={y} r={r * 0.66} className="eg-art-line" />
  </>
);

/** Its foot is on the back of the counter, and the spout hangs over the basin. */
const Tap = ({ x }: { x: number }) => (
  <g className="eg-tap">
    <path d={`M${x} 98V56a27 27 0 0 1 54 0v8`} strokeWidth="15" />
    <path d={`M${x - 3.500} 90V56a30.500 30.500 0 0 1 22-29`} strokeWidth="3" className="eg-tap-shine" />
    <path d={`M${x - 19} 101l3-15h32l3 15Z`} className="eg-tap-foot" />
    <path d={`M${x + 45} 62h18v8h-18z`} className="eg-tap-foot" />
  </g>
);

/** The three sinks under the sheet: wash, rinse, and a third with the dishes under and a strip dipped in. */
export function Sinks() {
  return (
    <div className="eg-sinks" aria-hidden="true">
      <Basin
        color="#2f6c94"
        water={34}
        art={
          <>
            <Plate x={128} y={98} r={34} />
            <Plate x={80} y={92} r={42} />
            {/* Suds. */}
            {[[-2, 34, 15], [22, 28, 17], [49, 34, 14], [73, 27, 17], [100, 33, 15], [125, 28, 16], [150, 34, 13], [172, 30, 15], [197, 34, 14], [220, 28, 16], [243, 34, 14]].map(([x, y, r]) => (
              <circle key={x} cx={x} cy={y} r={r} />
            ))}
            <path d="M62 24a12 12 0 0 1 12-9M114 25a11 11 0 0 1 11-8M162 28a10 10 0 0 1 10-8M12 25a12 12 0 0 1 11-9M210 25a11 11 0 0 1 11-8" className="eg-art-line" style={{ strokeWidth: 3 }} />
            <path d="M189 12 175 86" className="eg-art-stroke" style={{ strokeWidth: 18, stroke: "var(--pad)" }} />
            <path d="M189 12 175 86" className="eg-art-stroke" style={{ strokeWidth: 10 }} />
            <path d="M159 82l33 6.500-8 40-33-6.500Z" />
            <path d="M158 98l31 6M155 111l31 6" className="eg-art-line" />
            {[[36, 60, 5], [27, 78, 3.5], [212, 62, 5], [203, 80, 3.5], [219, 88, 3]].map(([x, y, r]) => (
              <circle key={y} cx={x} cy={y} r={r} />
            ))}
          </>
        }
        over={<Tap x={62} />}
      />
      <Basin
        color="#5a93ae"
        water={48}
        art={
          <>
            <Plate x={74} y={98} r={36} />
            <Plate x={118} y={94} r={42} />
            {/* A glass, and the tap running. */}
            <path d="M160 62h46l-6 66c-9 5-25 5-34 0Z" className="eg-art-gap" stroke="var(--pad)" strokeWidth="9" />
            <path d="M160 62h46l-6 66c-9 5-25 5-34 0Z" />
            <path d="M166 80h34M168 96h30" className="eg-art-line" />
            <path d="M92 50q25 9 50 0M80 58q37 13 74 0" className="eg-art-stroke" style={{ strokeWidth: 4 }} />
          </>
        }
        over={
          <>
            <path d="M112.500 64v84M121.500 64v84" className="eg-water" />
            <Tap x={63} />
          </>
        }
      />
      <Basin
        color="#2b7063"
        water={26}
        art={
          <>
            <Plate x={102} y={98} r={34} />
            <Plate x={58} y={92} r={40} />
            <path d="M88 32q18 7 36 0t36 0 36 0M20 40q12 5 24 0t24 0" className="eg-art-stroke" style={{ strokeWidth: 3.5 }} opacity=".6" />
          </>
        }
        over={
          <g transform="rotate(7 172 120)">
            <path d="M152 30h38v168h-38z" className="eg-dipped" />
            <path d="M156 150h30v44h-30z" fill="#7ca875" />
            {/* Seen through the water. */}
            <path d="M151 132l40-5v72h-40z" fill="#2b7063" opacity=".22" />
          </g>
        }
      />
    </div>
  );
}
