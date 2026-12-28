/** One thing in place of another: "swap the napkins for gloves", "no knives, forks instead", "napkins(no) gloves(yes)". */
import type { Words } from "./heard";

const THING = "(?:(?:the|our|my|your|those|these|some|any) )?((?:\\d+ (?:cs|cases?|bx|boxes|packs?)? ?(?:of )?)?[a-z\\d][a-z\\d'’″\" .-]{2,34}?)";
const END = "(?= ?(?:$|[,.;!?\\n]))";
const POLITE = "(?:(?:please|pls|plz|hi|hello|hey|ok|okay|so|and|but|we|i|you|can|could|would|like|want|need|to|just|lets|let's|let’s|us|me|actually) )*";
const START = `(?<=^|[,.;!?\\n] ?)${POLITE}`;
const AFTER = "(?:,? (?:same (?:size|sizes|amount|qty|quantity)|instead|please|pls|plz|thanks|thank you|this time|from now on|now|on (?:the|my|our) order|for (?:us|me)))*";
/** What goes, and what comes in its place, by where each stands in the pattern. */
const TRADES: [RegExp, "gone first" | "gone last"][] = [
  [new RegExp(`${START}(?:swap|replace|switch|trade|change|exchange|sub|substitute) (?:out )?(?:from )?${THING} (?:for|with|to|into) ${THING}${AFTER}${END}`, "gi"), "gone first"],
  [new RegExp(`${START}(?:instead of|rather than|in place of) ${THING}(?:,| can (?:we|i|you) (?:get|have|do|send)| (?:send|get|give) us) ?(?:can (?:we|i) (?:get|have) |(?:send|get|give)(?: us)? |we(?:'d|’d)? (?:want|need|like|take) )?${THING}${AFTER}${END}`, "gi"), "gone first"],
  [new RegExp(`${START}${THING} (?:instead of|rather than|in place of) ${THING}${AFTER}${END}`, "gi"), "gone last"],
  [new RegExp(`${START}(?:no|no more|skip|not|never mind|forget|enough|without) ${THING}[,;.]? ?(?:but |just |only |send |get |give us |we(?:'ll|’ll) take |need |want )*${THING} instead(?: (?:please|pls|thanks))?${END}`, "gi"), "gone first"],
  [new RegExp(`${START}${THING} (?:(?:is|are|was|were|got|getting) )?(?:(?:way|a bit|just|getting|really|so|always) )*(?:too |so )(?:expensive|pricey|costly|high|much|small|big|flimsy|weak|thin|thick|slow|heavy)[,;.]? ?(?:so |but |and |just |send |get |give us |we(?:'ll|’ll) take |need |want |let's do |lets do )*${THING} instead(?: (?:please|pls|thanks))?${END}`, "gi"), "gone first"],
  [new RegExp(`${START}(?:get rid of|take off|take out|remove|pull|ditch|lose|delete) ${THING}(?:,| and|;|\\.)? ?(?:then |and |just )*(?:add|send|put in|get) ${THING}${AFTER}${END}`, "gi"), "gone first"],
  [new RegExp(`${START}${THING} out[,;]? (?:and )?${THING} in${END}`, "gi"), "gone first"],
  [new RegExp(`${START}(?:we |i )?(?:never|don['’]?t(?: ever)?|do not) (?:use|need|buy|want|like|serve) ${THING}[,;.] ?(?:so |but )?(?:what|which) ${THING} (?:do|have) you (?:have|got|carry|sell)\\??`, "gi"), "gone first"],
];
const THEN = "(?:last (?:time|week|month|year|order|delivery)|before|previously|yesterday)";
const THIS = "(?:this (?:time|week|month|year|order|delivery|round)|now|today)";
const HAD = "(?:(?: it)? was|(?:,? we| i|,? you)? ?(?:got|had|ordered|bought|took|did|sent(?: us)?))?";
/** "Last week 2 cs napkins, this week 3 cs gloves": the first was then, and only the second is for now. */
const THEN_NOW: RegExp[] = [
  new RegExp(`^${POLITE}(?:our |my |the )?${THEN}${HAD},? ${THING}(?:,| and| but|\\.|;)? ?(?:so |but |and )?${THIS},?(?: (?:it['’]?s|is|we (?:need|want)|i (?:need|want)|need|want|send|get|do|let['’]?s do|make it|just|only))* ${THING}${AFTER}${END}`, "i"),
  new RegExp(`^${POLITE}(?:(?:got|had|ordered|bought) )?${THING} ${THEN},? ?(?:so |but |and )?${THING} ${THIS}${AFTER}${END}`, "i"),
];
/** "Nobody buys napkins, send gloves", "the customers dont like napkins, send gloves". */
const NOT_LIKED = new RegExp(`^${POLITE}(?:nobody|no one|no-one|noone|(?:(?:the|our|my) )?(?:customers?|guests?|people|kids|staff|clients?|diners|boss|chef|cooks?|they|everyone|everybody)(?: (?:really|just|all|here))* (?:don['’]?t|do not|doesn['’]?t|does not|never|hates?|dislikes?))(?: (?:ever|really|even))*(?: (?:buys?|likes?|wants?|uses?|eats?|orders?|takes?|touch(?:es)?|cares? for))? ${THING}(?:,| so|\\.|;) ?(?:(?:so|please|pls|just|then|instead|can you|we(?:['’]ll)?|i['’]?ll) )*(?:send|get|give|bring|need|want|take|order|have|do)(?: us| me| over)? ${THING}${AFTER}${END}`, "i");
/** "Besides napkins we also need gloves": both. */
const AS_WELL_AS = new RegExp(`^${POLITE}(?:besides|aside from|in addition to|on top of|apart from|other than) ${THING},? (?:we|i) (?:(?:(?:also|still) (?:need|want|could use|would like))|(?:(?:need|want|could use|would like)(?= [^.;!?\\n]* (?:too|also|as well)\\s*[.!]?\\s*$))) ${THING}(?: (?:too|also|as well))?${END}`, "i");
/** "You sent napkins, we ordered gloves", "yes to gloves, no to napkins", "keep the gloves, cancel the napkins". */
const NOT_THIS_THAT: [RegExp, "gone first" | "gone last"][] = [
  [new RegExp(`^${POLITE}(?:got|received|sent(?: us)?|gave(?: us)?|delivered|brought(?: us)?|shipped(?: us)?) ${THING}(?:,| but| and|\\.|;) ?(?:but |and )?(?:(?:we|i) )?(?:had )?(?:wanted|ordered|asked for|needed|meant) ${THING}${AFTER}${END}`, "i"), "gone first"],
  [new RegExp(`^yes (?:to|on|for) ${THING}(?:,| and| but|\\.|;) ?(?:and |but )?no (?:to|on|for) ${THING}${END}`, "i"), "gone last"],
  [new RegExp(`^no (?:to|on|for) ${THING}(?:,| and| but|\\.|;) ?(?:and |but )?yes (?:to|on|for) ${THING}${END}`, "i"), "gone first"],
  [new RegExp(`^${POLITE}keep ${THING}(?:,| and| but|\\.|;) ?(?:and |but |please )?(?:cancel|drop|remove|skip|lose|delete|scratch|nix) ${THING}${AFTER}${END}`, "i"), "gone last"],
  [new RegExp(`^${THING},? (?:(?:is|are) )?(?:no longer|not) (?:needed|wanted|necessary|required)(?:[,.;]| so| but)+ ?(?:(?:just|only|send|need|please|get|we need|we want) )*${THING}${AFTER}${END}`, "i"), "gone first"],
  [new RegExp(`^(?:it['’]?s )?(?:no problem|ok|okay|fine|all good|no worries) if (?:you['’]?re |you are |they['’]?re )?(?:all )?out of ${THING}[,.;] ?(?:(?:just|only|send|then) )*${THING}(?: (?:is|are|will be|works?|would be) ?(?:fine|ok|okay|good|enough|great)?)?${END}`, "i"), "gone first"],
  [new RegExp(`^${POLITE}(?:got|had|ordered|bought) ${THING} ${THEN},? (?:so )?${THIS} (?:(?:just|only|need|we need|send) )*${THING}${AFTER}${END}`, "i"), "gone first"],
];
/** "Not a huge order, just 2 cs napkins": how big it is. */
const SMALL_ORDER = /^((?:(?:hi|hello|hey|hafa adai|sorry)[ ,!.]+)?)(?:it['’]?s |this is )?(?:not|nothing) (?:a |too )?(?:(?:very|super|really|that|too) )?(?:huge|big|large|major|crazy)(?: of)?(?: an?)? ?(?:order)?[,:;.–—-]+ ?(?:(?:just|only) )*/i;
/** "Don't want to run out of napkins this weekend". */
const RUN_OUT = /^((?:(?:hi|hello|hey|hafa adai)[ ,!.]+)?)(?:we |i |just )?(?:don['’]?t|do not|didn['’]?t) (?:want to|wanna) (?:run out of|be out of|run low on) (?=[a-z\d])/i;
/** Telling them not to, or saying what came last time. */
const NOT_A_TRADE = /\b(?:don['’]?t|do not|never|not to|won['’]?t|sent|got|gave|received|came|delivered|shipped|why|wrong|brought|if)\b/i;
/** "Napkins: no gloves: yes", "napkins(no) gloves(yes)", "napkins no, gloves yes". */
const MARKED = /([a-z\d][a-z\d'’″" .-]{2,34}?)\s*(?:[:=]\s*(no|yes)\b|\(\s*(no|yes)\s*\)|[ ](no|yes)(?=\s*(?:[,;.]|$|\s)))[\s,;.]*/gi;

function marked(typed: string, words: Words): string | undefined {
  // "Thermometers: fridge yes, meat no".
  const [, kind, listed] = /^([a-z][a-z ]{2,24}?): (.+)$/is.exec(typed) ?? [];
  const text = kind && listed && words.names(kind) && !/^(?:no|yes)\b/i.test(listed) ? listed.replace(/([a-z]+)(?= (?:yes|no)\b)/gi, `$1 ${kind}`) : typed;
  if (!/\byes\b/i.test(text) || !/\bno\b/i.test(text)) return undefined;
  const all: { said: string; yes: boolean }[] = [];
  const rest = text.replace(MARKED, (_, said: string, a?: string, b?: string, c?: string) => {
    all.push({ said: said.trim(), yes: /yes/i.test((a ?? b ?? c)!) });
    return "";
  });
  if (/[a-z\d]/i.test(rest) || all.length < 2 || all.some(({ said }) => !words.names(said) || /\b(?:no|not|yes|or)\b/i.test(said))) return undefined;
  const no = all.filter(({ yes }) => !yes).map(({ said }) => said);
  const yes = all.filter((one) => one.yes).map(({ said }) => said);
  return no.length && yes.length ? `${yes.join(", ")}. ${no.map((one) => `No ${one}`).join(". ")}` : undefined;
}

const COUNT = /^\d+ (?:(?:cs|cases?|bx|boxes|packs?) (?:of )?|(?!(?:oz|in|inch|gal|x|ply|mm|comp\w*)\b))/i;
/** "No labels", "no substitutes": how to pack it, and nothing to look for. */
const PACKING = /[\s,;.–—-]+(?:(?:and|but) )?no (?:labels?|stickers?|ice|receipts?|invoices?|substitut(?:es?|ions?)|subs|alternatives?|replacements?|exceptions?|rush|hurry)(?: (?:please|pls|thanks))?(?=\s*(?:$|[,.;!?\n]))|^no (?:labels?|stickers?|ice|receipts?|substitut(?:es?|ions?)|alternatives?),\s*/gi;
/** "We don't have pizza cutters on the order, just forks": a no to something this list never had, before what they want. */
const NOT_OURS = /^((?:hi|hello|please|pls)[ ,]+)?no ([a-z][a-z -]{2,24}?)[,;]? (?:just|only) (?=[a-z\d])/i;

/** The same order with the thing that goes told apart from the thing that comes: "gloves. No napkins". */
export function traded(typed: string, words: Words): string {
  const both = marked(typed, words);
  let text = (both ?? typed).replace(PACKING, "").replace(NOT_OURS, (all, _hi, thing: string) => (words.names(thing) || thing.split(/[ -]/).some((word) => words.tells(word) || words.kind(word)) ? all : "need "));
  // "W/o napkins: gloves 2, aprons 3".
  text = text.replace(/^(?:w\/o|without|minus|no|less|skip) ([a-z][a-z -]{2,30}?) ?: ?(?=[a-z\d])([^\n]+)$/i, (all, gone: string, rest: string) => (words.names(gone) && words.names(rest) && !/\b(?:no|not)\b|w\/o/i.test(rest) && !/\bor\b/.test(gone) && gone.split(" ").some((word) => words.kind(word.toLowerCase())) ? `${rest.replace(/[\s.!]+$/, "")}. No ${gone}` : all));
  const bare = (said: string) => said.replace(/^(?:(?:the|our|my|your|those|these|some|any|just|send|need|want|get|add|us|me) )+/i, "").trim();
  const clean = (...said: string[]) => said.every((one) => words.names(one) && !/\b(?:no|not|or|same|again|except|but|without|never|didn['’]?t|and then)\b/i.test(one));
  text = text.replace(AS_WELL_AS, (all: string, one: string, two: string) => (clean(one, two) ? `${bare(one)}, ${bare(two)}` : all));
  for (const pattern of [...THEN_NOW, NOT_LIKED]) text = text.replace(pattern, (all: string, one: string, two: string) => (clean(one, two) ? `${bare(two)}. No ${bare(one).replace(COUNT, "")}` : all));
  // "4 cs napkins no subs for Tumon cafe Friday".
  text = text.replace(/[\s,;.–—-]+no (?:subs|substitut(?:es?|ions?)|alternatives?|replacements?) ((?:for|to) [^,.;!?\n]{3,40})$/i, (all, where: string) => (words.names(where) ? all : ""));
  // "Other tongs than plastic", "any other napkins than white".
  text = text.replace(/^((?:(?:hi|hello|do you have|got|need|want|show me|what|any|some|you have|is there|are there|we need|i need)[ ,]+)*)(?:other|another|different) ([a-z][a-z -]{2,24}?) (?:than|besides|but|except) (?:the )?([a-z][a-z -]{2,24}?)( ones?)?(?=\s*(?:$|[.?!]))/i, (all, _hi: string, kind: string, one: string) => (words.names(kind) && kind.toLowerCase().split(" ").some((word) => words.kind(word)) && (words.tells(one.toLowerCase()) || words.names(one)) && !/\b(?:no|not|or|and)\b/i.test(one) ? `${kind}, not ${one}` : all));
  // "Clear cups or paper cups in 16 oz": the size is for both.
  text = text.replace(new RegExp(`^((?:need |want |get |hi |please )*)([a-z][a-z -]{2,24}?) or ([a-z][a-z -]{2,24}?),? (?:in |both |size |, )*(\\d[\\d./ -]* ?(?:oz|ounces?|inch(?:es)?|gal(?:lons?)?|″|"))${END}`, "i"), (all: string, hi: string, one: string, two: string, size: string) => ([one, two].every((each) => words.names(each) && !/\b(?:no|not|or|and|in)\b/i.test(each) && each.toLowerCase().split(" ").some((word) => words.kind(word))) ? `${hi}${one} ${size}, ${two} ${size}` : all));
  // "We don't have any dome lids left for the weekend".
  text = text.replace(new RegExp(`^${POLITE}(?:don['’]?t|do not) have (?:any|many|much|enough) (?:more )?${THING} left(?: (?:for|this|over|until|till|before|by) [a-z ]{3,24})?${END}`, "i"), (all: string, one: string) => (clean(one) ? `need ${bare(one)}` : all));
  text = text.replace(SMALL_ORDER, "$1").replace(RUN_OUT, "$1need ");
  for (const [pattern, order] of NOT_THIS_THAT)
    text = text.replace(pattern, (all: string, one: string, two: string) => {
      const [gone, comes] = order === "gone first" ? [one, two] : [two, one];
      return clean(gone, comes) ? `${bare(comes)}. No ${bare(gone).replace(COUNT, "")}` : all;
    });
  // "I need gloves. Please leave out napkins and candles", "no napkins or candles just gloves": the one that isn't sold here says nothing.
  const sold = (list: string) => {
    const all = list.split(/ (?:and|or|&) /i);
    const ours = all.filter((one) => words.names(one));
    return all.length > 1 && ours.length && ours.length < all.length && all.every((one) => ours.includes(one) || !one.toLowerCase().split(/[ -]/).some((word) => words.tells(word) || words.kind(word))) && all.every((one) => /^[a-z][a-z -]{2,}$/i.test(one) && !/\b(?:left|more|need|want|send|get|give|just|only|please|pls|thanks|we|i|you|it|them|the rest|yes|no|not)\b/i.test(one)) ? ours.join(" or ") : list;
  };
  text = text.replace(/(?<=^|[.;!\n] ?)((?:(?:please|pls|and|but|also|just|so) )*(?:leave out|leave off|skip|no|without|hold|drop|cancel|minus|do not send|don['’]?t send) (?:the |any )?)([a-z][a-z ,&-]{5,60}?)(?= (?:just|only) |\s*[.!]*\s*(?:$|\n))/gi, (_all, no: string, list: string) => `${no}${sold(list)}`);
  // "No napkins just gloves".
  text = text.replace(new RegExp(`^((?:(?:hi|hello|please|pls|so|ok)[ ,]+)*)no ${THING},? (?:just|only) ${THING}${AFTER}${END}`, "i"), (all: string, _hi: string, one: string, two: string) => (clean(...one.split(" or "), two) && one.split(" ").some((word) => words.kind(word.toLowerCase())) ? `${bare(two)}. ${one.split(" or ").map((each) => `No ${bare(each)}`).join(". ")}` : all));
  // "Gloves if no napkins": either one will do, so both are shown.
  text = text.replace(new RegExp(`^${POLITE}${THING},? if (?:there(?:['’]?s| is| are) |you have |you['’]?re out of |it['’]?s )?(?:no|no more|out of) ${THING}(?: left)?${END}`, "i"), (all: string, one: string, two: string) => (clean(one, two) ? `${bare(two)}, ${bare(one)}` : all));
  // "Dome lids, no foam cups": the cups they don't want have no say in which lids.
  const cups = /[\s,;.–—-]+(?:(?:and|but) )?no (?:(?:foam|styrofoam|paper|plastic|clear|hot|cold) )*cups?(?=\s*(?:$|[,.;!?\n]))/i;
  for (const [pattern, order] of TRADES)
    text = text.replace(pattern, (all: string, one: string, two: string, at: number) => {
      const before = text.slice(0, at).split(/[.;!?\n]/).at(-1)!;
      const [gone, comes] = order === "gone first" ? [one, two] : [two, one];
      const plain = (said: string) => said.replace(/^(?:(?:the|our|my|your|those|these|some|any|just|send|need|want|get|add|us|me) )+/i, "").trim();
      const goes = words.names(gone) || gone.replace(/ ones?$/i, "").split(" ").every((word) => words.tells(word.toLowerCase()));
      // "Swap the 12 oz cups for 16 oz": the 16 oz are cups too.
      const kind = gone.toLowerCase().split(/[^a-z]+/).filter(words.kind).at(-1);
      const some = /^(?:the )?([a-z]+)(?: (?:ones?|kind|type))?$/i.exec(comes.trim())?.[1];
      const sized = kind && some && words.tells(some.toLowerCase()) && !words.kind(some.toLowerCase()) ? `${some} ${kind}` : kind && /^(?:the )?[\d.]+ ?(?:oz|in|inch|gal|["″])(?: ones?)?$/i.test(comes.trim()) ? `${comes.trim().replace(/ ones?$/i, "")} ${kind}` : comes;
      if (NOT_A_TRADE.test(before) || NOT_A_TRADE.test(comes) || (NOT_A_TRADE.test(all) && !/^(?:we |i )?(?:never|do)/i.test(all.trim()) && order === "gone last") || /\b(?:no|not|or)\b/i.test(gone) || !goes || !words.names(sized)) return all;
      // "Napkins too small, dinner napkins instead": the new ones are napkins too.
      const said = (text: string) => text.toLowerCase().split(/[^a-z\d]+/).filter(Boolean);
      if (said(plain(gone)).every((word) => said(plain(sized)).includes(word))) return plain(sized);
      return `${plain(sized)}. No ${plain(gone).replace(/ ones?$/i, "").replace(/^\d+ (?:(?:cs|cases?|bx|boxes|packs?) (?:of )?|(?!(?:oz|in|inch|gal|x|ply|mm|comp\w*)\b))/i, "")}`;
    });
  return text.replace(cups, (all, at: number) => (/\blids?\b/i.test(text.slice(0, at)) && !/\b(?:cups?|with|for)\b/i.test(text.slice(0, at)) ? "" : all));
}
