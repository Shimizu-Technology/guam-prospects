import { useId, type CSSProperties } from "react";
import { SitePhoto } from "../../../kit/SitePhoto";
import { SLUG } from "../places";
import cuts from "./cutouts.json";

export type CutName = keyof typeof cuts;

/** A product cut out of the company's own product sheet, or its solid outline when there's no photo. */
export function Cutout({ name, alt, tint, now = false, className = "", style }: { name: CutName; alt: string; /** On the first screen, so its picture doesn't wait to be scrolled to. */ now?: boolean; tint?: string; className?: string; style?: CSSProperties }) {
  const id = `cut${useId().replace(/\W/g, "")}`;
  const c = cuts[name];
  const outline = (
    <svg viewBox={`0 0 ${c.w} ${c.h}`} role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true} className="cut-shape">
      <path d={c.d} transform={`translate(0 ${c.h}) scale(${1 / c.k} ${-1 / c.k})`} fill={tint} />
    </svg>
  );
  return (
    <span className={`cut ${className}`} style={{ aspectRatio: `${c.w} / ${c.h}`, "--ch": c.h, "--cw": c.w, ...style } as CSSProperties}>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <clipPath id={id} clipPathUnits="objectBoundingBox">
          <path d={c.d} transform={`translate(0 1) scale(${1 / (c.w * c.k)} ${-1 / (c.h * c.k)})`} />
        </clipPath>
      </svg>
      <SitePhoto slug={SLUG} name={name} alt={alt} priority={now} sizes={`${c.w}px`} style={{ clipPath: `url(#${id})` }} fallback={outline} />
    </span>
  );
}
