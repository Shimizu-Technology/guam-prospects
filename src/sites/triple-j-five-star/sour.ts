import { slips } from "./words";

/**
 * Words that turn a name down or complain about it. Beside a brand, any other word we don't know is most likely one of its products,
 * and none of these is.
 */
const VERBS =
  "suck stink stank blow bite bomb flop tank fail reek rot spoil expire recall ditch dump toss chuck yeet nuke trash junk scrap axe axing ban boot bin bail bounce boycott burn bury block can cancel cease chop clear cull cut delete deny depart destroy detest die dismiss dislike dodge drop eject eliminate end erase evict exit expel fire forget forgo hate hold ignore kick kill lack lag lapse leak leave loathe lose mark miss nix oust outlaw overprice pass pause phase plummet pull purge quit refuse regret reject remove replace resent retire return revoke rid ruin sack scrub shelve shun skip slash slump snub spit spurn stop strike suspend swap switch terminate toss trade undo unlist unload unsubscribe vanish veto void vomit wane waste wean wilt withdraw worsen wreck yank zap ghost banish exclude omit avoid resist decline disappoint disgust horrify offend sicken upset annoy bore tire worry scare poison contaminate melt chill thaw arrive";
const WORDS =
  "awful bad worse worst horrible horrid terrible gross nasty disgusting garbage rubbish crap crappy shit shitty damn dang ew eww ewww yuck yucky ick icky blech bleh blah meh ugh pfft nah nahh nope naw no non nay nein nyet none nada zilch zero never negative without minus less sans anti versus vs overrated overpriced pricey expensive subpar inferior mediocre lousy pathetic poor weak lame boring bland stale soggy mushy rancid rotten moldy mouldy spoiled expired sour bitter funky smelly stinky slimy freezerburnt tasteless inedible unsafe toxic fake scam ripoff joke disaster nightmare catastrophe problem problems issue issues trouble headache mistake error regret sorry dead done finished kaput gone history finito over out off away bye byebye goodbye adios farewell later enough basta tired sick fedup banned barred forbidden prohibited verboten taboo unwanted unneeded unnecessary useless pointless worthless undesirable unacceptable cancelled canceled discontinued nixed vetoed scratch nvm nevermind kidding jk psych sike complaint complaints allergic allergy allergies intolerant intolerance vegan halal kosher ayaw hindi huwag wag wala walang munga ti cha iya dame iranai yada zonk goner toast crickets doom doomed zip thumbs downer dud duds lemon lemons loser losers alternative alternatives instead else elsewhere competitor competitors rival rivals lawsuit sue strike strikes wtf smh fml hell nowhere nobody nothing dealbreaker dealbreakers no-go nogo hardpass unlike despise abhor abstain poisoned poisonous toss-up suspicious sketchy dodgy iffy questionable";
/** What each one can end in. */
const endings = (verb: string) => {
  const stem = verb.replace(/e$/, "");
  const twice = /[^aeiou][aeiou][bdgkmnprt]$/.test(verb) ? verb + verb.at(-1) : stem;
  return [verb, /(?:[sxz]|ch|sh)$/.test(verb) ? `${verb}es` : `${verb}s`, `${stem}ed`, `${stem}ing`, `${twice}ed`, `${twice}ing`];
};
const SOUR = new Set([...VERBS.split(" ").flatMap(endings), ...WORDS.split(" ")]);
/** These are only one letter from a "no", and are food or a way to pack it. */
const FINE = new Set("bites bite cans can canned chopped chop chops cut cuts burnt bins bin toast lemon lemons sour bitter funky clear cleared fire pulled shredded dumpling dumplings hot cold crab crabs crisp crisps rolls roll tots toss tossed".split(" "));

/** The ones an ordinary order never has in it. */
export const HARSH = new Set([...SOUR].filter((word) => !/^(?:end|drop|hold|cut|clear|change|leave|leav|fire|fir|switch|return|late|later|over|out|off|away|back|else|less|issue|error|poor|weak|sorry|done|finish|problem|expens|pric|wait|instead|without|versus|vs|no|non|not|never|none|zero|minus|gone|enough|dead|mark|can|pull|pass|bury|burn|charg|melt|chill|thaw|arriv|toss|zip|ti|cha|ha|toast|strik|spit|competitor|rival|alternativ|vegan|halal|kosher|allerg|intoleran)/.test(word)));

export function sour(typed: string): boolean {
  const word = typed.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "");
  if (FINE.has(word)) return false;
  if (SOUR.has(word) || SOUR.has(word.replace(/(.)\1{2,}/g, "$1$1")) || SOUR.has(word.replace(/(.)\1+/g, "$1"))) return true;
  // "Cancle", "discusting", "terible"
  return word.length >= 6 && [...SOUR].some((s) => s.length >= 5 && Math.abs(s.length - word.length) <= 1 && slips(word, s) === 1);
}
