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

/** The three sinks under the sheet, cut open, with a strip dipped in the third. */
export function Sinks() {
  return (
    <svg className="eg-sinks" viewBox="0 0 600 200" aria-hidden="true">
      {/* Taps, one between each pair. */}
      {[208, 392].map((x) => (
        <g key={x}>
          <path d={`M${x} 64V26a20 20 0 0 1 20-20h8a18 18 0 0 1 18 18v10`} className="eg-sinks-tap" />
          <path d={`M${x - 15} 66v-9a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v9Z`} className="eg-sinks-steel" />
        </g>
      ))}
      <path d="M-2000 78h4600v140h-4600z" className="eg-sinks-front" />
      {[34, 218, 402].map((x) => (
        <path key={x} d={`M${x} 70h164v96a18 18 0 0 1-18 18h-128a18 18 0 0 1-18-18Z`} className="eg-sinks-basin" />
      ))}
      {/* Wash, rinse, and what the strip tests. */}
      <circle cx="116" cy="124" r="42" className="eg-sinks-plate" />
      <circle cx="116" cy="124" r="27" className="eg-sinks-line" />
      <circle cx="286" cy="128" r="38" className="eg-sinks-plate" />
      <circle cx="286" cy="128" r="24" className="eg-sinks-line" />
      <circle cx="322" cy="136" r="34" className="eg-sinks-plate" />
      <circle cx="322" cy="136" r="21" className="eg-sinks-line" />
      <g transform="rotate(9 500 90)">
        <path d="M480 -14h38v158h-38z" className="eg-sinks-strip" />
        <path d="M485 104h28v34h-28z" className="eg-sinks-pad" />
      </g>
      <path d="M38 104h156v62a14 14 0 0 1-14 14H52a14 14 0 0 1-14-14Z" className="eg-sinks-water" />
      <path d="M222 104h156v62a14 14 0 0 1-14 14H236a14 14 0 0 1-14-14Z" className="eg-sinks-water" data-rinse="" />
      <path d="M406 104h156v62a14 14 0 0 1-14 14H420a14 14 0 0 1-14-14Z" className="eg-sinks-water" data-third="" />
      {[
        [52, 104, 11],
        [70, 99, 15],
        [92, 104, 12],
        [150, 103, 12],
        [168, 98, 14],
        [184, 105, 9],
      ].map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} className="eg-sinks-suds" />
      ))}
      <path d="M-2000 64h4600v14h-4600z" className="eg-sinks-steel" />
      <path d="M38 64h156v14H38zM222 64h156v14H222zM406 64h156v14H406z" className="eg-sinks-basin" />
    </svg>
  );
}
