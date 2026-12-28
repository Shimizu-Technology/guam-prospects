import { MACHINE_BRANDS } from "./data";
import { slips } from "./words";

/** Names as they're printed, one word each. Harney is enough of "Harney & Sons" to tell it by. */
const NAMES = ["Mighty Leaf", "Big Train", "Devil Mountain", "Frozen Bean", "Lotus Energy", "David Rio", "Shangri La", "Tea Zone", "Super Crema", "Lavazza", "Torani", "Harney", "Mountanos", "MoCafe", ...MACHINE_BRANDS]
  .map((name) => name.split(" "))
  .sort((a, b) => b.length - a.length);

/** The way it sounds, near enough: "mitey" is mighty, "leef" is leaf, "trane" is train. */
const sound = (word: string) =>
  word.replace(/igh/g, "i").replace(/ph/g, "f").replace(/ck/g, "k").replace(/z/g, "s").replace(/(.)\1+/g, "$1").replace(/ey$|ie$|i$/, "y").replace(/ea/g, "e").replace(/a[iy]/g, "a").replace(/(^|[^aeiou])e$/, "$1").replace(/([aeiou][^aeiou])e$/, "$1");

const isNear = (typed: string, name: string) => typed.length > 3 && (sound(typed) === sound(name) || slips(typed, name) <= (name.length > 6 ? 2 : 1));

