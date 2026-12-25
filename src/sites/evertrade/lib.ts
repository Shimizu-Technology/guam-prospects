import { createContext, useContext } from "react";
import { searchItems } from "../../kit/search";
import data from "./data/items.json";
import { ASK_WHICH, BY_NAME, covers, NO_LID, RIMS, thing } from "./fit";
import site from "./site.json";

export const BASE = "/evertrade";
export const CONTACT = { ...site.contact, tel: `tel:${site.contact.phone}`, mail: `mailto:${site.contact.email}` };

export interface Item {
  id: number;
  group: string;
  title: string;
  size?: string;
  pack?: string;
  detail?: string;
  codes?: [label: string, code: string][];
  tags?: string[];
}

export const GROUPS = data.groups;

/** Same thing in different sizes sits together, smallest first. Trash bags go by gallons alone. */
export const ITEMS = (() => {
  const all = data.items as unknown as Item[];
  const place = new Map<string, number>();
  all.forEach((one, i) => {
    const family = one.group + one.title;
    if (!place.has(family)) place.set(family, i);
  });
  const amount = (one: Item) => {
    const [, whole, part] = /^(\d*\.?\d*)([½⅓⅔¼¾⅙⅜⅞])?/.exec(one.size ?? "") ?? [];
    return Number(whole || 0) + (part ? { "½": 1 / 2, "⅓": 1 / 3, "⅔": 2 / 3, "¼": 1 / 4, "¾": 3 / 4, "⅙": 1 / 6, "⅜": 3 / 8, "⅞": 7 / 8 }[part]! : 0);
  };
  const rank = (one: Item) => (one.group === "bags" ? 0 : (place.get(one.group + one.title) ?? 0));
  // Of two bags at the same gallons, the one with dimensions comes first.
  const vague = (one: Item) => Number(one.group === "bags" && !one.detail);
  return [...all].sort((a, b) => rank(a) - rank(b) || amount(a) - amount(b) || vague(a) - vague(b));
})();
const BY_ID = new Map(ITEMS.map((item) => [item.id, item]));

export function item(id: number): Item {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`No item ${id}`);
  return found;
}

/** The code of an item that has only one. */
export const codeOf = (id: number) => item(id).codes?.[0]?.[1] ?? "";

/** What one question is about. */
export interface Subject {
  name: string;
  rows: [string, string][];
  question?: string;
  /** An item with many codes asks which one first. The likeliest are listed first. */
  pick?: { kind: "sizes" | "colors"; of: { label: string; code: string; subject: Subject }[] };
}

/** "12–14 oz" and "98 mm" stay whole at the end of a line. For plain text, like a sheet's title. */
export const glue = (text: string) => text.replace(/(\d)–(?=\d)/g, "$1\u2060–\u2060").replace(/(\d) (?=(?:oz|mm|gal|in)\b)/g, "$1\u00a0");

export const codeText = (codes: Item["codes"] = []) => codes.map(([label, code]) => (label ? `${label}: ${code}` : code)).join(", ");

const lower = (text: string) => (/^(PVC|T-shirt|Fold|Philippine)/.test(text) ? text : text.charAt(0).toLowerCase() + text.slice(1));

/** "16 oz clear plastic cup", but never the same size or the same word twice. */
export function nameOf(one: Item, size = one.size): string {
  const said = one.title.toLowerCase();
  // Glass names are names: Old Fashioned, Super Mug.
  const name = one.group === "glass" ? one.title : lower(one.title);
  const plain = size && size.length < 14 && !size.includes(",") && !size.includes("overall") && !/^(full|half|2\/3|[½])/i.test(size) && !` ${said} `.includes(size.length < 4 ? ` ${size.toLowerCase()} ` : size.toLowerCase().replace(/ (tall|oz)$/, ""));
  return plain ? `${size} ${name}` : name;
}

/** A pack the list prints without saying what it means, like "1612/4". */
const unclear = (one: Item) => /^(.+)\. Ask about the case pack\.$/.exec(one.pack ?? "")?.[1];

const PRICE = "What does it cost, and do you have it now?";

