import type { ReactNode } from "react";

/** White kitchen tile. */
export function TileWall({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`eg-wall ${className}`}>{children}</div>;
}

/** A sheet of paper held up with two bits of tape. */
export function TapedSheet({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`eg-sheet ${className}`}>
      <span className="eg-tape" data-at="left" aria-hidden="true" />
      <span className="eg-tape" data-at="right" aria-hidden="true" />
      {children}
    </div>
  );
}
