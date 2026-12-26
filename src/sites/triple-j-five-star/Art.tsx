import { SitePhoto } from "../../kit/SitePhoto";
import { getPrivateImage } from "../../lib/privateAssets";
import brisket from "./art/brisket.svg";
import brisketSmoked from "./art/brisket-smoked.svg";
import stripRaw from "./art/strip-raw.svg";
import tenderloin from "./art/tenderloin.svg";
import tomahawkRaw from "./art/tomahawk-raw.svg";
import tomahawkSeared from "./art/tomahawk-seared.svg";
import { SLUG } from "./data";
import site from "./site.json";

const ART = {
  tenderloin: { src: tenderloin, width: 1500, height: 640, alt: "Drawing of a whole raw tenderloin with one filet cut from the thick end" },
  "brisket-raw": { src: brisket, width: 1400, height: 720, alt: "Drawing of a whole raw brisket: a long, thin flat, a seam of fat, and the thicker point rising at one end" },
  "brisket-smoked": { src: brisketSmoked, width: 1400, height: 720, alt: "Drawing of a smoked brisket under dark bark, with seven thin slices fanned out in front of it" },
  "strip-raw": { src: stripRaw, width: 1300, height: 880, alt: "Drawing of a raw strip loin steak, with a band of fat along the top edge and flecks of marbling" },
  "tomahawk-raw": { src: tomahawkRaw, width: 1500, height: 918, alt: "Drawing of a raw, marbled tomahawk steak with its long rib bone" },
  "tomahawk-grilled": { src: tomahawkSeared, width: 1500, height: 918, alt: "Drawing of a tomahawk steak, seared dark with crossed grill marks" },
} as const;
export type ArtName = keyof typeof ART;

/** Our own drawings. They're marked as drawings in their alt text and never pass for photos. */
export function Art({ name, className, lazy = true }: { name: ArtName; className?: string; lazy?: boolean }) {
  const { src, width, height, alt } = ART[name];
  return <img className={className} src={src} width={width} height={height} alt={alt} loading={lazy ? "lazy" : "eager"} decoding="async" draggable={false} />;
}

/** Two dishes from the series, for an opening without its photo. */
export function Spread({ lazy = true }: { lazy?: boolean }) {
  return (
    <div className="fs-spread">
      <Art name="tomahawk-grilled" lazy={lazy} />
      <Art name="brisket-smoked" lazy={lazy} />
    </div>
  );
}

export type StillName = keyof typeof site.imagery.stills;
/** A frame from a Meat Minutes episode, cropped and never enlarged. Without the photos, our drawing of the same thing if there is one. */
export function Still({ name, className = "fs-photo", drawn = "fs-drawn", lazy = true }: { name: StillName; className?: string; drawn?: string; lazy?: boolean }) {
  return <SitePhoto slug={SLUG} name={name} alt={site.imagery.stills[name]} sizes="720px" priority={!lazy} className={className} fallback={name in ART ? <Art name={name as ArtName} className={drawn} lazy={lazy} /> : null} />;
}

/** One frame on its own, with who filmed it. */
export function Frame({ name, className }: { name: StillName; className: string }) {
  return (
    <figure className={`fs-frame ${className}`}>
      <Still name={name} className="" drawn="" />
      {getPrivateImage(SLUG, name) && <figcaption className="fs-credit">Meat Minutes</figcaption>}
    </figure>
  );
}
