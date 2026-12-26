import type { CSSProperties } from "react";
import brisket from "./art/brisket.svg";
import brisketSmoked from "./art/brisket-smoked.svg";
import locoMoco from "./art/loco-moco.svg";
import locoRaw from "./art/loco-raw.svg";
import patties from "./art/patties.svg";
import tenderloin from "./art/tenderloin.svg";
import tomahawkRaw from "./art/tomahawk-raw.svg";
import tomahawkSeared from "./art/tomahawk-seared.svg";

const ART = {
  tenderloin: { src: tenderloin, width: 1500, height: 640, alt: "Drawing of a whole raw tenderloin with one filet cut from the thick end" },
  brisket: { src: brisket, width: 1400, height: 720, alt: "Drawing of a whole raw brisket: a long, thin flat, a seam of fat, and the thicker point rising at one end" },
  "brisket-smoked": { src: brisketSmoked, width: 1400, height: 720, alt: "Drawing of a smoked brisket under dark bark, with seven thin slices fanned out in front of it" },
  "tomahawk-raw": { src: tomahawkRaw, width: 1500, height: 918, alt: "Drawing of a raw, marbled tomahawk steak with its long rib bone" },
  "tomahawk-seared": { src: tomahawkSeared, width: 1500, height: 918, alt: "Drawing of a tomahawk steak, seared dark with crossed grill marks" },
  patties: { src: patties, width: 1100, height: 644, alt: "Drawing of three raw beef patties" },
  "loco-moco": { src: locoMoco, width: 1400, height: 1000, alt: "Drawing of loco moco: rice, a beef patty in brown gravy and a fried egg on a blue-rimmed plate" },
  "loco-raw": { src: locoRaw, width: 1400, height: 1000, alt: "Drawing of two raw, coarsely ground beef patties" },
} as const;
export type ArtName = keyof typeof ART;

/** Our own drawings. They're marked as drawings in their alt text and never pass for photos. */
export function Art({ name, className, lazy = true }: { name: ArtName; className?: string; lazy?: boolean }) {
  const { src, width, height, alt } = ART[name];
  return <img className={className} src={src} width={width} height={height} alt={alt} loading={lazy ? "lazy" : "eager"} decoding="async" draggable={false} />;
}

/** Where the meat is inside each drawing: left, top, width and height. */
const TRIM: Partial<Record<ArtName, [number, number, number, number]>> = {
  tenderloin: [35, 146, 1409, 444],
  brisket: [66, 100, 1201, 468],
  "tomahawk-raw": [28, 129, 1429, 631],
  patties: [52, 18, 996, 626],
};
/** A drawing without the room around it that the home page needs to line two of them up. */
export function TrimmedArt({ name }: { name: ArtName }) {
  const { width, height } = ART[name];
  const [x, y, w, h] = TRIM[name] ?? [0, 0, width, height];
  const part = (n: number) => `${(100 * n) / w}%`;
  return (
    <span className="fs-trim" style={{ aspectRatio: `${w} / ${h}`, "--ratio": w / h, "--wide": part(width), "--left": part(-x), "--top": part(-y) } as CSSProperties}>
      <Art name={name} />
    </span>
  );
}

/** Three dishes from the series, set out on one table. */
export function Spread({ lazy = true }: { lazy?: boolean }) {
  return (
    <div className="fs-spread">
      <Art name="loco-moco" lazy={lazy} />
      <Art name="tomahawk-seared" lazy={lazy} />
      <Art name="brisket-smoked" lazy={lazy} />
    </div>
  );
}
