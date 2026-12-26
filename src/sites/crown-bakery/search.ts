import { dietRequest } from "../../kit/diet";
import { fold, searchItems } from "../../kit/search";
import { dayIn, type DayTyped } from "./days";
import { custom, FILLINGS, FROSTINGS, pages, type Item, type Page } from "./menu";
import { doorsNote, holidayNote } from "./opening";
import { holidayOn, nextShopDay, type OrderClock } from "./order-clock";
import { conflictLine, rule } from "./rules";
import { sizeFor, SIZES, type Size } from "./sizes";

/** The only answer to an allergy, a diet or "does it contain". */
export const CANT_TELL = "We can’t tell from here. Ask us.";
const NO_MATCH = "We couldn’t match that wording. Ask us.";

export interface Found {
  rows: Item[];
  heading: string;
  /** Counted only when the rows are what they asked for. */
  count: number;
  /** One of the bakery's own published rules. */
  note?: string;
  /** The cake size that serves as many as they said. */
  serves?: Size;
  /** A regular order: a trade word, or 5 dozen up. */
  regular: boolean;
  /** An allergy, a diet or a question about the shop. It gets its line and Ask, and nothing else. */
  only: boolean;
}

/** What they typed, with the parts a form has fields for taken out. */
export interface Read {
  typed: string;
  day: DayTyped | null;
  size?: Size;
  /** Every size, half sheet or count of layers they named, as typed. */
  sizeWords: string;
  photo: boolean;
  /** "2 dozen", when it's the only amount and a plain one. */
  amount?: string;
  people: number;
  /** What's left once the day, the size and the head count are out. */
  rest: string;
}

const tidy = (text: string) => text.replace(/\s+/g, " ").trim();
const stem = (word: string) => word.toLowerCase().replace(/s$/, "");
export const tokens = (text: string) => fold(text.replace(/\bw\/\s*(?!o\b)/gi, "with ")).split(" ").filter(Boolean);

