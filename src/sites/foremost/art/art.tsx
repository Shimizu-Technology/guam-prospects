import { useId, type CSSProperties, type ReactNode } from "react";
import { SitePhoto } from "../../../kit/SitePhoto";
import { SLUG } from "../data";
import cowJson from "./cow.json";
import cutJson from "./cutouts.json";
import patchJson from "./patches.json";

export type SpotShape = keyof typeof cowJson.spots;
const { spots, cow } = cowJson;
const cuts = cutJson;
export type CutName = keyof typeof cutJson;

/** One of Chamoorita's own patches, traced from the company's photo of her. Stretches to its box. */
export function Spot({ shape, turn = 0, flip = false, className = "" }: { shape: SpotShape; turn?: number; flip?: boolean; className?: string }) {
  return (
    <svg className={`spot ${className}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={spots[shape].d} transform={`rotate(${turn} 50 50)${flip ? " translate(100 0) scale(-1 1)" : ""}`} />
    </svg>
  );
}

export type PatchName = keyof typeof patchJson;

/**
 * A patch that holds text. Each patch knows the largest rectangle that fits inside it, and the
 * grid gives the text exactly that space, so words can't run off the black at any width.
 */
export function Patch({ name, className = "", children }: { name: PatchName; className?: string; children: ReactNode }) {
  const { shape, m, safe } = patchJson[name];
  const [x0 = 0, y0 = 0, x1 = 100, y1 = 100] = safe;
  return (
    <div
      className={`patch ${className}`}
      style={{
        gridTemplateColumns: `${x0}fr minmax(0, ${x1 - x0}fr) ${100 - x1}fr`,
        gridTemplateRows: `${y0}fr ${y1 - y0}fr ${100 - y1}fr`,
      }}
    >
      <svg className="spot" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d={spots[shape as SpotShape].d} transform={`matrix(${m.join(" ")})`} />
      </svg>
      <div className="patch-text">{children}</div>
    </div>
  );
}

/** The name in plain type, kept on one line. */
export const Coke = () => <span className="nowrap">Coca-Cola</span>;

/** Crops whatever is inside to one of the patches. */
export function SpotCrop({ shape, flip = false, turn = 0, className = "", children }: { shape: SpotShape; flip?: boolean; turn?: 0 | 180; className?: string; children: ReactNode }) {
  const id = `crop${useId().replace(/\W/g, "")}`;
  return (
    <div className={className} style={{ clipPath: `url(#${id})` }}>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <clipPath id={id} clipPathUnits="objectBoundingBox">
          <path d={spots[shape].d} transform={`${flip ? "translate(1 0) scale(-1 1) " : ""}${turn ? "rotate(180 .5 .5) " : ""}scale(.01)`} />
        </clipPath>
      </svg>
      {children}
    </div>
  );
}

/** A product cut out of the company's own product sheet, or its solid outline when there's no photo. */
export function Cutout({ name, alt, tint, className = "", style }: { name: CutName; alt: string; tint?: string; className?: string; style?: CSSProperties }) {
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
      <SitePhoto slug={SLUG} name={name} alt={alt} sizes={`${c.w}px`} style={{ clipPath: `url(#${id})` }} fallback={outline} />
    </span>
  );
}

const BOX = { x: 190, y: 95, w: 490, h: 530 };

/** Chamoorita drawn flat, over the same outlines as the photo. */
export function CowArt({ label, className }: { label?: string; className?: string }) {
  return (
    <svg className={className} viewBox={`${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <path d={cow.body} fill="#fff" />
      <g fill="#cdd5d6">
        <path d={cow.shade} />
        <path d={cow.belly} />
        <path d={cow.farLeg} />
        <path d={cow.hindShade} />
        <path d={cow.earIn} />
      </g>
      <g fill="#efb3bd">
        <path d={cow.muzzle} />
        <path d={cow.udder} />
      </g>
      <path d={cow.nostril} fill="#b98591" />
      <g fill="#121214">
        {[cow.ear, cow.kneeFar, cow.hoofFar, cow.hoofNear, cow.hindFar, cow.hindNear, ...Object.values(spots).map((s) => s.photo)].map((d) => (
          <path key={d.slice(0, 24)} d={d} />
        ))}
        <ellipse cx="304" cy="160" rx="5.5" ry="4" />
      </g>
      <path d="M294 162C297 150 309 148 314 161" fill="none" stroke="#121214" strokeWidth="2" />
    </svg>
  );
}

/** The real statue, cut out of the company's photo. */
export function Cow({ alt, className = "", sizes }: { alt: string; className?: string; sizes: string }) {
  const id = `cow${useId().replace(/\W/g, "")}`;
  return (
    <div className={`cow ${className}`}>
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
        <clipPath id={`${id}l`} clipPathUnits="objectBoundingBox">
          <path d={cow.clean} transform={`scale(${1 / BOX.w} ${1 / BOX.h}) translate(${-BOX.x} ${-BOX.y})`} />
        </clipPath>
        <clipPath id={id} clipPathUnits="objectBoundingBox" clipPath={`url(#${id}l)`}>
          <path d={cow.body} transform={`scale(${1 / BOX.w} ${1 / BOX.h}) translate(${-BOX.x} ${-BOX.y})`} />
        </clipPath>
      </svg>
      <SitePhoto slug={SLUG} name="cow" alt={alt} sizes={sizes} priority style={{ clipPath: `url(#${id})` }} fallback={<CowArt label={alt} />} />
    </div>
  );
}

/** Her five patches outlined where they sit in the full photo (1024 by 680). */
export function PatchOutlines({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1024 680" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {Object.entries(spots).map(([name, s]) => (
        <path key={name} d={s.photo} />
      ))}
    </svg>
  );
}

/** The ragged lower edge of the hide, between sections. */
export function HideEdge({ className = "" }: { className?: string }) {
  return (
    <svg className={`hide-edge ${className}`} viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 121V38C60 12 150 2 226 14C318 28 330 84 420 98C492 108 520 82 604 80C668 78 690 96 742 94C836 90 838 20 940 6C1044 -8 1106 30 1168 44C1240 60 1262 50 1318 62C1372 74 1396 104 1440 108V121Z" />
    </svg>
  );
}
