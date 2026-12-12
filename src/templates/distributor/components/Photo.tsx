import { useEffect, useRef, useState, type CSSProperties } from "react";
import { getPrivateImage } from "../../../lib/privateAssets";
import { useDistributor } from "../context";
import type { SitePhoto } from "../types";

/** Where a `media`-limited photo doesn't show, the <img> falls back to this and fetches nothing. */
const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/**
 * A site photo from git-ignored private assets, as a responsive <picture>.
 * Without the assets it renders a tinted texture block of the same size, so the
 * concept still reads as finished.
 */
export function Photo({
  photo,
  sizes = "100vw",
  priority = false,
  defer = false,
  className = "",
}: {
  photo: SitePhoto | undefined;
  sizes?: string;
  priority?: boolean;
  /**
   * Hold the request until the photo is within 400px of the viewport. Native lazy loading
   * starts far below the fold, so on a phone these bytes would compete with the hero.
   */
  defer?: boolean;
  className?: string;
}) {
  const { site } = useDistributor();
  const image = photo ? getPrivateImage(site.slug, photo.image) : null;
  const holdRef = useRef<HTMLDivElement | null>(null);
  const [near, setNear] = useState(!defer);

  useEffect(() => {
    if (near) return;
    const el = holdRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [near]);

  if (!photo || !image) {
    return <div className={`photo-fallback ${className}`} aria-hidden="true" />;
  }

  if (!near) {
    return (
      <div
        ref={holdRef}
        role="img"
        aria-label={photo.alt}
        className={className}
        style={{
          backgroundImage: image.placeholder ? `url("${image.placeholder}")` : undefined,
          backgroundSize: "cover",
          backgroundPosition: photo.position ?? "50% 50%",
        }}
      />
    );
  }

  // A separate phone crop: its own sources below 700px, its own focal point and placeholder.
  const mobile = photo.mobileImage ? getPrivateImage(site.slug, photo.mobileImage) : null;
  if (mobile) {
    const vars = {
      "--pos": photo.position ?? "50% 50%",
      "--pos-m": photo.mobilePosition ?? "50% 50%",
      "--ph": image.placeholder ? `url("${image.placeholder}")` : "none",
      "--ph-m": mobile.placeholder ? `url("${mobile.placeholder}")` : "none",
    } as CSSProperties;
    return (
      <picture className={className}>
        {mobile.srcSets.map((s) => (
          <source key={`m-${s.type}`} media="(max-width: 699px)" type={s.type} srcSet={s.srcSet} sizes="100vw" />
        ))}
        {image.srcSets.map((s) => (
          <source key={s.type} media="(min-width: 700px)" type={s.type} srcSet={s.srcSet} sizes={sizes} />
        ))}
        <img
          src={image.src}
          alt={photo.alt}
          width={image.width}
          height={image.height}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding={priority ? "sync" : "async"}
          className="photo-art h-full w-full object-cover"
          style={vars}
        />
      </picture>
    );
  }

  return (
    <picture className={className}>
      {image.srcSets.map((s) => (
        <source key={s.type} media={photo.media} type={s.type} srcSet={s.srcSet} sizes={sizes} />
      ))}
      <img
        src={photo.media ? BLANK : image.src}
        alt={photo.alt}
        width={image.width}
        height={image.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding={priority ? "sync" : "async"}
        className="h-full w-full object-cover"
        style={{
          objectPosition: photo.position ?? "50% 50%",
          backgroundImage: image.placeholder ? `url("${image.placeholder}")` : undefined,
          backgroundSize: "cover",
          backgroundPosition: photo.position ?? "50% 50%",
        }}
      />
    </picture>
  );
}
