import { getPrivateImage } from "../../../lib/privateAssets";
import type { DistributorSiteConfig } from "../types";

/** Rendered height: 26px on phones, 30px from 640px. */
const HEIGHT = 30;
const HEIGHT_PHONE = 26;

/** `sizes` from the lockup's own aspect ratio, so a wide lockup gets a sharp enough file. */
function lockupSizes(image: { width: number; height: number }): string {
  const ratio = image.width / image.height;
  return `(min-width: 640px) ${Math.round(ratio * HEIGHT)}px, ${Math.round(ratio * HEIGHT_PHONE)}px`;
}

/**
 * The business's own lockup when its private assets are present (light grounds),
 * otherwise a text wordmark in the display face.
 */
export function BrandWordmark({
  site,
  onDark = false,
}: {
  site: DistributorSiteConfig;
  onDark?: boolean;
}) {
  const wordmark = onDark ? null : getPrivateImage(site.slug, site.imagery.wordmark);
  const darkLockup = onDark ? getPrivateImage(site.slug, site.imagery.wordmarkOnDark) : null;
  const mark = getPrivateImage(site.slug, site.imagery.mark);

  if (darkLockup) {
    return (
      <img
        src={darkLockup.src}
        srcSet={darkLockup.srcSets[0]?.srcSet}
        sizes={lockupSizes(darkLockup)}
        alt={site.businessName}
        width={Math.round((darkLockup.width / darkLockup.height) * HEIGHT)}
        height={HEIGHT}
        className="block h-[26px] w-auto sm:h-[30px]"
      />
    );
  }

  if (wordmark) {
    return (
      <img
        src={wordmark.src}
        srcSet={wordmark.srcSets[0]?.srcSet}
        sizes={lockupSizes(wordmark)}
        alt={site.businessName}
        width={Math.round((wordmark.width / wordmark.height) * HEIGHT)}
        height={HEIGHT}
        className="block h-[26px] w-auto sm:h-[30px]"
      />
    );
  }

  return (
    <span className="flex min-w-0 items-center gap-2.5">
      {mark ? (
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] ${onDark ? "bg-white" : ""}`}
          aria-hidden="true"
        >
          <img src={mark.src} srcSet={mark.srcSets[0]?.srcSet} sizes="28px" alt="" width={28} height={31} loading="lazy" decoding="async" className="h-[28px] w-auto" />
        </span>
      ) : (
        <span
          aria-hidden="true"
          className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[3px] font-display text-lg font-extrabold ${
            onDark ? "bg-white text-brand" : "bg-brand text-white"
          }`}
        >
          {site.monogram}
          <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-accent" />
        </span>
      )}
      <span className="flex min-w-0 flex-col leading-none">
        <span className={`display truncate text-[1.35rem] ${onDark ? "text-white" : "text-brand"}`}>
          {site.shortName}
        </span>
        <span className={`eyebrow mt-1 truncate text-[10px] ${onDark ? "text-white/70" : "hidden text-ink-2 sm:block"}`}>
          {site.copy.wordmarkSub}
        </span>
      </span>
    </span>
  );
}
