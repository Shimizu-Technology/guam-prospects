/** What's said around an item that isn't the item: where it's from, the state it should come in, and what to cancel. */

/** Every way a country is typed, and every way a row prints it. "American" and "Italian" are kinds of cheese and dressing. */
const COUNTRIES: [typed: string, from: string, prints: RegExp][] = [
  ["china|chinese|prc|p\\.r\\.c\\.?", "", /\b(?:CHINA|CHINESE)\b/i],
  ["japan|japanese", "", /\bJAPAN(?:ESE)?\b/i],
  ["korea|korean|south korea", "", /\bKOREAN?\b/i],
  ["taiwan|taiwanese", "", /\bTAIWAN(?:ESE)?\b/i],
  ["thailand|thai", "", /\bTHAI(?:LAND)?\b/i],
  ["the philippines?|philippines?|filipino", "", /\b(?:PHILIPPINES?|FILIPINO)\b/i],
  ["vietnam|vietnamese", "", /\bVIETNAM(?:ESE)?\b/i],
  ["poland|polish", "", /\b(?:POLAND|POLISH)\b/i],
  ["canada|canadian", "", /\bCANAD(?:A|IAN)\b/i],
  ["denmark|danish", "", /\b(?:DENMARK|DANISH)\b/i],
  ["norway|norwegian", "", /\bNORW(?:AY|EGIAN)\b/i],
  ["australia|australian", "", /\bAUSTRALIAN?\b/i],
  ["new zealand|nz", "", /\b(?:NZ|NEW ZEALAND)\b/i],
  ["indonesia|indonesian", "", /\bINDONESIAN?\b/i],
  ["malaysia|malaysian", "", /\bMALAYSIAN?\b/i],
  ["", "india|indian", /\bINDIAN?\b/i],
  ["", "(?:the )?(?:usa|u\\.s\\.a?\\.?|us|states|united states|america)|american", /\b(?:USA|US|AMERICAN?)\b|\bU\.S\./i],
  ["", "mexico|mexican", /\bMEXIC(?:O|AN)\b/i],
  ["", "italy|italian", /\bITAL(?:Y|IAN)\b/i],
  ["", "france|french", /\b(?:FRANCE|FRENCH)\b/i],
  ["", "spain|spanish", /\b(?:SPAIN|SPANISH)\b/i],
  ["", "germany|german", /\bGERMANY?\b/i],
  ["", "brazil|brazilian", /\bBRAZIL(?:IAN)?\b/i],
  ["", "chile|chilean", /\bCHILEAN\b/i],
  ["", "ecuador", /\bECUADOR\b/i],
];
const ANY = COUNTRIES.map(([typed]) => typed).filter(Boolean).join("|");
const ANY_FROM = COUNTRIES.map(([typed, from]) => from || typed).join("|");
const OUT = "\\b(?:but +)?(?:(?:(?:that|which|whichever|as long as|if)(?: it)?(?: +(?:one|ones))? *(?:is|are|['’]s)?n?['’]?t? +)?not|(?:that|which|whichever|as long as|if)?(?: +(?:it|they))? *(?:isn['’]?t|aren['’]?t)|(?:from )?any ?(?:where|place|country) (?:but|except)|no|none|nothing|never|without|except|avoid(?:ing)?|skip|other than|anything but|any but|(?:we |i )?(?:don['’]?t|do not) (?:want|need|send|like))(?: +(?:any(?:thing)?|the|it|them|to be|being|if))*";
const FROM = "(?: +(?:ones?|stuff|products?|brands?|things?))?(?: +(?:that(?: is|['’]s| are)?|its?|it['’]s))?(?: +(?:made|produced|grown|packed|imported|sourced|coming|product|products))* +(?:from|in|of|by)(?: +the)?";
const AFTER = "(?: +(?:ones?|brands?|kinds?|types?|stuff|made|origin|imports?|products?|please))*";
const STOP = "(?=\\s*(?:$|[,.;!?)\\n]|(?:and|plus|also|or|please|pls|thanks?|only)\\b))";
const more = (one: string) => `(?:(?:\\s*,\\s*|\\s+)(?:or|nor|and|\\/)\\s+(?:from )?(?:${one})(?:[- ]made)?\\b)*`;
const NOT_FROM = new RegExp(`[\\s,;(–—-]*${OUT}${FROM} +((?:${ANY_FROM})\\b${more(ANY_FROM)})${AFTER}\\)?${STOP}|[\\s,;(–—-]*${OUT} +((?:${ANY})(?:[- ]made)?\\b${more(ANY)})${AFTER}\\)?${STOP}`, "gi");
/** "Non-Chinese soy sauce". */
const NON = new RegExp(`\\bnon[- ]((?:${ANY}))(?:[- ]made)?\\b\\s*`, "gi");

