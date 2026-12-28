import type { Line } from "./read";

/**
 * A no that only says how something comes: "not head on", "no tail", "not 50 lb", "not packed in water", "leave out 961620
 * and 941620". It belongs to the item beside it, so it reads the same after a comma, on a line of its own, after "but",
 * or with nothing in between.
 */

/** Every way of saying no that can come before one. */
const NO =
  "(?:(?:(?:i|we) )?(?:do not|don'?t|dont|doesn'?t|doesnt|never|did not|didn'?t|would not|wouldn'?t|cannot|can'?t|won'?t) (?:want|need|like|send|give|bring|use|take|include|have|get|order|do)(?: (?:me|us|it|them))?|" +
  "not looking for|not interested in|no need for|not (?:with|the kind with)|(?:leave|keep|take|cut) (?:out|off)|(?:i|we)(?:'?d| would) (?:rather|prefer) not(?: have)?|(?:any|anything|all|everything|every one|whatever) but|(?<=\\b(?:any|all|every|anything|everything)\\b[^,;\\n]{0,40})but|nothing|none|never|not|no|without|w\\/ ?o|w\\/ ?out|minus|except(?: for)?|skip|omit|avoid|exclud(?:e|ing)|(?<!\b(?:something|anything|some|any|one|ones|brands?|kinds?|types?|options?|cheaper|better) )other than|sans|nix|hold)";
const SOFT = "(?:(?:please|pls|plz|and|but|just|also|only|or|with|ones?|that(?:'?s)?|is|are|it|they|must be|should be|preferably|definitely|absolutely) )*";
const THE = "(?:(?:the|any|a|its|their|with|of|ones?|kind|that(?:'?s| is| are)?|too|have|has|having) )*";
/** What can come after it, up to a comma, an amount or the end. */
const DONE = "(?:,? *(?:please|pls|plz|thanks?|thank you|at all|either|ones?|kind|type|if possible|if you can|for (?:me|us)|this time|ok|okay))*(?= *(?:$|[,;:\\n.!?()]| - |(?:and|plus|also)\\b|(?:no|not|without|but|w\\/o)\\b|\\d+ ?(?:x\\b|cs\\b|cases?\\b|box|bag|lbs?\\b)))";
/** Whatever's between it and the item before: nothing, a comma, a new line, "but". */
const BEFORE = "(?:^|(?<=[a-z0-9)\"'’%#.])[ \\t]*[,;:.(\\n–—]+[ \\t\\n]*|(?<=[a-z0-9)\"'’%#])[ \\t]+-+[ \\t]+|(?<=[a-z0-9)\"'’%#])[ \\t]+)";
const AGAIN = " *(?:,|/|&|\\+|\\n|\\band\\b|\\bor\\b|\\bnor\\b|(?= (?:no|not|without) )) *(?:(?:and|or|nor|but|also) +)*(?:(?:not|no|without) +)?(?:(?:the|any|a|with) +)*";

