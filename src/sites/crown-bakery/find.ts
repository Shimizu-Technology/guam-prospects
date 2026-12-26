import { fold, searchItems } from "../../kit/search";
import { custom, pages, type Item, type Page } from "./menu";
import { reading, type Need, type Reading, type Topic } from "./reading";
import { sizeFor, type Size } from "./sizes";

export { reading };

/** An answer the bakery has already published, or the honest lack of one. */
export interface Tell {
  title: string;
  line: string;
  /** Said by the phone sooner than by a message. */
  call?: boolean;
}

/** What a search turned up. Only `found` and `made` are counted. */
export interface Found {
  /** Called this, or sold in this kind or size. */
  found: Item[];
  /** Made with it: the word is in the recipe, not the name. */
  made: Item[];
  /** Something else worth seeing, under its own heading. */
  close: Item[];
  closeTitle?: string;
  tell?: Tell;
  /** The heading when nothing is found. */
  none: string;
  /** The cake size that serves as many as they said. */
  serves?: Size;
  /** A regular order: 5 dozen breads or more, or a trade word. */
  kitchen: boolean;
  /** They want a cake today, so the page's own answer to that comes first. */
  ready?: boolean;
}

type Hits = Pick<Found, "found" | "made" | "close" | "closeTitle">;
const NOTHING: Hits = { found: [], made: [], close: [] };
const CLOSE = "Not the same, but close";
const ASK_FIRST = "Their menu doesn’t say, so ask first";

/** On their own these are a food or drink the menu doesn't list, though a name here has the word in it. */
const ANOTHER_FOOD = /^(?:coffees?|milk|eggs?|chicken|sausages?|hot ?dogs?|(?:ham)?burgers?|sandwich(?:es)?|cream|ice cream|bacon|butter|cheese|nuts?|fruits?)$/i;
/** Real words and foods that are one letter from something on the menu. They're never read as a misspelling of it. */
const NOT_A_SLIP = new Set(
  ("what whats sale sales jello turon taro fritter fritters mixer cup cups cinnabon fruitcake fruitcakes halo haloo halal kosher mochi manapua hopia mamon flan flans lumpia croissant croissants macaron macarons macaroon macaroons cannoli cannolis beignet beignets cronut cronuts brownie brownies muffin muffins waffle waffles wafer wafers " +
    "crepe crepes cracker crackers crumpet crumpets baklava stollen babka panettone focaccia tortilla tortillas roti naan pita panini biscuit biscuits danish cobbler crumble custom doe pretzel pretzels tamales empanada empanadas tart " +
    "boat bear beach book ball balls race grave gluten mustard shirt short shorts sugarcane pizza pasta party parties horse house star stars pie pies pine plane pan pain rose roses ruby lime line lion mint mocha matcha mango peach peaches pear pears plum plums prune prunes raspberry cream spice slice").split(" "),
);
/** Near things, each with the words for what it isn't. */
const NEAR: Record<string, string> = {
  "pig-in-a-blanket": "sausage roll hotdog hot dog corn dog",
  "challah-jewish-braided-bread": "brioche",
  "twist-donuts": "cruller churro donut",
  "custard-topped-chocolate": "boston bavarian cream creme filled custard donut",
  "fresh-fruit-tart": "fruit pie",
  "fresh-fruit-cake": "fruitcake",
  "ube-cheesecake": "ube cake",
};
const nearWords = (item: Item) => Object.entries(NEAR).find(([key]) => item.id.includes(key))?.[1] ?? "";
const NOT_BAKED = /\b(?:balloons?|candles?|dress(?:es)?|cards?|flowers?|invitations?|hats?|toppers?|decorations?|gifts?|stands?|knives|plates?|boxes|catering)\b/i;
const OCCASION = /\b(?:birthday|b-?day|wedding|anniversary|graduation|party)\b/i;
const CAKE_WORD = /\b(?:cakes?|for|a|an|my|the|with|on|and|of)\b/gi;
const HOW = /\b(?:un)?sliced|toasted|warm|hot(?! ?dogs?)|frozen|homemade|soft|small|medium|large|big|mini|giant|whole(?! ?wheat)|round|plain|best|favou?rite|popular|good|nice\b/gi;

