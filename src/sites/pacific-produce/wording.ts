/** Small rewrites for matching only. What gets sent is always the buyer's own words. */

/** A kind of a food, typed on its own: "50 lb russets", "2 cs romas". */
const ALONE: [string, string][] = [
  ["russets?|idahos?|yukons?|yukon golds?|fingerlings?", "potatoes"],
  ["romas?|beefsteaks?|cherry toms|grape toms", "tomatoes"],
  ["fujis?|galas?|granny smiths?|honeycrisps?|red delicious|golden delicious|pink ladys?|pink ladies|mcintosh", "apples"],
  ["navels?|valencias?", "oranges"],
  ["cavendish", "bananas"],
  ["boscs?|anjous?|bartletts?", "pears"],
  ["vidalias?", "onions"],
];
const FOOD_OF = ALONE.map(([kinds, food]): [RegExp, string] => {
  const one = food.replace(/(?:(?<=o)es|s)$/, "");
  return [new RegExp(`(?<![\\p{L}'’-])(${kinds})(?![\\p{L}'’-])(?!(?:[ ,-]+\\p{L}+){0,2}[ ,-]+${one})(?<!\\b${one}(?:es|s)?,? (?:${kinds}))`, "giu"), food];
});

/** Every name of a kind, for knowing one when it's typed. */
export const KINDS = new Set(
  "russet idaho yukon fingerling roma beefsteak campari heirloom hothouse vine cherry grape fuji gala granny smith honeycrisp delicious mcintosh pink lady navel valencia cavendish bosc anjou bartlett vidalia crisp rolled hothouse greenhouse"
    .split(" ")
    .flatMap((w) => [w, w.endsWith("y") ? `${w.slice(0, -1)}ies` : `${w}s`]),
);

const MANY = "(?:mix(?:ed)?|assort(?:ed|ment)?|tri|three|3|multi|different|all|rainbow|stop ?light|variety)";
const PEPPERS = "(?:(?:sweet |bell )*peppers?|capsicums?)";