const PART = "(?:heads?|shells?|tails?|skins?|rinds?|bones?)";
const CUT = `(?:${PART}(?:[- ]?(?:on|off|in|less))?|boneless|skinless|headless|shelled)(?![a-z-])`;
const LIQUID = "(?:(?:light|heavy|salt|tomato|vegetable|soybean|olive) )?(?:water|oil|brine|syrup|juice|vinegar|sauce)(?![a-z-])";
const NUMBERED = "(?:items? |numbers? |nos?\\.? |# ?)*\\d{4,6}(?!\\d| ?(?:ct|lb|oz|people|guests))";
const UNITS: Record<string, string> = {
  lb: "(?:LBS?|#)", lbs: "(?:LBS?|#)", pound: "(?:LBS?|#)", pounds: "(?:LBS?|#)", pounder: "(?:LBS?|#)", pounders: "(?:LBS?|#)", "#": "(?:LBS?|#)",
  oz: "OZ", ounce: "OZ", ounces: "OZ", kg: "KGS?", kilo: "KGS?", kilos: "KGS?", gal: "GAL", gallon: "GAL", gallons: "GAL",
  g: "GMS?", gm: "GMS?", gram: "GMS?", grams: "GMS?", ml: "ML", l: "(?:L|LTR|LITERS?)", liter: "(?:L|LTR|LITERS?)", liters: "(?:L|LTR|LITERS?)",
  ct: "(?:CT|COUNT)", count: "(?:CT|COUNT)", pack: "(?:PK|PACK)", pk: "(?:PK|PACK)", packs: "(?:PK|PACK)", inch: '(?:"|IN\\b|INCH)', in: '(?:"|IN\\b|INCH)',
};
const PACK = `(?:\\d+(?:/| ?[x×] ?))?\\d+(?:\\.\\d+)?[- ]?(?:${Object.keys(UNITS).filter((u) => u !== "#").sort((a, b) => b.length - a.length).join("|")}|#)(?![a-z])`;
const PACKS = `${PACK}(?: (?:bags?|cases?|boxes|box|packs?|cans?|tubs?|pails?|jugs?|sizes?|sacks?|ones?|rice|trays?))?`;
const RANGE = "\\d{1,3} ?(?:[/–-]|to\\b|thru\\b|through\\b) ?\\d{1,3}(?!\\d| ?[/x]| ?(?:people|guests|days?|weeks?|hours?|minutes|cases?|cs|am|pm|lbs?|oz|ct ?/|gal|kg|gm?|ml|#))(?: ?(?:ct|count|size))?";
/** The plain one isn't any of these. */
const LIGHTER = "\\b(?:LITE|LIGHT|DIET|DECAF|ZERO)\\b|\\b(?:LESS|LOW|REDUCED) (?:SODIUM|SALT|FAT|SUGAR)|GLUTEN[- ]?FREE|SUGAR[- ]?FREE|NO SALT";
const LITE: Record<string, string> = {
  lite: "\\b(?:LITE|LIGHT)\\b|\\b(?:LESS|LOW|REDUCED) SODIUM", light: "\\b(?:LITE|LIGHT)\\b|\\b(?:LESS|LOW|REDUCED) SODIUM", diet: "\\bDIET\\b|\\bZERO\\b|SUGAR[- ]?FREE", decaf: "DECAF",
  "low sodium": "\\b(?:LESS|LOW|REDUCED) SODIUM|\\b(?:LITE|LIGHT)\\b", "less sodium": "\\b(?:LESS|LOW|REDUCED) SODIUM|\\b(?:LITE|LIGHT)\\b", "reduced sodium": "\\b(?:LESS|LOW|REDUCED) SODIUM|\\b(?:LITE|LIGHT)\\b",
  "low fat": "\\b(?:LESS|LOW|REDUCED) FAT", "reduced fat": "\\b(?:LESS|LOW|REDUCED) FAT", "sugar free": "SUGAR[- ]?FREE|\\bDIET\\b", "gluten free": "GLUTEN[- ]?FREE",
};
const LIGHT = `(?:the )?(?:${Object.keys(LITE).join("|").replace(/ /g, "[- ]")})(?![a-z-])(?: (?:kind|one|ones|version|type))?`;
const PLAIN = "(?:(?:just|only) )?(?:the )?(?:regular|plain|original|normal)(?: (?:kind|one|ones|type|stuff|version))?(?: only)?";

