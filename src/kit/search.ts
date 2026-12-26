/** Whole words a kitchen types on purpose. They're never treated as a misspelling of something else ("pork" isn't "pockets"). */
const REAL_WORDS = new Set(
  ("bacon bag bake banana bar bean beef beer bleach board bowl box bread broom broth bucket bun butter cake can candy cheese chicken chili chip clam " +
    "cocoa coffee coke cola cone cookie corn crab cream cup curry dairy dish dough duck egg fish flour foam foil fork fries fruit fry garlic glove gravy " +
    "ham herb honey ice jam jelly juice ketchup knife lamb lard lemon lettuce lid lime liver mahi mango mask mayo meat milk mint mop mustard napkin " +
    "noodle nut oat oil olive onion orange pan paper pasta pea peach pear pepper pie pita pizza plate plum pork pot potato poultry ramen rice roll rum rye " +
    "salad salmon salsa salt sauce seafood shrimp soap soda soup soy spam spice spoon squid steak straw sugar syrup taco tape tea tide tofu tomato tongs " +
    "towel tray trash tuna turkey vinegar wafer water wine wing wipe wrap yeast yogurt").split(" "),
);

/** Everyday words in a request. They're never a misspelled product ("leave" isn't "loaf", "couple" isn't "coupe"). A product with the word in its name still matches. */
const EVERYDAY = new Set(
  ("cheap cheaper cheapest whichever either whatever wherever brunch breakfast wedding fiesta " +
    "about after again allow also always amount another anyone anything around asap away back been before behind being below best better between both bring " +
    "budget business call called came card care carry cash catch change charge check children church class clean clear close closed come cost could couple " +
    "customer daily date days deal deliver delivery different dine dinner does done door down drive drop during each early easy else email employee enough " +
    "even event ever every everyone everything extra family fast feed feel fill find fine first five folks follow food forget form four free fresh friday " +
    "friend from full game gather getting girl give glad goes going gone good great group grow guest half hall hand happen happy hard have hear heavy help " +
    "here high hold holiday home hope hotel hour house however hungry idea into item january just keep kids kind kitchen know large last late later learn " +
    "least leave left less letter light like line list little live local long look lose lots love lunch made make making many maybe mean meet member mind " +
    "mine minute monday money month more morning most move much must name near need never next nice night none note nothing number offer office often okay " +
    "once only open order other over paid part party people pick pickup place plan play please plenty price problem question quick quote ready really " +
    "receive regular rent repeat reply rest restaurant right road room rush safe same saturday save school seat seen sell send serve service serving share " +
    "ship shipping shop short should show side sign since size slow small some someone something soon sorry sort staff stand start stay still stock stop " +
    "store street such sunday supply sure table take talk team tell than thank that their them then there these they thing think this those thursday time " +
    "today together tomorrow tonight town travel truck tuesday under until upon used using usual very visit wait walk want warm wednesday week weekend " +
    "weekly well went were what when where which while whole will wish with without wonder work world would write year yesterday your").split(" "),
);

/** Words that start like another food but aren't it. Typing one more letter ("waterm") still finds the longer word. */
const FALSE_STARTS: Record<string, RegExp> = {
  butter: /^butter(?:nut|scotch|milk)/, can: /^can(?!s$|ned$|ner)/, corn: /^corned/, cup: /^cupcake/, egg: /^eggplant/, ham: /^hamburger/, ice: /^iceberg/,
  milk: /^milkfish/, nut: /^nut(?:meg|ella|rition)/, pan: /^pan(?:cake|try|ko|cetta)/, pea: /^pea(?:r|ch|nut)/, pepper: /^pepper(?:oni|mint)/, pine: /^pineapple/,
  rum: /^rump/, salt: /^saltine/, straw: /^strawberr/, tea: /^teaspoon/, water: /^watermelon/,
};

