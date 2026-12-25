import type { CatalogItem } from "./sort";
import { tradeMarks } from "./trade";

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

/** "12/1 LB" is twelve one-pound packs. Rolls and films are left alone: "18/2000 FT" is a width and a length. */
export function readPack({ packSize: pack, description }: Pick<CatalogItem, "packSize" | "description">): string {
  // "100/100 CT" on a pan with its lid is pans and lids, not a hundred hundreds.
  if (/\bLID\b.*PAN|PAN\b.*\bLID\b|COMBO/.test(description)) return "";
  const m = pack.toUpperCase().match(/^(\d+)\/(\d+(?:\.\d+)?) ?(LBS?|OZ|KGS?|GM?|ML|LTR|GAL|CT|PCS)$/);
  if (!m?.[1] || !m[2] || !m[3]) return "";
  const size = `${Number(m[2])} ${UNITS[m[3]]}`;
  if (size === "1 count" && m[1] === "1") return "";
  return m[1] === "1" ? size : `${m[1]} × ${size}`;
}

const SOLD_BY: Record<string, string> = { CS: "case", LB: "pound", EA: "each", EACH: "each", BOX: "box", DZN: "dozen" };
export const soldBy = (uom: string) => SOLD_BY[uom] ?? uom;

/** Other words a kitchen uses for the same thing, and the right spelling where the list slips. */
const ALSO: [RegExp, string][] = [
  [/^SHRIMP/, "prawn prawns ebi hipon uhang"],
  [/^SHRIMP B\/T/, "black tiger prawn"],
  [/SQUID/, "calamari pusit ika"],
  [/OCTOPUS/, "tako pulpo gamson"],
  [/MAHI/, "mahimahi dorado"],
  [/MILKFISH/, "bangus"],
  [/HASA HASA/, "short mackerel"],
  [/ATULAI/, "bigeye scad mackerel"],
  [/GALONG/, "galunggong round scad"],
  [/MACK[EA]R[EA]L/, "mackerel saba"],
  [/BLACK COD/, "sablefish gindara butterfish"],
  [/POMFRET/, "pompano"],
  [/SWAI/, "basa catfish"],
  [/CRAB ST(IC|K)|CRAB FLAKES/, "kani kamaboko surimi krab"],
  [/CRAYFISH/, "crawfish"],
  [/SHORTRIB/, "short ribs kalbi galbi"],
  [/TAILS IW/, "oxtail ox tail"],
  [/STRIPLOIN/, "strip loin new york strip steak"],
  [/RIBEYE/, "rib eye steak"],
  [/TENDERLOIN/, "filet mignon"],
  [/GROUND BEEF/, "minced beef hamburger mince"],
  [/BEEF PATTIES/, "burger burgers hamburger patty"],
  [/TRIPE/, "tripas menudo"],
  [/CHICKEN PAWS/, "feet"],
  [/CHICKEN (BREADED|WING|HONEY)/, "fried chicken"],
  [/SUCKLING PIG/, "lechon whole pig roast"],
  [/PORK BELL/, "liempo samgyupsal"],
  [/PORK (HOCK|FEET)/, "pata trotters pigs feet"],
  [/PORK (BUTT|SHOULDER)/, "pulled pork shoulder"],
  [/SAUSAGE CHINESE|LAP CHEONG/, "lap cheong"],
  [/SAUSAGE CHAMORRO/, "longanisa chorizo"],
  [/HOTDOG|FRANK/, "hot dog hot dogs hotdogs wiener"],
  [/SAUSAE/, "sausage"],
  [/PURPLE YAM/, "ube"],
  [/CASSAVA/, "yuca tapioca root mendioka"],
  [/TARO/, "suni gabi"],
  [/COCONUT GRATED/, "niyok"],
  [/EDAMAME/, "soybeans"],
  [/^FRIES|FRENCH FRIES/, "french fries potato"],
  [/TATER PUFF/, "tater tots"],
  [/HASH BROWN/, "hashbrowns"],
  [/MO[ZS]+[AE]RELLA/, "mozzarella mozarella"],
  [/GYOZA/, "potsticker pot sticker dumplings"],
  [/SHUMAI|SHAOMAI|SUI MAI/, "siomai siu mai shumai dim sum"],
  [/\bBAO\b|STEAMED BUN/, "siopao steamed bun dim sum"],
  [/LUMPIA/, "spring roll wrapper"],
  [/EGG WHOLE|EGG WHITE/, "liquid eggs"],
  [/DRESSING MAYONNAISE/, "mayo"],
  [/KETCHUP|CATSUP/, "ketchup catsup"],
  [/^(BLACK )?SOY SAUCE(?! (FOR|SEASONED))/, "shoyu toyo"],
  [/SRIRACHA/, "siracha rooster hot sauce"],
  [/TABASCO|FRANK'S/, "hot sauce"],
  [/MSG SEASONING/, "ajinomoto vetsin"],
  [/SPICE BLACK (WHOLE )?PEPPER/, "peppercorn"],
  [/KIMCH(I|EE)|KIM CHEE/, "kimchi kimchee"],
  [/^NOODLE (ANGEL|ELBOW|FETT|LAS|LING|MED|MEZZ|PENNE|RIG|ROT|SPAG|FARF)/, "pasta italian fettuccine"],
  [/ELBOW/, "macaroni"],
  [/BEANTHREAD/, "glass noodles vermicelli sotanghon long rice"],
  [/^RICE STICK|VERMICELLI/, "pho rice noodles"],
  [/GLUTINOUS|SWEET RICE/, "sticky rice mochi malagkit"],
  [/CALROSE/, "sushi rice white rice"],
  [/^RICE JASMINE/, "white rice thai"],
  [/MILK COCONUT|COCONUT CREAM/, "coconut milk gata"],
  [/JUICE.*ORANGE/, "oj orange juice"],
  [/OLIVE.*VIRGIN|VIRGIN.*OLIVE/, "evoo"],
  [/OIL SPRAY|RELEASE SPRAY/, "cooking spray nonstick non stick"],
  [/STARCH CORN/, "cornstarch"],
  [/TAPIOCA PEARL/, "boba bubble tea"],
  [/SUGAR POWDERED/, "confectioners icing sugar"],
  [/PANKO/, "breadcrumbs japanese bread crumbs"],
  [/NORI|LAVER/, "seaweed gim sushi"],
  [/BLACK FUNGUS/, "wood ear mushroom"],
  [/SHITAKE|SHIITAKE/, "shiitake"],
  [/^MUSHROOM/, "canned mushrooms"],
  [/ANCHOVIE/, "anchovy anchovies"],
  [/MARSHMELLOW/, "marshmallow marshmallows"],
  [/IMMITATION/, "imitation"],
  [/FETTUCCINI/, "fettuccine alfredo"],
  [/SEASONING.*GRAVY/, "gravy packet"],
  [/CREAMER/, "coffee creamer"],
  [/HALF ?& ?HALF/, "half and half"],
  [/^THAI (MILK )?TEA/, "cha yen"],
  [/GREEN ONION|SCALLION/, "scallion scallions green onion spring onion"],
  [/GARBANZO/, "chickpeas chickpea"],
  [/VIENNA/, "canned sausage"],
  [/TRASH BAG/, "garbage bag bin liner can liner"],
  [/BATHROOM TISSUE|TISSUE BATHROOM|TOILET TISSUE/, "toilet paper tp"],
  [/FOAM (TRAY|FOOD)|SANDWICH CONTAINER|FOOD CONTAINER|CLAM SHELL|HINGE/, "to go box togo takeout take out clamshell"],
  [/^FOAM|FOAM SANDWICH/, "styrofoam"],
  [/FOIL AL|FOIL 18|FOIL SHEETS/, "tin foil aluminum foil"],
  [/WRAP FILM|CLING WRAP/, "saran plastic wrap cling film"],
  [/T-?SHIRT/, "shopping bag carry out bags"],
  [/SOUFFLE/, "sauce cup portion cup"],
  [/LATEX GLOVES|DISPOSABLE GLOVES/, "food handling gloves"],
  [/CHAFING FUEL/, "sterno"],
  [/BRIQUETS/, "briquettes bbq"],
  [/PLASTIC (FORK|SPOON|KNIFE)|CUTLERY/, "utensils cutlery silverware"],
  [/BLEACH LIQUID/, "clorox"],
  [/^OIL (SOYBEAN|CANOLA|CORN|VEGETABLE|BEST BLEND)/, "cooking oil fryer oil frying oil salad oil"],
  [/^LIQUID FRYING|^SHORTENING/, "cooking oil fryer oil deep fry"],
  [/^DISH WASHING/, "dish soap dishsoap dishwashing detergent"],
  [/^(KETCHUP|SAUCE|DRESSING|SOY|SUGAR|SPICE|CREAMER|PICKLED|BUTTER).*\bP\.?C\b/, "packets packet"],
  [/^SAUSAGE (CHAMORRO|PORTUGUESE)|^CHORIZO/, "pork"],
  [/BROTH/, "stock soup base"],
  [/STRAW FLEXIBLE/, "drinking straws"],
  [/^ICE BAR|^CUP VANILLA/, "ice cream icecream frozen dessert"],
];

/** Other names for the thing on this line. */
export const alsoCalled = (d: string): string => ALSO.filter(([is]) => is.test(d)).map(([, words]) => words).join(" ");

/** Everything a buyer might type for this line, for the search to look through. */
export function searchText(item: CatalogItem, word: string): string {
  const { description: d, brand, itemNumber, packSize } = item;
  const number = itemNumber.replace(/^0+/, "");
  const frozen = item.category === "Frozen" ? "frozen" : "";
  return [d, brand, brand.replace("PHEONIX", "phoenix"), itemNumber, number, packSize, spellOut(d), alsoCalled(d), tradeMarks(d), frozen, word].join(" ");
}