const listOf = (one: string) => `${one}(?:${AGAIN}${one})*`;
const spanning = (what: string, no = NO) => new RegExp(`${BEFORE}${SOFT}${no}(?: ?[:–—]| -+)? ${THE}(${what})${DONE}`, "g");
const CUTS = spanning(listOf(CUT));
const NUMBERS = spanning(listOf(NUMBERED), NO);
const SIZES = spanning(listOf(PACKS));
const PACKED = spanning(`(?:(?:packed|canned|packaged|soaked|stored) )?in (?:the )?${listOf(LIQUID)}|${LIQUID}[- ]packed`);
const COUNTS = spanning(listOf(`(?:(?:size|count) )?${RANGE}`));
/** "Don't send head on shrimp": the shrimp comes after. */
const CUT_THEN = new RegExp(`\\b(?:(?:do not|don'?t|dont|never) (?:want|need|like|send|give|bring|use)(?: (?:me|us))?|leave out|skip|avoid|no need for|not looking for|instead of|rather than|other than) ${THE}(${PART}[- ]?(?:on|off|in|less)|boneless|skinless|headless)(?= [a-z]{4})`, "g");
/** "Skin-free", "shell free". */
const CUT_FREE = /[- ,]*\b(skin|shell|bone|head|tail|rind)s?(?:[- ]free| (?:already |all )?(?:removed|taken off))\b/g;
const LITES = spanning(listOf(LIGHT));
/** "Regular only", "just the plain kind". */
const REGULAR = new RegExp(`(?:^|(?<=[a-z0-9)])[ \\t]*[,;:.(\\n–—]+[ \\t\\n]*|(?<=[a-z0-9)])[ \\t]+-+[ \\t]+|(?<=[a-z0-9)])[ \\t]+(?=(?:[a-z]+ ){1,4}only\\b))${SOFT}${PLAIN}${DONE}`, "g");
const BUT_NO = new RegExp(`(?<=[a-z0-9)])(?<!\\b(?:anything|nothing|everything|all|any))[ ,;\\t\\n]*[ ,;\\t\\n]but +(?:(?:please|pls|just|definitely|also|with|i|we) +)*(?=(?:no|not|without|minus|leave out|skip|hold|don'?t|do not|never)\\b)`, "g");

/** "Only" covers the whole of what it's said about: "soy sauce, Kikkoman only", "rice, just jasmine", "strictly Kikkoman, soy sauce". */
const ONLY_FIRST = /^((?:(?:and|but|please|pls) )*(?:only|just|strictly|exclusively|nothing but)(?: the| in)? )(?=[a-z])/;
const ONLY_LAST = /( +(?:only|strictly|exclusively|please only|only please))$/;

