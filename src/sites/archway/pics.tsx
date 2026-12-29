import { SitePhoto } from "../../kit/SitePhoto";
import type { WarmPhoto } from "../../kit/warmPhotos";
import { getPrivateImage } from "../../lib/privateAssets";
import { makerId } from "./ask";
import type { LayerId, Product } from "./data";

/* eslint-disable react-refresh/only-export-components */
const SLUG = "archway";

/** One box, listed in more than one size. */
const SAME: Record<string, string> = {
  "shangri-la-tropical-passion-iced-tea-1-gallon-box-of-20": "shangri-la-tropical-passion-iced-tea-3-gallon-box-of-20",
  "shangri-la-natural-black-iced-tea-1-5-gallon-box-of-20": "shangri-la-natural-black-iced-tea-3-gallon-box-of-20",
  "plain-black-pekoe-tea-1-gallon": "tropical-green-iced-tea-1-gallon-box-of-50",
};
const packOf = (id: string) => `pack-${SAME[id] ?? id}`;
const TILE = "60px";

/** The real pack, small, beside its name. An item with no true photo is its name alone. */
export const PackPhoto = ({ p }: { p: Product }) => (
  <SitePhoto slug={SLUG} name={packOf(p.id)} alt="" sizes={TILE} className="tbs-pack" fallback={null} />
);

export const packsToWarm = (ids: string[]): WarmPhoto[] => ids.map((id) => ({ name: packOf(id), sizes: TILE }));

const bottleOf = (id: string) => `bottle-${id}`;
export const hasBottles = (ids: string[]) => ids.some((id) => getPrivateImage(SLUG, bottleOf(id)) !== null);
/** One bottle or jug on the shelf. The pictures are cut to one scale, so the heights in the CSS keep them true to each other. */
export const BottlePhoto = ({ id }: { id: string }) => <SitePhoto slug={SLUG} name={bottleOf(id)} alt="" sizes={id.endsWith("sauce") ? "116px" : "80px"} fallback={null} />;

const STANDS: Record<LayerId, string> = { frappe: "(min-width: 700px) 124px, 82px", coffee: "(min-width: 700px) 100px, 62px", tea: "(min-width: 700px) 210px, 118px", smoothie: "(min-width: 700px) 84px, 52px", syrup: "(min-width: 700px) 50px, 32px" };
/** One listed product standing on its layer's heading. */
export const StandPhoto = ({ layer }: { layer: LayerId }) => (
  <SitePhoto slug={SLUG} name={`stand-${layer}`} alt="" sizes={STANDS[layer]} className="tbs-list-pack" fallback={null} />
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