const HEADS = "people|persons?|pax|ppl|guests|servings?|kids|children|adults|grown[ -]?ups|teens|students|employees|coworkers|heads|friends";
const COUNT = `(\\d{1,4})(?:\\s*(?:-|–|to)\\s*(\\d{1,4}))?`;
const PEOPLE = new RegExp(`(?:\\b(?:for|feeds?|serves?|serving|feeding|of)\\s+(?:about |around |up to )?)?\\b${COUNT}\\s*(${HEADS})\\b|\\b(?:for|feeds?|serves?|serving|feeding|(?:party|group|crowd|table|class) of)\\s+(?:about |around |up to )?${COUNT}\\b(?!\\s*(?:in\\b|inch|x|×|by\\s*\\d|"|dozen|doz|(?!(?:on|at|by|with|and|plus|please|pls|this|next)\\b)\\p{L}))`, "giu");
const PAIR = /\b(\d{1,2})\s*(?:"|”|in(?:ch(?:es)?)?)?\s*(?:x|×|by)\s*(\d{1,2})\b\s*(?:in(?:ch(?:es)?)?\b|"|”)?/i;
const INCHES = /\b(\d{1,2})[\s-]*(?:in(?:ch(?:es)?)?\b|"|”)(?:\s*rounds?\b)?/i;
const SHEET = /\b(?:(?:half|full|quarter|1\/2|1\/4|whole)[\s-]*)?sheet(?=\s*cakes?\b|cakes?\b|s?\b)s?/i;
const AMOUNT = /\b(?:\d{1,3}|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve)\s+(?:dozens?|doz|loaf|loaves|box(?:es)?)\b(?:\s+of\b)?/gi;
const PHOTO = /\b(?:edible (?:photos?|pictures?|images?|prints?)|photos?|pictures?|pics?|fotos?|images?|edible)\b/i;

/** Head counts are added up only when they can't overlap: "30 kids and 20 adults". Any other two leave the size open. */
function headcount(text: string): number {
  const counts = [...text.matchAll(PEOPLE)].map((m) => ({ most: Math.max(...[m[1], m[2], m[4], m[5]].map((n) => Number(n ?? 0))), who: m[3]?.toLowerCase() ?? "" }));
  if (counts.length === 1) return counts[0]!.most;
  const young = counts.filter(({ who }) => /^(?:kids|children)$/.test(who));
  const grown = counts.filter(({ who }) => /^(?:adults|grown)/.test(who));
  return counts.length === 2 && young.length === 1 && grown.length === 1 && /\b(?:and|plus)\b|[+&]/i.test(text) ? counts[0]!.most + counts[1]!.most : 0;
}

export function read(page: Page, query: string, now: OrderClock): Read {
  const typed = tidy(query);
  const day = dayIn(typed, now);
  let rest = typed;
  const take = (words: string) => {
    if (words) rest = tidy(rest.replace(words, " "));
  };
  for (const spot of day?.spots ?? []) take(spot);
  if (page !== "cakes") {
    const amounts = rest.match(AMOUNT) ?? [];
    // "Half-Half dozen" is a box on the menu, and two amounts, or any other number, stay in their sentence.
    const amount = amounts.length === 1 && !/half[\s-]*half/i.test(rest) && !/\d/.test(rest.replace(amounts[0]!, "")) ? tidy(amounts[0]!.replace(/\s+of$/i, "")) : undefined;
    return { typed, day, sizeWords: "", photo: false, amount, people: 0, rest };
  }
  const pair = PAIR.exec(rest);
  const inches = pair ? null : INCHES.exec(rest);
  const sheet = /shortcake/i.test(rest) ? null : SHEET.exec(rest);
  const [short, long] = pair ? [Number(pair[1]), Number(pair[2])].sort((a, b) => a - b) : [0, 0];
  const size = pair ? SIZES.find((s) => !s.round && s.h === short && s.w === long) : inches?.[1] === "9" ? SIZES[0] : undefined;
  const sizeWords = tidy([pair?.[0], inches?.[0], sheet?.[0]].filter(Boolean).join(" "));
  take(pair?.[0] ?? inches?.[0] ?? "");
  const people = headcount(rest);
  const photo = PHOTO.test(rest);
  rest = tidy(rest.replace(PEOPLE, " ").replace(PHOTO, " "));
  take(SHEET.exec(rest)?.[0] ?? "");
  return { typed, day, size, sizeWords, photo, people, rest };
}

/** Words that hold a sentence together. They're left out of the search, and never out of the message. */
const GLUE = new Set(
  ("a an the some any i we you u he she it its this that these those them they me us my our your of for and or with in on at to by from as so if about because just only really also " +
    "do does did have has had having got get getting can could would will is are am was be should may what whats which who when where how why much many " +
    "want need like looking look find buy buying order ordering orders sell carry make makes made bake baked offer give bring pick up put add use using eat try know tell show see " +
    "please pls plz thanks thank hello hi hey hafa adai good morning im id ill dont whole sized size sizes kind kinds type types flavor flavors flavour flavours option options menu list available availability stock left still now " +
    "something anything thing things assorted assortment mixed variety there here all every each other another else more most very too not no without without yes " +
    "son daughter wife husband mom mother dad father kid kids friend friends office work family him her person someone people same day ready last minute dozen dozens doz box boxes bag bags pack packs piece pieces pcs loaf loaves tray trays slice half couple few several inch inches one two three four five six seven eight ten eleven twelve twenty thirty forty fifty hundred " +
    "wholesale bulk restaurant restaurants hotel hotels cafe cafes catering caterer kitchen kitchens per week month year how price prices cost costs cheap write writing name names").split(" "),
);
/** A bakery word that's glue in "a loaf of rye" but means something alone. */
const KINDS: [RegExp, string][] = [
  [/^breads?$/, "bread"], [/^(?:loaf|loaves)$/, "loaves"], [/^rolls?$/, "roll"], [/^buns?$/, "bun"], [/^(?:donuts?|doughnuts?)$/, "donut"], [/^cakes?$/, "cake"],
  [/^pies?$/, "pie"], [/^cookies?$/, "cookie"], [/^pastr(?:y|ies)$/, "pastry"], [/^scones?$/, "scone"], [/^turnovers?$/, "turnover"], [/^artisan$/, "artisan"],
];
const kindOf = (word: string) => KINDS.find(([typed]) => typed.test(word))?.[1];
const PAGE_KINDS = new Set(["bread", "donut", "cake"]);
const ofKind = (page: Page, kind: string) => pages[page].items.filter((item) => new RegExp(`\\b${kind}\\b`).test(item.tags));

/** Everyday words and other foods that are one letter from something on the menu. They're never read as a misspelling of it. */
const NOT_A_SLIP = new Set(
  ("saipan tinian rota turon fritter mixer cinnabon fruitcake halal kosher mochi manapua hopia mamon flans lumpia croissant macaron macaroon cannoli beignet cronut brownie muffin waffle wafer " +
    "crepe cracker crumpet baklava stollen babka panettone focaccia tortilla biscuit danish cobbler crumble custom pretzel tamale empanada pasta pizza sugarcane panini toaster jello " +
    "better bitter batter battery break bread broad brand brown black block blank cream dream steam cheer chair chain cover clover dinner diner donor flavor floor front frost fruit glass grain great green house mouse horse " +
    "image large lemon melon maple marble noble paint panty pants party paste pasta patty peach place plane plate point pound price print purple raise reason ribbon right rolls rose round salad sales scone score shape sheet shirt " +
    "short sleep slice slide slider smoke smores spice sport spring staff stale start stone store storm straw stuff sugar sweet table taste toast tower turned twice twist velour water wheat while white whole writing refund " +
    "art part past sand think leave leaves whale sheep feather father mother stick stack sweat sweep tired trick tiger carton change hall apply crime scene scope shore tie " +
    "candle candy cherry berry butler button bottom cotton custody customer cooking cooler coconut raising railing rolling rotten shower meringue mango mocha orange").split(" "),
);
/** Letters added, dropped, changed or swapped with the next one to turn one word into the other. */
function slips(a: string, b: string): number {
  const cost = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => i || j));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      cost[i]![j] = Math.min(cost[i - 1]![j]! + 1, cost[i]![j - 1]! + 1, cost[i - 1]![j - 1]! + (same ? 0 : 1), swapped ? cost[i - 2]![j - 2]! + 1 : Infinity);
    }
  }
  return cost[a.length]![b.length]!;
}
/** The kit forgives more than this small menu can: "leave" isn't "loaf". Each word has to be there, start one, or be a real slip of the whole word. */
function fair(words: string[], text: string): boolean {
  const there = tokens(text);
  const runs = there.flatMap((word, i) => [word, word + (there[i + 1] ?? ""), word + (there[i + 1] ?? "") + (there[i + 2] ?? "")]);
  const joined = words.join("");
  return (
    runs.some((run) => stem(run) === stem(joined)) ||
    words.every((word) => {
      const plain = stem(word);
      if (there.some((other) => stem(other) === plain)) return true;
      if (NOT_A_SLIP.has(word) || NOT_A_SLIP.has(plain)) return false;
      if (word.length >= 3 && runs.some((run) => run.startsWith(word))) return true;
      return word.length >= 5 && runs.some((run) => run[0] === word[0] && slips(plain, stem(run)) <= (word.length >= 7 && run.length >= 8 ? 2 : 1));
    })
  );
}
/** 50 isn't 500, and the 2 in 12 isn't a 2. */
const wholeNumbers = (words: string[], text: string) => words.flatMap((word) => word.match(/\d+/g) ?? []).every((n) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(text));