/** Any no, with a mark after it or not: "no", "excluding:", "minus -", "other brand than". */
const OPENS = new RegExp(`${BEFORE}${SOFT}(?:(?:(?:(?:any|some|an) )?other (?:brands?|kinds?|types?|ones?) than|${NO})(?: ?[:–—]| -+)? |(?<= )-(?=[a-z]))${THE}`, "g");
/** Where what they don't want ends. */
const STOPS = /[,;:\n!?()&+/–—]|(?<!\b[a-z])\.(?=\s|$)|\s-\s|\s(?:please|pls|plz|and|or|nor|but|for|with|thanks|thank|is|are|to|if|unless|because|no|not|without|except|plus|also|only|just|this|that|these|those|today|tomorrow|need|needs|want|send|x?\d+x? ?(?:cs|cases?|box(?:es)?|bags?))\b/;
const NEXT = /^ *(?:,|\/|&|\+|\n|\band\b|\bor\b|\bnor\b) *(?:(?:and|or|nor|also) +)?(?:(?:not|no|without) +)?(?:(?:the|any|a) +)?/;
/** The rest of a list, up to an amount, another no or the end of the sentence. */
const RUN = /^(?:(?!(?<![a-z]),? *(?:and |or |nor |also )*(?:\d+ ?(?:x|cs|cases?|box(?:es)?|bags?|lbs?)\b|(?:no|not|without|except|but|please|pls|thanks?|thank you|only|for|this|today|tomorrow|need|send|i|we)\b))[^.;:!?()–—])*/;
const OTHERS = /\b(?:or|nor)\b/;
const EXCEPT = /\b(?:except|exclud|other|minus|without|omit|skip|avoid|w\/)/;
/** A no to a brand, or to some of what's beside it, and every one that follows it in a list. */
function named(text: string, free: (from: number, to: number) => boolean, means: Means, wanted: Wanted, loosely: Loosely, printedDash: (word: string) => boolean, lost: () => void, brandTo: (text: string) => number, onlyHow: (phrase: string) => boolean, take: (from: number, to: number, all: { is: Is; unlisted?: string }[], own: boolean) => void) {
  OPENS.lastIndex = 0;
  for (let m = OPENS.exec(text); m; m = OPENS.exec(text)) {
    let at = m.index + m[0].length;
    if (/ -$/.test(` ${m[0]}`) && printedDash(text.slice(at).match(/^[a-z0-9]+/)?.[0] ?? "")) continue;
    const phrase = (from: number) => { const brand = brandTo(text.slice(from)); if (brand > 0) return text.slice(from, from + brand) + (/\([^)]*$/.test(text.slice(from, from + brand)) && text[from + brand] === ")" ? ")" : "") + (text.slice(from + brand).match(/^ (?:brands?|kinds?|ones?|stuff)\b/)?.[0] ?? ""); const end = text.slice(from).search(STOPS); return text.slice(from, end < 0 ? text.length : from + end); };
    const before = text.slice(0, m.index).split(/[,;\n!?]|\.(?=\s)|\s-\s|\s(?:and|plus|&)\s/).filter((part) => /[a-z]{3}/.test(part)).reverse();
    const after = text.slice(at + phrase(at).length).split(/[,;\n!?]|\.(?=\s)|\s(?:and|plus|&)\s/).filter((part) => /[a-z]{3}/.test(part));
    const listed = OTHERS.test(text.slice(at + phrase(at).length).match(RUN)?.[0] ?? "") || (EXCEPT.test(m[0]) && /\band [a-z]/.test(text.slice(at + phrase(at).length).match(RUN)?.[0] ?? ""));
    const named = means(phrase(at), [...before, ...after], false) ?? (listed && before.length > 0 ? loosely(phrase(at)) : null);
    // "No pork, chicken, or shumai": the chicken is out too, and pork may be an allergy.
    if (named === "allergy") lost();
    if (!named || named === "allergy") continue;
    const first = named;
    const start = at;
    const all = [first];
    let end = at + phrase(at).length;
    for (let next = text.slice(end).match(NEXT); next; next = text.slice(end).match(NEXT)) {
      at = end + next[0].length;
      if (/^\d/.test(text.slice(at)) && !brandTo(text.slice(at))) break;
      const rest = text.slice(end).match(RUN)?.[0] ?? "";
      // "No tongue, tripe or tails", "except white and black tiger": all of it is out.
      const out = OTHERS.test(rest) || (EXCEPT.test(m[0]) && /\band\b/.test(rest) && !/,/.test(rest));
      // "Beef, not ground, and oxtail": ground is how it comes, and oxtail is something to send.
      if (!out && /^ *, *and\b/.test(next[0]) && onlyHow(phrase(start)) && !onlyHow(phrase(at)) && !brandTo(text.slice(at))) break;
      let also = means(phrase(at), before.length > 0 ? before : after, out ? "or" : true);
      // "No kikkoman, and rice" wants the rice. "No wings, thighs, feet" doesn't, and where that can't be told none of it is read here.
      if (!also && (out ? /[a-z]{3}/.test(phrase(at)) : before.length > 0 && !rest.split(/,|\/|&|\+|\n|\band\b/).map((part) => part.replace(/^(?: *(?:and|or|nor|also|the|any|a)\b)* */, "").trim()).filter((part) => /[a-z]{3}/.test(part)).every((part) => wanted(part, before)))) {
        const its = before.length > 0 ? loosely(phrase(at)) : null;
        also = its === "allergy" ? null : its;
        if (!also) { all.length = 0; if (before.length > 0) lost(); }
      }
      if (!also) break;
      all.push(also);
      end = at + phrase(at).length;
    }
    if (all.length === 0) continue;
    // "Please" and "this time" go with it.
    end += text.slice(end).match(/^,? *(?:please|pls|plz|thanks?|thank you|this time|at all)\b(?= *(?:$|[,;:.\n!?)]))/)?.[0].length ?? 0;
    if (!free(m.index, end)) continue;
    // In an order with amounts, a no is about the item it's beside. Otherwise it's about all of them.
    // Inside an item with more after it, a no is about that item. By itself, or at the end, it's about all of them.
    const inside = !/^\W*[,;:\n–—]/.test(m[0]) && before.length > 0 && /[a-z]{3}/.test(text.slice(end)) && /^\s*(?:[,;\n&+]|and\b|plus\b|\d)/.test(text.slice(end));
    take(m.index, end, all, inside);
    OPENS.lastIndex = Math.max(end, m.index + 1);
  }
}

