import { FOODS } from "../../kit/diet.ts";
import type { Product } from "./hours";
import { PLACE_WORDS } from "./places.ts";
import { everyday, list, OTHER, slips } from "./words.ts";

/** The usual misspellings of what's on our list, for the ones more than a letter away or too short to guess at. */
const USUAL: Record<string, string> = {
  "Reese's": "reeces, reece, reece's, reece’s, reeses's, reesees, resees, resee's, resses, reesis, reecees, reases, reeses pieces cups",
  Heinz: "heins, hienz, hiens, heintz, heinze, hinez, hines, heinzs, hienze, heinx",
  Doritos: "dorritos, doritoes, dorittos, doridos, doritto, dorrito, doretos, doritios",
  Cheetos: "chetos, cheatos, cheetoes, cheetohs, chittos, chitos, chetoos, cheettos, cheeto's, cheatoes",
  "Lay's": "leys, layes, lais, layz",
  "Kit Kat": "kitcat, kit cat, kit-cat, kitcats, kit cats",
  "Hershey's": "hersheys's, hershys, hershy, hershies, hersey, herseys, hersey's, hershley, hersheis, hurshey, hersheey",
  Cadbury: "cadberry, cadbery, cadburry, cadburys, catbury, cadburies",
  Ferrero: "ferero, ferraro, ferrerro, ferrerros, farrero, ferreros",
  DiGiorno: "digorno, digornio, digiornio, delgiorno, di giorno, digirono, digiornos, degiorno, digornos, de giorno, dijorno",
  "Stouffer's": "stoufers, stauffers, stofers, stoffers, stouffer, stoufer, stoufferrs",
  Quaker: "quacker, quackers, quaiker, qauker",
  Palmolive: "palmolove, pamolive, palm olive, palmoliv, palmolave, palmolives",
  Colgate: "colegate, collgate, colgat, coldgate, colgates",
  Fabuloso: "fabulosa, fabuloza, fabulouso, fabuluso, fabilosa, fabulozo, favuloso",
  Softsoap: "softsoaps, soft sope, sofsoap, soft-soap",
  "Irish Spring": "irish springs, irishspring, iris spring, irsh spring",
  Purex: "purix, purrex, pyrex detergent, purecks, purex's",
  Ajax: "ajaxx, ajacks, a jax, ajex",
  Ensure: "ensur, ensures, inshure",
  Glucerna: "glucena, glucerene, glucerana, gluserna, glycerna",
  PediaSure: "pedisure, pediasur, pedeasure, pediashure, peadiasure",
  Similac: "simalac, simulac, similack, similak, simmilac",
  Gerber: "gerbers, gurber, garber, gerbur, gerger",
  Nestlé: "nesle, nestley, nesley, nessle, neslte, nestlee, nestele",
  Oreo: "orio, oero, orieo, oreoes, orea",
  "Mauna Loa": "maunaloa, mona loa, mana loa, manua loa, mauna lua, muana loa, mauna loah",
  "Hawaiian Host": "hawaian host, hawiian host, hawain host, hawaiin host, hawaiian hosts",
  "Wrigley's": "wrigly, wriglys, wriglies, rigleys, rigley, wringleys, wriggleys",
  Magnolia: "magnola, magnollia, mongolia ice cream, magnoila",
  Carnation: "carnasion, carnaton, carnations milk",
  Anchor: "ancor, anker, anchors, achor, ankor",
  Kāpiti: "capiti, kapity, kappiti, kapitti",
  Sunkist: "sunkissed, sun kist, sunkiss, sunkis, sonkist",
  "T.Grand": "tee grand, tea grand, tgrande, t-grande, t grande",
  Essentia: "essencia, esentia, essensia, essentia's",
  Mammoth: "mamoth, mammouth, mamouth, mammot",
  "Taster's Choice": "taster choice, tasters choise, testers choice, taster's choise",
  "Coffee-mate": "cofee mate, coffe mate, cofeemate, coffee mait",
  Outshine: "out shine, outshines, outsine",
  "Ox & Palm": "ox palm, oxen palm, ox in palm, ox an palm, ox and palms, oxn palm, ox & plam, ox and plam",
  "White King": "white kings, whiteking",
  Fiesta: "feista, fiessta",
  Selecta: "selekta, sellecta, silecta",
  Eclipse: "eclips, eclipes, ecclipse",
  "Hot Pockets": "hotpocket, hot pokets, hot poket, hot pocket's",
  Doublemint: "dubblemint, doublemints",
  toothpaste: "tooth past, toothpast, tooth pase, toothpate, tooth pastes, toothpaist",
  "corned beef": "corn beaf, corned beaf, cornd beef, corn beff, corned beff, conred beef, corn beefs, cornbeaf",
  "whipping cream": "wiping cream, wipping cream, whiping cream, wippin cream, whippin cream, whipping creme, wip cream",
  ketchup: "catchup, ketchap, kethup, ketcup, kechup, kechap, catsap, catchap",
  chocolate: "choclate, choclet, chocolet, chocalate, choclates, choco",
  macadamia: "macadamian, macademia, macadaimia, macadamea, maccadamia, macadema",
  spaghetti: "spagetti, spagheti, spageti, sphagetti, spaggeti, spagehtti",
  gruyere: "gruyer, gruere, gruyier, gruyère",
  milk: "mlik, miilk, mikl, millk, milkk",
  juice: "juis, juse, juce, jucie, jiuce, juise, joice, jucies",
  soap: "sope, soep, saop, soapp",
  chips: "chps, chisp, chipz, chipps",
  "ice cream": "ic cream, ice creme, ice cram, icecreme, ice crem, icream, ice-creme",
};
/** The same thing by another name, and nothing misspelled about it. */
const SAME: Record<string, string> = {
  "frozen dessert": "frozen treat, frozen treats",
  "Kit Kat": "kitkat, kitkats, kit kats, kit-kats",
  "Coffee-mate": "coffeemate, coffeemates, coffee mates",
  "Reese's": "reese",
  Oreo: "oreos",
  Nestlé: "nestles",
  Doublemint: "double mint",
  PediaSure: "pedia sure, pedia-sure",
};
const reader = (entries: Record<string, string>): [RegExp, Map<string, string>] => {
  const right = new Map(Object.entries(entries).flatMap(([name, slips_]) => slips_.split(", ").map((slip): [string, string] => [slip, name])));
  return [new RegExp(`(?<![\\p{L}\\p{N}])(?:${[...right.keys()].sort((a, b) => b.length - a.length).join("|")})(?![\\p{L}\\p{N}]|['’]s)`, "giu"), right];
};
const [usual, usualFor] = reader(USUAL);
const [same, sameFor] = reader(SAME);

