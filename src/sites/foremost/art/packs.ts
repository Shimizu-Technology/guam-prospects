import { getPrivateImage } from "../../../lib/privateAssets";
import { SLUG } from "../places";

/** Heights in inches, so a can stands beside a bottle as it does on a shelf. */
const CAN = 4.83;
/**
 * The drinks whose list says exactly which container, with the brand's own photo of that container.
 * Powerade Mountain Blast has none: the bottle on sale now says "Mountain Berry Blast".
 * Nor has Dasani: the brand's photo says "Purified Water", and the order on record was for spring water.
 */
export const PACKS: Record<string, { photo: string; tall: number }> = {
  "coke-cans": { photo: "pack-coke", tall: CAN },
  "diet-coke-cans": { photo: "pack-diet-coke", tall: CAN },
  "sprite-cans": { photo: "pack-sprite", tall: CAN },
  "fanta-orange-cans": { photo: "pack-fanta-orange", tall: CAN },
  "fanta-strawberry-cans": { photo: "pack-fanta-strawberry", tall: CAN },
  "barqs-cans": { photo: "pack-barqs", tall: CAN },
  "powerade-punch-bottles": { photo: "pack-powerade-punch", tall: 8.2 },
};
/** All of them or none: a build without the photos lists every name in type instead. */
const ready = Object.values(PACKS).every((p) => getPrivateImage(SLUG, p.photo));
export const hasPack = (id: string) => ready && id in PACKS;
export const PACK_PHOTOS = Object.values(PACKS).map(({ photo: name }) => ({ name, sizes: "120px" }));