/** Their words with a misspelled brand put right, and what was read as what. `ordinary` words are never a slip on their own. */
export function spelled(text: string, ordinary: (word: string) => boolean): { text: string; read: [typed: string, as: string][] } {
  const read: [string, string][] = [];
  const parts = text.split(/([^\p{L}\p{N}'’]+)/u);
  for (const name of NAMES)
    for (let i = 0; i + 2 * name.length - 2 < parts.length; i += 2) {
      const typed = name.map((_, j) => parts[i + 2 * j]!.toLowerCase());
      const own = name.map((word) => word.toLowerCase());
      if (typed.every((word, j) => word === own[j])) continue;
      // One word is only a brand when it sounds the same and is spelled too far off to be read already.
      const slip = (word: string, j: number) =>
        word !== own[j] && word !== `${own[j]!}s` && !own[j]!.startsWith(word) && isNear(word, own[j]!) && !(ordinary(word) && !(name.length > 1 && typed.some((one, k) => one === own[k])));
      const fits = typed.every((word, j) => word === own[j] || slip(word, j)) && (name.length > 1 ? name.every((_, j) => j === 0 || /^[ -]+$/.test(parts[i + 2 * j - 1]!)) : sound(typed[0]!) === sound(own[0]!) && slips(typed[0]!, own[0]!) > 1);
      if (!fits) continue;
      typed.forEach((word, j) => {
        if (word === own[j]) return;
        read.push([parts[i + 2 * j]!, name[j] === "Crema" ? "crema" : name[j]!]);
        parts[i + 2 * j] = name[j]!;
      });
    }
  return { text: parts.join(""), read };
}

const SELLS =
  "(?:(?:(?:best|top|hot(?:test)?|biggest|fast(?:est)?|good)[\\s-]*sell(?:ers?|ing)|(?:(?:the|your|ur|most|more|really) )*(?:popular|favou?rited?)|(?:crowd|fan|customer)[\\s-]*favou?rites?)(?: (?:items?|products?|ones?|things?|stuff|sellers?)\\b)?|(?:that )?sells? (?:the )?(?:best|most|fastest))";
const BEST = new RegExp(`(?:\\b(?:what(?:['’]?s| is| are| r)?|whats|which(?: is| are| one is| ones are)?|show me|list(?: of)?|see|any|do (?:you|u) have) )?(?:\\b(?:the|your|ur|ya|y['’]?all['’]?s|a|some) )*\\b${SELLS}\\b[\\s?!.]*`, "iu");
/** "What's your best selling syrup" is about their sales. "Our best seller is taro" is about the buyer's. */
export function bestSellers(text: string): { rest: string; asks: boolean } | undefined {
  const ours = new RegExp(`(?:\\b(?:our|my) (?:\\p{L}+ )?${SELLS}(?: (?:is|are|here is|here are))?\\b)[\\s:,-]*`, "iu");
  if (ours.test(text)) return { rest: text.replace(ours, " ").trim(), asks: false };
  return BEST.test(text) ? { rest: text.replace(BEST, " ").trim(), asks: true } : undefined;
}

const PUT = "(?:put|add|send|give|do|get|make it|bring|include|swap in|want|need)";
const OFF = "(?:remove|take (?:off|out)|cut|delete|(?:drop|cancel|scratch)(?! [^,;.!?\\n]*\\band add\\b))";
const HOW = "(?:please|pls|plz|kindly|can (?:you|u)|could you|just|hi|hey|hello)[\\s,!.]+";
const SHAVED = "(?:sno(?:w)?[\\s-]*cones?|shaved?[\\s-]*ice|ice shavers?|raspados?)";
/** The same order in words the search reads. What they typed is still what's sent. */
export const saidPlainly = (text: string) =>
  text
    .replace(/\bmac[\s-]*nuts?\b/giu, "macadamia nut")
    .replace(/\bw\/?b\b/giu, "whole bean")
    // "Walang taro, matcha na lang": no taro, just matcha.
    .replace(/\b(?:wala(?:ng)?|(?:hu)?wag(?: na)?(?: (?:ang|ng|yung))?|ayaw (?:ko|namin)(?: na)?(?: (?:ng|ang|sa))?|hindi(?: na)?(?: (?:po|ko|namin))?(?: (?:gusto|kailangan|need))?(?: (?:ng|ang|yung))?) (?=\p{L}{3})/giu, "no ")
    .replace(/(^|[,;.!?\n]\s*|\b(?:pero|but|and|at)\s+)([^,;.!?\n]{2,40}?) (?:na )?lang(?: (?:po|muna|please|pls))*(?=\s*(?:$|[,;.!?\n]))/giu, "$1just $2")
    // "Black tea bags for iced tea".
    .replace(/\btea ?bags? (?=(?:for|to make) (?:making )?iced? teas?\b)/giu, "tea ")
    .replace(/\bmagkano (?:po )?(?:ang |yung )?/giu, "how much is ")
    .replace(/\border (?:ko|namin)(?: po)?(?= )/giu, "order")
    // "We have too much of these already: taro, matcha." is no to each of them.
    .replace(/\b(?:we|i)(?:['’]ve)?(?: still| already)* (?:have|got)(?: got)?(?: still| already)* (?:too (?:much|many)|plenty|enough|lots|a lot)(?: of)?(?: (?:these|those|this|them|the following))?(?: already| still| left| here| now)*\s*[:–—-]\s*([^.;:!?\n]{3,200})/giu, (_, list: string) => list.split(/\s*(?:,|&|\band\b)\s*/i).filter(Boolean).map((one) => `no ${one}`).join(", "))
    // "Muna, marami pa kami": for now, we still have plenty.
    .replace(/[\s,]+(?:muna\b[\s,]*)?(?:marami|madami)(?: pa)?(?: (?:kami|ako|kaming|akong))?(?: (?:pa|nito|niyan|dito))*(?=\s*(?:$|[,;.!?\n]))/giu, "")
    // "No java chip this week we still have plenty": why not.
    .replace(/(\b(?:no|skip|hold) [^,;.!?\n]{3,40}?)[,\s]+(?:(?:because|since|bc|cuz|coz|as) )?(?:we|i)(?:['’]ve| have)? ?(?:still |already )?(?:have|got|has|have got)? ?(?:plenty|enough|lots|a lot|a ton|tons|some)(?: (?:left|here|still|of (?:it|them|that)))*(?=\s*(?:$|[,;.!?\n]))/giu, "$1")
    // "Strawberry snow cone syrup" is syrup for shave ice.
    .replace(new RegExp(`\\b${SHAVED}\\s+((?:\\p{L}+ )?(?:syrups?|flavou?rs?))\\b`, "giu"), (_, what: string) => `${what.replace(/flavou?rs?/i, "syrup")} for shave ice`)
    // "Pls remove the taro and put honeydew".
    .replace(new RegExp(`^((?:${HOW})*)(?!drop off\\b)${OFF} (?:the |my |our |all )*((?:(?! (?:from|off) )[^,;.!?\\n]){3,40}?)[,;.]? (?:(?:and|then|&|n) )*(?:${HOW})*${PUT} (?:the |some |us |me |in |on )*(?=\\p{L}|\\d)`, "iu"), "no $2; ")
    // "No longer need the taro just the java chip".
    .replace(/^((?:(?:we|i) )?(?:no longer|do ?n['’]?t|do not) (?:need|want)) (?:the |any |more )*([^,;.!?\n]{3,40}?),? (?:any ?more,? )?(?:but )?(?:just|only) (?:(?:need|want|send|the) )*(?=\p{L}|\d)/iu, "no $2; ")
    // "I said no coconut! Just vanilla syrup".
    .replace(/(^|[.!?;,\n]\s*)(?:like )?(?:i|we) (?:already |just )?(?:said|told (?:you|u)|asked for|mean|meant)[,:]? (?=no\b)/giu, "$1")
    .replace(/\b(no [^,;.!?\n]{3,40})!+ (?=(?:just|only)\b)/giu, "$1, ")
    // "We don't have any more honeydew, can we get 3 cases": three of those.
    .replace(/^(?:(?:hi|hello|hey)[\s,!.]+)?(?:(?:we|i)(?:['’]?re| are| am|['’]m)? )?(?:(?:do ?n['’]?t|do not) have (?:any )?(?:more )?|have no (?:more )?|(?:there['’]?s )?no more (?![^,;.!?\n]* (?:on|for|in|with|from|at|to|of|please|pls|thanks?)\b)(?=[^,;.!?\n]+,? (?:(?:we|i) )?need\b)|(?:all |almost )?out of |ran out of )(?:the |our )?([^,;.!?\n]{3,40}?)(?: left| any ?more)?[,;.!]? (?:(?:so|and|pls|please) )*(?:can (?:we|i|you) (?:get|have|send)|(?:we |i )?need|send|get|give)(?: us| me)? (\d{1,3}|a|an|one|two|three|four|five|six|some)(?: more)? ?(cs|cases?|bags?|boxe?s?|bottles?|jugs?|more)?(?: (?:of (?:it|them|that)|(?:please|pls|plz|asap|today|tomorrow|this week|more|thanks?|thank you|thx|tnx|hi)))*[\s.!?]*$/iu, "$2 $3 $1")
    // "We usually order A and B. Same again pls but no hazelnut this time".
    .replace(/^((?:(?:hi|hello|hey)[\s,!.]+)?)(?:we|i) (?:usually|normally|always|typically) (?:order|get|buy|do|have) ([\s\S]+?)[\s.,;!-]+(?:(?:can (?:we|i) (?:get|have|do)|send|do|please|pls|need) )*(?:the )?same(?: (?:order|thing|again|as (?:usual|always|before|last time)))*(?: (?:please|pls|plz|thanks|thx))*(?:[\s,.;!-]+(?:but )?(no [^,;.!?\n]{3,40}?)(?: (?:this time|this week|today|for now|please|pls))*)?[\s.!]*$/iu, (_, hi: string, order: string, no?: string) => `${hi}${order}${no ? `, ${no}` : ""}`);
