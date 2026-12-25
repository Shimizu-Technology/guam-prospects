import type { CSSProperties, ReactNode } from "react";
import { SitePhoto } from "../../kit/SitePhoto";
import { SLUG } from "./data";
import paint from "./paint.json";

type PaintKey = keyof typeof paint;

/** Small scuffs and chips, the same every time, that wear through the paint. */
const TILE = 640;
const CHIPS = (() => {
  let seed = 7331;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let d = "";
  for (let i = 0; i < 150; i++) {
    const x = next() * TILE;
    const y = next() * TILE;
    const long = i % 6 === 0;
    const length = long ? 26 + next() * 46 : 3 + next() * 11;
    const width = long ? 1.4 + next() * 1.6 : 1.5 + next() * 5;
    const turn = long ? -0.5 + next() * 0.7 : next() * Math.PI;
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    const at = (along: number, across: number) => `${Math.round(x + cos * along - sin * across)} ${Math.round(y + sin * along * 0.6 + cos * across)}`;
    d += `M${at(0, 0)}L${at(length * 0.4, width)}L${at(length, width * 0.4)}L${at(length * 0.6, -width * 0.7)}Z`;
  }
  return d;
})();

function Paint({ name, width, height, className = "" }: { name: PaintKey; width: number; height: number; className?: string }) {
  const id = `pdc-wear-${name}`;
  return (
    <svg className={`paint ${className}`} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <defs>
        <pattern id={`${id}-tile`} width={TILE} height={TILE} patternUnits="userSpaceOnUse">
          <path d={CHIPS} fill="#000" fillOpacity="0.8" />
        </pattern>
        <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
          <rect width={width} height={height} fill="#fff" />
          <rect width={width} height={height} fill={`url(#${id}-tile)`} />
        </mask>
      </defs>
      <path d={paint[name]} mask={`url(#${id})`} />
    </svg>
  );
}

/**
 * A photo that fills its box like `object-fit: cover`, with lettering laid on its floor.
 * The lettering shares the photo's pixel coordinates, so it stays put at every screen size.
 */
export function Scene({
  image,
  width,
  height,
  focus,
  phoneFocus = focus,
  marks,
  phoneMarks,
  alt,
  sizes,
  priority,
  pale,
  className = "",
  drawn,
  children,
}: {
  image: string;
  width: number;
  height: number;
  /** Which part stays in view when the box crops the photo: 0 is left or top, 1 is right or bottom. */
  focus: [x: number, y: number];
  phoneFocus?: [x: number, y: number];
  marks?: PaintKey;
  phoneMarks?: PaintKey;
  alt: string;
  sizes?: string;
  priority?: boolean;
  /** The ground is light, so the paint has to darken it instead of glowing. */
  pale?: boolean;
  className?: string;
  /** Shown when the photo isn't in the build. */
  drawn: ReactNode;
  children?: ReactNode;
}) {
  const vars = {
    "--ar": width / height,
    "--fx": focus[0],
    "--fy": focus[1],
    "--pfx": phoneFocus[0],
    "--pfy": phoneFocus[1],
  } as CSSProperties;
  return (
    <div className={`scene ${className}`} data-pale={pale || undefined} style={vars}>
      <div className="scene-in">
        <SitePhoto slug={SLUG} name={image} alt={alt} sizes={sizes} priority={priority} className="scene-img" fallback={drawn} />
        {marks && <Paint name={marks} width={width} height={height} className={phoneMarks ? "wide-only" : ""} />}
        {phoneMarks && <Paint name={phoneMarks} width={width} height={height} className="phone-only" />}
      </div>
      {children}
    </div>
  );
}
