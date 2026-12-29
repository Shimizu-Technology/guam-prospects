import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { SitePhoto } from "../../kit/SitePhoto";
import { getPrivateImage } from "../../lib/privateAssets";
import { nameOf, PUBLISHED_ITEMS, type PublishedItem } from "./data";
import { packSizes, packStyle } from "./sizes";

const SLUG = "pacific-grocers";

/** True once the picture inside is on the phone. It stays true, so a picture never gives way to its stand-in again. */
function useArrived<T extends HTMLElement>(name: string) {
  const box = useRef<T>(null);
  const [arrived, setArrived] = useState(false);
  useLayoutEffect(() => {
    const img = box.current?.querySelector("img");
    if (!img) return;
    const look = () => img.naturalWidth > 0 && setArrived(true);
    if (img.complete) look();
    img.addEventListener("load", look);
    return () => img.removeEventListener("load", look);
  }, [name]);
  return [box, arrived] as const;
}

/**
 * One real package at its real size. Until its photo is here, and in a build without the photos, a plain carton of the
 * same size stands in its place with the name on it, so there's never a hole in the shelf.
 */
export function Pack({ id, priority, className = "" }: { id: string; priority?: boolean; className?: string }) {
  const [box, arrived] = useArrived<HTMLSpanElement>(id);
  const item = PUBLISHED_ITEMS.find((each) => each.id === id);
  return (
    <span ref={box} className={`pg-pack ${className}`} data-here={arrived} style={packStyle(id)}>
      {!arrived && (
        <span className="pg-plain" aria-hidden="true">
          {item && (item.brand === "AriZona" ? item.short : nameOf(item))}
        </span>
      )}
      <SitePhoto slug={SLUG} name={`pack-${id}`} sizes={packSizes(id)} priority={priority} alt="" />
    </span>
  );
}

export function Stack({ ids, priority, className = "", style }: { ids: readonly string[]; priority?: boolean; className?: string; style?: CSSProperties }) {
  return (
    <span className={`pg-stack ${className}`} style={style}>
      {ids.map((id, i) => (
        <Pack key={i} id={id} priority={priority} />
      ))}
    </span>
  );
}

const MARK: Record<PublishedItem["brand"], string> = { Armour: "(max-width: 699px) 62vw, 380px", AriZona: "(max-width: 699px) 52vw, 340px", Clorox: "(max-width: 699px) 32vw, 220px" };
export const brandMark = (brand: PublishedItem["brand"]) => ({ name: `brand-${brand.toLowerCase()}`, sizes: MARK[brand] });

/** The brand's own logo, and its name in our type until that arrives. */
export function BrandMark({ brand }: { brand: PublishedItem["brand"] }) {
  const { name, sizes } = brandMark(brand);
  const [box, arrived] = useArrived<HTMLSpanElement>(name);
  const there = getPrivateImage(SLUG, name) !== null;
  return (
    <span ref={box} className="pg-mark" data-brand={brand} data-here={arrived} data-type={!there}>
      {!arrived && <span aria-hidden={there}>{brand}</span>}
      <SitePhoto slug={SLUG} name={name} sizes={sizes} alt={brand} />
    </span>
  );
}
