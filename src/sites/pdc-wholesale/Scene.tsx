import type { CSSProperties, ReactNode } from "react";
import { SitePhoto } from "../../kit/SitePhoto";
import { SLUG } from "./data";
import { wear } from "./floor";
import paint from "./paint.json";

type PaintKey = keyof typeof paint;

function Paint({ name, width, height, className = "", pale }: { name: PaintKey; width: number; height: number; className?: string; pale?: boolean }) {
  const id = `pdc-wear-${name}`;
  const marks = paint[name].map((mark, i) => ({ ...mark, ...wear(`${name}${i}`, mark.quad, mark.long) }));
  return (
    <svg className={`paint ${className}`} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
        <rect width={width} height={height} fill="#fff" />
        {marks.map((mark) => (
          <g key={mark.d} fill="#000">
            <path d={mark.scuffs} fillOpacity={pale ? 0.45 : 0.3} />
            <path d={mark.chips} fillOpacity={pale ? 0.75 : 0.5} />
          </g>
        ))}
      </mask>
      <path d={marks.map((mark) => mark.d).join("")} mask={`url(#${id})`} />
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
  /** The ground is light, so the paint covers it, then soaks in so the grit still shows. */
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
        {marks && <Paint name={marks} width={width} height={height} className={phoneMarks ? "wide-only" : ""} pale={pale} />}
        {marks && pale && <Paint name={marks} width={width} height={height} className="soaked" pale />}
        {phoneMarks && <Paint name={phoneMarks} width={width} height={height} className="phone-only" />}
      </div>
      {children}
    </div>
  );
}
