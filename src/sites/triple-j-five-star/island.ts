import { fold } from "../../kit/search";
import { keep, kept } from "./kept";

export type Island = "Guam" | "Saipan";
export const ISLANDS: Island[] = ["Guam", "Saipan"];
const KEY = "five-star-island";

/** The islands and the villages people write instead. Names that are on both, or that mean something else, stay out. */
export const PLACES: Record<Island, string[]> = {
  Guam: "Guam|Tamuning|Dededo|Hagåtña|Agana|Agana Heights|Tumon|Upper Tumon|Yigo|Mangilao|Barrigada|Harmon|Chalan Pago|Ordot|Sinajana|Mongmong|Piti|Hågat|Agat|Santa Rita|Talofofo|Talo’fo’fo’|Inarajan|Inalåhan|Merizo|Malesso|Umatac|Humåtak|Yona".split("|"),
  Saipan: "Saipan|Garapan|Chalan Kanoa|Susupe|San Roque|San Vicente|Kagman|Koblerville|Tanapag|Gualo Rai|Chalan Kiya|As Lito|Marpi|Navy Hill|Capitol Hill|Capital Hill".split("|"),
};

/** The places in some text on the island that isn't picked, when it doesn't name the picked one too. */
export function elsewhere(text: string, island: Island | null): { place: string; island: Island } | null {
  if (!island) return null;
  const said = ` ${fold(text)} `;
  const named = (which: Island) => PLACES[which].find((p) => said.includes(` ${fold(p)} `));
  const other = island === "Guam" ? "Saipan" : "Guam";
  const place = named(other);
  return place && !named(island) ? { place, island: other } : null;
}

/** Nobody is assumed to be on either island. It's asked once, and the last one they tapped is remembered for the visit. */
export function remembered(): Island | null {
  const before = kept(KEY);
  return before === "Guam" || before === "Saipan" ? before : null;
}
export const tapped = (island: Island) => keep(KEY, island);
