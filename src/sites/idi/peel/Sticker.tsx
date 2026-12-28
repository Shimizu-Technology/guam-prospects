import type { CSSProperties } from "react";
import { STICKERS, TRAY, type StickerId } from "./stickers";

/** One of the seven small ones in Home's tray. */
export function SmallSticker({ id }: { id: keyof typeof TRAY }) {
  return (
    <span className="st" aria-hidden="true">
      <img src={TRAY[id]} alt="" width={54} height={54} draggable={false} />
    </span>
  );
}

/** A sticker lying flat. With `light` it takes on the light of the surface it is stuck to. */
export function Sticker({ id, light, lazy = false, className = "" }: { id: StickerId; light?: string | null; lazy?: boolean; className?: string }) {
  const src = STICKERS[id];
  return (
    <span className={`st ${className}`} aria-hidden="true">
      <img src={src} alt="" width={300} height={300} loading={lazy ? "lazy" : "eager"} draggable={false} />
      {light && <span className="st-light" style={{ "--shape": `url("${src}")`, "--light": `url("${light}")` } as CSSProperties} />}
    </span>
  );
}
