/**
 * The last check before a row is shown. A site's own search decides what matches; this only takes rows away.
 *
 * `ruledOut(text, printed)` is true when the row prints every word of something the buyer said no to, leaving aside the words
 * they also asked for. "Arizona, hold the mango and the 22oz cans" rules out a row that prints "22 fl oz can", and
 * "no vinyl gloves or latex gloves" rules out both and keeps nitrile.
 * It knows words, not meanings: synonyms and what's in the food are still the site's job.
 */
import { spellNo } from "./diet.ts";

/** Words that start a no. */
const NO = new RegExp(
  "\\b(?:(?<!\\b(?:have|has|had|got|is|are|theres|there was) )no(?= more\\b)|no(?! (?:more\\b|rush|hurry|problem|prob|worries|biggie|idea|clue|matter|thanks|thank|later|need to|more than|less than|longer|one|preference|time|reply|answer|response)\\b)|" +
    "not(?! (?:sure|only|just|certain|too|so|much|later|before|until|yet|picky|urgent|a rush|in a|bad|a problem|have|get|got|a big|a huge|a large)\\b)|none of|never|without|w o|except(?:ing)?(?: for)?|excluding|exclude|" +
    "minus|hold(?: off(?: on)?)?(?: the| all)(?= )|hold off on|skip(?:ping)?|leave (?:out|off)|leaving out|omit|nix|scratch|ditch|drop|remove|cancel|avoid|other than|instead of|rather than|in place of|" +
    "(?:any|every|all)(?:thing)?(?: \\w+){0,2} but|(?:do not|dont|does not|doesnt|cant|cannot|wont)(?: (?:want|need|like|send|include|add|bring|give|use|take|eat|do|carry|stock|sell))+(?: (?:me|us|any|the|more))*)\\b",
  "g",
);

/** Where a no stops: a new wish, an amount, or the end of the sentence. */
const STOP =
  /[.;!?|\n)]| - (?=\S)|(?:,| and| plus| but)?\s*\b(?:just|only|need|needs|want|wants|wanted|give|gimme|get|send|also|plus|but|instead|looking|look|ill|take|please|pls|plz|thanks|thank|for|is|are|ok|okay|fine|will|works?|then|so|because|cuz|since|we|i|can|could|do|does|add|bring|order|quote|make|with)\b|(?:,| and| or)\s*(?:\d+|an?|one|two|three|four|five|six|ten|dozen|some|more) (?:x |cs\b|cases?\b|cartons?\b|boxe?s?\b(?! )|pallets?\b|dozen\b|dz\b|bags? of\b|packs? of\b|(?!(?:oz|ounces?|fl|g|gram|kg|lbs?|pounds?|ml|l|liters?|litres?|gal|gallons?|in|inch|inches|ct|count|pc|pcs|pk|pack|qt|quart|mm|cm|percent|x)\b)[a-z])/;

/** Too common to set a row apart. */
const PLAIN = new Set(
  "flavor flavors flavored flavour product products pieces like please the a an and or nor any all other others else of in on at to for from with as it its that this these those them they some more kind kinds type types sort sorts style brand brands item items thing things stuff anything one ones my our your you us me we i please size sizes pack packs case cases cs ct count fl oz ounce ounces g gram grams kg lb lbs pound pounds ml l liter liters litre gal gallon gallons in inch inches pc pcs pk qt quart x per each new big small time today week month now".split(" "),
);

const stem = (w: string) =>
  w.startsWith("caffein") ? "caffeine" : /^\d/.test(w) || w.length < 4 ? w : w.replace(/(?<=[a-z]{2})ies$/, "y").replace(/(?<=(?:ch|sh|ss|x|z))es$/, "").replace(/(?<=[a-z]{2}[^su])s$/, "").replace(/(?<=[a-z]{3}(?:t|c|k|p|d|g|z|n|l|r))(?:ed|y)$/, "");

