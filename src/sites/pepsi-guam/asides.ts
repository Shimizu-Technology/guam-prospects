/*
 * What a buyer says around an order: why they don't want a drink, what will do if we're out, and what their place hasn't
 * got. Said the short way first, so the rest of the reading sees only the order. The buyer keeps their own words.
 */
import type { Words } from "./ready";

const PACK = "(?:(?:12|20) ?oz(?: (?:cans|bottles))?|cans?|bottles?|syrups?|bibs?|bag in box)";
const A_NO = "(?:no|not|without|skip|cut|drop|cancel|remove|minus|hold|except|leave out|(?:don['’]?t|do not) (?:want|need|send|bring))";
const WHO = "(?:(?:our|my|the|some|most|a few|lots of|all) )*(?:customers?|people|guests?|kids|folks|regulars|staff|crew|nobody|no ?one|they)";
const END = "(?= *(?:$|[,;.!?\\n)]))";

const REASON = new RegExp(`((?:^|[^a-z])${A_NO} (?:the |any |more |anymore )*)([^,;.!?\\n]{2,40}?)[, ]+(?:bc|b\\/c|because|cause|['’]?cuz|coz|cos|since|as|due to) ([^,;.!?\\n]+)[,;.]? *`, "gi");
const LEAVE_OUT = /(?:[,;]? *\b(?:so|and|but|please|pls) +)*\bleave (?:the |all the |any )?(?!out\b)([^,;.!?\n]{2,40}?) out(?: of (?:it|this|the order))?(?= *(?:$|[,;.!?\n]|(?:please|pls|thanks|and|but|this)\b))[,;.]? */gi;
const COMPLAINED = new RegExp(`(?:[,;]? *\\b(?:so|and|but|because|bc|since) +)*\\b${WHO} (?:always |all |keep |really |have |has |been )*complain(?:ed|ing|s)? about (?:the |our |your )?([^,;.!?\\n]{2,40}?)(?: so (?:no more of (?:that|it|those|them)|(?:please )?stop (?:sending|bringing) (?:it|that|them)))?(?=${END}| (?:so|and|but|please)\\b)[,;.]? *`, "gi");
const SAID_WHY = new RegExp(`(^|[,;.!?\\n] *)${WHO} (?:(?:always |all |just |have |keep )*complain(?:ed|ing|s)?|(?:don['’]?t|do not|never|won['’]?t|didn['’]?t)? ?(?:buys?|likes?|drinks?|wants?|asks? for|touch(?:es)?|orders?|hates?) (?:it|that|them|those)(?: (?:here|anymore|much))?)${END}[,;.]? *`, "gi");

