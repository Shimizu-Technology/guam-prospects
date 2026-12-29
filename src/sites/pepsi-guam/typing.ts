/*
 * What to show while they are still typing. "Mount" is on its way to Mountain Dew and "mug ro" to Mug Root Beer, so the
 * beginning of a name counts as the name, and nothing says we couldn't find it until they stop. The search in lookup.ts
 * still has the last word, and a "no" is always its own to read.
 */
import { dietRequest } from "../../kit/diet";
import { refusals, turnsAway } from "../../kit/guard";
import { requestFor, inTheirWords } from "./ask";
import { PRODUCTS, type Product } from "./data";
import { kept, noneOf, turnedDown } from "./kept";
import { brandsIn, COLORED, lookUp as search, saysDrink, saysPack, type Found } from "./lookup";
import { WORDS } from "./names";

export { refused, turnedDown } from "./kept";


/** The search, and then a last look that nothing they turned down is on it. When we asked which they meant, `as` is their answer. */
export function lookUp(typed: string, picked?: string): Found {
  const [text, as] = [noneOf(typed), picked === undefined ? undefined : noneOf(picked)];
  const found = onlyThatPack(as ?? text, kept(as ?? text, search(text, as)));
  // "Kirin tea" and "regulator for CO2" turn nothing down, so there is no "no" to have read wrong.
  if (found.why !== "no" || found.hits.length + found.beside.length > 0 || AGAINST.test(text) || !(GEAR.test(text) || ONE_MORE.test(text)) || refusals(text).refused.length > 0) return found;
  return { ...found, unsure: false, why: undefined, elsewhere: true };
}
/** "Mug cans only", "strictly bottles of Dew", "Dew, twenty oz only". */
const A_PACK = "(?:(?:(?:12|20|twelve|twenty)[ -]?(?:oz|ounces?)\\.?)(?: (?:cans?|bottles?))?|cans?|bottles?|(?:fountain )?syrups?|bibs?|bag[ -]in[ -]box(?:es)?)";
const ONLY_THIS = new RegExp(`\\b(?:just|only|strictly|solely|exclusively)(?: (?:in|the|as|want|need|[a-z&]+ in))* (${A_PACK})(?![a-z\\d])|\\b(${A_PACK}),? (?:please |pls )?(?:only|strictly|exclusively|or nothing)\\b`, "i");
/** A pack said with "only" rules the others out of the close ones too. A drink with no size on record stays, since it may come that way. */
function onlyThatPack(text: string, found: Found): Found {
  const said = ONLY_THIS.exec(text);
  // Read in full, "Pepsi and Mug, Mug only in syrup" has already put the "only" with its own drink.
  if (!said || (found.exact && brandsIn(text).length > 1) || found.hits.length + found.beside.length === 0) return found;
  const pack = (said[1] ?? said[2]!).toLowerCase();
  // "Pepsi syrup only, and Dr Pepper cans" names another pack for another drink.
  const others = text.replace(said[0], " ");
  const form = (words: string) => (/syrup|bib|bag/i.test(words) ? "syrup" : /can|12|twelve/i.test(words) ? "can" : /bottle|20|twenty/i.test(words) ? "bottle" : undefined);
  const other = new RegExp(`\\b${A_PACK}(?![a-z\\d])`, "i").exec(others);
  if (other && form(other[0]) !== form(pack)) return found;
  const fits = ({ item }: { item: Product }) => !item.pack || item.pack.form === form(pack);
  const [hits, beside] = [found.hits.filter(fits), found.beside.filter(fits)];
  if (hits.length === found.hits.length && beside.length === found.beside.length) return found;
  return hits.length > 0 ? { ...found, hits, beside, exact: false } : { ...found, hits: [], beside: [], exact: false, strict: true, several: false, near: undefined, closest: undefined, showing: undefined, rest: undefined, without: undefined };
}

