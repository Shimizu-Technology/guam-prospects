import { single, type Line } from "./read";

/**
 * "Napkins, no dinner napkins, and forks": a no that says the item's own name again is about that item, and never
 * something to order. This finds those before the order comes apart, takes them out of what's looked up, and keeps
 * the whole of what was refused, so nothing that prints all of it is ever listed.
 */

/** What was typed with some of it moved, taken out or put in, and where each letter of it came from. */
export class Reworded {
  text: string;
  #from: number[];
  readonly #typed: string;
  constructor(typed: string) {
    this.text = typed;
    this.#typed = typed;
    this.#from = Array.from({ length: typed.length }, (_, i) => i);
  }
  /** Letters that stay keep their place; new ones have none. */
  put(from: number, to: number, words: string): void {
    this.text = this.text.slice(0, from) + words + this.text.slice(to);
    // "Other than" stands where they typed "besides".
    const stands = words.trim() && to > from ? [this.#from[from] ?? -1, this.#from[to - 1] ?? -1] : [-1, -1];
    this.#from.splice(from, to - from, ...Array.from({ length: words.length }, (_, i) => (i === 0 ? (stands[0] ?? -1) : i === words.length - 1 ? (stands[1] ?? -1) : -1)));
  }
  /** Moves what's at `from` to just before `to`, which comes earlier. */
  forward(from: number, end: number, to: number): void {
    const words = this.text.slice(from, end);
    const places = this.#from.splice(from, end - from);
    this.text = this.text.slice(0, from) + this.text.slice(end);
    this.text = this.text.slice(0, to) + words + this.text.slice(to);
    this.#from.splice(to, 0, ...places);
  }
  /** The buyer's own letters for a piece of it. */
  typedFor(piece: string): string {
    const at = this.text.indexOf(piece);
    if (at < 0) return piece;
    const places = this.#from.slice(at, at + piece.length).filter((i) => i >= 0);
    const [first, last] = [Math.min(...places), Math.max(...places)];
    return places.length === 0 ? piece : this.#typed.slice(first, last + 1).trim();
  }
  /** What they typed for a stretch of it. */
  original(from: number, to: number): string {
    const places = this.#from.slice(from, to).filter((i) => i >= 0);
    return places.length === 0 ? "" : this.#typed.slice(Math.min(...places), Math.max(...places) + 1);
  }
  get changed(): boolean {
    return this.text !== this.#typed;
  }
}

const NO =
  "(?:(?:(?:i|we) )?(?:do not|don'?t|dont|never|did not|didn'?t|would not|wouldn'?t|cannot|can'?t|won'?t) (?:want|need|like|send|give|bring|use|take|include|get|order)(?: (?:me|us|it|them))?(?: (?:any|the))?|" +
  "not looking for|not interested in|no need for|(?:leave|keep) out|anything but|everything but|hold (?:the|all)(?!.*\\b(?:til|till|until|for|on|by)\\b)|not|no|nope|without|w\\/ ?o|w\\/ ?out|minus|except(?: for)?|skip|omit|avoid|exclud(?:e|ing)|other than|besides|apart from|aside from|instead of|rather than|sans|nix)";
/** A no, whatever comes before it: a comma, a new line, "but", or nothing. */
const SAYS_NO = new RegExp(`(?:^|[ \\t]*[,;:.(\\n–—][ \\t\\n]*|[ \\t]+-+[ \\t]+|[ \\t]+)(?:(?:please|pls|plz|and|but|just|also|definitely|absolutely|preferably|i|we) )*${NO} (?:(?:the|any|a|an|of|those|these|more) )*`, "g");
/** "If you have no jasmine rice" and "why no jasmine rice" don't refuse any. */
const NOT_A_NO = /\b(?:if|when|why|how come|whenever|there'?s|there is|there are|have|has|had|got|get|gotten|received|you'?re|shows?|says?|said|see|saw|is|are|was|were)(?: (?:you|we|i|they|it|there))*(?: (?:have|has|got|get))?$/;
const NOT_OF_IT = /^(?:more|less|fewer|rush|problem|worr\w+|thank\w*|longer|one|idea|charge|sure|yet|too|later|just|only|until|till|before|after|than|really|necessarily|matter|sample|deliver\w*|have|got|get|in|on|for|you|we|i|it)\b/;
const ENDS = /[,;:\n!?()&+/–—]|\.(?=\s|$)|\s-+\s|\s(?:please|pls|plz|and|or|nor|but|for|with|w|thanks|thank|is|are|to|if|unless|because|cause|cuz|since|no|not|without|except|plus|also|only|just|this|that|these|those|today|tomorrow|next|need|needs|want|send|x?\d+x? ?(?:cs|cases?|box(?:es)?|bags?|lbs?))\b/;
/** What ties a second thing they don't want to the first. */
const JOINS = /^[ \t]*(?:,|\/|&|\+|\n|;|\band\b|\bor\b|\bnor\b|\bplus\b|\balso\b)(?:[ \t]*(?:,|&|\band\b|\bor\b|\bnor\b|\bplus\b|\balso\b|\bthen\b))*[ \t]*(?:(?:the|any|a|some)[ \t]+)*/;
/** How many of it, or asking for it, so it's wanted. */
const ASKED = /^(?:x?\d|(?:a|one|two|three|four|five|six|some|couple) (?:cases?|cs|box|bag|pack|of)\b|(?:i|we|just|only|need|want|send|give|get|add|order|please|pls|can|could|do|also|yes)\b)/;

const PART = "(?:heads?|shells?|tails?|skins?|rinds?|bones?)";
const CUT = `(?:${PART}[- ]?(?:on|off|in|less)|boneless|skinless|headless|unpeeled|peeled)`;
const HOW_CUT = new RegExp(`^${CUT}$`);
const LIQUID = /^in (?:the )?(?:[a-z]+ )?(?:water|oil|brine|syrup|juice|vinegar|sauce)$/;

const SMALL = new Set("that this it them those these all everything the a an any of in on with for and or some my our your ones one kind kinds type types brand brands stuff please thru through lb lbs oz ct count kg gm gal ml".split(" "));
export const thingsIn = (text: string): string[] => (text.toLowerCase().match(/[a-z][a-z'’]+/g) ?? []).map((w) => single(w.replace(/['’]/g, ""))).filter((w) => w.length > 1 && !SMALL.has(w));

