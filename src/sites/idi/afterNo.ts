import { MANNERS } from "./reword";

/** Which of the two they meant, once they've said. */
export type Pick = "yes" | "no";

/** An order read past its "no". `text` is that order put plainly. */
export interface AfterNo {
  text: string;
  /** "Bagels, no muffins, buns and croissants" can be read both ways: what comes after the "no", in their words, and each reading. */
  either?: { words: string; yes: string; no: string };
}

export interface Reads {
  /** Things a kitchen orders and nothing else, ours or not: "hot dog buns", "rice". */
  goods: (words: string) => boolean;
  /** Something on the list, named in full: "plain bagels". */
  listed: (words: string) => boolean;
  /** The kind in it, in their word: "bagels" in "2 cs plain bagels". */
  kind: (words: string) => string;
  /** A kind and nothing more: "2 cs bagels". */
  bare: (words: string) => boolean;
  /** Something they can leave out without it being about what they can eat. */
  left: (words: string) => boolean;
}

const NO = /\b(?:no more|no|not|without|w\/ ?o)(?: (?:the|any))? (?!(?:more|need|rush|hurry|problem|thanks?|later|today|now|yet|sure|only|just|on|to|for)\b)/i;
const ANY_NO = /\b(?:no|not|none|without|w\/ ?o|minus|except|excluding|skip|hold|cancel|drop|remove|omit|avoid|don['’]?t|do not|nix|scratch)\b/i;
/** These start something of their own, or change what the list means. */
const OWN_WAY = /\b(?:only|just|instead|n?or|need|send|want|get|give|order|add|bring|keep|yes|ok|but|we|i|you|they|is|are|was|were|do|does|did|if|because|for|from|with|x|vs)\b|[?:()/]/i;
const AMOUNT = /\d+ ?(?:x|cs|cases?|bx|box(?:es)?|bags?|trays?|packs?|pks?|dz|dozen|ea)\b|\bx ?\d|^\W*(?:and )?\d+ (?!(?:oz|ounces?|lbs?|pounds?|ct|counts?|in|inch(?:es)?|cut|pcs?|pieces?)\b)[a-z]|\b(?:a|one|two|three|four|five|six|ten|half) (?:cases?|cs|box(?:es)?|bags?|trays?|packs?|dozen)\b/i;
const SIZE = /^\d+(?:\.\d+)? ?-?(?:oz|ounces?|lbs?|pounds?|ct|counts?|cut)$/i;
const DAY = "(?:(?:for|by|on|before) )?(?:(?:this|next) )?(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|(?:the )?weekend|asap)";
/** Manners and the day at the end aren't part of a list. */
const MANNER = new RegExp(`(?:[\\s,.!]*\\b(?:${MANNERS}|${DAY})\\b)+[\\s,.!]*$`, "i");
const tidy = (words: string) => words.replace(/^[\s,]*(?:(?:and|&|\+|some|the)\s+)*/i, "").replace(/[\s.!]+$/, "");
const each = (words: string) => words.split(/\s*,\s*(?:(?:and|&)\s+)?|\s+(?:and|&|\+)\s+/i).map(tidy).filter(Boolean);

/**
 * What stands after a "no" and a comma. One thing is the next item of the order: "bagels, no muffins, buns" wants the buns.
 * Two or more, joined, may be wanted or refused, so nothing is guessed. An amount, "also" or "plus" makes them wanted, and an "or" keeps them refused.
 */
export function afterNo(typed: string, reads: Reads): AfterNo {
  const clauses = typed.split(/([;\n]+|(?<=[a-z]{3})[.!]+\s+)/);
  let either: AfterNo["either"];
  const all = clauses.map((clause, i) => {
    if (i % 2 === 1) {
      // "Bagels, no muffins. Buns and croissants": the sentence ended, and the "no" with it.
      const next = clauses[i + 1] ?? "";
      const over = NO.test(clauses[i - 1] ?? "") && !ANY_NO.test(next) && !OWN_WAY.test(next) && each(next.replace(MANNER, "")).length > 0 && each(next.replace(MANNER, "")).every(reads.goods);
      clause = over ? " ; need " : clause;
    }
    if (i % 2 === 1 || either) return { yes: clause, no: clause, text: clause };
    const read = one(clause, reads);
    if (read.either) either = read.either;
    return { yes: read.either?.yes ?? read.text, no: read.either?.no ?? read.text, text: read.text };
  });
  const whole = (which: "yes" | "no" | "text") => all.map((x) => x[which]).join("");
  return { text: whole("text"), either: either && { words: either.words, yes: whole("yes"), no: whole("no") } };
}

function one(clause: string, reads: Reads): AfterNo {
  const manners = MANNER.exec(clause)?.[0] ?? "";
  const pieces = clause.slice(0, clause.length - manners.length).split(/\s*,\s*/);
  for (const [at, piece] of pieces.entries()) {
    const no = NO.exec(piece);
    if (!no) continue;
    const out = piece.slice(no.index + no[0].length).trim();
    const own = piece.slice(0, no.index).replace(/[\s(–—-]*(?:\b(?:and|but))?\s*$/i, "");
    const rest = pieces.slice(at + 1);
    if (!out || /[?:()]/.test(out) || ANY_NO.test(out) || /\b(?:n?or|only|just|instead)\b/i.test(rest.join(" , "))) continue;
    // The list runs to the next "no", or to a line with an amount or a verb of its own.
    const wanted = rest.findIndex((p) => /^(?:and )?(?:also|plus)\b/i.test(p) || AMOUNT.test(p));
    const stop = rest.findIndex((p) => ANY_NO.test(p) || OWN_WAY.test(p) || p.trim() === "");
    const end = Math.min(...[wanted, stop].filter((n) => n >= 0), rest.length);
    const head = [...pieces.slice(0, at), own].filter((p) => p.trim());
    const last = head[head.length - 1] ?? "";
    // "Everything, no muffins, buns": the rest of the whole list.
    if (/^\W*(?:everything|anything|all)\W*$/i.test(last)) continue;
    const kind = reads.kind(out) || reads.kind(last);
    if (!each(out).every((w) => SIZE.test(w) || reads.left(w) || (kind !== "" && reads.listed(`${w} ${kind}`)))) continue;
    const start = pieces.slice(0, at + 1).join(", ");
    /** The lines after the list, which may have a "no" of their own. */
    const next = (from: number) => {
      const line = rest.slice(from).join(", ");
      return NO.test(line) ? one(line, reads) : { text: line };
    };
    if (end === 0 && wanted === 0) {
      const line = (rest[0] ?? "").replace(/^(?:and )?(?:also|plus)\s+/i, "");
      if (OWN_WAY.test(line) || ANY_NO.test(line)) continue;
      return { text: `${start} ; need ${[line, ...rest.slice(1)].join(", ")}${manners}` };
    }
    const things = each(rest.slice(0, end).join(", "));
    if (things.length === 0) continue;
    // "No blueberry, plain": flavors, sizes and brands of the one kind before them. "No muffins, buns": things of their own.
    const traits = kind !== "" && things.every((w) => reads.kind(w) === "" && (SIZE.test(w) || reads.listed(`${w} ${kind}`)));
    if (!traits && !things.every(reads.goods)) continue;
    // "No raisin, muffins and bagels": with nothing before it, only a list of the same sort can go on with the "no".
    const same = traits || head.length > 0 || each(out).some((w) => reads.kind(w) !== "" || !reads.listed(`${w} ${reads.kind(things[0] ?? "")}`));
    if (things.length > 1 && !same) continue;
    const full = things.map((w) => (traits ? `${w} ${kind}` : w));
    const then: AfterNo = end < rest.length ? next(end) : { text: "" };
    const after = end < rest.length ? ` ; ${then.text}` : "";
    const need = full.map((w) => ` ; need ${w}`).join("");
    // "Bagels, no blueberry, plain" is plain bagels, not all the others too.
    const bare = traits && reads.bare(last);
    const yes = bare ? [...head.slice(0, -1), ...full.map((w) => `need ${w}`), ...each(out).map((w) => `no ${w}`)].join(" ; ") : start + need;
    if (things.length === 1) return { text: yes + after + manners, either: then.either && { words: then.either.words, yes: `${yes} ; ${then.either.yes}${manners}`, no: `${yes} ; ${then.either.no}${manners}` } };
    return { text: start + after + manners, either: { words: new Intl.ListFormat("en-US").format(things), yes: yes + after + manners, no: start + full.map((w) => ` ; no ${w}`).join("") + after + manners } };
  }
  return { text: clause };
}

const COUNTS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const A_COUNT = new RegExp(`\\b(${COUNTS.slice(1).join("|")})[ -](?=(?:pack|pk|ct|count|piece|pc|ounce|oz|inch)\\b(?! of\\b))`, "gi");
const PEOPLE = "(?:(?:our|my|the|most|all) )?(?:customers?|guests?|kids|people|staff|boss|chef|wife|husband|manager|owner|everyone|everybody|nobody|no one|they|we|i)(?: here)?";
const DISLIKE = "(?:(?:really|just|all|never|do not|don['’]?t|does not|doesn['’]?t|will not|won['’]?t|can['’]?t|cannot) )*(?:hates?|likes?|buys?|bought|eats?|wants?|orders?|sells?|moves?|touch(?:es)?|stand)";
/** Why they don't want it changes nothing: "no blueberry, our customers hate it". What somebody can't eat does, and stays. */
const REASONS = [
  new RegExp(`[\\s,;(–—-]+(?:because |since |as |cuz |coz |bc )?${PEOPLE} ${DISLIKE} (?:it|them|that|those|these|that one|those ones)\\)?(?=\\s*(?:$|[,;.!\\n]))`, "gi"),
  /[\s,;(–—-]+(?:because |since |cuz |coz |bc )?(?:it|they|those|these|that one) (?:never |do(?:es)? not |do(?:es)?n['’]?t |did not |didn['’]?t )(?:sells?|moves?)(?: (?:here|well|at all))?\)?(?=\s*(?:$|[,;.!\n]))/gi,
  /[\s,;(–—-]+(?:because |since |cuz |coz |bc )?(?:we|i)(?:['’]?ve| still| already| have| got)+ (?:plenty|enough|lots|tons|too many)(?: of (?:it|them|those|these|that))?(?: (?:left|already|still|here))?\)?(?=\s*(?:$|[,;.!\n]))/gi,
];
const CAN_EAT = /\b(?:allerg\w*|intoleran\w*|celiac|coeliac|diet\w*|halal|kosher|vegan|vegetarian|safe|sick|reaction)\b/i;

/** Shorthand and side remarks, put the way the search reads them. */
export function shorthand(typed: string, goods: (words: string) => boolean): string {
  const reasons = CAN_EAT.test(typed) || !ANY_NO.test(typed) ? typed : REASONS.reduce((t, re) => t.replace(re, ""), typed);
  return (/[a-z]/i.test(reasons) ? reasons : typed)
    .replace(A_COUNT, (_, n: string) => `${COUNTS.indexOf(n.toLowerCase())} `)
    // "Is there no more tiramisu?" asks for it.
    .replace(/^\s*(?:is|are) there no (?:more )?(?=[a-z][^,;.!?\n]*\?)/i, "do you have ")
    // "Cut the danish, 3 cs muffins"
    .replace(/(^|[,;.\n]\s*)cut (?:out )?(?:the |all the |my |our )?([a-z][a-z' ]*?)\s*[,;.]\s*(?=\d|[a-z])/gi, (all, before: string, what: string) => (goods(what) ? `${before}no ${what} ; ` : all))
    // "No need danish, muffins lang"
    .replace(/\bno need (?:na )?(?:the |any )?([a-z][a-z' ]*?)(?=\s*(?:$|[,;.!\n]))/gi, (all, what: string) => (goods(what) ? `no ${what}` : all))
    .replace(/(?<=[a-z]{3}) lang(?: po)?(?=\s*(?:$|[,;.!\n]))/gi, " only");
}
