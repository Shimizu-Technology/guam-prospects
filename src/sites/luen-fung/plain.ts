import type { CatalogItem } from "./sort";

/** What a shorthand mark means. Only the ones the trade reads one way; anything else is left as printed. */
type Gloss = [mark: RegExp, says: string | ((m: RegExpMatchArray) => string), only?: RegExp];

const GLOSSES: Gloss[] = [
  [/\bB\/T\b/, "black tiger", /^SHRIMP/],
  // Head-on shrimp is often counted to the kilo, so those counts are left as printed.
  [/\b(\d+)\/(\d+)\b(?=[^%]*$)/, (m) => `${Number(m[1])}–${Number(m[2])} to a pound`, /^SHRIMP (WHITE |B\/T |IQF |SALAD \(COOKED\) )?\d+\/\d+(?!.*H[-/]O)/],
  [/\bH[-/]ON\b/, "head on", /^SHRIMP/],
  // H/O and S/O could be read two ways. They stay as printed until Luen Fung says.
  [/\bH\/L\b/, "head off", /^SHRIMP/],
  [/\bH\/L\b/, "hinged lid", /^FOAM/],
  [/[-/ ]S[-/]ON\b/, "shell on", /^SHRIMP/],
  [/\bP[&/]D\b/, "peeled and deveined", /^SHRIMP/],
  [/\bT-ON\b/, "tail on", /^SHRIMP/],
  [/\bT-OFF\b/, "tail off", /^SHRIMP/],
  [/^BEEF NZ TAILS/, "oxtail"],
  [/\bNZ\b/, "New Zealand", /^(BEEF|LAMB)/],
  [/\bBL\/SL\b/, "boneless, skinless"],
  [/\bBNLS\b/, "boneless"],
  [/\bSKLS\b/, "skinless"],
  [/\bSKI?N-ON\b|\bSK-ON\b/, "skin on"],
  [/\bS-ON\b/, "skin on", /^FISH/],
  [/\bB(?:\/|-)IN?\b/, "bone in", /^(BEEF|LAMB|PORK|CHICKEN)/],
  [/\bCOM'L\b/, "commercial", /^BEEF/],
  [/\b(\d+(?:\.\d+)?) ?(?:DN|DOWN)\b/, (m) => `${m[1]} lb and under`, /^PORK/],
  [/\b(\d+)-(\d+)# SUCKLING/, (m) => `${m[1]}–${m[2]} lb each`],
  [/\bHD&FT ON\b/, "head and feet on"],
  [/\bHD&FT OFF\b/, "head and feet off"],
  [/\bCKD\b/, "cooked"],
  [/\bUNCKD\b/, "uncooked"],
  [/\bIQF\b/, "individually quick frozen"],
  [/\bIMM?IT(?:ATION)?\b/, "imitation", /^(CRAB|SNOW)/],
  [/\bSQR\b/, "square"],
  [/\bE\/O\b/, "easy open"],
  [/\bW\/ ?MB\b/, "with meatballs"],
  [/\bMW\b/, "microwave", /RAVIOLI|MACARONI|SPAGHETTI|POPCORN/],
  [/\bP\.C\b|\bPC(?= -)/, "single portions", /^(SAUCE|DRESSING|SPICE|SUGAR|CREAMER|KETCHUP|PICKLED|SOY|BUTTER)/],
  [/\bA\.P\./, "all purpose", /^FLOUR/],
  [/\bUNPLD\b/, "unpeeled"],
  [/\bHLVS\b/, "halves"],
  [/\bBLK\b/, "black", /TRASH/],
  [/\bCLR\b/, "clear", /TRASH/],
  [/\b(\d)-COMP\b|\b(\d) COMPT\b/, (m) => `${m[1] ?? m[2]} compartment${(m[1] ?? m[2]) === "1" ? "" : "s"}`],
];

/** The certain shorthand in a line, spelled out. Empty when it already reads plainly. */
export function spellOut(d: string): string {
  const said: string[] = [];
  for (const [mark, says, only] of GLOSSES) {
    if (only && !only.test(d)) continue;
    const m = d.match(mark);
    if (m) said.push(typeof says === "string" ? says : says(m));
  }
  const text = said.join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

const UNITS: Record<string, string> = { LB: "lb", LBS: "lb", OZ: "oz", KG: "kg", KGS: "kg", GM: "g", G: "g", ML: "ml", LTR: "L", GAL: "gal", CT: "count", PCS: "pieces" };

/** "12/1 LB" is twelve one-pound packs, and "4/10 LB" is 40 lb in all. Rolls and films are left alone: "18/2000 FT" is a width and a length. */
export function readPack({ packSize: pack, description }: Pick<CatalogItem, "packSize" | "description">): string {
  // "100/100 CT" on a pan with its lid is pans and lids, not a hundred hundreds.
  if (/\bLID\b.*PAN|PAN\b.*\bLID\b|COMBO/.test(description)) return "";
  const m = pack.toUpperCase().match(/^(\d+)\/(\d+(?:\.\d+)?) ?(LBS?|OZ|KGS?|GM?|ML|LTR|GAL|CT|PCS)$/);
  if (!m?.[1] || !m[2] || !m[3]) return "";
  const size = `${Number(m[2])} ${UNITS[m[3]]}`;
  if (size === "1 count" && m[1] === "1") return "";
  if (m[1] === "1") return size;
  const all = Math.round(Number(m[1]) * Number(m[2]) * 1000) / 1000;
  return `${m[1]} × ${size}${/^(LBS?|KGS?|GAL)$/.test(m[3]) ? ` · ${all} ${UNITS[m[3]]} total` : ""}`;
}

/** How a line is sold. "EA" on a 25 lb bag is the bag, so its price is the price of the pack that's listed. */
const SOLD_BY: Record<string, { says: string; price: string; row?: string }> = {
  CS: { says: "by the case", price: "per case" },
  LB: { says: "by the pound", price: "per pound" },
  BOX: { says: "by the box", price: "per box" },
  DZN: { says: "by the dozen", price: "per dozen" },
  EA: { says: "each (EA)", price: "for the pack listed", row: "each" },
  EACH: { says: "each", price: "for the pack listed" },
};
export const soldBy = (uom: string) => {
  const sold = SOLD_BY[uom] ?? { says: uom, price: "for the pack listed" };
  return { ...sold, row: sold.row ?? sold.says };
};
