/**
 * A second choice: "Treet if you have it, if not Premium", "Premium if no Treet". There's a "not" or an "out" in it, and
 * they'd take either one, so both are shown and nothing is left out.
 *
 * It reads the line's shape, where every letter of our own names is a ◆, and gives back the line with only the two things
 * on it, letter for letter in the same places.
 */
const N = String.raw`◆(?:[◆\s-]*◆)?(?![\s-]*◆)`;
const YOU = "(?:you guys|you|u|ya|yall|y['’]all|they)";
/** Between "if not" and what they'd take: an amount, or a way of asking. A "no", a "cancel" or a "skip" there, and it isn't a second choice. */
const ASK = String.raw`(?:(?:please|pls|then|just|maybe|(?:i|we)(?:['’]?ll| will| can| could)? (?:take|do|get|have)|send|give|get|bring|do|make it|use|sub|substitute|add|us|me|with|in|the|some|any|a|an|of|to|take|also|x|cases?|cs|ctns?|cans|bottles|packs?|boxes|pallets?)\s+|\d+\s*(?:x|cases?|cs|ctns?|cans|bottles|packs?|boxes|pallets?)?\s+)*`;
const STATE = "(?:(?:all |sold |currently )?out(?: of stock)?|gone|unavailable|(?:not|n['’]?t) (?:available|avail|in stock|there|in))";
const IF = "(?:if|when|in case|unless)";
const HAVE = String.raw`(?:if|when|as long as|provided|assuming)\s+(?:${YOU}(?:['’]?ve)?\s+(?:still\s+|do\s+)?(?:have|got|hv|carry|stock|can get)(?:\s+(?:it|them|any|some|that|one|those|enough))?(?:\s+(?:in stock|available|left|on hand|in))?|(?:(?:it|they|that)(?:['’]?s|['’]?re| is| are)\s+)?(?:available|avail|in stock|possible))(?=\s*(?:$|[,;.!?\n)]|(?:if|or|otherwise|else|then|and|but|unless)\b))`;
/** With nothing named in it: "if not", "if you're out", "otherwise". */
const NONE = String.raw`(?:${IF}\s+(?:not (?:available|avail|in stock|possible|there|enough)|not|none(?: left| available| in stock)?|no stock|unavailable|sold out|out(?: of (?:it|them|that|those|stock))?|(?:it|they|that|those)(?:['’]?s|['’]?re| is| are| is| was)?\s*${STATE}|${YOU}(?:['’]?re| are|r)?\s+(?:all\s+|completely\s+)?(?:out|sold out|short)(?: of (?:it|them|that|those|stock))?|${YOU} (?:run|ran|runs) out(?: of (?:it|them|that|those))?|${YOU} (?:do ?n['’]?t|do not) (?:have|got|carry|stock)(?: (?:it|any|them|that|those|enough))?(?: in stock)?|there(?:['’]?s| is| are)? none|needed|necessary|need be|you have to|you need to)|otherwise|or else|else)`;
/** With the first choice named in it: "if no Treet", "if you're out of Treet", "if Treet isn't in stock". */
const NAMED = String.raw`(?:only\s+)?${IF}\s+(?:(?:there(?:['’]?s| is| are)\s+|${YOU}(?: have|['’]?ve got| got| have got)\s+)?(?:no more|no|not)|(?:${YOU}(?:['’]?re| are|r)?\s+)?(?:all\s+)?(?:out of|short on|short of|sold out of|out)|${YOU} (?:run|ran|runs) out of|${YOU} (?:do ?n['’]?t|do not) (?:have|got|carry|stock)|${YOU} (?:ca ?n['’]?t|cannot) get)\s+(?:(?:any|the|more|enough|of)\s+)*`;
const OUT = String.raw`(?:\s+(?:left|available|in stock|on hand))?`;
const IS_OUT = String.raw`(?:(?:['’]?s| is| are)\s*|\s+)${STATE}`;
const LATER = String.raw`\s*[,;.:–—-]?\s*(?:then\s+)?(?=${ASK}◆)`;
const END = String.raw`(?=\s*(?:$|[,;.!)\n]))`;
const PLACE = "(?:back ?-?up|fall ?-?back|plan b|(?:first|second|third|1st|2nd|3rd|next) (?:choice|option|pick)|alternate|alternative|preferred|preference)";
const re = (pattern: string) => new RegExp(pattern, "giu");
/** Each says "either", and what's in the first group, or all of it, comes out of the line. */
const EITHER = [
  re(String.raw`(?<=◆[^;.\n]*)\bsub(?:stitute)?(?:\s+with)?(?=\s+${ASK}${N}\s+${NONE}${END})`),
  re(String.raw`(?:(?:and|but|or)\s+)?${NONE}${LATER}`),
  re(String.raw`(?<=◆)\s+(?:but\s+)?(?:only\s+)?${NONE}${END}`),
  re(String.raw`(?:(?:and|but|or)\s+)?(${NAMED})(?=${N}${OUT}${LATER})`),
  re(String.raw`(?<=◆\s*,?\s*)(?:(?:is|are)\s+)?(?:(?:ok|okay|fine|good)\s+)?(${NAMED})(?=${N}${OUT}${END})`),
  re(String.raw`(?:(?:and|but|or)\s+)?${IF}\s+(?:the\s+)?(?=${N}${IS_OUT}${LATER})`),
  re(String.raw`(?<=◆)\s+(?:but\s+)?(?:only\s+)?${IF}\s+(?:the\s+)?(?=${N}${IS_OUT}${END})`),
  re(String.raw`(?:(?:and|or|but|with)\s+)(?=${ASK}${N}\s+(?:as|for)\s+(?:(?:a|an|the|my|our)\s+)?${PLACE}\b)`),
  re(String.raw`(?<!\bno\s+)(?:\b(?:as|for|and|with|but)\s+)?(?:\b(?:a|an|the|my|our)\s+)?\b${PLACE}(?![\w-])(?:\s+(?:is|would be|choice|option)\b)?`),
  re(String.raw`\b(?:(?:i|we)(?:['’]?d)?\s+)?(?:really\s+)?prefer(?:\s+(?:the|to (?:get|have)))?(?=\s+${ASK}◆[^;.\n]*◆)`),
  re(String.raw`(?<=◆[^;.\n]*)(?:(?:it['’]?s\s+)?(?:ok|okay|fine)\s+to|(?:you\s+|u\s+)?(?:can|may|could))\s+(?:sub|substitute|send|replace)(?:\s+(?:with|in|it with))?(?=\s+${ASK}${N}(?!\s+(?:for|with|by)\b))`),
  re(String.raw`^\s*no(?=\s+${N}\s*\?\s*${ASK}◆)`),
];
/** Said along with it, and nothing by itself. "Vienna is fine" alone is a shelf that's full. */
const ALONG = [
  re(HAVE),
  re(String.raw`(?<=◆)(?:\s+(?:is|are|would be|will be|also)|['’]s)*\s+(?:also\s+)?(?:ok|okay|fine|good|acceptable|works?|will (?:do|work)|not available|unavailable|out of stock|sold out|out|gone|not in stock|is(?:n['’]?t| not) (?:available|in stock))(?:\s+(?:too|also|then|with (?:me|us)|by (?:me|us)))?(?=\s*(?:$|[,;.!?)\n]|(?:send|then|give|get|bring|just|we|i|◆|\d)))`),
  re(String.raw`(?<=◆)\s*\?`),
  re(String.raw`(?<=◆\s*,?\s*)\b(?:but|over|then|only)(?=\s+${ASK}◆)`),
];

/** `shape` is the line with ◆ for each letter of our own names. */
export function eitherOne(line: string, shape: string): string {
  if (!/◆[^◆]*[^◆\s-][^◆]*◆/.test(shape)) return line;
  let left = shape;
  let found = false;
  const cut = (ways: RegExp[]) => {
    for (const way of ways)
      left = left.replace(way, (...found_: unknown[]) => {
        const words = found_[0] as string;
        const at = found_[found_.length - 2] as number;
        found = true;
        const before = left.slice(0, at).trimEnd();
        // The two stay apart: "Premium if no Treet" is "Premium, Treet".
        return (before && !/[,;.:\n(]$/.test(before) ? "," : " ") + " ".repeat(words.length - 1);
      });
  };
  cut(EITHER);
  if (!found) return line;
  cut(ALONG);
  // Letters of ours are as they were, and everything else is what's left.
  return [...line].length === line.length ? [...left].map((letter, i) => (letter === "◆" ? line[i] : letter)).join("") : line;
}