/** Near things, by the words for what they aren't. */
const NEAR: Record<string, string> = {
  "pig-in-a-blanket": "sausage roll hotdog hot dog corn dog",
  "challah-jewish-braided-bread": "brioche",
  "twist-donuts": "cruller churro donut",
  "custard-topped-chocolate": "boston bavarian cream creme filled custard donut",
  "fresh-fruit-tart": "fruit pie",
  "fresh-fruit-cake": "fruitcake",
};
const nearWords = (item: Item) => Object.entries(NEAR).find(([key]) => item.id.includes(key))?.[1] ?? "";
/** On their own these are a food the menu doesn't list, though a name on it has the word. */
const ANOTHER_FOOD = /^(?:hot ?dogs?|(?:ham)?burgers?|sandwich(?:es)?|cream|ice cream|butter|cheese)$/;
/** Cakes only another shop makes, and things that share an occasion with a cake. */
const NOT_OURS = /\b(?:ice cream|tres leches|buko|pancakes?|cake mix|balloons?|candles?|dress(?:es)?|cards?|flowers?|invitations?|hats?|toppers?|decorations?|gifts?|stands?|knives|plates?|cancel|refund|frosting|icing|pan)\b/i;

/** Words in a description that aren't what a cake is made with. */
const recipe = (item: Item) =>
  (item.about ?? "")
    .replace(/Other fillings and frostings are available|Two or three layers|Three layers/gi, " ")
    .replace(/\b(?:light|rich|sweet|fresh|topped|covered|filled|coated|soaked|sprinkled|seasonal|optional|plain|pieces|slices|layer|swirl|contains|with|and|in|or|on|top|of|a)\b/gi, " ");
const nameText = (item: Item) => `${item.full} ${item.custom ? "" : item.also} ${item.tags}`;
const allText = (item: Item) => `${nameText(item)} ${recipe(item)}`;