/** A bag the list gives gallons for, but no dimensions. The code of one matches a much smaller bag. */
export const bagGap = (one: Item) => (one.group !== "bags" || one.detail ? "" : one.id === 104 ? "Dimensions not listed. Code matches a 24 × 24″ bag. Ask." : "Dimensions not listed. Ask.");

const and = (words: string[]) => words.join(" and ");
/** Lids whose fit the list leaves open. The question starts there. */
const FIT = new Map<number, string>([
  ...RIMS.flatMap((rim) =>
    rim.lids.flatMap((lid) => {
      const open = lid.noRim ? rim.cups : rim.cups.filter((cup) => !covers(lid, cup));
      return open.length ? lid.ids.map((id) => [id, `Does ${codeOf(id)} fit the ${and(open.map((cup) => `${cup.size} ${thing(rim)}, ${codeOf(cup.id)}`))}? ${PRICE}`] as const) : [];
    }),
  ),
  ...BY_NAME.flatMap((set) => set.pairs.filter((pair) => pair.note?.includes("Ask to be sure")).map((pair) => [pair.lids[0]!, `Does ${codeOf(pair.lids[0]!)} fit the ${item(pair.cups[0]!).size} container, ${codeOf(pair.cups[0]!)}? ${PRICE}`] as const)),
  ...ASK_WHICH.flatMap((set) => set.lids.map((id) => [id, `Which of your containers does ${codeOf(id)} fit? ${PRICE}`] as const)),
]);

/** Where the list leaves something open, the question asks that first. */
function questionOf(one: Item): string | undefined {
  const odd = unclear(one);
  if (odd) return `The list says ${odd}. How many come in a case? ${PRICE}`;
  if (one.id === 104) return `Is ${codeOf(104)} a 55 gallon bag? The code matches your 24 × 24″ one. What are its dimensions?`;
  if (bagGap(one)) return `What are the dimensions of ${codeOf(one.id)}? ${PRICE}`;
  return FIT.get(one.id);
}

export function subjectOf(one: Item, size = one.size): Subject {
  const rows: [string, string][] = [["Item", one.title]];
  const odd = unclear(one);
  const codes = one.codes ?? [];
  const kind = kindOf(one);
  if (size && (codes.length < 2 || kind === "colors")) rows.push(["Size", size]);
  if (codes.length > 1) rows.push(["Comes in", `${codes.length} ${kind}`]);
  if (one.pack) rows.push(["Sold as", odd ? `${odd}, as listed` : one.pack]);
  if (codes.length === 1) rows.push(["Code", codeText(codes)]);
  if (one.detail) rows.push(["Listed note", one.detail]);
  if (codes.length < 2) return { name: nameOf(one, size), rows, question: questionOf(one) };
  return { name: nameOf(one, size), rows, question: `Which ${kind} do you have now, and what do they cost?`, pick: { kind, of: codes.map(([label, code]) => ({ label, code, subject: variantOf(one, label, code) })) } };
}

/** What sets the codes of one item apart. */
const kindOf = (one: Item) => (/^(White|Black|Red|Blue|Green|Yellow|Tan|Beige|Clear)\b/.test(one.codes?.[0]?.[0] ?? "") ? "colors" : "sizes");

/** One size or color of an item that has several codes. */
export function variantOf(one: Item, label: string, code: string): Subject {
  const known = one.title.toLowerCase().includes(label.toLowerCase());
  const color = kindOf(one) === "colors";
  const name = color ? nameOf(one) : lower(one.title);
  const rows: [string, string][] = [["Item", one.title], [color ? "Color" : "Size", label], ["Code", code]];
  if (color && one.size) rows.splice(1, 0, ["Size", one.size]);
  if (one.pack) rows.splice(-1, 0, ["Sold as", one.pack]);
  return { name: known ? name : `${name}, ${/^[A-Z][a-z]/.test(label) ? lower(label) : label}`, rows };
}