export interface Refused {
  /** The item's own word in it, and the rest: "napkin" and "dinner". */
  noun: string;
  kind: string;
  /** In the buyer's words, no and all. */
  said: string;
}
export interface Again {
  refused: Refused[];
  /** "Napkins, no cocktail napkins, and lunch napkins": it could be either. */
  either: Refused[];
  /** "Not in water", put beside the tuna, and what they typed for it. */
  beside: Map<string, string>;
}
export interface Known {
  /** How long the brand at the start of it is, or 0. */
  brandTo: (text: string) => number;
  /** Words that can't be a thing: "large", "fried". */
  onlyHow: (word: string) => boolean;
  /** What's on the list for some words. */
  linesFor: (text: string) => Line[];
  /** The names of any item numbers in it. */
  numbersIn: (text: string) => string;
  /** Whether a line prints all of it. */
  onOne: (noun: string, kind: string) => boolean;
  /** Whether it's one of a whole group they asked for: turkey, of the poultry. */
  under: (wanted: string[], phrase: string) => boolean;
  /** Words that are about what someone can't eat. */
  mayHurt: (word: string) => boolean;
}

interface Found {
  from: number;
  /** Where the words after the no start. */
  at: number;
  to: number;
}
/** Every no in it, and the words it's about. */
export function noesIn(lower: string, brandTo: (text: string) => number): Found[] {
  const all: Found[] = [];
  SAYS_NO.lastIndex = 0;
  for (let m = SAYS_NO.exec(lower); m; m = SAYS_NO.exec(lower)) {
    const at = m.index + m[0].length;
    if (NOT_A_NO.test(lower.slice(0, m.index)) || NOT_OF_IT.test(lower.slice(at))) { SAYS_NO.lastIndex = Math.max(m.index + 1, at - 1); continue; }
    const brand = brandTo(lower.slice(at));
    const stop = lower.slice(at + brand).search(ENDS);
    const to = stop < 0 ? lower.length : at + brand + stop;
    if (/[a-z]/.test(lower.slice(at, to))) all.push({ from: m.index, at, to });
    SAYS_NO.lastIndex = Math.max(to, m.index + 1);
  }
  return all;
}

