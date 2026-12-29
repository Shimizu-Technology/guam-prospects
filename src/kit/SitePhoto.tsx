import { type CSSProperties } from "react";
import { getPrivateImage } from "../lib/privateAssets";
import { useInPlace } from "./useInPlace";

/** `display: contents` on the picture would otherwise make each source a grid or flex item. */
const hidden: CSSProperties = { display: "none" };

/**
 * A business photo or logo from git-ignored private assets, as a responsive <picture>.
 * `fallback` is what CI, fresh clones and any build without the photos show in its place.
 */
export function SitePhoto({
  slug,
  name,
  mobileName,
  alt,
  sizes = "100vw",
  priority = false,
  className,
  style,
  fallback = null,
}: {
  slug: string;
  name: string;
  /** A separate crop for screens under 700px. */
  mobileName?: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
  style?: CSSProperties;
  fallback?: React.ReactNode;
}) {
  const image = getPrivateImage(slug, name);
  const img = useInPlace(image?.src);
  if (!image) return <>{fallback}</>;
  const mobile = getPrivateImage(slug, mobileName);
  return (
    <picture style={{ display: "contents" }}>
      {mobile?.srcSets.map((s) => (
        <source key={`m-${s.type}`} style={hidden} media="(max-width: 699px)" type={s.type} srcSet={s.srcSet} sizes="100vw" />
      ))}
      {image.srcSets.map((s) => (
        <source key={s.type} style={hidden} type={s.type} srcSet={s.srcSet} sizes={sizes} />
      ))}
      <img
        ref={img}
        alt={alt}
        width={image.width}
        height={image.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding={priority ? "sync" : "async"}
        className={className}
        style={style}
      />
    </picture>
  );
}