const tidy = (text: string) => text.replace(/\s+/g, " ").trim();
const stem = (word: string) => word.toLowerCase().replace(/s$/, "");
const tokens = (text: string) => fold(text).split(" ").filter(Boolean);

/** 50 isn't 500, and the 2 in 12 isn't a 2. */
const wholeNumbers = (query: string, text: string) => [...query.matchAll(/\d+/g)].every(([n]) => new RegExp(`(?<!\\d)${n}(?!\\d)`).test(text));
/** "Halo" has to be there as itself. */
const noSlips = (query: string, text: string) => {
  const real = tokens(query).filter((word) => NOT_A_SLIP.has(word));
  if (real.length === 0) return true;
  const there = new Set(tokens(text).map(stem));
  return real.every((word) => there.has(stem(word)));
};

/** Words in a description that aren't what a cake is made with. */
const recipe = (item: Item) =>
  (item.about ?? "")
    .replace(/Other fillings and frostings are available|Two or three layers|Three layers/gi, " ")
    .replace(/\b(?:light|rich|sweet|fresh|topped|covered|filled|coated|soaked|sprinkled|seasonal|optional|plain|pieces|slices|layer|swirl|contains|with|and|in|or|on|top|of|a)\b/gi, " ");

/** The words that name a kind of thing, and how it's tagged. */
const KINDS: [RegExp, string][] = [
  [/^breads?$/, "bread"], [/^(?:loaf|loaves)$/, "loaves"], [/^rolls?$/, "roll"], [/^buns?$/, "bun"], [/^(?:donuts?|doughnuts?)$/, "donut"], [/^cakes?$/, "cake"],
  [/^pies?$/, "pie"], [/^(?:cookies?)$/, "cookie"], [/^pastr(?:y|ies)$/, "pastry"], [/^scones?$/, "scone"], [/^turnovers?$/, "turnover"], [/^sweet breads?$/, "sweet breads"],
  [/^artisan(?: breads?)?$/, "artisan"],
];
export const kindOf = (query: string) => KINDS.find(([typed]) => typed.test(query.toLowerCase().trim()))?.[1];
const ofKind = (page: Page, kind: string) => pages[page].items.filter((item) => new RegExp(`\\b${kind}\\b`).test(item.tags));

/** A theme isn't a name, so the custom cake is found by its themes further down. Cream cheese icing isn't cheese. */
const called = (item: Item, query: string) => {
  const text = `${item.full} ${item.custom ? "" : item.also} ${item.tags}`;
  return /cream/i.test(query) ? text : text.replace(/cream cheese/gi, " ");
};

/** Names that are a whole product on their own, so "everything bagel" can point to the plain ones. */
const ONE_WORD = /^(?:bagels|siopao|hoagies|ciabatta|latiya|tiramisu|crinkles|eclairs|ensaymada|challah|cheesecake|cupcakes|rye|pumpernickel)$/i;
/** The thing they named, when the rest of what they asked for isn't on the menu. */
function namedIn(items: Item[], query: string, question = false): Item[] {
  const typed = new Set(tokens(query).map(stem));
  return items.filter((item) => {
    const name = tokens(item.name).filter((word) => !/^\d+$/.test(word));
    return (name.length > (question ? 0 : 1) || ONE_WORD.test(item.name)) && name.every((word) => typed.has(stem(word)));
  });
}

