/**
 * "Pork butt, no pork belly, chicken thighs": the no is in the middle, and the thighs after it are the next thing on the order.
 * "Chicken wings, skip thighs, rice and eggs" can be read two ways, so they're asked which.
 */
export interface After {
  /** Where the no starts, and where the words after it start and end. */
  no: number;
  start: number;
  end: number;
  /** What comes there, in their words, and one by one. */
  said: string;
  items: string[];
  /** Nothing says whether they want it, so we ask. */
  asks: boolean;
}
/** Their answer to each question, in order: wanted or not. */
export type Answers = string;

export const NOT_WANTED = "(?:(?:hard|big|firm|definite|strong) )?(?:no|not|nothing|without|w\\/o|skip|hold(?: off(?: on)?)?|pass on|minus|cancel|forget|drop|remove|leave out|(?:(?:i|we) )?(?:do not|don['\u2019]?t|dont) (?:want|need|send|add|include|give|bring))(?: me| us)?(?: (?:the|any|my|our|more))*";
/** "15 lb", by itself. */
const A_SIZE = "\\d+(?:[./]\\d+)? ?(?:lbs?|#|oz|ct|count|kg|g|l|ml|gal|pack|pk|dozen)";
const LONE_SIZE = new RegExp(`^${A_SIZE}$`, "i");
/** A no, what it's about, and what follows its comma. */
const MIDDLE = new RegExp(`(?<!\\b(?:hard|big|firm|definite|strong)\\s+)(?<=^\\s*(?:(?:please|pls) )?|[a-z\\d%)][,;]?\\s+(?:(?:but|and|please|pls) )?)${NOT_WANTED} ([a-z][^,;:.!?()\\n]*|${A_SIZE}(?: (?:bags?|packs?|ones?))?),\\s*(?=[a-z]|${A_SIZE}\\s*$)`, "gi");
const NEXT_NO = new RegExp(`\\s*,?\\s*(?:(?:but|and|please|pls) )?(?<![a-z'\u2019])${NOT_WANTED} `, "i");
/** "No thighs, just wings", "cancel the thighs, keep the wings" and "no thighs, 2 cases rice" say it already. */
const SAYS_SO = /^(?:(?:and|but|so|then|please|pls) )*(?:just|only|keep|need|give|send|want|wanted|i|we|instead|also|plus|add|with|can|could|do|have|some|another|get|bring|order|quote|or|nor|else|thanks?|thank|tnx|thx)\b/i;
/** An amount or an "also" makes it the next thing on the order. */
const ADDED = /\d|\b(?:also|plus|too|as well|add|an?|half|one|two|three|four|five|six|ten|dozen|cases?|cs|bags?|box(?:es)?)\b/i;
const MANNERS = /[\s,]+(?:please|pls|plz|thanks?|thank you|thx|tnx|ty|(?:(?:for|by|on) )?(?:(?:this|next) )?(?:today|tomorrow|week|(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:day)?))\s*$/i;

/** "Rice and eggs are fine", "short ribs yes", "eggs too" */
const YES = /[\s,]+(?:(?:is|are) )?(?:yes|ok|okay|fine|good|too|as well)$/i;

/** "Ribeye not frozen, brisket", "ground beef US not NZ, eggs": how that one comes, or where it's from, and no line of its own. */
const ABOUT_IT = /^(?:from )?(?:(?:previously |pre)?frozen|fresh|chilled|raw|cooked|breaded|bones?(?:[ -]?in)?|boneless|skin(?:[ -]?on)?|skinless|heads?(?:[ -]?on)?|fat|u\.?s\.?a?\.?|american|n\.?z\.?|new zealand)(?: (?:ones?|please|pls))?$/i;

