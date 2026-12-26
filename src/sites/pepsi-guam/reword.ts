/*
 * The many ways to change an order, said the short way before it is read: "swap Dr Pepper for Pepsi" is "no Dr
 * Pepper; Pepsi", and "no Crush except orange" is "just orange Crush". Only the reading sees these words. The buyer
 * keeps their own on the page and in the message.
 *
 * Each rule fires only when the words it moves are drinks or packs of ours and nothing else. Any other sentence is
 * left as typed, and lookup.ts decides whether it can be read at all.
 */

export interface Tools {
  /** Drinks, packs, amounts and small words only: "the 2 cases of Dr Pepper and Mug". */
  drinks: (text: string) => boolean;
  /** Holds the name of a drink, not only a pack. */
  names: (text: string) => boolean;
  /** Both together are one thing on the list: "crush" and "strawberry". */
  joins: (first: string, second: string) => boolean;
}

export interface Reworded {
  text: string;
  /** They are changing an order, not only looking. */
  change: boolean;
  /** Who is asking was left unread: "our bakery in Mangilao". */
  who: boolean;
}

const tidy = (typed: string) =>
  typed
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’‘`´]/g, "")
    .toLowerCase()
    .replace(/\b(dr|mt|mtn|mnt|oz|gal|lb|cs)\. ?/g, "$1 ")
    .replace(/[^\S\n]+/g, " ")
    .trim();

const ENDS = /[,;\n!?()]|\.(?!\d)| - /;
/** Amounts say how many, and nothing about which. */
const AMOUNT = /^(?:(?:the|my|our|a|an|any|all|of|those|these|some|x) |(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|dozen|couple|few) (?!(?:oz|gal|gallons?|pack|pk|ct|ounces?)\b)|(?:cases?|cs|boxe?s?|bags?|bibs?|tanks?|pallets?) (?:of )?)+/;
const PACKS = /\b(?:\d+ ?(?:oz|gal(?:lon)?s?|pk|packs?|ct|ounces?)|cans?|bottles?|btls?|syrups?|bibs?|bag in box|fountain|cases?|cs|boxe?s?|bags?|of|the|my|our|a|in)\b/g;
const bare = (text: string) => text.replace(AMOUNT, "").trim();
const nameOf = (text: string) => bare(text).replace(PACKS, " ").replace(/\s+/g, " ").trim();

/** What may stand before a verb that turns something down, back to the start of its thought. Not "did you cancel", or "don't forget". */
const BEFORE =
  /^(?:(?:hi|hello|hey|hafa adai|ok|okay|yes|yeah|actually|sorry|so|and|but|then|also|now|just|please|pls|plz|kindly|(?:can|could|would|will) (?:you|u|we|i)(?: guys)?(?: please| pls)?|(?:i|we|they)(?: (?:would|will|are|have))?|id|wed|ill|well|were|im|weve|ive|like|lets|let us|need|want|have|gotta|gonna|going|wanna|to|should|think|all|my|our|customers?|people|kids|store|shop|both|really|pretty|finally|still) )*$/;
/** What may come next when the drinks have all been said. "We have a lot of Pepsi drinkers" goes on about something else. */
const AFTER =
  /^(?:$|[,;\n!?.()&]|- |(?:from|off|out|this|next|for|anymore|any more|now|today|tomorrow|tonight|please|pls|plz|and|but|so|then|just|only|thanks|thank you|thx|cause|because|since|right now|already|here|send|add|give|get|bring|need|want|keep|replace|instead|at all|whatsoever|completely|entirely|altogether|until|till|in favor|though|tho|we|i|ill|make|do|can|could|sell|sells)\b)/;

const SENDING = "(?:sending|bringing|delivering|ordering|getting|buying|selling|carrying|shipping|serving|stocking|drinking|using|taking)";
const TAKING = "(?:need|want|take|carry|sell|buy|order|stock|serve|use|drink|like)";
/** After a comma, these start on what they do want. Anything else may be more of what they don't. */
const ASKS = /^(?:and |but |so |then |also |ok |please |pls )*(?:i|we|ill|well|id|wed|lets|can|could|send|give|bring|add|want|need|like|get|order|buy|just|only|keep|make|do|go|use|try|what|other|instead|yes|(?:\d+|one|two|three|a) (?:cases?|cs|boxe?s?|bags?|bibs?|tanks?|pallets?))\b/;
/** Taking something off an order. */
const CANCELS = `cancel(?:l?ing)?|remov(?:e|ing)|delet(?:e|ing)|scratch|scrap|drop(?:ping)?|stop ${SENDING}(?: us| me)?|quit ${SENDING}|discontinu(?:e|ing)|cut(?:ting)?(?: out)?|take off|taking off`;
/** Not wanting it. */
const DECLINES = [
  "forget(?: about)?|never ?mind|disregard|ignore|ditch(?:ing)?|nix|skip(?:ping)?|omit|exclud(?:e|ing)|eliminate|lose|pass(?:ing)? on|hold(?:ing)? off on|lay off|leav(?:e|ing) (?:off|out)|keep out",
  `no longer ${TAKING}(?:ing)?|(?:dont|do not|doesnt|wont|will not) (?:include|add|put|throw in|${TAKING.slice(3, -1)}|care for|bring|send|give us|give me)(?: us| me)?(?: any more| any| more)?`,
  `stopped ${SENDING}|done with|finished with|through with|sick of|tired of|fed up with|hates?|cant stand|not into|not feeling|not a fan of|(?:nobody|no ?one) (?:here )?(?:drinks|buys|wants|likes|orders|ordered|touches|asks for)`,
  "(?:have|has|got|have got) (?:more than |way )?(?:enough|plenty of|plenty|too much|too many)|too (?:much|many)|already (?:have|got|bought)(?: enough| plenty of)?|overstocked (?:on|with)|(?:all )?(?:good|set) (?:on|for|with)|full on|covered on|loaded up on|stocked up on|(?:can )?(?:live|do|go) without|say no to",
  "never|no need (?:for|to (?:send|bring|add)|of)|(?:you )?dont (?:have|need) to (?:add|send|bring|include)|none of|not including",
].join("|");
const TURNS = new RegExp(`\\b(?:(${CANCELS})|(${DECLINES})) `, "g");
/** "On" or "in" with these is about where it goes: "drop 5 cases at the store". */
const DROPS = /^drop/;

/** Said of the drink, after it: "Pepsi is a no". */
const SAID_OF =
  /^(.*?\S) (?:(?:is|are|was) )?(?:(?:a |an )?(?:hard |big |definite )?no(?: ?go| thanks| thank you| way)?|not (?:needed|wanted|necessary|required|included)|(?:isnt|arent|wasnt) (?:needed|wanted|necessary|happening|included)(?: anymore)?|no longer (?:needed|wanted|necessary)|(?:we|i) (?:dont|do not|wont) (?:need|want|like|carry|sell|use)(?: any| anymore)?|off (?:the|our) (?:list|menu|table|order)(?: now)?|excluded|can wait|(?:can|has to|have to|gotta|needs to) go|cancell?ed)( (?:this|next) (?:time|week|month|order|round))?(?: (?:please|pls|thanks))?$/;

const PACK_WORD = "(?:in )?(?:the )?(?:(?:12|20) ?oz )?(?:cans?|bottles?|syrups?|bibs?|bag in box|fountain)|(?:12|20) ?oz";
const ONLY_PACK = new RegExp(`^(?:please )?(?:(?:just|only|strictly|solely) (?:${PACK_WORD})|(?:${PACK_WORD}) (?:only|strictly))(?: please| pls)?$`);

export function rewords(tools: Tools) {
  /** The longest run of drinks at the front of `text`, and where it ends. */
  const take = (text: string): string | undefined => {
    const end = text.search(ENDS);
    const words = (end < 0 ? text : text.slice(0, end)).split(" ").slice(0, 12);
    for (let n = words.length; n > 0; n -= 1) {
      const run = words.slice(0, n).join(" ");
      if (/\b(?:and|or|the|a|an|my|our|of|any|for|to|with|please|pls|we|i)$/.test(run) || !tools.drinks(run)) continue;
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

  /** "Pepsi, Dr Pepper and Mug, cans only": the cans are about all of them. */
  function packs(text: string): string {
    const parts = text.split(/([,;:\n]| - |\b(?:but|and)\b(?! ?w\b))/);
    const at = parts.findIndex((part) => ONLY_PACK.test(part.trim()));
    if (at < 0 || parts.filter((part, i) => i % 2 === 0 && i !== at && tools.names(part)).length < 2) return text;
    const other = /\b(?:syrups?|bibs?|fountain|bag in box)\b/.test(parts[at]!) ? "cans or bottles" : /\b(?:cans?|12)\b/.test(parts[at]!) ? "bottles or fountain" : "cans or fountain";
    parts.splice(at === 0 ? 0 : at - 1, 2);
    return `${parts.join("").trim()}; no ${other}`;
  }

  return function reword(typed: string): Reworded {
    let who = false;
    const start = tidy(typed);
    let text = start
      .replace(/\b(?:in (?:the )?place of|in lieu of|to replace|replacing|as a replacement for)\b/g, "instead of")
      .replace(/\bstrictly (?=no\b)/g, "")
      .replace(/\bstrictly\b(?! not\b)/g, "only")
      .replace(/\bneither\b(?=.* nor )/g, "no")
      .replace(/\bnor\b/g, "or")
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
      .replace(/^((?:(?:hi|hello|hey|hafa adai)[, ]+)?(?:(?:a|an|the|our|my|this|one) )?(?:\w+ ){1,4}(?:in|at|on|near|from|by) (?:the )?\w+(?: \w+)? )(?:wants?|needs?|is looking for|is asking for|would like|ordered|orders|requests) (?=\S)/, (whole, asker: string) => {
        if (/\b(?:no|not|none|nobody|never|dont|doesnt|nothing|stopped|opening|starting|moving|closing|who|what|if|anyone|someone|and|or|but)\b/.test(asker) || tools.names(asker)) return whole;
        who = true;
        return "need ";
      });
    // "Regular soda" is soda that isn't diet. With a diet one in the same order, both are wanted.
    if (!/\b(?:(?<!non[ -]?)diet|zero|sugar|not?|without|just|only)\b/.test(text)) text = text.replace(/\b(?:non ?-?diet|regular|normal|plain|ordinary) ((?:mountain |mtn |mt |dr |root )?(?:sodas?|soft drinks?|pop|colas?|pepsi|dew|pepper|beer|gatorade|7 ?-?up|crush))\b/g, "$1 no diet");
    text = excepts(soldOut(text));
    text = narrows(packs(text));
    const swapped = swaps(text);
    const turned = turns(swapped);
    const change = turned.cancels || swapped !== text;
    text = saidOf(turned.text);
    return { text: text === start ? typed : text, change, who };
  };
}