/** Everything on a page whose name, kind or recipe has these words. */
function plain(page: Page, query: string): Hits {
  if (!query) return NOTHING;
  const { items } = pages[page];
  const kind = kindOf(query);
  if (kind) return { ...NOTHING, found: ofKind(page, kind) };
  const name = (item: Item) => called(item, query);
  const cooked = (item: Item) => (/cream/i.test(query) ? recipe(item) : recipe(item).replace(/cream cheese/gi, " "));
  const both = (item: Item) => `${name(item)} ${cooked(item)}`;
  // "Ganache" doesn't ask for the one without it.
  const kept = items.filter((item) => !/\(No Ganache\)/.test(item.full) || !/ganache/i.test(query) || /no ganache/i.test(query));
  const all = searchItems(kept, query, both).filter((item) => wholeNumbers(query, both(item)) && noSlips(query, both(item)));
  const named = new Set(searchItems(all, query, name));
  const byName = new Set(searchItems(all, query, (item) => `${item.name} ${item.tags}`));
  const bare = (text: string) => stem(text.toLowerCase().replace(/ ?\d+"$/, "").replace(/ (?:bread|donut|doughnut|loaf)s?$/, ""));
  const opens = stem(query.split(" ")[0]!);
  const rank = (item: Item) => (bare(item.name) === bare(query) ? 0 : !byName.has(item) ? 3 : item.name.toLowerCase().startsWith(opens) ? 1 : 2);
  // A cheesecake isn't a cake of that flavor.
  const cheese = (item: Item) => /cheesecake/i.test(item.name) && /\bcakes?\b/i.test(query) && !/cheese/i.test(query);
  const found = all.filter((item) => named.has(item)).sort((a, b) => rank(a) - rank(b));
  const near = searchItems(items.filter((item) => nearWords(item)), query, nearWords).filter((item) => !named.has(item) && noSlips(query, nearWords(item)));
  const other = ANOTHER_FOOD.test(query);
  const close = [...(other ? found : found.filter(cheese)), ...near];
  return {
    found: other ? [] : found.filter((item) => !cheese(item)),
    made: all.filter((item) => !named.has(item)),
    close: all.length === 0 && close.length === 0 ? namedIn(items, query) : close,
    closeTitle: CLOSE,
  };
}

const THEMES = custom.also.split(" ");
/** A theme word as typed. Short ones have to be exact: "flan" isn't "flag". */
function isTheme(word: string): boolean {
  const plainWord = stem(word.normalize("NFD").replace(/[^\p{L}]/gu, ""));
  return THEMES.some((theme) => stem(theme) === plainWord) || (plainWord.length >= 7 && searchItems([custom], plainWord, () => custom.also).length > 0);
}

/** "Rye and ciabatta" is two things. */
const split = (page: Page, { typed }: Reading) => typed.split(/\s*(?:,|&|\+|\band\b|\bor\b|\bplus\b)\s*/i).map((part) => reading(page, part).rest).filter(Boolean);

const empty = ({ found, made, close }: Hits) => found.length + made.length + close.length === 0;

/** The items for the words that name something, with the counts, days and questions already taken off. */
function look(page: Page, rest: string, read: Reading): Hits {
  const { items } = pages[page];
  if (page !== "cakes") return plain(page, rest);
  if (!rest) return read.size || read.people || read.topics.has("sheet") ? { ...NOTHING, found: ofKind(page, "cake") } : NOTHING;
  // A birthday, a wedding or a theme is a cake made to order before it's any one flavor.
  const themes = rest.split(" ").filter(isTheme);
  const base = plain(page, rest);
  if (base.found.includes(custom) && themes.length === 0) return base;
  // Balloons and a dress share the occasion, not the shop.
  if (NOT_BAKED.test(rest)) return NOTHING;
  if (themes.length > 0) {
    const flavor = tidy(rest.split(" ").filter((word) => !themes.includes(word)).join(" ").replace(CAKE_WORD, " "));
    const asked = flavor ? plain(page, /cake/i.test(rest) && !/cupcake/i.test(rest) ? `${flavor} cake` : flavor) : NOTHING;
    const cakes = asked.found.filter((item) => item !== custom);
    if (cakes.length > 0) return { found: cakes, made: asked.made, close: cakes.some((item) => item.about) || /cup/i.test(flavor) ? [custom] : [], closeTitle: "For the theme or occasion" };
    const flavors = OCCASION.test(rest) && !flavor ? items.filter((item) => item.about) : [];
    return { found: [custom], made: [], close: flavors, closeTitle: "Or start with a flavor" };
  }
  // A one-off word in front of "cake" may be a theme or a character. A size or a question about cakes isn't.
  const unknown = /\bcakes?\b/i.test(rest) && !read.topics.has("otherSize") && !/\b(?:slices?|frosting|icing|pans?|mix)\b/i.test(rest) && rest.search(HOW) < 0 && empty(base);
  return unknown ? { ...NOTHING, close: [custom], closeTitle: "If it’s a theme or a photo" } : base;
}

/** Rows whose own words name the food they want left out are never offered, even as close. */
const silent = (items: Item[], needs: Need[]) => (needs.every(({ food }) => food) ? items.filter((item) => needs.every(({ food }) => !food!.test(`${item.full} ${item.about ?? ""}`))) : []);

const PLACE: Record<Page, string> = { breads: "breads", donuts: "donuts", cakes: "cakes, pies, pastries or cookies" };

/** What Crown publishes about the thing they asked. `today` is a weekday, 0 for Sunday. */
function tellFor(page: Page, read: Reading, hits: Hits): Tell | undefined {
  const has = (topic: Topic) => read.topics.has(topic);
  const cakes = page === "cakes";
  if (has("preservatives") && page === "breads") return { title: "No added preservatives.", line: "Crown Bakery’s breads are made without them. Use the bread within 2 to 3 days, or refrigerate or freeze it to keep it longer." };
  if (has("delivery"))
    return cakes ? { title: "Yes, cakes can be delivered.", line: "There’s a fee based on distance, and it needs advance notice." } : { title: "Delivery is on their cake menu.", line: `Their ${page === "breads" ? "bread" : "donut"} menu doesn’t mention it, so ask.` };
  if (has("photo")) return { title: "A photo can go on any cake size.", line: "Send it and order at least 24 hours ahead, longer for some flavors and sizes. A same-day print may be possible for a rush fee, if there’s staff for it." };
  if (has("writing")) return { title: "Yes, they can write on a cake.", line: "Pick out a ready-made one and tell them the words, or give the words and their color with an order." };
  if (has("keeping") && page === "breads") return { title: "Use bread within 2 to 3 days.", line: "It has no added preservatives, so keep it somewhere cool and dry. Refrigerate or freeze it to keep it longer." };
  if (has("deposit"))
    return cakes ? { title: "Cakes take a 50% deposit.", line: "Pay it when you order, in the shop or online." } : page === "breads" ? { title: "A deposit guarantees your bread.", line: "Order by 2 pm with a deposit for pickup the next day. Ask how much it is." } : undefined;
  if (has("price")) return { title: "Prices aren’t listed here.", line: "Ask the bakery, or call the shop.", call: true };
  if (has("ahead"))
    return page === "breads"
      ? { title: "By 2 pm for the next day.", line: "With a deposit, that guarantees it. Order the four artisan breads two days ahead. Most of the others are in the shop daily." }
      : cakes
        ? { title: "Some cakes need 3 or 4 days.", line: "Each cake says how many when you open it. Most flavors are ready made as 9-inch rounds, and custom designs need notice too." }
        : undefined;
  if (has("hours")) return { title: "Open 6 am to 8 pm, every day.", line: "That includes most holidays. On a big holiday, call first.", call: true };
  if (has("place")) return { title: "121 Route 10, Barrigada.", line: "At the Tri-Intersection, next to Shell/Foody’s and across from 76 Circle K." };
  if (has("sliced") && page === "breads") return { title: "Ask about slicing.", line: "The bread menu doesn’t say which loaves come sliced." };
  if (read.size && read.sentence && (!read.rest || kindOf(read.rest))) return { title: `${read.size.name} serves about ${read.size.serves.replace("–", " to ")}.`, line: `${read.size.short}.` };
  if (has("otherSize") && (cakes || hits.found.length + hits.made.length === 0)) return cakes ? { title: "Cakes come in four sizes.", line: "9 in round, 8 × 12 in, 12 × 16 in and 18 × 24 in." } : page === "breads" ? { title: "Rolls come in 4 and 6 in.", line: "Those are French rolls. The French bread is 12 in." } : undefined;
  if (has("sheet")) return { title: "Three rectangular sizes.", line: "8 × 12 in serves about 16 to 20, 12 × 16 in about 30 to 40, and 18 × 24 in about 60 to 80." };
  if (has("dozen") && page === "donuts" && !read.rest) return { title: "A dozen on their menu", line: "The Half-Half is half glazed, half chocolate. For any other mix, or a half dozen, ask." };
  return undefined;
}
const ONLY_FACTS = new Set<Topic>(["delivery", "price", "keeping", "deposit", "writing", "ahead", "hours", "place", "jobs"]);

/** What a search on this page answers. `today` is Guam's weekday, 0 for Sunday, for "today" on the donuts. */
export function find(page: Page, query: string, today?: number): Found {
  const read = reading(page, query);
  const { needs, topics, people, day } = read;
  const { items } = pages[page];
  const has = (topic: Topic) => topics.has(topic);
  const kitchen = read.trade || (page === "breads" && read.dozens >= 5);
  const answer = (hits: Hits, more: Partial<Found> = {}): Found => ({ ...hits, kitchen, none: `No match for that in the ${PLACE[page]}.`, tell: tellFor(page, read, hits), ...more });
  if (!tidy(query)) return answer(NOTHING);

  // A name exactly as it's printed comes first, whatever else the words could mean.
  const typed = fold(query);
  const printed = items.filter((item) => fold(item.full) === typed || fold(item.name) === typed);
  if (printed.length > 0) {
    const also = plain(page, read.rest || query);
    return answer({ ...also, found: [...printed, ...also.found.filter((item) => !printed.includes(item))], made: also.made.filter((item) => !printed.includes(item)) }, { tell: undefined, kitchen: false });
  }

  const { rest } = read;
  if (needs.length > 0) {
    const labels = needs.map(({ label }) => label).join(" or ");
    if (page === "breads" && needs.every(({ vegan }) => vegan)) {
      const marked = (rest ? plain(page, rest).found : items).filter((item) => item.vegan);
      if (marked.length > 0) return answer({ ...NOTHING, found: marked });
    }
    const named = kindOf(rest) || !rest ? [] : plain(page, rest).found.filter((item) => item !== custom);
    const custom_ = page === "cakes" && /cake/i.test(rest) && !/cupcake|cheesecake/i.test(rest) && rest.split(" ").some(isTheme);
    return answer({ ...NOTHING, close: custom_ ? [custom] : silent(named, needs), closeTitle: custom_ ? "Ask whether they can make this" : ASK_FIRST }, { none: needs.some(({ vegan }) => vegan) ? `Nothing here is marked ${labels}.` : `Their menu doesn’t say what’s ${labels}.` });
  }

  // Preservatives: the claim is for every bread.
  if (has("preservatives") && page === "breads") return answer({ ...NOTHING, found: (rest && !kindOf(rest) ? plain(page, rest).found : items).filter((item) => item.lead) });

  if (page === "donuts") {
    const on = day?.weekday ?? (day?.offset !== undefined && today !== undefined ? (today + day.offset) % 7 : undefined);
    if (on !== undefined) {
      const generic = !rest || kindOf(rest) === "donut" || /^specials?$/i.test(rest);
      const made = (item: Item) => !item.days || item.days.includes(on);
      if (generic) return answer({ ...NOTHING, found: items.filter(made).sort((a, b) => Number(!!b.days) - Number(!!a.days)) });
      const hits = plain(page, rest);
      if (hits.found.length > 0 && !hits.found.some(made)) return answer({ ...NOTHING, close: hits.found, closeTitle: "Made on other days" }, { none: "It isn’t made that day." });
      return answer({ ...hits, found: hits.found.filter(made) });
    }
    if (!rest && has("dozen")) {
      const half = items.filter((item) => /dozen/i.test(item.name));
      return answer({ ...NOTHING, found: half, close: items.filter((item) => !half.includes(item)), closeTitle: "Or pick from the list" });
    }
  }

  if (page === "cakes" && people > 80) return answer(NOTHING, { none: "The largest cake serves about 60 to 80.", tell: undefined });
  if (page === "cakes" && has("ready") && !has("photo") && (!rest || kindOf(rest) === "cake")) {
    // Two flavors need days of notice at any size, so they're never the ready-made one.
    const quick = [...items.filter((item) => item.about && !(item.notice && !item.notice.from)), ...items.filter((item) => item.stocked)];
    return answer({ ...NOTHING, close: quick, closeTitle: "Most of these are ready made" }, { ready: true, tell: undefined });
  }

  // "Do you deliver cakes" is answered by the fact, not by 38 cakes.
  if ([...topics].some((topic) => ONLY_FACTS.has(topic)) && (!rest || kindOf(rest))) return answer(NOTHING, { none: "That’s one for the bakery." });
  if (has("photo") && page === "cakes") {
    const flavor = rest && !kindOf(rest) ? plain(page, rest) : NOTHING;
    return answer({ found: [...flavor.found.filter((item) => item !== custom), custom], made: flavor.made, close: [] });
  }
  if (page === "breads" && has("sliced")) {
    const bare = tidy(rest.replace(/\bsliced\b/gi, " "));
    const asked = !bare || kindOf(bare) ? ofKind(page, "loaves") : plain(page, bare).found;
    if (asked.length > 0) return answer({ ...NOTHING, close: asked, closeTitle: kindOf(bare) || !bare ? "The loaves" : ASK_FIRST });
  }

  let hits = look(page, rest, read);
  // What it's for ("for 40 sandwiches") is left out if it finds nothing.
  if (hits.found.length + hits.made.length === 0) {
    const purpose = /\s+for\s+.+$/i.exec(read.typed);
    const before = purpose ? reading(page, read.typed.slice(0, purpose.index)).rest : "";
    const without = before && before !== rest ? look(page, before, read) : NOTHING;
    if (without.found.length + without.made.length > 0) hits = without;
  }
  // Two things in one search: each is looked up on its own.
  const parts = hits.found.length === 0 ? split(page, read) : [];
  if (hits.made.length === 0 || parts.every((part) => /\b(?:cakes?|pies?|breads?|rolls?|buns?|cookies?|donuts?|scones?)\b/i.test(part))) {
    if (parts.length > 1) {
      const each = parts.map((part) => plain(page, part).found.filter((item) => item !== custom));
      const together = [...new Set(each.flat())];
      if (together.length > 0) hits = { ...NOTHING, found: together };
    }
  }
  // "Warm sourdough": they sell the sourdough, and don't say it comes warm.
  if (empty(hits)) {
    const bare = tidy(rest.replace(HOW, " "));
    const bigger = page === "cakes" ? tidy(rest.replace(/\b(?:small|medium|large|big|round)(?:er)?\b/gi, " ")) : rest;
    if (bigger !== rest && bigger && !kindOf(bigger) && look(page, bigger, read).found.length > 0) {
      hits = look(page, bigger, read);
      topics.add("otherSize");
    } else if (bare !== rest && bare && !kindOf(bare)) hits = { ...NOTHING, close: look(page, bare, read).found, closeTitle: CLOSE };
    else if (kindOf(bare) === "cake" && /round|small|medium|large|big/i.test(rest) && page === "cakes") {
      hits = { ...NOTHING, found: ofKind(page, "cake").filter((item) => item.about || item === custom) };
      topics.add("otherSize");
    }
  }
  // A question that names one thing is about that thing: "does the carrot cake have walnuts".
  if (hits.found.length === 0 && read.sentence && (hits.close.length === 0 || hits.closeTitle === CLOSE)) {
    const about = namedIn(items, rest, true);
    if (about.length > 0) hits = { ...NOTHING, found: about };
  }
  if (empty(hits) && has("otherSize") && page === "breads") hits = { ...NOTHING, close: items.filter((item) => /\d"/.test(item.full)), closeTitle: "The sizes they list" };

  const bySize = page === "cakes" && (!!read.size || has("sheet") || people > 0);
  const sized = (item: Item) => item === custom || /12x16/.test(item.tags);
  const serves = page === "cakes" && people > 0 && !read.size ? sizeFor(people) : undefined;
  if (bySize && (!rest || hits.found.some(sized) || hits.made.some(sized))) hits = { ...hits, found: hits.found.filter(sized), made: hits.made.filter(sized) };
  const forCake = !rest || [...hits.found, ...hits.made].some(sized);
  const ready = page === "cakes" && has("ready") && [...hits.found, ...hits.made].some(sized);
  return answer(hits, { serves: forCake ? serves : undefined, ready });
}

/** How what they typed bears on the thing they picked. */
export interface Typed {
  read: Reading;
  /** They only named it, its kind or its size, so there's nothing to repeat. */
  only: boolean;
  /** Every word describes this item. */
  fits: boolean;
  /** Some of the words name it, and the rest ask for something the menu doesn't say. */
  partly: boolean;
  /** "Which bread is vegan" was answered by the list they picked this from. */
  answered: boolean;
  size?: Size;
}

export function typedFor(item: Item, typed = ""): Typed | null {
  if (!tidy(typed)) return null;
  const read = reading(item.page, typed);
  const shown = `${item.name} ${item.double || item.name === "Ultimate Chocolate Cake" ? item.full : ""} ${item.custom ? "" : item.also} ${item.tags.replace(/vegan friendly|9 in round.*/g, " ")}`;
  const every = `${item.full} ${item.about ?? ""} ${shown} ${item.vegan ? "vegan friendly" : ""}`;
  // "Pumpkin pies for Christmas": what it's for doesn't have to describe the pie.
  const what = /^(.*?\S)\s+for\s+\S/i.exec(read.phrase)?.[1];
  const words = ((what && reading(item.page, what).rest) || read.rest).split(" ").filter((word) => tokens(word).length > 0);
  const inText = (word: string, text: string) => searchItems([item], word, () => text).length > 0 && noSlips(word, text);
  const known = words.filter((word) => inText(word, every));
  const listed = !read.rest || !!kindOf(read.rest) || /^(?:what|which)\b(?!['’]?s?\s+(?:is|does|in)\b)/i.test(read.typed);
  const needs = read.needs.filter(({ vegan }) => !(vegan && item.vegan));
  const parts = known.length < words.length && known.length > 0 ? split(item.page, read) : [];
  const several = parts.length > 1 && parts.every((part) => plain(item.page, part).found.length > 0);
  const fits = (known.length === words.length || several) && needs.length === 0;
  const counted = read.dozens > 0 || read.people > 0 || read.trade || needs.length > 0 || [...read.topics].some((topic) => !["ready", "otherSize", "preservatives"].includes(topic));
  const purpose = /\bfor\s+\S/i.test(read.bare);
  return {
    read,
    fits,
    only: fits && !several && !counted && !purpose && words.every((word) => inText(word, shown)),
    answered: read.sentence && listed && needs.length === 0 && !counted && !/\b(?:most|best|popular|favou?rite)\b/i.test(read.typed),
    partly: known.length > 0 || words.length === 0,
    size: item.page === "cakes" && (item.about || item.custom) ? (read.size ?? sizeFor(read.people)) : undefined,
  };
}
