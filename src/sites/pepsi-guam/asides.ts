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

/** "Don't show me cans", "nothing from Gatorade", "I can't take Pepsi". */
const NOT_THESE = /(^|[,;.!?\n] *|\b(?:and|but|so) )(?:(?:i|we|they) )?(?:(?:please |pls )?(?:don['’]?t|do not) (?:show|give|offer|quote)(?: (?:me|us))?|(?:i|we) (?:can['’]?t|cannot|can not) (?:take|use|have|carry|sell|serve|do|fit|store)|nothing (?:from|by)|none of)(?: (?:the|any|your|that|this|those|these|more))* ([^,;.!?\n]{2,30}?)(?: (?:here|now|anymore|any more|right now|at the moment|this (?:week|time)))?(?= *(?:$|[,;.!?\n]))/gi;
/** "Bottles won't fit in the chiller", "Pepsi won't fit the menu", "because bottles are too big". */
const WONT_FIT = new RegExp(`(^|[,;.!?\\n] *|(?:[, ]+)\\b(?:and|but|because|since|bc|cuz|as) )(?:the |our |your )?([^,;.!?\\n]{2,30}?) (?:(?:just |really |still )*(?:won['’]?t|wouldn['’]?t|will not|don['’]?t|do not|doesn['’]?t|does not|didn['’]?t|did not|can['’]?t|cannot|never)(?: (?:even|really|quite))? (?:fit|do|sell|move|go)|(?:is|are|['’]?s|were|was) (?:just |way |much )*too (?:big|large|tall|long|wide|heavy|bulky|sweet|expensive|pricey))(?: [^,;.!?\\n]*?)?(?= *(?:$|[,;.!?\\n]|\\b(?:so|but)\\b))`, "gi");
/** What they mean to do about it, once it's been said: "so skip it". */
const SO_SKIP = /[, ]+(?:so|and) (?:please |pls |just )*(?:skip|drop|leave|cut|cancel|lose|hold|no more of|stop (?:sending|bringing)) (?:it|that|them|those|this)(?: (?:out|off))?(?= *(?:$|[,;.!?\n]))/gi;
/** "No bottles, they won't fit" and "no more 20 oz they dont fit our cooler". */
const THEY_WONT = /(\b(?:no|no more|skip|cut|drop|without)(?: (?:the|any|more))* [^,;.!?\n]{2,25}?),? (?:(?:because|since|bc|cuz|as) )?(?:they|it|those|them|that)(?:['’]?(?:re|s|ll))? (?:are |is |just |all |always |will |keep |would )*(?:won['’]?t|don['’]?t|do not|doesn['’]?t|didn['’]?t|never|can['’]?t|cannot|not|break|breaks|breaking|sell|too|sit|sits|go bad|expire|leak|leaks|explode)(?: [^,;.!?\n]*)?(?= *(?:$|[,;.!?\n]))/gi;
/** "Customers dont like Mug, they want A&W." */
const THEY_WANT = new RegExp(`(^|[,;.!?\\n] *)${WHO} (?:(?:really|just|all) )*(?:don['’]?t|do not|never|didn['’]?t|won['’]?t|hates?|can['’]?t stand) ?(?:really )?(?:like|want|drink|buy|touch|order|ask for)? ?(?:the |our )?([^,;.!?\\n]{2,30}?),? (?:they|so they|but they)(?:['’]?d)? (?:all |just |really |always )*(?:want|like|prefer|love|ask for|asked for|drink|buy|rather have|need)(?: the)? `, "gi");
/** "Dr Pepper out of stock? Send root beer" and "out of Dr Pepper so send Mug": the second first. */
const SEND_THIS = /^(?:(?:if )?(?:(?:is|are|if) )?(?:the |your |you['’]?re |ur )?(?:([^,;.!?\n]{2,30}?) (?:is |are )?(?:out of stock|sold out|all out|unavailable|not available|out)|(?:sold )?out of ([^,;.!?\n]{2,30}?)))((?: right now| today| again)?[?.!,;]*) *(?:(?:so|then|ok|if so|if yes|please|pls|just|we['’]?ll take|can you|could you) )*(?:send|bring|give|get|take|do|we['’]?ll take|i['’]?ll take)(?: (?:me|us))?(?: (?:the|some))? ([^,;.!?\n]{2,40}?)(?: (?:instead|then|please|pls|thanks))*[ .!?]*$/i;
/** "What else for the fountain besides Pepsi". */
const ELSE_POURED = /^(?:what(?:['’]?s| is| are)? (?:else|other)[^,;.!?\n]*?|anything else |what (?:do|can) (?:you|u|we) [^,;.!?\n]*?)\b(?:for|on|in|at) (?:the |our |my |a )?(?:soda )?fountain(?: machine)? (?:besides|except(?: for)?|other than|but not|aside from|apart from|without) ([^,;.!?\n]{2,30}?)[ ?.!]*$/i;
/** "Dr Pepper cans not bottles 3 cs": how many says nothing about which. */
const NOT_THEN_MANY = new RegExp(`\\b((?:no|not) ${PACK}),? (?:x ?)?\\d+ ?(?:x\\b|cs|cases?|boxes|box|ea|each)?(?= *(?:$|[,;.!?\\n]|and\\b))`, "gi");
/** "Orange Crush not orange Gatorade": the same word in both names is no reason to wonder. */
const NOT_THAT = /^([^,;.!?\n]{3,30}?),? (?:and )?not (?:the )?([^,;.!?\n]{3,30}?)[ .!]*$/i;

/** A filled-in form: "syrup not Dr Pepper, cans yes Dr Pepper". */
const FILLED = new RegExp(`^(${PACK}) ?[:-]? ?(yes|no|not|ok) ?[:-]? (.+)$`, "i");

export function withoutAsides(typed: string, words: Words): string {
  const lines = typed.split(/[,;\n]+/).map((line) => FILLED.exec(line.trim()));
  if (lines.length > 1 && lines.every((line) => line && words.names(line[3]!)) && lines.some((line) => /^(?:yes|ok)$/i.test(line![2]!))) {
    return lines.map((line) => `${/^no/i.test(line![2]!) ? "no " : ""}${line![3]} ${line![1]}`).join("; ");
  }
  const drink = (what: string) => words.names(what) && (/^mug$/i.test(what.trim()) || !words.goods(what));
  const pack = (what: string) => new RegExp(`^${PACK}$`, "i").test(what.trim());
  const thing = (what: string) => pack(what) || (words.ours(what) && drink(what));
  let text = typed
    // "Pepsi / no Dr Pepper / 7UP" is a list with a line between, like one with commas.
    .replace(/^(?!\s*(?:no|not|without|skip)\b)[^/\n]+ \/ (?=.*\bno\b)[\s\S]+$/i, (whole) => whole.replace(/ \/ /g, ", "))
    .replace(ELSE_POURED, (whole, what: string) => (drink(what) ? `fountain; no ${what}` : whole))
    .replace(SEND_THIS, (whole, first: string | undefined, second: string | undefined, mark: string, other: string) => {
      const out = first ?? second!;
      return drink(out) && words.ours(other) ? (mark.includes("?") ? `${other}; ${out}` : other) : whole;
    })
    .replace(THEY_WANT, (whole, start: string, what: string) => (drink(what) ? `${start}no ${what}; ` : whole))
    .replace(THEY_WONT, (whole, no: string) => (thing(no.replace(/^(?:no more|no|skip|cut|drop|without)(?: (?:the|any|more))* /i, "")) ? `${no}; ` : whole))
    .replace(WONT_FIT, (whole, _start: string, what: string) => (thing(what) ? `; no ${what.replace(/ (?:and|&) /gi, " or ")}; ` : whole))
    .replace(NOT_THESE, (whole, _start: string, what: string) => (thing(what) ? `; no ${what}; ` : whole))
    .replace(NOT_THEN_MANY, "$1")
    .replace(NOT_THAT, (whole, one: string, two: string) => {
      const [a, b] = [one, two].map((name) => name.toLowerCase().split(/ +/));
      if (/\b(?:i|we|they|you|do|does|is|are|but|or|want|need)\b/i.test(one) || !drink(one) || !drink(two) || !a!.some((w) => b!.includes(w)) || pack(two)) return whole;
      return `${one}; no ${/\bgatorade\b/i.test(two) && !/\bgatorade\b/i.test(one) ? "gatorade" : two.replace(/\bchamorro (?:iced |lemon )*tea\b/i, "chamorro cha")}`;
    })
    .replace(MARKED_X, (whole, before: string, what: string) => (drink(what) && typed.trim() !== whole.trim() ? `${before}no ${what}` : whole))
    .replace(LANG, (whole, first: string, other: string) => (words.ours(first) && words.ours(other) ? `no ${first}; ${other}` : whole))
    .replace(ANY_LEFT, (whole, what: string) => (drink(what) ? what : whole))
    .replace(REASON, (whole, no: string, what: string, why: string) => (drink(what) && !words.names(why.replace(/\bdrinks?\b/gi, "")) ? `${no}${what}; ` : whole))
    .replace(SO_SKIP, (whole, at: number, all: string) => (/; no [^;]+; *$/.test(all.slice(0, at)) ? "" : whole))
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