export type Is = (line: Line) => boolean;
export interface No {
  /** Where it is in the reading, so it goes with the item it's on. */
  at: number;
  is: Is;
  /** It's about one item, and not everything they asked for. */
  own: boolean;
  /** The buyer's own words for it, when it's a no. "Regular only" isn't one. */
  said: string;
  /** Where that is in what they typed. */
  from: number;
  to: number;
  /** A brand they don't want that isn't on the list. */
  unlisted: string[];
}
/** What a no is about, where that's sure: a brand, or some of the lines of what's asked for beside it. `also` is for the next one in a list of them. */
export type Means = (phrase: string, around: string[], also: boolean | "or") => { is: Is; unlisted?: string } | null;
/** After a no and a comma, whether this is another thing they want: it's on the list by itself, and none of it is what's beside the no. */
export type Wanted = (phrase: string, around: string[]) => boolean;
/** Every line that so much as names it, for one of a list of things that are all out. Nothing when it may be an allergy, or it isn't on the list. */
export type Loosely = (phrase: string) => { is: Is } | "allergy" | null;
export interface Reading {
  /** What was typed, with each of these put beside its item or taken out. */
  text: string;
  /** It opens with a list of what they don't want, and which of it is the item can't be told: "no 4 pack, wheat or seeds". */
  unsure: boolean;
  noes: No[];
  /** Where a "no tail" was put beside its item. */
  cuts: number[];
  /** The buyer's own text for a piece of the reading. */
  typedFor: (from: number, to: number) => string;
}

const printed = (l: Line) => `${l.description} ${l.packSize}`.toUpperCase();

