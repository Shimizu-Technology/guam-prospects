import { useId, type ReactNode } from "react";
import { SitePhoto } from "../../../kit/SitePhoto";
import { SLUG } from "../places";
import cowJson from "./cow.json";
import patchJson from "./patches.json";

export type SpotShape = keyof typeof cowJson.spots;
const { spots, cow } = cowJson;

/** One of Chamoorita's own patches, traced from the company's photo of her. Stretches to its box. With `m`, the turned patch is fitted to the box exactly. */
export function Spot({ shape, turn = 0, flip = false, m, className = "" }: { shape: SpotShape; turn?: number; flip?: boolean; m?: number[]; className?: string }) {
  return (
    <svg className={`spot ${className}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={spots[shape].d} transform={m ? `matrix(${m.join(" ")})` : `rotate(${turn} 50 50)${flip ? " translate(100 0) scale(-1 1)" : ""}`} />
    </svg>
  );
}

export type PatchName = keyof typeof patchJson;

/**
 * A patch that holds text. Each patch knows a rectangle that fits inside it, and the grid gives
 * the text exactly that space, so words can't run off the black at any width. With `hug`, the
 * patch keeps her own proportions and grows from a one-line heading.
 */
export function Patch({ name, className = "", hug = false, children }: { name: PatchName; className?: string; hug?: boolean; children: ReactNode }) {
  const { shape, m, safe, ratio } = patchJson[name];
  const [x0 = 0, y0 = 0, x1 = 100, y1 = 100] = safe;
  const Box = hug ? "span" : "div";
  return (
    <Box
      className={`patch ${hug ? "patch-hug " : ""}${className}`}
      style={{
        gridTemplateColumns: `${x0}fr minmax(0, ${x1 - x0}fr) ${100 - x1}fr`,
        gridTemplateRows: `${y0}fr ${y1 - y0}fr ${100 - y1}fr`,
        ...(hug && { aspectRatio: ratio }),
      }}
    >
      <svg className="spot" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d={spots[shape as SpotShape].d} transform={`matrix(${m.join(" ")})`} />
      </svg>
      <Box className="patch-text">{children}</Box>
    </Box>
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
      <g fill="#121214" className="cow-dark">
        {[cow.ear, cow.kneeFar, cow.hoofFar, cow.hoofNear, cow.hindFar, cow.hindNear, ...Object.values(spots).map((s) => s.photo)].map((d) => (
          <path key={d.slice(0, 24)} d={d} />
        ))}
        <ellipse cx="304" cy="160" rx="5.5" ry="4" />
      </g>
      <path d="M294 162C297 150 309 148 314 161" fill="none" stroke="#121214" strokeWidth="2" />
    </svg>
  );
}

/** Where each hoof meets the ground, and how wide its shadow is. */
const HOOVES = [[478, 1002, 62], [570, 1030, 74], [836, 917, 48], [936, 933, 56]] as const;

/** The real statue, cut out of the company's photo. */
export function Cow({ alt, className = "", sizes, now = true }: { alt: string; className?: string; sizes: string; /** On the first screen, so it loads at once. */ now?: boolean }) {
  const id = `cow${useId().replace(/\W/g, "")}`;
  return (
    <div className={`cow ${className}`}>
      {/* Each hoof has its own shadow: dark where it meets the ground, then a short soft edge away from the sun. */}
      <svg className="cow-shadow" viewBox="0 0 980 1060" aria-hidden="true">
        <defs>
          <radialGradient id={`${id}s`}>
            <stop offset="0" stopColor="#121214" stopOpacity="0.4" />
            <stop offset="0.55" stopColor="#121214" stopOpacity="0.16" />
            <stop offset="1" stopColor="#121214" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={id}>
            <stop offset="0" stopColor="#121214" stopOpacity="0.85" />
            <stop offset="0.5" stopColor="#121214" stopOpacity="0.5" />
            <stop offset="1" stopColor="#121214" stopOpacity="0" />
          </radialGradient>
        </defs>
        {HOOVES.map(([x, y, r]) => (
          <g key={x} transform={`translate(${x} ${y}) rotate(-6)`}>
            <ellipse cx={r * 0.5} rx={r * 1.75} ry={r * 0.34} fill={`url(#${id}s)`} />
            <ellipse rx={r} ry={r * 0.24} fill={`url(#${id})`} />
          </g>
        ))}
      </svg>
      <SitePhoto slug={SLUG} name="cow" alt={alt} sizes={sizes} priority={now} fallback={<CowArt label={alt} />} />
    </div>
  );
}

/** Her five patches outlined where they sit in the full photo (1024 by 680). */
export function PatchOutlines({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1024 680" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {Object.entries(spots).map(([name, s]) => (
        <path key={name} d={s.photo} data-spot={name} />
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
