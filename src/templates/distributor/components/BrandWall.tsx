import { Link } from "react-router";
import { getPrivateImage } from "../../../lib/privateAssets";
import { useDistributor } from "../context";

/**
 * The distributor's own "top selling brands" logos on a bright band, each opening the
 * catalog filtered to that brand. Without the logo files it falls back to type.
 */
export function BrandWall() {
  const { site, basePath } = useDistributor();
  if (site.brandWall.length === 0) return null;

  return (
    <ul className="grid grid-cols-3 border-l border-t border-line md:grid-cols-6" aria-label="Brands">
      {site.brandWall.map((brand) => {
        const logo = getPrivateImage(site.slug, brand.image);
        const face = logo ? (
          <img
            src={logo.src}
            alt={brand.name}
            width={logo.width}
            height={logo.height}
            loading="lazy"
            decoding="async"
            className="max-h-[52px] w-auto max-w-[78%] object-contain mix-blend-multiply sm:max-h-[60px]"
          />
        ) : (
          <span className="display text-center text-[1.15rem] text-ink">{brand.name}</span>
        );
        const cell = "flex h-[92px] items-center justify-center border-b border-r border-line px-2 sm:h-[112px]";
        return (
          <li key={brand.name} className="min-w-0">
            {brand.query ? (
              <Link
                to={`${basePath}/catalog?q=${encodeURIComponent(brand.query)}`}
                className={`${cell} pressable hover:bg-paper`}
                aria-label={`${brand.name}: see catalog lines`}
              >
                {face}
              </Link>
            ) : (
              <div className={cell}>{face}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
