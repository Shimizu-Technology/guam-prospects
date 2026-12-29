/*
 * The many ways to change an order, said the short way before it is read: "swap Dr Pepper for Pepsi" is "no Dr
 * Pepper; Pepsi", and "no Crush except orange" is "just orange Crush". Only the reading sees these words. The buyer
 * keeps their own on the page and in the message.
 *
 * Each rule fires only when the words it moves are drinks or packs of ours and nothing else. Any other sentence is
 * left as typed, and lookup.ts decides whether it can be read at all.
 */

import { spellNo } from "../../kit/diet";

export interface Tools {
  /** Drinks, packs, amounts and small words only: "the 2 cases of Dr Pepper and Mug". */
  drinks: (text: string) => boolean;
  /** Holds the name of a drink, not only a pack. */
  names: (text: string) => boolean;
  /** Both together are one thing on the list: "crush" and "strawberry". */
  joins: (first: string, second: string) => boolean;
  /** Names with nothing between them, cut apart: "pepsi diet pepsi dew". Undefined when that isn't all it is. */
  apart: (text: string) => string[] | undefined;
  /** As the list spells it: "dr pepper" is "Dr Pepper". */
  spell: (text: string) => string;
  /** What sort of thing a few words name, or undefined when it isn't one of ours. */
  kind: (text: string) => Kind | undefined;
  /** The drink, or one of them, comes that way on our whole list: "dr pepper" and "cans". */
  comes: (drink: string, pack: string) => boolean;
  /** Only a drink another company sells: "coke". */
  theirs: (text: string) => boolean;
  /** Holds something to eat, or another thing nobody would be called: "eggs". */
  goods: (text: string) => boolean;
}
/** How it comes ("cans", "20 oz", "diet"), a sort of drink ("tea", "ice"), one flavor of a brand, or a drink by name. */
export type Kind = "form" | "sort" | "flavor" | "drink";

/** One way a correction, or a list after a "no", may have been meant. */
export interface Reading {
  label: string;
  text: string;
}

export interface Reworded {
  text: string;
  /** They are changing an order, not only looking. */
  change: boolean;
  /** Who is asking was left unread: "our bakery in Mangilao". */
  who: boolean;
  /** They took something back, or went on after a "no", and it may be read two ways. */
  asks?: { question: string; readings: Reading[]; /** It's one flavor after another: "Crush, no orange, strawberry". */ flavor?: boolean };
}

