import { SitePhoto } from "../../kit/SitePhoto";

/** Flat vector versions of the drawings, for a build without the private image files. */
const plain = import.meta.glob<string>("./traced/*.svg", { eager: true, query: "?url&no-inline", import: "default" });

/** One of our own drawings: the shelf, a featured item in a plain wrapper, or the week in cartons. */
export function Art({
  name,
  mobileName,
  alt = "",
  sizes = "100vw",
  priority,
  className,
}: {
  name: string;
  mobileName?: string;
  alt?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  const wide = plain[`./traced/${name}.svg`];
  const phone = mobileName && plain[`./traced/${mobileName}.svg`];
  return (
    <SitePhoto
      slug="pacific-grocers"
      name={name}
      mobileName={mobileName}
      alt={alt}
      sizes={sizes}
      priority={priority}
      className={className}
      fallback={
        <picture style={{ display: "contents" }}>
          {phone && <source media="(max-width: 699px)" srcSet={phone} />}
          <img src={wide} alt={alt} className={className} />
        </picture>
      }
    />
  );
}
