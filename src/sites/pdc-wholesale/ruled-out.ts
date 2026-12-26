import { saysNo } from "../../kit/diet";
import { COMES_IN, DIET, folded } from "./words";

/**
 * What a buyer says they don't want, in the words of this list: "chicken, omit Tyson", "lettuce, hold the iceberg",
 * "2 cases bagels (no blueberry), 3 cases romaine". Allergies and common foods are the shared reader's.
 */
export interface RuledOut {
  /** The search without any of it. */
  left: string;
  /** The search with a misspelled word after a "no" put right, for the shared reader. */
  fixed: string;
  /** Each thing they don't want, as words on the list. */
  out: string[][];
  /** They don't want it hot, which few listings say. */
  mild: boolean;
  /** There's a "no" in it we can't place. Then nothing is listed. */
  unread: boolean;
}

/** After "no" or "not", these rule out nothing to eat. */
const NOT_A_THING = "(?!\\s*(?:\\.? ?#?\\d|(?:sure|rush|hurry|worries|problem|idea|clue|later|longer|yet|less|more than|if|only|too|so|very|overly|have|today|tomorrow|tonight|until|till|before|after|on|else|need to|substitut\\w*|subs|swaps?|replacements?|partials?|back ?orders?|exceptions?|receipts?|signature|invoices?|raw|cooked)\\b))";
const DONT = "(?:do not|does not|did not|will not|don['’]?t|doesn['’]?t|won['’]?t|didn['’]?t)";
/** "Pass on the hearts", "we've had enough lamb", "hold the iceberg": a no without the word. */
const SOFTER = "(?:a )?(?:hard )?pass(?:ing)? on|(?:(?:(?:i|we)(?:['’]ve|ve)? )?(?:had|got)|(?:i|we) have) (?:more than )?enough(?: of)?|(?:sick|tired|done|fed up|over it) with|['’]?cept(?: for)?|hold(?: off on)?(?= the| any)";
const LEAD = [
  SOFTER, `no more${NOT_A_THING}`, "no need for", `(?:no|not)\\b${NOT_A_THING}`, "without", "neither", "w\\/o", "minus", "except(?:ing)?(?: for)?", "exclud(?:e|es|ing)", "omit(?:s|ting)?", "avoid(?:s|ing)?", "skip(?:ping)?", "(?:leave|leaving|take) (?:out|off)(?= )", "ditch", "nix",
  "other than", "apart from", "aside from", "(?<=\\S )besides", "instead of", "rather than", "(?<=\\b(?:any|every)(?:thing)? )but", "(?<=\\b(?:all|any|every)(?: [a-z]+)? )but", "never(?: (?:buy|want|use|eat|like|order|get|take|serve|sell))?", "sans", "nor", "hates?", "dislikes?", "can(?:['’]?t|not| not) (?:stand|do|use|sell|serve)",
  `${DONT} (?:want|like|need|eat|use|send|give|include|add|bring|put|take|buy|get|order|show|sell|serve)(?: me| us)?`, "(?<!(?:not|n['’]?t) )forget(?: about)?", "sick of", "tired of", "(?:that|which) (?:isn['’]?t|aren['’]?t|is not|are not)", "(?:is|are)n['’]?t from",
].join("|");
/** What ends it: a comma, or the start of what they do want. */
const STOP = "$|[,;.?!()\\n]|\\s+(?:but|just|only|need|give|send|want|i|we|instead|for|with|please|pls|then|because|since|thanks?|thank you|delivered|by|to|here|and (?:\\d+|send|need|give|i|we))\\b|\\s+(?:and )?\\d+ ?(?:cases?|cs|box(?:es)?|bags?|sacks?|lbs?|pounds?|pallets?)\\b";
const SAID = new RegExp(`(?:[\\s,(]|^)(?:(?:but|and|just|with|or|i|we|they|that|which|please|pls) )*(?:${LEAD})(?![a-z-])\\s*((?:[^,;.?!()\\n]+(?:, ?[^,;.?!()\\n\\d]+)*,? (?:or|nor) [^,;.?!()\\n]+?|[^,;.?!()\\n]*?))(?=${STOP})`, "i");
/** "Tyson-free", "pork is banned here", "leave the iceberg out". */
const AROUND = [
  /\b(?:keep|leave|take|leaving|keeping) (?:the |any |all )?([a-z][a-z ]*?) (?:out|off)\b/i,
  /\b([a-z'’]+)[ -]free\b(?! (?:range|delivery|shipping|samples?|pickup|of)\b)/i,
  /\b([a-z'’]+(?: [a-z'’]+)?) (?:is|are) (?:a |all )?(?:no[ -]?go|banned|forbidden|off (?:the table|limits)|not (?:wanted|allowed|ok|okay|needed|welcome))\b(?: here)?/i,
];
const SOFT = new RegExp(`(?:^|[\\s,(])(?:${SOFTER})(?![a-z-])`, "i");
const SMALL = /^(?:the|a|an|any|ones?|from|of|kinds?|types?|that|those|these|this|your|my|our|added|extra|in|it|them|anything|brands?|stuff|things?|items?|really|made|by|me|us|all|more|some|other|like|x|for|named|called)$/;
const HOT = /\b(?:spicy|hot|spiced)\b/i;
/** How they want it, or how the order goes. None of these is a food to leave out. */
const HOW = /\b(?:not|never|no) (?:raw|cooked|cut|sliced|chopped|(?:too|so|very|overly) [a-z]+)\b|\b(?:no|don['’]?t|do not) (?:substitut\w*|subs|swaps?|replace\w*|partials?|back ?orders?|exceptions?|receipts?|signature|invoices?|call|text|email|deliver\w*|drop|ring|leave (?:it|them))\b|\bcan['’]?t (?:decide|get|reach|come|pick up|open|log|sign|make)\b|\bfree range\b/gi;

/** `find` gives the word on the list for one they typed, or nothing. */
export function ruledOut(query: string, find: (word: string) => string, names: string[]): RuledOut {
  const none = { left: query, fixed: query, out: [], mild: false, unread: false };
  const nay = (text: string) => saysNo(text.replace(HOW, " ").replace(new RegExp(DIET.source, "gi"), " "), names);
  if (!nay(query) && !SOFT.test(query)) return none;
  // "Ginger, Turmeric & Lime" is one name, comma and all.
  let left = names.filter((name) => /[^\w\s'’-]/.test(name) && query.toLowerCase().includes(name.toLowerCase())).sort((a, b) => b.length - a.length)
    .reduce((text, name) => text.replace(new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), name.replace(/[^\w\s'’-]|\band\b/g, " ").replace(/\s+/g, " ")), query);
  let fixed = left;
  const out: string[][] = [];
  let [mild, unread] = [false, false];
  /** Reads one thing they said no to. False when it isn't a word on the list. */
  const read = (body: string): boolean => {
    let all = true;
    for (const one of body.split(/\s*(?:,|\/|&|\+|\b(?:or|and|nor)\b)\s*(?:no |not |any )?/i)) {
      if (HOT.test(one)) mild = true;
      const words = one.split(/[\s-]+/).filter((word) => word && !HOT.test(word));
      const meant = words.map((word) => ({ word, on: folded(word).split(" ").filter((part) => part && !SMALL.test(part) && !COMES_IN.test(part)).map((part) => [part, find(part)] as const) }));
      const said = meant.flatMap(({ on }) => on);
      // "100% Wheat": the number isn't what they mind
      const missing = said.filter(([part, there]) => !there && !/^\d+$/.test(part));
      if (said.length === 0 && !HOT.test(one) && one.trim()) all = false;
      if (missing.length > 0) all = false;
      else if (said.some(([, there]) => there)) out.push(said.flatMap(([, there]) => (there ? [there] : [])));
      for (const { word, on } of meant) {
        const [[part = "", there = ""] = []] = on;
        if (on.length === 1 && there && there !== part) fixed = fixed.replace(new RegExp(`(?<![\\w])${word.replace(/[^\w]/g, "\\$&")}(?![\\w])`, "gi"), there);
      }
    }
    return all && body.trim() !== "";
  };
  for (let turn = 0; turn < 40; turn += 1) {
    const around = AROUND.map((pattern) => pattern.exec(left.replace(new RegExp(DIET.source, "gi"), (same) => "_".repeat(same.length)))).find(Boolean);
    const said = around ?? SAID.exec(left);
    if (!said) break;
    // "Hold the order until Friday" isn't about food.
    if (!read(said[1] ?? "") && !/^\W*(?:and |please )*hold\b/i.test(said[0])) unread = true;
    left = `${left.slice(0, said.index)} , ${left.slice(said.index + said[0].length)}`;
  }
  left = left
    .replace(/\(\s*,?\s*\)?|\)/g, " ")
    .replace(/\bfor (?:me|us|him|her|them|my [a-z]+)\b/gi, " ")
    .replace(/\s*(?:,\s*)+/g, ", ")
    .replace(/^(?:[\s,]|(?:but|and|or|just)\b)+|(?:[\s,]|\b(?:but|and|or|just|with|i|we|anything|instead|please|pls))+$/gi, "")
    .trim();
  return { left, fixed, out, mild, unread: unread || nay(left) };
}