/** What goes with a fountain, asked for by itself. */
const GEAR = /^(?:[a-z\d&?' -]+ )?(?:regulators?|gauges?|hoses?|tubing|fittings?|valves?|nozzles?|pumps?|wrench(?:es)?|cups?|lids?|straws?|signs?|posters?|stickers?|menu boards?|t-?shirts?)(?: (?:for|to go with|with) [a-z\d&?' -]+)?[ ?.!]*$/i;
/** Another tea or water than ours: "Kirin tea". */
const ONE_MORE = /^(?:(?:do you (?:have|sell|carry)|have you got|any|some|need|looking for) )*[a-z]{3,}(?: (?:iced|green|milk|black|sparkling))? (?:teas?|waters?|juices?|coffees?|beers?|lemonades?)[ ?.!]*$/i;
const AGAINST = /[-✗✘❌]|\b(?:no|nah|nope|non|not|none|nothing|never|nobody|neither|nor|without|w\/o|except\w*|but|minus|less|skip|hold|omit|avoid|exclud\w*|cancel\w*|remov\w*|drop|stop|quit|scratch|leave|leaving|\w+n['’]?t|cannot|just|only|strictly|instead|rather|swap|sub|substitut\w*|switch|replac\w*|chang\w*|actually|banned|allerg\w*|free|out|off|over|wait|later|done|enough|plenty|already|too|lose|nix|cut|cutting|ditch|hates?|sick|tired|sans|zero|86|pass|sucks?|gross|nasty|worst|bad|wrong|mistake|return\w*|complain\w*|forget|ignore|last|used to|if|or|until|till|than|wala|ayaw)\b/i;

const LISTED = PRODUCTS.filter((p) => !p.last && !p.searchOnly);
/** "Bottles", "20 oz", "syrup". */
const formOf = (words: string) => (/\b(?:syrups?|bibs?|bag[ -]in[ -]box(?:es)?)\b/i.test(words) ? "syrup" : /\bcans?\b|\b(?:12|twelve)[ -]?(?:oz|ounce)/i.test(words) ? "can" : /\bbottles?\b|\b(?:20|twenty)[ -]?(?:oz|ounce)/i.test(words) ? "bottle" : undefined);
/**
 * Whether the whole list can be opened under words we held back. Only when each thing they named by a "no" is off it, and
 * the rest reads by itself. "Bottles won't fit" says no in a way nothing here has read, so there it's Ask alone.
 */
export function canOpen(text: string): boolean {
  if (!AGAINST.test(text) && COLORED.test(text)) return true;
  const parts = text.split(/[,;.!?\n]+|\b(?:but|and|so|because|since|bc|cuz)\b/i).map((part) => part.trim()).filter(Boolean);
  let gone = false;
  for (const part of parts) {
    const form = formOf(part);
    const brands = brandsIn(part);
    if (!AGAINST.test(part)) {
      const { hits, unsure } = lookUp(part);
      if (hits.length === 0 || unsure) return false;
      continue;
    }
    if (!form && brands.length === 0) return false;
    const named = LISTED.filter((p) => (!form || p.pack?.form === form) && (brands.length === 0 || brands.some((name) => p.name.includes(name))));
    if (named.length === 0 || named.some((p) => !turnedDown(text, p))) return false;
    gone = true;
  }
  return gone;
}

const ADDS = /\b(?:this|that|it|these|those|them|also|too|add|adding|plus|and|with|as well|along|same|other|else|both)\b|[&+]/i;

/** What says the next words take the place of the drink they tapped. */
const MAKE_IT = /\b(?:(?:make|switch|change|swap) (?:it|that|this|them|these|those|my order)(?: (?:to|for|into|out for|with|be|a|an|the))*|same(?: (?:thing|one|order|drink|amount|qty|quantity))?,? (?:but|only|just|except)(?: (?:in|with|as|make it|for|the))*|(?:i|we) (?:meant?|really want(?:ed)?)(?: to (?:say|ask for|order|get|type))?|(?:actually|no wait|wait|oops|sorry|correction|scratch that|second thoughts?|never ?mind|nvm)[, ]+(?:(?:make it|i want|we want|i need|we need|can (?:i|we) (?:get|have)|let['’]?s (?:do|get|go with)|do|just|the|a|an|some) )*)\b */i;

/**
 * For the Ask sheet: their words turn down the drink they tapped, or have moved on without naming it ("actually I want the
 * Mug instead", "not this one"). With no name to go by the kit only says whether they've moved on, and the search says
 * whether it's to this same row: "can I get Pepsi instead" is, and on the cans "the 20 oz bottles instead" isn't.
 */
export function movedOn(text: string, item: Product): boolean {
  if (turnedDown(text, item)) return true;
  // "Actually make it root beer", "same but in cans": what comes after is what they want in its place.
  const swapped = MAKE_IT.exec(text);
  if (swapped) {
    const to = text.slice(swapped.index + swapped[0].length).trim();
    const form = formOf(to);
    if (form && item.pack && item.pack.form !== form) return true;
    if (saysDrink(to) && !lookUp(to).hits.some((h) => h.item.id === item.id)) return true;
  }
  if (!turnsAway(text, "")) {
    // "2 cases of Mug by Friday" under Pepsi names only another row. "And 2 cases of Mug" adds one, and "this" is still the first.
    const pack = saysPack(text);
    if (ADDS.test(text) || !(pack || saysDrink(text))) return false;
    const { hits, rest, browse, unsure } = lookUp(text);
    if (hits.length === 0 || rest || browse || unsure || hits.some((h) => h.item.id === item.id)) return false;
    // "2 cases of Pepsi" is still about Pepsi when it's the syrup they tapped. "20 oz bottles" isn't about the cans.
    const drink = ({ name }: Product) => name.replace(/-Cola\b| syrup$/g, "");
    return pack || !hits.some((h) => drink(h.item) === drink(item));
  }
  // "Mug in 12 oz instead" finds the syrup only as the nearest thing, so that isn't the same row either.
  const { hits, differs } = lookUp(text.replace(/\binstead\b(?! of\b)/gi, "").trim());
  return Boolean(differs) || !hits.some((h) => h.item.id === item.id);
}

/** Any word that may turn a drink down or change an order. Then only the search itself says what to show. */
const TURNS = /\b(?:no|non|not|none|nothing|never|nope|forget|nvm|longer|any ?more|without|w\/o|except\w*|but|minus|skip|hold|omit|avoid|exclud\w*|cancel\w*|remove|drop|stop|scratch|leave|dont|don['’]t|doesnt|doesn['’]t|cant|can['’]t|wont|won['’]t|just|only|strictly|instead|swap|sub|substitute|switch|replace|change|actually|banned|allerg\w*|out|86)\b/i;

const plain = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’.]/g, "")
    .replace(/\n/g, " , ")
    .replace(/[,;+]/g, " , ")
    .replace(/[-/]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

/** Everything a drink goes by: the name on its row, its other names, and the sorts of drink it is. */
const CALLED: { words: string[]; item: Product }[] = PRODUCTS.flatMap((item) => {
  const { names = "", kinds = "" } = WORDS[item.id] ?? {};
  return [...new Set([item.name, ...names.split(","), ...kinds.split(",")].map((name) => plain(name).join(" ")).filter((name) => name && name !== "pepsico"))].map((name) => ({ words: name.split(" "), item }));
});
/** Said another way than any row has it, so the search itself says which rows they are. */
const ALSO = ["seven up", "mtn dew", "a and w root beer", "bag in box", "bottled water", "soft drinks", "sodas", "fountain syrup", "syrup boxes", "cans", "bottles", "12 oz cans", "20 oz bottles", "iced tea", "co2 tank", "carbon dioxide"].map((name) => ({ words: name.split(" "), name }));

/** Where in a name these words are, with the last one maybe only begun. */
const begins = (words: string[], name: string[], at: number) => words.every((w, i) => (i < words.length - 1 ? name[at + i] === w : name[at + i]?.startsWith(w)));

/** What only an old order names, and one flavor of the Gatorade that shares a row, come up when nothing else does. */
const aside = (item: Product) => item.last !== undefined || (item.searchOnly === true && item.id.startsWith("gatorade-"));
function startOf(words: string[], anywhere = words.join(" ").length > 2): Product[] {
  if (words.length === 0) return [];
  const first = CALLED.filter(({ words: name }) => begins(words, name, 0)).map(({ item }) => item);
  const also = ALSO.filter(({ words: name }) => begins(words, name, 0)).flatMap(({ name }) => lookUp(name).hits.map((h) => h.item));
  const inside = anywhere || first.length + also.length === 0 ? CALLED.filter(({ words: name }) => name.some((_, at) => at > 0 && begins(words, name, at))).map(({ item }) => item) : [];
  const all = [...new Set([...first, ...also, ...inside])];
  const listed = all.filter((item) => !aside(item));
  return listed.length > 0 ? listed : all;
}

const read = (f: Found) => f.hits.length > 0 && !f.unsure && !f.doubt && !f.question;
/** Another drink starts after one of these. */
const NEXT = /^(?:,|&|and|plus|with|also|of|some|x|cs|cases?|box(?:es)?|bibs?|packs?|\d+)$/;

function soFar(text: string): Product[] {
  const words = plain(text);
  for (let at = 0; at < words.length; at += 1) {
    const head = words.slice(0, at);
    if (at > 0 && at < words.length - 4) continue;
    const before = head.length > 0 ? lookUp(head.join(" ").replace(/ ,/g, ",").replace(/(?:[ ,&]|\band\b|\bplus\b)+$/, "")) : undefined;
    // "I need pep", "2 cs mug, mount".
    if (before?.searched && !(NEXT.test(head.at(-1)!) && (read(before) || head.every((w) => NEXT.test(w))))) continue;
    const rows = startOf(words.slice(at));
    if (rows.length === 0) continue;
    // "Mountain Dew c" may be Code Red, or cans of what they've said.
    const shorter = at === 0 && words.length > 1 && rows.every(aside) ? lookUp(words.slice(0, -1).join(" ")) : before;
    return [...new Set([...(shorter && read(shorter) ? shorter.hits.map((h) => h.item) : []), ...rows])];
  }
  // "Pepsi bo": the word they're on doesn't say anything yet, so what came before it stays.
  for (const less of [1, 2]) {
    const before = words.length > less ? lookUp(words.slice(0, -less).join(" ").replace(/ ,/g, ",")) : undefined;
    if (before?.searched && read(before)) return before.hits.map((h) => h.item);
  }
  return [];
}

/** The answer to show before they've stopped, or undefined when there is nothing to say yet. */
export function whileTyping(text: string, found: Found): Found | undefined {
  const now = begun(text, found);
  const left = now && kept(text, now, true);
  // With every row gone, the line that says so waits like the others.
  return left === now ? now : left?.unsure ? undefined : left;
}
function begun(text: string, found: Found): Found | undefined {
  if (!found.searched) return found;
  // "C" may be the start of "call us" and of a good deal else.
  const card = found.card !== undefined && /[a-z\d]{3}\W*$/i.test(text);
  // What we couldn't find, or have only near it, can wait until they're done.
  const calm: Found = { ...found, lost: [], unseen: undefined, differs: undefined, near: undefined };
  if (TURNS.test(text) || dietRequest(text)) return card ? found : read(found) ? calm : undefined;
  const words = plain(text);
  // Reading the start of a word takes several searches. In a long message that would slow the keys down, so it waits for the word.
  if (words.length > 25) return card ? found : read(found) ? calm : undefined;
  const joined = (items: Product[]): Found => {
    const shown = new Set(calm.hits.map((h) => h.item));
    const more = items.filter((item) => !shown.has(item));
    return { ...calm, hits: [...calm.hits, ...more.map((item) => ({ item, ask: requestFor(item, text) }))], beside: calm.beside.filter((h) => !more.includes(h.item)) };
  };
  if (read(found) && found.lost.length === 0) {
    // A whole name needs only the rows whose own name goes on from it: "Mountain Dew" and Baja Blast.
    const whole = CALLED.some(({ words: name }) => name.join(" ") === words.join(" "));
    const longer = PRODUCTS.filter((item) => !aside(item) && begins(words, plain(item.name), 0));
    return joined(whole ? [...longer, ...ALSO.filter(({ words: name }) => begins(words, name, 0)).flatMap(({ name }) => lookUp(name).hits.map((h) => h.item))] : startOf(words));
  }
  const rows = soFar(text);
  if (rows.length > 0) return { searched: true, exact: false, hits: rows.map((item) => ({ item, ask: requestFor(item, text) })), beside: [], several: false, unsure: false, lost: [], ask: inTheirWords(text, "Do you have this now, and what would it cost us?") };
  return card ? found : read(found) ? calm : undefined;
}
