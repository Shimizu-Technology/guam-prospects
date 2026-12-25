import type { CSSProperties } from "react";
import { STICKERS, type StickerId } from "./stickers";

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