const tidy = (typed: string) =>
  typed
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’‘`´]/g, "")
    .replace(/\b(dr|mt|mtn|mnt|oz|gal|lb|cs)\. ?/g, "$1 ")
    .replace(/[^\S\n]+/g, " ")
    .trim();

/** The full stop in "excl. Pepsi" ends the word, not the thought. */
const SHORTENED: [RegExp, string][] = [
  [/(?<![a-z])(?:excl|exc|ex|xcl|xcpt|xcept|cept)\.? *[:-]? *(?=[a-z\d&])(?<=[.:\s-])/g, "except "],
  [/(?<![a-z])(except|excluding|minus|without|besides|incl|including)(?:\. *| *: *| - +)(?=[a-z\d&])/g, "$1 "],
];
/** "Xcept Mug", "exc. Mug" and "all cans ex. Dew" are spelled out by the kit, once, before anything here is read. */
const spelledOut = (typed: string) =>
  // It reads a name from its first letter, and 7UP hasn't got one.
  tidy(spellNo(SHORTENED.reduce((left, [short, word]) => left.replace(short, word), typed.toLowerCase()).replace(/\b7(?=[ -]?up)/g, "seven")).replace(/\bseven(?=[ -]?up)/g, "7"))
    // "Do not send" and "don't send" are one thing, before anything is cut.
    .replace(/\b(do|does|did|would|should|could) not\b/g, "$1nt")
    .replace(/\b(?:can not|cannot)\b/g, "cant")
    .replace(/\bwill not\b/g, "wont")
    .replace(/\ba ?(?:&|\+) ?w\b/g, "a&w")
    .replace(/\bbags?[ -]in[ -](?:the[ -]|a[ -])?box(?:es)?\b/g, "bag in box")
    .replace(/ ?(?:&|\band) co\b(?! ?2)\.?/g, "")
    .replace(/\b(?:thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty)\b(?!-)/g, (n) => String(13 + "thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ").indexOf(n)));

/** "Please", "thanks" and "hi" never change what is asked for, so they go before anything is read. "No thanks" does. */
const HELLO = "(?:hi|hello|hey|hiya|yo|aloha|hafa adai|hafa|buenas|konnichiwa|kumusta|greetings|good (?:morning|afternoon|evening|day)|gm)\\b(?!-)";
const GREETING = new RegExp(`^(?:(?:${HELLO}(?: (?:there|again|guys|team|all|everyone|everybody|folks|yall|sir|maam|boss|bro|uncle|auntie|friend|po|pepsi (?:team|guys|people|guam)))*|(?:sorry |just )*(?:a )?quick (?:one|question)(?=[,:])|sorry to (?:bother|bug)(?: you)?|its me again)[,.!;: ]*)+`);
/** "Hi Joe," and "this is Joe from the store,": who is speaking. */
const CALLS = new RegExp(`^${HELLO} ([a-z]+(?: [a-z]+)?) ?[,!.;\\n]+ *(?=\\S)`);
const THANKS = /(?<!\b(?:no|nah|nope),? )\b(?:please|pls|plz|thanks|thank (?:you|u)|thx|tysm|ty|tnx|salamat|si yuus maase|po(?! ?(?:box|#|number|\d)))(?! for\b)(?: (?:so much|very much|a lot|again|in advance|everyone|guys|po))*\b/g;
const SIGNED = /\b(thanks|thank (?:you|u)|thx|ty|regards|cheers|sincerely)[,.!\n -]+([a-z]{2,}(?: [a-z]+)?)[.! ]*$/;
/** Not a name after "hi": "hi need Pepsi, Dew". */
const FILLS = /\b(?:need|want|can|could|do|you|i|we|im|just|please|no|not|any|for|the|a|is|are|how|what|when|send|get|give|have|our|my|its|this|looking|sorry|quick|ordering|order|drinks?|sodas?|pop|beverages?|everything|anything|something)\b/;
const politely = (text: string) =>
  text
    .replace(GREETING, "")
    .replace(THANKS, " ")
    .replace(/ +(?:n|&|and) *(?=$|[,;.!?\n])/g, "")
    .replace(/ +(?=[,;.!?\n])/g, "")
    .replace(/([,;.!?])(?: ?[,;.](?!\d))+/g, (marks, first: string) => (/[.;!?]/.test(marks) ? marks.match(/[.;!?]/)![0] : first))
    .replace(/^[,;.!? ]+|[,; ]+$/g, "")
    .replace(/  +/g, " ")
    .trim();

const ENDS = /[,;\n!?()]|\.(?!\d)| - /;
/** Amounts say how many, and nothing about which. */
const AMOUNT = /^(?:(?:the|my|our|a|an|any|all|of|those|these|some|x) |(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|dozen|couple|few) (?!(?:oz|gal|gallons?|pack|pk|ct|ounces?)\b)|(?:cases?|cs|boxe?s?|bags?|bibs?|tanks?|pallets?) (?:of )?)+/;
const PACKS = /\b(?:\d+ ?(?:oz|gal(?:lon)?s?|pk|packs?|ct|ounces?)|cans?|bottles?|btls?|syrups?|bibs?|bag in box|fountain|cases?|cs|boxe?s?|bags?|of|the|my|our|a(?!&)|in)\b/g;
const bare = (text: string) => text.replace(AMOUNT, "").trim();
const nameOf = (text: string) => bare(text).replace(PACKS, " ").replace(/\s+/g, " ").trim();

/** What may stand before a verb that turns something down, back to the start of its thought. Not "did you cancel", or "don't forget". */
const REFUSED = /\b(?:no|not|without|except|dont|hold|skip|cancel|remove|minus|scratch|scrap|drop|swap)\b/;
const BEFORE =
  /^(?:(?:hi|hello|hey|hafa adai|ok|okay|yes|yeah|actually|sorry|so|and|but|then|also|now|just|please|pls|plz|kindly|(?:can|could|would|will) (?:you|u|we|i)(?: guys)?(?: please| pls)?|(?:i|we|they)(?: (?:would|will|are|have))?|id|wed|ill|well|were|im|weve|ive|like|lets|let us|need|want|have|gotta|gonna|going|wanna|to|should|think|all|my|our|customers?|people|kids|store|shop|both|really|pretty|finally|still) )*$/;
/** What may come next when the drinks have all been said. "We have a lot of Pepsi drinkers" goes on about something else. */
const AFTER =
  /^(?:$|[,;\n!?.()&]|- |(?:from|off|out|this|next|last|for|anymore|any more|now|today|tomorrow|tonight|please|pls|plz|and|but|so|then|just|only|thanks|thank you|thx|cause|because|since|right now|already|here|send|add|give|get|bring|need|want|keep|replace|instead|at all|whatsoever|completely|entirely|altogether|until|till|in favor|though|tho|we|i|ill|make|do|can|could|sell|sells)\b)/;

const SENDING = "(?:sending|bringing|delivering|ordering|getting|buying|selling|carrying|shipping|serving|stocking|drinking|using|taking)";
const TAKING = "(?:need|want|take|carry|sell|buy|order|stock|serve|use|drink|like)";
/** After a comma, these start on what they do want. Anything else may be more of what they don't. */
const ASKS = /^(?:and |but |so |then |also |ok |please |pls )*(?:i|we|ill|well|id|wed|lets|can|could|send|give|bring|add|want|need|like|get|order|buy|just|only|keep|make|do|go|use|try|what|other|instead|yes|(?:\d+|one|two|three|a) (?:cases?|cs|boxe?s?|bags?|bibs?|tanks?|pallets?))\b/;
/** Taking something off an order. */
const CANCELS = `strike|cancel(?:l?ing)?|remov(?:e|ing)|delet(?:e|ing)|scratch|scrap|drop(?:ping)?|stop ${SENDING}(?: us| me)?|quit ${SENDING}|discontinu(?:e|ing)|cut(?:ting)?(?: out)?|take off|taking off`;
/** Not wanting it. */
const DECLINES = [
  "forget(?: about)?|never ?mind|disregard|ignore|ditch(?:ing)?|nix|skip(?:ping)?|omit|exclud(?:e|ing)|eliminate|lose|pass(?:ing)? on|hold(?:ing)? (?:off|back) on|lay off|leav(?:e|ing) (?:off|out)|keep out",
  `no longer ${TAKING}(?:ing)?|(?:dont|do not|doesnt|wont|will not) (?:include|add|put|throw in|${TAKING.slice(3, -1)}|care for|bring|send|give us|give me)(?: us| me)?(?: any more| any| more)?`,
  `stopped ${SENDING}|done with|finished with|through with|sick of|tired of|fed up with|hates?|cant stand|not into|not feeling|not a fan of|(?:nobody|no ?one) (?:here )?(?:drinks|buys|wants|likes|orders|ordered|touches|asks for)`,
  "(?:have|has|got|have got) (?:more than |way )?(?:enough|plenty of|plenty|too much|too many)|too (?:much|many)|already (?:have|got|bought)(?: enough| plenty of)?|overstocked (?:on|with)|(?:all )?(?:good|set) (?:on|for|with)|full on|covered on|loaded (?:up )?(?:on|with)|stocked up on|(?:(?:got|been|getting) )?burned (?:on|by|with)|(?:drowning|swimming) in|(?:can )?(?:live|do|go) without|say no to",
  "never|no need (?:for|to (?:send|bring|add)|of)|(?:you )?dont (?:have|need) to (?:add|send|bring|include)|none of|not including",
].join("|");
const TURNS = new RegExp(`\\b(?:(${CANCELS})|(${DECLINES})) `, "g");
/** "On" or "in" with these is about where it goes: "drop 5 cases at the store". */
const DROPS = /^drop/;

/** Said of the drink, after it: "Pepsi is a no". */
const SAID_OF =
  /^(.*?\S) (?:(?:is|are|was) )?(?:(?:a |an )?(?:hard |big |definite )?no(?: ?go| thanks| thank you| way)?|not (?:needed|wanted|necessary|required|included)|(?:isnt|arent|wasnt) (?:needed|wanted|necessary|happening|included)(?: anymore)?|no longer (?:needed|wanted|necessary)|(?:we|i) (?:dont|do not|wont) (?:need|want|like|carry|sell|use)(?: any| anymore)?|off (?:the|our) (?:list|menu|table|order)(?: now)?|excluded|can wait|(?:can|has to|have to|gotta|needs to) go|cancell?ed)( (?:this|next) (?:time|week|month|order|round))?(?: (?:please|pls|thanks))?$/;

/** Other ways to say the same, put the plain way before anything is matched. */
const PLAINLY: [RegExp, string][] = [
  // Off the order, not sold out.
  [/\b(is|are|was|were|be) (?:now |all )?out of (?:the|this|my|our) (?:order|list)\b/g, "$1 off the list"],
  // "Pepsi qty: 4" and "Pepsi ea 4" are four of them.
  [/\b(?:qty|quantity)\b ?[.:=]* ?(?=[1-9])/g, "x"],
  [/ ea\.? (?=[1-9]\d*(?! ?oz)\b)/g, " x"],
  // Taking one off, in the words people use for it.
  [/\b(?:bin|axe|chuck) (?:the|that|all|our|my) /g, "nix the "],
  [/(^|[,;.!?\n] ?|\band )(?:double|triple)(?: up)?(?: on)? (?:the |our |my )?(?=[a-z\d])/g, "$1need "],
  [/(?: ?,)? ?\b(?:but )?not the ones? (?:with|that (?:has|have|is|are|comes? in)|in) (?:the |a )?(?=[a-z\d])/g, ", no "],
  [/\bno ((?:12|20) ?oz|cans|bottles|syrups?|bibs?) (?!(?:or|and|nor|of|for|just|please|pls|thanks|this|today)\b)([^,;.!?\n]+?) ?[,;.] ?(?:just|only) (?:the )?((?:12|20) ?oz(?: (?:cans|bottles))?|cans|bottles|syrups?|bibs?)(?= *(?:$|[.!]))/g, "$2, $3 only"],
  // "No Pepsi left, send 4. Also Mug" wants both.
  [/(^|[;.!?\n] ?)no (?:more )?([^,;.!?\n]{2,30}?) (?:left|on the shelf) ?[,;.] ?(?:please |pls )?(?:send|need|bring|get|add)(?: me| us)? \d+(?: ?(?:more|cases?|cs|boxe?s?|bx|bags?))* ?[,;.] ?(?=[a-z\d])/g, "$1$2; "],
  // "Remove Mountain Dew from Pepsi, Mountain Dew, 7UP" is the list without it.
  [/^(?:please )?(?:remove|drop|cut|take) ([^,;.\n]{2,40}?) (?:from|off|out of) ([^;.\n]*,[^;.\n]*\b\1\b[^;.\n]*)/g, "$2; no $1"],
  // "No 20 oz of anything" is no 20 oz.
  [/\b(no|without|dont want) ((?:12|20) ?oz|cans|bottles|syrups?|bibs?) (?:of|in|for|with) (?:anything|any of (?:it|them|these|those)|any|everything)\b ?[,;.]? ?/g, "$1 $2; "],
  // "What would you suggest for sodas and ice" is asking for both.
  [/\bwhat (?:would|do|can|should|could) (?:you|u|we|i|yall) (?:guys )?(?:suggest|recommend|get|have|do) for (?=(?:sodas?|drinks?|soft drinks?|water|ice|tea|beverages?)\b)/g, ""],
  // 7UP starts with a number, and "make that 2 cs" on its own is only how many.
  [/\bmake (?:that|it) \d+ ?(?:cases?|cs|boxe?s?|bx)? ?(?:of )?(?=7 ?-?up\b)/g, "make that "],
  // Sold out at their place, with more to be sent, is an order.
  [/(^|[,;.!?\n] ?)([^,;.!?\n]{2,60}?) (?:(?:is|are|has|have) )?(?:all |totally |completely )?(?:sold out|ran out|run out)(?: (?:here|again|today|already|at (?:the|our|my) \w+))* ?[,;.] ?(?=(?:please |pls |so |can (?:you|u) )*(?:send|need|bring|get|add|order)\b)/g, "$1low on $2, "],
  // Not enough of it left is wanting it, when they go on to say so.
  [/\b(?:(?:we|i) )?(?:dont|do not|didnt) have enough (?:of )?(?:the )?([^,;.!?\n]{2,30}?) ?[,;.] ?(?=(?:please |pls |so |can (?:you|u) |could (?:you|u) )*(?:send|need|bring|we need|i need|add|get|order)\b)/g, "low on $1, "],
  [/\b(?:(?:we are |were |im |i am )?(?:out of love for|taking a break from)|(?:need |want |take )?a break from) (?:the )?(?=[a-z\d&])/g, "no "],
  [/^(?:just |send |give (?:me|us) )*(?:whatever|anything) (?:you|u|yall|ya)(?: guys)? (?:have|got|sell|carry)(?: (?:left|in|in stock|today))?$/g, "everything"],
  [/\bdet (?=(?:pepsi|dr|dew|mtn|cola|sodas?)\b)/g, "diet "],
  [/\bno (?:subs|substitutes|substitutions?|swaps|replacements) (?:such as|like|including|with) ([^,;.!?\n]+)[,;.]? ?/g, "no $1; "],
  // "Our fountain machine doesn't work, need Pepsi syrup", "Friday won't work": about neither drink nor pack.
  [/(^|[,;.!?\n] ?)(?:(?:our|my|the|this|next) )?(?:[a-z]+ )?(?:machine|cooler|fridge|refrigerator|freezer|dispenser|phone|email|website|register|(?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tomorrow|morning|afternoon) (?:(?:wont|will not|dont|doesnt|does not|cant) work|(?:isnt|is not|not) working)(?: (?:for|with) (?:us|me))?(?: (?:today|right now|anymore))?(?: (?:so|and|but))?[,;.!? ]*(?=[a-z\d])/g, "$1"],
  // "X Pepsi, Mug": crossed off the list. "2 x Pepsi" is an amount.
  [/(^|[,;\n] ?)x (?=[a-z]{3}|7 ?-?up\b)(?!(?:large|small|case|pack)\b)/g, "$1no "],
  // "Not looking for cans or bottles", as "no cans or bottles".
  [/\bnot (?:looking for|interested in|after) (?:any )?(?=(?:(?:12|20) ?oz|cans|bottles|syrups?|bibs?|bag in box|diet|zero|sugar[ -]free)\b)/g, "no "],
  // "No bottles of either", "neither in bottles".
  [/\b(no|not|without) ((?:(?:12|20) ?oz )?(?:cans|bottles|syrups?|bibs?)|(?:12|20) ?oz) (?:of|in|for|with|on) (?:either|both|each|them|these|those|the two)(?: (?:one|of (?:them|these|those)|drinks?))?(?= *(?:$|[,;.!?\n]|please|pls|thanks))/g, "$1 $2"],
  [/\b(?:and )?neither (?:one |of (?:them|these|those) )?(?:in|as) (?=(?:(?:12|20) ?oz|cans|bottles|syrups?|bibs?)\b)/g, "no "],
  [/\bzilch (?:on |for )?(?=(?:the )?[a-z\d])/g, "no "],
  [/\b((?:we|i) )dont (?:do|sell|carry|serve) ([^,;.!?\n]{2,30}?) (?:here|at our (?:place|store|shop)|in our (?:place|store|shop)|anymore)(?= *(?:$|[,;.!?\n]))/g, "no $2"],
  [/(\bonly) ?[.;,] ?[^,;.!?\n]{2,30} (?:next|another|some other) (?:month|week|time|order|day)(?= *(?:$|[.!]$))/g, "$1"],
  [/(?:[,;.]| -)? ?\b(?:one|two|three|four|five|\d+)(?: cases?| cs| box(?:es)?)? of each(?: (?:kind|one|flavou?r|drink))?(?= *(?:$|[.!]))/g, ""],
  [/\bg[ -]?zero\b/g, "gatorade zero"],
  [/\b(diet|zero|sugar[ -]free) (?:anything|whatever)\b/g, "$1"],
  [/\b(no|not|without|except|any) (?:any )?(?:glass|plastic) (?=bottles?\b)/g, "$1 "],
  // The one name on the list with a comma in it.
  [/\bpepsi free, diet\b/g, "diet pepsi free"],
  // "The smallest order I can get" isn't about a can.
  [/\b(i|we|you|u|they|he|she|who|it) can (?=(?:get|order|talk|call|buy|have|use|pick|find|ask|afford|see)\b)/g, "$1 could "],
  // Nearly out of it is wanting it.
  [/\b(?:almost|nearly|about|running|bone|all|completely|getting|kinda|pretty) dry (?:on|of) /g, "low on "],
  [/\b((?:[a-z&]+ ){0,3}[a-z\d&]+) (?:just )?(?:ran|runs|run|running) out mid[ -]?(?:shift|service|day|week|rush|lunch|dinner)\b/g, "$1 ran out"],
  // Setting some aside, not turning it down.
  [/\b(?:hold|save|set aside) ((?:\d+|a few|some|a couple|a (?:case|box|bag)) [^,;.!?\n]*?) (?:aside|for (?:me|us|him|her|them|pick ?up))\b(?: (?:til|till|until|by|at) [^,;.!?\n]+)?/g, "need $1"],
  [/\b((?:we|i) )?(?:switched|changed|updated|redid|moved) (?:over )?(?:our|the|my) (?:whole )?menus?(?: over)?(?: to [^,;.!?\n]*?)?(?= so\b| *[,;.!?\n]|$)/g, ""],
  [/\b(?:do|can|could|would|will|should) (?:i|we|you|u) get out of\b/g, "come in"],
  [/\bwhat(?:s| is) good with [^,;.!?\n]+?(?=[,;.!?\n]| lol\b| we\b| i\b|$)/g, ""],
  // More ways to turn one down.
  [/\bsans (?=[a-z\d])/g, "without "],
  [/\b(without|no|not) ([^,;.!?\n]{2,30}?) and \1 (?=[a-z\d])/g, "$1 $2 or "],
  [/\b(?:and |but )?none of (?:that|those|this|these|the|your|any) (?=[a-z\d])/g, "no "],
  [/\b(?:do not|dont) (?:even )?(?:think|dream|joke) (?:about|of) (?:sending|bringing|giving(?: us| me)?|adding|loading|putting(?: in)?) /g, "dont send "],
  [/\bkeep (?:the |all the |any |all )?([^,;.!?\n]{2,30}?)(?: (?:stuff|ones|things|drinks|sodas))? (?:far )?away(?: from (?:me|us|here|my \w+|our \w+|the \w+))?(?= *(?:$|[,;.!?\n]))/g, "no $1"],
  [/\b(?:(?:and |so )?(?:what|anything) else (?:do |have )?(?:you|u|yall|ya)(?: guys)? (?:got|have|sell|carry))(?= *(?:$|[?.!]))/g, ""],
  [/\b(no|not) ((?:12|20) ?oz|cans|bottles|diet) of (?:anything|any kind|any)\b/g, "$1 $2"],
  [/\b(?:were|we are|im|i am|this is|it is|its|we run|i run) (?:a|an) no[ -](diet|zero|sugar[ -]free|crush|pepsi|gatorade|dew|dr pepper|can|bottle)s? (?:house|place|shop|store|restaurant|kitchen|family|office|bar)\b/g, "no $1"],
  [/\b(?:my |our |the )?(?:customers|guests|kids|people|staff|regulars|crew|guys) (?:always |all |keep |really )?complain(?:ed|ing|s)? about (?:the )?([^,;.!?\n]+?)(?: so)? (?:no more of (?:that|it|those)|(?:please )?stop (?:sending|bringing) (?:it|that|them))(?= *(?:$|[,;.!?\n]))/g, "no $1"],
  [/\b(cans|bottles|sodas?|drinks?|syrups?)(?: of (?:anything|everything|whatever))? (?:that |which )?(?:isnt|is not|arent|are not|aint) ([^,;.!?\n]+)/g, "$1 except $2"],
  [/\b(?:anything|everything|something|whatever) (?:that |which )?(?:isnt|is not|arent|are not|aint) ([^,;.!?\n]+)/g, "anything but $1"],
  [/\bkeep (?:the |that |all the )?([^,;.!?\n]{2,30}?) (?:coming|flowing)\b/g, "need $1"],
  // Cut short. A straw on its own is for drinking through.
  [/\bstraw(?= (?:crush|gatorade|watermelon|sodas?|flavou?r)\b)/g, "strawberry"],
  [/\b((?:crush|gatorade)\b[^.;\n]*?) straw\b(?!-)/g, "$1 strawberry"],
  [/\brasp\b/g, "raspberry"],
  [/\blem[ -]lime\b/g, "lemon lime"],
  [/\breg (?=[a-z\d])/g, "regular "],
  [/\bcns\b/g, "cans"],
  // "Pepsi no 20": after a no, 20 and 12 are the two sizes we have, and 5 and 3 are gallons of syrup.
  [/(?<!\bitem )\b(no|not|without|except) (20|12) ?(?:,|or|and|&|\/) ?(?:no |not )?(20|12)(?= *(?:$|[,;.!?\n]|(?:please|pls|just|only)\b))/g, "$1 $2 oz or $3 oz"],
  [/(?<!\bitem )\b(no|not|without|except) (20|12)(?= *(?:$|[,;.!?\n]|(?:please|pls|just|only)\b))/g, "$1 $2 oz"],
  [/\b((?:syrups?|bibs?|bag in box)\b[^.;\n]*?) (no|not) ([53])(?= *(?:$|[,;.!?\n]))/g, "$1 $2 $3 gallon"],
  // "Hold the Dew until Friday, Pepsi now".
  [/\b(?:hold|pause|stop)(?: off on)? (?:on )?(?:the |my |our )?(?!(?:my|our|the)? ?(?:order|delivery|deliveries|shipment)\b)([^,;.!?\n]{2,40}?) (?:until|till|til) [^,;.!?\n]+(?= *(?:$|[,;.!?\n]))/g, "no $1"],
  // "No substitutions" is about the order, and "don't substitute Dr Pepper" is about the Dr Pepper.
  [/\b(?:no|without(?: any)?|zero|dont make(?: any)?) (?:subs|substitutes|substitutions?|swaps|replacements)\b(?! (?:for|of|with|in|except|but|unless)\b)(?=(?: (?:please|pls|allowed|thanks))? *(?:$|[,;:.!?\n]))(?: (?:please|pls|allowed|thanks))? ?[,;:.!-]* ?/g, ", "],
  [/\b(?:do not|dont|never|cant|wont|not) (?:sub|subs|substitute|substitut(?:e|ing) in|sub in)(?: (?:it|them|this|that|anything))?(?: (?:with|for|in|by))?(?: any| the)? (?=[a-z\d])(?![^,;.!?\n]* (?:for|with|by|to|in)\b)/g, "no "],
  [/\b(no|not) ([^,;.!?\n]{2,40}?) (?:as|for) (?:a |an |the |my |our )?(?:sub|subs|substitutes?|substitutions?|replacements?|backups?|alternatives?|swap)\b/g, "$1 $2"],
  [/\bno ([^,;.!?\n]{2,40}?) (?:substitutes?|substitutions?|subs)\b/g, "no $1"],
  [/^(?:both|all|each) in (?=(?:cans|bottles|syrup)\b)/g, ""],
  // "3 Pepsi instead of 5" is how many.
  [/\b((?:make|change|do) (?:it|that|them) )?(\d+ [^,;.!?\n]*?|[^,;.!?\n]+? to \d+(?: \w+)?),? (?:instead of|not|rather than) (?:the )?\d+(?: (?:cases?|cs|boxe?s?|bags?))?(?= *(?:$|[,;.!?\n]|(?:please|pls|and|this|for)\b))/g, "$2"],
  // "Change the Pepsi from 5 to 3".
  [/\b(?:change|switch|update|lower|raise|drop|cut|bump|move)(?: up| down)? (?:the |my |our )?([^,;.!?\n]+?) (?:order )?(?:up |down )?from \d+(?: (?:cases?|cs))? (?:down |up )?to (\d+(?: (?:cases?|cs))?)(?= *(?:$|[,;.!?\n]|(?:please|pls|and)\b))/g, "$2 $1"],
  // "Guam bottled soda", "any Guam soda".
  [/\bguam[ -](bottled|packaged|made|canned)\b/g, "locally $1"],
  [/(^|\b(?:any|some|have|sell|carry|the|your|got|want|need) )guam (?=(?:sodas?|teas?|water)\b)/g, "$1local "],
  // "Do you have Coke? If not, Pepsi is fine."
  [/[,;.!?]? ?\b(?:if not|otherwise|or else|if you dont(?: have (?:it|any|that))?|if (?:you |u )?(?:dont|do not) have (?:it|any|that)|if (?:its |that is |thats )?not available),? (?:then )?(?=((?:the |some |a )?[^,;.!?\n]+?) (?:is|are|works|will do|would do|will work|would work|would be)(?: (?:fine|ok|okay|good|great|too|also|instead|cool))*(?: with (?:me|us))?(?: (?:please|pls|thanks))? *(?:$|[,;.!?\n]))/g, ", or "],
  [/!+(?= ?[a-z\d])/g, "; "],
  // How it comes, said the long way.
  [/\bnot (?:come |coming )?(?:in|as) (?:a |the |any )?(?=(?:\d+ ?oz )?(?:cans?|bottles?|bibs?|boxe?s?|syrup)\b)/g, "no "],
  [/\b(?:cant|dont|do not|can not|cannot|wont) (?:use|take|do|sell|stock|carry|want|need|fit) (?:any |the )?(?=(?:\d+ ?oz )?(?:cans?|bottles?|bibs?|syrup)\b)/g, "no "],
  [/\bplastic (?=bottles?\b)/g, ""],
  [/\b(?:id|wed|i would|we would) rather not (?:get|have|take|order|do)(?: any| the)? (?=[a-z\d])/g, "no "],
  [/\bnot (?:a|one) (?:single )?(?:drop|can|case|bottle|sip|bit) of (?=[a-z\d])/g, "no "],
  [/ (?:absolutely|definitely|certainly) not(?= *(?:$|[,;.!?\n]))/g, " no"],
  // "Only 20 oz no cans Pepsi": three things with nothing between them.
  [/\b((?:only|just|strictly) (?:(?:12|20) ?oz|cans|bottles)|(?:(?:12|20) ?oz|cans|bottles) only) (?=no\b)/g, "$1, "],
  [/\b((?:no|not) (?:(?:12|20) ?oz(?: (?:cans|bottles))?|cans|bottles|diet|syrups?|bibs?|fountain)) ?: ?(?=[a-z\d])/g, "$1; "],
  [/\b(no (?:cans|bottles|bibs|syrups)) (?=(?:pepsi|dr|dew|mountain|mtn|mug|crush|7up|a&w|gatorade|brisk|diet)\b)/g, "$1, "],
  [/\b(?:zero|nada|dont want no|dont need no) (?=(?:dew|mountain dew|mug|crush|a&w|brisk|water|ice|tea|root beer)\b)/g, "no "],
  [/\b(?:nada|dont want no|dont need no) (?=(?:pepsi|dr pepper|7up|gatorade)\b)/g, "no "],
  [/\bno(?=(?:dew|pepsi|mug|crush|gatorade|brisk)\b)/g, "no "],
  [/\bnot the (?=(?:mug|a&w|pepsi|dew|7up|diet|cans?|bottles?)\b)/g, "no "],
  [/,? (?:otherwise|or else|if not) (?=(?:the |some )?(?:cans|bottles|\d+ ?oz)\b)/g, " or "],
  // Turning down "sugar-free" is turning down the diet ones. Asking for it is another matter, and it isn't read here.
  [/(?<!\b(?:is|its|it|are|was|if) )\b(no|not|without|except|besides|minus|skip|hold|omit|avoid|leave out|leave off|dont want|dont need|dont send|anything but|everything but|cancel|remove) (?:the |any |your |more )?(?:sugar[ -]?free|sugarless|zero[ -]sugar|s\/?f)\b(?! (?:delivery|ice|refills?)\b)/g, "$1 diet"],
  [/\b(no|not|without) (?:diet|zero)(?: ?(?:, ?(?:or |and )?|or |and |nor |\/ ?)(?:no )?(?:sugar[ -]?free|sugarless|zero[ -]sugar|zero|diet)\b)+/g, "$1 diet"],
  // Leaving something out.
  [/\b(?:absolutely|definitely|certainly|positively|strictly|really) (?=(?:no|not)\b)/g, ""],
  [/\b(no|not|without|minus|except|besides) any ?thing (?=[a-z\d])(?!(?:else|like|with|but|from|in)\b)/g, "$1 "],
  [/\b(?:nah|nope|no|pass|hard pass|hard no|its a no) (?:on|to|for) (?=(?:the |any )?[a-z\d])/g, "no "],
  [/\b(?:its a |a )?(?:big |hard )?yes (?:on|to|for) (?=(?:the )?[a-z\d])/g, "send "],
  [/\b((?:all|any|every|everything|anything|whole)\b[^,;.\n]{0,40}?) (?:save|bar|barring|excepting) (?:for )?(?=(?:the |any )?[a-z\d])/g, "$1 except "],
  [/\b((?:cans|bottles|sodas|drinks|syrups)) of (?:whatever|anything|any kind|every kind|everything)\b/g, "$1"],
  [/\b(?:(?:no|zero|not any) interest in|not interested in|dont bother (?:with|bringing|sending)|(?:can|could) do without|lets not (?:do|get|have|order)|(?:we |i )?cant (?:sell|move|get rid of)|(?:kids|we|they|customers|people|i) cant have|we dropped|minus) (?=(?:the |any )?[a-z\d])/g, "no "],
  [/ (?:tho|though|tbh|lol|haha)(?= *(?:$|[,;.!?\n]))/g, ""],
  [/[,;.] ?(?:and )?(?:the |all the )?(?:rest|everything else|others) (?:is|are) (?:fine|ok|okay|good)\b/g, ""],
  // How much, not which.
  [/(\d[^,;.\n]{0,30}?) (?:or )?maybe \d+(?= *(?:$|[,;.!?\n]| and\b))/g, "$1"],
  [/^(?:im |i was |we were |were )thinking (?:of |about )?(?=\d|some\b|a\b)/g, "need "],
  [/\b(?:way|a lot|lots|much|a bit|a little) more (?=[a-z\d])/g, "more "],
  [/\bmore ((?:[a-z\d&]+ ){1,3})than (?:the )?(?:last (?:time|week|month|order|year)|usual|normal|before)\b/g, "more $1"],
  [/\b(?:a |the )?(?:full|whole|complete) (?:set|line|range|selection) of (?=(?:the |your )?(?:syrups?|sodas?|drinks?|flavou?rs?|cans|bottles)\b)/g, "all "],
  [/\b(?:i was |im |just |was )?wondering (?:about|if you (?:have|had|carry|sell)) /g, "do you have "],
  [/\bout of ((?:[a-z\d&]+ ){0,3}?[a-z\d&]+) mid[ -]?(?:shift|service|day|week|rush|lunch|dinner)\b/g, "out of $1"],
];

/** A "no" said after the drink. Not "we didn't sell", which is about them. */
const LATER =
  /(^|[,;.!?\n] ?)(?!(?:i|we|you|u|they|he|she|who|what|why|which|where|when|did|does|do)\b)((?:the )?[^,;.!?\n]{2,60}?) (?:(?:is|are|was|were) (?:the|a) (?:ones?|kinds?|flavou?rs?|drinks?|things?) (?:that |which )?(?:i|we|they) (?:dont|do not|didnt|wont|cant) (?:want|need|like|sell|drink|order|carry|use)|(?:isnt|arent|is not|are not|wasnt) (?:what|the one|one|something) (?:that )?(?:i|we) (?:want|need|asked for|ordered|meant|like|order|sell|carry|drink)(?:ed)?|(?:didnt|dont|doesnt|did not|do not|does not|never|wont) (?:really |even )?(?:sell|sold|move|go over)(?: (?:well|here|at all|for us|too well|much|anymore|last \w+))*)(?= *(?:$|[,;.!?\n]))[,;.!? ]*/g;

/** A case with no number to it. "24 per case" and "just in case" are something else. */
const CASE =
  /(?<!\b(?:\d+|cans|bottles|ct|count|packs?) )(?:\b(?:by|per)(?: the| a| each)? (?:full |whole )?|\/ ?)case\b(?: (?:of|price|prices|pricing|cost|rate)\b)?|(?<!\b(?:\d+|a|an|the|zero|one|two|three|four|five|six|seven|eight|nine|ten|dozen|few|couple|some|more|half|each|every|any|that|in|this|of|many|extra|per|by) )\bcases?\b(?: (?:of|price|prices|pricing|cost|costs|rate|rates|quote)\b)?(?! (?:is|it|we|you|i|closed)\b)/;

/** Said after a drink or a pack: "Pepsi is out of the question", "cans won't work". */
const NOT_IT =
  /(^|[,;.!?\n] ?)([^,;.!?\n]{2,90}?) (?:(?:is|are|was|were) (?:(?:totally|completely|just|now|really|definitely|absolutely) )*(?:out of the question|off the table|a deal ?breaker|a (?:hard |big |definite )?no(?:[ -]?go)?|a (?:hard )?pass|no good|not (?:an option|happening|needed|wanted|acceptable|allowed)|ruled out|banned|unacceptable|over|not (?:selling|moving)(?: well| at all)?)|(?:isnt|arent) (?:an option|happening|needed|wanted|acceptable|allowed|selling(?: well| at all)?|moving)|(?:never|dont|doesnt) sells?|can wait|(?:wont|will not|dont|doesnt|do not|does not|cant|cannot|(?:is|are) not (?:going to|gonna)|(?:isnt|arent) (?:going to|gonna)) (?:really |even )?work(?: out)?)(?: (?:for|with|at) (?:us|me|either(?: one| of them)?|both|them|(?:my|our|the) \w+)| (?:at our (?:place|store|shop)|here))?(?: (?:today|this (?:time|week|month|order)|right now|anymore|sorry))*(?= *(?:$|[,;.!?\n])| (?:but|and|so|just|then|send|need|give)\b)[,;.!? ]*/g;
const TURNS_TO = /^([\s\S]*?),? ?\b(?:but|though|although|however|while|whereas|yet)\b,? (?!.*\b(?:but|though|although|however|while|whereas|yet)\b)(.+)$/;
/** "Mug is fine and Pepsi is off the table": only what comes after the "and". "Pepsi and Mug are off the table" is both. */
const AND_THEN = /^(.*\b(?:is|are|ok|okay|fine|good|great|works?|send|need|want|get|give|add|bring|please)\b.*?) (?:and|so) (.+)$/;

/** Taking back what they just said. "Never mind" and "sorry" only do when a pause follows. */
const TURN =
  /(?:^|[,.;!?\n-]|\s)\s*(?:(?:oh|wait|no|ok|okay|sorry|oops|well|or|and|but|hmm+|uh|um)[,. ]+)*(?:actually|(?:i |we |ive |weve |i have |we have )?(?:just )?changed? (?:my|our) minds?|(?:no|oh),? wait|wait,? no|hold on(?= ?[,.;!?-])|scratch that(?= ?[,.;!?\n-]| (?:make|just|give|send|we|i|get)\b|$)|(?:make|do) (?:that|it)(?= )|(?:sorry )?(?:i|we) (?:meant|mean)|(?:sorry )?meant(?: to (?:say|type|put))?|correction|(?:on )?second thoughts?|or rather|better yet|never ?mind(?: that)?(?= ?[,.;!?\n-])|nvm(?= ?[,.;!?\n-])|oops|my (?:bad|mistake)|sorry(?= ?[,.;:!?\n-]))(?=$|[^a-z])[,.:;!? -]*/g;
/** What may come between the change of mind and the drink. */
const LEAD = /^(?:(?:no(?=[,.]| (?:just|only|make|i|we|let|lets|send|give|do|its|get|wait|sorry|thats)\b)|nah|nope|wait|sorry|oops|ok|okay|yeah|so)[,. ]+|(?:lets|let us|let me|can|could|would|will|you|u|we|i|ill|well|id|wed|please|pls|do|get|have|take|want|wanted|need|like|send|bring|give|us|me|make|that|it|them|those|to|go|going|with|say|meant|mean|be|should|is|its|was|the|a|an|instead|rather|switch|change|order|all|both|maybe|think|im|thinking)\b(?!&)[, ]*)*/;
const ONE_FLAVOR = "(?:strawberry watermelon|fierce blue cherry|strawberry|orange|lemon ?-?lime|cool blue|fruit punch|(?:frost )?glacier (?:freeze|cherry)|zero)";
/** "Orange, Cool Blue and Fruit Punch Gatorade": the brand is said once, for all of them. */
const SHARED = new RegExp(`\\b(${ONE_FLAVOR}(?:(?: ?, ?(?:and |or )?| (?:and|or|&) )${ONE_FLAVOR})+) (gatorade|crush)\\b`, "g");
const sharesBrand = (text: string) => text.replace(SHARED, (_, list: string, brand: string) => list.replace(new RegExp(ONE_FLAVOR, "g"), (one) => (brand === "crush" ? `${one} crush` : `gatorade ${one}`)));
/** "No syrup Pepsi, Dew" is no syrup for either, as "no syrup: Pepsi, Dew" is. */
const HEADED_NO = /^(no (?:(?:12|20) ?oz(?: (?:cans|bottles))?|cans|bottles|syrups?|bibs?)) (?=([a-z\d&][^;.!?\n]*,[^;.!?\n]*)$)/;
const FLAVOR = /^(?:the )?(?:strawberry|orange|raspberry|lemon|lemon ?-?lime|cool blue|blue|fruit punch|(?:frost )?glacier (?:freeze|cherry)|cherry|watermelon|strawberry watermelon|fierce blue cherry|baja(?: blast)?|zero|code red|wild cherry)(?: ones?| flavou?r)?$/;
const REFUSES = /^(?:no|not|dont|without|hold|skip|cancel|remove|drop|leave|forget|minus|take)\b/;
const PACKED = /\b(?:(?:\d+(?:\.\d+)? ?(?:oz|ounces?|gal(?:lon)?s?|liters?|l)\b ?)?(?:cans?|bottles?|btls?|syrups?|bibs?|bag in box|fountain)|\d+(?:\.\d+)? ?(?:oz|ounces?|gal(?:lon)?s?|liters?)|\d+ ?-?(?:packs?|pk))\b/g;
const isPack = (text: string) => nameOf(text.replace(PACKED, " ").replace(/\b(?:only|just|all|both|ones?|instead|20|12|5|3)\b/g, " ")) === "";

/** The parts of a fountain. How many valves it has says nothing about which drink. */
const MACHINE =
  /\b(?:(?:an?|our|my|the|this|new|old|one|two|three|four|five|six|seven|eight|nine|ten|twelve|\d+)[ -]?)*(?:(?:valves?|heads?|spouts?|nozzles?|spigots?|buttons?|(?:drop|built)[ -]?ins?|towers?|counter ?tops?|under[ -]?counters?|(?:bar|soda|beverage|bev) ?guns?|guns?|lines?(?= (?:tower|fountain|gun|system|machine))|flavou?rs?(?= (?:tower|fountain|gun|system|machine|dispenser|drop)))[ -]?)+(?:lancer |cornelius |multiplex ?|wunder ?bar ?|servend |imi )?(?:(?:ice(?: (?:and|&))? )?(?:soda|drink|beverage|bev|pop|fountain) )?(?:fountain|system|machine|dispenser|unit|setup)?s?\b/g;

/** "For our fountain", "on the soda fountain machine". "CO2 for fountain systems" is a name. */
const IN_FOUNTAIN = /\b(?:for|with|on|in|into|to|through|has|have|got|runs?|running) (?:the |our |my |a |an )?(?:new |old |little |small |big )?(?:soda |drink )?fountains?\b(?! systems?\b)(?: (?:machine|unit|setup|dispenser)s?\b)?/;
const SYRUP = /\b(?:syrups?|bibs?|bag in box|\d ?gal\w*)\b/;

const PACK_WORD = "(?:in )?(?:the )?(?:(?:12|20) ?oz |[35][ -]?gal(?:lon)?s? )?(?:cans?|bottles?|syrups?|bibs?|bag in box|fountain)|(?:12|20) ?oz";
const EACH = "(?:both|all|each|everything|all (?:of (?:it|them|those)|three|four|five|3|4|5)|both of (?:them|those))";
const ONLY_PACK = new RegExp(`^(?:please )?(?:(?:just|only|strictly|solely|${EACH}) (?:in )?(?:${PACK_WORD})|(?:${PACK_WORD}) (?:only|strictly|(?:for |on )?${EACH}))(?: please| pls| only)*$`);
/** "Pepsi and Dr Pepper cans only", "Pepsi, Dr Pepper both in cans": the same with no comma before it. */
const ENDS_PACK = new RegExp(`^(.*?[a-z\\d&]) ((?:(?:just|only|strictly|solely|${EACH}) (?:in )?(?:${PACK_WORD})|(?:${PACK_WORD}) (?:only|strictly|(?:for |on )?${EACH}))(?: please| pls| only)*)$`);
/** One way of coming, with nothing else beside it. */
const A_PACK = new RegExp(`^(?:${PACK_WORD})$`);
const HAS_PACK = /\b(?:cans?|bottles?|btls?|syrups?|bibs?|fountain|bag in box|\d+ ?(?:oz|gal\w*|liters?|l|pk|packs?))\b/;

const HEAD_PACK = /^(?:(?:i|we|id|like|need|want|get|send|give|me|us|some|all|looking for|just) )*(?:in )?((?:(?:12|20) ?oz )?(?:cans|bottles|syrups?|bibs?|bag in box)|(?:12|20) ?oz)$/;
/** "12 oz cans only for", "cans only, no bottles,", "bag in box:". */
const PACK_FIRST = /^((?:(?:i|we|id|wed|ill|like|need|want|get|send|give|me|us|some|looking for|order|to|would|have|got|do you|you|please|pls|an?|quote|price|prices|pricing|on|for|how much (?:is|are)|can|could) )*)(?:just |only |strictly )?((?:(?:(?:12|20) ?oz|[35][ -]?gal(?:lon)?s?) )?(?:cans|bottles|syrups?|bibs?|bag in box)|(?:12|20) ?oz)( only| strictly)?((?:,? (?:no|not|without) (?:(?:12|20) ?oz )?(?:cans|bottles|syrups?|bibs?|bag in box|fountain))*)( ?[,:;] ?| - | (?:for|of) | )(?:the |our |my )?(.+)$/s;
/** Words before an order that say more than who it's for. */
const HEAD_NO = /\b(?:no|not|none|dont|never|without|cancel\w*|scratch|drop\w*|return\w*|wrong|hold|skip|stop\w*|change\w*|last|previous|old|remove\w*|instead|except|minus|less|over|extra|too|enough|out|if|when|except|but|than|quit)\b/;
const NO = /^(?:but |and |please |with )*(?:no|not|without|skip|except|minus|hold|besides|omit|excluding|exclude|leave (?:out|off)|avoid|dont|never|cancel|remove|drop|ditch|nix|other than|apart from|aside from)\b/;

export function rewords(tools: Tools) {
  /** The longest run of drinks at the front of `text`, and where it ends. */
  const take = (text: string): string | undefined => {
    const end = text.search(ENDS);
    const words = (end < 0 ? text : text.slice(0, end)).split(" ").slice(0, 12);
    for (let n = words.length; n > 0; n -= 1) {
      const run = words.slice(0, n).join(" ");
      if (/\b(?:and|or|the|a|an|my|our|of|any|for|to|in|at|on|with|please|pls|we|i)$/.test(run) || !tools.drinks(run)) continue;
      // "No Pepsi, can you send ice": that "can" isn't one of ours.
      if (/\bcan$/.test(run) && /^(?:i|we|you|u|ya|yall|someone)$/.test(words[n] ?? "")) continue;
      return run;
    }
    return undefined;
  };
  /** From the last mark, "but" or "and" up to `at`. */
  const before = (text: string, at: number) => text.slice(0, at).split(new RegExp(`${ENDS.source}|\\b(?:but|and)\\b`)).at(-1)!.trimStart();
  /** "No X", closed off from what follows, unless what follows may be more of the same list. */
  const no = (what: string, rest: string) => {
    const next = rest.match(/^ ?[,/&] *([^,;\n!?]*)/)?.[1];
    return `no ${bare(what)}${next === undefined || ASKS.test(next) ? ";" : ""}`;
  };

  /** "Swap X for Y", "change from X to Y". */
  function swaps(text: string): string {
    const verb = /\b(?:swap|switch|chang|replac|trad|exchang|convert|substitut)(?:e|ed|ing|ping|ped)?(?: out| over)? /g;
    for (const m of text.matchAll(verb)) {
      const at = m.index + m[0].length;
      const clause = before(text, m.index);
      if (/\b(?:did|didnt|why|who|dont|never|not|cant|if|when)\b/.test(clause)) continue;
      let from = at;
      const later = text.slice(at).match(/^(?:[^,;\n!?.]{0,40} )?from (?=\S)/);
      if (later) from = at + later[0].length;
      else if (!BEFORE.test(clause)) continue;
      const first = take(text.slice(from));
      if (!first) continue;
      const mid = text.slice(from + first.length).match(/^ (?:orders? |delivery )?(?:out |over )?(?:for|with|to|into|by) (?:just |only |more |some |the |a |an |our |my )*/);
      // Strictly, "substitute A for B" keeps A. People say it both ways, so nobody is guessing.
      if (!mid || (/^sub/.test(m[0]) && / for /.test(mid[0]))) continue;
      const rest = text.slice(from + first.length + mid[0].length);
      const second = take(rest);
      if (!second) continue;
      const after = rest.slice(second.length);
      // "Change 5 Pepsi to 3 Pepsi and 2 Dew": a drink on both sides stays.
      const each = (these: string) => these.split(/ ?(?:,|&(?! ?w\b)|\+|\b(?:and|or|plus)\b(?! ?w\b)) ?/).map((one) => one.trim()).filter(Boolean);
      const both = (one: string, others: string) => each(others).some((other) => tools.names(one) && tools.spell(nameOf(one)) === tools.spell(nameOf(other)) && (bare(one) === bare(other) || nameOf(one) === bare(one) || nameOf(other) === bare(other)));
      if (each(first).some((one) => both(one, second))) {
        const gone = each(first).filter((one) => !both(one, second)).map(bare);
        return `${text.slice(0, m.index)}${gone.length > 0 ? `no ${gone.join(" or ")}; ` : ""}${second}${after}`;
      }
      const [out, name] = [bare(first), nameOf(first)];
      let said = `no ${out}; ${second}`;
      if (nameOf(second) === name && bare(second) === out) said = second;
      else if (!tools.names(second)) {
        if (!tools.names(first)) said = `no ${out}; ${second}`;
        else said = out === name ? `${name} ${second}` : `no ${out}; ${name} ${second}`;
      }
      return `${text.slice(0, m.index)}${said}${after}`;
    }
    return text;
  }

  /** "Cancel X", "we have enough X", "take X off my order". */
  function turns(text: string): { text: string; cancels: boolean } {
    let cancels = false;
    let from = 0;
    for (let guard = 0; guard < 12; guard += 1) {
      TURNS.lastIndex = from;
      const m = TURNS.exec(text);
      if (!m) break;
      const at = m.index + m[0].length;
      from = at;
      if (!BEFORE.test(before(text, m.index))) continue;
      const what = take(text.slice(at));
      if (!what) continue;
      let rest = text.slice(at + what.length);
      if (!AFTER.test(rest.trimStart())) continue;
      // "Cancel 1 case Dr Pepper and 2 cases Pepsi" may be about both.
      if (/^ ?(?:and|&|,) ?(?:\d|one\b|two\b|three\b)/.test(rest) && AMOUNT.test(what) && /^(?:\d|one|two|three|a )/.test(what)) continue;
      // "Drop 5 cases of Pepsi at the store" brings it.
      if (DROPS.test(m[0]) && (/^(?:\d(?! ?-?up)|some|a |an |one|two|three|more)/.test(what) || /^ (?:off|at|by|to|for|in|here|this|next|today|tomorrow|now|on)\b/.test(rest))) continue;
      if (/\b(?:have|has|got|already)\b/.test(m[0]) && /^ (?:left|and need more|but need more|for (?:\d|a\b|an\b))/.test(rest)) continue;
      if (m[1]) cancels = true;
      rest = rest.replace(/^ (?:off|out|from|out of)(?: of)?(?: (?:the|my|our|this|that) (?:\w+ )?(?:order|delivery|list|cart|menu|invoice))/, "").replace(/^ (?:for now|right now|anymore|any more|now|at all|whatsoever|completely|entirely|altogether|(?:this|next) (?:time|week|month|order|round))(?=$|[ ,;\n!?.])/, "");
      text = `${text.slice(0, m.index)}${no(what, rest)}${rest}`;
      from = m.index + 3;
    }
    // "Take the Pepsi off", "leave Pepsi out".
    for (const m of text.matchAll(/\b(take|leave|keep|cut) /g)) {
      if (!BEFORE.test(before(text, m.index))) continue;
      const at = m.index + m[0].length;
      const what = take(text.slice(at));
      const rest = what && text.slice(at + what.length).match(/^ (?:off|out)\b(?:(?: of)? (?:the|my|our|this) (?:\w+ )?(?:order|delivery|list|menu|cart))?/);
      if (!what || !rest) continue;
      const left = text.slice(at + what.length + rest[0].length);
      return { text: `${text.slice(0, m.index)}${no(what, left)}${left}`, cancels: cancels || /order|delivery/.test(rest[0]) };
    }
    return { text, cancels };
  }

  /** "Pepsi is a no", "Dew not needed", "Mug? No thanks". */
  function saidOf(text: string): string {
    const parts = text.replace(/\? *(?=(?:no|nope|nah)\b)/g, " ").split(/([,;\n!?]|\.(?!\d)| - |\b(?:but|and)\b(?! ?w\b))/);
    let changed = false;
    for (let i = 0; i < parts.length; i += 2) {
      const lead = parts[i]!.match(/^ *(?:(?:yes|yeah|ok|the|our|my|that) )*/)![0];
      const clause = parts[i]!.slice(lead.length).trim();
      const yes = clause.match(/^(.* yes) (.+ no)$/);
      const m = (yes ? yes[2]! : clause).match(SAID_OF);
      if (!m || /^\d(?! ?-?up)/.test(m[1]!) || !tools.drinks(m[1]!)) continue;
      // "Pepsi and Mug not needed" may be about both, or only about Mug.
      if (/\band\b/.test(parts[i - 1] ?? "") && tools.drinks((parts[i - 2] ?? "x x").trim() || "x x")) {
        if (i !== 2) return text;
        parts[0] = `no ${bare(parts[0]!.trim())} `;
        parts[i] = ` ${bare(m[1]!)};`;
      } else parts[i] = `${yes ? ` ${yes[1]};` : ""} no ${bare(m[1]!)};`;
      changed = true;
    }
    return changed ? parts.join("") : text;
  }

  /** "Pepsi is sold out, do you have Dr Pepper instead" is about the Dr Pepper. */
  function soldOut(text: string): string {
    const m = text.match(/^((?:the |our |my )?([^,;\n!?.]+?) (?:is|are|was|were|s) (?:all |always |still |completely |currently )?(?:sold out|out of stock|out|unavailable|gone)(?: (?:here|now|today|again|everywhere|at \w+(?: \w+)?))?)[,;.!?\n]* (?:so |and |but )?(?=.*\binstead\b)/);
    const rest = m && text.slice(m[0].length);
    return m && rest && tools.drinks(m[2]!) && tools.names(rest) ? `no ${bare(m[2]!)}; ${rest.replace(/ ?\binstead\b(?! of)/g, "")}` : text;
  }

  /** "No Gatorade except Cool Blue" asks for Cool Blue Gatorade. */
  function excepts(text: string): string {
    const m = /\b(?:no|not|dont want|without|skip) (?:any |the |more )?/g;
    for (const found of text.matchAll(m)) {
      const at = found.index + found[0].length;
      const what = take(text.slice(at));
      if (!what) continue;
      const mid = text.slice(at + what.length).match(/^,? (except(?:ing)?(?: for)?|other than|besides|apart from|aside from|outside of|unless its|but(?: only| just)?|only) (?:the |for |a )?/);
      if (!mid) continue;
      const rest = text.slice(at + what.length + mid[0].length);
      const wanted = take(rest);
      if (!wanted) continue;
      const strong = !/^(?:but|only)/.test(mid[1]!);
      const kept: string[] = [];
      const gone: string[] = [];
      for (const one of bare(what).split(/ (?:or|and|nor) |, /)) {
        const same = wanted.split(" ");
        const own = one.split(" ").filter((w) => !same.includes(w)).join(" ");
        if (!own || tools.joins(own, wanted.split(/ (?:and|or) /)[0]!)) kept.push(`${own} ${wanted}`.trim());
        else gone.push(one);
      }
      if (kept.length === 0 && !strong) return `${text.slice(0, at)}${what}; ${wanted}${rest.slice(wanted.length)}`;
      const out = gone.length > 0 ? `no ${gone.join(" or ")}; ` : "";
      return `${text.slice(0, found.index)}${out}just ${kept.length > 0 ? kept.join(" and ") : wanted}${rest.slice(wanted.length).replace(/^(?=.)/, ";")}`;
    }
    return text;
  }

  /** "Crush, just the strawberry" and "tea, raspberry only" ask for one of those before the comma. */
  function narrows(text: string): string {
    const put = (whole: string, said: string, head: string, first: string, second: string) => {
      // "No 7UP or Gatorade, just strawberry": the Gatorade is out, so the strawberry isn't its flavor.
      if (/\b(?:no|not|without|except|minus|besides|dont|skip|hold|cancel|remove|stop)\b/.test(`${said}${first}`)) return whole;
      const and = first.split(/^(.*\b(?:and|or|&) )/);
      for (const [lead, one] of [["", first], [and[1] ?? "", and[2] ?? ""]] as const) {
        if (one && tools.joins(one, second)) return `${head}${lead}${one} ${second}`;
      }
      return whole;
    };
    return text
      .replace(/(^|[,;\n!?.] *)([^,;\n!?.]+)([,;\n:.] *|- *| but )(?:but )?(?:just|only|strictly|solely) (?:the |a )?([^,;\n!?.]+?)(?: ones?| flavou?r| kind)?(?= *(?:$|[,;\n!?.]))/g, (whole, head: string, first: string, _: string, second: string, at: number, all: string) => put(whole, all.slice(0, at), head, first, second))
      .replace(/(^|[,;\n!?.] *)([^,;\n!?.]+)([,;\n:.] *|- *)(?:the )?([^,;\n!?.]+?)(?: ones?| flavou?r| kind)? (?:only|strictly)(?= *(?:$|[,;\n!?.]))/g, (whole, head: string, first: string, _: string, second: string, at: number, all: string) => put(whole, all.slice(0, at), head, first, second));
  }

  /**
   * "Pepsi and Dr Pepper cans", "Pepsi, Dr Pepper, cans": said once, it is how each one before it comes, back to the last that
   * says its own. "Mug and Pepsi cans" is still the Mug we have, since Mug comes only as syrup.
   */
  function covered(parts: string[]): string | undefined {
    let pack: string | undefined;
    let changed = false;
    const packed = new Set<string>();
    const refuses = (part: string) => /\b(?:no|not|without|except|minus|hold|skip|besides|omit|excluding|exclude|leave|avoid|dont|never|cancel|remove|drop|ditch|nix|scratch|instead|than|but)\b/.test(part);
    // A list after a "no" may be more of what they don't want: "skip the cans and bottles". "No syrup, Pepsi and Dew cans" isn't.
    const last = parts.map(refuses).lastIndexOf(true);
    if (last >= 0 && last < parts.length - 1) {
      if (last % 2 === 1 || !/^\s*,\s*$/.test(parts[last + 1]!) || !isPack(parts[last]!.trim().replace(NO, "")) || !tools.names(parts[last + 2]!)) return undefined;
    }
    for (let i = parts.length - 1; i > last; i -= 2) {
      const part = parts[i]!.trim();
      // A new line is a new item.
      if (/[;:\n]| - /.test(parts[i + 1] ?? "")) pack = undefined;
      if (HAS_PACK.test(part.replace(/\bcan (?=(?:i|we|you|u|someone)\b)/g, "")) || part === "") {
        packed.add(nameOf(part));
        pack = part.match(/^(?:.*[a-z&\d] )?((?:(?:12|20) ?oz )?(?:cans|bottles|btls|syrups?|bibs?|bag in box)|(?:12|20) ?oz)$/)?.[1];
        if (A_PACK.test(part) && pack && i === parts.length - 1 && i > last + 3) {
          parts.splice(i - 1, 2);
          changed = true;
        }
        continue;
      }
      const run = pack && within(part);
      if (!run || !tools.names(run) || packed.has(nameOf(run)) || !tools.comes(run, pack!)) continue;
      const from = parts[i]!.indexOf(run) + run.length;
      parts[i] = `${parts[i]!.slice(0, from)} ${pack}${parts[i]!.slice(from)}`;
      changed = true;
    }
    return changed ? parts.join("").replace(/ +/g, " ").trim() : undefined;
  }

  /** "5 Pepsi 3 Dew cans", "Pepsi Dr Pepper cans": two drinks with nothing between them. */
  function numbered(text: string): string {
    if (/[,;:\n+&]|\b(?:and|or|but|no|not|without)\b/.test(text.replace(/a&w/g, "")) || !HAS_PACK.test(text)) return text;
    const each = text.split(/ (?=\d+ (?:(?:cases?|cs|boxe?s?|bibs?) (?:of )?)?(?!(?:oz|gal\w*|ounces?|packs?|pk|ct|lit\w*|l|ml|lbs?|up|cases?|cs|boxe?s?|bibs?|cans?|bottles?)\b)[a-z])/);
    return each.length > 1 && each.every((one) => tools.names(within(one) ?? "") && !/[a-z] \d+ (?:cases?|cs|boxe?s?|bibs?|cans?|bottles?)\b/.test(one)) ? each.join(", ") : (tools.apart(text)?.join(", ") ?? text);
  }

  /**
   * "12 oz cans only for Pepsi and Dr Pepper", "bag in box for Pepsi and Dew but hold the Dr Pepper", "cans only, no bottles,
   * Pepsi": said first, it is how each one comes. What they turn down after the list stays as they said it.
   */
  function packFirst(text: string): string {
    const m = text.match(PACK_FIRST);
    if (!m) return text;
    const [, lead, pack, strict, , mark, body] = m as unknown as [string, string, string, string | undefined, string | undefined, string, string];
    const end = body.search(/(?:[,;.]| but| and)*(?: i| we)? (?:no|not|without|hold|skip|except|minus|dont|leave)\b|[;\n]|\.(?!\d)/);
    const [these, tail] = end < 0 ? [body, ""] : [body.slice(0, end), body.slice(end)];
    const each = these.split(/ ?(?:[,/+]|&(?! ?w\b)|\b(?:and|or|plus)\b(?! ?w\b)) ?/).map((one) => one.trim()).filter(Boolean);
    if (each.length === 0 || (each.length === 1 && !strict && !m[4]) || (mark === " " && each.some((one) => /^\d(?! ?-?up)/.test(one))) || !each.every((one) => tools.names(one) && tools.drinks(one) && !HAS_PACK.test(one))) return text;
    const form = pack.trim();
    const other = !strict && m[4] ? m[4].replace(/^,? ?/, "; ") : strict ? (/syrup|bib|bag|fountain/.test(form) ? "; no cans or bottles" : /can|12/.test(form) ? "; no bottles or fountain" : "; no cans or fountain") : "";
    const all = each.every((one) => tools.comes(one, form));
    return `${lead}${each.map((one) => (tools.comes(one, form) ? `${one} ${form}` : one)).join(" and ")}${all && (strict || !m[4]) ? "" : other}${tail}`;
  }

  /** "Gatorade orange or cool blue but no orange": the brand is about the blue too, once the orange is gone. */
  const takenBack = (text: string) =>
    text.replace(/\b(gatorade) ([a-z][a-z ]*?)( ?, ?| (?:or|and|&) )([a-z][a-z, &]*?)(?=((?:[,;.]| but| and)+ ?(?:but |and |actually )*(?:no|not|without|scratch|skip|drop|hold|dont [a-z]+|do not [a-z]+|minus|except) (?:the )?)(?:gatorade )?([a-z][a-z ]*?)(?: (?:please|pls|thanks))*[.! ]*$)/, (whole, brand: string, first: string, _: string, second: string, _no: string, out: string) =>
      first === out && FLAVOR.test(first) && second.split(/ ?, ?(?:and |or )?| (?:and|or|&) /).every((one) => FLAVOR.test(one)) ? `${brand} ${second}` : whole);

  const headed = (text: string) => text.replace(HEADED_NO, (whole, no: string, list: string) => (list.split(/ ?, ?/).every((one) => tools.names(one.replace(/^\d+ (?:cases?|cs|boxes|bx)? ?(?:of )?/, "")) && !/^(?:no|not|without|just|only|but)\b/.test(one)) ? `${no}; ` : whole));

  /** "No blue Gatorade, only orange and lemon lime": those are Gatorade too. */
  const keepsBrand = (text: string) =>
    text.replace(/\b((?:no|not|without|skip|hold|dont want|dont need)(?: the| any)? )([^,;.!?\n]+?)([,;.] ?(?:but )?|,? but )(?:just|only)( the)? ([^;.!?\n]+?)(?= *(?:$|[;.!?\n]))/, (whole, no: string, out: string, _: string, the = "", wanted: string) => {
      const each = wanted.split(/ ?(?:,|&|\/|\b(?:and|or)\b) ?/).map((one) => one.trim()).filter(Boolean);
      const words = nameOf(out).split(" ");
      if (words.length < 2 || !each.every((one) => FLAVOR.test(one))) return whole;
      for (let n = words.length - 1; n > 0; n -= 1) {
        for (let k = 0; k + n <= words.length; k += 1) {
          const brand = words.slice(k, k + n).join(" ");
          if (!FLAVOR.test(brand) && !/^(?:diet|zero)$/.test(brand) && tools.names(brand) && each.every((one) => !one.includes(brand) && tools.joins(brand, one))) return `${no}${out.replace(/(?<!\b(?:cool|fierce) )\bblue\b/, "cool blue")}; just${the} ${each.map((one) => `${brand} ${one}`).join(" and ")}`;
        }
      }
      return whole;
    });

  /** An order number, or who it's for, said before the order: "P.O. 4471 - 12 Pepsi", "Tumon Bay Mall - 12 Pepsi", "funeral drinks 20 cases water". */
  function unheaded(text: string): string {
    const left = text.replace(/^(?:(?:our|my|the|for|re|ref|per|this is) )*(?:(?:p\. ?o\.?|po|purchase order)(?! ?box) ?(?:no\.?|num|number|#)?[ :#]*[a-z]{0,3}-?\d[\w-]*|(?:order|invoice|inv|quote|ref) ?(?:no\.?|num|number|#)[ :#]*[a-z]{0,3}-?\d[\w-]*)(?: ?[,:;.\n]+ ?| - | +)(?=\S)/, "");
    const plainly = (head: string) => !tools.names(head) && !tools.drinks(head) && tools.kind(head) === undefined && !HEAD_NO.test(head);
    return left
      .replace(/^([^,;:\n]{2,45}?) ?(?: [-\u2013\u2014] |\u2014) ?(?=(?:(?:please|pls|can we get|can i get|we|i) )*(?:need|want|send|get|order|\d)\b|\d)/, (whole, head: string) => (plainly(head) ? "" : whole))
      // "Mosa's - Pepsi, A&W": whose order it is, and no counts.
      .replace(/^([^,;:\n]{2,45}?(?:[a-z]s|\b(?:store|mart|market|mall|bar|grill|restaurant|cafe|hotel|school|kitchen|church|club|bakery|deli))) (?:-|\u2013|\u2014) (?=(\S[^,;\n]*))/, (whole, head: string, next: string) => (plainly(head) && tools.names(next) ? "" : whole))
      .replace(/^((?:(?:for |a |our |the |my )*(?:[a-z]+ )?(?:funeral|wedding|fiesta|party|birthday|rosary|reception|event|christening|baptism|graduation|fundraiser|school|office|church|picnic|bbq|barbecue|weekly|monthly|store|restaurant)(?: (?:party|event|drinks|order|list|supplies|supply|beverages|reception))*) )(?=\d+ ?(?:cases?|cs|boxe?s?|bx|bags?)\b)/, (whole, head: string) => (HEAD_NO.test(head) ? whole : ""));
  }

  /** "Mug next month, just Pepsi now": the Mug isn't in this order. Two halves, one of each, or it isn't read this way. */
  function putOff(text: string): string {
    const halves = text.split(/ ?[,;.!\n]+ ?(?:but |and |so )?| (?:but|and) (?=[^,;.!\n]*$)/).map((half) => half.trim()).filter(Boolean);
    if (halves.length !== 2 || HEAD_NO.test(text)) return text;
    const when = halves.map((half) => half.match(/^(.+?) (?:is |are |can wait (?:until |till )?|can wait$|for |until |till )?(?:next (?:week|month|year|time|order|delivery|trip)|later(?: on)?|another time|some other time)$/)?.[1]?.replace(/ (?:can wait|is|are|for)$/, ""));
    const late = when.findIndex(Boolean);
    const now = halves[1 - late];
    if (late < 0 || when[1 - late] || !now || !/\b(?:just|only|now|today|this (?:week|month|time|order))\b/.test(now)) return text;
    const want = now.replace(/^(?:(?:just|only) )+/, "").replace(/ (?:for |right )?(?:now|today|this (?:week|month|time|order))$/, "").replace(/ only$/, "");
    const wait = when[late]!;
    if (!tools.names(want)) return text;
    return tools.names(wait) ? (tools.drinks(wait) ? `${want}; no ${bare(wait).replace(/ (?:and|&) /g, " or ")}` : text) : tools.kind(wait) === undefined ? want : text;
  }

  /** Read before "please" and "thanks" are dropped, or before a dash is taken for a minus. */
  const early = (text: string) =>
    putOff(unheaded(text))
      .replace(/\bno can do (?:on|with|for) (?:the )?/g, "no ")
      .replace(/\b(is|are) (?:fine|great|perfect)(?= *(?:$|[,;.!?\n]))/g, "$1 ok")
      // "Do not substitute Dr Pepper with Mug": they want the Dr Pepper, and no Mug in its place.
      .replace(/\b(?:dont|never|cant|cannot) (?:sub|substitute|replace|swap(?: out)?|switch(?: out)?) (?:the |my |our |any )?([^,;.!?\n]+?) with (?:the |any )?([^,;.!?\n]+?)(?= *(?:$|[,;.!?\n]))/g, (whole, what: string, other: string) => (tools.names(what) && tools.drinks(what) && tools.drinks(other) ? `${what}, no ${bare(other).replace(/ (?:and|&) /g, " or ")}` : whole))
      // "No thanks on tea, water please".
      .replace(/\b(?:no,? (?:thanks|thank you|thx|ty) (?:on|to|for|with)|(?:not|pass) on) (?:the |any |more )*([^,;.!?\n]+?)(?:([,;.]) ?(?=([^,;.!?\n]*?) (?:please|pls|plz)\b)|(?= *(?:$|[,;.!?\n]| (?:but|just|only|please|and)\b)))/g, (whole, what: string, mark: string | undefined, next: string | undefined) => (tools.drinks(what) ? `no ${bare(what)}${mark ? (next && !/\bor\b/.test(next) && !/^ ?(?:no|not)\b/.test(next) ? ";" : mark) : ""}${mark ? " " : ""}` : whole))
      .replace(/(^|[,;.!?\n] ?|\b(?:but|and|please) )(?:not|nothing|none|pass|skip|hold) (?:on|for) (?:the |any )?(?=(\S.*))/g, (whole, head: string, rest: string) => ((what) => (what && AFTER.test(rest.slice(what.length).trimStart()) ? `${head}no ` : whole))(take(rest)))
      .replace(/(^|[,;.!?\n] ?|\b(?:but|and|so) )(?:(?:i|we)(?: are| am|re|m)? |were |im )?not (?:ordering|getting|buying|taking|carrying|selling|serving|doing|having|using|stocking) (?:any |the |more |any more )?(?=(\S.*))/g, (whole, head: string, rest: string) => (take(rest) ? `${head}no ` : whole))
      // "Scratch Mug, Pepsi please".
      .replace(/^(?:scratch|skip|ditch|nix) (?:the )?([^,;.!?\n]+?) ?[,;.] ?([^,;.!?\n]+?) (?:please|pls|plz)[.! ]*$/, (whole, what: string, want: string) => (tools.drinks(what) && tools.names(what) && tools.names(want) && !HEAD_NO.test(want) ? `no ${bare(what).replace(/ (?:and|&) /g, " or ")}; ${want}` : whole))
      // "Can you drop 5 cases Pepsi tomorrow" is a delivery.
      .replace(/\b((?:can|could|would|will) (?:you|u|ya|yall|someone|you guys|u guys)(?: please| pls)?|please|pls) drop (?:off )?(?=(?:us |me |about |like |maybe )*(?:\d|an? (?:case|box|bag|couple|few)|some\b|one\b|two\b|three\b|four\b|five\b|six\b))(?!.*\b(?:(?:from|off) (?:the|my|our|this|that|last)|instead|down to|and (?:add|make|send))\b)/g, "$1 send ")
      // "No Pepsi left, send 4": they ran out of it.
      .replace(/(^|[;.!?\n] ?)(?:(?:so|but|ok|hey|theres|there is|we|i|got|have|we got|we have) )*no (?:more )?((?:[a-z\d&]+ ){0,4}?[a-z\d&]+) (left|remaining|on hand|in stock|(?:on|in|at) (?:the|our|my) [a-z]+(?: ?room)?)((?: (?:here|now|today|at all|right now))*) ?[,;.!\n]+ ?(?=(\S.*))/, (whole, head: string, what: string, _where: string, _when: string, rest: string) => (tools.drinks(what) && tools.names(what) && !tools.names(rest) && /\b(?:send|need|bring|get|give|want|order|deliver)\b/.test(rest) ? `${head}we have no ${what} left, ` : whole));

  /** "Pepsi, Dr Pepper and Mug, cans only": the cans are about all of them. */
  function packs(text: string): string {
    const parts = numbered(text).split(/([,;:\n+]| - |&(?! ?w\b)|\b(?:but|and|or)\b(?! ?w\b))/);
    let at = parts.findIndex((part) => ONLY_PACK.test(part.trim()));
    // The pack has its own word before "only", and nothing before it has another.
    const ends = parts.at(-1)!.trim().match(ENDS_PACK);
    if (at < 0 && ends && parts.length > 2 && !parts.slice(0, -1).some((part, i) => i % 2 === 0 && nameOf(part.trim()) === nameOf(ends[1]!)) && !HAS_PACK.test(ends[1]!) && parts.slice(0, -1).every((part) => !HAS_PACK.test(part) && !NO.test(part.trim()))) {
      parts.splice(-1, 1, ` ${ends[1]!}`, ",", ` ${ends[2]!}`);
      at = parts.length - 1;
    }
    // "Need 20 oz, no cans, Pepsi and Dr Pepper", "cans: Pepsi, Dew": said first, it is how all of them come.
    const head = parts[0]!.trim().match(HEAD_PACK)?.[1];
    if (at < 0 && head && /[,;:\n-]/.test(parts[1] ?? "") && !parts.some((part) => NO.test(part.trim()) && tools.names(part))) {
      const rest = parts.map((part, i) => ({ part: part.trim(), i })).filter(({ part, i }) => i > 0 && i % 2 === 0 && part !== "" && !NO.test(part));
      if (rest.length > 1 && rest.every(({ part }) => tools.names(part) && !/\b(?:cans?|bottles?|btls?|syrups?|bibs?|fountain|bag in box|\d+ ?(?:oz|gal\w*))\b/.test(part))) {
        for (const { part, i } of rest) if (tools.kind(part) === "drink" || tools.kind(part) === "flavor") parts[i] = ` ${part} ${head} `;
        return parts.slice(2).join("").replace(/ +/g, " ").trim();
      }
    }
    if (at < 0) return covered(parts) ?? text;
    const naming = parts.filter((part, i) => i % 2 === 0 && i !== at && tools.names(part));
    if (naming.length < 2) {
      const cut = naming.length === 1 ? tools.apart(naming[0]!.trim()) : undefined;
      if (cut && !HAS_PACK.test(naming[0]!)) return packs(parts.map((part) => (part === naming[0] ? cut.join(", ") : part)).join(""));
      return text.replace(new RegExp(`\\b${EACH} (?=(?:in )?(?:${PACK_WORD}))`), "");
    }
    const other = /\b(?:syrups?|bibs?|fountain|bag in box)\b/.test(parts[at]!) ? "cans or bottles" : /\b(?:cans?|12(?: ?oz)?)\b/.test(parts[at]!) ? "bottles or fountain" : "cans or fountain";
    parts.splice(at === 0 ? 0 : at - 1, 2);
    return `${parts.join("").trim()}; no ${other}`;
  }

  /** The drinks in a few words, wherever they start: "can i get 2 pepsi cans" has "2 pepsi cans". */
  const within = (text: string): string | undefined => {
    const words = text.trim().split(/\s+/);
    for (let i = 0; i < words.length; i += 1) {
      if (/^can$/.test(words[i]!) && /^(?:i|we|you|u|someone)$/.test(words[i + 1] ?? "")) continue;
      const run = take(words.slice(i).join(" "));
      if (run) return run;
    }
    return undefined;
  };
  /** What's left of an order once they take one drink back off it. */
  const without = (items: string[], gone: string) => {
    const out = nameOf(gone).split(/ (?:and|or) |, /).map((one) => tools.spell(one));
    return items.filter((one) => !out.includes(tools.spell(nameOf(one))));
  };
  const list = (all: string[], join = "and") => (all.length > 1 ? `${all.slice(0, -1).join(", ")} ${join} ${all.at(-1)}` : (all[0] ?? ""));

  /**
   * "Pepsi cans, actually bottles only" is Pepsi bottles, and "Pepsi, changed my mind. Dr Pepper" is Dr Pepper.
   * With several drinks before it, one after it may stand for the last of them or for all, so the page asks.
   */
  function corrects(text: string): { text: string; asks?: Reworded["asks"] } {
    // Said at the start, it takes back something we never saw.
    text = text.replace(/^(?:(?:actually|(?:on )?second thoughts?|(?:i |we |ive |weve )?changed? (?:my|our) minds?|scratch that|no wait|wait no|(?:never ?mind|nvm)(?= ?[,.:;!-])|(?:i|we) (?:meant|mean)|sorry(?=,| (?:i|we) mean)|oops)[,.:;! -]+)+(?=\S)/, "");
    // "Pepsi, let's do Dew instead."
    if (!/\binstead of\b/.test(text) && !REFUSED.test(text)) text = text.replace(/^([^;\n]*?)[,.;!?-]+ *(?=((?:(?:no|ok|lets|let us|can|could|you|we|i|ill|well|id|like|do|get|have|take|want|need|send|give|me|us|go|with|the|some|make|it|that|just|please|pls)[, ]+)*)([^,.;!?\n]+?) instead\b)/, (whole, first: string, _: string, second: string) => (within(first) && take(second) ? `${first}, actually ` : whole));
    // "Pepsi and Mug, just Mug", "Pepsi and Mug. Mug only": naming one of them again leaves the others out.
    const named = (these: string) => these.split(/ ?(?:[,;\n+]|&(?!w\b)|\.(?!\d)|\?|\b(?:and|or|plus)\b(?! ?w\b)) ?/).map((one) => within(one)).filter((one): one is string => one !== undefined);
    text = text.replace(/(?:[,.;!?\n]+ *| - | (?=(?:but )?(?:just|only) ))((?:(?:but|lets|ill|well|we|i|do|take|get|need|want|make it|go with) )*(?:just|only) (?:the )?)?([^,.;!?\n]+)(?= *(?:$|[,.;!?\n]))/g, (whole, just: string | undefined, rest: string, at: number, all: string) => {
      const said = (just ? rest : /\bonly$/.test(rest) ? rest.replace(/ ?\bonly$/, "").replace(/^the /, "") : "").replace(/(?: (?:please|pls|thanks|only|then|for now|today|this (?:time|week|month)|if (?:you|u) (?:have|got) (?:it|any|some)|if possible))+$/, "");
      const again = said ? named(said) : [];
      const first = named(all.slice(0, at));
      if (again.length === 0 || /\b\d+ (?:cases?|cs|boxe?s?|bags?|bibs?)\b/.test(said) || first.length < 2 || TURN.exec(all.slice(0, at + 1)) || said.split(" ").length > again.join(" and ").split(" ").length + 1) return ((TURN.lastIndex = 0), whole);
      const words = (one: string) => nameOf(one).split(" ");
      const same = (one: string, other: string) => nameOf(one) === nameOf(other) || (FLAVOR.test(one) && words(one).every((w) => words(other).includes(w)));
      const kept = again.map((one) => first.find((other) => same(one, other)));
      if (kept.some((one) => one === undefined) || first.every((other) => again.some((one) => same(one, other)))) return whole;
      return `, actually just ${again.map((one, i) => (nameOf(one) === one && !FLAVOR.test(one) ? kept[i]! : one)).join(" and ")}`;
    });
    for (let guard = 0, from = 0; guard < 8; guard += 1) {
      TURN.lastIndex = from;
      const m = TURN.exec(text);
      if (!m) break;
      from = m.index + m[0].length;
      const before = text.slice(0, m.index).replace(/[,;.!? -]+$/, "");
      const items = before.split(/ ?(?:[,;\n+]|&(?!w\b)|\.(?!\d)|\?|\b(?:and|or|plus)\b(?! ?w\b)) ?/).map((one) => within(one)).filter((one): one is string => one !== undefined);
      const mind = /mind|thought/.test(m[0]) && !/never/.test(m[0]);
      const later = text.slice(from);
      if (items.length === 0) continue;
      if (/^(?:about|on) /.test(later)) {
        const named = later.replace(/^(?:about|on) (?:the |my |our )?/, "");
        const gone = take(named);
        if (gone) text = [...without(items, gone), `no ${bare(gone)}`].join("; ") + named.slice(gone.length).replace(/^ ?,/, ";");
        continue;
      }
      // Up to where they next say something new.
      const cut = /\bno $/.test(m[0]);
      const wanted = cut ? `no ${later}` : later.replace(LEAD, "");
      const lead = cut ? "" : later.slice(0, later.length - wanted.length);
      if (/^(?:also|add|adding|plus|and|throw in|another|include|more|one more)\b/.test(wanted) || /^[^.;\n]*\b(?:too|as well|also)\b/.test(wanted)) {
        text = `${before}; ${wanted.replace(/^(?:also|add|adding|plus|and|throw in|include) /, "")}`;
        continue;
      }
      if (REFUSES.test(wanted)) {
        // "Pepsi, Mug and Dew. Actually no Dew."
        const named = wanted.replace(REFUSES, "").replace(/^ (?:(?:want|need|send|bring|out|the|my|our|any|about) )*/, "").trim();
        const gone = take(named);
        // "Pepsi, actually no Dr Pepper": either not that one, or that one after all.
        if (gone && /^no\b/.test(wanted) && tools.names(gone) && !REFUSED.test(before) && without(items, gone).length === items.length && !items.some((one) => tools.spell(one).includes(tools.spell(nameOf(gone))))) {
          const [name, end] = [tools.spell(bare(gone)), named.slice(gone.length)];
          return { text, asks: { question: `Did you mean no ${name}, or ${name} instead?`, readings: [{ label: `No ${name}`, text: `${items.join("; ")}; no ${bare(gone)}${end}` }, { label: `${name} instead`, text: `just ${gone}${end}` }] } };
        }
        text = gone ? [...without(items, gone), `no ${bare(gone)}`].join("; ") + named.slice(gone.length) : `${before}; ${wanted}`;
        continue;
      }
      const only = /\b(?:just|only|strictly|instead)\b/;
      const start = wanted.replace(/^(?:(?:just|only|strictly|all|both)\b[, ]*)+(?:the |a )?/, "");
      const variant = start.match(/^(diet|regular|normal|zero)(?: ones?)?(?= *(?:$|[,.;!?\n]|only|instead|please|pls|for|thanks))/)?.[1];
      const amount = start.match(/^(?:(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve)(?! ?(?:oz|gal|liter|pack|pk|up\b))(?: (?:cases?|cs|boxe?s?|bags?|bibs?|tanks?|of (?:them|those|each)|each))*)(?= *(?:$|[,.;!?\n]|please|pls|instead|thanks|for|by))/)?.[0];
      if (amount) {
        text = `${before}${start.slice(amount.length).replace(/^ (?:instead|please|pls|thanks)\b/, "")}`;
        continue;
      }
      const got = variant ?? take(start);
      if (!got) continue;
      let rest = start.slice(got.length).replace(/^(?: ones?)?(?: (?:instead|only|please|pls|thanks|thank you|now|for all(?: of (?:it|them))?|for both|for everything))+/, "");
      const alone = mind || only.test(`${lead}${wanted.slice(0, wanted.length - start.length)}${start.slice(got.length, start.length - rest.length)}`);
      const all = /\b(?:all|both|everything)\b/.test(`${lead}${wanted.slice(0, wanted.length - start.length)}${start.slice(got.length, start.length - rest.length)}`);
      const maybe = /\b(?:maybe|think|thinking)\b/.test(lead) || /^ ?(?:maybe|not sure|idk)\b/.test(rest);
      rest = rest.replace(/^ ?(?:maybe|not sure|idk)+/, "");
      const last = items.at(-1)!;
      const others = items.slice(0, -1);
      const say = (these: string[], end = rest) => ({ text: `${these.join("; ")}${end}` });
      const label = (these: string[]) => list(these.map((one) => tools.spell(bare(one))));
      const either = (a: string[], b: string[], question: string, la = label(a), lb = label(b)) => ({
        text,
        asks: { question, readings: [{ label: la, text: say(a).text }, { label: lb, text: say(b).text }] },
      });
      if (REFUSED.test(before) && !alone) return { text };
      if (variant) {
        const name = nameOf(last).replace(/\b(?:diet|regular|normal|zero)\b ?/g, "").trim();
        text = say([...others, /diet|zero/.test(variant) ? `${variant} ${name}` : `${name} no diet`]).text;
        continue;
      }
      if (!tools.names(got) && isPack(got)) {
        const named = items.filter((one) => tools.names(one));
        if (named.length === 0) {
          text = say([got]).text;
          continue;
        }
        const as = (one: string) => (/^\d+ ?gal/.test(got) ? `${got} ${nameOf(one)}` : `${nameOf(one)} ${got}`);
        const packs = new Set(named.map((one) => (one.match(PACKED) ?? []).join(" ").replace(/s\b/g, "")).filter(Boolean));
        if (maybe) return either(named, named.map(as), `Did you mean ${tools.spell((named.at(-1)!.match(PACKED) ?? ["the first"]).join(" "))} or ${tools.spell(got)}?`);
        if (named.length > 1 && packs.size > 1 && !all) return either(named.map(as), [...named.slice(0, -1), as(named.at(-1)!)], `Did you mean ${tools.spell(got)} for all of it?`, `${tools.spell(got)} for all of it`, `Only the ${tools.spell(nameOf(named.at(-1)!))}`);
        text = say(named.map(as)).text;
        continue;
      }
      if (FLAVOR.test(got)) {
        // "Gatorade orange, actually cool blue": the brand stays.
        let found = -1;
        let made = "";
        for (let i = items.length - 1; i >= 0 && found < 0; i -= 1) {
          const words = nameOf(items[i]!).split(" ");
          for (let n = words.length; n > 0 && found < 0; n -= 1) {
            for (let k = 0; k + n <= words.length && found < 0; k += 1) {
              const brand = words.slice(k, k + n).join(" ");
              if (FLAVOR.test(brand) || /^(?:diet|zero)$/.test(brand) || got.includes(brand) || !tools.joins(brand, got)) continue;
              [found, made] = [i, `${brand} ${got}`];
            }
          }
        }
        if (found >= 0) {
          const next = items.map((one, i) => (i === found ? made : one));
          if (maybe) return either(items, next, `Did you mean ${label([items[found]!])} or ${label([made])}?`);
          text = say(alone && !all ? [made] : next).text;
          continue;
        }
      }
      const more = /^ ?(?:,|and|&|plus|\+)/.test(rest) && within(rest.split(/[.;\n]/)[0]!.replace(/^ ?(?:,|and|&|plus|\+) ?/, "")) !== undefined;
      if (maybe) return either(items, [got], `Did you mean ${label(items)} or ${label([got])}?`);
      if (items.length === 1 || alone || more) {
        // Only this now, so nothing "close" beside it.
        text = say([`just ${got}`]).text;
        continue;
      }
      const own = nameOf(got).split(" ").filter((w) => w.length > 2 || /\d|&/.test(w));
      const same = items.map((one) => nameOf(one).split(" ").some((w) => own.includes(w))).lastIndexOf(true);
      if (same >= 0) {
        text = say(items.map((one, i) => (i === same ? got : one))).text;
        continue;
      }
      return either([`just ${got}`], [...others, got], `Did you mean only ${label([got])}, or ${label([...others, got])}?`, `Only ${label([got])}`);
    }
    return { text };
  }

  /** "No Pepsi including Diet Pepsi" says no to both. */
  function includes(text: string): string {
    const more = /\b(no|not|without|skip|except|dont want|dont need|minus|hold) ([^;.!?\n()]*?),? ?\(?\b(?:(?:and )?(?:that )?(?:including|includes?|incl\b\.?|inclusive of)|as well as|and not even|not even|plus(?= (?:the|any)\b)|or any|and any)(?: of)? (?:(?:the|any|all|also|no) )*(?=(\S.*))/g;
    let left = text;
    for (let guard = 0; guard < 4; guard += 1) {
      const next = left.replace(more, (whole, no: string, first: string, rest: string) => {
        if (!tools.names(first) && !tools.kind(first)) return whole;
        const what = take(rest);
        // "No Dew, please include ice" asks for the ice.
        if (!what || /[,;] ?(?:and |also |but |you can |can you |could you )*$/.test(whole.replace(/\b(?:include)\b.*$/, "")) && /\binclude\b/.test(whole)) return whole;
        return `${no} ${first.replace(/[, ]+$/, "")} or `;
      });
      if (next === left) break;
      left = next;
    }
    return left;
  }

  /** "No cans of Pepsi or Dr Pepper" is about the cans of both. "Bottles only" after it says how both should come. */
  const formOf = (text: string) =>
    text.replace(/\bno (cans|bottles|syrups?|bibs?) of ([^,;.!?\n]+?)(?:[,;.] ?(?:just |only )?(cans|bottles|syrups?|bibs?)(?: only| please| instead)*)?(?= *(?:$|[,;.!?\n]))/g, (whole, out: string, these: string, wanted: string | undefined) => {
      const each = these.split(/ (?:or|and) /).map((one) => bare(one.trim()));
      if (!each.every((one) => tools.kind(one) === "drink")) return whole;
      return wanted && wanted !== out ? each.map((one) => `${one} ${wanted}`).join("; ") : `no ${each.map((one) => `${one} ${out}`).join(" or ")}`;
    });

  /** "Got Pepsi already, just need Dew", "stop the Dew, start Mug". */
  const enough = (text: string) =>
    text
      .replace(/(^|[,;.!?\n] ?)(?:(?:i|we|they) )?(?:still )?(?:got|have|has) ([^,;.!?\n]+?) already\b[,;.!]? ?(?:and |so |but )*(?=(\S.*))/g, (whole, head: string, what: string, rest: string) => (tools.drinks(what) && tools.names(rest) ? `${head}no ${bare(what)}; ` : whole))
      .replace(/(^|[,;.!?\n] ?|\band )(?:please )?stop (?:the |all |with the )?([^,;.!?\n]+?)(?=$|[,;.!?\n]| and )/g, (whole, head: string, what: string) => (tools.drinks(what) && tools.names(what) ? `${head}no ${bare(what)}` : whole));

  /** Where a buyer keeps it. */
  const AT_HOME = /^(?:[a-z\d&]+ ){1,4}(?:in|at|on|behind) (?:the|our|my) /;

  /** "We have no Pepsi left, need 2 cases": they ran out, so Pepsi is what they need. */
  function ranOut(text: string): string {
    const had = text.match(/^((?:.*[;.,!?\n] ?)?)(?:(?:so |but |sorry |uh oh )*(?:i|we|the store|our store|the shop|our shop) )?(?:(?:have|has|got|have got|had) (?:no|zero)(?: more)?|(?:dont|do not) have(?: any)?(?: more)?|(?:are |were |is |am )?(?:all |almost |completely |running )?(?:out of|outta)|ran out of|running (?:low|out) (?:on|of)|low on) (?:the |our )?(?=(\S.*))/s);
    // "No more Pepsi, need 2 cases", said first, or "no more Pepsi in the cooler, send 2".
    const none = had ? null : text.match(/^((?:.*[;.,!?\n] ?)?)(?:(?:so|but|sorry|ok|okay|theres|there is|uh oh)[, ]+)*no more (?:of )?(?:the |our )?(?=(\S.*))/s);
    // On its own, where it's kept says no more than "no more Pepsi" does.
    const alone = none?.[2]!.match(/^([a-z\d&]+(?: [a-z\d&]+){0,3}?) (?:in|at|on|behind) (?:the|our|my) (?:[a-z]+ )?(?:cooler|fridge|freezer|shelf|bar|counter|chiller|back|stockroom)(?=[.! ]*$|([,;.!?\n].*))/s);
    if (alone && tools.drinks(alone[1]!) && (!alone[2] || tools.names(alone[2]))) return text.replace(none![2]!, `${alone[1]!}${alone[2] ?? ""}`);
    const m = had ?? (none && (none[1] === "" || AT_HOME.test(none[2]!)) ? none : null);
    if (!m) return text;
    const what = take(m[2]!.trim());
    if (!what || !tools.names(what)) return text;
    const rest = m[2]!.slice(what.length).match(/^(?: (?:left|at all|on hand|in stock|(?:in|at|on|behind) (?:the|our|my) (?:(?:back|front|walk[ -]?in|beer|drinks?|soda) )?[a-z]+(?:[ -]in)?|here|now|right now|today|again|anymore|already))*(?: ?[,;.!?\n]+ ?(?:and |so |but )*| (?:and|so|but) | (?=(?:please|pls|need|send|bring|can|could|i|we) ))(?=(.*))/s);
    if (!rest || !/^(?:(?:please|pls) )?(?:i|we|need|send|can|could|bring|get|give|deliver|order|want|would|how|when)\b/.test(rest[1]!) || tools.names(rest[1]!)) return text;
    const name = bare(what);
    const amount = rest[1]!.match(/\b(?:(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|twelve|a|an|a few|a couple(?: of)?|some|more|another|\d+ more) )+(?:(?:more )?(?:cases?|cs|boxe?s?|bags?|bibs?|cans?|bottles?)\b)?/);
    if (!amount) return `${m[1]}${name}; ${rest[1]}`;
    const at = amount.index! + amount[0].trimEnd().length;
    return `${m[1]}${rest[1]!.slice(0, at)} ${name}${rest[1]!.slice(at)}`;
  }

  /** What stands between two things in a list. */
  const JOINS = /( *(?:[,;\n+]|\.(?!\d)|[!?]| - |(?<=[a-z\d]{2}) ?\/ ?(?=[a-z]{2})|&(?! ?w\b)|\b(?:and|or|nor|plus)\b(?! ?w\b)) *)+/;
  const SPLIT = new RegExp(`(${JOINS.source.replace("(", "(?:")})`);
  const LIST_MARK = /[,;\n+()[\]]|\.(?!\d)|&(?! ?w\b)|\b(?:and|or|plus)\b(?! ?w\b)/;
  /** Said after a drink, and no part of its name: "skip Pepsi this order". */
  const WHEN = / (?:for (?:me|us|now)|(?:(?:on|in|from|for) )?(?:this|the|my|our|next) (?:time|week|month|order|round|delivery)|(?:for |on |by )?(?:today|tomorrow|tonight|(?:mon|tues|wednes|thurs|fri|satur|sun)day)|anymore|any more|at all|though)$/;
  /** These start on what they do want. */
  const WANTED = /^(?:(?:also|then|so|but|and|now|ok|okay|yes|yeah) )*(?:just|only|quote|price|pricing|start|all|send|give|get|gimme|bring|add|includ(?:e|ing)|throw in|want|need|like|order|buy|make|do|keep|use|try|i|we|ill|well|id|wed|lets|can|could|would|will|what|whats|how|when|where|is|are|instead|yes|yeah|also|still|more|extra|another|other|rest|everything|some|one|two|three|four|five|six|seven|eight|nine|ten|twelve|a (?:case|box|few|couple|bag|tank)|\d+(?! ?-?(?:oz|up\b|pk|packs?|gal|lit|ounce|ct)))\b/;
  /** "Pepsi 3" and "Dew 4 cases" say how many, and nobody does of what they turn down. */
  const MANY = /^.*[a-z] (?:x ?)?(?:[1-9]\d* ?(?:cases?|cs|boxe?s?|bx|bags?|each|ea|units?)|(?!(?:12|20|24)\b)[1-9]\d*)(?: (?:please|pls|now|today|asap))*$/;
  const wants = (said: string, mark = "") => WANTED.test(said) || (MANY.test(said) && !/\bn?or\b|\//.test(mark));
  const SETTLED = /^but (?!no\b|not\b)|\b(?:yes|only|instead|also|too|as well|(?:is|are) (?:fine|ok|okay|good|great))$/;
  const NOES = /\b(no|not|without|skip|omit|avoid|nix|ditch|sans|minus|hold|leave (?:out|off)|exclud(?:e|ing)|(?:dont|do not) (?:want|need|send|bring|include|add)) (?:(?:the|any|more|our|my|a|an|of|even|in) )*(?!(?:only|just|sure|too|for|to|on|until|before|than|be|that|if)\b)/g;

  /** Only a way of coming: "cans", "20 oz". "Diet" is a sort of drink. */
  const pack = (text: string) => tools.kind(text) === "form" && !/\b(?:diet|zero|sugar|regular|normal|soda|pop)\b/.test(text);

  const STARTS_NO = new RegExp(`^(?:but |and |also )*${NOES.source}`);

  /**
   * Where a "no" ends. "No cans, Pepsi and Dew" says how it shouldn't come, so the drinks after the comma are wanted, and
   * "(no diet)" ends at its bracket. "No Pepsi, Dew or Mug" is one list. "No Pepsi, Mug" may be either, so the page asks,
   * and `as` is what they answer.
   */
  function closes(typed: string, as?: "wanted" | "out"): { text: string; asks?: Reworded["asks"] } {
    const text = typed
      // "Dr Pepper (not diet) and 7UP". What the bracket turns down is about the drink before it: "no Pepsi cans".
      .replace(/ ?[([] ?((?:no|not|without|except|minus|hold|skip|but no|but not) [^()[\]]*)[)\]] *(?:(?:,|;|&(?! ?w\b)|\+|\band\b(?! ?w\b)|\bplus\b) *)*/g, (_, inside: string, at: number, all: string) => {
        const host = within(all.slice(0, at).split(LIST_MARK).at(-1)!);
        const said = inside.trim();
        const what = said.replace(/^(?:but )?(?:no|not|without|except|minus|hold|skip) (?:the |any |in )?/, "");
        const own = host && tools.kind(host) === "drink" && what.split(/ ?(?:,|\/|&|\b(?:or|and|nor)\b) ?/).every((one) => tools.kind(one) === "form" && !/\b(?:diet|zero|regular|sugar)\b/.test(one));
        // "Pepsi, Dr Pepper and Dew (no cans)": it ends the list, so it's for all of it.
        const last = /^(?:no|without) /.test(said) && all.slice(at).endsWith(`${inside}${all.at(-1)}`) && all.slice(0, at).split(LIST_MARK).filter((one) => tools.names(one)).length > 1 && !/\b(?:cans?|bottles?|oz|syrups?|bibs?|bag|fountain|no|not|without|except)\b/.test(all.slice(0, at));
        return `${at > 0 ? ", " : ""}${own && !last ? `no ${what.split(/ ?(?:,|\/|&|\b(?:or|and|nor)\b) ?/).map((one) => `${nameOf(host)} ${one}`).join(" or ")}` : said}; `;
      })
      .replace(/ ?- ?((?:no|not) [^-;,.\n]+?) ?- ?(?=[a-z\d])/g, ", $1; ")
      .replace(/[; ]+$/, "");
    const bits = text.split(SPLIT);
    const asked: { from: number; to: number; names: string[] }[] = [];
    let flavor = false;
    for (let i = 0; i < bits.length; i += 2) {
      const last = [...bits[i]!.matchAll(NOES)].at(-1);
      if (!last) continue;
      const what = bits[i]!.slice(last.index + last[0].length).replace(WHEN, "");
      const kind = tools.kind(what);
      if (!kind || WANTED.test(what)) continue;
      const host = bits[i]!.slice(0, last.index);
      // "Gatorade no orange" and "Pepsi no cans" are about the drink before them.
      const attached = kind !== "drink" && tools.names(host) ? true : kind === "drink" && tools.kind(host.trim()) === "sort";
      let or = false;
      for (let j = i; j + 2 < bits.length; ) {
        const mark = bits[j + 1]!;
        const next = bits[j + 2]!.trim();
        if (/[;.!?\n]/.test(mark) || !next) break;
        const comma = /,| - /.test(mark);
        // "No Pepsi, no Mug": the next one says its own "no".
        if (STARTS_NO.test(next)) break;
        const joined = /\b(?:or|nor)\b|\//.test(mark);
        const end = () => {
          bits[j + 1] = "; ";
        };
        if (joined) {
          or = true;
          j += 2;
          continue;
        }
        // "Gatorade minus Zero and orange", "soda without diet and Mug": both halves are out, whichever sort of thing each one is.
        const halves = attached && tools.kind(next) !== kind && tools.kind(next) !== undefined && !pack(what) && !pack(next);
        const named = halves && tools.kind(next) === "drink" && tools.names(host) && tools.kind(host.trim().replace(WHEN, "")) === "drink" && !tools.joins(host.trim(), next);
        if (wants(next, mark) || SETTLED.test(next) || (comma && /\bplus\b/.test(mark)) || (attached && !halves && tools.kind(next) !== kind) || (last[1] === "not" && i > 0 && comma && /\band\b/.test(mark))) {
          end();
          break;
        }
        // "Pepsi & no Mug & Dew", "Pepsi + no Mug + Dew": one sign all through, so each one is its own.
        if (i > 0 && j === i && /[&+]/.test(mark) && (/\+/.test(mark) || bits[i - 1]!.trim() === mark.trim())) {
          end();
          break;
        }
        // "Pepsi, not diet and Mug" may well be Pepsi and Mug.
        if (halves && !named && !comma) {
          bits[j + 1] = " or ";
          j += 2;
          continue;
        }
        if (halves) {
          asked.push({ from: j + 1, to: j + 2, names: [next.replace(WHEN, "")] });
          i = j;
          break;
        }
        const then = tools.kind(next);
        // The rest of the list, as far as it goes on naming drinks.
        const more: number[] = [];
        let ors = false;
        let settled = false;
        let after = "";
        for (let k = j; k + 2 < bits.length; k += 2) {
          const [m, n] = [bits[k + 1]!, bits[k + 2]!.trim()];
          if (k > j && wants(n, m) && !/\band\b/.test(m)) after = n;
          if (/[;.!?\n]/.test(m) || (k > j && (wants(n, m) || new RegExp(NOES.source).test(n)))) break;
          // "No Pepsi - Dew and Mug only".
          if (SETTLED.test(n) && !ors) settled = true;
          if (settled || !tools.kind(n)) break;
          more.push(k + 2);
          if (/\b(?:or|nor)\b|\//.test(m)) ors = true;
        }
        if (settled && comma) {
          end();
          break;
        }
        if (!then) {
          if (comma && !ors) end();
          break;
        }
        // How it comes, then drinks: another kind of word, so the "no" is over. "No diet, Pepsi" may be two things to leave out.
        const before = i > 1 ? bare(bits[i - 2]!.trim()) : "";
        if (kind === "form" && then !== "form" && comma && (pack(what) || more.length > 1 || /\b(?:regular|normal)\b/.test(next) || (tools.kind(before) === "drink" && !tools.joins(before, next)))) {
          end();
          break;
        }
        if (comma && !ors && kind !== then && pack(next)) {
          end();
          break;
        }
        if (ors) {
          for (const k of more) if (/\b(?:or|nor)\b|\//.test(bits.slice(k - 1).join("")) || k === more.at(-1)) bits[k - 1] = " or ";
          or = true;
          j = more.at(-1)!;
          continue;
        }
        // "No Pepsi and Mug", "without Pepsi, Dew and Mug": one list.
        const listed = i > 1 && kind === "form" && then === "drink" && tools.kind(bits[i - 2]!.trim()) === "drink";
        if (!comma && !or && !listed && !(pack(what) && then !== "form")) {
          if (then !== kind) bits[j + 1] = " or ";
          j += 2;
          continue;
        }
        // "Skip ice, water and tea, give me Pepsi": what they do want starts at "give".
        if (comma && after && tools.names(after)) {
          for (const k of more) bits[k - 1] = " or ";
          bits[more.at(-1)! + 1] = "; ";
          break;
        }
        // "Not Coke, Pepsi" is a choice between two companies.
        if (comma && more.length === 1 && tools.theirs(what) !== tools.theirs(next)) {
          end();
          break;
        }
        // "Minus the lemonade, same order: Pepsi, Dr Pepper, lemonade": the list is the order it comes off.
        if (comma && more.some((k) => bare(bits[k]!.trim()) === bare(what.trim()))) {
          end();
          break;
        }
        // "Pepsi, no Mug, Dr Pepper": they're in the middle of an order, so the one drink after the "no" goes on with it.
        if (comma && more.length === 1 && then === "drink" && i > 1 && tools.kind(before) === "drink" && !new RegExp(NOES.source, "i").test(bits.slice(0, i - 1).join("")) && !/^ *no\b/i.test(bits[0]!)) {
          end();
          break;
        }
        flavor = then === "flavor" && more.length === 1 && i > 1;
        asked.push({ from: j + 1, to: more.at(-1) ?? j + 2, names: more.map((k) => bits[k]!.trim().replace(WHEN, "")) });
        i = (more.at(-1) ?? j + 2) - 2;
        break;
      }
    }
    if (asked.length === 0) return { text: bits.join("") };
    if (as) {
      for (const { from, to } of asked) {
        if (as === "wanted") bits[from] = "; ";
        else for (let k = from; k < to; k += 2) bits[k] = " or ";
      }
      return { text: bits.join("") };
    }
    const names = [...new Set(asked.flatMap((a) => a.names))].map((name) => tools.spell(bare(name).replace(/^(?:yes|yeah|ok) /, "")));
    return {
      text: bits.join(""),
      asks: { ...(flavor ? { flavor } : {}), question: `Did you want ${list(names)}?`, readings: [{ label: `Yes, ${list(names)}`, text: closes(typed, "wanted").text }, { label: `No ${list(names, "or")}`, text: closes(typed, "out").text }] },
    };
  }

  /** "Pepsi cans, bottles only" asks for both and neither. */
  function clashes(text: string): Reworded["asks"] {
    const parts = text.split(/[,;:\n.](?!\d)| - |\bbut\b/).map((part) => part.trim());
    const at = parts.findIndex((part, i) => i > 0 && ONLY_PACK.test(part));
    if (at < 0 || REFUSED.test(text)) return undefined;
    const form = (part: string) => (/\b(?:syrups?|bibs?|fountain|bag in box)\b/.test(part) ? "syrup" : /\b(?:cans?|12 ?oz)\b/.test(part) ? "cans" : /\b(?:bottles?|btls?|20 ?oz)\b/.test(part) ? "bottles" : undefined);
    const wanted = form(parts[at]!)!;
    const items = parts.slice(0, at).flatMap((part) => part.split(/ ?(?:&|\band\b)(?! ?w\b) ?/)).map(within).filter((one): one is string => one !== undefined && tools.names(one));
    const [was, ...others] = [...new Set(items.map(form).filter((one) => one !== undefined && one !== wanted))];
    if (!was || others.length > 0) return undefined;
    const as = (pack: string) => ({ label: `${pack[0]!.toUpperCase()}${pack.slice(1)}`, text: items.map((one) => `${nameOf(one)} ${pack}`).join("; ") });
    return { question: `Did you mean ${was} or ${wanted}?`, readings: [as(was), as(wanted)] };
  }

  /** Another diet or zero drink in the same order, so a "no" can't be on all of them: "Diet Dr Pepper, no diet or zero Pepsi". */
  const wantsDiet = (rest: string) => /\b(?:diet|zero|sugar[ -]?free)\b/.test(rest);
  /** "No diet or zero Pepsi" is no to every diet and zero drink, not only to Diet Pepsi. */
  const everyDiet = (text: string) =>
    text.replace(/\b(no|not|without|except|minus|skip|dont want|dont need) (?:any |the )?(?:diet|zero(?:[ -]sugar)?|sugar[ -]?free)(?:(?: ?[,/&] ?| )(?:or |and |nor )?(?:no )?(?:diet|zero(?:[ -]sugar)?|sugar[ -]?free)\b)+ (?!(?:or|and|nor|regular|normal)\b)(?=(\S.*))/g, (whole, no: string, rest: string, at: number, all: string) => {
      // "No diet or zero Pepsi or Dew" may turn down the Dew too.
      const what = take(rest)?.split(/ (?=(?:or|and|nor) )/)[0];
      return what && tools.names(what) && !wantsDiet(all.slice(0, at)) && !wantsDiet(rest) ? `${no} diet\0${what}\0` : whole;
    }).replace(/\0([^\0]*)\0\1/g, "");

  /** "No diet or regular Dr Pepper" is no Dr Pepper at all, and none of the diet ones, whichever way round it comes. */
  function eitherKind(typed: string): string {
    // "No Diet Dr Pepper, regular is fine" is regular Dr Pepper.
    const text = typed.replace(/\bno (diet|regular) ([a-z&\d][a-z&\d ]*?)[,;.] ?(?:just |only |the |but )*(regular|diet)(?: ones?)?(?: (?:is|are) (?:fine|ok|okay|good|great)| only| please| instead)*(?= *(?:$|[,;.\n]))/g, (whole, a: string, x: string, b: string) => (a !== b && tools.drinks(x) ? (b === "diet" ? `diet ${x}` : `${x} no diet`) : whole));
    const less = "diet|zero|sugar ?free";
    const full = "regular|normal|original|classic";
    const kind = `(?:${less}|${full})`;
    const both = (a: string, b: string) => new RegExp(`^(?:${less})$`).test(a) !== new RegExp(`^(?:${less})$`).test(b);
    // "No Diet Dr Pepper, regular Dr Pepper" may well want the regular, so a bare comma isn't an "or".
    const or = "(?: ?, ?(?:(?:or|nor|and) (?:no )?|no )| or (?:any )?| nor | and | ?/ ?| ?& ?)";
    return text
      .replace(new RegExp(`\\b(no|not|without|except|minus|skip|dont want|dont need) ((?:any |the )?)(${kind})( [a-z&\\d][a-z&\\d ]*?)?${or}(${kind}) (?=(\\S.*))`, "g"), (whole, no: string, any: string, a: string, x: string | undefined, b: string, later: string, at: number, all: string) => {
        const what = take(later);
        const every = !x && !wantsDiet(all.slice(0, at)) && !wantsDiet(later);
        return what && both(a, b) && (!x || nameOf(x.trim()) === nameOf(what)) ? `${no} ${any}${every ? "diet or " : ""}` : whole;
      })
      .replace(new RegExp(`\\b(no|not|without|except|minus|skip|dont want|dont need) ((?:any |the )?)([a-z&\\d][a-z&\\d ]*?),? (${kind})${or}(${kind})(?= *(?:$|[,.;!?\\n]|please|pls|just|only|but))`, "g"), (whole, no: string, any: string, x: string, a: string, b: string) => (tools.drinks(x) && both(a, b) ? `${no} ${any}${x}` : whole));
  }

  /** "6 valve fountain Pepsi and Dew syrup": the valves are the machine's, and what runs through it is syrup. */
  function machines(text: string): string {
    const parts = /\b(?:valves?|heads?|spouts?|nozzles?|spigots?|buttons?|drop[ -]?ins?|built[ -]?ins?|towers?|counter ?tops?|under[ -]?counters?|guns?)\b/.test(text);
    // "Fountain order: Pepsi 3, Dew 2", "switching our bar gun from Coke to Pepsi".
    const headed = text.replace(/^((?:(?:our|my|the|new|weekly|monthly) )*(?:fountain|syrups?|bibs?)(?: (?:order|list|refill|reorder))? ?)[:\n-] ?(?=(.*))/, (whole, _: string, first: string) => (/^(?:0|no|none|zero)\b/.test(first) || !tools.names(first) ? whole : "for the fountain ")).replace(/\bswitch(?:ing|ed)? (?:over )?(?:the |our |my )?(?:(?:new |old )?(?:soda |bar |drink |beverage )?(?:fountain|guns?|machines?|dispensers?|tower) )(?:over )?from (?:coke|coca cola)(?: products)? (?:over )?to /, "for the fountain need ");
    if (headed !== text) return machines(headed);
    // One old order is called that.
    if ((!parts && !IN_FOUNTAIN.test(text)) || /\bfruit punch for the fountain\b/.test(text)) return text;
    if (/\b(?:leak\w*|broken?|broke|clog\w*|fix\w*|repair\w*|replac\w*|stuck|not work\w*|wont|stopped|parts?|clean\w*|service|serviced|install\w*|rent\w*|lease|lettuce|foam\w*|flat|no longer|cans?|bottles?|btls?)\b/.test(text)) return text;
    const left = text.replace(MACHINE, " fountain ").replace(/\b(?:the |our |my |a |an )?fountain (?:s )?(?:fountain ?)+/g, "fountain ").replace(/ +/g, " ").trim();
    const asked = left.replace(/\b(?:(?:soda|drink) )?fountains?\b/g, " ");
    // On its own, "6 valve fountain" is asking what goes in it.
    if (!tools.names(asked) && !/\b(?:syrups?|bibs?|bag in box|sodas?|drinks?|flavou?rs?|boxes)\b/.test(asked)) return /\d|\b(?:one|two|three|four|five|six|eight|ten|twelve)\b/.test(text) && /\b(?:valve|head|spout|button|nozzle)/.test(text) ? "fountain syrup" : text;
    const each = left
      .replace(new RegExp(` ?${IN_FOUNTAIN.source}| ?\\bfountains?\\b`, "g"), " ")
      .replace(/ +/g, " ")
      .replace(/ (?=[,;.!?])/g, "")
      .trim()
      .split(/( ?(?:[,;/+\n]|&|\.(?!\d)|[?!]|\b(?:and|or|plus)\b(?! ?w\b)) ?)/);
    let poured = 0;
    const said = each.map((part, i) => {
      // Said alone at the fountain, "diet" is the base with no sugar in it.
      if (i % 2 === 0 && /^ ?(?:\d+ )?diet(?: (?:cola|soda))?(?: syrup)? ?$/.test(part) && each.length > 1) return "sugar free cola base";
      const run = i % 2 === 0 && !SYRUP.test(part) ? within(part) : undefined;
      if (!run || !tools.names(run) || /\b(?:co ?2|ice|water|tanks?|cups?|base|no|not|but|without|except)\b/.test(part)) return part;
      poured += 1;
      const at = part.indexOf(run) + run.length;
      return `${part.slice(0, at)} syrup${part.slice(at)}`;
    });
    if (poured === 0) return parts ? left : text;
    // "Syrup for our fountain, Dr Pepper and Mug": the first only says what the others are.
    return said.map((part, i) => (i % 2 === 0 && SYRUP.test(part) && !tools.names(part) ? "need" : part)).join("");
  }

  /** "pepsi diet pepsi dew" is three drinks. */
  const cutApart = (text: string) => (/\b(?:diet|zero)\b/.test(text) ? (tools.apart(text)?.join(", ") ?? text) : text);

  /** "No Pepsi or Mug on this order", "this time no ice": when they don't want it changes nothing. */
  const NOW = "(?:for now|right now|today|this time(?: around)?|(?:(?:on|in|for|from|with) )?(?:this|my|our) (?:time|week|month|order|round|delivery)|(?:on|in|for|from|with) the (?:order|delivery))";
  const FIRST = new RegExp(`(^|[,;.!?\\n] ?)${NOW},? (?=(?:no|not|without|skip|hold|leave out|dont (?:need|want))\\b)`, "g");
  const LAST = new RegExp(`((?:^|[,;.!?\\n(] ?|\\b(?:but|and|with|so|please|pls) )(?:no|without|skip|hold|leave out|dont (?:need|want)) )([^;.!?\\n()]+?),? ${NOW}(?= *(?:$|[,;.!?\\n)]|(?:please|pls|plz|thanks|thank you)\\b))`, "g");
  const anytime = (text: string) => text.replace(FIRST, "$1").replace(LAST, (whole, no: string, what: string) => (tools.names(what) && !/\b(?:need|want|send|get|give|add|bring|but|only|just)\b/.test(what) ? `${no}${what}` : whole));

  return Object.assign(reword, { keepsBrand: (typed: string) => { const text = spelledOut(typed); const said = keepsBrand(text); return said === text ? typed : said; } });

  /** "Pepsi by the case", "Pepsi case price" and "case of Pepsi" ask what "a case of Pepsi" does, for each drink in the sentence. */
  function byTheCase(text: string): string {
    return text.replace(/[^;.\n]+/g, (clause) => {
      const said = CASE.exec(clause);
      if (!said || !tools.names(clause)) return clause;
      const rest = `${clause.slice(0, said.index)} ${clause.slice(said.index + said[0].length)}`.replace(/ +(?=[ ,!?]|$)/g, "").replace(/^ +/, "");
      const lead = /^ */.exec(clause)![0];
      if (rest.split(/, ?| (?:and|or|&) /).filter((one) => tools.names(one)).length < 2) return `${lead}${/ of\b| case$/.test(said[0]) && said.index < 2 ? `1 case of ${rest}` : `${clause.slice(0, said.index)} 1 case ${clause.slice(said.index + said[0].length)}`.replace(/  +/g, " ").replace(/ +(?=[,!?]|$)/g, "").trim()}`;
      // "Mug syrup, Pepsi by the case": the syrup isn't.
      const at = /\b(?:syrups?|bibs?|bag in box|fountain|co ?2|ice)\b/.test(rest) ? Math.max(rest.lastIndexOf(", ") + 2, rest.lastIndexOf(" and ") + 5, 0) : 0;
      return `${lead}${rest.slice(0, at < 6 && !/, | and /.test(rest) ? 0 : at)}1 case of ${rest.slice(at < 6 && !/, | and /.test(rest) ? 0 : at)}`;
    });
  }

  function reword(typed: string): Reworded {
    let who = false;
    // "Hi Joe," goes whole, and "hi eggs, Pepsi" doesn't.
    const greeted = spelledOut(typed).replace(CALLS, (whole, name: string) => (tools.kind(name) || tools.names(name) || tools.goods(name) || FILLS.test(name) ? whole : ""));
    // "Thanks, Joe" is signed, and "thanks, eggs too" isn't.
    const signed = greeted.replace(SIGNED, (whole, thanks: string, name: string) => (tools.kind(name) || tools.names(name) || tools.goods(name) || FILLS.test(name) || /\b(?:again|much|lot|advance|all|only|too|also|asap|today|tomorrow|bye|later)\b/.test(name) ? whole : thanks));
    const start = byTheCase(ranOut(anytime(politely(early(signed))))).replace(/ ex\.? (?=(.+))/g, (whole, rest: string) => ((name) => (name && tools.names(name) ? " except " : whole))(take(rest)))
      .replace(/(^|[,;.!\n] ?)((?:the |any )?[^,;.!?\n]+)\? *(?:(?:hard |big )?(?:pass|no|nah|nope)|not (?:today|now|this (?:time|week|month))|skip(?: it| that)?|no way)(?: thanks| thank you)?(?= *(?:$|[,;.!?\n]))[,;.!? ]*/g, (whole, head: string, what: string) => (tools.drinks(what) ? `${head}no ${bare(what)}; ` : whole))
      // "Dew sucks, Pepsi please".
      .replace(/(^|[,;.!\n] ?)((?:the )?[^,;.!?\n]+?) (?:sucks?|stinks|(?:is|tastes) (?:gross|nasty|terrible|awful|the worst))(?= *(?:$|[,;.!?\n]))[,;.!? ]*/g, (whole, head: string, what: string) => (tools.drinks(what) ? `${head}no ${bare(what)}; ` : whole))
      .replace(/\bnot (?:looking for|interested in|after) (?:any )?(?=(.+))/g, (whole, rest: string) => (take(rest) ? "no " : whole))
      // "Dr Pepper is fine but Pepsi is out of the question" turns down the Pepsi, and nothing said before the "but".
      .replace(NOT_IT, (whole, head: string, all: string) => {
        const [, before = "", what = all] = TURNS_TO.exec(all) ?? AND_THEN.exec(all) ?? /^(.*\d.*?) and ((?:the )?[^\d]+)$/.exec(all) ?? [];
        // "Pepsi and Mug is off the table" may be about one or both, so that isn't read at all.
        if (/ (?:and|&) /.test(what) && /^ (?:is|was|isnt|doesnt|can wait)\b/.test(whole.slice(head.length + all.length))) return whole;
        const drink = what.replace(/^(?:(?:actually|honestly|sorry|also|any|unfortunately|well|but|and|i think|i guess|the) )+/, "");
        return tools.drinks(drink) ? `${head}${before ? `${before}; ` : ""}no ${bare(drink).replace(/ (?:and|&) /g, " or ")}; ` : whole;
      })
      .replace(/(\bno [^;]+; [^;]+?) instead(?= *(?:$|[.!]))/g, "$1")
      // "Pepsi won't work, Dr Pepper will".
      .replace(/(; )([^,;.!?\n]{2,40}?) (?:will|would|does)(?: work| do| be (?:ok|okay|fine|good|great))?(?: instead| though)?(?= *(?:$|[,;.!?\n]))/g, (whole, head: string, what: string) => (tools.drinks(what) ? `${head}${what}` : whole))
      // "No Pepsi bottles; cans are fine" is about the Pepsi both times.
      .replace(/\bno ([^,;.!?\n]+?) (cans|bottles|syrup|(?:12|20) ?oz(?: cans| bottles)?); (?:so )?(?:the |just |only )?(cans|bottles|syrup|(?:12|20) ?oz(?: cans| bottles)?)(?: (?:is|are))?(?: (?:ok|okay|fine|good|great|only|instead))?(?= *$)/g, (whole, what: string, no: string, yes: string) => (tools.names(what) && tools.drinks(what) ? `no ${what} ${no}; just ${what} ${yes}` : whole))
      // "Pepsi is the one I don't want", "Pepsi isn't what I need", "Pepsi and Dew didn't sell".
      .replace(LATER, (whole, head: string, what: string) => (tools.drinks(what) ? `${head}no ${bare(what).replace(/ (?:and|&) /g, " or ")}; ` : whole))
      // "Pepsi (skip), Dew, Mug" turns down the one it stands beside.
      .replace(/(^|[,;.!?\n] ?)([^,;.!?\n()]+?) ?\((?:skip|no|none|nope|cancel(?:led)?|out|remove|omit|drop|pass|zero|x|hold(?: off)?|not (?:this (?:time|week)|needed|now|today)|dont (?:need|want|send))(?: (?:it|this|that|one|thanks|please))*\)[,;. ]*/g, (whole, head: string, what: string) => (tools.drinks(what) ? `${head}no ${bare(what)}; ` : whole))
      // "Pepsi + Dew - Mug" is adding up.
      .replace(/^([^,;.!?\n]+ \+ [^,;.!?\n]+?) - ([^,;.!?\n+-]+?)(?= *(?:$|[,;.!?\n+-]| (?:for|by|on|to|this|next|today|tomorrow|now)\b))/g, (whole, sum: string, what: string) => (tools.drinks(what) && !/^\d+ (?!up\b)/.test(what) ? `${sum}, no ${bare(what).replace(/ (?:and|&) /g, " or ")};` : whole))
      // "Don't deliver any Mug" is a no. "Don't deliver the Mug before 9" isn't.
      .replace(/\b(?:dont|do not) (?:deliver|ship) (?:us |me )?(?:any (?:more )?|more |the |our |my )*(?=(.+))/g, (whole, rest: string) => ((what) => (what && (/\b(?:any|more)\b/.test(whole) || rest.length > what.length) && !/^ (?:until|till?|before|after|on|at|to|in|by|yet|now|today|tonight|tomorrow|this|next|if|when|without|early|late)\b/.test(rest.slice(what.length)) ? "no " : whole))(take(rest)));
    const turned = corrects(includes(enough(formOf(packFirst(keepsBrand(takenBack(headed(sharesBrand(PLAINLY.reduce((left, [said, plain]) => left.replace(said, plain), everyDiet(start)))))))))));
    const asks = turned.asks ?? clashes(turned.text);
    if (asks) return { text: typed, change: false, who, asks };
    let text = machines(cutApart(turned.text))
      .replace(/\breplacement (?=(?:co ?2|tanks?|cylinders?)\b)/g, "new ")
      .replace(/\b((?:co ?2|tanks?|cylinders?)) replacements?\b/g, "$1 refill")
      .replace(/ ?(?:,|\bso\b|\bcause\b|\bbecause\b|\bsince\b)? ?\b(?:(?:our|my|the|we|were|we are|im|i am) )*(?:(?:restaurant|store|shop|bar|cafe|kitchen|fountain|machine|truck|place|business|taps?) (?:is |are |was |will be )?)?(?:closed|shut|shut down|down|dead|stuck|(?:cant|cannot|can not) (?:open|run|serve|pour|do (?:business|anything)))(?: (?:up|down))? without (?:it|them|one|any)\b/g, "")
      .replace(/\b(?:in (?:the )?place of|in lieu of|to replace|replacing|as a replacement for)\b/g, "instead of")
      .replace(/\bstrictly (?=no\b)/g, "")
      .replace(/\bstrictly\b(?! not\b)/g, "only")
      .replace(/\bneither\b(?=.* nor )/g, "no")
      .replace(/\bnor\b/g, "or")
      .replace(/^[\s\S]*$/, eitherKind)
      .replace(/\b(?:taya|walang|wala|sin) (?=(.+))/g, (whole, rest: string) => (take(rest) ? "no " : whole))
      .replace(/(\b(?:have|has|got|theres|there is|there are|is there|are there|were|down to) )?\bno more (?:of )?(?:the )?(?=(.+))/g, (whole, had: string | undefined, rest: string) => {
        const what = take(rest);
        return !had && what && !/^ (?:left|here|in|on hand)\b/.test(rest.slice(what.length)) ? "no " : whole;
      })
      .replace(/\bnone of the (?=regular|normal|diet)/g, "no ")
      .replace(/\bnothing (?=(.+))/g, (whole, rest: string) => (take(rest) ? "no " : whole))
      .replace(/\b(no (?:\w+ ){1,3}?)(?:is |are )?(?:needed|necessary|required|wanted)\b/g, "$1")
      .replace(/\b(?:no need for|dont need(?: any)?|do not need(?: any)?) (?=(?:deliver|ship|pick)\w*\b)/g, "no ")
      // "Our bakery in Mangilao wants water": who is asking says nothing about which drink.
      .replace(/^((?:(?:hi|hello|hey|hafa adai)[, ]+)?(?:(?:a|an|the|our|my|this|one) )?(?:\w+ ){1,4}(?:in|at|on|near|from|by) (?:the )?\w+(?: \w+)? )(?:wants?|needs?|is looking for|is asking for|would like|ordered|orders|requests) (?=\S)|^((?:(?:hi|hello|hey|hafa adai)[, ]+)?(?:(?:dr|doctor|doc|mr|mrs|ms|miss|father|pastor|sister|auntie|uncle|coach|chef) (?!pep|p\b)[a-z]+(?: [a-z]+)?|[a-z]+ (?:clinic|store|market|mart|restaurant|bakery|cafe|bar|school|office|church|hotel|gym|salon|dental|pharmacy|kitchen|catering))(?:'?s)? )(?:wants?|needs?|is looking for|is asking for|would like|ordered|orders|requests) (?=\S)/, (whole, first: string | undefined, second: string | undefined) => {
        const asker = first ?? second ?? "";
        if (/\b(?:no|not|none|nobody|never|dont|doesnt|nothing|stopped|opening|starting|moving|closing|who|what|if|anyone|someone|and|or|but)\b/.test(asker) || tools.names(asker.replace(/^((?:hi|hello|hey|hafa adai)[, ]+)?(?:dr|doctor|doc) /, ""))) return whole;
        who = true;
        return "need ";
      });
    // "Regular soda" is soda that isn't diet. With a diet one in the same order, both are wanted.
    if (!/\b(?:(?<!non[ -]?)diet|zero|sugar|not?|without|just|only|but|except|minus|skip)\b/.test(text)) text = text.replace(/\b(?:non ?-?diet|regular|normal|plain|ordinary) ((?:mountain |mtn |mt |dr |root )?(?:sodas?|soft drinks?|pop|colas?|pepsi|dew|pepper|beer|gatorade|7 ?-?up|crush)(?: (?:in )?(?:(?:12|20) ?oz )?(?:cans?|bottles?|syrups?|bibs?))?)\b/g, "$1 no diet").replace(/\bnon ?-?diet ((?:(?:12|20) ?oz )?(?:cans?|bottles?|syrups?|bibs?|drinks?|ones?))\b/g, "$1 no diet");
    text = excepts(soldOut(text));
    text = narrows(packs(text));
    const swapped = swaps(text);
    const off = turns(swapped);
    const change = off.cancels || swapped !== text;
    // "Scratch the Pepsi, make it 7UP": once the Pepsi is out, 7UP is what they want.
    text = saidOf(off.text).replace(/(\bno [^,;\n]+;,? ?)(?:make|change|switch) (?:it|that|them) (?:to )?(?=\S)/g, "$1");
    const ended = closes(text);
    if (ended.asks) return { text: typed, change: false, who, asks: ended.asks };
    text = ended.text;
    return { text: text === tidy(typed) ? typed.replace(/\b(dr|mt|mtn|mnt)\. ?/gi, "$1 ") : text, change, who };
  }
}