/** What a row says about an item besides its name. The rest waits in the question. */
const TOLD = /(^|\. )(Lids sold separately|Compostable bagasse|Ice cream disher)/g;
export const noteOf = (one: Item) => one.detail?.replace(TOLD, "").replace(/^(For .*oz) plastic cups$/, "$1 cups").trim() ?? "";
/** The size stands beside a lid's name in a row, so the name leaves it out. */
export const rowName = (one: Item) => (one.group === "lids" ? one.title.replace(/ for \d.*? oz (?!and )/, " for ") : one.title);
/** The case pack without its sleeves: "1,000 per case". */
export const packOf = (one: Item) => (one.pack ?? "").replace(/ \(.*\)/, "").replace(/^(\d+) (?:packs|boxes) of (\d+)/, "$1 × $2");

export const AskContext = createContext<(subject: Subject) => void>(() => {});
export const useAsk = () => useContext(AskContext);

/* ---------- Search ---------- */

const FRACTIONS: Record<string, [plain: string, word: string]> = {
  "½": ["1/2", "half"],
  "⅓": ["1/3", "third"],
  "⅔": ["2/3", ""],
  "¼": ["1/4", "quarter"],
  "¾": ["3/4", ""],
  "⅙": ["1/6", "sixth"],
  "⅑": ["1/9", "ninth"],
  "⅜": ["3/8", ""],
  "⅞": ["7/8", ""],
};
const DECIMALS: Record<string, string> = { "½": ".5", "¼": ".25", "¾": ".75" };