/** Real words a letter away from one of ours. */
const REAL = new Set(
  ("ample applied apply backing banking baling balking baring barking basing basking bating biking braking beach breach blench battle butler better batter bitter buster butted butte barter caddy canny caravel cheets charry cheery bottler battler " +
    "chaps chins chops clips chirps chits collate dissert desert deterrent determent endure ensue ensued ensured ensures essential evaporate evaporates favored formulae formulate former froze favor flavor flavors cleaned cleanser clearer cleaver cram creak creaks creased creamed creamery " +
    "coffer coffers coop cootie cooties grace grade graph grate grave graze gripe grope grapes hokey holey homey hone honed hones honer juiced juicer juicy lemony mange mangy manga match matches matchy menthol nestled nettle nestle's " +
    "peace peachy perch poach preach piazza pouched pounces powered powdery power ponder pointer portal protean quake quakes quaver raspy reese reeves reuse reuses resell sack sacks shack shacks slack slacks smack smacks snark snick stack stacks stock spiky spiny spicier " +
    "salved sated slated salute saucer saucy sauced saute select selects selected similar staffers stuffers snap toasted truffled eclipses eclipsed ellipse oblong pyrex wafer wafers wager wagers waiter waiters waiver waver walker waster water's watery waxer weather later " +
    "whining whopping shipping chipping dripping flipping cherish cheers cheesy chemise cheeseburger chick check checker checked quicker quarter quarters quaked laundered foundry instants instance distant frozen's carbonation coronation cartoon catch cashier serial surreal " +
    "candid candied cancel handy dandy sandy caddie spaced spice spices spiced space lively livid limpid oration orator oranges tangling whipped wiping lemons demon lessen lesson melon salon").split(" "),
);
const flat = (word: string) => word.normalize("NFKD").replace(/\p{M}|['’‘`´]/gu, "").toLowerCase();

/** The ordinary words worth putting right. The rest of what a pack prints ("body", "house", "original") is too near other words. */
const ORDINARY = ("almond apple baking barbecue bibingka bleach bottle butter candy caramel cereal cheddar cheese cherry chicken chips chocolate cinnamon cleaner coconut coffee condiment cookie cookies croissant creamer cream " +
  "dessert detergent drumstick evaporated flavored formula frozen grape gruyere honey instant juice ketchup lasagna laundry lavender lemon liquid lychee macadamia macapuno macaroni mango matcha meatballs miniatures mocha mouthwash " +
  "oatmeal oolong onion orange parmesan peach peanut pepperoni pizza pomegranate popsicle porridge potato pouches poultry powder powdered protein raspberry salted sandwich sauce seaweed shampoo shortcake snack snacks spaghetti spicy strawberry " +
  "tangerine toothpaste truffle unsalted vanilla water watermelon whipping").split(" ");
const vocabularies = new WeakMap<readonly Product[], { ours: Map<string, string>; stems: Set<string>; all: string[] }>();
function vocabulary(products: readonly Product[]) {
  const known = vocabularies.get(products);
  if (known) return known;
  const words = (texts: string[]) => texts.flatMap((text) => text.split(/[^\p{L}\p{M}'’]+/u)).filter((word) => flat(word).length > 3);
  const all = words(products.flatMap((p) => [p.brand, p.name, p.maker ?? "", ...(p.kinds ?? []), ...p.is]));
  // A brand of two everyday words ("White King") is put right by the list above, or not at all.
  const brands = words(products.map((p) => p.brand).filter((brand) => /^[^\s.]+$/.test(brand)));
  const made = { ours: new Map([...brands, ...ORDINARY].filter((word) => flat(word).length > 4).map((word) => [flat(word), word])), stems: new Set([...all.map(flat), ...ORDINARY].map((word) => list(word)[0] ?? word)), all: [...new Set([...all.map(flat), ...ORDINARY])] };
  vocabularies.set(products, made);
  return made;
}

const fixes = new WeakMap<readonly Product[], Map<string, string>>();
/** One wrong letter, left out, doubled or swapped with its neighbor. Only for a word nobody uses for something else. */
export function fix(products: readonly Product[], typed: string): string {
  const known = fixes.get(products) ?? new Map<string, string>();
  fixes.set(products, known);
  const before = known.get(typed);
  if (before !== undefined) return before;
  const { ours, stems } = vocabulary(products);
  const word = flat(typed);
  const one = list(word)[0] ?? word;
  let right = typed;
  if (word.length > 3 && !stems.has(one) && !REAL.has(word) && !OTHER.has(one) && !FOODS.has(one) && !PLACE_WORDS.has(word) && !everyday(word)) {
    for (const [target, printed] of ours) {
      if (target[0] !== word[0] || Math.abs(target.length - word.length) > 1 || slips(word, target) > 1) continue;
      right = printed;
      if (target.at(-1) === word.at(-1)) break;
    }
  }
  if (known.size > 4000) known.clear();
  known.set(typed, right);
  return right;
}

/** What they most likely meant to type. Only for looking and for leaving out: the message keeps their own spelling. */
export function respell(products: readonly Product[], text: string): string {
  const { all } = vocabulary(products);
  return text
    .replace(usual, (slip) => usualFor.get(slip.toLowerCase()) ?? slip)
    .replace(same, (name) => sameFor.get(name.toLowerCase()) ?? name)
    .replace(/\p{L}[\p{L}\p{M}'’]*/gu, (word, at: number) => {
      // Still being typed: "chocol" is on its way.
      if (at + word.length === text.length && all.some((w) => w.startsWith(flat(word)))) return word;
      return fix(products, word);
    });
}
/** True when only a synonym was read, so nothing they typed was misspelled. */
export const synonym = (text: string) => text.replace(same, (name) => sameFor.get(name.toLowerCase()) ?? name);
