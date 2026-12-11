import { useState } from "react";
import { getPrivateLogoUrl } from "../../../lib/privateAssets";
import type { DistributorSiteConfig } from "../types";

export function BrandWordmark({
  site,
  inverted = false,
  compact = false,
}: {
  site: DistributorSiteConfig;
  inverted?: boolean;
  compact?: boolean;
}) {
  const logoUrl = getPrivateLogoUrl(site.slug);
  const [imgFailed, setImgFailed] = useState(false);

  if (logoUrl && !imgFailed) {
    return (
      <img
        src={logoUrl}
        alt={site.businessName}
        className={compact ? "h-8 w-auto max-w-[180px] object-contain" : "h-9 w-auto max-w-[220px] object-contain"}
        onError={() => setImgFailed(true)}
      />
    );
  }

  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <span
        aria-hidden="true"
        className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-sm font-extrabold tracking-tight ${
          inverted
            ? "bg-white text-[var(--dist-navy)]"
            : "bg-[var(--dist-navy)] text-white"
        }`}
      >
        {site.monogram}
        <span
          className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[var(--dist-accent)]"
          style={inverted ? { borderColor: "var(--dist-navy)" } : undefined}
        />
      </span>
      <span className="flex min-w-0 flex-col">
        <span
          className={`truncate text-sm font-bold leading-tight tracking-tight sm:text-base ${
            inverted ? "text-white" : "text-[var(--dist-navy)]"
          }`}
        >
          {site.businessName}
        </span>
        {!compact && (
          <span
            className={`truncate text-[11px] font-medium leading-tight ${
              inverted ? "text-white/75" : "text-[var(--dist-muted)]"
            }`}
          >
            Est. {site.foundedYear} · {site.shortRegion ?? site.regionServed}
          </span>
        )}
      </span>
    </span>
  );
}
