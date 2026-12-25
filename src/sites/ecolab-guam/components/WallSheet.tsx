import type { CSSProperties, ReactNode } from "react";
import { TESTS } from "../data";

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

/** Three used strips, the same paper and pads as the one on the chart. */
export function UsedStrips() {
  const pads = [TESTS.quat.readings[3], TESTS.chlorine.readings[3], TESTS.quat.readings[2]];
  return (
    <div className="eg-used" aria-hidden="true">
      {pads.map((r) => (
        <span key={r!.color} style={{ "--pad": r!.color } as CSSProperties}>
          <i className="eg-stop-pad" />
        </span>
      ))}
    </div>
  );
}