/** Puts every "how it comes" no with its item. `regular` says whether the list has a line that prints REGULAR for what's before it. */
export function readNoes(typed: string, regular: (before: string) => boolean, together: (a: string, b: string, only: string) => "one" | "two" | "none", means: Means, wanted: Wanted, loosely: Loosely, printedDash: (word: string) => boolean, brandTo: (text: string) => number, onlyHow: (phrase: string) => boolean): Reading {
  // Same length, so every place in one is the same place in the other.
  const text = typed.toLowerCase().replace(/[’‘`]/g, "'").replace(/\r/g, " ");
  // "Rice, any brand except X", "shrimp, all sizes bar 16/20" is a no to that one of them.
  const ANY = /(?<=[a-z]{3}[^\n;]*(?:[,;:(–—\n]| -) *)(?:(?:in|i.?ll take|we.?ll take|i can take|we can take) )?\b(?:any|all|every)(?:thing|one)?(?: (?:the|of|them|other|others?|brands?|kinds?|types?|sizes?|ones?|cuts?|flavou?rs?|you|have|got|carry|sell))* (?:except(?:ing)?(?: for)?|but|bar|other than|besides|apart from|aside from|excluding|minus)(?= )/g;
  const anyBut = text.length === typed.length ? [...text.matchAll(ANY)].map((m) => [m.index, m.index + m[0].length] as const) : [];
  const same = text.length === typed.length ? text.replace(ANY, (all) => "without".padStart(all.length)) : typed;
  const spans: { from: number; to: number; read: string; is?: Is; own: boolean; said: string; unlisted?: string[] }[] = [];
  const saidIn = (from: number, to: number) => typed.slice(from, to).replace(/^[\s,;:.(–—-]+|[\s,;:)(–—-]+$|(?<!\b[a-z])\.$/g, "").replace(/^(?:but|and|or) /i, "").replace(/,? (?:please|pls|plz|thanks?|thank you)$/i, "");
  const free = (from: number, to: number) => spans.every((s) => to <= s.from || from >= s.to);
  const take = (pattern: RegExp, make: (what: string, before: string, more: boolean) => { read: string; is?: Is; own?: boolean } | null) => {
    for (const m of same.matchAll(pattern)) {
      const from = m.index;
      const to = from + m[0].length;
      if (to === from || !free(from, to)) continue;
      // "No lite, milder or bean": the rest of the list still needs its no, so the words stay.
      const more = /^ *(?:,(?! *(?:no|not|without)\b)[^,;:.\n\d]+)*,? *(?:or|nor) /.test(same.slice(to));
      // "Except lite and milder" is one list, and it's read as one.
      if (EXCEPT.test(m[0]) && /^ and (?!(?:no|not|without)\b)[a-z]{3}/.test(same.slice(to)) && /[a-z]{3}/.test(same.slice(0, from))) continue;
      const made = make(m[1] ?? "", same.slice(0, from), more);
      if (made) spans.push({ from, to, read: more && made.is ? same.slice(from, to) : made.read, is: made.is, own: made.own ?? true, said: saidIn(from, to) });
    }
  };
  take(NUMBERS, (what, before) => {
    // "Item no 961620" is its number.
    if (/\b(?:items?|parts?|products?|stock|sku|code|model|order|catalog)$/.test(before)) return null;
    const numbers = (what.match(/\d{4,6}/g) ?? []).map(Number);
    return { read: "", own: false, is: (l) => numbers.some((n) => Number(l.itemNumber) === n || (l.description.match(/\d{4,6}/g) ?? []).some((d) => Number(d) === n)) };
  });
  take(PACKED, (what) => {
    const liquids = what.match(new RegExp(LIQUID, "g")) ?? [];
    return { read: "", is: (l) => liquids.some((w) => /^tomato/.test(w) ? /TOMATO/.test(l.description) : new RegExp(`\\bIN (?:[A-Z]+ )?${w.toUpperCase()}\\b`).test(l.description)) };
  });
  take(SIZES, (what) => {
    const sizes = [...what.matchAll(new RegExp(PACK, "g"))].map(([size]) => size.match(/^(?:(\d+)(?:\/| ?[x×] ?))?(\d+(?:\.\d+)?)[- ]?(.+)$/)).filter((m) => m !== null);
    const each = sizes.map(([, many, size, unit = ""]) =>
      /^p(?:ac)?ks?$/.test(unit) ? new RegExp(`(?<![\\d./])${size}(?: ?(?:PK|PACK)|/)`) : new RegExp(`${many ? `(?<!\\d)${many}/` : "(?<![\\d.])"}${size?.replace(".", "\\.")} ?${UNITS[unit]}`));
    // "4/1 gal" is printed as 4/128 OZ too.
    // "55 gallon" is printed as 55-60 GAL.
    for (const [, many, size, unit = ""] of sizes) if (!many && size && UNITS[unit]) each.push(new RegExp(`(?<![\\d./])${size.replace(".", "\\.")}-\\d+ ?${UNITS[unit]}`));
    for (const [, many, size, unit = ""] of sizes) if (/^gal/.test(unit)) each.push(new RegExp(`${many ? `(?<!\\d)${many}/` : "(?<![\\d.])"}${Number(size) * 128} ?OZ`));
    return { read: "", is: (l) => each.some((one) => one.test(printed(l))) };
  });
  take(LITES, (what) => {
    const kinds = [...what.replace(/-/g, " ").matchAll(new RegExp(LIGHT.replace(/\[- \]/g, " "), "g"))].map(([kind]) => kind.replace(/^the /, "").replace(/ (?:kind|ones?|version|type)$/, ""));
    const is = new RegExp(kinds.map((kind) => LITE[kind] ?? LIGHTER).join("|"));
    return { read: "", is: (l) => is.test(l.description.toUpperCase()) };
  });
  take(COUNTS, (what) => {
    const each = [...what.matchAll(/(\d+) ?(?:[/–-]|to|thru|through) ?(\d+)/g)].map(([, a, b]) => new RegExp(`(?<![\\d/])${a} ?[/-] ?${b}(?![\\d/])`));
    return { read: "", is: (l) => each.some((one) => one.test(l.description)) };
  });
  const said = (cut: string) => ` no ${cut.replace("rind", "skin")}`;
  take(CUTS, (what, before, more) => more && /[a-z]{3}/.test(before) ? null : ({ read: (what.match(new RegExp(CUT, "g")) ?? []).map(said).join("") }));
  take(CUT_THEN, (what) => ({ read: said(what) }));
  take(CUT_FREE, (what) => ({ read: said(what) }));
  // "Bone in only" is the bone in.
  take(/(?<=\b(?:head|shell|tail|skin|rind|bone)[- ]?(?:on|off|in|less)|\b(?:boneless|skinless|headless|peeled)) only\b/g, () => ({ read: "" }));
  const lighter = new RegExp(LIGHTER);
  // "Bacon, no bits, regular or platter" is one list of what they don't want.
  const listed = (before: string) => /\b(?:no|not|without|minus) [^;:.\n]*$/.test(before);
  // "Excluding regular and platter": the plain ones are out.
  take(REGULAR, (_, before, more) => (/\b(?:except(?: for)?|excluding|other than|minus|without):?\s*$/.test(before) ? null : !/[a-z]{3}/.test(before) || (more && listed(before)) ? null : regular(before) ? { read: " regular" } : { read: "", is: (l) => lighter.test(l.description.toUpperCase()) }));
  take(/\b(?:regular|normal) (?=(soy sauce|shoyu|sodas?|colas?|coke|pepsi|sprite|milk|mayo(?:nnaise)?|ketchup|coffee|salt|syrup)\b)/g, (thing) => (regular(thing) ? null : { read: "", is: (l) => lighter.test(l.description.toUpperCase()) }));
  let lost = false;
  named(same, free, means, wanted, loosely, printedDash, () => { lost = true; }, brandTo, onlyHow, (from, to, all, own) => {
    const unlisted = all.flatMap((one) => one.unlisted ?? []);
    spans.push({ from, to, read: "", is: (l) => all.some((one) => one.is(l)), own, said: saidIn(from, to), unlisted });
  });
  // "16 to 20" and "16 thru 20" are 16/20, where it's a count.
  for (const m of same.matchAll(/(?<![\d/.-])(\d{1,3}) ?(?:to|thru|through|[–—]) ?(\d{1,3})(?![\d/.-]| ?(?:cases?|cs|boxes|bags|days?|weeks?|months?|hours?|minutes?|people|guests|pax|am|pm|years?|lbs?|%))/g))
    if (Number(m[1]) < Number(m[2]) && means(`${m[1]}/${m[2]}`, [], false) && free(m.index, m.index + m[0].length)) spans.push({ from: m.index, to: m.index + m[0].length, read: `${m[1]}/${m[2]}`, own: false, said: "" });
  // "35 lb or so".
  for (const m of same.matchAll(/(?<=\d ?(?:[a-z]+|#)?) (?:or so|or thereabouts|give or take)\b/g)) if (free(m.index, m.index + m[0].length)) spans.push({ from: m.index, to: m.index + m[0].length, read: "", own: false, said: "" });
  let never = false;
  const asked = [...same.matchAll(/(?:(?! - )[^,;\n])+/g)].map((m) => ({ from: m.index + (m[0].length - m[0].trimStart().length), text: m[0].trim() })).filter((p) => /[a-z]/.test(p.text));
  for (const [i, b] of asked.entries()) {
    const only = b.text.match(ONLY_FIRST) ?? b.text.match(ONLY_LAST);
    const isFirst = i === 0;
    const other = asked[isFirst ? 1 : i - 1];
    if (!only?.[1] || !other || ONLY_FIRST.test(other.text) || ONLY_LAST.test(other.text)) continue;
    const thing = b.text.replace(only[1], "").trim();
    const [first, second] = isFirst ? [b, other] : [other, b];
    // "Only oxtail, 2 cases rice" is two things to send.
    if (!/[a-z]{3}/.test(thing) || /\b(?:no|not|without)\b/.test(b.text) || /^\d/.test(isFirst ? other.text : thing)) continue;
    const gap: [number, number] = [first.from + first.text.length, second.from];
    const said: [number, number] = ONLY_FIRST.test(b.text) ? [b.from, b.from + only[1].length] : [b.from + b.text.length - only[1].length, b.from + b.text.length];
    if (!free(first.from, second.from + second.text.length)) continue;
    const both = isFirst ? together(thing, other.text, thing) : together(other.text, thing, thing);
    if (both === "none") never = true;
    if (both !== "one") continue;
    if (said[0] === gap[1]) spans.push({ from: gap[0], to: said[1], read: " ", own: false, said: "" });
    else if (said[1] === gap[0]) spans.push({ from: said[0], to: gap[1], read: " ", own: false, said: "" });
    else spans.push({ from: gap[0], to: gap[1], read: " ", own: false, said: "" }, { from: said[0], to: said[1], read: "", own: false, said: "" });
  }
  // "Not too spicy" is not spicy.
  for (const m of same.matchAll(/(?<=\bnot )(?:(?:too|so|very|really|overly|super|that) )+(?=(?:spicy|hot|salty|sweet|sour|seasoned|salted|sweetened|breaded|smoked|marinated)\b)/g)) if (free(m.index, m.index + m[0].length)) spans.push({ from: m.index, to: m.index + m[0].length, read: "", own: false, said: "" });
  // "Pork belly and oxtail only" is just the two of them.
  for (const b of asked) {
    const only = b.text.match(ONLY_LAST)?.[1];
    const end = b.from + b.text.length;
    if (only && free(end - only.length, end)) spans.push({ from: end - only.length, to: end, read: "", own: false, said: "" });
  }
  for (const m of same.matchAll(/\b(?:strictly|exclusively)(?= [a-z])|(?<=[a-z] )(?:strictly|exclusively)\b/g)) if (free(m.index, m.index + m[0].length)) spans.push({ from: m.index, to: m.index + m[0].length, read: "only", own: false, said: "" });
  // "Shrimp but no shell" and "beef, but please no liver" are a no after a comma.
  for (const m of same.matchAll(BUT_NO)) if (free(m.index, m.index + m[0].length)) spans.push({ from: m.index, to: m.index + m[0].length, read: ", ", own: false, said: "" });
  for (const [a, b] of anyBut) if (free(a, b)) spans.push({ from: a, to: b, read: "without", own: false, said: "" });
  spans.sort((a, b) => a.from - b.from);
  // "Coke (not diet) and milk": the mark that closes it goes with it.
  for (const s of spans) if (/^\s*\($/.test(same.slice(s.from, s.from + (same.slice(s.from).match(/^\s*\(/)?.[0].length ?? 0))) && same[s.to] === ")" && free(s.to, s.to + 1)) s.to += 1;

  const pieces: { at: number; end: number; from: number; to: number; span: boolean; but?: boolean; all?: boolean }[] = [];
  const noes: No[] = [];
  const cuts: number[] = [];
  let out = "";
  let from = 0;
  const copy = (to: number) => {
    if (to > from) pieces.push({ at: out.length, end: out.length + to - from, from, to, span: false });
    out += typed.slice(from, to);
    from = to;
  };
  for (const s of spans) {
    copy(s.from);
    const at = out.length;
    // With nothing before it on its line, it's about what comes next: "no tail please, shrimp".
    const first = !/[a-z0-9]/i.test(typed.slice(0, s.from));
    out += first && s.read ? `${s.read.trim()} ` : s.read;
    pieces.push({ at, end: out.length, from: s.from, to: s.to, span: true, but: s.read === ", ", all: !!s.is && !s.own && !s.read });
    from = s.to;
    if (first) from += (typed.slice(from).match(/^[\s,;:.)]*/)?.[0] ?? "").length;
    if (s.read.startsWith(" no ")) cuts.push(at);
    if (s.is) noes.push({ at, is: s.is, own: s.own, from: s.from, to: s.to, unlisted: s.unlisted ?? [], said: /\b(?:regular|plain|original|normal)\b/i.test(s.said) ? "" : s.said });
  }
  copy(typed.length);
  const typedFor = (a: number, b: number) => {
    // Its own words, and any no that comes straight after.
    // One about everything isn't a word of the item it happens to follow.
    const touching = pieces.filter((p) => !p.all).filter((p) => (p.but ? p.end === a : p.span ? p.at >= a && p.at <= b && (p.at < b || p.end === p.at || p.end <= b) : p.at < b && p.end > a));
    const start = touching[0];
    const last = touching.at(-1);
    if (!start || !last) return out.slice(a, b);
    return typed
      .slice(start.span ? start.from : start.from + Math.max(0, a - start.at), last.span ? last.to : Math.min(last.to, last.from + (b - last.at)))
      .replace(/^[\s,;:]+|[\s,;:]+$/g, "");
  };
  const start = spans[0]?.from === 0 && spans[0].is ? same.slice(spans[0].to) : "";
  return { text: out, unsure: never || lost || /^[ ,]*[a-z ]+ (?:or|nor) [a-z ]+$/.test(start), noes, cuts, typedFor };
}