const clean = (text: string) =>
  spellNo(text.normalize("NFKD").toLowerCase().replace(/(?<=[a-z])[\u0300-\u036f]+/g, ""))
    .replace(/['\u2019\u2018`\u00b4]/g, "")
    .replace(/\bw\s?\/\s?o(?:ut)?\b/g, "without")
    .replace(/(^|[\s(,;:])[-\u2212\u2013](?=[a-z]{3})/g, "$1no ")
    .replace(/(\d)\s?(?=(?:oz|fl|g|kg|lbs?|ml|l|gal|in|inch|ct|pc|pcs|pk|pack|qt)\b)/g, "$1 ")
    .replace(/(?<=[a-z])[-/&+](?=[a-z])/g, " ")
    .replace(/[\u2010-\u2015\u2212]/g, " - ")
    .replace(/\s+/g, " ");

const words = (text: string) =>
  text
    .split(/[^a-z0-9.%]+/)
    .map((w) => w.replace(/^\.+|\.+$/g, ""))
    .filter((w) => w !== "" && !PLAIN.has(w))
    .map(stem);

/** What the buyer said no to, one list of words for each thing, and what's left of their words. */
export function refusals(text: string): { refused: string[][]; wanted: Set<string> } {
  const typed = clean(text.slice(0, 2000));
  const refused: string[] = [];
  let wanted = "";
  let at = 0;
  NO.lastIndex = 0;
  for (let m = NO.exec(typed); m !== null; m = NO.exec(typed)) {
    if (m.index < at) continue;
    wanted += ` ${typed.slice(at, m.index)} `;
    const start = m.index + m[0].length;
    const rest = typed.slice(start);
    const stop = STOP.exec(rest);
    let end = stop === null || stop.index < 2 ? rest.length : stop.index;
    // "no fries, coke and sprite": after a comma it's a new item, unless an "or" further on ties the list together.
    const list = rest.slice(0, end);
    const comma = list.indexOf(",");
    if (comma > 0 && !/^[^,]*(?:,[^,]*)*,? (?:or|nor) /.test(list)) end = comma;
    // "shrimp no heads and squid no rings": the squid belongs to the next no.
    NO.lastIndex = 0;
    const next = NO.exec(rest.slice(0, end));
    if (next !== null) {
      const joins = [...rest.slice(0, next.index).matchAll(/,| (?:and|or|nor) /g)];
      const last = joins.at(-1);
      end = last === undefined || /^[\s,]*(?:and|or|nor)?\s*$/.test(rest.slice(last.index, next.index)) ? next.index : last.index;
    }
    refused.push(rest.slice(0, end));
    at = start + end;
    NO.lastIndex = at;
  }
  const left = wanted + typed.slice(at);
  // "non spicy": only the next word.
  for (const m of left.matchAll(/\bnon ([a-z]+)/g)) refused.push(m[1] ?? "");
  const keep = new Set(words(left.replace(/\bnon [a-z]+/g, " ")));
  const things = refused.flatMap((r) => r.split(/,|\b(?:and|or|nor)\b|[/&+]/)).map((thing) => words(thing).filter((w) => !keep.has(w)));
  return { refused: things.filter((thing) => thing.length > 0), wanted: keep };
}

/** What a row prints, without what it says it's free of: "Zero Sugar" and "powder free" don't print sugar or powder. */
const prints = (printed: string) =>
  words(
    clean(printed.replace(/[\u2010-\u2015-]/g, " "))
      .replace(/\b(zero|no|non|without|free of|free from|0%?) (?:added )?[a-z]+/g, " $1 ")
      .replace(/\b[a-z]+ (free|less)\b/g, " $1 "),
  );

/** True when this row must not be shown for this search. `printed` is everything the row shows: name, brand, size, pack, kind. */
export function ruledOut(text: string, printed: string): boolean {
  const { refused } = refusals(text);
  if (refused.length === 0) return false;
  const row = new Set(prints(printed));
  return refused.some((thing) => thing.every((w) => row.has(w)));
}