export interface Reads {
  /** Their list, one thing at a time. */
  split: (text: string) => string[];
  /** Something we list, or the name of who makes it. */
  goods: (text: string) => boolean;
  /** Only a brand: "no Skiba, Tyson and Vion" is one list of them. */
  maker: (text: string) => boolean;
  /** Only how it comes, like "frozen": that's about what they named before. */
  how: (text: string) => boolean;
  /** "Green" after a bell pepper, "calamansi" after a hot sauce, "15 lb" after rice: another kind of the same thing. */
  another: (before: string, text: string) => boolean;
  /** Every word is one we know, so it's nothing but a name. */
  plain: (text: string) => boolean;
  /** "Fruit, no apples, bananas": both are fruit, and one is as likely to be off as the other. */
  sameKind: (before: string, not: string, next: string) => boolean;
}
/** What comes after each no in the middle of what they typed. Nothing, when the rest of the site reads it well as it is. */
export function afterNo(query: string, { split, goods, maker, how, another, plain, sameKind }: Reads): After[] {
  const found: After[] = [];
  for (const no of query.matchAll(MIDDLE)) {
    const start = no.index + no[0].length;
    if (found.some(({ end }) => no.index < end)) continue;
    const before = query.slice(0, no.index).split(/[.!?\n]\s/).pop() ?? "";
    let next = query.slice(start).split(/[;!?()\n]|\.(?!\d)/)[0] ?? "";
    next = next.slice(0, NEXT_NO.exec(next)?.index ?? next.length);
    while (MANNERS.test(next)) next = next.replace(MANNERS, "");
    next = next.replace(/[\s,]+$/, "");
    const yes = YES.test(next);
    const end = start + next.length;
    next = next.replace(YES, "");
    // "Last week no eggs, this week eggs"
    if (/\b(?:last|this) (?:week|time|month|order)\b/i.test(`${before} ${next}`)) continue;
    if (ABOUT_IT.test((no[1] ?? "").trim()) || SAYS_SO.test(next) || /\b(?:or|nor|but|if|for|just|only|instead)\b/i.test(next)) continue;
    const items = split(next).map((one) => one.replace(/^[\s,]*(?:(?:and|&) )?|[\s,]+$/gi, "")).filter((one) => /[a-z#]/i.test(one) && !MANNERS.test(` ${one}`));
    const named = items.filter((one) => (goods(one) && !how(one)) || another(before, one));
    if (named.length === 0 || (items.length > 1 && !maker(before) && maker(no[1] ?? "") && items.every(maker)) || (items.length === 1 && !plain(next) && !maker(next) && !LONE_SIZE.test(next)) || !items.every((one) => plain(one) || (named.length > 0 && one.split(" ").length < 4))) continue;
    // "No thighs, rice and eggs" may be one list. With only commas ("not oat, eggs, butter") each is a line of its own, unless it's
    // the same sort of thing as the one that's off: "no apples, bananas".
    const joined = next.split(",").filter((one) => one.trim()).length < items.length || /,\s*(?:and\b|&)/i.test(next);
    const asks = !yes && (LONE_SIZE.test(next) || !ADDED.test(next)) && ((items.length > 1 && joined) || items.every((one) => another(before, one) || sameKind(before, no[1] ?? "", one)));
    // "No pork, beef" with nothing before it is read by the rest of the site.
    if (/^\W*(?:(?:hi|hello|hey|please|pls)\W*)?$/i.test(before) && !(asks && items.length > 1)) continue;
    found.push({ no: no.index, start, end, said: next, items, asks });
  }
  return found;
}
/**
 * What they typed with each of those said outright. What they want comes before the no, where nothing can be read as part of it.
 * One they haven't answered yet is off it, or not wanted, as `open` has it.
 */
export function saidOutright(query: string, after: After[], answers: Answers, open: "off" | "no"): string {
  let [text, asked, from] = ["", 0, 0];
  for (const { no, start, end, said, items, asks } of after) {
    const answer = asks ? (answers[asked++] ?? "") : "y";
    const [before, not] = [query.slice(from, no), query.slice(no, start).replace(/,\s*$/, "")];
    if (answer === "y") text += `${before.replace(/[\s,;]*(?:(?:but|and|please|pls) )?$/i, "")}, ${said}, ${not}`;
    else text += `${before}${not}${answer === "n" || open === "no" ? items.map((one) => `, no ${one}`).join("") : ""}`;
    from = end;
  }
  return text + query.slice(from);
}
