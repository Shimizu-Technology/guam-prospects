import { getPrivateImage } from "../../../lib/privateAssets";
import { useDistributor } from "../context";
import type { SitePhoto } from "../types";

/**
 * A site photo from git-ignored private assets, as a responsive <picture>.
 * Without the assets it renders a tinted texture block of the same size, so the
 * concept still reads as finished.
 */
export function Photo({
  photo,
  sizes = "100vw",
  priority = false,
  className = "",
}: {
  photo: SitePhoto | undefined;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  const { site } = useDistributor();
  const image = photo ? getPrivateImage(site.slug, photo.image) : null;

  if (!photo || !image) {
    return <div className={`photo-fallback ${className}`} aria-hidden="true" />;
  }

  return (
    <picture className={className}>
      {image.srcSets.map((s) => (
        <source key={s.type} type={s.type} srcSet={s.srcSet} sizes={sizes} />
      ))}
      <img
        src={image.src}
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
