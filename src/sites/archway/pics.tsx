import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { SitePhoto } from "../../kit/SitePhoto";
import type { WarmPhoto } from "../../kit/warmPhotos";
import { getPrivateImage } from "../../lib/privateAssets";
import { makerId } from "./ask";
import type { LayerId, Product } from "./data";

/* eslint-disable react-refresh/only-export-components */
const SLUG = "archway";

/** Always the item's own photo. pictures.test.mjs holds what each pack says against its listing. */
const packOf = (id: string) => `pack-${id}`;
const TILE = "60px";

/** A picture shows once it can be drawn whole, tile and all. On a weak signal its place is just open until then. */
function Arrive({ children }: { children: ReactNode }) {
  const at = useRef<HTMLSpanElement>(null);
  const [here, setHere] = useState(false);
  useLayoutEffect(() => {
    const img = at.current?.querySelector("img");
    if (!img) return;
    let on = true;
    const show = () => void (on && img.naturalWidth > 0 && setHere(true));
    const loaded = () => void img.decode().then(show, show);
    if (img.complete && img.naturalWidth > 0) loaded();
    img.addEventListener("load", loaded);
    return () => {
      on = false;
      img.removeEventListener("load", loaded);
    };
  }, []);
  return (
    <span ref={at} className="tbs-arrive" data-here={here || undefined}>
      {children}
    </span>
  );
}

let fits: typeof import("./printed") | undefined;
/** Reads which size, grind or kind they asked for or said no to. It comes with the search, after the page. */
export const hasPictured = () => fits !== undefined;
export const loadPictured = () => import("./printed").then((found) => void (fits = found));

/** The real pack, small, beside its name. An item with no true photo for what they searched is its name alone. */
export const PackPhoto = ({ p, q = "" }: { p: Product; q?: string }) =>
  (q === "" || fits?.pictured(p, q)) && (
    <Arrive>
      <SitePhoto slug={SLUG} name={packOf(p.id)} alt="" sizes={TILE} className="tbs-pack" fallback={null} />
    </Arrive>
  );

export const packsToWarm = (ids: string[]): WarmPhoto[] => ids.map((id) => ({ name: packOf(id), sizes: TILE }));

const bottleOf = (id: string) => `bottle-${id}`;
export const hasBottles = (ids: string[]) => ids.some((id) => getPrivateImage(SLUG, bottleOf(id)) !== null);
/** One bottle or jug on the shelf. The pictures are cut to one scale, so the heights in the CSS keep them true to each other. */
export const BottlePhoto = ({ id }: { id: string }) => (
  <Arrive>
    <SitePhoto slug={SLUG} name={bottleOf(id)} alt="" sizes={id.endsWith("sauce") ? "116px" : "80px"} fallback={null} />
  </Arrive>
);

const STANDS: Record<LayerId, string> = { frappe: "(min-width: 700px) 124px, 94px", coffee: "(min-width: 700px) 100px, 62px", tea: "(min-width: 700px) 210px, 118px", smoothie: "(min-width: 700px) 84px, 52px", syrup: "(min-width: 700px) 50px, 32px" };
/** One listed product standing on its layer's heading. */
export const StandPhoto = ({ layer }: { layer: LayerId }) => (
  <Arrive>
    <SitePhoto slug={SLUG} name={`stand-${layer}`} alt="" sizes={STANDS[layer]} className="tbs-list-pack" fallback={null} />
  </Arrive>
);

/** A maker's own logo, or its name in type. Whatever holds it says the name once. */
export const MakerLogo = ({ name }: { name: string }) => (
  <SitePhoto slug={SLUG} name={`logo-${makerId(name)}`} alt={name} sizes="160px" className="tbs-logo" style={{ "--ink": ink(name) } as React.CSSProperties} fallback={<strong>{name}</strong>} />
);
/** How wide it is for its area, so a long logo and a square one get the same ink. */
function ink(name: string): number {
  const logo = getPrivateImage(SLUG, `logo-${makerId(name)}`);
  return logo ? Math.round(Math.sqrt(logo.width / logo.height) * 100) / 100 : 1;
}