const tidy = (text: string) => text.replace(/^[\s,;:.(–—-]+|[\s,;:.)(–—-]+$/g, "").replace(/^(?:and|but) /i, "");

/** Reads every no that names its item again. Null when there's none, or it can't be told what one covers. */
export function saidAgain(words: Reworded, known: Known): Again | null {
  const typed = words.text;
  const lower = typed.toLowerCase().replace(/[’‘`]/g, "'");
  if (lower.length !== typed.length) return null;
  const noes = noesIn(lower, known.brandTo);
  if (noes.length === 0) return null;
  const refused: Refused[] = [];
  const either: Refused[] = [];
  // What's after the "or" of a no is refused with it, so it's nothing they want.
  const alsoOut = (after: string) => after.match(/^(?: ?(?:or|nor) (?!(?:i|we|just|only|need|want|send|give|please|\d+ (?:cs|cases?|box|bags?))\b)[^,;:.\n!?()]+)/)?.[0].length ?? 0;
  const outside = noes.reduceRight((text, n) => `${text.slice(0, n.from)} , ${text.slice(n.to + alsoOut(lower.slice(n.to)))}`, lower);
  const wanted = new Set(thingsIn(`${outside} ${known.numbersIn(outside)}`).filter((w) => !known.onlyHow(w)));
  /** The word it shares with an item, and what's left of it. */
  const apart = (phrase: string): { noun: string; kind: string } | null => {
    const all = phrase.split(/\s+/).filter(Boolean);
    const shared = all.filter((w) => thingsIn(w).some((x) => wanted.has(x)));
    if (known.under([...wanted], phrase.replace(/^(?:(?:the|any|a|an) )+/, "").trim())) return { noun: "", kind: phrase.replace(/^(?:(?:the|any|a|an) )+/, "").trim() };
    const kind = all.filter((w) => !shared.includes(w)).join(" ").replace(/^(?:(?:the|any|a|an|of) )+/, "").replace(/(?: (?:ones?|kinds?|types?|brands?|stuff))+$/, "").trim();
    return shared.length > 0 && kind && all.length < 8 ? { noun: thingsIn(shared.join(" ")).join(" "), kind } : null;
  };
  const cuts: { from: number; to: number; noun: string; as: string }[] = [];
  const beside = new Map<string, string>();
  for (const { from, at, to } of noes) {
    let end = to;
    const first = lower.slice(at, to).trim();
    // "Beef, no National Beef" is a brand, and brands are read elsewhere.
    if (known.brandTo(first) >= first.length) continue;
    let own = apart(first);
    // "No dinner or cocktail napkins" is no dinner napkins too.
    const after = lower.slice(to).match(/^ ?(?:or|nor|and|\/|&) ?([a-z][a-z' -]*?)(?=\s*(?:$|[,;:\n!?().]| (?:please|pls|and|but|for|with|if)\b))/);
    const next = !own && after?.[1] && !ASKED.test(after[1]) ? apart(after[1]) : null;
    if (!own && next && after && thingsIn(after[1] ?? "").at(-1) === next.noun && known.onOne(next.noun, first)) own = { noun: next.noun, kind: first };
    if (!own) continue;
    // "Because", "if" and "unless" can turn it around.
    if (/^[ ,]*(?:if|unless|because|cause|cuz|since|until|with|w)\b/.test(lower.slice(to))) return null;
    const mine: Refused[] = [{ ...own, said: tidy(words.original(from, to)) }];
    for (let more = lower.slice(end).match(JOINS); more; more = lower.slice(end).match(JOINS)) {
      const start = end + more[0].length;
      const rest = lower.slice(start);
      if (noes.some((n) => n.from < start + 4 && n.at > end) || ASKED.test(rest) || !/^[a-z]/.test(rest)) break;
      const brand = known.brandTo(rest);
      const stop = rest.slice(brand).search(ENDS);
      const phrase = rest.slice(0, stop < 0 ? rest.length : brand + stop).trim();
      const out = /\b(?:or|nor)\b/.test(more[0]) || /^[^.;\n\d]*?\b(?:or|nor)\b/.test(lower.slice(end).split(/\b(?:no|not|without|need|want|but)\b/)[0] ?? "");
      const again = apart(phrase);
      const said = again ?? (known.onOne(own.noun, phrase) ? { noun: own.noun, kind: phrase } : null);
      if (out) {
        if (!said && thingsIn(phrase).some(known.mayHurt)) return null;
        mine.push({ ...(said ?? { noun: "", kind: phrase }), said: "" });
        const last = mine[0];
        if (last) last.said = tidy(words.original(from, start + phrase.length));
      } else {
        const its = known.linesFor(phrase);
        const itsLines = new Set(known.linesFor(own.noun));
        // "Pork, no pork belly, and beef short ribs": the ribs are their own thing.
        const same = (again !== null && (!own.noun || again.noun.split(" ").some((w) => own.noun.split(" ").includes(w)))) || (its.length > 0 && its.filter((l) => itsLines.has(l)).length * 2 >= its.length) || (its.length === 0 && said !== null);
        if (!same) break;
        either.push({ ...(said ?? { noun: "", kind: phrase }), said: words.original(start, start + phrase.length).trim() });
      }
      end = start + phrase.length;
    }
    refused.push(...mine);
    const [only] = mine;
    const as = mine.length === 1 && only ? (HOW_CUT.test(only.kind) ? ` no ${only.kind}` : LIQUID.test(only.kind) ? ` not ${only.kind}` : "") : "";
    if (as && only) beside.set(as.trim(), only.said);
    // The mark that closes it goes with the one that opened it: "napkins (no dinner napkins)".
    if (/\(\s*(?:but |and )?$/.test(typed.slice(from, from + 1)) && typed[end] === ")") end += 1;
    cuts.push({ from, to: end, noun: own.noun, as });
  }
  if (refused.length === 0) return null;
  // How a thing comes goes beside each item it's about, and is read as it would be there: "shrimp no head-on".
  for (const cut of cuts.reverse()) {
    const first = !/[a-z\d]/i.test(typed.slice(0, cut.from));
    const lead = first ? (typed.slice(cut.to).match(/^[\s,;:.]+/)?.[0].length ?? 0) : 0;
    words.put(cut.from, cut.to + lead, cut.to >= typed.trimEnd().length ? " " : "");
  }
  for (const cut of cuts) {
    if (!cut.as) continue;
    const low = words.text.toLowerCase();
    for (const m of [...low.matchAll(/(?:(?!\s(?:and|plus)\s)[^,;\n&])+/g)].reverse()) {
      if (!thingsIn(m[0]).some((w) => cut.noun.split(" ").includes(w))) continue;
      const end = m.index + m[0].trimEnd().length;
      words.put(end, end, cut.as);
    }
  }
  return { refused: refused.filter((r) => !(HOW_CUT.test(r.kind) || LIQUID.test(r.kind)) || refused.length > 1), either, beside };
}