/** Lowercase, no accents, and every hyphen, slash, apostrophe or dot treated as a buyer would type it. */
export function fold(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’‘`.™®©]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

const UNITS: Record<string, string> = {
  oz: "oz", ounce: "oz", ounces: "oz",
  gal: "gal", gallon: "gal", gallons: "gal",
  lb: "lb", lbs: "lb", pound: "lb", pounds: "lb",
  ct: "ct", count: "ct", ml: "ml", mm: "mm", kg: "kg", in: "in", inch: "in", inches: "in", pk: "pk", pack: "pk",
};
const UNIT_AFTER_NUMBER = new RegExp(`(\\d) ?(${Object.keys(UNITS).sort((a, b) => b.length - a.length).join("|")})\\b`, "g");
const FILLER = new Set(["a", "an", "and", "of", "the", "for", "with", "x", "in"]);

/** Words as a buyer means them: "M&M's" is one name, "12 oz" one size, "2.5" one number, `9" x 9"` one shape. */
function words(text: string): string[] {
  const kept = text
    .replace(/(\d)\.(\d)/g, "$1p$2")
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .replace(/\b([a-z])\s?&\s?([a-z])(?=['’]?s?\b)/gi, "$1$2");
  return fold(kept)
    .replace(UNIT_AFTER_NUMBER, (_, digit: string, unit: string) => `${digit}${UNITS[unit]}`)
    .replace(/(\d) ?x ?(?=\d)/g, "$1x")
    .split(" ")
    .filter(Boolean);
}

/** "eggs" and "egg", "berries" and "berry" are one word. */
function single(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && /(?:[sxz]|ch|sh|o)es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

/** Letters added, dropped, changed or swapped with a neighbor to turn one word into the other. */
function slips(a: string, b: string): number {
  let before: number[] = [];
  let last = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const changed = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min((last[j] ?? 0) + 1, (row[j - 1] ?? 0) + 1, (last[j - 1] ?? 0) + changed);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, (before[j - 2] ?? 0) + 1);
      row.push(best);
    }
    before = last;
    last = row;
  }
  return last[b.length] ?? 0;
}

type Entry = { tokens: string[]; singles: Set<string>; joined: string[] };
const entries = new Map<string, Entry>();

function entryFor(text: string): Entry {
  const known = entries.get(text);
  if (known) return known;
  const tokens = words(text);
  const joined = tokens.flatMap((_, i) => [tokens.slice(i, i + 2), tokens.slice(i, i + 3)].filter((run) => run.length > 1).map((run) => run.join("")));
  const entry = { tokens, singles: new Set(tokens.map(single)), joined };
  entries.set(text, entry);
  return entry;
}

/** 4 for the word itself, 3 for its singular or plural, 2 for the start of one, 1 for two words typed as one, 0 for no match. */
function closeness({ tokens, singles, joined }: Entry, word: string, finished = false): number {
  if (tokens.includes(word)) return 4;
  if (singles.has(single(word))) return 3;
  // The T in "T-bone" is not the start of "Tyson".
  if (finished && /^\p{L}$/u.test(word)) return 0;
  const notThis = FALSE_STARTS[single(word)];
  if (tokens.some((t) => t.startsWith(word) && !notThis?.test(t))) return 2;
  const unit = UNITS[word];
  if (unit && tokens.some((t) => /^\d/.test(t) && t.endsWith(unit))) return 2;
  return word.length >= 3 && joined.some((run) => run.startsWith(word) && !notThis?.test(run)) ? 1 : 0;
}

/** Spelling slips needed to reach a word in this entry, or null. Numbers and sizes never bend. */
function slipsTo({ tokens, joined }: Entry, word: string): number | null {
  if (word.length < 4 || /\d/.test(word) || REAL_WORDS.has(word) || REAL_WORDS.has(single(word)) || EVERYDAY.has(word) || EVERYDAY.has(single(word))) return null;
  const allowed = word.length >= 7 ? 2 : 1;
  let best = allowed + 1;
  for (const target of [...tokens, ...joined]) {
    if (target[0] !== word[0] || target.length < word.length - allowed) continue;
    // Four letters are too few to guess at the start of a longer word.
    if (word.length > 4) best = Math.min(best, slips(word, target.slice(0, word.length + 1)), slips(word, target.slice(0, word.length)));
    if (target.length <= word.length + allowed) best = Math.min(best, slips(word, target));
  }
  return best <= allowed ? best : null;
}

function ranked<T>(items: readonly T[], score: (item: T) => number): T[] {
  return items
    .map((item, order) => ({ item, order, score: score(item) }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((row) => row.item);
}

/**
 * Find items by every word typed, in any order, closest first. When nothing matches, "rib eye"
 * is tried as "ribeye", and then small misspellings are forgiven ("avacado", "brocolli").
 * Put other names a buyer might use ("scallion" for green onion) into `textOf`.
 */
export function searchItems<T>(items: readonly T[], query: string, textOf: (item: T) => string): T[] {
  const typed = words(query);
  if (typed.length === 0) return [...items];
  const meant = typed.filter((w) => !FILLER.has(w));
  const asked = meant.length > 0 ? meant : typed;
  const every = (list: string[]) =>
    ranked(items, (item) => {
      const entry = entryFor(textOf(item));
      const scores = list.map((w, i) => closeness(entry, w, i + 1 < list.length));
      return scores.includes(0) ? 0 : scores.reduce((sum, n) => sum + n, 0);
    });

  const exact = every(asked);
  if (exact.length > 0) return exact;
  for (let i = 0; i + 1 < asked.length; i += 1) {
    const joined = every([...asked.slice(0, i), asked.slice(i, i + 2).join(""), ...asked.slice(i + 2)]);
    if (joined.length > 0) return joined;
  }

  const near = items.flatMap((item) => {
    const entry = entryFor(textOf(item));
    let total = 0;
    for (const [i, word] of asked.entries()) {
      if (closeness(entry, word, i + 1 < asked.length) > 0) continue;
      const needed = slipsTo(entry, word);
      if (needed === null) return [];
      total += needed;
    }
    return [{ item, total }];
  });
  const fewest = Math.min(...near.map((row) => row.total));
  return near.filter((row) => row.total === fewest).map((row) => row.item);
}