const ALL_YOU_HAVE = /,? *\b(?:if|when) (?:that|it|this|they|those)(?:['’]?s| is|['’]?re| are)? (?:all|what|the only (?:ones?|thing|kind)) (?:that )?(?:you|u|yall|ya)(?:['’]?ve| have| got| guys have)*(?: (?:got|left|in stock|in|right now))*\b|,? *\bwhat ?ever (?:one |ones |kind )?(?:you|u|yall|ya)(?:['’]?ve| have| got| guys have)+(?: (?:got|left|in stock|in|right now))*(?= *(?:$|[.!?]))/gi;
const IF_NO_PACK = new RegExp(`^([^,;.!?\\n]{2,40}?)[,;]? +(?:or |but )?(${PACK})(?: (?:is|are))? *(?:ok|okay|fine|good|works?|will do)?,? if (?:there['’]?s |there is |there are |you have |you['’]?re |youre )?(?:no|not|out of|no more) (${PACK})(?: left)?(?= *(?:$|[.!?]))`, "i");
const OR_PACK = new RegExp(`^([^,;.!?\\n]{2,40}?) (${PACK}),? or (?:just )?(${PACK})(?: (?:is|are) (?:ok|okay|fine|good))?(?= *(?:$|[.!?]))`, "i");
const IF_OUT = /([^,;.!?\n]{2,40}?),? +(?:but |and |or )?if (?:(?:you['’]?re|youre|you are|its|it['’]?s|it is|they['’]?re|theyre|that['’]?s|thats) )?(?:all )?(?:out(?: of (?:stock|it|that|them))?|sold out|not available|unavailable|not in(?: stock)?),? *(?:then |just |get |send |do |give me |we['’]?ll take )*([^,;.!?\n]{2,40}?)(?: (?:instead|is fine|is ok|works))?(?= *(?:$|[,;.!?\n]))/gi;

const NO_FOUNTAIN = /(^|[,;.!?\n] *)(?:(?:we|i|they|my (?:shop|store|place|cafe)|our (?:shop|store|place|cafe)) )?(?:just )?(?:don['’]?t|do not|doesn['’]?t|does not) (?:have|own|run|use|got) (?:a |an |any |our own )?(?:(?:soda |drink )?fountain(?: machine| drinks?| system)?|soda (?:machine|gun)|drink dispenser|dispenser)(?: (?:here|yet|at (?:our|my|the) \w+))?[,;.]? *(?:(?:so|and|but|just) +)*/i;
const NOT_PICKY = /(^|[,;.!?\n] *)(?:(?:we|i)(?:['’]?re|['’]?m| are| am)? )?(?:not|aren['’]?t|ain['’]?t) (?:too |very |really |that )?(?:picky|fussy|particular|choosy)(?: at all)?[,;.]? *(?:(?:so|and|just) +)*/gi;
const ICE_IN_IT = /(^|[,;.!?\n] *)(?:no|without|skip(?: the)?|hold(?: the)?) ice (?:in|with) (?:the |our |my |any |those |these )?(?:drinks?|cups?|sodas?|glass(?:es)?|it|them|pepsi)[,;.]? *(?:(?:and|but) +)?/gi;
const BUT_THEIRS = /\b(anything|everything|whatever|any (?:drinks?|sodas?|colas?|pop)|all (?:the )?(?:drinks?|sodas?|colas?)) (?:but|except(?: for)?|besides|other than|that isn['’]?t|that['’]?s not) ([^,;.!?\n]{2,30}?)(?= *(?:$|[,;.!?\n]))/gi;

/** "Pepsi x, Dr Pepper 2 cs": the x is a no. "Pepsi x 2" is an amount. */
const MARKED_X = /(^|[,;\n] *)([^,;.!?\n]{2,30}?) x(?= *(?:$|[,;\n]))/gi;
/** "No need Pepsi, Dr Pepper lang": only the second. */
const LANG = /^(?:no need|wala|ayaw)(?: (?:the|of|for|ng|ang|na))* ([^,;.!?\n]{2,30}?)[,;] *([^,;.!?\n]{2,40}?) (?:lang|only|nalang|na lang)(?: po)?[ .!]*$/i;
/** "Is there no more Pepsi?" asks for it. */
const ANY_LEFT = /^(?:is|are) there (?:really )?no more ([^,;.!?\n]{2,40}?)(?: left| in stock)?[ ?.!]*$/i;

/** A filled-in form: "syrup not Dr Pepper, cans yes Dr Pepper". */
const FILLED = new RegExp(`^(${PACK}) ?[:-]? ?(yes|no|not|ok) ?[:-]? (.+)$`, "i");

export function withoutAsides(typed: string, words: Words): string {
  const lines = typed.split(/[,;\n]+/).map((line) => FILLED.exec(line.trim()));
  if (lines.length > 1 && lines.every((line) => line && words.names(line[3]!)) && lines.some((line) => /^(?:yes|ok)$/i.test(line![2]!))) {
    return lines.map((line) => `${/^no/i.test(line![2]!) ? "no " : ""}${line![3]} ${line![1]}`).join("; ");
  }
  const drink = (what: string) => words.names(what) && !words.goods(what);
  let text = typed
    .replace(MARKED_X, (whole, before: string, what: string) => (drink(what) && typed.trim() !== whole.trim() ? `${before}no ${what}` : whole))
    .replace(LANG, (whole, first: string, other: string) => (words.ours(first) && words.ours(other) ? `no ${first}; ${other}` : whole))
    .replace(ANY_LEFT, (whole, what: string) => (drink(what) ? what : whole))
    .replace(REASON, (whole, no: string, what: string, why: string) => (drink(what) && !words.names(why.replace(/\bdrinks?\b/gi, "")) ? `${no}${what}; ` : whole))
    .replace(COMPLAINED, (whole, what: string) => (drink(what) ? `; no ${what}; ` : whole))
    .replace(LEAVE_OUT, (whole, what: string) => (words.ours(what) ? `; no ${what}; ` : whole))
    .replace(ALL_YOU_HAVE, "")
    .replace(IF_NO_PACK, (whole, what: string, other: string, first: string) => (drink(what) ? `${what} ${first}; ${what} ${other}` : whole))
    .replace(OR_PACK, (whole, what: string, first: string, other: string) => (drink(what) ? `${what} ${first}; ${what} ${other}` : whole))
    .replace(IF_OUT, (whole, first: string, other: string) => (drink(first) && words.ours(other) ? `${first}; ${other}` : whole))
    .replace(NOT_PICKY, "$1")
    .replace(ICE_IN_IT, "$1")
    .replace(BUT_THEIRS, (whole, all: string, what: string) => (words.theirs(what) ? all.replace(/^(?:anything|whatever)$/i, "everything") : whole));
  if (/\bno\b/i.test(text)) text = text.replace(SAID_WHY, "$1");
  if (NO_FOUNTAIN.test(text)) {
    const rest = text.replace(NO_FOUNTAIN, "$1").trim();
    if (words.names(rest) && !new RegExp(`\\b(?:${PACK})\\b`, "i").test(rest)) text = `${rest}; no syrup`;
  }
  return text === typed ? typed : text.replace(/(?:[;,] *){2,}/g, "; ").replace(/^[ ,;]+|[ ,;-]+$/g, "").replace(/ +(?=[,;])/g, "");
}