/** Sizes as they are typed: 9″ × 9″ is 9x9, 12–24 oz is 12 oz and 24 oz, 5½ is 5 1/2 and 5.5. */
function typed(text: string): string {
  const spread = text.replace(/((?:\d+(?:, |–| and |, and ))+)(\d+) (oz|gal|mm)/g, (whole, first: string, last: string, unit: string) =>
    [whole, ...first.match(/\d+/g)!, last].join(` ${unit} `),
  );
  const decimals = [...spread.matchAll(/(\d+)([½¼¾])( oz)?/g)].map(([, n, f, unit = ""]) => `${n}${DECIMALS[f!]}${unit}`);
  return `${spread.replace(/(\d?)([½⅓⅔¼¾⅙⅑⅜⅞])/g, (_, n: string, f: string) => (n ? `${n} ${FRACTIONS[f]![0]}` : FRACTIONS[f]!.join(" ")))} ${decimals.join(" ")}`
    .replace(/[″"]/g, "")
    .replace(/\s*×\s*/g, "x");
}

/** Other names a kitchen uses for the same thing. */
const ALSO: [RegExp, string][] = [
  [/^Paper cup.*(80|90) mm rim/, "coffee cup hot cup to go cup"],
  [/^Clear plastic cup/, "cold cup party cup solo cup"],
  [/^Squat plastic cup/, "party cup solo cup"],
  [/^Sipper dome lid/, "coffee lid coffee cup lid hot cup lid"],
  [/^Portion cup/, "sauce cup ramekin souffle cup condiment cup dipping cup finadene cup"],
  [/^Lid for .*portion cup/, "sauce cup lid ramekin lid souffle cup lid"],
  [/^Toilet tissue|^Jumbo toilet tissue/, "toilet paper bathroom tissue bath tissue tp"],
  [/paper towel/i, "hand towel papertowel"],
  [/^Hair net/, "hairnet"],
  [/^Bouffant cap/, "hair cover"],
  [/^Trash bag/, "trashbag garbage bag rubbish bag can liner bin liner drum liner"],
  [/^PVC film wrap/, "plastic wrap cling wrap cling film food wrap saran wrap"],
  [/^Meat film wrap/, "plastic wrap cling wrap saran wrap"],
  [/^Pallet stretch wrap/, "shrink wrap stretch film"],
  [/^Aluminum foil/, "tin foil tinfoil"],
  [/^Aluminum (pan|oval|rectangle)/, "foil pan catering pan disposable pan"],
  [/^Aluminum pan, full/, "full size"],
  [/^Aluminum rectangle/, "two thirds"],
  [/^Aluminum pan, half/, "half size 1/2"],
  [/^Parchment/, "baking paper baking sheet liner"],
  [/^Steam table pan/, "hotel pan steam pan chafing pan insert pan half pan third pan quarter pan sixth pan ninth pan full pan 1/2 1/3 1/4 1/6 1/9 stainless"],
  [/^Disher/, "ice cream scoop scooper food scoop handle"],
  [/^Food portioner/, "spoodle portion spoon"],
  [/^(Super Mug|Mug|Maxim mug)/, "beer mug beer glass"],
  [/^(Pint|Flare pilsner)/, "beer glass"],
  [/^Cocktail glass/, "martini glass"],
  [/^(Wine|Tall wine)/, "wine glass"],
  [/^Champagne|^Flute/, "champagne glass"],
  [/^Tequila shooter|^Tall whiskey/, "shot glass"],
  [/^Frying pan/, "skillet fry pan"],
  [/^Cutting board/, "chopping board"],
  [/^Hinged container/, "clamshell to go box togo box takeout box take out box sandwich box burger box"],
  [/^Hinged container.*3 compartments/, "plate lunch box bento box"],
  [/^Hinged container, bagasse/, "biodegradable box compostable box"],
  [/^Gourmet food container|^Microwavable round/, "deli container deli cup deli tub"],
  [/^Colossal straw/, "boba straw smoothie straw bubble tea straw wide straw"],
  [/^Beverage napkin/, "cocktail napkin bar napkin"],
  [/tambo broom/, "walis tambo soft broom"],
  [/^Coconut stick broom/, "walis tingting"],
  [/^Stainless steel (sponge|scrubber)/, "steel wool"],
  [/^Fold-To-Go/, "takeout box take out box"],
  [/ontainer and lid/, "to go container togo container takeout container meal prep"],
  [/food (container|bowl)/, "soup container soup bowl to go noodle saimin ramen container"],
  [/^Hinged container, clear|^Gourmet food container|^Microwavable/, "salad container salad box"],
  [/^Cutlery kit/, "utensil set cutlery set"],
  [/^Plastic (fork|spoon|knife|spork)|^Wooden (fork|spoon)/, "disposable cutlery utensil"],
  [/^Housekeeping gloves/, "rubber gloves cleaning gloves"],
  [/[Ss]crub|[Ss]couring|sponge/, "scrubber sponge scrub pad"],
  [/^T-shirt bag/, "tshirt bag plastic bag shopping bag grocery bag"],
  [/paper bag/, "lunch bag"],
  [/[Ss]tirrer|stir straw/, "coffee stirrer"],
  [/^Pleated chef hat|^Cook's hat/, "chef hat"],
  [/^(Flat lid|Straw-less|Dome lid)(?!.*gourmet)/, "cold cup lid plastic cup lid"],
  [/^Foam plate/, "styrofoam plate"],
  [/^Microwavable round/, "microwavable bowl"],
  [/^Aluminum pan cover/, "foil pan lid"],
  [/^Butcher sharpening steel/, "knife sharpener honing steel"],
  [/^Poly food/, "plastic gloves food service gloves food prep gloves disposable gloves"],
  [/^(Vinyl|Blue vinyl|Latex|Nitrile)/, "disposable gloves food service gloves"],
  [/^Moist towelette/, "wet wipes hand wipe"],
  [/^Griddle|^Grill brick/, "griddle cleaner grill cleaner"],
  [/^Cocktail shaker/, "bar shaker martini shaker"],
  [/^Pitcher/, "water pitcher water jug"],
  [/^(Beverage glass|Hi-Ball|Collins)/, "water glass drinking glass"],
  [/^Tumbler/, "plastic cup water cup"],
  [/^Cocktail parasols/, "umbrella pick drink umbrella"],
  [/^Pocket test|^Digital thermometer/, "food thermometer meat thermometer probe thermometer"],
  [/fry thermometer/, "fryer thermometer"],
];
const BY_GROUP: Record<string, string> = { glass: "glass glasses glassware libbey", flatware: "silverware flatware cutlery" };

/** Every size of cup a lid is listed for, so "16 oz lid" finds the 98 mm lid. */
const CUP_SIZES = new Map(RIMS.flatMap((rim) => rim.lids.flatMap((lid) => lid.ids.map((id) => [id, rim.cups.filter((cup) => covers(lid, cup)).map((cup) => typed(cup.size)).join(" ")] as const))));

/** What a size also answers to: 13 gallons is inside 12–16, and L is large. */
const SPOKEN: Record<string, string> = { S: "small", M: "medium", L: "large", XL: "xl xlarge" };
function within(one: Item): string {
  const [, from, to] = /^(\d+)–(\d+) gal$/.exec(one.size ?? "") ?? [];
  if (from) return Array.from({ length: Number(to) - Number(from) + 1 }, (_, i) => `${Number(from) + i} gal`).join(" ");
  return (one.size ?? "").split(", ").map((size) => SPOKEN[size] ?? "").join(" ");
}

const TEXT = new Map(
  ITEMS.map((one) => {
    const also = ALSO.filter(([test]) => test.test(`${one.title} ${one.detail ?? ""}`)).map(([, words]) => words);
    const parts = [one.title, one.size, codeText(one.codes), noteOf(one), one.tags?.includes("foam") && "foam", ...also, within(one), BY_GROUP[one.group], CUP_SIZES.get(one.id), /^Hinged.*[^×]$/.test(one.title) && !one.size!.includes("×") && `${parseInt(one.size!)}x${parseInt(one.size!)}`];
    return [one.id, typed(parts.filter(Boolean).join(" "))];
  }),
);

const plain = (text: string) => typed(text).toLowerCase().replace(/[^a-z0-9.]+/g, " ");
const OWN = new Map(ITEMS.map((one) => [one.id, plain(`${one.title} ${one.size ?? ""} ${codeText(one.codes)}`)]));
/** A lid, a dispenser or a spare part goes with something else, so it follows that thing unless it was asked for. */
const goesWith = (one: Item) => (one.group === "lids" ? "lid" : one.title.startsWith("Dispenser for") ? "dispenser" : (/^Cutting board (rack)|^Can opener (blade)|^Knife holder (part)/.exec(one.title)?.slice(1).find(Boolean) ?? ""));

/** One name for a code, however it's typed: "ckc16" is C-KC16. */
export const flat = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");
const CODES = new Map(ITEMS.map((one) => [one.id, (one.codes ?? []).flatMap(([, code]) => [code, ...code.split(/, | or |[()]/)]).map(flat)]));

/** A fraction asked for by itself: "1/6 pan", not the half in "5 1/2 oz". */
const PART = /(?<!\d ?)1\/[2-9](?!\d)/;
const PARTS: [RegExp, string][] = [
  [/\bhalf\b/i, "1/2"],
  [/\bthird\b/i, "1/3"],
  [/\bquarter\b/i, "1/4"],
  [/\bsixth\b/i, "1/6"],
  [/\bninth\b/i, "1/9"],
];
const partIn = (query: string) => PART.exec(typed(query))?.[0] ?? PARTS.find(([word]) => word.test(query))?.[1];

/** Words the kit's spelling help would turn into another word: wool to wood, fuel to full, whisk to whiskey. */
const LEFT_OUT: Record<string, RegExp> = { whisk: /^whiske?y/ };
function meant(one: Item, words: string[]): boolean {
  const tokens = plain(TEXT.get(one.id)!).split(" ");
  const joined = tokens.join("");
  return words.every((word) => {
    if (LEFT_OUT[word]) return tokens.some((t) => t.startsWith(word) && !LEFT_OUT[word]!.test(t));
    if (word.length !== 4 || /\d/.test(word) || joined.includes(word)) return true;
    // At four letters, one letter dropped, added or swapped is a slip. One changed is another word.
    return tokens.some((t) => {
      if (t.length === 4) return [0, 1, 2].some((i) => word.slice(0, i) + word[i + 1] + word[i] + word.slice(i + 2) === t);
      const [long, short] = t.length > 4 ? [t, word] : [word, t];
      return long.length === short.length + 1 && [...long].some((_, i) => long.slice(0, i) + long.slice(i + 1) === short);
    });
  });
}

/** The kit never forgives a wrong first letter, and these are dropped often. */
const spelled = (query: string) => query.replace(/(\d|½) ?-?(?:inches|inch|in)\b/gi, "$1″").replace(/ (?:with|and|w\/) ?(?:lids?|covers?)$/i, "").replace(/\b(?:extra|x)[- ]?large\b/gi, "xl").replace(/\bnife\b/gi, "knife").replace(/\bk?nives\b/gi, "knife").replace(/\brench\b/gi, "wrench").replace(/\btongs\b/gi, "tong").replace(/\bhigh ?balls?\b/gi, "hi-ball");
const wordsOf = (query: string) => plain(query).trim().split(" ").filter(Boolean);
const singular = (word: string) => (word.length > 3 ? word.replace(/(ss|x|ch|sh)es$|(?<!s)s$/, "$1") : word);

/** Closest first, from the kit. An exact code leads, then an item's own name, then another name for it. */
function find(query: string, group: string): Item[] {
  const pool = group ? ITEMS.filter((one) => one.group === group) : ITEMS;
  const words = wordsOf(query);
  const code = flat(query);
  let found = searchItems(pool, typed(query), (one) => TEXT.get(one.id)!).filter((one) => meant(one, words));
  // "half pan" is asked for like "1/2 pan". In foil, film or paper a half is only a word.
  const pan = /\bpans?\b/i.test(query) && !/alum|foil|fry|paper|liner|parch|sheet/i.test(query);
  const part = PART.exec(typed(query))?.[0] ?? (pan ? partIn(query) : undefined);
  if (part) {
    const cut = new RegExp(`(?<!\\d ?)${part}(?!\\d)`);
    const having = found.filter((one) => cut.test(TEXT.get(one.id)!));
    if (having.length) found = having;
  }
  // "4 oz" is not the end of "1 1/4 oz", and "45 gal" is not 4–5 gal.
  const [, count, unit] = /(?<![\d/.] ?)(\d+(?:\.\d+)?) ?(oz|gal)/i.exec(query) ?? [];
  if (count) {
    const exact = new RegExp(`(?<![\\d/.])${count.replace(".", "\\.")} ${unit!.toLowerCase()}`);
    const having = found.filter((one) => exact.test(TEXT.get(one.id)!));
    if (having.length) found = having;
  }
  const asked = plain(query);
  const named = words.map(singular);
  const own = (one: Item) => named.every((word) => OWN.get(one.id)!.includes(word));
  /** The last word says what kind of thing it is: "noodle bowl" is a bowl first. */
  const kindred = (one: Item) => OWN.get(one.id)!.includes(named.at(-1) ?? "");
  // The name of a whole kind ("kitchen") brings that kind, unless items carry the word themselves.
  if (!found.some(own)) {
    const kinds = searchItems(data.groups, query, (g) => g.name).filter((g) => words.every((word) => word.length > 3 || flat(g.name).includes(word)));
    if (kinds.length && kinds.length < 3) found = [...found, ...pool.filter((one) => kinds.some((g) => g.id === one.group) && !found.includes(one))];
  }
  const steam = (one: Item) => ((part || (pan && /\bfull\b/i.test(query))) && one.title.startsWith("Steam table pan") && !/board|thick/i.test(query) ? 0 : 1);
  const place = (one: Item) => {
    if (code.length > 1 && CODES.get(one.id)!.includes(code)) return -9;
    const follows = goesWith(one) && !asked.includes(goesWith(one)) ? 4 : 0;
    if (/(napkin|towel)s? dispenser/.test(asked) && one.title.startsWith("Dispenser for")) return -1;
    const lidless = asked.includes("lid") && one.group !== "lids" ? 8 : 0;
    return follows + lidless + (own(one) ? 0 : kindred(one) ? 2 : 3) + (part || pan ? steam(one) * 2 : 0);
  };
  return found.map((one) => ({ one, at: place(one) })).sort((a, b) => a.at - b.at).map(({ one }) => one);
}

/** Sizes, colors and the like, which can be dropped when nothing on the list has them. */
const EXTRA = /^(bathroom|x*small|medium|large|x?large|xl|xxl|jumbo|mini|open|deep|shallow|black|white|red|blue|green|yellow|brown|clear|c-?fold|heavy|duty|light|#?[\d.x″]+|oz|gal|gallon|mm|inch|in)$/;

/** "lid for 8FC20": the lids the chart has for that cup. */
const LIDS_FOR: [cup: number, lids: number[]][] = [
  ...RIMS.flatMap((rim) => rim.cups.flatMap((cup) => cup.ids.map((id): [number, number[]] => [id, rim.lids.filter((lid) => covers(lid, cup)).flatMap((lid) => lid.ids)]))),
  ...[...BY_NAME.flatMap((set) => set.pairs), ...ASK_WHICH].flatMap((set) => set.cups.map((id): [number, number[]] => [id, set.lids])),
];
function lidsFor(query: string): { found: Item[]; without: string; say?: string } | null {
  if (!/\blids?\b/i.test(query)) return null;
  const words = query.split(/\s+/).map(flat);
  const [cup, lids] = LIDS_FOR.find(([id]) => words.includes(flat(codeOf(id)))) ?? [];
  if (!cup || !lids) return null;
  if (lids.length) return { found: lids.map(item), without: "" };
  const rim = RIMS.find((one) => one.cups.some((c) => c.ids.includes(cup)))!;
  return { found: rim.lids.flatMap((lid) => lid.ids).map(item), without: "", say: `No lid is listed for ${codeOf(cup)}. ${rim.lids.length > 1 || rim.lids[0]!.ids.length > 1 ? "These have" : "This has"} the same ${rim.mm} mm rim. Ask to be sure.` };
}

const STEAM = 406;
const NAMED: Record<string, string> = { "1/2": "Half size", "1/3": "Third size", "1/4": "Quarter size", "1/6": "Sixth size", "1/9": "Ninth size", Full: "Full size" };
/** "half pan 4 inch": steam pans come in half size, but not that deep. Says what is listed, and leads with it. */
function panDepth(query: string, group: string): { found: Item[]; without: string; say: string } | null {
  const words = typed(query).toLowerCase();
  const depth = /(?<![\d/.])(\d(?: 1\/2|\.5)?)(?: ?(?:in|inch|inches|deep)\b|$)/.exec(words.replace(PART, " ").trim())?.[1]?.replace(" 1/2", ".5");
  if (!depth || !/\bpans?\b/.test(words) || /alum|foil|fry|dust/.test(words) || (group && group !== "pans")) return null;
  const size = partIn(query) ?? (/\bfull\b/.test(words) ? "Full" : undefined);
  if (!size) return null;
  const listed = item(STEAM).codes!.filter(([label]) => (size === "Full" ? label.startsWith("Full") : PART.exec(typed(label))?.[0] === size));
  const depths = [...new Set(listed.map(([label]) => /, (\S+)″ deep/.exec(label)?.[1] ?? ""))];
  if (!depths.length || depths.some((d) => (d === "2½" ? "2.5" : d) === depth)) return null;
  const amount = new RegExp(`(?<![\\d/.])${depth.replace(".5", "(?:\\.5| ?1/2|½)")}(?![\\d/]) *["″]? *(?:inches|inch|in)?\\b`);
  const others = find(query.replace(amount, " ").replace(/\bdeep\b/i, " "), group).filter((one) => one.id !== STEAM);
  const last = depths.at(-1);
  return {
    found: [item(STEAM), ...others],
    without: "",
    say: `${NAMED[size]} steam table pans are listed ${depths.length > 1 ? `${depths.slice(0, -1).join(", ")} and ${last}` : last} inches deep. ${depth.replace(".5", "½")} inch isn't listed.`,
  };
}

/** What was found, and any word the list doesn't carry for it ("nitrile gloves medium"). */
export function search(query: string, group = ""): { found: Item[]; without: string; say?: string } {
  const pan = panDepth(query, group);
  if (pan) return pan;
  const lids = lidsFor(query);
  if (lids) return lids;
  const asked = spelled(query);
  if (/\b(?:compostable|biodegradable|eco)\b.*\bplates?\b/i.test(asked)) return { found: find("bagasse plate", group), without: /compostable|biodegradable|eco/i.exec(asked)![0] };
  if (/\bice scoops?\b/i.test(asked)) return { found: [], without: "" };
  const found = find(asked, group);
  const liners = /\bsheet pans?$/i.test(asked) && found.every((one) => one.title.startsWith("Parchment"));
  if (found.length) return { found, without: "", ...(liners && { say: "Sheet pans aren't listed. These are the liners." }) };
  const all = asked.split(/\s+/);
  const kept = all.filter((word) => !EXTRA.test(word.toLowerCase()));
  if (!kept.length || kept.length === all.length) return { found, without: "" };
  return { found: find(kept.join(" "), group), without: all.filter((word) => !kept.includes(word)).join(" ") };
}

const LETTERS: Record<string, string> = { s: "small", m: "medium", l: "large", xl: "x large" };
/** The codes of an item that a search asked for: "1/3 pan" is the two third-size pans. None when it asked for all of them. */
export function codesAsked(one: Item, query: string): [string, string][] {
  const codes = one.codes ?? [];
  const code = flat(query);
  if (codes.length < 2 || !code) return [];
  const byCode = code.length > 2 ? codes.filter(([, c]) => flat(c).startsWith(code)) : [];
  if (byCode.length) return byCode;
  const asked = spelled(query);
  const part = partIn(asked);
  let left = part ? codes.filter(([label]) => PART.exec(typed(label))?.[0] === part) : codes;
  if (!left.length) left = codes;
  const spaced = (text: string) => ` ${plain(text).replace(/(\d)x(?=\d)/g, "$1 ").trim()} `;
  for (const word of spaced(asked.replace(PART, "")).trim().split(" ").filter(Boolean)) {
    const having = left.filter(([label]) => spaced(typed(label).replace(PART, "")).includes(` ${LETTERS[word] ?? word} `));
    if (having.length) left = having;
  }
  return left.length < codes.length ? left : [];
}

/* ---------- What's drawn ---------- */

const CHART = new Map<number, string>([
  ...RIMS.flatMap((rim) => [...rim.cups, ...rim.lids].flatMap((one) => one.ids.map((id) => [id, String(rim.mm)] as const))),
  ...BY_NAME.flatMap((set) => set.pairs.flatMap((pair) => [...pair.cups, ...pair.lids].map((id) => [id, set.id] as const))),
  ...ASK_WHICH.flatMap((set) => [...set.cups, ...set.lids].map((id) => [id, "ask"] as const)),
  ...NO_LID.map((id) => [id, "none"] as const),
]);

/** Where an item is drawn or charted on this site. */
function drawing(one: Item): { at: string; to: string; say: string } | null {
  const set = CHART.get(one.id);
  if (set) return { at: "lids", to: `/lids?set=${set}`, say: "See which lid goes with which cup" };
  const to = (at: string, say: string, search = "") => ({ at, to: `/sizes${search}#${at}`, say });
  if (one.group === "bags") return to("bags", "See the bag sizes drawn to scale", `?gal=${/\d+/.exec(one.size!)![0]}`);
  if (one.title.startsWith("Hinged container")) return to("boxes", "See the box sizes drawn to scale", `?box=${parseInt(one.size!)}`);
  if (one.id === STEAM) return to("pans", "See the pan sizes and depths side by side");
  if (one.title.startsWith("Aluminum") && one.group === "pans") return { at: "pans", to: "/sizes#foil", say: "See the aluminum pans by size" };
  if (one.title.startsWith("Disher")) return to("dishers", "See the dishers side by side");
  if (/^Cutting board(?! rack)/.test(one.title)) return to("boards", "See the board sizes drawn to scale");
  if (one.group === "glass") return { at: "glasses", to: "#glasses", say: "See the glasses lined up by ounces" };
  return null;
}
/** The drawing a list of results is about, if most of the first few share it. It opens at one size or section only when they share that too. */
export function drawnFor(found: Item[]): { to: string; say: string } | null {
  const first = found[0] && drawing(found[0]);
  if (!first) return null;
  const near = found.slice(0, 5);
  const same = near.map(drawing).filter((one) => one?.at === first.at);
  if (same.length * 2 <= near.length) return null;
  if (same.every((one) => one!.to === first.to)) return first;
  return first.at === "pans" ? first : { to: first.to.replace(/\?[^#]*/, ""), say: first.say };
}
