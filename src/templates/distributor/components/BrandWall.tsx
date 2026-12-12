import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import { getPrivateImage } from "../../../lib/privateAssets";
import { useDistributor } from "../context";

/**
 * The distributor's own "top selling brands" logos on a bright band, each opening the
 * catalog filtered to that brand. Brands the catalog doesn't list by name sit on the
 * paper ground, muted and not tappable. Without the logo files it falls back to type.
 */
export function BrandWall() {
  const { site, basePath } = useDistributor();
  if (site.brandWall.length === 0) return null;

  return (
    <ul className="grid grid-cols-3 border-l border-t border-line md:grid-cols-6" aria-label="Brands">
      {site.brandWall.map((brand) => {
        const logo = getPrivateImage(site.slug, brand.image);
        const linked = Boolean(brand.query);
        const face = logo ? (
          <img
            src={logo.src}
            alt={brand.name}
            width={logo.width}
            height={logo.height}
            loading="lazy"
            decoding="async"
            className={`w-auto max-w-[78%] object-contain mix-blend-multiply ${linked ? "max-h-[52px] sm:max-h-[60px]" : "max-h-[34px] opacity-55 grayscale sm:max-h-[42px]"}`}
          />
        ) : (
          <span className={`display text-center text-[1.15rem] ${linked ? "text-ink" : "text-ink-2"}`}>{brand.name}</span>
        );
        const cell = "relative flex h-[92px] items-center justify-center border-b border-r border-line px-2 sm:h-[112px]";
        return (
          <li key={brand.name} className="min-w-0">
            {brand.query ? (
              <Link
                to={`${basePath}/catalog?q=${encodeURIComponent(brand.query)}`}
                className={`${cell} pressable hover:bg-paper`}
                aria-label={`${brand.name}: see catalog lines`}
              >
                {face}
                <ArrowUpRight className="absolute right-2 top-2 h-3.5 w-3.5 text-ink-2" aria-hidden="true" />
              </Link>
            ) : (
              <div className={`${cell} flex-col gap-2 bg-paper-2/60`}>
                {face}
                <span className="text-center font-mono text-[10px] font-medium uppercase tracking-[0.1em] text-ink-2">
                  Ask the desk
                </span>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
