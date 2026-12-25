import { lazy, Suspense } from "react";
import { SitePhoto } from "../../../kit/SitePhoto";
import site from "../site.json";
import type { SceneName } from "./groupScenes";

const FlatStill = lazy(() => import("./Flat").then((m) => ({ default: m.FlatStill })));

/** One of the bread pictures. A build without the picture files gets a plain drawing of the same thing. */
export function Still({ image, phone, flat, label, sizes, priority, className }: { image: string; phone?: string; flat: SceneName; label: string; sizes: string; priority?: boolean; className?: string }) {
  return (
    <div className={`ab-still ${className ?? ""}`} role="img" aria-label={label}>
      <SitePhoto
        slug={site.slug}
        name={image}
        mobileName={phone}
        alt=""
        sizes={sizes}
        priority={priority}
        fallback={
          <Suspense fallback={null}>
            <FlatStill name={flat} />
          </Suspense>
        }
      />
    </div>
  );
}