/** Every item whose name, kind or description has all of these words, its own name first. */
function every(page: Page, words: string[], textOf = allText): Item[] {
  const query = words.join(" ");
  // Cream cheese isn't cheese, and "ganache" doesn't ask for the one without it.
  const text = (item: Item) => (/cream/.test(query) ? textOf(item) : textOf(item).replace(/cream cheese/gi, " "));
  const kept = pages[page].items.filter((item) => !/\(No Ganache\)/.test(item.full) || !/ganache/.test(query) || /no ganache/.test(query));
  const hits = searchItems(kept, query, text).filter((item) => wholeNumbers(words, text(item)) && fair(words, text(item)));
  const named = new Set(searchItems(hits, query, nameText));
  const byName = new Set(searchItems(hits, query, (item) => `${item.name} ${item.tags}`));
  const bare = (name: string) => stem(name.toLowerCase().replace(/ ?\d+"$/, "").replace(/ (?:bread|donut|doughnut|loaf)s?$/, ""));
  const [first = ""] = words.map(stem);
  const starts = ({ name }: Item) => name.toLowerCase().startsWith(first) || (first.length >= 5 && slips(first, stem(tokens(name)[0]!)) <= 1);
  const rank = (item: Item) => (bare(item.name) === bare(query) ? 0 : !named.has(item) ? 4 : !byName.has(item) ? 3 : starts(item) ? 1 : 2);
  return [...hits].sort((a, b) => rank(a) - rank(b));
}

type Hits = { rows: Item[]; close: boolean };
const NONE: Hits = { rows: [], close: false };

const THEMES = custom.also.split(" ");
/** A theme word as typed. Short ones have to be exact: "flan" isn't "flag". */
const isTheme = (word: string) => THEMES.some((theme) => stem(theme) === stem(word)) || (word.length >= 7 && fair([word], custom.also));

/** The rows for the words that could name something. */
function match(page: Page, words: string[], text: string): Hits {
  if (words.length === 0) return NONE;
  const kinds = words.filter(kindOf);
  if (kinds.length > 0 && words.every((word) => kindOf(word) || word === "fresh")) {
    // "Artisan bread" is the artisan ones.
    const narrow = kinds.filter((word) => !PAGE_KINDS.has(kindOf(word)!));
    return { rows: [...new Set((narrow.length > 0 ? narrow : kinds).flatMap((word) => ofKind(page, kindOf(word)!)))], close: false };
  }
  const query = words.join(" ");
  const all = every(page, words);
  if (all.length > 0) {
    // "Hot dogs" are a food, and the bakery sells the bun. A cheesecake isn't a cake of that flavor.
    const another = ANOTHER_FOOD.test(query) || (words.includes("cake") && !/cheese/.test(query) && all.every((item) => /cheesecake/i.test(item.name)));
    return { rows: all, close: another };
  }
  if (page === "cakes" && NOT_OURS.test(text)) return NONE;
  if (page === "cakes") {
    const themes = words.filter(isTheme);
    const flavor = words.filter((word) => !themes.includes(word));
    if (themes.length > 0) return { rows: [...(flavor.some((word) => !kindOf(word)) ? every(page, flavor) : []), custom], close: false };
  }
  // Two things in one search, joined by a word, a comma, a slash or only a space.
  const parts = text.split(/\s*(?:,|&|\+|\/|\band\b|\bor\b|\bplus\b)\s*/i).map(meant).filter((part) => part.length > 0);
  if (parts.length > 1) {
    const each = parts.map((part) => every(page, part));
    if (each.every((rows) => rows.length > 0)) return { rows: [...new Set(each.flat())], close: false };
  }
  const alike = searchItems(pages[page].items.filter(nearWords), query, nearWords).filter((item) => fair(words, nearWords(item)));
  if (alike.length > 0) return { rows: alike, close: true };
  // Some of the words name something here. The rest go to the bakery in their own words.
  const named = words.filter((word) => !kindOf(word) && word !== "hot" && every(page, [word], (item) => `${item.name} ${item.also}`).length > 0);
  const kind = kinds.map((word) => kindOf(word)!).find((word) => !PAGE_KINDS.has(word));
  if (named.length > 0) {
    const together = every(page, named, nameText);
    const near = together.length > 0 ? together : [...new Set(named.flatMap((word) => every(page, [word], nameText)))];
    // "Sandwich rolls" are rolls, so a sandwich loaf isn't near.
    if (!kind || near.some((item) => new RegExp(`\\b${kind}\\b`).test(item.tags))) return { rows: near, close: true };
  }
  if (kind) return { rows: ofKind(page, kind), close: true };
  return page === "cakes" && kinds.length > 0 && !/\b(?:not|no|without)\b/i.test(text) ? { rows: [custom], close: true } : NONE;
}

/** The words that could name something. Figures and glue are out. */
function meant(text: string): string[] {
  // "5 dozen" and "2 tier" are counts. "4 in" and "9 grain" are names, and so is a figure at the end.
  const uncounted = text.replace(/(?<![\d/x×])\b\d{1,4}\b(?=[\s-]*\p{L})(?![\s-]*(?:in\b|inch|grain))/giu, " ").replace(/\b(?:two|three|four|five)(?=[\s-]+(?:tier|layer))/gi, " ");
  const words = tokens(uncounted.replace(/\b(?:without(?: the)?|minus)\s+ganache\b|\bganache[\s-]free\b/gi, "no ganache"));
  const kept = words.filter((word, i) => !GLUE.has(word) || (word === "whole" && words[i + 1] === "wheat") || (word === "no" && words[i + 1] === "ganache") || (word === "half" && words[i + 1] === "half") || (word === "half" && words[i - 1] === "half"));
  if (kept.length > 0) return kept;
  if (/dozen|\bbox|\bassort|\bmixed\b/i.test(text)) return ["dozen"];
  return words.filter((word) => /^(?:loaf|loaves)$/.test(word));
}

/** What someone eats or avoids that the kit's reader leaves to each site. */
const DIET_WORDS = /\b(?:gf|df|keto|paleo|diabet\w+|organic|low[ -]?(?:carbs?|sugar|fat|sodium|salt|cal\w*)|sugar[ -]?free|(?:not|less) (?:too |so |very )?sweet)\b/i;
/** Foods people ask to leave out that aren't on the kit's own list. */
const LEFT_OUT = new Set("sugar honey syrup cinnamon raisin custard rum animal marshmallow blueberry strawberry cherry lemon raspberry mango guava banana pumpkin apple berry fruit ube mocha coffee caffeine sprinkle frosting icing fondant topping filling glaze jelly jam seed".split(" "));
/** In everything a bakery makes, or in something its menu doesn't list by food. */
const BASICS = "milk|dairy|butter|cheese|cream|eggs?|soy|wheat|flour|yeast|lard|pork|ham|bacon|meat|beef|alcohol|liquor|gelatin|sesame|oil|shortening|salt|peanuts?|gluten|chicken|fish";
const NUTS = /\b(?:nuts?|walnuts?|pecans?|pistachios?|almonds?)\b/i;
const ALONE = new RegExp(`^(?:any )?(?:${BASICS})$`, "i");
/** "Which breads have milk?" A name with the food in it ("butter rolls") isn't a question about one. */
const ASKS_WHATS_IN = new RegExp(`^(?:which|what|any|do|does|is|are|has)\\b.*\\b(?:has|have|with|any|contains?|uses?|made (?:with|of|from)|in|got)\\b\\s+(?:any |the |real )?(?:${BASICS})\\b(?!\\s+(?:rolls?|bread|buns?|cookies?|pies?|puffs?|horns?|pudding|donuts?|cakes?|melt|sugar|cream|and sugar|frosting|icing|butter))|^(?:any|is there|are there) (?:any )?(?:${BASICS})\\b(?:\\s+(?:in|on|wash)\\b|\\??$)|^(?:${BASICS})\\s+(?:in|on)\\b`, "i");

const mentionsNuts = (item: Item) => /(?<!coco|do)nuts?\b|walnut|pecan|pistachio|almond/i.test(`${item.full} ${item.about ?? ""}`);
/** The item a question is about, by its whole name. */
function namedIn(page: Page, text: string): Item[] {
  const typed = new Set(tokens(text).map(stem));
  return pages[page].items.filter((item) => {
    const name = tokens(item.name).filter((word) => !kindOf(word));
    return name.length > 0 && name.every((word) => typed.has(stem(word))) && item !== custom;
  });
}

/** Allergies, diets, things to leave out, and what's in something. */
function diet(page: Page, typed: string): Pick<Found, "heading" | "rows" | "count" | "note"> | null {
  const names = pages[page].items.map(({ full }) => full);
  const ask = (text: string) => dietRequest(text.replace(/\b(?:without(?: the)?|minus|no)\s+ganache\b|\bganache[\s-]free\b/gi, " "), { names, isFood: (word) => LEFT_OUT.has(word) });
  const asked = ask(typed);
  const fixed = { heading: CANT_TELL, rows: [], count: 0 };
  // The bread page says this about all of its bread.
  if (page === "breads" && /\bpreserv/i.test(typed) && (!asked || asked.foods.every((food) => food === "preservative" || food === "added"))) {
    return { ...fixed, heading: "Crown Bakery says its bread has no added preservatives." };
  }
  if (asked?.kind === "suitable" && page === "breads") {
    const rest = typed.replace(/\b(?:v[ae]g[ae]ns?|plant[\s-]?based)(?:[\s-]*(?:friendly|ok|safe))?\b/gi, " ");
    if (rest !== typed && !ask(rest) && !DIET_WORDS.test(rest)) {
      const words = meant(rest).filter((word) => word !== "friendly");
      const named = words.length === 0 ? pages.breads.items : match("breads", words, rest);
      const marked = (Array.isArray(named) ? named : named.close ? [] : named.rows).filter(({ vegan }) => vegan);
      if (marked.length > 0) return { heading: "Marked vegan-friendly on the menu", rows: marked, count: marked.length };
    }
  }
  if (asked && asked.kind !== "contents") return fixed;
  if (DIET_WORDS.test(typed)) return fixed;
  // An almond cake isn't on the menu, so asking for one is a search like any other.
  const printed = [...typed.matchAll(new RegExp(NUTS, "gi"))].every(([nut]) => /^nuts?$/i.test(nut) || pages[page].items.some((item) => new RegExp(stem(nut), "i").test(`${item.full} ${item.about}`)));
  if (!asked && NUTS.test(typed) && !printed) return null;
  const only = meant(typed).every((word) => /^nuts?$/.test(word) || kindOf(word));
  const nuts = NUTS.test(typed) && (only || (!namedIn(page, typed).some(({ name }) => NUTS.test(name)) && !every(page, meant(typed), nameText).length));
  if (!asked && !nuts && !ASKS_WHATS_IN.test(typed) && !ALONE.test(typed.replace(/[?.!]+$/, ""))) return null;
  // "Made with butter" asks about butter, not the butter cookies.
  const isBasic = new RegExp(`^(?:${BASICS})$`, "i");
  const about = namedIn(page, typed).filter(({ name }) => !NUTS.test(name) && !tokens(name).every((word) => kindOf(word) || isBasic.test(word)));
  if (nuts || (asked && NUTS.test(typed))) {
    const kind = meant(typed).map(kindOf).find((word) => word && word !== "cake");
    // Every item whose printed words name nuts, or none: part of the list would be worse.
    if (about.length === 0) {
      const rows = pages[page].items.filter(mentionsNuts).sort((a, b) => (kind ? Number(b.tags.includes(kind)) - Number(a.tags.includes(kind)) : 0));
      return rows.length > 0 ? { heading: "The menu mentions nuts in", rows, count: rows.length, note: CANT_TELL.replace("We", "For anything else, we") } : fixed;
    }
    if (about.every(mentionsNuts)) return { heading: matches(about.length, typed), rows: about, count: about.length };
  }
  return { ...fixed, rows: about };
}

const matches = (n: number, typed: string) => `${n} ${n === 1 ? "match" : "matches"} for “${typed}”`;

/** What the bakery publishes about the shop, one rule for each question. */
const SERVICE: [RegExp, (page: Page, now: OrderClock, day?: number) => string | null, itemsToo?: boolean][] = [
  [/\bdeliver\w*\b|\bship(?:ping|s|ped)?\b/i, (page) => (page === "cakes" ? "Cakes can be delivered for a fee based on distance, with advance notice." : `The cake menu offers delivery. The ${page === "breads" ? "bread" : "donut"} menu doesn’t mention it.`)],
  [/\bdeposits?\b|\bdown ?payments?\b/i, (page, now) => (page === "cakes" ? "Cakes take a 50% deposit when you order, in the shop or online." : page === "breads" ? breadRule(now) : "The donut menu doesn’t mention a deposit.")],
  [/\b(?:hours|open|opens|opening|close|closed|closes|closing|what time|holidays?)\b(?!\s*face)/i, (_, now, day) => hoursRule(now, day)],
  [/\bhow (?:far|long|early|soon|much notice|many days)\b(?!.*\b(?:last|keep|good|stay|big)\b)|\b(?:in |far )?advance\b|\blead ?times?\b|\bcut ?off\b|\bdeadline\b/i, (page, now) => (page === "breads" ? breadRule(now) : page === "cakes" ? "Some cakes need 3 or 4 days. Each one says how many. Custom designs, large cakes and photos need notice too." : null), true],
  [/\bhow long (?:does|do|will|can|is)\b.*\b(?:last|keep|good|stay)\b|\b(?:stor(?:e|age)|freez\w*|refrigerat\w*|shelf life|expir\w*)\b/i, (page) => (page === "breads" ? "Use the bread within 2 to 3 days. Keep it cool and dry, or refrigerate or freeze it to keep it longer." : null)],
  [/\b(?:address|located|location|directions?|parking|where (?:is|are) (?:you|the (?:shop|store|bakery)))\b/i, () => "121 Route 10, at the Barrigada Tri-Intersection. Next to Shell/Foody’s, across from 76 Circle K."],
];
function breadRule(now: OrderClock): string {
  const { holiday } = rule({ item: { lead: "artisan" }, at: now });
  return `Order by 2 pm, with a deposit, for the next day. The four artisan breads take two days.${holiday === null ? "" : ` ${holidayNote(holiday, now.today)}, so call to check pickup days.`}`;
}
function hoursRule(now: OrderClock, day?: number): string {
  const next = nextShopDay(now);
  const near = day ?? next;
  if (holidayOn(near)) return `${holidayNote(near, now.today)}. The shop is open most holidays, so call first.`;
  return `${near === now.today || day === undefined ? `${doorsNote(now)}. ` : ""}The shop is open 6 am to 8 pm daily, including most holidays.`;
}

const TRADE = /\b(?:wholesale(?:rs?)?|restaurants?|bulk|hotels?|caf[eé]s?|cater(?:er|ers|ing)|kitchens?|resale|resell|(?:regular|standing|recurring) (?:orders?|supply)|supplier|school lunch(?:es)?|food trucks?)(?!\p{L})/iu;
const WORDS = "one two three four five six seven eight nine ten eleven twelve".split(" ");
/** 5 dozen breads, or 60 of them, is a regular order's size. */
function isRegular(page: Page, text: string): boolean {
  if (TRADE.test(text)) return true;
  if (page !== "breads") return false;
  const dozens = /\b(\d+|[a-z]+)[\s-]*(?:dozens?|doz)\b/i.exec(text)?.[1]?.toLowerCase() ?? "";
  const loose = /(?<![\d/x×-])\b(\d{2,4})\b(?!\s*(?:in\b|inch|"|x|×|people|guests|\/|dozen|doz))/i.exec(text)?.[1] ?? "";
  return (Number(dozens) || WORDS.indexOf(dozens) + 1) >= 5 || Number(loose) >= 60 || /\bhundreds?\b/i.test(text);
}

/** What a search on this page shows. It names what's on the menu and repeats the bakery's own rules. It never writes an answer. */
export function find(page: Page, query: string, now: OrderClock): Found {
  const typed = tidy(query);
  const base = { regular: false, only: false };
  const none: Found = { ...base, rows: [], heading: NO_MATCH, count: 0 };
  if (!typed) return none;
  const { items } = pages[page];

  // A name exactly as it's printed comes first, whatever else the words could mean.
  const printed = items.filter((item) => fold(item.full) === fold(typed) || fold(item.name) === fold(typed));
  if (printed.length > 0) {
    const rows = [...new Set([...printed, ...match(page, meant(typed), typed).rows])];
    return { ...base, rows, heading: matches(rows.length, typed), count: rows.length };
  }
  const food = diet(page, typed);
  if (food) return { ...base, ...food, only: true };

  const asked = read(page, typed, now);
  const { day, size, people, photo, sizeWords } = asked;
  const service = SERVICE.find(([words]) => words.test(typed));
  if (service) {
    // "How far ahead for a carrot cake" is answered on the carrot cake's own row.
    const about = service[2] ? namedIn(page, typed) : [];
    return { ...none, rows: about, count: about.length, heading: about.length ? matches(about.length, typed) : (service[1](page, now, day?.day) ?? NO_MATCH), only: true };
  }

  const regular = isRegular(page, typed);
  const words = meant(asked.rest);
  const cakeSize = size ?? sizeFor(people);
  const sized = (item: Item) => item === custom || /12x16/.test(item.tags);
  const bySize = !!sizeWords || people > 0;
  let hits = page === "cakes" && (bySize || photo || /\b(?:same day|ready[ -]made)\b/i.test(typed)) && words.every((word) => kindOf(word) === "cake") ? { rows: ofKind("cakes", "cake").filter((item) => sized(item)), close: people > 80 || (!!sizeWords && !size) } : match(page, words, asked.rest);
  // A tiered cake is made to order, so the form for one comes first.
  if (page === "cakes" && hits.rows.length > 1 && /\btier/i.test(typed)) hits = { ...hits, rows: [custom, ...hits.rows.filter((item) => item !== custom)] };
  if (photo) hits = { rows: [custom, ...hits.rows.filter((item) => item.about && words.some((word) => !kindOf(word)))], close: false };
  if (bySize && hits.rows.some(sized)) hits = { ...hits, rows: hits.rows.filter(sized) };

  // "No whole wheat" never lists the whole wheat, whatever the kit made of it.
  const unwanted = /\b(?:no|not|without|minus|except|hold the)\s+(.+)$/i.exec(typed.replace(/\b(?:no|without(?: the)?|minus) ganache\b/gi, " "))?.[1];
  const left = unwanted ? tokens(unwanted).filter((word) => !GLUE.has(word) && !kindOf(word)).map(stem) : [];
  const wanted = hits.rows.filter((item) => !tokens(`${item.full} ${item.about ?? ""}`).some((word) => left.includes(stem(word))));
  if (wanted.length === 0 && (hits.rows.length > 0 || /\b(?:no|without)\b/i.test(typed))) return { ...none, heading: CANT_TELL, only: true };
  hits = { ...hits, rows: wanted };

  const notes: string[] = [];
  const when = day?.day ?? (/\b(?:same day|ready[ -]made)\b/i.test(typed) ? now.today : undefined);
  if (when !== undefined && hits.rows.length > 0) {
    const order = (item: Item) => ({ item, size: cakeSize?.name, photo, day: when, at: now });
    const works = (item: Item) => !["too-soon", "not-made"].includes(rule(order(item)).conflict ?? "");
    // "Donuts for Sunday" leaves out the ube. One they named stays, with its rule.
    const named = words.some((word) => !kindOf(word));
    if (!named && !photo) hits = { ...hits, rows: hits.rows.filter(works).sort((a, b) => Number(!!b.days) - Number(!!a.days)) };
    else if (!hits.rows.some(works)) hits = { ...hits, close: true };
    const lines = new Set(hits.rows.map((item) => conflictLine(order(item))));
    const [line] = lines;
    if (lines.size === 1 && line) notes.push(line);
    else if (holidayOn(when)) notes.push(`${holidayNote(when, now.today)}. The shop is open most holidays, so call first.`);
    else if (page === "cakes" && when === now.today && cakeSize && hits.rows.some(sized)) notes.push(`In the shop today at ${cakeSize.name}: ${cakeSize.stock ? cakeSize.stock[0]!.toLowerCase() + cakeSize.stock.slice(1) : "every flavor needs notice"}.`);
  }
  if (page === "cakes") {
    if (people > 80) notes.push("The largest size serves about 60 to 80.");
    if (sizeWords && !size) notes.push("Cakes come in 9 in round, 8 × 12, 12 × 16 and 18 × 24 in.");
    if (/\btier(?:s|ed)?\b/i.test(typed) && !/chiffon/i.test(typed)) notes.push("The menu calls its Ultimate cakes an “ideal choice for tiered cakes”.");
    if (/\bfillings?\b/i.test(typed)) notes.push(`Fillings: ${FILLINGS}.`);
    if (/\b(?:frostings?|icing)\b/i.test(typed)) notes.push(`Frostings: ${FROSTINGS}.`);
    if (/\b(?:fillings?|frostings?|icing)\b/i.test(typed)) hits = { rows: items.filter((item) => /Other fillings/.test(item.about ?? "")), close: true };
  }
  if (page === "breads") {
    if (/\b(?:un)?sliced?\b/i.test(typed)) {
      notes.push("Crown Bakery’s home page lists sliced loaves. The menu doesn’t say which.");
      if (hits.rows.length === 0) hits = { rows: ofKind("breads", "loaves"), close: true };
    }
    const inches = INCHES.exec(typed)?.[1];
    if (inches && !hits.rows.some((item) => item.full.includes(`${inches}"`))) {
      notes.push("French rolls come in 4 and 6 in, and French bread in 12 in.");
      hits = { rows: items.filter((item) => /\d"/.test(item.full)), close: true };
    }
  }
  const { rows, close } = hits;
  const heading = rows.length === 0 ? (notes.length > 0 ? notes.shift()! : NO_MATCH) : close ? `Closest matches for “${typed}”` : matches(rows.length, typed);
  return { ...base, rows, count: close ? 0 : rows.length, heading, note: notes.join(" ") || undefined, serves: page === "cakes" && people > 0 && !size && rows.some(sized) ? sizeFor(people) : undefined, regular };
}

/** The one cake a flavor field or a search names, if it names one. */
export function cakeNamed(text: string): Item | undefined {
  const words = tokens(text).filter((word) => !GLUE.has(word));
  if (words.length === 0) return undefined;
  const cakes = pages.cakes.items.filter((item) => item.about);
  const typed = new Set(words.map(stem));
  const whole = cakes.filter((item) => tokens(item.name).filter((word) => word !== "cake").every((word) => typed.has(stem(word)) || fair([word], text)));
  const longest = whole.sort((a, b) => b.name.length - a.name.length)[0];
  return longest && !/^(?:Chiffon|Sponge) Cake$/.test(longest.name) ? longest : whole.length === 1 ? whole[0] : undefined;
}

/** Words that can be left out of a message once the item is named on its own line. Nothing else ever is. */
const FILLER = new Set("a an the some any i we you do did does have got sell carry make bake is are there please pls plz thanks thank hello hi hey hafa adai want need like would id im looking order buy get of".split(" "));

/** Whether anything they typed isn't already said by the item's own title. */
export function leftOver(text: string, title: string, page: Page): boolean {
  const kind = page === "breads" ? /^(?:breads?|loaf|loaves)$/ : page === "donuts" ? /^(?:donuts?|doughnuts?)$/ : /^cakes?$/;
  const said = tokens(title);
  return tokens(text).some((word) => !FILLER.has(word) && !kind.test(word) && !said.some((there) => stem(there) === stem(word)) && !(word.length > 3 && !GLUE.has(word) && fair([word], title)));
}
