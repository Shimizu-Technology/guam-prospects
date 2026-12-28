import type { ReactNode } from "react";
import { SitePhoto } from "../../kit/SitePhoto";
import { getPrivateImage } from "../../lib/privateAssets";

/** The top of every inner page: a title in the sky and something standing on the horizon. */
export function Masthead({ title, lead, action, art, wide, low, folded }: { title: ReactNode; lead: ReactNode; action?: ReactNode; art: ReactNode; wide?: boolean; low?: boolean; folded?: boolean }) {
  return (
    <section className="spe-mast" data-place="mast" data-wide={wide || undefined} data-low={low || undefined} data-folded={folded || undefined}>
      <div className="spe-mast-text">
        <h1>{title}</h1>
        <p>{lead}</p>
        {action}
      </div>
      <div className="spe-mast-art">{art}</div>
    </section>
  );
}

export function Prose({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="spe-prose">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

/** Their own photo when the private assets are there; a drawing on the sky color when they aren't. */
export function ConceptPhoto({
  name,
  alt,
  sizes,
  caption,
  first,
  className = "",
  fallback,
}: {
  name: string;
  alt: string;
  sizes?: string;
  caption?: ReactNode;
  /** The first photo on its page, near enough the top to load at once. */
  first?: boolean;
  className?: string;
  fallback: ReactNode;
}) {
  const real = getPrivateImage("spe", name) !== null;
  return (
    <figure className={`spe-photo ${className}`} data-photo={name} data-drawn={!real || undefined}>
      <SitePhoto slug="spe" name={name} alt={alt} sizes={sizes} priority={first} fallback={<div className="spe-photo-drawn">{fallback}</div>} />
      {real && caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