/** Where they don't want it from: the words, and how a row prints it. */
export function notFrom(typed: string): { said: string[]; prints: RegExp[]; rest: string } | null {
  const said: string[] = [];
  const names: string[] = [];
  const take = (all: string, a?: string, b?: string) => { said.push(all.replace(/^[\s,;(–—-]+(?:but +)?|(?: please)?[\s)]+$|(?: please)$/gi, "")); names.push(a ?? b ?? ""); return " "; };
  const rest = typed.replace(NOT_FROM, take).replace(NON, take).replace(/ {2,}/g, " ").replace(/ +(?=[,;.])/g, "").trim();
  if (names.length === 0) return null;
  const prints = COUNTRIES.filter(([one, from]) => names.some((name) => new RegExp(`\\b(?:${[one, from].filter(Boolean).join("|")})(?![a-z])`, "i").test(name))).map(([, , is]) => is);
  return { said, prints, rest };
}
/** Whether a row prints any country at all. */
export const printsFrom = (row: string) => COUNTRIES.some(([, , is]) => is.test(row));

/** "No broken bags" is how it should arrive, and no list can say so. It's something to ask. */
const CONDITION = /[\s,;(–—-]*\b(?:but +)?((?:no|not|without|nothing|don['’]?t (?:send|want|give)(?: (?:me|us))?)(?: +(?:any|the))? +(?:broken|torn|ripped|damaged|leak(?:ing|y)|smashed|crushed|opened|open|spoiled|rotten|moldy|dirty|wet|bent|freezer[- ]?burn(?:ed|t)?|thawed)(?: +(?:up|or [a-z]+))?(?: +(?:bags?|sacks?|box(?:es)?|cases?|cartons?|cans?|packs?|packages?|packaging|bottles?|ones?|items?|products?|stuff|goods))?)\)?(?=\s*(?:$|[,.;!?)\n]|(?:and|plus|also|please|pls|thanks?)\b))/gi;
/** So is what it comes in: the list prints "12/46 OZ", not whether that's a can. */
const HELD_IN = /(?<=[a-z\d)])[\s,(–—-]+((?:only +(?:in +)?(?:cans|bottles|jars|cartons|boxes|pouches)|(?:in +)?(?:cans|bottles|jars|cartons|boxes|pouches) +only))\b\)?/gi;
/** A bigger pack is one to ask about, whichever lines there are. */
const BIGGER = /[\s,;(–—-]*\bbut +((?:(?:make it|in|with|it has to be|needs? to be|a|an|the) +)*(?:bigger|larger|smaller|better)(?: +(?:packs?|packages?|packaging|sizes?|bags?|box(?:es)?|cases?|cans?|bottles?|ones?|quality))?)\)?(?=\s*(?:please|pls)?\s*(?:$|[,.;!?\n]|(?:and|plus|also)\b))/gi;
/** So is a lower price. The list doesn't print any. */
const CHEAPER = /^\W*(?:a )?(?:cheap(?:er|est)?|less expensive|low(?:er|est)[- ]priced?) +(?=[a-z])|[\s,;(–—-]*\bbut +(?:(?:make it|get|something|a|an|the|one|ones|at|for|that['’]?s|is|with) +)*(?:cheap(?:er|est)?|less expensive|(?:a )?(?:lower|better) price)(?: +(?:ones?|kind|brand|price))?\)?(?=\s*(?:please|pls)?\s*(?:$|[,.;!?\n]|(?:and|plus|also)\b))/gi;
export function cheaper(typed: string): string | null {
  const rest = typed.replace(CHEAPER, " ").replace(/ {2,}/g, " ").replace(/ +(?=[,;.])/g, "").trim();
  return rest === typed.trim() || !/[a-z]{3}/i.test(rest) ? null : rest;
}
export function condition(typed: string): { said: string[]; rest: string } | null {
  const said: string[] = [];
  const take = (_: string, one: string) => { said.push(one); return " "; };
  const rest = typed.replace(CONDITION, take).replace(HELD_IN, take).replace(BIGGER, take).replace(/ {2,}/g, " ").replace(/ +(?=[,;.])/g, "").trim();
  return said.length > 0 ? { said, rest } : null;
}

/** "Cancel the shrimp and send 3 cases of squid". */
const CANCEL = /(^|[,;.\n]|\band\b)\s*(?:(?:hi|hey|hello|please|pls|actually|can you|could you|also|and)\s+)*(?:cancel|scratch|nix|drop|remove|forget)\s+(?:the |my |our |that |those )?([a-z][a-z' -]{1,30}?)(?: order)?(?:\s*[,;.\n]\s*(?:and |but |then )*|\s+(?:and|but|then)\s+)(?:(?:just |please |instead )?(?:send|need|give|get|bring|want|add|make it)(?: (?:me|us))?\s+)?(?=\S)/gi;
/** "No beef, just chicken thigh", "no pork, chicken only", "no beef, chicken wings instead". */
export function justThis(typed: string): { no: string; yes: string } | null {
  const NO = "^\\W*(?:(?:please|pls|sorry),? )?no (?:the |any |more )?";
  const THANKS = "(?: (?:please|pls|thanks|thank you))?[\\s.!]*$";
  const m =
    typed.match(new RegExp(`${NO}(?<no>[a-z][a-z' -]*?)(?:\\s*[,.;:–—-]+\\s*|\\s+)(?:(?:but|so|and|i|we|need|want) )*(?:just|only) (?:the |some |send |need |want |get )*(?<yes>[^;\\n]*?[a-z]{3}[^;\\n]*?)(?: (?:only|instead))?${THANKS}`, "i")) ??
    typed.match(new RegExp(`${NO}(?<no>[a-z][a-z' -]*?)\\s*[,.;:–—-]+\\s*(?:(?:but|so|and|i|we|need|want|send|get|give|me|us|some) )*(?<yes>[^,;\\n]*?[a-z]{3}[^,;\\n]*?) (?:only|instead)${THANKS}`, "i")) ??
    typed.match(new RegExp(`${NO}(?<no>[a-z]+) (?<yes>[a-z][a-z ]*?) (?:only|instead)${THANKS}`, "i"));
  const { no = "", yes = "" } = m?.groups ?? {};
  return no && yes ? { no: no.trim(), yes: yes.trim() } : null;
}
/** A cut that comes with others, and no row says which. */
const UNSAID_CUT = /[\s,;(–—-]+(?:but )?(?:no|not|without|minus|w\/o) (?:the |any )?(drumettes?|drummettes?|flats|flappers?|wing ?tips?|tips|giblets)\)?(?=\s*(?:$|[,.;!\n]|(?:and|plus|also|please|pls)\b))/i;
export function unsaidCut(typed: string): { cut: string; rest: string } | null {
  const cut = typed.match(UNSAID_CUT)?.[1];
  return cut ? { cut, rest: typed.replace(UNSAID_CUT, "").trim() } : null;
}

/** "Oyster sauce x, hoisin 2 cs", and "I don't want chicken wings, what about french fries". It's a whole product, by name. */
const CROSSED = /(^|[,;\n]\s*)([a-z]{3,}(?: [a-z]{3,}){1,2}) x(?=\s*(?:[,;\n]|$))\s*[,;\n]?\s*/gi;
const SWAPPED = /^\W*(?:sorry,? )?(?:i|we) (?:don['’]?t|do not|dont) (?:want|need)(?: (?:the|any))? ([a-z]{3,}(?: [a-z]{3,}){1,2})(?: any ?more)?\s*[,;.\n]\s*(?:but |and |so )*(?:(?:what|how) about|do you have|give (?:me|us)|send(?: (?:me|us))?|(?:i|we)(?:['’]ll| will) (?:take|have)|can (?:i|we) (?:get|have)|just)\s+(?:some |any |the )?(?=[a-z\d])/i;
/** "Full on cornstarch, need flour": they have the first already. */
const HAVE_IT = /(^|[,;\n]\s*)\W*(?:(?:i|we)(?:['’]?(?:re|m|ve)| are| am| have)? )?(?:(?:still|already|all|pretty|got|have|has) )*(?:full(?: up)? on|loaded (?:up )?(?:on|with)|(?:plenty|enough|lots|tons|a lot)(?: of)?) (?:the |our )?([a-z][a-z' -]*?)(?: (?:already|left|here|on hand|in stock))*\s*[,.;\n]+\s*(?:(?:but|so|just|only|we|i|and|now) )*(?:need|want|send|get|give)\s+(?:(?:me|us|some|more|just|only) )*(?=[a-z\d])/gi;
const HAVE_TOO = /[\s,;.]+(?:(?:but|and) )?(?:(?:i|we)(?:['’]?(?:re|m)| are| am) )?(?:(?:still|already|all|pretty) )*full(?: up)? on (?:the |our )?([a-z][a-z' -]*?)[\s.!]*$/i;
/** "Soy sauce... no wait, oyster sauce": the first is taken back, unless the second is a closer word for it. */
const NO_WAIT = /(^|[,;\n]\s*)([^,;.…\n]*[a-z][^,;.…\n]*?)[\s,;.…–—-]+(?:no,? ?wait|wait,? no)\b[\s,;:.…–—-]*(?:(?:make (?:it|that)|(?:i|we) (?:need|want|meant)|give (?:me|us)|send|get) )?(?!\d+ ?[a-z]*[\s.!]*$)(?=[a-z\d])([^,;.\n]*)/gi;
const ITEM = /^\W*(?:(?:hi|hello|please|pls|can|could|i|we|you|need|want|get|send|give|me|us|have|some|the|of|a|an|\d+(?: ?(?:cs|cases?|bags?|box(?:es)?|packs?|cans?|bottles?))?)\b\s*)+/i;
export function cancelled(typed: string): { said: string[]; rest: string; sure?: true } | null {
  const said: string[] = [];
  const have = typed
    .replace(HAVE_IT, (_: string, before: string, one: string) => { said.push(one); return before; })
    .replace(HAVE_TOO, (_: string, one: string) => { said.push(one); return ""; })
    .replace(NO_WAIT, (_: string, before: string, one: string, next: string) => { const name = one.replace(ITEM, "").trim(); if (name && !next.toLowerCase().includes(name.toLowerCase())) said.push(name); return before + next; });
  if (have !== typed) return { said, rest: have, sure: true };
  const rest = typed.replace(SWAPPED, (_: string, one: string) => { said.push(one); return ""; }).replace(CROSSED, (_: string, before: string, one: string) => { said.push(one); return before; }).replace(/[\s,;]+$/, "").replace(CANCEL, (_: string, before: string, one: string) => { said.push(one); return before && !/^\s*$/.test(before) ? `${before} ` : ""; }).replace(/ instead\b/i, "").trim();
  return said.length > 0 ? { said, rest } : null;
}