const REWRITES: [RegExp, string][] = [
  [/\bchil+i(?:e?s)? (?:but )?(?:with )?(?:no|without|w\/o) (?:any |the )?beans?\b/gi, "chili con carne"],
  [/\b(?:less|minus) the (?=(?:red|green|yellow|orange) ?(?:$|[\n.,;]|ones?\b))/gi, "except the "],
  [/\b(?:yellow ?fin|blue ?fin|big ?eye|skipjack|albacore) (?=tuna)/gi, "ahi "],
  // The list has four colors of bell pepper, so "mixed" is all of them.
  [new RegExp(`\\b${MANY}(?:[ -]?(?:colou?r(?:ed|s)?|pack|case))?,?(?: of)? (?=${PEPPERS})`, "gi"), ""],
  [new RegExp(`\\b(${PEPPERS})[\\s,(-]*(?:in )?${MANY}(?:[ -]?colou?r(?:ed|s)?)?\\b\\)?(?=\\s*(?:$|[,.;\\n]|please|pls|thanks|for|and))`, "gi"), "$1"],
  // "Half fresh carrots, half frozen": two lines of the order.
  [/[,;]?\s*(?:and )?\bhalf (?=(?:fresh|frozen|canned|red|green|yellow|orange|brown|powdered)\b)/gi, ", "],
  [/\b(?:neither|none)(?: one| of (?:them|those|these|it))?,? (?:is |are |to be )?(?=(?:canned|frozen|fresh)\b)/gi, "not "],
  // The reason after a no: "skip watermelon, too heavy".
  [/(\b(?:no|not|without|skip|leave out|hold the|omit|cancel) [^\n.;,()]{3,40}),\s*(?:(?:it|they)(?:['’]?s|['’]?re| is| are) )?too (?!much|many)\p{L}{3,10}(?=\s*(?:$|[\n.;,)]))/giu, "$1"],
  [/\bbaby[ -]back (?=ribs?\b)/gi, ""],
  [/\bnothing (frozen|fresh|canned) for (?:the |my |our )?(?=\p{L}{3})/giu, "not $1 "],
  // "We can pick up in Harmon" has no can in it.
  [/\bcan (?=(?:also |just |always |still )?(?:pick|come|swing|collect|drive|grab|meet|pay|stop)\b)/gi, "could "],
  // Slips that spell another word.
  [/\bsaus[es]\b(?!s)/gi, "sauce"],
  [/\baple(s?)\b/gi, "apple$1"],
  [/(?<=\b(?:brown|white|wild|jasmine|calrose|lb|lbs|sacks?|bags?) )rise\b/gi, "rice"],
  [/(?<=\b(?:luncheon|lunch|deli|stew|beef|beef stew|ground) )meet\b/gi, "meat"],
  [/\bgrn\b/gi, "green"],
  [/\b(?:bef|beff|beeef|befe|baef)\b/gi, "beef"],
  [/\bportag(?:ee|i|ie|ee?s)\b/gi, "portuguese"],
  // "Frozen vegetables, specifically peas": the ones they name are the ones they want.
  [/\b(?:(frozen|fresh|canned) )?(?:vegetables?|veggies|veg|fruits?|produce|meats?|snacks?|goods|foods?|items|pastas?)\b[,:]?\s*(?:specifically|especially|particularly|in particular|namely|mainly|mostly|like|such as|e\.?g\.?,?)[,:]?\s+(?=\p{L}{3})/giu, "$1 "],
  [/\bbut (?=(?:only|just)\b)/gi, ""],
  // "Tuna in water, not oil" is about how it's packed.
  [/(\b(?:packed )?in water\b)[,;]?\s*(?:and |but )?(?:not|no) (?:in |the )?oil\b/gi, "$1"],
  [/\bfrench[ -]cut (?=\p{L}{3})/giu, "cut "],
  [/\b(?:no|not|except|skip) (?:the )?(beef|chicken|shrimp)[ -]flavou?r(?:ed|s)? ((?:cups? (?:of )?)?noodles?|ramen)/gi, "$2 except $1"],
  [/(?<=\p{L}{3}),? though(?=\s*(?:$|[.,;!\n]))/giu, ""],
  // "Everything canned but the chili."
  [/\b((?:every(?:thing)?|any(?:thing)?|all)\b[^,.;\n]{0,40}?) but (?=(?:the |your |any )?(?!not\b|no\b|only\b|just\b|we\b|i\b|please\b|don|can|it\b|they\b|skip\b|leave\b|hold\b|make\b|send\b|need\b|with)\p{L}{3,} ?\p{L}* ?\p{L}*\s*(?:$|[.,;!\n]|please|pls|thanks))/giu, "$1 except "],
  [/\ball (?:of )?(?:your |the |ur )?(frozen|fresh|canned) (?:stuff|goods|foods?|items|things|products)(?=[, ]+(?:except|but|besides|minus)\b)/gi, "everything $1"],
  // The two are asked for by name, so what's left out can be read against each.
  [/\b(?:(?:everything|anything|all)(?: of)?(?: your| the| ur)? frozen(?: (?:stuff|goods|foods?|items|things|products))?|frozen (?:stuff|goods|foods?|items|things|products))(?=[,.; ]+(?:(?:and |but )?(?:except|excluding|besides|minus|no|not|without|skip|hold)|but(?! (?:i|we|only|just)\b))\b)/gi, "frozen meats, frozen vegetables, frozen fish sticks"],
  [/\b(?:(?:everything|anything|all)(?: of)?(?: your| the| ur)? fresh(?: (?:stuff|goods|foods?|items|things|products))?|fresh (?:stuff|goods|foods?|items|things|products))(?=[,.; ]+(?:(?:and |but )?(?:except|excluding|besides|minus|no|not|without|skip|hold)|but(?! (?:i|we|only|just)\b))\b)/gi, "fresh vegetables, fresh fruit"],
  [/\b(?:everything|anything|all) canned(?= (?:except|but|besides|minus)\b|\s*$)/gi, "canned goods"],
  [/\b(?:how(?:['’]s| is) (?:the|your) )?(chicken|beef) stock\b(?! (?:up|low|out|level|left|on hand))/gi, "$1 broth"],
  [/\bcanned (?:stuff|things)(?=[, ]+(?:except|but|besides|minus|no|not|without)\b)/gi, "canned goods"],
  // A party, not the cut of pork.
  [/(?<!\bpork )\bpicnic\b(?! (?:ham|shoulder|roast|cut|pork))/gi, "party"],
  [/\blookin['’]?(?= (?:for|to)\b)/gi, "looking"],
];

/** Thanks at the very end. "Celery, no thanks" is a no, so that one stays. */
const BYE = /(?<!\b(?:no|nah|nope|not)[,.]?\s*)(?<=[\p{L}\d).]{2}|\s\d)(?:[\s,.!;-]+(?:(?:many )?thanks|thank you|thx|tnx|thnx|tnks|tks|thanx|ty|please|pls|plz|hi|hello|hey|po|salamat|si yu['’]?[ou]s ma['’]?[aå]?se['’]?)(?: (?:so much|very much|again|a lot))?)+[\s.!]*$/iu;

/** A greeting or a "please" ahead of everything else. It never changes what comes after it. */
const FIRST = /^\W*(?:(?:hi+|hello|hey+|please|pls|plz|thanks|thank you|thx|tnx|thnx|tnks|tks|thanx|ty|salamat po|salamat|po(?=[ ,]+\p{L})|hafa adai|(?:good )?(?:morning|afternoon|evening)|kumusta|buenas)\b[\s,.!-]*)+(?=\p{L}{2}|\d)(?!(?:its|it['’]s|this|from|back|(?<!\b(?:hi+|hello|hey+|please|pls|plz)[\s,.!-]*)for|so|again|very|to|team|all|everyone|guys|there)\b)/iu;
/** "No problem, 2 cs carrots": said to a person. */
const EASY = /(^|[\n.;,!?]\s*)(?:no (?:big )?(?:problem|prob|worries|issue|rush|biggie|deal|sweat)s?|not (?:a|an) (?:problem|issue|big deal))(?=\s*(?:$|[.,;!\n]))/gi;

/** "Carrots and broccoli, both fresh", "all of it canned", "everything frozen please": one word about every food in the order, the same as "fresh only". */
const EVERY = /([\n.;,:(]\s*|\s[-–—]\s*|\s|^)(?:(?:and|but|make|want|need|they|these|those|it)(?:['’]?s)? )*(?:both|all|everything|every ?one|every item|each|the lot|the whole (?:order|thing))(?: of (?:it|them|those|these|that|the order))?(?: (?:to be|should be|must be|(?:has|have) to be|needs? to be|is|are|in|as|preferably|please|pls))* (fresh|frozen|canned|tinned|dry|dried)(?: (?:please|pls|ones?|stuff|only|items?))*(?=\s*(?:$|[\n.,;:!)]|\b(?:please|pls|plz|thanks|thank|thx|tnx|if|for|by)\b))/giu;
const forAll = (text: string, isFood: (words: string) => boolean) =>
  text.replace(EVERY, (all: string, before: string, how: string, at: number) => (isFood(`${text.slice(0, at)} ${text.slice(at + all.length)}`) ? `${/^\s*$/.test(text.slice(0, at)) ? "" : before.trim() ? before : ", "}${how} only` : all));

/** "Corn and green beans, all of it canned", when nothing here comes that way: the same thing said of each food by name. Null when it wasn't said of all of them. */
export function sayEach(text: string, split: (order: string) => string[]): string | null {
  const how = [...text.matchAll(EVERY)][0]?.[2];
  return how ? split(text.replace(EVERY, "\n")).map((part) => `${how} ${part}`).join("\n") : null;
}

/** How it's served, in front of what's on it: "fiesta plates chicken and ribs", "hotel pans of chili". A paper plate is something to buy. */
const SERVED = /(?<!\b(?:paper|plastic|foam|styrofoam|foil|alumin\p{L}+|tin|disposable|compostable|baking|sheet|cake|pie|muffin|cooking|sauce|frying|roasting|serving|metal|steel|glass|empty)[ -])(?:\b(?:fiesta|party|lunch|dinner|breakfast|catering|catered|banquet|buffet|wedding|mixed|hotel|steam(?: table)?|half|full|big|large|small)[ -])*\b(?:plates?|platters?|trays?|bento(?: box(?:es)?)?s?|pans?|chafing dish(?:es)?)(?: (?:of|with|w\/|full of))?\s+(?=((?:[\p{L}'’-]+\s*){1,3}))/giu;
const servedOn = (text: string, isFood: (words: string) => boolean) =>
  text.replace(SERVED, (all: string, next: string, at: number) => (/^(?:for|and|or|to|the|liners?|covers?|lids?|racks?|with|please|pls)\b/i.test(next) || !isFood(next) ? all : /\d\s*$/.test(text.slice(0, at)) || !text.slice(0, at).trim() ? " " : ", "));

const DONT = "(?:do not|don['’]?t|did not|didn['’]?t)";
/** A "no" that comes after the food: "bacon is the one I don't want", "wings and ham didn't sell". `out` is only one when nothing asks for more of it. */
const NO_AFTER = new RegExp(
  `(^|[\\n.;!?]\\s*)([^\\n.;!?]{2,120}?),?\\s*(?:(?:\\b(?:is|are|was|were)|(?<=\\p{L})['’]s) (?:(?:the|a|an) )?(?:only )?(?:ones?|things?|items?|kinds?) (?:that |which )?(?:i|we) (?:really |actually )?${DONT} (?:want|need|like|use)|\\b(?:that |which )?(?:i|we) (?:really |actually )?(?:do not|don['’]?t) (?:want|need)|\\b(?:is not|isn['’]?t|are not|aren['’]?t) what (?:i|we)(?:['’]?(?:re|m)| are| am)? (?:want|need|after|looking for|asked for|ordered)|\\b(?:is|are) (?:a |an )?(?:(?:big |hard |total )?(?:no[- ]?go|nope)|off (?:the|my|our|this) (?:list|menu|order))|\\b(?:did not|didn['’]?t|never) (?:sell|move)|\\b(?<out>(?:is|are) (?:all )?out))(?: (?:any ?more|at all|well|here|for us|this time|today|right now|this week))?(?=\\s*(?:$|[\\n.;,!?]))[.,;!?]*`,
  "giu",
);
const BARE = /\d|\b(?:need|want|send|get|give|order|add|please|pls|no|not|skip|without)\b/i;
const SKIPPED = /(?:\b\d+ *(?:cs|cases?|bx|box(?:es)?|lbs?|bags?|ctns?|pcs?)? *(?:of )?)?([^,;.\n()\d]{2,48}?)\s*\((?:please |pls )?(?:skip(?: it| this| that)?|none|no|omit|leave (?:it )?out|not needed|(?:do not|don['’]?t) (?:need|want|send)(?: it)?)\)/giu;

/** Each food turned down after its name is moved to the end as a plain "no", so what they do want is read first. */
export function noAfterName(text: string, isFood: (words: string) => boolean): string {
  const noes: string[] = [];
  const left = text
    .replace(NO_AFTER, (all: string, start: string, said: string, ...found: unknown[]) => {
      const out = (found.at(-1) as { out?: string }).out;
      const at = found.find((it) => typeof it === "number") as number;
      const after = text.slice(at + all.length);
      if (out && after.trim() && !isFood(after)) return all;
      const pieces = said.replace(/\bpork (?:and|&|n|'n'?) beans\b/gi, "pork beans").split(/(\s*(?:,|&|\+|\band\b|\bor\b)\s*)/i);
      // "Romaine, bacon I don't need" is only about the bacon. "Romaine and bacon" is about both.
      const joined = /&|\+|and|or/i.test(pieces.at(-2) ?? "") || /\bare\b|aren/i.test(all.slice(start.length + said.length));
      const refused: string[] = [];
      while (pieces.length > 0) {
        const piece = pieces.at(-1)!.trim().replace(/^(?:(?:please|pls|plz|hi|hello|hey|thanks|thank you|thx|tnx|sorry|ok|okay|actually|so|also|but|the|our|your)[\s,]+)+/i, "");
        if (!piece || BARE.test(piece) || !isFood(piece)) break;
        refused.unshift(piece);
        pieces.splice(-2);
        if (!joined) break;
      }
      if (refused.length === 0) return all;
      noes.push(...refused);
      return `${start}${pieces.join("").replace(/[\s,&+]+$/, "")}${pieces.length > 0 ? "\n" : ""}`;
    })
    .replace(SKIPPED, (all: string, what: string) => (isFood(what) ? (noes.push(what.trim().replace(/^(?:and|&)\s+/i, "")), " ") : all))
    .replace(/(\+[^\n;]*?)\s+[-–—]\s*(?=(\p{L}[\p{L} ]{1,40}))/giu, (all: string, before: string, what: string) => (isFood(what) ? `${before}\nno ` : all));
  if (noes.length === 0) return left;
  const rest = left.replace(/^[\s,.;]+/, "").replace(/(?:\s*,){2,}/g, ",").replace(/[\s,;.!]+$/, "");
  return `${rest}${rest ? ", " : ""}${noes.map((no) => `no ${no}`).join(", ")}`;
}

/** What they meant, in words the list knows. */
export const asMeant = (typed: string, isFood: (words: string) => boolean) => {
  // "Both carrots and broccoli frozen" is the same as "carrots and broccoli, both frozen".
  const text = noAfterName(typed, isFood).replace(/\bboth ([\p{L} ]{3,40}? (?:and|&|n) [\p{L} ]{3,40}?) (fresh|frozen|canned)\b/giu, "$1, both $2");
  const all = text.replace(BYE, "");
  const own = all.replace(FIRST, "").replace(EASY, "$1").replace(/^[\s,.;!]+(?=\S)/, "");
  const plain = servedOn(forAll(isFood(own) || /^no\. ?\d/i.test(own) ? own : all, isFood), isFood);
  // "Cup noodles, no beef flavor": the one that says beef.
  const flavors = /noodles?\b|\bramen\b/i.test(plain) ? plain.replace(/\b(beef|chicken|shrimp)[ -]flavou?r(?:ed|s)?\b(?=\s*(?:$|[,.;!\n]|(?:and|or|nor|please|pls)\b))/gi, "$1") : plain;
  return FOOD_OF.reduce((left, [kind, food]) => left.replace(kind, `$1 ${food}`), REWRITES.reduce((left, [from, to]) => left.replace(from, to), flavors));
};

const NAY = "no|not|out|skip|remove|cancel|drop|exclude|excluding|except|minus|without|leave out|(?:do not|don['’]?t) (?:need|want|send|include)";
const YEA = "yes|in|need|want|send|add|include|including|keep|ok|okay";
const LABEL = new RegExp(`(^|[\\n;,./|]|\\s[-–—]|\\s(?=(?:exclud|except|minus|without|yes|no)))\\s*(?:(${NAY})|(${YEA}))\\s*(?::|=|\\s[-–—](?=\\s))\\s*(?!\\d)`, "giu");

/**
 * "NO: corn, potatoes / YES: carrots, celery". A label speaks for its whole line, or for every line under it, until the next label.
 * Null when there's no such list.
 */
export function labelled(text: string): { wanted: string; refused: string[] } | null {
  const marks = [...text.matchAll(LABEL)];
  if (!marks.some((mark) => mark[2])) return null;
  const refused: string[] = [];
  let wanted = text.slice(0, marks[0]!.index);
  marks.forEach((mark, i) => {
    const said = text.slice(mark.index + mark[0].length, marks[i + 1]?.index ?? text.length);
    if (!mark[2]) {
      wanted += `\n${said}`;
      return;
    }
    // The list stops where the line or the sentence does.
    const stop = said.trimStart().search(/\n|[.;](?=\s|$)|\s[/|]\s/);
    const list = stop < 0 ? said : said.trimStart().slice(0, stop);
    refused.push(...list.split(/\s*(?:[,/&+]|\b(?:and|or|nor)\b)\s*/i).map((one) => one.replace(/\b(?:please|pls|thanks|thank you|any|the)\b/gi, " ").trim()).filter((one) => /\p{L}{2}/u.test(one)));
    if (stop >= 0) wanted += `\n${said.trimStart().slice(stop + 1)}`;
  });
  return refused.length > 0 ? { wanted, refused } : null;
}

/** "Don't want 5 gallon oil": the size is what they don't want, so it reads "oil, not the 5 gallon ones" when the order has oil in another size. */
const NO_SIZED = /\b(?:no more|no|not|without|skip|(?:(?:we|i) )?(?:don['’]?t|do not) (?:send|want|need|include))(?: the| any| your)? (\d+(?:\.\d+)?[ -]?(?:gal(?:lon)?s?|lbs?|pounds?|oz|ounces?|ct|count|inch)\b\.?)(?: (?:bags?|cans?|jugs?|box(?:es)?|packs?|packages?|containers?|buckets?))?(?: of)? ((?:(?!(?:and|or|but|just|only|please|pls|thanks|ones?|for|this|sizes?)\b)\p{L}[\p{L}-]*\s*){1,3})(?=$|[\n,.;!)]|(?:just|only|but|please|pls|thanks|and)\b)/iu;
/** Null when no size is turned down with its food. */
export function notThatSize(text: string): { before: string; size: string; food: string; after: string } | null {
  const found = NO_SIZED.exec(text);
  return found && { before: text.slice(0, found.index), size: found[1]!, food: found[2]!.trim(), after: text.slice(found.index + found[0].length) };
}

/** "Not the 5 gallon" reads like "not the 5 gallon ones". */
export const sizesAsOnes = (text: string) =>
  // "1 gal not 5": the second number is the same kind of size.
  text.replace(/(\d+(?:\.\d+)?[ -]?(gal(?:lon)?s?|lbs?|pounds?|oz|ounces?|ct|count|inch)\b\.?[ ,]*(?:please )?(?:and )?)(not|no|instead of|rather than)( the| a)? (\d+(?:\.\d+)?)(?=\s*(?:$|[,.;!)\n]|please|pls|thanks|ones?\b))/gi, "$1$3$4 $5 $2").replace(
    /\b(no|not|except(?: for)?|excluding|minus|without|skip|instead of|rather than|other than|(?:don['’]?t|do not) (?:send|want|need|include)|leave out)( the| any)? (\d+(?:\.\d+)?[ -]?(?:gal(?:lon)?s?|lbs?|pounds?|oz|ounces?|ct|count|inch)\.?)(?: (?:bags?|cans?|jugs?|box(?:es)?|packs?|packages?|sizes?|containers?|buckets?))?(?=\s*(?:$|[,.;!)\n]|please|pls|thanks))/gi,
    "$1$2 $3 ones",
  );

const WHAT = "((?:(?:the |any |our )?pork (?:and|&|n) beans?|(?:(?!(?:but|and|or|so|just|only|yes)\\b)[\\p{L}-]{1,24}(?![\\p{L}-]) ?){1,4}?))";
/** Other ways to turn a food down, each said the plain way. They only count beside a food. */
const TURNED_DOWN: RegExp[] = [
  // "We don't do pork here." Said of eating it, that's a diet, and it's read as one.
  new RegExp(`\\b(?:we|i) (?:don['’]?t|do not) (?:do|use|carry|serve|sell|stock|buy|order|take|cook|cook with) ${WHAT}(?: (?:here|anymore|any more|at all|at our \\p{L}+|in our \\p{L}+))?(?=$|[\\n.;,!?]| (?:but|so|just|please|pls)\\b)`, "giu"),
  new RegExp(`\\b(?:nix(?:ing)?|forget(?: about)?|scrap|ditch|axe) ${WHAT}(?=$|[\\n.;,!?]| (?:but|so|just|and|please|pls|this|til+|until)\\b)`, "giu"),
  new RegExp(`(?<=^|[\\n.;,!?] ?|\\bso )(?:the )?${WHAT} (?:is|are) off (?:the |my |our |this )?(?:menu|list|order)\\b`, "giu"),
  new RegExp(`(?<=^|[\\n.;,!?] ?|\\bso )(?:the )?${WHAT}(?:['’]s| is| are)(?: gonna be)? (?:an? )?(?:hard |big )?(?:pass|nope|no|no[ -]go|nah)\\b(?! (?:problem|longer|more|good))`, "giu"),
  new RegExp(`\\b(?:(?:we|i) )?(?:can|could) do without ${WHAT}(?=$|[\\n.;,!?]| (?:but|so|just|and|please|pls|this|til+|until)\\b)`, "giu"),
  new RegExp(`\\b(?:hold up on|spare (?:us|me)|(?:(?:we|i)['’]?(?:re|m)? |we are |i am )?not feeling|(?:we['’]?re|we are|i['’]?m|i am|(?<=^|[\\n.;,!?] ?)all) (?:all )?set (?:on|for|with)|cut(?:ting)? out|(?:we['’]?re |i['’]?m |we are |i am )?(?:all )?done with) ${WHAT}(?=$|[\\n.;,!?]| (?:but|so|just|please|pls|this|til+|until)\\b)`, "giu"),
  new RegExp(`\\bscratch(?:ing)? ${WHAT} off(?: (?:the|my|our|this) (?:list|order))?`, "giu"),
];
const MUST = new RegExp(`(?<=^|[\\n.;,!?] ?|\\bbut )${WHAT} (?:is|are) (?:an? )?(?:must|essential)(?:[- ]have)?\\b`, "giu");
/** "Already have ketchup and mayo, need peanut butter": they don't need the first two. */
const HAVE = /(?<=^|[\n.;,!?] ?|\bso )(?:(?:we|i)(?:['’]ve| have)? )?(?:already|still) (?:have |got |have got )?(?:plenty of |enough |lots of |some |the )?((?:(?!(?:but|so|need|want|send)\b)[\p{L}'’-]+(?:,? |, ?)?){1,8}?)(?:[,.;\n]\s*|\s+)(?:so |but |and |just |now |we |i |only |we['’]re |please )*(?=(?:need|want|send|get|give|looking|out of|\d)\b)/giu;

/** "We're done with corned beef" reads like "skip corned beef". */
export const plainNoes = (text: string, isFood: (words: string) => boolean) =>
  TURNED_DOWN.reduce((left, said) => left.replace(said, (all: string, what: string) => (isFood(what) ? ` skip ${what.trim()}, ` : all)), text.replace(HAVE, (all: string, what: string) => (isFood(what) ? `skip ${what.replace(/[\s,]+$/, "")}. ` : all)))
    .replace(/(\bskip [^\n.;,]{3,40}, ) *(?:til+|until) (?:next|later|further|we|i)\b[^\n.;,]*/gi, "$1")
    .replace(/(\bskip [^\n.;,]{3,40}, ) *(?:(?:this|for this) (?:week|time|order|month|round)|for now|today|right now)\b/gi, "$1")
    .replace(/(\bskip [^\n.;,]{3,40},)(?:\s*,)+/gi, "$1")
    .replace(/(?<=[,;.] *)(\p{L}[\p{L} ]{2,30}?) (?:is|are)(?: back)? on(?: the (?:menu|list))?(?=\s*(?:$|[.,;!\n]))/giu, (all: string, what: string) => (isFood(what) ? `need ${what}` : all))
    .replace(/(?<=[,;.] *)(?:switch|change|move) (?:us|me|that|it) to (?=\p{L}{3})/giu, "send ")
    .replace(/(?<=[,;.] *)put in (?=\p{L}{3})/giu, "send ")
    .replace(MUST, (all: string, what: string) => (isFood(what) ? `need ${what.trim()}` : all));
