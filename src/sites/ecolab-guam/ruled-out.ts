import { dietRequest, FOODS, putOff, saysNo, signature, spellNo } from "../../kit/diet.ts";
import { PRODUCTS, SHARED_CODE, type Product } from "./data.ts";
import { sameSize } from "./sizes.ts";
import { corrected, LONG_NAMES, plain, tokens } from "./spelling.ts";
import { STRIPS, WORDS } from "./words.ts";

/*
 * "Degreaser, not Orange Force": what the buyer said they don't want is never the answer. This finds
 * it, and gives back the request without it, for matching only. A "no" it can't read is `unread`, and
 * then nothing is listed at all.
 */

const DONT = String.raw`(?:do|does|can)(?:n?['’]?t|\s?not)`;
const NOT = String.raw`\b(?:(?:alternatives?|substitutes?) (?:to|for|of)|replacements? for|in lieu of|lacking|free (?:of|from)|(?:moving|switch(?:ing)?|move|going) (?:off|away from|from)|but not|(?:any|every)thing but|all but|other th[ae]n|in place of|non-?|apart from|aside from|besides|except(?:ing| for)?|exclud(?:e|ing)|instead of|rather than|without|w\/o|minus|sans|zero|w\/\s?out|nah (?:to|on)|no thanks (?:to|on)|(?<!(?:n['’]?t|not)\s)forget(?: about)?|scratch|hold off on|${DONT} do|nothing with|that (?:is|are)n['’]?t|(?<=[,;.]\s)nothing(?= for )|not (?:looking for|after|interested in|in the market for)|omit(?:ting)?|avoid(?:ing)?|skip(?:ping)?|leave (?:out|off)|hates?|allergic to|never (?:use|send|want)|${DONT} (?:want|need|like|use|send|include|give|add|bring|take)(?: us| me)?|(?:no need|${DONT} (?:need|have)) to (?:send|bring|include|add|give|ship|deliver|pack)(?: us| me)?|(?<![\d.])0 (?:x|cases?|cs|box(?:es)?|bx|pails?|bottles?|jugs?|packs?)(?: of)?|(?:not|never) (?:really |exactly )?(?:been )?(?:a |an )?(?:big |huge |real )?fans? of|(?:(?:we|i)(?:['’]?re|['’]?m| are| am)?|still|all|already) (?:\w+ )?(?:loaded|stocked|overstocked) (?:up )?(?:with|on)(?! (?:the |all this |that )?(?:grease|lime|scale|dirt|soil|rust|roach\w*|ants|flies|bugs|build ?up|stains?|soot|mold|mildew)\b)|(?:we|i)(?:['’]?re|['’]?m| are| am) (?:all |still |already )?(?:good|set|covered) (?:on|for)|all (?:good|set) on|not)\s*(?<=[\s-])`;
const NO = String.raw`(?<!\b(?:we|i|have|has|got|is|are|theres|there's|there)\s)\bno\s+(?!rinse\b(?! aid| additive| agent))`;
const THE = String.raw`(?:(?:the|any|a|an|our|your|in|from)\s+){0,2}`;
const JOINED = new RegExp(String.raw`^\s*(?:,?\s*n?or\b|and\b|&|\/)\s*(?:no\s+)?${THE}`, "i");
/** "No A, B or C": the comma is inside the no. */
const LISTED = new RegExp(String.raw`^\s*,\s*(?=[^.;?!\n]*?\bn?or\s)(?:no\s+)?${THE}`, "i");
/** "No A, B and C" could be a no to all three, or an order for the last two. */
const COULD_BE = /^\s*,(?![^.;?!\n]*\d)[^,.;?!\n]+?(?:,[^,.;?!\n]+?)*\s(?:and|&)\s/i;
const SIZED = String.raw`(?:\d+\s*(?:x|×|by|-)\s*)?\d+(?:\.\d+)?\s*-?\s*(?:g|gal|gals|gallons?|oz|ounces?|l|liters?)\b(?:\s+(?:ones?|sizes?|packs?|pails?|bottles?|jugs?|drums?|buckets?))?`;
const SIZE = new RegExp(`^${SIZED}`, "i");
/** "64 ounce bottles only", "just the 2.5 gal": the one size they want. */
const ONLY = new RegExp(String.raw`\b(?:only|just|strictly)\s+(?:(?:want|need|take|send|in|the|a|an|your|our)\s+){0,3}(${SIZED})|(?<![\d.])(?!(?:146|137|\d{6,})\b)(${SIZED})\s*,?\s+(?:please\s+|pls\s+)?(?:only|strictly)\b`, "gi");

const same = (text: string) => tokens(text).join(" ");
/** Ruled out by name, but no row says whether it's in there. */
const NOT_SAID = new Set(["ammonia", "acid", "vinegar", "alcohol", "latex", "phosphate", "fragrance", "perfume", "scent", "dye", "caustic", "lye", "peroxide"]);
/** No row says this about itself either. */
const UNSAID = /\b(?:un-?scented|scentless|odou?r-?less|un-?perfumed|hypo-?allergenic|un-?dyed)\b/i;
/** "Blue towels, bar mats" is two items. In "everything bar mats" it would be a no, and that one is left alone. */
const BARS = /(?<!\b(?:all|any\w*|every\w*)\b[^,;.\n]*)\bbar (?:mats?|matting|glass\w*|towels?|sinks?|drains?|soaps?|rags?|tops?|counters?|detergents?|supplies)\b/gi;
/** "Bleach なし", "빼고", "不要", "all good on hand soap": without it, or not wanted. */
const NOT_THIS = /なし(?:で|の)?(?=$|[\s、。])|無し|抜き|ぬき|以外|いら(?:ない|ん)|(?:いり|要り)ません|要らない|結構です|不要|没有|빼고|말고|없이|필요 ?없|\beverything (?:on|in) (?:the|our|my) (?:list|order) bar\b/i;
/** What each name or word for a product rules out. */
const RULES = new Map<string, Set<string>>();
const PACK_CODES = new Map<string, string>();
const rule = (words: string, id?: string) => {
  const key = same(words);
  if (!RULES.has(key)) RULES.set(key, new Set());
  if (id) RULES.get(key)!.add(id);
};
for (const p of PRODUCTS) {
  // A row that prints the name isn't listed, even when it covers other things too.
  for (const words of [p.name, ...(p.names ?? []), ...(p.models ?? []), ...WORDS[p.id]!.is]) rule(words, p.id);
  for (const { code = SHARED_CODE.code } of p.packs ?? []) {
    rule(code, p.packs!.length === 1 ? p.id : undefined);
    PACK_CODES.set(same(code), code);
  }
}

/** How a machine is paid for. "No lease, just buy" still wants the machine. */
for (const way of ["lease", "leasing", "rent", "rental", "training", "staff training"]) RULES.delete(way);

/** "Towels, not blue", "wipes, not wet." */
rule("blue", "blue-towel");
rule("wet", "blue-towel");
rule("dry", "dry-wipe");

/** What's for the dish machine, over and above the machine itself. */
const IN_THE_MACHINE = ["smartpower", "solid-power-xl", "solid-brilliance", "ultra-san"];
/** Each of these is on more than the row it's a search word for. */
for (const words of ["laundry", "linen", "laundry chemicals", "hotel laundry"]) rule(words, "stainblaster");
for (const id of ["oasis-146", "sink-surface", "hand-dishwashing"]) rule("sink", id);
rule("hand", "hand-care");
rule("hand", "hand-dishwashing");
rule("bar", "filtration");
rule("wipe", "blue-towel");
/** Where a thing is used, when the no is about that: "dish detergent, not for machine". The rest of the time it's the thing itself. */
const USED_FOR: [RegExp, string, string[]][] = [
  [/^(?:(?:dish ?)?machines?|(?:commercial |dish )?dish ?(?:washers?|washing machines?|machines?)|(?:dish ?)?(?:machine|washer) (?:use|wash(?:ing)?|kind|type|ones?|stuff)|warewashers?)$/i, "for machine", ["dishmachines", ...IN_THE_MACHINE]],
  [/^(?:(?:wash(?:ing)? )?(?:the |our )?(?:laundry|linens?|clothes|clothing|uniforms?|(?:bed ?)?sheets?|(?:clothes )?wash(?:ing machines?|ers?)|towels))$/i, "for laundry", ["aquanomic", "biocare", "stainblaster"]],
  [/^(?:(?:wash(?:ing)? )?(?:the )?(?:dish(?:es)?|plates|pots(?: (?:and|&|n) pans)?|pans|silverware|cookware)|dish ?washing|ware ?washing|sink dishes)$/i, "for dishes", ["hand-dishwashing", "bar-glass", "dishmachines", ...IN_THE_MACHINE]],
  [/^(?:(?:wash(?:ing)? )?(?:your |our |my )?hands?|skin|people)$/i, "for hands", ["hand-care"]],
  [/^(?:(?:mopping )?(?:the )?floors?|mopping)$/i, "for floors", ["floor-care"]],
  [/^(?:(?:wash(?:ing)? )?(?:bar |beer |wine )?glass(?:es|ware)?)$/i, "for glasses", ["bar-glass"]],
  [/^(?:(?:the )?sinks?|third sink|3rd sink)$/i, "for sinks", ["oasis-146", "sink-surface", "hand-dishwashing"]],
  [/^(?:counters?|countertops?|tables?|surfaces?)$/i, "for surfaces", ["sink-surface", "oasis-146"]],
  [/^(?:(?:the )?(?:restrooms?|bathrooms?|toilets?|urinals?))$/i, "for restrooms", ["restrooms"]],
];
for (const [, words, ids] of USED_FOR) for (const id of ids) rule(words, id);

/** "Hold the bleach", "we're done with Smartpower": no only when one of these comes right after. */
const BRANDS = String.raw`(?:bleach|chlorin\w*|quat|ammonia|ultra ?san|oasis|smart ?power|solid (?:power|brilliance)|orange force|lime ?a ?way|pantastic|dip ?it|scout|sink (?:and )?surface|dry wipes?|blue towels?|aquanomic|bio ?care|stain ?blaster)`;
const SOFT_NO = new RegExp(
  String.raw`\b(?:hold|zero|done with|finished with|stop\w*|quit|enough|drop|dump|lose|scratch|against|forget|pass on|away from|less|x the|didnt|wasnt|werent|wouldnt|havent|leave|cancel\w*|remove|return\w*|swap\w*|switch\w*|replac(?:e|ing)|chang(?:e|ing)|moving|tired|sick)(?: \w+){0,4}? ${BRANDS}\b|\b${BRANDS}\b.*\b(?:rash|headaches?|itch\w*|sick|at home|is done|is over|didnt|doesnt|deal ?breaker|out of the question|away from|off (?:my|our|the|limits))\b|\b${BRANDS}less\b|\b(?:got|been|were|was|am|im) (?:burned|burnt|burn) (?:on|by|with) .*\b(?:last time|last year|before|once|twice|already)\b`,
);
/** The same words, when they aren't said about the item: "switch us to bleach", "one more stop", "hold 3 cases until Friday". */
const ORDINARY = new RegExp(
  String.raw`\bdont forget\b|\b(?<!\b(?:dont|not|no) )(?:need|want|order|buy|send)(?: me| us)? enough\b|\b(?:have|has|got|theres|there is) no (?:\w+ ){1,4}(?:left )?at home\b|\b(?:doesnt|dont) matter\b|\b(?:cook|chef|dishwasher|guy|manager|helper|server) (?:just )?quit\b|\b(?:out|off|home) sick\b|\b(?:switch|swap|chang|mov|convert)\w*(?: (?!${BRANDS}\b)\w+){0,4}? (?:over )?to\b|\b(?:switch|chang)(?:ed|ing)? (?:our |my )?(?:suppliers?|vendors?|distributors?|companies)\b|\b(?:one|1|two|2|another|next|last|first) (?:more )?stops?\b|\bhold (?=(?:\d+|an?|some|one|two|three) .*\b(?:for (?:me|us)|until|till)\b)`,
  "g",
);
/** These say no to a problem, or are part of what a thing is called. */
export const FINE = [
  new RegExp(String.raw`\b(?:wo|does|did|do|ca)(?:n?['’]?t|nnot| not) (?:come|wash|get|rinse) (?:out|off|clean|up)\b(?!.*\b${BRANDS}\b)`, "gi"),
  /\b(?:is|are|was)(?:n?['’]?t| not) (?:really )?cutting it\b/gi,
  /\bloaded (?:up )?(?:with|on) (?:the |all this |that )?(?:grease|lime|scale|dirt|soil|rust|roach\w*|ants|flies|bugs|build ?up|stains?|soot|mold|mildew)\b/gi,
  // "Figure out which one", "keeps running out of soap", "hold 3 cases for me until Saturday".
  /\b(?:do ?n['’]?t|do not|not) be (?:too )?(?:late|early)\b|\b(?:never|not) frozen\b/gi,
  /\bwhatever (?:you use|goes|fits|works)\b|\b(?:cleaner|cleans?|something|anything|one|product|soap|degreaser) (?:that|which)(?:['’]?s| is) good (?:on|with|for)\b/gi,
  /\bfigur(?:e|ing) (?:it |this )?out\b|\b(?:run|runs|ran|running) (?:low|out)(?: (?:of|on))?\b/gi,
  /\b(?:that|which) (?:doesn['’]?t|does ?n['’]?t|do ?n['’]?t|won['’]?t) (?:smell|stink|sting|itch|irritate|foam|leave)\b|\bsmells? like nothing\b|\bdry(?:s|ing)? out\b|\bgoing green\b/gi,
  /\bnothing (?:too )?(?:harsh|fancy|crazy|special|strong|serious|big|major)\b|\b(?:freaking|stressing|stressed|heading|selling) out\b/gi,
  // Running out of it is why they're asking.
  /\b(?:is|are|were|we're|im|i'm) (?:all |almost |nearly |about )?out(?: of)?\b(?=[^\n]*\b(?:need|send|order|bring|want|get)\b)|\bno more\b(?=[^,;\n]*\b(?:on|in) (?:my|our|the) (?:shel(?:f|ves)|storeroom|storage|closet|kitchen|stock)\b[^\n]*\b(?:need|send|order|bring|want|get)\b)|\b(?:does ?n['’]?t|does not|do ?n['’]?t|don['’]?t) matter\b/gi,
  // "Drop the bleach at the back door", "a cleaner that won't eat the wax", "without spraying near food".
  /\bdrop(?:ping|ped)?\b(?: off\b)?(?=[^,;.\n]*\b(?:at|by|to|in) (?:the |our |my )?(?:back|front|side|loading|kitchen|door|gate|dock|office|hotel|store|shop|restaurant|bar|lobby|warehouse|tumon|tamuning|dededo|yigo|harmon|hagatna|agana)\b)|\bdrop(?:ping|ped)? off\b/gi,
  new RegExp(String.raw`\b(?:that|which) (?:wo|does|do)(?:n?['’]?t| not) (?!.*\b${BRANDS}\b)(?!(?:have|contain|use|need|include|got|say|come|require|involve)\b)\w+\b|\bwithout \w{3,}ing\b(?!.*\b${BRANDS}\b)`, "gi"),
  // No row says any of this about itself, and none of it is an item.
  /\b(?:no|not|non|without|free (?:of|from)|low|less|zero)[\s-](?:any |the |too )?(?:harsh |strong |bad |heavy |nasty |chemical )*(?:fumes?|smells?|odou?rs?|poisons?|poisonous|toxic|chemicals?|taste|dyes)\b|\bpoison[\s-]free\b/gi,
  /\bhold (?:\d+|a|an|some|one|two|three) (?=.*\b(?:for (?:me|us)|until|till)\b)/gi,
  // A cleaner, by its name.
  /\bboil[\s-]?outs?\b/gi,
  /\bno[\s-]rinse\b|\b(?:touch|hands|streak|spot|lint|residue|scratch)[\s-]free\b|\b(?:no|without|not) (?:leav\w+ )?(?:streaks?|streaking|spots?|spotting|residue|scratch\w*|smears?|film|suds|foam)\b/gi,
  /\b(?:we|i|they|you|there)(?:['’]?s| is| are| have| has| got)? no\b(?! longer)|\b(?:we|i|they|you) (?:do ?n['’]?t|do not) have\b(?! (?:any |the |much |enough )?(?:room|space|use|need|time|budget|storage|money)\b)/gi,
  /\b(?:no|not|dont want (?:to|a)|don['’]?t want (?:to|a)|without(?: a)?) (?:leas\w+|rent\w*|training|contract|delivery|install\w*)\b/gi,
  /\bno sub(?:s|stitut\w*)?\b|\bnothing (?:works|cuts|gets|removes|takes)\b|\bnot (?:enough|clean|clear|shiny|dry|drying|hot|cold|fresh|strong|getting|coming|too|very|working|so|good|bad)\b(?: out\b)?|\bwhy not\b|\bn['’]?t forget\b/gi,
  new RegExp(String.raw`\b(?:get|gets|getting|take|takes|taking|wash|washes|come|comes|came|coming|bring|pull)\b(?! out of\b)(?!(?<=\b(?:actually|sorry|wait|please|pls|and|also|just) (?:take|pull)) out (?:the )?${BRANDS}\b)[^,;.\n]{0,40}\bout\b`, "gi"),
  // "Grease that won't come off." With a chemical named after it, it's about the chemical.
  /\b(?:wo|does|ca|is|are|do)(?:n?['’]?t|nnot) (?:come|get|go|clean|wash|dry|rinse|cut|shine|lather|hurt|harm|damage|ruin|scratch|slip|streak|smear|fade|peel|stick|budge|fit|reach)\b(?!.*\b(?:bleach|chlorin\w*|quat|ammonia|oasis|ultra ?san)\b)/gi,
  // Removing stains, lime or roaches is the job. Removing the bleach isn't.
  new RegExp(String.raw`\bremov(?:e|es|ing)\b(?!(?:[\s-]\w+){0,4}[\s-]${BRANDS}\b)`, "gi"),
];
/** Where in that list dropping something off is. */
const DROPPED = FINE.findIndex((fine) => /^\\bdrop/.test(fine.source));
/** "Bleach alternative", "a substitute for bleach", "Orange Force doesn't work for us": that one is what they don't want. */
const AFTER = String.raw`(?:smells? (?:is |are )?(?:\w+ )?too (?:strong|much|harsh)|smells? (?:is |are )?(?:awful|terrible|horrible)|alternatives?|substitutes?|replacements?|(?:does|do|did|is|are|was|wo|ca)(?:n?['’]?t| not) (?:really )?(?:work|working|cut it|do the job|do it|do anything|do much|help|good enough|for us|an option|an? choice)|never work(?:s|ed)?|no good|is a no|=\s*no|(?:is |are )?(?:excluded|not (?:needed|wanted|required|allowed)|banned|off the table|out of the question))`;
/** Equipment that doesn't work is a repair. */
const EQUIPMENT = new Set(["dishmachines", "filtration", "hand-care", "pest-elimination"]);
/** A quality or a kind the row's own name has, and the rows that are it. */
rule("solid", "solid-power-xl");
rule("solid", "solid-brilliance");
rule("solid", "biocare");
rule("liquid", "bar-glass");
rule("liquid", "ultra-san");
rule("orange", "orange-force");
rule("quat sanitizer", "oasis-146");
/** SMARTPOWER's solid sanitizer is sodium dichloro-s-triazinetrione, EPA Reg. No. 1677-201: chlorine. */
for (const words of ["bleach", "chlorine", "chlorine sanitizer", "chlorinated", "clorox"]) for (const id of ["ultra-san", "smartpower"]) rule(words, id);
/** Ultra San is for automatic dispensing systems. */
for (const words of ["dispenser", "automatic dispenser", "dispensing system"]) rule(words, "ultra-san");
/** The test strips answer goes too. */
for (const words of STRIPS.is) rule(words, "strips");
/** The parts of a row that covers more than one thing: no to one of them leaves the others, and its pack goes. */
const PARTS: { id: string; words: RegExp; has: RegExp; code?: string }[] = [
  { id: "bar-mat", words: /^(?:(?:bar|bar mat|mat|speed rail|interlocking) )?strips?$/, has: /\b(?:strips?|rails?|taps?|troughs?)\b/i, code: "92972074" },
  { id: "bar-mat", words: /\bmat(?:s|ting)?$/, has: /\bmats?\b/i, code: "92972082" },
  // The name says it's both, and it's one product.
  { id: "stainless", words: /^polish$/, has: /\bpolish\b/i },
  { id: "stainless", words: /^cleaner$/, has: /\b(?:stainless|steel|metal) clean\w*|\bclean\w* (?:for )?(?:the |our )?(?:stainless|steel|metal)\b/i },
  { id: "blue-towel", words: /^wipe$/, has: /\bwet wipes?\b/i },
  { id: "blue-towel", words: /^(?:towel|cloth|rag)$/, has: /\b(?:towels?|cloths?|rags?)\b/i },
  { id: "dry-wipe", words: /\bcanisters?$/, has: /\bcanisters?\b/i, code: SHARED_CODE.code },
  { id: "dry-wipe", words: /\b(?:wipes?|rolls?|refills?)$/, has: /\b(?:wipes?|rolls?)\b/i, code: "6102274" },
  { id: "smartpower", words: /^(?:dish machine )?(?:detergent|soap)$/, has: /\b(?:detergents?|soap)\b/i },
  { id: "smartpower", words: /^presoak$/, has: /\bpre-?soak\w*/i },
  { id: "smartpower", words: /^rinse (?:additive|aid|agent)$/, has: /\brinse[ -](?:additives?|aids?|agents?)\b/i },
  { id: "smartpower", words: /^(?:solid |dish machine )?sanitizer$/, has: /\bsanitizers?\b/i },
  { id: "hand-dishwashing", words: /^(?:detergent|(?:dish|dishwashing|hand dish|sink) (?:soap|detergent)|dish(?:washing)? liquid)$/, has: /\b(?:dish\w*|detergents?|soap)\b/i },
  { id: "hand-dishwashing", words: /^presoak$/, has: /\bpre-?soak\w*/i },
  { id: "hand-dishwashing", words: /^(?:delimer|descaler|lime(?: scale)?(?: remover)?|(?:lime )?scale remover)$/, has: /\b(?:de-?lim\w*|descal\w*|lime|scale)\b/i },
  { id: "floor-care", words: /^(?:mop(?: head| bucket)?|floor(?: cleaning)? tool|tool)$/, has: /\b(?:mops?|tools?)\b/i },
  { id: "floor-care", words: /^(?:(?:hard )?floor )?(?:cleaner|soap)$/, has: /\b(?:cleaners?|soap)\b/i },
  // The softener is one part of a laundry program, and the program is what's listed.
  ...["aquanomic", "biocare"].flatMap((id) => [
    { id, words: /^(?:(?:fabric|laundry|linen) )?softener$/, has: /\bsoftener\b/i },
    { id, words: /$^/, has: /\b(?:laundry|linens?|detergents?|soaps?|chemicals?|(?:bed ?)?sheets?|towels|clothes|aquanomic|bio ?care)\b/i },
  ]),
  { id: "restrooms", words: /^(?:restroom )?suppl(?:y|ies)$/, has: /\b(?:(?:bath|rest|wash|comfort) ?rooms?|toilets?|urinals?|cr)\b.*\bsuppl\w+/i },
  { id: "restrooms", words: /^(?:(?:restroom|bathroom|toilet(?: bowl)?) )?cleaner$/, has: /\b(?:(?:bath|rest|wash|comfort) ?rooms?|toilets?|urinals?|cr)\b.*\bcleaners?\b/i },
  { id: "dishmachines", words: /^high temp(?: machine| dish machine)?$/, has: /\b(?:low[ -]?temp\w*|machines?|dish ?washers?)\b/i },
  { id: "dishmachines", words: /^low temp(?: machine| dish machine)?$/, has: /\b(?:high[ -]?temp\w*|machines?|dish ?washers?)\b/i },
  { id: "dishmachines", words: /^(?:conveyor|undercounter|rack|(?:single|double) rack)(?: dish machine)?$/, has: /\b(?:conveyors?|under-?counters?|racks?|machines?|dish ?washers?)\b/i },
  { id: "pest-elimination", words: /^(?:cockroach|roach|ipis)$/, has: /\b(?:cockroach\w*|roach\w*|ipis|pests?|bugs?|exterminat\w+)\b/i },
  { id: "pest-elimination", words: /^(?:rat|mouse|mice|rodent|daga)$/, has: /\b(?:rats?|mouse|mice|rodents?|daga|pests?|exterminat\w+)\b/i },
  { id: "pest-elimination", words: /^(?:(?:fruit|small|large) fly|fly|drainfly|langaw)$/, has: /\b(?:fly|flies|langaw|pests?|bugs?|exterminat\w+)\b/i },
  { id: "pest-elimination", words: /^(?:ant|langgam)$/, has: /\b(?:ants?|langgam|pests?|bugs?|exterminat\w+)\b/i },
  { id: "pest-elimination", words: /^(?:termite|anay)$/, has: /\b(?:termites?|anay|pests?|bugs?|exterminat\w+)\b/i },
  { id: "pest-elimination", words: /^(?:bed bug|surot)$/, has: /\b(?:bed ?bugs?|surot|pests?|exterminat\w+)\b/i },
];
/** The names inside a row: "hand dishwashing, no Scout" is still hand dishwashing. */
const INSIDE = new Map(PRODUCTS.filter((p) => p.inAsk && p.id !== "pest-elimination").map((p) => [p.id, [...(p.names ?? []), ...(p.models ?? [])].map((name) => [same(name), name] as const)] as const));
/** The row's names without the ones they turned down. No to Lime-A-Way is no to the solid one too. */
export const namesLeft = (p: Product, outs: string[]) => {
  const said = INSIDE.get(p.id) ?? [];
  const no = outs.filter((o) => said.some(([key]) => key === o) || o === "smartpower");
  return new Set(said.filter(([key]) => !no.some((o) => ` ${key} `.includes(` ${o} `))).map(([, name]) => name));
};
/** Every name inside a row they said no to, and the rows that no such name is the only reason for. */
export function namesOut(outs: string[]) {
  const names: string[] = [];
  const rows = new Set<string>();
  for (const [id, said] of INSIDE) {
    const about = outs.filter((o) => RULES.get(o)?.has(id));
    if (about.length === 0 || !about.every((o) => said.some(([key]) => key === o))) continue;
    const left = namesLeft(PRODUCTS.find((p) => p.id === id)!, about);
    names.push(...said.map(([, name]) => name).filter((name) => !left.has(name)));
    rows.add(id);
  }
  return { names, rows };
}
/** What only some of the names in the row are for. */
const JUST_FOR: [RegExp, RegExp][] = [
  [/\b(?:limeaway|lime|delimer|descaler|scale|calcium|hard water|buildup)\b/, /Lime/],
  [/\bpresoak\b/, /^Dip/],
];
/** Then a no is about somebody's health or faith. */
const ON_A_DIET = /\b(?:allerg\w*|intoleran\w*|celiac|diets?|vegan|vegetarian|halal|kosher|\w+[ -]free|cant (?:eat|have)|can['’]t (?:eat|have)|religio\w*)\b/i;
/** What each of those packs is called when "only" leaves it out. */
const OTHER_HALF: Record<string, string> = { "92972074": "strip", "92972082": "mat", [SHARED_CODE.code]: "canister", "6102274": "wipe" };
/** What's only a part of some rows is all there is to these. */
for (const id of ["solid-power-xl", "bar-glass", "aquanomic", "biocare"]) for (const words of ["detergent", "soap"]) rule(words, id);
for (const id of ["orange-force", "stainless", "sink-surface"]) rule("cleaner", id);
for (const words of ["presoak", "tool"]) rule(words);
for (const id of ["aquanomic", "biocare"]) for (const words of ["softener", "laundry softener", "linen softener"]) rule(words, id);
const ONLY_NEAR = /\b(?:only|just|strictly)\b/i;
const CODE = String.raw`\d{4}-\d\d-\d\d|\d{7,8}`;
const WISH = String.raw`(?:(?:want|need|take|send|in|the|a|an|your|our|code|number|#)\s+){0,3}`;
const ONLY_CODE = new RegExp(String.raw`\b(?:only|just|strictly)\s+${WISH}#?(${CODE})\b|\b(${CODE})\s*,?\s+(?:please\s+|pls\s+)?(?:only|strictly)\b`, "gi");
const KIND = String.raw`(?:[a-z]+\s+){0,2}(?:strips?|mats?|canisters?|rolls?|wipes?|refills?)`;
const ONLY_KIND = new RegExp(String.raw`\b(?:only|just|strictly)\s+${WISH}(${KIND})\b|\b(${KIND})\s*,?\s+(?:please\s+|pls\s+)?(?:only|strictly)\b`, "gi");
const PRINTED = PRODUCTS.flatMap((p) => [p.name, ...(p.names ?? []), ...(p.models ?? [])]);

/** The codes of one size, as printed on any row. */
const sized = (said: string) => PRODUCTS.flatMap((p) => p.packs ?? []).filter((k) => sameSize(said, k.size) || (k.also && sameSize(said, k.also))).map((k) => k.code ?? SHARED_CODE.code);
/** The codes of every size named in it: "the 2.5 gal instead". */
export const sizesIn = (text: string) => new Set((text.match(new RegExp(SIZED, "gi")) ?? []).flatMap(sized));

const AT_LEAST = "(?<![\\d-])";
const IN_PIECES = [...PACK_CODES.values()].map((code) => [new RegExp(`${AT_LEAST}${[...code.replace(/\D/g, "")].join("[\\s-]?")}(?![\\d]|-\\d)`, "g"), code] as const);
const HELLO = /^\s*(?:hi|hello|hey|hafa adai|please|pls|plz|thanks|thank you|thx|ty|salamat(?: po)?)(?: (?:there|sales(?: (?:team|desk|dep(?:t|artment)|office|reps?))?|team|guys|folks|ecolab|everyone))?(?=[\s,.!:;-])[\s,.!:;-]*(?=\S)/i;
const THANKS = /(?<!\b(?:not|not for|but|or|and|say)\b)(?:[\s,.!;:-]+)(?:please|pls|plz|(?<!\bno\W+)(?:many )?thanks(?: so much| a lot| again)?|(?<!\bno\W+)thank you(?: so much| very much)?|thx|ty|salamat(?: po)?|si yu['’]?us ma['’]?[aå]se['’]?|for now|this time|today|on this order|hi|hello)[\s.!]*$/i;
/** "-Joe", "Thanks! -Joe at Proa": who's writing isn't a no. A name of ours after the dash still is. */
function unsigned(text: string): string {
  const who = signature(text);
  const name = who.split(/@|\b(?:from|at|with|of)\b/)[0]!;
  return who && !new RegExp(String.raw`\b${BRANDS}\b`, "i").test(plain(who)) && !tokens(corrected(name)).some((w) => RULES.has(w) || NOT_SAID.has(w)) ? text.slice(0, -who.length) : text;
}
/** Manners, before or after, never change what's asked for. */
function plainly(query: string): string {
  let text = query;
  for (let was = ""; was !== text; ) {
    was = text;
    text = unsigned(text).replace(HELLO, "").replace(THANKS, "");
  }
  return text.trim() ? text : query;
}

const THING = String.raw`((?:(?!\b(?:for|with|by|in|and|plus|but|to|please|pls|instead|need|want)\b)(?:[^,.;!?\n]|\.(?=\d))){3,40}?)`;
const ENDS_IT = String.raw`(?=\s*(?:$|[,.;!?\n]|\b(?:and|plus|please|pls|instead|thanks?|for (?:the |this )?(?:next|week\w*|now|today|tomorrow|order))\b))`;
const A_SWAP = String.raw`(?<!\b(?:don['’]?t|not|never|no|won['’]?t|can['’]?t|without) (?:\w+ )?)\b`;
const TRADES: [RegExp, wanted: 1 | 2][] = [
  // "Swap quat in for the bleach", "sub in quat for bleach": the first is what they want.
  [new RegExp(String.raw`${A_SWAP}(?:swap|sub|substitute|switch|trade)(?:ping|bing|ing)? ${THING} in for ${THING}${ENDS_IT}`, "gi"), 1],
  [new RegExp(String.raw`${A_SWAP}(?:swap|sub|substitute|switch|trade)(?:ping|bing|ing)? in ${THING} for ${THING}${ENDS_IT}`, "gi"), 1],
  [new RegExp(String.raw`${A_SWAP}(?:sub|substitute)(?:bing|ing)? ${THING} for ${THING}${ENDS_IT}`, "gi"), 1],
  // "Swap our bleach out for quat".
  [new RegExp(String.raw`${A_SWAP}(?:swap|switch|trade|change)(?:ping|ing)? ${THING} out (?:for|with) ${THING}${ENDS_IT}`, "gi"), 2],
  // "Substitute bleach with quat", "not bleach but quat": the second.
  [new RegExp(String.raw`${A_SWAP}(?:sub|substitute|replace|swap(?: out)?|switch(?: out)?)(?:bing|ing)? ${THING} (?:with|by) ${THING}${ENDS_IT}`, "gi"), 2],
  [new RegExp(String.raw`(?<=^|[,.;!\n]\s*|\b(?:we|i) (?:want|need) )not (?!(?:just|only|sure|urgent|too|very|so|that|this|now|today|yet)\b)${THING} but ${THING}${ENDS_IT}`, "gi"), 2],
  [new RegExp(String.raw`\b(?:returning|sending back|(?:we |i )?already (?:have|got)) ${THING}\s*[,.;]\s*(?:(?:we|i|so|but|and) )*(?:need|want|looking for|send(?: me| us)?|get(?: me| us)?) ${THING}${ENDS_IT}`, "gi"), 2],
];
/** Each trade as an order for the one they want, with a no to the other at the end. */
function traded(text: string): string {
  const gone: string[] = [];
  const bare = (said: string) => said.replace(/^(?:(?:the|a|an|some|my|our|your|\d+ ?(?:cases?|cs|box(?:es)?|pails?|packs?)?(?: of)?) )+/i, "").trim();
  const rows = (said: string) => RULES.get(same(corrected(bare(said).replace(/\uE001/g, " and "))));
  let left = text.replace(/\b(sinks?) and (surfaces?)\b/gi, "$1\uE001$2");
  for (const [says, wanted] of TRADES)
    left = left.replace(says, (all, a: string, b: string) => {
      const [wish, out] = wanted === 1 ? [a, b] : [b, a];
      const [want, no] = [rows(wish), rows(out)];
      // "Replace the sanitizer with bleach": bleach is one, so the no can't be a plain one.
      if (!want || !no || [...want].some((id) => no.has(id) && id !== "smartpower")) return all;
      gone.push(bare(out));
      return `need ${wish}`;
    });
  return (gone.length > 0 ? `${left}${gone.map((out) => `\nno ${out}`).join("")}` : left).replace(/\uE001/g, " and ");
}
/** "Why is there no quat", "how come no quat", "u have no quat?": they want it. */
const WHY_NO = /\b(?:why|how come)(?:['’]s| is| are)?(?: there(?:['’]?s| is| are)?| (?:you|u)(?: guys)?(?: have| got)?)? no (?=[a-z])(?![^?!.,;\n]*\b(?:in|at|on|from|out|coming|left|water(?! filt)|heat|pressure|power|steam|suds|working)\b)/gi;
const NONE_IN_TAGALOG = new RegExp(String.raw`\b(?:na )?(?:wala|walang|wlang|wla|hindi|hnd[ie]|di) (?:ng |ang |na |yung )?(?=(?:the )?${BRANDS}\b)`, "gi");
const WANTED = String.raw`\s*[,.;!\n]*\s*(?:(?:but|and|so|we|i|they|should have been|actually|really|please|pls) )*(?:wanted|want|need(?:ed)?|meant(?: to (?:get|order|buy))?|supposed to (?:be|get)|looking for|send)(?: us| me| you to send)? (?=\S)`;
const WRONG_ONE = new RegExp(String.raw`\b(?:(?:we|i|you|they|u|someone|the (?:cook|chef|manager)) )?(?:accidentally |mistakenly )?(?:ordered|bought|got|sent(?: us| me)?|received|delivered|were sent)(?: us| me)? ([^,.;!?\n]{3,40}?) (?:by mistake|by accident|accidentally|on accident)${WANTED}|\b(?:(?:we|i|you|they|u) )?(?:accidentally|mistakenly) (?:ordered|bought|got|sent(?: us| me)?|received|delivered) ([^,.;!?\n]{3,40}?)${WANTED}`, "gi");
const WRONG_ITEM = new RegExp(String.raw`\b(?:(?:we|i|you|they|u) )?(?:ordered|bought|got|sent(?: us| me)?|received|delivered) ([^,.;!?\n]{3,40}?) (?:by mistake|by accident|accidentally|on accident)${WANTED}([^,.;!?\n]{3,40}?)(?=\s*(?:$|[,.;!?\n]))`, "gi");
const FED_UP = /^\W*(?:(?:the|our|my) )?(?:(?:staff|crew|team|cooks?|servers?|guys|everyone|everybody|we|i|im|i'm|we're)(?: all)? )?(?:(?:is|are|got|getting|am) )?(?:so |really |just )?(?:sick|tired) (?:and tired )?of (?:(?:the|our|this|that|using) )*(?:old|current|same) ([^,.;!?\n]{3,40}?)\s*[,.;!\n]+\s*(?=(?:(?:so|and|we|i) )*(?:need|want|looking for|send|do you|can)\b)/i;
/** One of ours by its own name, not "the old soap". */
const namesOne = (said: string) => new RegExp(String.raw`\b(?:${IN_FULL}|${GOES_BY})`, "i").test(corrected(said)) && !ON_MANY.test(same(corrected(said)));
/** An item here by any word for it, and nothing else said about it. */
const rowsFor = (said: string) => {
  const key = same(corrected(said.replace(/^\s*(?:(?:the|a|an|some|any|my|our|your|that|those|this|these) )*/i, "").trim()));
  return ON_MANY.test(key) ? undefined : RULES.get(key);
};
/** Two items with no row in common, so a no to one says nothing about the other. */
const apart = (one: string, other: string) => {
  const [a, b] = [rowsFor(one), rowsFor(other)];
  return !!a?.size && !!b?.size && ![...a].some((id) => b.has(id));
};
const TO_THE_END = String.raw`([^,.;!?\n]{3,40}?)(?=\s*(?:$|[,.;!?\n]))`;
/** "Last guy sent degreaser, we need hand soap not that". */
const NOT_WHAT_CAME = new RegExp(String.raw`\b(?:the )?(?:last|other|old|new) (?:guy|vendor|supplier|company|distributor|driver) (?:sent|brought|gave)(?: us| me)? ([^,.;!?\n]{3,40}?)\s*[,.;]\s*(?:(?:but|and|so|we|i) )*(?:need|want|wanted) ([^,.;!?\n]{3,40}?),? not (?:that|those|it)(?=\s*(?:$|[,.;!?\n]))`, "gi");
/** "Degreaser no, hand soap": the no is about what's before it. */
const NO_AFTER = new RegExp(String.raw`(^|[,.;\n]\s*)([^,.;!?\n]{3,40}?) no\s*[,;]\s*${TO_THE_END}`, "gi");
/** "Don't cancel the hand soap": they still want it. */
const STILL_ON = new RegExp(String.raw`\b(?:don['’]?t|do not|never) (?:cancel|remove|skip) ${TO_THE_END}`, "gi");
const NONE_OF_THAT = new RegExp(String.raw`\bnone of (?:that|those|the|this|these|your) ${TO_THE_END}`, "gi");
/** "No fewer than six per pack": how many come in one, which is theirs to ask about. */
const NO_FEWER = /\b(?:no|not) (?:fewer|less) than (?=(?:\d+|[a-z]+) (?:per|to a|in a) (?:pack|case|box)\b)/gi;
const HALF = String.raw`(?:(?:the|any|those|dry|empty|bar|reusable) )*(canisters?|rolls?|wipes?|refills?|mats?)`;
const sameHalf = (one: string, other: string) => /^c/i.test(one) === /^c/i.test(other) && /^m/i.test(one) === /^m/i.test(other);
/** "No wipes, just empty canisters": the no and the only are about the two halves of one row, so the only says it all. */
export const justHalf = (query: string) =>
  query
    .replace(new RegExp(String.raw`\b(?:no|not|without|skip|dont (?:want|need)|don['’]t (?:want|need)) ${HALF}\b[\s,.;]*(?:but |and )?(?=(?:just|only) (?:need |want )?${HALF}\b)`, "gi"), (all, no: string, wish: string) => (sameHalf(no, wish) ? all : ""))
    .replace(new RegExp(String.raw`\b((?:just|only) (?:need |want )?${HALF}|${HALF},? only)\b[\s,.;]*(?:and |but )?(?:no|not|without|skip) ${HALF}\b`, "gi"), (all, kept: string, a: string | undefined, b: string | undefined, no: string) => (sameHalf(no, (a ?? b)!) ? all : kept));
/** "No big drum": the 15 gal is the one that comes in it. */
const BIG_DRUM = /\b(no|not|without|skip|minus|except) ((?:(?:the|any|a|those) )*)(?:(?:big|large|huge|giant|heavy) )*(?:drums?|barrels?)\b/gi;
/** For matching only: "witout" and "-bleach" say no, and "6117-781" is one code. A list with a dash on each line says no to nothing. */
export function tidy(query: string): string {
  query = justHalf(plainly(query))
    .replace(BIG_DRUM, "$1 $215 gal")
    .replace(WHY_NO, "do you have ")
    .replace(/\b(stainless) (?:steal|stell|steele|stele)\b/gi, "$1 steel")
    // "Need sum bleach 4 da weekend".
    .replace(/\b(need|want|get|send) sum (?=[a-z])/gi, "$1 some ")
    .replace(/\b(?:4|for) da (?=[a-z])/gi, "for the ")
    // "Wala bleach", "sanitizer na walang chlorine".
    .replace(NONE_IN_TAGALOG, "no ")
    // "We ordered Ultra San by mistake, wanted Oasis 146."
    .replace(WRONG_ONE, (all, before: string | undefined, after: string | undefined) => (namesOne(before ?? after!) ? `no ${before ?? after}, need ` : all))
    // "We ordered degreaser by mistake, wanted hand soap."
    .replace(WRONG_ITEM, (all, came: string, wish: string) => (apart(came, wish) ? `no ${came}, need ${wish}` : all))
    .replace(NOT_WHAT_CAME, (all, came: string, wish: string) => (apart(came, wish) ? `no ${came}, need ${wish}` : all))
    .replace(NO_AFTER, (all, start: string, out: string, wish: string) => (apart(out, wish) ? `${start}no ${out}, need ${wish}` : all))
    .replace(STILL_ON, (all, item: string) => (rowsFor(item)?.size ? `need ${item}` : all))
    .replace(NONE_OF_THAT, (all, item: string) => (rowsFor(item)?.size ? `no ${item}` : all))
    .replace(NO_FEWER, "")
    // One name, however it's joined.
    .replace(/\bsinks?\s*(?:&|\+|\/|\band\b|\bn\b)\s*surfaces?\b/gi, "sink and surface");
  query = traded(query)
    // "No bug spray, just the roach program": it's the spray they don't want.
    .replace(/\b(no|not|without|dont want|don['’]t want|skip) (?:the |any )?(?:bugs?|roach(?:es)?|insects?|ants?|fly|flies|pests?) (?=(?:sprays?|spraying|foggers?|bombs?)\b)/gi, "$1 ")
    // "Staff got sick of the old soap, need new hand soap": why they're asking.
    .replace(FED_UP, (all, thing: string) => (namesOne(thing) ? all : ""));
  const listed = (query.match(/^\s*[-•*]\s*(?=\S)/gm) ?? []).length > 1 ? query.replace(/^(\s*)[-•*]\s*(?=\S)/gm, "$1") : query;
  return IN_PIECES.reduce((t, [pieces, code]) => t.replace(pieces, code), spellNo(listed).replace(/(^|[^\w])['’]?cept\b/gi, "$1except").replace(/\bc\/s\b/gi, "cs").replace(/\bif (?:you|u|yall) (?:have|got|carry|stock) (?:it|them|that|those|any)\b[\s,.;]+if not,?\s+/gi, ", or ").replace(/(?<=\S[^\S\n]+)[-\u2212](?=[a-z]{3})/gi, "no "));
}

/** Every row a part of the request could be about, for a no that can't be read: "soap, nothing by hand". */
export function about(part: string): Set<string> {
  const ids = new Set<string>();
  const words = part.trim().split(/\s+/).slice(0, 30);
  for (let at = 0; at < words.length; at += 1)
    for (let n = 1; n <= 5 && at + n <= words.length; n += 1) {
      const said = words.slice(at, at + n).join(" ").replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
      const right = corrected(said);
      for (const id of RULES.get(same(right)) ?? []) ids.add(id);
      for (const [place, , rows] of USED_FOR) if (place.test(right)) for (const id of rows) ids.add(id);
      if (BY_HAND.test(right)) for (const id of ["hand-dishwashing", "hand-care"]) ids.add(id);
    }
  return ids;
}

interface RuledOut {
  /** "Everything except laundry": every other row. */
  others: boolean;
  ids: Set<string>;
  /** Codes of the packs they don't want, on rows they might. */
  packs: Set<string>;
  /** The sizes they'll take, when they said only. */
  only: string[];
  /** Each thing they said no to, by the words it goes by. */
  outs: string[];
  /** Items with a quality no row says anything about: "ammonia-free glass cleaner". */
  unproven: string[];
  rest: string;
  unread: boolean;
  /** What they said no to that only describes the thing: "no spray". No row says either way. */
  cant: string[];
  /** Things they said no to that aren't on this page anyway: "gloves". */
  notHere: string[];
  /** Rows that are both what they want and what they don't, in one product. */
  both: Set<string>;
}

/** "Everything except laundry", "all but the bleach", "the whole list minus towels". Not "we have everything except bleach", which is an order for it. */
const EVERYTHING = /^\W*(?:(?:hi|hello|hey|we|i|we['’]?ll|i['’]?ll|need|want|send|get|give|show|order|quote|price|me|us|please|pls|can|could|you|for|just|like|to|list|take|a|one|1|case|of|each|would|have) )*(?:every ?thing|every (?:one|item|product|kind)|all(?: (?:of (?:it|them)|(?:(?:the|your) )?(?:stuff|products|items|things|kinds)))?|(?:(?:the|your) )?(?:whole|entire|full|complete) (?:list|lot|page|catalog(?:ue)?|menu|order|thing|line ?up|selection|range))(?: (?:you|u|yall)(?: guys)? (?:have|got|sell|carry|list|offer))?(?: (?:on|in|from) (?:the|your|this) (?:list|page|site|website|menu|catalog))?,? (?:except(?:ing)?(?: for)?|but(?: not| no)?|besides|minus|other than|apart from|aside from|excluding|exclude|without|less|save for|and no|no|not|skip|leave out) (?=\S)/i;
/** Before "everything except" itself, this is what already came. */
const CAME = /^\W*(?:we|i) have\b/i;
/** The groups on this page, by what a kitchen calls them. */
const GROUPS: [RegExp, string][] = [
  [/^(?:for )?(?:the )?(?:dish ?(?:machine|washer)|machine|dish ?washing|dish(?:es)?|dish ?pit) (?:stuff|supplies|chemicals?|products?|things?|section|group)$/i, "dish-machine"],
  [/^(?:for )?(?:the )?(?:sinks (?:and|&|n) surfaces?|sinks? (?:and|&|n) surfaces)(?: (?:stuff|supplies|products?|things?|section|group))?$/i, "sinks"],
  [/^(?:for )?(?:the )?bar(?: (?:stuff|supplies|products?|things?|items?|section|group))?$/i, "bar"],
  [/^(?:for )?(?:the )?(?:laundry|linens?)(?: (?:stuff|supplies|chemicals?|products?|things?|items?|section|group))?$/i, "laundry"],
  [/^(?:for )?(?:the )?hands?(?: (?:stuff|supplies|products?|things?|items?|section|group))?$/i, "hands"],
  [/^(?:for )?(?:the )?pests?(?: (?:stuff|supplies|products?|things?|programs?|services?|section|group))?$/i, "pests"],
];
/** Said by themselves, these are on more rows than they're the name of. */
const ON_MANY = /^(?:detergent|soap|sanitizer|cleaner|chemicals?|solid|liquid|wipe|towel|presoak|strip|dispenser|foam|gel|delimer|rinse aid|rinse additive|rinse agent)$/;

/** The last few answers, since one search asks more than once. */
const ANSWERED = new Map<string, RuledOut>();
export function ruledOut(query: string, { no = true } = {}): RuledOut {
  const key = `${no} ${query}`;
  let found = ANSWERED.get(key);
  if (!found) {
    if (ANSWERED.size > 200) ANSWERED.clear();
    ANSWERED.set(key, (found = read(query, no)));
  }
  return found;
}

const FEW = String.raw`[^,;.\n]{3,60}?`;
const INSTEAD = new RegExp(String.raw`(?:\b(?:but|so|and) (?:(?:just|please|pls|can (?:you|we|u)) )?)?\b(?:replac(?:e|ing)|swap(?:ping)?|trad(?:e|ing)|chang(?:e|ing)|switch(?:ing)?)(?: out| from)?\s+(${FEW})\s+(with|for|to|by)\s+(\S+(?: \S+){0,3})`, "gi");
const OVER = new RegExp(String.raw`\b(?:prefer|like|want|take|choose|rather (?:have|use|get|buy))\s+(${FEW})\s+(?:over|to|than)\s+(\S+(?: \S+){0,3})`, "gi");
const HAVE = new RegExp(String.raw`(?:\b(?:we|i)(?:['’]ve)?\s+)?\b(?:(?:already|still) (?:have|got|have got|bought)|have (?:enough|plenty(?: of)?|lots of))\s+(?:enough |plenty of |(?:lots|tons|loads) of |a (?:ton|lot|bunch) of |some |the |our )?(${FEW})\s*(?:[,;.]|\b(?:but|so|and|just)\b)\s*(?=[^\n]*?\b(?:need|want|looking|only|send|order|get|\d+ (?:cases?|cs|pails?|box(?:es)?|packs?))\b(?! (?:more|another)\b))`, "gi");
const NONE_OF = /(?<![\w&™®-])((?:[\w&™®-]+\s+){0,4}[\w&™®-]+)\s*(?:\s[x×*]\s?0|\s?(?:qty|quantity)\s?:?\s?0|\s?[:=]\s?0|\s-\s0)(?![\d.]|\s?ppm)/gi;
const FREE_ITEM = /(^|[,;\n]\s*|\b(?:and|need|want|order|get|some)\s+)([a-z]+)[ -]free ((?:[a-z]+ ){0,3}?[a-z]{3,})(?=\s*(?:[,;\n]|\band\b))/gi;
/** "Bleach + quat free": the one before the "and" is out as well. A count before it makes it an item. */
const BOTH_FREE = /(^|[^\w]|\s)((?:(?!and\b|or\b|n\b)[a-z]+ (?:\d{2,3} )?){0,3}?(?!and\b|or\b|n\b)[a-z]+(?: \d{2,3})?)(?:[ -]free)?\s*(?:\+|&|,|\/|\band\b|\bor\b|\bn\b)\s*((?:(?!and\b|or\b|n\b)[a-z]+ ){0,2}[a-z]+(?: \d{2,3})?)[ -]free\b/gi;
/** The same with two names in full: "SMARTPOWER and ES-2000HT free". */
const anyOf = (names: string[]) =>
  [...new Set(names.map((name) => name.replace(/[™®]/g, "").trim()))]
    .sort((a, b) => b.length - a.length)
    .map((name) => name.split(/[\s-]+/).map((w) => (w === "&" ? "(?:&|and)" : w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("[\\s-]*"))
    .join("|");
const PRODUCT_NAMES = [...PRODUCTS.flatMap((p) => [...(p.inAsk ? [] : [p.name.replace(/\(.*\)/, "")]), ...(p.names ?? []), ...(p.models ?? [])]), "Sink and Surface", "Oasis 146", "Aquanomic 2.0", "BioCare"];
/** The names with an "and" in them. */
const JOINED_NAME = new RegExp(String.raw`\b(?:${anyOf([...PRODUCT_NAMES, "interlocking bar mat and strips"].filter((name) => /&|\band\b/i.test(name)))})\b`, "gi");
const IN_FULL = anyOf([...PRODUCT_NAMES, "bleach", "chlorine", "quat", ...NOT_SAID]);
/** "Please take out the bleach", not "a filter to take out chlorine". */
const TAKE_OUT = new RegExp(String.raw`(?<!\b(?:to|that|which|can|will|does|do|it|filters?) )\b(?:take|pull) (?:out (?:the |my |any )?(${IN_FULL}|hand soap)|(?:the |my |any )?(${IN_FULL}|hand soap) out\b(?! of\b))(?![\w-])`, "gi");
const IN_STOCK = new RegExp(String.raw`(?:^|(?<=[,.;!\n]))\s*(?:(?:we|i)(?:['’]ve)?\s+)?(?:have|got)\s+(?:the |some |enough |our )?(${IN_FULL}|hand soap|blue towels?|dry wipes?|bar mats?)™?\s*(?:in stock|here|on hand)?\s*[,.;!\n]\s*(?=(?:(?:so|but|and|we|i|just|please|pls|can|u|you)\s+)*(?:need|want|send|order|get|bring)\b(?!(?:\s+(?:\d+|a|some|few|another|more))*\s+(?:more|another|cases?|cs|pails?|box(?:es)?)\b(?!\s+(?:of\s+)?(?!(?:please|pls|thanks|asap|today|now|by|for)\b)\w)))`, "gi");
/** What a row goes by in a kitchen: "dry wipes", "bar mats". */
const GOES_BY = `(?:${anyOf(PRODUCTS.flatMap((p) => WORDS[p.id]!.is))})(?:e?s)?`;
/** "Bleach and quat, drop the quat." "Drop the bleach at the back door" is a delivery, and "remove grease" is a job. */
const DROPPED_IT = new RegExp(String.raw`(?<!(?:n['’]t|\b(?:do|does|did|ca|wo|have|should|could|would)nt|\bnot|\bnever|\bto|\byou|\bu|\bcan|\bthat|\bwill) )\b(?:(?:drop|cancel|ditch|nix|scrap|scratch|axe|lose) (?:the |my |our |that |those )?(${IN_FULL}|${GOES_BY})|(?:remove|delete|strike|take off|pull) (?:the |my |our |that |those )?(${IN_FULL}|hand soap|blue towels?|dry wipes?|bar mats?))™?(?: order)?(?=\s*(?:$|[.,;!?\n]|\b(?:and|but|please|pls|thanks?|from (?:the|my|our|this)|for now|this time|instead|actually)\b))`, "gi");
/** "Cancel the degreaser keep the soap": the first goes, and what comes after "keep" is wanted. */
const KEEP = String.raw`(?:keep|send|add|just|only|double(?: up)?(?: on)?|get|bring|order|need|want|give (?:me|us))`;
/** "Don't cancel", but not "detergent, cancel". */
const DO_NOT = String.raw`(?<!\b(?:\w+n['’]t|(?:do|does|did|ca|wo|is|are|was|have|should|could|would)nt|not|never)\b[^,;.!?\n]*)`;
const TRADED = new RegExp(String.raw`${DO_NOT}(?<!\b(?:to|you|u|can|that|will|please|pls) (?=drop))\b(?:drop(?! off\b)|cancel|ditch|nix|scrap|scratch|axe|lose) (?:(?:the|my|our|that|those|these|all) )*((?:[^,;.!?\n]|\.(?=\d)){2,60}?)\s*(?:[,;.!]\s*|\s[-–—]\s|\s)(?:(?:and|but|then|so|please|pls|instead|we|i|you can) )*${KEEP}\s+(?:(?:me|us|the|my|our|an?|extra|some|more|up|on)\s+)*(?=[\w#])`, "gi");
/** The same with the no at the end: "keep the soap, cancel the degreaser". */
const DROPPED_LAST = new RegExp(String.raw`${DO_NOT}(?<!\b(?:to|you|u|can|that|will) (?=drop))\b(?:drop(?! off\b)|cancel|ditch|nix|scrap|scratch|axe|lose) (?:(?:the|my|our|that|those|these|all) )*((?:[^,;.!?\n]|\.(?=\d)){2,40}?)(?=\s*(?:$|[,;!?\n]|\.(?!\d)|\b(?:and|but|please|pls|thanks?|for now|this time|instead|actually)\b))`, "gi");
const KEPT = /(^|[,;.!\n]\s*|\b(?:and|but|then|so|please|pls|just)\s+)(?:keep|double(?: up)?(?: on)?|add)\s+(?:(?:the|my|our|an?|extra)\s+)+(?!.*\b(?:away|out|off|back|yourself)\b)(?=\w)/gi;
/** "Hold the bleach." Not "hold the bleach for me until Friday". */
const HOLD = new RegExp(String.raw`${DO_NOT}\bhold (?:off on )?(?:the|any|all) ((?:[^,;.!?\n]|\.(?=\d)){2,40}?)(?=\s*(?:$|[,;!?\n]|\.(?!\d)|\b(?:and|but|please|pls|thanks?)\b))`, "gi");
const AMOUNT = String.raw`\s+(?:x\s?)?\d{1,3}(?![\w.-])`;
const COUNTED_NAME = String.raw`(?:${IN_FULL}|${GOES_BY})[™®]?${AMOUNT}`;
/** "Solid Power XL 3 dish machines 1": each number ends its item. */
export const ENDS = new RegExp(String.raw`(?<![\w-])(${COUNTED_NAME})(?=\s+${COUNTED_NAME})`, "gi");
/** "Bleach x2 dish machine", "hand soap 2 cs sanitizer": one amount ends its item too, when what comes next is something else. "Sanitizer 2 cs quat" is one item. */
const ENDS_ONE = new RegExp(String.raw`(?<![\w-])(${IN_FULL}|${GOES_BY})([™®]?\s+(?:x\s?\d{1,3}|\d{1,3}\s?(?:x|cases?|cs|ctns?|cartons?|box(?:es)?|bx|packs?|pks?|pails?|jugs?|bottles?|drums?|rolls?)))(?=\s+(${GOES_BY}|${IN_FULL})(?![\w-]))`, "gi");
export const endEach = (text: string) =>
  /^\W*(?:(?:hi|hello|we|i|need|want|send|get|order|me|us|please|pls|a|an) )*(?:x\s?)?\d/i.test(text)
    ? text
    : text.replace(ENDS_ONE, (all, said: string, _: string, next: string) => {
        const [a, b] = [said, next].map((words) => RULES.get(same(corrected(words))) ?? new Set<string>());
        return a!.size > 0 && b!.size > 0 && !(/^(?:quats?|bleach|chlorine|clorox)$/i.test(next) && [...b!].every((id) => a!.has(id))) ? `${all}\n` : all;
      });
/** "The floor cleaner from last week's list." */
const FROM_THE_LIST = /\s+(?:(?:from|off|on|in|for) )?(?:(?:the|my|our|this|that|last|next|yesterday['’]?s?|today['’]?s?) )+(?:(?:last|next|week|month|time)(?:['’]?s)? ?)*(?:list|order|cart|quote|invoice|delivery|one|week|month|time)?$/i;
/** Dropping, losing or cutting one of these is the job. */
const JOB = /^(?:grease|lime|lime scale|scale|stain|calcium|buildup|roach|cockroach|ant|fly|rat|mouse|mice|rodent|bug|bed bug|termite|insect|pest|hotel|bar|water|staff)$/;
/** After a no, washing by hand is Hand dishwashing. */
const BY_HAND = /^(?:(?:ones?|kind|type|stuff|something|anything) )?(?:(?:meant |made |used |good )*(?:for|to) )?(?:(?:the |our |my )?(?:(?:use|wash(?:ing)?|clean(?:ing)?|do(?:ing)?|scrub(?:bing)?|soak(?:ing)?) )?(?:(?:the |our |my )?(?:dish(?:es)?|dish ?wash(?:ing)?|pots?(?: (?:and|&|n) pans?)?|pans?|plates?|glass(?:es)?|them|it|things|stuff) )?by[ -]hand|(?:the )?hand[ -]?(?:dish[ -]?)?(?:wash(?:ing|ed)?)(?: (?:the |our )?(?:dish(?:es)?|pots?(?: (?:and|&|n) pans?)?|pans?))?|(?:the )?manual(?:ly)?(?: (?:dish ?)?(?:wash(?:ing)?|ware ?washing))?)\b(?! ?(?:sinks?|stations?|signs?)\b)((?: (?:dish )?(?:soaps?|detergents?|liquid|cleaners?))?)/i;
/** "The kind for the machine", "meant for laundry". */
const USED_IN = /^(?:(?:ones?|kind|type|stuff|something|anything) )?(?:(?:that(?:['’]?s| is| goes)?|which is|goes) )?(?:(?:meant|made|used|good|intended|to use|to be used|use) )*(?:for|in|with|on)(?: (?:use|using) (?:in|on|with))? (?:(?:the|our|my|your|a|an|any) )?(?=\w)/i;
/** What only says more about a thing, and no row here says. Never what's in it, how it smells, or whether it's safe. */
const DESCRIBES = String.raw`(?:sprays?|spraying|aerosols?|sprayers?|powder(?:s|ed|y)?|pellets?|tablets?|pods?|packets?|sachets?|granules?|crystals?|fogg(?:ing|ers?)|tenting|traps?|glue ?boards?|black|white|red|green|yellow|pink|purple|brown|gr[ae]y|clear|colou?red|striped|plain|plastic|rubber|cotton|paper|metal|wood(?:en)?|microfiber|vinyl|mesh|small(?:er)?|big(?:ger)?|large[r]?|huge|tiny|mini|jumbo|giant|tall|short|long|wide|narrow|thin(?:ner)?|thick(?:er)?|flimsy|rough|scratchy|soft|stiff|heavy|light(?:weight)?|slippery|sticky|stretchy|bulky|noisy|loud|messy|watery|runny|generic|off[ -]?brand|name[ -]?brand|store[ -]?brand|imported|refurbished|second[ -]?hand|cheap(?:er|est|y|o)?|expensive|pricey|fancy|basic|household|home|residential|domestic|consumer|retail|disposable|reusable|washable|monthly|weekly|round|square|folded|rolled|refillable|battery|electric|manual|portable|countertop|built[ -]?in|gels?|gel[ -]type|lotions?|creams?|creamy|pastes?|sticks?|cubes?|blocks?|pucks?|flakes?|foam(?:s|y|ing)?|refills?|concentrate(?:d|s)?|diluted|pre-?mix(?:ed)?|pre-?diluted|ready[ -](?:to|for)[ -]use|rtu|ready[ -]?made|pumps?|triggers?|aerosol cans?|spray cans?|spray bottles?|bulk|loose|single[ -]use|individual(?:ly wrapped)?|travel[ -]?size|pocket[ -]?size|heavy[ -]duty|light[ -]duty|industrial|commercial|professional|hospital[ -]grade|wall[ -]?mount(?:ed)?|freestanding|standing|plug[ -]in|corded|cordless|digital|textured|smooth|fluffy|linty|quilted|ribbed|padded|cushioned|absorbent|fast[ -]drying|quick[ -]dry(?:ing)?|teal|navy|beige|tan|gold|dark|bright|printed|branded|patterned|used|old|new|automated|hanging|removable|stackable|solid[ -]colou?r)`;
const DESCRIBING = new RegExp(String.raw`^((?:(?:too|so|very|super|really|that|the|a|an|any)\s+)*${DESCRIBES}(?:\s*(?:,|\bor\b|\band\b|\bnor\b|\/)\s*(?:the\s+|no\s+)?${DESCRIBES})*)(?:\s+(?:ones?|kinds?|types?|stuff|versions?|colou?rs?|sizes?|brands?|form|drums?|pails?|bottles?|jugs?|cans?|packs?|boxes)){0,2}(?=\s*(?:$|[,.;!?\n)]|\b(?:please|pls|plz|thanks?|thank you|thx|but|and we|and i)\b))`, "i");
/** Everyday things that aren't on this page. A no to one of these changes nothing that is. */
const ELSEWHERE = String.raw`(?:(?:rubber |latex |nitrile |vinyl )?gloves?|napkins?|tissues?|(?:toilet|paper) towels?|toilet paper|(?:trash|garbage|plastic|paper) bags?|bags?|(?:can )?liners?|(?:paper |plastic )?(?:cups?|lids?|straws?|plates?|bowls?)|forks?|spoons?|knives|utensils|cutlery|foil|(?:plastic |cling )?wrap|sponges?|(?:scrub(?:bing)?|scouring) pads?|steel wool|brooms?|brush(?:es)?|dust ?pans?|(?:mop )?buckets?|squeegees?|masks?|aprons?|hair ?nets?|goggles|air fresheners?|spray bottles?|holders?|carts?|baskets?|candles?|box(?:es)?|labels?|stickers?|trays?|carriers?|(?:cup )?sleeves|stirrers?|menus?|flyers?|condiments|chopsticks|ice|batteries|light ?bulbs?)`;
const NOT_HERE = new RegExp(String.raw`^((?:(?:the|a|an|any)\s+)*${ELSEWHERE}(?:\s*(?:,|\bor\b|\band\b|\bnor\b|\/)\s*(?:the\s+|no\s+)?${ELSEWHERE})*)(?=\s*(?:$|[,.;!?\n)]|\b(?:please|pls|plz|thanks?|thank you|thx|but|just|only|this time|today|and we|and i)\b))`, "i");
const ONES = /^\s+(?:ones?|kinds?|types?|stuff|versions?|sort)\b/i;
const JOINS = String.raw`(?:[ -]free)?\s*(?:\+|&|,|\/|\band\b|\bor\b|\bn\b)\s*`;
const TWO_NAMES = new RegExp(String.raw`(?<![\w-])(${IN_FULL})™?${JOINS}(${IN_FULL}|${GOES_BY})™?[ -]free\b`, "gi");
/** "Dry wipes and ELT free": the first could be an order, so nothing is listed until they say. */
const ONE_NAME = new RegExp(String.raw`(?<![\w-])(${GOES_BY})${JOINS}(${anyOf(PRODUCT_NAMES)}|(?:${anyOf(PRODUCTS.flatMap((p) => WORDS[p.id]!.is.filter((words) => words.includes(" "))).concat("restroom"))})s?)™?[ -]free\b`, "gi");
/** A count before a name makes it an item. */
const COUNTED = /\d\s*(?:cases?|cs|pails?|box(?:es)?|x)?\s*(?:of\s*)?$/i;
/** "No bleach left, need more" is an order for it. "No bleach left, need more soap" isn't. */
const NONE_LEFT = /\bno (?:more )?((?:(?:[\w&]|\.(?=\d))+ ){1,4})left[\s,.;!]*(?:(?:so|and|we|i|please|pls|can|u|you) )*(?:need|send|get|want|order|bring) (?:me |us )?(?:(?:some |\d+ |a few |a lot )?(?:more|another|again)|\d+)(?: (?:cases?|cs|pails?|box(?:es)?|packs?))?(?=\s*(?:$|[,.;!?\n]|(?:asap|please|pls|by|for|today|tomorrow|this|thanks|soon|now)\b))/gi;
/** "No substitutions such as bleach." "No substitutions" by itself is only a wish. */
const NO_SWAP = /\bno (?:subs?|substitut\w*|alternativ\w*|replacements?|swaps?|swapping|subbing) (?:such as|like|with|for|using|including|from|eg|to) (?=[a-z\d])/gi;
/** "We have no more bleach, send 2 cases rice": out of one thing, and asking for another. */
const OUT_OF_ONE = /\b(?:we|i)(?: have|['’]?ve got| got) (?=no more ((?:[\w&]+ ){0,3}[\w&]+)[,.;!]+ *(?:(?:so|and|we|i|please|pls|can|could|u|you) )*(?:need|send|get|want|order|bring) (?:me |us )?\d+ (?:cases?|cs|pails?|box(?:es)?|packs?) (?!(?:of )?\1\b|(?:more|for|by|before|to|today|tomorrow|tonight|this|on|asap|please|pls|thanks?|thx|now|when|if|and)\b)[a-z])/gi;
/** "Don't have enough bleach, send 4 cs" is an order for it. "..., send 4 cs soap" isn't. */
const NOT_ENOUGH = /\b(?:do ?n['’]?t|do not) have enough ((?:(?:[\w&]|\.(?=\d))+ ){0,3}(?:[\w&]|\.(?=\d))+)(?=[\s,.;!]*(?:(?:so|and|we|i|please|pls|can|could|u|you) )*(?:need|send|get|want|order|bring) (?:me |us )?(?:\d+|more|another)(?: more)?(?: (?:cases?|cs|pails?|box(?:es)?|packs?))?\s*(?:$|[,.;!?\n]|(?:asap|please|pls|by|for|today|tomorrow|this|thanks|soon|now)\b))/gi;
/** "Remove the following: hand soap." */
const THE_FOLLOWING = /\b(?:remov|delet|cancel|omit|drop|skip|exclud|tak|leav)\w* (?:off |out )?(?:the )?following\b/i;
/** "Cover up the bleach." Not "cover up the smell". */
const COVER_UP = /\bcover(?:ing)? up (?!.*\b(?:smells?|odou?rs?|stinks?|stains?|spots?|marks?|scratch\w*)\b)/i;
/** "No hotel wants bleach." */
const NOBODY = /\bno (?:hotel|resort|bar|kitchen|laundry|restaurant|one|body|cook|staff)s? (?:here )?(?:wants?|needs?|likes?|uses?)\b/i;
/** "Mosa's - 4 cs bleach", "Tumon Bay Mall: need 2 cs bleach", "P.O. 4471 - 12 cs": who's asking, or their number. */
const WHO_ASKS = /^\s*(\p{Lu}[\p{L}'’&.]*(?: [\p{L}'’&.]+){0,5})(?:\s+[-–—]\s+|\s*:\s+)(?=\d|(?:(?:[Ww]e|[Ii]|[Pp]lease|[Pp]ls) )?(?:[Nn]eed|[Ww]ant|[Oo]rder|[Ss]end)\b)/u;
/** "Unwanted: 2 cs bleach", "Overstocked - need 2 cs picked up": what they have too much of or got wrong, not a customer. */
const TOO_MANY = /\b(?:un(?:wanted|used|sold|needed|opened)|over(?:stock(?:ed)?|sent|shipped|supply|age)|excess|surplus|leftovers?|returns?|returned|returning|refunds?|credits?|complaints?|damaged?|damages|expired|recall(?:ed|s)?|wrong|mistakes?|waste|discontinu\w*|disposal|dispose|paused?|on pause|postponed?|received|on hand|in stock)\b/i;
const THEIR_NUMBER = /^\s*(?:p\. ?o\.?|po|purchase order|(?:order|invoice|acct|account|customer|cust)(?= ?(?:#|no\b|number\b)))\s*(?:#|no\b\.?|number\b)?\s*:?\s*([a-z]{0,3}-?\d[\w-]*)\s*(?:[-–—:;,.]\s*|\s+(?=\d|need|send))/i;
/** "Can you drop 5 cases tomorrow" is a delivery. "Can you drop 5 cases from my order" isn't. */
const DROP_OFF = /(?<=\b(?:can|could|will|would) (?:u|you|ya|yall) (?:please |pls )?)drop (?=\d+ (?:(?:[\w&]|\.(?=\d))+ ){1,6}?(?:today|tomorrow|tmrw|tonight|asap|(?:on |this |next )?(?:mon|tues?|wed(?:nes)?|weds|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:days?)?|by \w+|at \w+|this (?:week|morning|afternoon)|next week)\b)(?!.*\b(?:from|off|out|instead|add|down|change|replace|swap|keep|and(?! surface)|only|order|invoice)\b)/gi;
/** "No bleach on the shelf, need 3 cases." */
/** "No subs for Tumon Cafe", which is who it's for. */
const NO_SWAP_FOR = /\bno (?:subs?|substitut\w*|alternativ\w*|replacements?|swaps?|swapping|subbing) for (?=((?:[\w'’&-]+ ?){1,3}))/gi;
const NONE_THERE = /\bno (?:more )?((?:(?:[\w&]|\.(?=\d))+ ){1,4}?)(?:in|at|on|behind) (?:the|our|my) (?:[\w-]+ )?(?:shel(?:f|ves)|store ?room|stock ?room|storage|closet|back|kitchen|bar|laundry(?: room)?|shop|store|cabinet)[\s,.;!]*(?:(?:so|and|we|i|please|pls|can|could|u|you) )*(?:need|send|get|want|order|bring) (?:me |us )?(?:another |about |like )?\d+(?: more)?(?: (?:cases?|cs|pails?|box(?:es)?|packs?))?(?: more)?(?=\s*(?:$|[,.;!?\n]|(?:asap|please|pls|by|for|today|tomorrow|this|thanks|soon|now)\b))/gi;
/** "Got burned on wet wipes last time." Someone who is hurt is read in safety.ts, before any of this. */
const BURNED_BEFORE = /\b(?:(?:we|i) )?(?:got|get|were|was|been) burned (?:on|by|with) (?:the |your |those |that )?((?:(?:[\w&]|\.(?=\d))+ ){0,4}?(?:[\w&]|\.(?=\d))+) (?:last (?:time|week|month|year|order)|before|once|twice|already)\b/gi;
/** "Bleach and quat, just the second one." */
const WHICH = /^((?:[^.;!?\n]|\.(?=\d))+?)\s*[,.;:-]?\s*(?:(?:but|so|actually|make (?:it|that)|we|i|need|want|send|please|pls) )*(?:(?:just|only) (?:the )?(first|1st|former|second|2nd|third|3rd|last|latter|other)(?: (?:one|item))?|the (first|1st|former|second|2nd|third|3rd|last|latter) (?:one |item )?only)(?: (?:please|pls|thanks?|thank you))*\s*[.!]*$/i;
/** "No more Ultra San. Please send Oasis 146." */
const NO_MORE = new RegExp(String.raw`\bno more\s+(?:of\s+)?(?:the\s+|your\s+)?(${FEW})\s*[,;.!\n]\s*`, "gi");
/** "Bleach is the one I don't want", "bleach and quat are a no go": the no comes after what it's about. */
const SAID_AFTER = new RegExp(
  String.raw`(?<=^|[.;!?\n])((?:[^.;!?\n]|\.(?=\d)){2,160}?)\s*,?\s(?:(is|are|isn['’]?t|aren['’]?t|was|were|wasn['’]?t|weren['’]?t|is not|are not|was not|were not)\s+)?(?:(?<=\b(?:is|are|was|were) )(?:the (?:ones?|things?|items?|stuff|kind) (?:that |which )?(?:i|we|they) (?:really )?(?:do ?n['’]?t|do not|did ?n['’]?t|did not|never) (?:want|need|like|order(?:ed)?|use|ask(?:ed)? for)|off (?:the|my|our|this) (?:list|menu|order|table|cart)|(?:a )?(?:hard |big |definite )?no[- ]?go(?:es)?|(?:all )?out(?=\s*[.!]*\s*$))|(?<=n['’]?t |\bnot )(?:really )?(?:what (?:i|we|they) (?:want|need|like|ordered|asked for|had in mind|(?:am|are|were|was|['’]?re) (?:after|looking for))|the ones? (?:i|we) (?:want|need|like))|(?:that |which )?(?:i|we) (?:really )?(?:do ?n['’]?t|do not|did ?n['’]?t|did not|never) (?:want|need|like|use|order)|(?:did ?n['’]?t|did not|does ?n['’]?t|do ?n['’]?t|never|wo ?n['’]?t) (?:sell|move|sold)(?: here| well| for us| at all)?)(?: anymore| any more| right now| this time| today| at all)?(?=\s*(?:$|[.,;!?\n]|(?:so|but|and|please|pls|thanks?)\b))`,
  "gi",
);
/** "Bleach (skip), blue towels". */
const SKIPPED = /((?:[^,;.!?\n()[\]]|\.(?=\d)){2,60}?)\s*[([]\s*(?:please |pls )?(?:skip(?: (?:it|this|that|these|one))?|no|none|nope|no thanks?|not needed|not wanted|cancel(?:led|ed)?|omit|leave (?:it )?out|remove|(?:we )?do ?n['’]?t (?:need|want|send)|not (?:this|today|now)|x|0|zero)(?: please| pls)?\s*[)\]]/gi;
/** "Blue towels + bar mats - bleach": with a plus before it, a minus is a no. */
const LESS = /(?<=\+[^\n]*)\s[-–—−]\s*(?=[a-z\d])((?:[^,;+!?\n.]|\.(?=\d)){2,60}?)(?=\s*(?:$|[,;+!?\n]|\.(?!\d)|\s[-–—−]\s|\b(?:please|pls|thanks?)\b))/gi;
const NUMBERS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen"];
const DOESNT_WORK = new RegExp(String.raw`(?<![\w&™®-])((?:[\w&™®-]+\s+){0,4}[\w&™®-]+)\s*,?\s+${AFTER}\b(?:\s+(?:for|here|on|at|with) (?:us|me|our \w+|here))?`, "gi");
const STARTS = { all: new RegExp(`(?<!\\bwhy\\s)(?:${NOT}|${NO})${THE}`, "gi"), named: new RegExp(`(?<!\\bwhy\\s)(?:${NOT})${THE}`, "gi") };

const POLITE = String.raw`(?:(?:hi|hello|hey|please|pls|plz|can you|can u|could you|could u|also)[\s,!.]+)*`;
const TAKE_OFF = String.raw`(?:take off|remove|delete|cancel|drop|scratch|nix)`;
const THEIR_ORDER = String.raw`(?:\s+(?:from|off|on|to) (?:the|my|our|this) (?:order|list|cart|quote|invoice|delivery))`;
const ADD_FIRST = new RegExp(String.raw`^\s*${POLITE}add\s+([^.;!?\n]+?)\s*(?:[,;.]|\b(?:and|but|then)\b)\s*(?:(?:and|but|then|please|pls)\s+)*(${TAKE_OFF})\s+([^.;!?\n]+?)(${THEIR_ORDER})?[\s,]*(?:please|pls|thanks?|thank you)?[\s.!]*$`, "i");
const TAKE_FIRST = new RegExp(String.raw`^\s*${POLITE}(${TAKE_OFF})\s+([^.;!?\n]+?)(${THEIR_ORDER})?\s*(?:[,;.]|\b(?:and|but|then)\b)\s*(?:(?:and|but|then|please|pls)\s+)*add\s+([^.;!?\n]+?)(${THEIR_ORDER})?[\s,]*(?:please|pls|thanks?|thank you)?[\s.!]*$`, "i");
const ADD_COUNTED = new RegExp(String.raw`^\s*${POLITE}add\s+([^.;!?\n]+?)(${THEIR_ORDER})?[\s,]*(?:please|pls|thanks?|thank you)?[\s.!]*$`, "i");
const HOW_MANY = /^(?:x\s?)?\d{1,3}\s?(?:x\s+)?(?!\d)|\s+x\s?\d{1,3}$/i;
const GAS = /\b(?:bleach|chlorin\w*|clorox|ultra ?san|smart ?power)\b/i;
/** "Bleach: no quat: yes", "bleach (no) quat (yes)", "bleach no quat yes": each belongs to what's before it. */
const MARK = String.raw`([^,;.:=()\n]{2,60}?)\s*(?:\(\s*(yes|no)\s*\)|[:=]\s*(yes|no)\b|\s(yes|no)\b)[\s,;.!]*`;
const MARKED = new RegExp(`^\\s*(?:${MARK}){2,}$`, "i");
/** "Bleach is too expensive, quat instead." */
const TOO_MUCH = new RegExp(String.raw`(?<=^|[,;.!?\n]\s*)((?:[^,;.!?\n]|\.(?=\d)){2,60}?)\s+(?:is|are|was|were|got|gets|['’]s)\s+(?:\w+ )?too (?:expensive|pricey|costly|much|high|big|small|strong|harsh)\b\s*(?=[,;.!\n]|\bso\b)(?=[^\n]*\binstead\b)`, "gi");
/** "Get rid of the bleach, add quat." Getting rid of grease or roaches is the job, and asking how to is a question. */
const RID_OF = new RegExp(String.raw`${DO_NOT}(?<!\b(?:to|how|can|that|will|helps?) (?:\w+ ){0,2})\bget(?:ting)? rid of (?:(?:the|my|our|that|those|these|all) )*((?:[^,;.!?\n]|\.(?=\d)){2,40}?)(?=\s*(?:$|[,;!?\n]|\.(?!\d)|\b(?:and|but|then|please|pls)\b))`, "gi");
/** Something that comes in a box, by its name. Not a pan, a glass or the lime. */
const IN_A_BOX = new RegExp(String.raw`\b(?:cleaner|soap|sanitizer|detergent|polish|degreaser|delimer|descaler|remover|towel|wipe|bar mat|quat|rinse (?:aid|additive|agent)|presoak|water filter|test strip|${BRANDS.slice(3, -1)})$`);
/** The same, and the rest of what's here by name. */
const ORDERED = { test: (key: string) => IN_A_BOX.test(key) || /^(?:oasi(?: 146)?|sink surface|pest control|solid brilliance)$/.test(key) };
const SPAN = String.raw`(?:time|week|month|order|delivery)`;
const SOME = String.raw`((?:[^,;.!?\n]|\.(?=\d)){2,60}?)`;
const LAST_TIME = new RegExp(String.raw`(?<=^\W*|[.!;\n]\s*)(?:(?:so|but|and) )?last ${SPAN}\s*[,:]?\s+(?:(?:we|i|it) (?:got|had|ordered|bought|used|took|was) )?${SOME}\s*(?:[,;.\n]|\s)\s*(?:(?:but|and|so) )?this ${SPAN}\b[,:]?`, "gi");
const THIS_TIME = new RegExp(String.raw`(?<=^\W*|[.!;\n]\s*)(?:(?:we|i|it) (?:got|had|ordered|bought|used|took|was) )?${SOME} last ${SPAN}(?:\s*[,;.\n]\s*(?:(?:but|and|so) )?|\s+(?:but|so)\s+)(?=[^,;.!?\n]{2})`, "gi");
/** What each of these turns down is in the brackets. The rest of the sentence stays. */
const TURNED_AWAY = [
  // "Bleach, no longer needed. 5 cs quat"
  new RegExp(String.raw`(?<=^|[,;.!?\n]\s*)${SOME}\s*,?\s+(?:(?:is|are|was|were) )?(?:no longer|not) (?:needed|wanted|required|necessary)\b(?=\s*(?:$|[,;.!?\n]))[\s,;.!]*`, "gi"),
  // "Got bleach, wanted quat", "you sent bleach, we ordered quat"
  new RegExp(String.raw`(?<=^|[,;.!?\n]\s*)(?:(?:but|and|so|hi|hey) )*(?:(?:we|i|you|they|u) )?(?:(?:just|only) )?(?:got|received|sent|shipped|delivered|brought)(?: (?:us|me))? (?:(?:the|a|an|some) )?${SOME}\s*(?:,|\bbut\b|\band\b)\s*(?:but )?(?:(?:we|i) )?(?:wanted|ordered|asked for|needed)\b`, "gi"),
  // "Yes to quat, no to bleach"
  new RegExp(String.raw`(?<=\byes to\b[^.;!?\n]*?)[\s,]*(?:\b(?:and|but) )?\bno to (?:the )?${SOME}(?=\s*(?:$|[,;.!?\n]))`, "gi"),
  new RegExp(String.raw`\bno to (?:the )?${SOME}\s*,?\s*(?:(?:and|but) )?(?=\byes to\b)`, "gi"),
  // "No problem if you're out of bleach, 2 cs quat is fine"
  new RegExp(String.raw`\b(?:no (?:problem|worries|big deal)|(?:its|it['’]s) (?:ok|okay|fine)|ok|okay|fine) if (?:(?:you|u|they)(?: are|['’]?re)? )?(?:all )?out of (?:the )?${SOME}(?=\s*(?:$|[,;.!?\n]))`, "gi"),
  // "Quat, no bleach, plus towels": the plus goes with the quat.
  new RegExp(String.raw`(?<=[^\s,][\s,]*)\bno ${SOME}\s*,\s*(?=plus\b)`, "gi"),
];
/** "Last time liquid laundry detergent, this time solid": it's still laundry detergent. A size or a color by itself is a question for a person. */
const FILLER = new RegExp(String.raw`\b(?:this ${SPAN}|we|i|need|want|wanted|send|get|please|pls|only|just|the|an?|some|in|ones?|kind|type|version|form|instead|thanks?)\b|[^\p{L}\d.]+`, "giu");
const BARE = /^(?:(?:solid|liquid|foam|gel|powder|spray|bar|refill|big(?:ger)?|small(?:er)?|large[r]?|white|blue|black|red|green|yellow|\d[\d.]*|gal(?:lons?)?|oz|ounces?|qt|quarts?|lbs?) ?)+$/i;
/** "We don't want to run out of bleach", "we don't have any bleach left": they need more. */
const RUNNING_OUT = /\b(?:do ?n['’]?t|do not|never|ca ?n['’]?t|cannot|ca not) (?:want to |wanna )?(?:run|be) out of (?:the )?/gi;
const NONE_TO_USE = new RegExp(String.raw`(?:\b(?:we|i) )?(?:(?:do ?n['’]?t|do not) have any|have no) (?:more )?${SOME} left\b`, "gi");
/** "Bleach ❌ quat ✅" */
const THUMBS: [RegExp, string][] = [[/\s*(?:❌|✖|✕|❎|👎|🚫|🙅)(?:\p{M}|\p{Emoji_Modifier}|️)*/gu, " (no) "], [/\s*(?:✅|✔|☑|👍|👌)(?:\p{M}|\p{Emoji_Modifier}|️)*/gu, " (yes) "]];
const NOW_TOO = new RegExp(String.raw`\bthis ${SPAN}\b`, "i");
/** Then what they had before may be what they want now. */
const AGAIN = /\b(?:same|again|repeat|more|another|usual)\b/i;
const ALSO_NEED = /^(\W*(?:(?:hi|hello|hey|so|and|please|pls|good (?:morning|afternoon|evening|day))[\s,]+)*)(?:besides|aside from|other than)(?= [^.;?\n]{2,60}\b(?:also|too|as well)\b)(?![^.;\n]*\b(?:what|which|any|anything|else|no|not|never|don['’]?t)\b)/i;
const IF_NONE = new RegExp(String.raw`(?:,\s*|(?<=\w)\s+|^)(?:or )?if (?:there(?:['’]?s| is| are)? |you(?:['’]?ve got| have| got) )?no ${SOME}(?=\s*(?:$|[,;!?\n]|\.(?!\d)))`, "gi");
const NOBODY_WANTS = new RegExp(String.raw`(?:,?\s*\b(?:but|and|because|since|as) )?\b(?:nobody|no ?one)(?: (?:here|really|ever|even))* (?:buys?|bought|wants?|likes?|uses?|orders?|touches) (?:(?:the|our|my|that|your|any) )*${SOME}(?=\s*(?:$|[,;!?\n]|\.(?!\d)|\b(?:so|and|but) (?:please |pls |just )?(?:send|give|get|we|need)\b))`, "gi");
/**
 * "Add toilet bowl cleaner and take off the hand sanitizer", "add 4 degreaser and 2 quat": changing an order. Only when it opens with
 * "add" or "take off" and nothing is said but items on this page. "Added", "I added", a lid, a bucket or any other word, and it isn't
 * one of these. With chlorine in it, "take off" could be something done at a sink, so that isn't one either.
 */
export function changesAnOrder(query: string): { added: string[]; gone: string[] } | undefined {
  if (GAS.test(plain(query))) return undefined;
  const items = (said: string) => {
    const names: string[] = [];
    return said.replace(JOINED_NAME, (name) => `\uE000${names.push(name) - 1}\uE000`).split(/\s*(?:,|\+|&|\band\b)\s*/i).map((item) => item.replace(/\uE000(\d+)\uE000/g, (_, n: string) => names[Number(n)]!).trim()).filter(Boolean);
  };
  const ours = (item: string) => {
    const key = same(corrected(item.replace(HOW_MANY, "").replace(/^(?:(?:the|my|our|an?|some|more|extra) )+/i, "").trim()));
    return !!RULES.get(key)?.size && IN_A_BOX.test(key);
  };
  const [add, take] = [ADD_FIRST.exec(query), TAKE_FIRST.exec(query)];
  if (add || take) {
    const [added, gone] = [items((add?.[1] ?? take?.[4])!), items((add?.[3] ?? take?.[2])!)];
    return added.length > 0 && gone.length > 0 && [...added, ...gone].every(ours) ? { added, gone: gone.map((item) => item.replace(HOW_MANY, "").trim()) } : undefined;
  }
  const added = items(ADD_COUNTED.exec(query)?.[1] ?? "");
  return added.length > 1 && added.every((item) => HOW_MANY.test(item) && ours(item)) ? { added, gone: [] } : undefined;
}

/** Everything on the page, less each thing in "laundry, towels and the bar stuff". One that can't be read, and nothing is listed. */
function allBut(said: string): RuledOut {
  const all: RuledOut = { others: true, ids: new Set(), packs: new Set(), only: [], outs: [], unproven: [], rest: "", unread: false, cant: [], notHere: [], both: new Set() };
  const names: string[] = [];
  const items = said.replace(JOINED_NAME, (name) => `\uE000${names.push(name) - 1}\uE000`).replace(/\bsinks? (?:and|&|n) surfaces?\b/gi, (name) => `\uE000${names.push(name) - 1}\uE000`).replace(/[\s.!]+$/, "").replace(/(?:[\s,.]+(?:please|pls|thanks?|(?:(?:just |only )?(?:for|to get)|(?:can you |could you )?(?:send|give|get)(?: me| us)?) (?:an? |the |your |some )?(?:pricing|prices?|quotes?)(?: only)?|(?:for )?this (?:week|month|time|order)|for now|right now|today|if possible))+$/i, "").split(/\s*(?:,|\+|&|\/|;|\n|\band\b|\bor\b|\bnor\b|\bn\b)\s*/i).map((item) => item.replace(/\uE000(\d+)\uE000/g, (_, n: string) => names[Number(n)]!).replace(/^(?:(?:the|your|our|any|no|not|all|for|also) )+/i, "").trim()).filter(Boolean);
  for (const item of items) {
    const pad = GROUPS.find(([words]) => words.test(item))?.[1];
    if (pad) for (const p of PRODUCTS) if (p.pad === pad) all.ids.add(p.id);
    const no = read(`no ${item}`, true);
    if (no.unread || no.cant.length > 0 || (no.outs.length === 0 && no.packs.size === 0 && no.notHere.length === 0) ? !pad : !pad && /[\p{L}\d]/u.test(no.rest.replace(/^\W*(?:stuff|supplies|products?|things?|items?|ones?|kinds?|section|group)\W*$/i, ""))) all.unread = true;
    for (const id of no.ids) all.ids.add(id);
    for (const code of no.packs) all.packs.add(code);
    all.outs.push(...no.outs);
    all.notHere.push(...no.notHere);
    for (const key of no.outs) if (ON_MANY.test(key)) for (const p of PRODUCTS) if ([...WORDS[p.id]!.is, ...(WORDS[p.id]!.also ?? [])].some((words) => same(words) === key)) all.ids.add(p.id);
  }
  // "Everything except the ES-2000" still has the other dish machines.
  for (const [id, said] of INSIDE) if (all.ids.has(id) && all.outs.every((o) => !RULES.get(o)?.has(id) || said.some(([key]) => key === o)) && namesLeft(PRODUCTS.find((p) => p.id === id)!, all.outs).size > 0) all.ids.delete(id);
  if (items.length === 0) all.unread = true;
  return all;
}

function read(query: string, no: boolean): RuledOut {
  const ids = new Set<string>();
  const packs = new Set<string>();
  let unread = false;
  const only: string[] = [];
  const unproven: string[] = [];
  const cant: string[] = [];
  const notHere: string[] = [];
  const both = new Set<string>();
  /** What isn't wanted, one after another, when everything else is. */
  const but = CAME.test(query) ? undefined : EVERYTHING.exec(plainly(query));
  if (but) return allBut(plainly(query).slice(but[0].length));
  const change = changesAnOrder(query);
  let rest = (change?.gone.length ? `${change.added.join(", ")}, without ${change.gone.join(", without ")}` : tidy(query)).replace(NONE_LEFT, "$1").replace(NONE_THERE, "$1").replace(DROP_OFF, "send ").replace(BURNED_BEFORE, "without $1").replace(NOT_ENOUGH, "$1").replace(NO_SWAP_FOR, (all, who: string) => (tokens(who).some((_, n, words) => RULES.has(words.slice(n, n + 2).join(" ")) || RULES.has(words[n]!)) ? all : "for ")).replace(NO_SWAP, "without ").replace(/(?<=\b(?:says?|said|wants?|told (?:me|us)) )no more (?=[a-z])/gi, "without ").replace(/\b(?:(?:we|i) )?(?:just )?(?:got|have|hired) a new (?:\w+ )?(?:guy|girl|person|hire|kid)\b/gi, " ").replace(OUT_OF_ONE, "").replace(/\bnon(?=(?:chlor|bleach|quat|acid|ammonia|alcohol|latex))/gi, "non-")
    // "No need to ship 24 oz bleach" turns down the bleach, not only that size.
    .replace(/\b(no need to (?:ship|send|deliver|bring|quote) )(?:me |us )?\d[\d.]* ?-?(?:fl )?(?:oz|ounces?|gal|gallons?|qt|quarts?|lbs?|pounds?|ml|l|liters?) (?:of )?(?=[a-z])/gi, "$1");
  /** A code is one pack of its row. A name is the row. */
  /** The words themselves, as they are looked up. */
  const outs: string[] = [];
  /** "Swap sanitizer for bleach": what they want in its place, even when it's one of those. */
  const swaps: [out: string, wanted: string][] = [];
  const takeOut = (key: string) => {
    outs.push(key);
    for (const id of RULES.get(key) ?? []) ids.add(id);
    const code = PACK_CODES.get(key);
    if (code) packs.add(code);
  };
  /** The product named at the end, or the start, of a few words. */
  const named = (said: string, end: boolean) => {
    const words = said.trim().split(/\s+/);
    for (let n = 0; n < words.length; n += 1) {
      const key = same(corrected((end ? words.slice(n) : words.slice(0, words.length - n)).join(" ")));
      if (RULES.has(key)) return key;
    }
    return undefined;
  };
  // "Replace bleach with quat", "swap Ultra San for Oasis": the first is out, and the second is what they want.
  rest = rest.replace(INSTEAD, (all, said: string, how: string, after: string) => {
    const out = named(said.replace(/ orders?$/i, ""), true);
    const wanted = named(after.replace(/^(?:(?:the|a|an|some|your|our|more|extra|another)\s+)+/i, ""), false);
    if (!out || !wanted || out === wanted || (/^(?:for|to)$/i.test(how) && !/\b(?:swap|switch|trad)/i.test(all))) return all;
    takeOut(out);
    swaps.push([out, wanted]);
    return ` ${after}`;
  });
  /** Each thing in "bleach, sink & surface and quat". */
  const each = (said: string) => {
    const names: string[] = [];
    return said.replace(JOINED_NAME, (name) => `\uE000${names.push(name) - 1}\uE000`).split(/\s*(?:,|\+|&|\/|\band\b|\bor\b|\bn\b)\s*/i).map((piece) => piece.replace(/\uE000(\d+)\uE000/g, (_, n: string) => names[Number(n)]!).trim()).filter(Boolean);
  };
  /** Every one of ours in a few words, or nothing when one of them isn't. */
  const allNamed = (said: string) => {
    const keys = each(said).map((piece) => named(piece, true));
    return keys.length > 0 && keys.every((key) => key && ORDERED.test(key)) ? (keys as string[]) : undefined;
  };
  if (THUMBS.every(([mark]) => query.search(mark) >= 0)) rest = THUMBS.reduce((text, [mark, word]) => text.replace(mark, word), rest);
  rest = rest.replace(RUNNING_OUT, "need ").replace(NONE_TO_USE, (all, said: string) => (allNamed(said) ? `need ${said}` : all)).replace(/\bno subs?\b(?=\s*(?:$|[,;.!?\n]|(?:for|to|at|by|please|pls|thanks?)\b))/gi, ", ");
  for (const past of [LAST_TIME, THIS_TIME, TURNED_AWAY[1]!]) {
    const [m] = [...rest.matchAll(past)];
    const keys = m && (past === TURNED_AWAY[1] || NOW_TOO.test(query)) ? allNamed(m[1]!) : undefined;
    const after = m && rest.slice(m.index + m[0].length).split(/[;!?\n]|\.(?!\d)/)[0]!;
    const now = after?.replace(FILLER, " ").trim() ?? "";
    if (!keys || !BARE.test(now)) continue;
    const form = /^(?:solid|liquid)$/i.exec(now)?.[0].toLowerCase();
    const was = /\b(?:solid|liquid)\b/i.exec(m![1]!)?.[0].toLowerCase();
    if (form && was && form !== was) {
      // What the page prints only in the form they had.
      for (const key of keys) for (const id of RULES.get(key) ?? []) {
        const { name, what } = PRODUCTS.find((p) => p.id === id) ?? { name: "", what: "" };
        if (new RegExp(was, "i").test(`${name} ${what}`) && !new RegExp(form, "i").test(`${name} ${what}`)) ids.add(id);
      }
      rest = `${rest.slice(0, m!.index)}${form} ${m![1]!.replace(/\b(?:solid|liquid)\s*/gi, "")}${rest.slice(m!.index + m![0].length + after!.length)}`;
    } else {
      unread = true;
      rest = rest.slice(0, m!.index);
    }
  }
  for (const away of TURNED_AWAY)
    rest = rest.replace(away, (all, said: string) => {
      const keys = allNamed(said);
      keys?.forEach(takeOut);
      return keys ? " , " : all;
    });
  if (outs.length > 0 || /\bno\b/i.test(rest)) rest = rest.replace(/\byes to\b/gi, " ").replace(/\s(?:is|are|will be|would be) (?:fine|ok|okay|good|great)\b(?=\s*(?:$|[,.;!\n]))/gi, " ").replace(/^[\s,]+/, "");
  // "Last time bleach, this time quat": only the quat is for now.
  if (/\blast\b/i.test(rest) && NOW_TOO.test(query) && !AGAIN.test(rest))
    for (const past of [LAST_TIME, THIS_TIME])
      rest = rest.replace(past, (all, said: string) => {
        const keys = allNamed(said);
        keys?.forEach(takeOut);
        return keys ? " " : all;
      });
  // "Besides bleach we also need quat": both. "Besides bleach, what else": not the bleach.
  if (ALSO_NEED.test(rest)) rest = rest.replace(ALSO_NEED, "$1").replace(/(?<=[\w)]) (?=(?:we|i|can|could|please|pls|need|send|also)\b)/i, ", ");
  // "Quat if no bleach": either one.
  rest = rest.replace(IF_NONE, (all, said: string, at: number) => (allNamed(said) && !saysNo(rest.slice(0, at)) ? `, ${said}` : all));
  rest = rest.replace(NOBODY_WANTS, (all, said: string) => {
    const keys = allNamed(said);
    keys?.forEach(takeOut);
    return keys ? " " : all;
  });
  if (MARKED.test(rest) && /\bno\b/i.test(rest)) {
    const marks = [...rest.matchAll(new RegExp(MARK, "gi"))].map((m) => ({ said: m[1]!.trim(), no: /no/i.test((m[2] ?? m[3] ?? m[4])!) }));
    const keys = marks.map(({ said }) => named(said, true));
    marks.forEach(({ no: out }, n) => out && keys[n] && takeOut(keys[n]!));
    if (marks.some(({ said, no: out }, n) => (out && !keys[n]) || saysNo(said))) unread = true;
    rest = marks.filter(({ no: out }) => !out).map(({ said }) => said).join(", ");
  }
  rest = rest.replace(new RegExp(String.raw`(?<=^|[,;.\n]\s*)([^,;.:=()\n]{2,60}?)\s*[:=]\s*no\s*(?=$|[,;.\n])`, "gi"), (all, said: string) => {
    const key = named(said, true);
    if (!key) return all;
    takeOut(key);
    return " ";
  });
  // One name of ours, not two things, and not an amount.
  if (/\b(?:next (?:month|week|year|time|order)|later|get(?:ting)? rid of)\b/i.test(rest)) rest = rest.replace(/\bsink (?:and|&) surface\b(?: cleaner)?/gi, "sink surface cleaner").replace(/\boasis 146\b/gi, "oasis onefoursix");
  const back = (said: string) => said.replaceAll("onefoursix", "146");
  // "Bleach next week, quat now": only the quat is for now.
  for (const late of putOff(rest)) {
    const key = named(back(late).replace(/ (?:maybe )?(?:later(?: on)?|(?:some )?(?:other|another) (?:time|day)|next (?:month|week|year|time|order))\b.*$/i, ""), true);
    const at = rest.toLowerCase().indexOf(late);
    if (!key || at < 0) unread = true;
    else {
      takeOut(key);
      rest = `${rest.slice(0, at)} ${rest.slice(at + late.length)}`.replace(/^[\s,;.]+/, "");
    }
  }
  rest = rest.replace(TOO_MUCH, (all, said: string) => {
    const key = named(back(said), true);
    if (!key) return all;
    takeOut(key);
    return " ";
  });
  rest = rest.replace(RID_OF, (all, said: string) => {
    const key = named(back(said).replace(FROM_THE_LIST, ""), true);
    if (!key || !ORDERED.test(key)) return all;
    takeOut(key);
    return " ";
  });
  rest = back(rest);
  // "P.O. 4471 - 12 cs", "Mosa's - 4 cs": not an item, unless it's one of ours or a no.
  rest = rest.replace(THEIR_NUMBER, (all, number: string) => (PACK_CODES.has(same(number)) ? all : ""));
  rest = rest.replace(WHO_ASKS, (all, name: string) => {
    const words = tokens(name);
    const ours = words.some((_, n) => words.slice(n).some((__, m) => { const key = words.slice(n, n + m + 1).join(" "); return RULES.has(key) && !/^(?:hotel|bar)$/.test(key); }));
    return ours || saysNo(name) || TOO_MANY.test(name) ? all : "";
  });
  // "Cancel everything but the quat" is only the quat.
  rest = rest.replace(/\b(?:drop|cancel|ditch|nix|scrap|scratch|axe|lose|skip) every ?thing (?:but|except(?: for)?|besides) (?:the |my |our )?/gi, "just ");
  const dropped = rest;
  rest = rest.replace(TRADED, (all, said: string) => {
    const keys = each(said.replace(FROM_THE_LIST, "")).map((piece) => named(piece, true));
    if (keys.length === 0 || keys.some((key) => !key || JOB.test(key))) return all;
    keys.forEach((key) => takeOut(key!));
    return " , ";
  });
  rest = rest.replace(DROPPED_IT, (_, a?: string, b?: string) => ` without ${a ?? b} `);
  for (const last of [DROPPED_LAST, HOLD]) rest = rest.replace(last, (all, said: string) => {
    const what = said.replace(FROM_THE_LIST, "");
    const key = named(what, true);
    return key && !JOB.test(key) ? ` without ${what} ` : all;
  });
  if (rest !== dropped) rest = rest.replace(KEPT, "$1");
  // "Any sanitizer but Oasis 146."
  rest = rest.replace(/\bany(?: other)? ((?:[a-z]+ ){0,2}?[a-z]+) but (?:the )?(\S+(?: \S+){0,3})/gi, (all, kind: string, after: string) => (named(after, false) ? `${kind} without ${after}` : all));
  rest = rest.replace(WHICH, (all, said: string, one?: string, other?: string) => {
    const pieces = each(said);
    const which = (one ?? other)!.toLowerCase();
    const at = /^(?:first|1st|former)$/.test(which) ? 0 : /^(?:second|2nd)$/.test(which) ? 1 : /^(?:third|3rd)$/.test(which) ? 2 : /^(?:last|latter)$/.test(which) ? pieces.length - 1 : -1;
    const keys = pieces.map((piece) => named(piece, true));
    if (pieces.length < 2 || !pieces[at] || keys.some((key) => !key)) {
      unread = true;
      return all;
    }
    // When they're all one row, it stays with the one they want.
    const wanted = RULES.get(keys[at]!)!;
    const before = new Set(ids);
    keys.forEach((key, n) => n !== at && takeOut(key!));
    if ([...wanted].every((id) => ids.has(id))) for (const id of wanted) if (!before.has(id)) ids.delete(id);
    return pieces[at]!;
  });
  rest = rest.replace(SAID_AFTER, (all, said: string, how?: string) => {
    const pieces = each(said);
    // "Blue towels, bleach is a no go" is about the last one.
    const last = /^(?:is|was)/i.test(how ?? "") || pieces.length === 1 || !/\+|&|\/|\b(?:and|or|n)\b/i.test(said.replace(JOINED_NAME, " "));
    const about = (last ? pieces.slice(-1) : pieces).map((piece) => named(piece, true));
    if (about.some((key) => key === undefined)) {
      if (about.some((key) => key !== undefined)) unread = true;
      return all;
    }
    // "The dish machine is out" is a repair.
    if (/\bout$/i.test(all) && about.length === 1) return all;
    about.forEach((key) => takeOut(key!));
    if (last && pieces.length > 1 && !/^(?:is|was)/i.test(how ?? "")) unread = true;
    return last && pieces.length > 1 ? `${pieces.slice(0, -1).join(", ")} ` : " ";
  });
  for (const less of [SKIPPED, LESS]) rest = rest.replace(less, (all, said: string) => {
    const key = named(said, true);
    if (!key) return all;
    takeOut(key);
    return " ";
  });
  // "Prefer Oasis over Ultra San."
  rest = rest.replace(OVER, (all, before: string, after: string) => (named(before, true) && named(after.replace(/^(?:the|a|an|your|our)\s+/i, ""), false) ? all.replace(/\s(?:over|to|than)\s+(?=\S+(?:\s+\S+){0,3}$)/i, " without ") : all));
  // "We already have Orange Force, need stainless polish."
  rest = rest.replace(HAVE, (all, said: string) => {
    const key = same(corrected(said));
    if (!RULES.has(key)) return all;
    takeOut(key);
    return " ";
  });
  // "Scrap the dry wipes, we want blue towels instead."
  if (outs.length > 0) rest = rest.replace(/\binstead\b(?! of\b)/i, " ");
  // "..., so hold that."
  if (outs.length > 0) rest = rest.replace(/^[\s,]*(?:so |and |but )?(?:we |i )?(?:can )?(?:hold|skip|wait on) (?:that|those|it|them)\b[\s,]*(?:but\b)?/i, " ");
  // "Return 1 cs Ultra San and get 1 cs Oasis 146."
  rest = rest.replace(/\b(?:return|send back|exchange)\s+([^,;.\n]{3,60}?)\s+(?:and (?=(?:get|need|want|order|send|buy|take)\b)|for (?=\d|some\b|the\b|an?\b|[a-z]))/gi, (all, said: string) => {
    const key = named(said, true);
    if (!key) return all;
    takeOut(key);
    return " ";
  });
  // "I have Oasis 146 in stock. Need towels."
  rest = rest.replace(IN_STOCK, (all, said: string) => {
    const key = named(said, true);
    if (!key) return all;
    takeOut(key);
    return " ";
  });
  // "Ultra San x0, Oasis x2".
  rest = rest.replace(NONE_OF, (all, before: string) => {
    const words = before.split(/\s+/);
    const at = words.findIndex((_, n) => RULES.has(same(corrected(words.slice(n).join(" ")))));
    if (at < 0) return all;
    takeOut(same(corrected(words.slice(at).join(" "))));
    return `${words.slice(0, at).join(" ")} `;
  });
  rest = rest.replace(TWO_NAMES, (all, first: string, second: string, at: number, whole: string) => {
    if (COUNTED.test(whole.slice(0, at))) return all;
    for (const said of [first, second]) {
      const key = named(said, true);
      if (key) takeOut(key);
      else unread = true;
    }
    return " ";
  });
  rest = rest.replace(ONE_NAME, (all, first: string, second: string, at: number, whole: string) => {
    const [a, b] = [named(first, true), named(second, true)];
    if (!a || !b || COUNTED.test(whole.slice(0, at))) return all;
    takeOut(a);
    takeOut(b);
    unread = true;
    return " ";
  });
  rest = rest.replace(BOTH_FREE, (all, before: string, first: string, second: string, at: number, whole: string) => {
    const one = named(first, true);
    const two = [second, second.split(" ").slice(-1)[0]!].map((said) => same(corrected(said))).find((key) => RULES.has(key));
    const free = one ?? (NOT_SAID.has(same(corrected(first.split(" ").at(-1)!))) ? "" : undefined);
    if (free === undefined || (!two && !NOT_SAID.has(same(corrected(second))))) return all;
    // "Degreaser and bleach free sanitizer" is a degreaser too, and so is anything with a count.
    if (one && (!new RegExp(`${BRANDS}(?: \\d+)?$`).test(plain(corrected(first))) || /\b(?:towel|wipe)/.test(one))) return all;
    if (/\d\s*(?:cases?|cs|pails?|box(?:es)?|x)?\s*(?:of\s*)?(?:[a-z]+ ){0,2}[a-z]+(?: \d+)?$/i.test(whole.slice(0, at) + before + first)) return all;
    if (one) takeOut(one);
    if (two) takeOut(two);
    if (!one || !two) unread = true;
    // What came before it was only the asking: "need bleach and quat free sanitizer".
    return `${before} `;
  });
  // "Ammonia-free glass cleaner and bleach": nothing here says which cleaners are, and the bleach is an item of its own.
  rest = rest.replace(FREE_ITEM, (all, before: string, what: string, item: string) => {
    if (!NOT_SAID.has(same(what))) return all;
    unproven.push(item.trim());
    return before;
  });
  rest = rest.replace(NO_MORE, (all, said: string, at: number, whole: string) => {
    const out = named(said.replace(/ (?:for (?:us|me|now)|here|please|pls|thanks?|(?:for )?this (?:week|month|time|order)|right now)$/i, ""), true);
    const after = whole.slice(at + all.length);
    if (!out || !same(corrected(after)).split(" ").length || (same(corrected(after)).includes(out) && !/\binstead\b/i.test(after))) return all;
    const wanted = after.split(/[,;.!\n]|\band\b/).flatMap((piece) => { const key = named(piece.replace(/ (?:instead|only|please|pls|thanks?|for now|from now on|now|\d+ (?:cases?|cs|pails?|box(?:es)?|packs?))(?=[\s!]*$)/gi, "").replace(/ (?:is|are|works?) (?:\w+ )?(?:better|fine|ok|okay|good|great|easier|enough|cheaper)[\s!]*$/i, ""), true); return key && key !== out ? [key] : []; });
    if (wanted.length === 0) return all;
    if (/\binstead\b/i.test(after)) for (const key of wanted) swaps.push([out, key]);
    takeOut(out);
    return " ";
  });
  // "No more quat, chlorine sanitizer instead."
  if (outs.length > 0) rest = rest.replace(/\binstead\b(?! of\b)/i, " ");
  // "Orange Force doesn't work for us", "bleach alternative".
  rest = rest.replace(DOESNT_WORK, (all, before: string) => {
    const words = before.split(/\s+/);
    for (let n = 0; n < words.length; n += 1) {
      const key = same(corrected(words.slice(n).join(" ")));
      const found = RULES.get(key);
      if (!found) continue;
      if ([...found].some((id) => EQUIPMENT.has(id))) return all;
      takeOut(key);
      return `${words.slice(0, n).join(" ")} `;
    }
    return all;
  });
  // "Keep the bleach out", "chlorine-free".
  for (const around of [/\b(?:remove|take|drop|delete|leave|cut|pull|strike)\s+(?:off\s+)?(?:the\s+|any\s+|all\s+)?([\w -]{3,40}?)\s+(?:off|from|out)(?:\s+of)?\s+(?:the|my|our|this|that)\s+(?:\w+\s+)?(?:order|list|cart|quote|invoice|delivery)\b/gi, /\b(?:keep|leave)\s+(?:the\s+|any\s+)?([\w -]{3,40}?)\s+out\b/gi, /(?<!\bis |\bhand )\b(?!hands?\b|touch\b)([a-z]{3,}(?: \d{2,3})?)[ -]free\b(?! (?:of|from)\b)/gi, /\b((?:ultra|solid|smart|orange|sink and|lime a|dip) ?[a-z]+(?: \d{2,3})?)[ -]free\b/gi]) {
    rest = rest.replace(around, (all, said: string) => {
      const found = RULES.get(same(corrected(said)));
      if (!found) return all;
      takeOut(same(corrected(said)));
      return " ";
    });
  }
  rest = rest.replace(TAKE_OUT, (all, a?: string, b?: string) => {
    const key = named((a ?? b)!, true);
    if (!key) return all;
    takeOut(key);
    return " ";
  });
  // The hand sanitizer here is foam. Whether the hand soap is, no row says.
  if (/\bhand ?(?:soap|saniti|care|wash)/i.test(rest)) rest = rest.replace(/\s*,?\s*\b(?:but )?(?:no|not|without|non|skip)[\s-]+(?:the |a |any )?foam(?:ing|y)?\b(?: (?:kinds?|ones?|types?|stuff))?(?! ?(?:hand|soap|saniti))/gi, () => {
    takeOut("foam hand sanitizer");
    if (/\bhand ?(?:soap|wash)/i.test(rest)) cant.push("not foam");
    return " ";
  });
  const start = no ? STARTS.all : STARTS.named;
  start.lastIndex = 0;
  for (let m = start.exec(rest); m; m = start.exec(rest)) {
    const after = rest.slice(m.index + m[0].length);
    const words = after.match(/^(?:[^,;:.?!\n]|\.(?=\d))*/)![0].split(" ").slice(0, 6);
    const size = SIZE.exec(after)?.[0];
    if (size) for (const code of sized(size)) packs.add(code);
    let cut = size?.length ?? 0;
    const byHand = cut === 0 ? BY_HAND.exec(after) : null;
    if (byHand) {
      takeOut("hand dishwashing");
      const wanted = `${rest.slice(0, m.index)} ${after.slice(byHand[0].length)}`;
      // Hand care too, when it's soap or sanitizer they're after.
      if (/\b(?:soaps?|saniti[sz]ers?)\b/i.test(`${byHand[1]} ${wanted}`) && !/\bhand ?(?:soap|saniti)/i.test(wanted)) takeOut("hand wash");
      cut = byHand[0].length;
    }
    const usedIn = cut === 0 ? USED_IN.exec(after)?.[0].length : undefined;
    // "Not in the machine": the "in the" went with the no.
    if (cut === 0 && (usedIn || /^(?:dish ?)?(?:machine|washer) (?:kind|type|ones?|stuff)\b/i.test(after) || /\b(?:in|from) (?:(?:the|our|your|an?|any)\s+)?$/i.test(m[0]))) {
      const where = after.slice(usedIn ?? 0).match(/^(?:[^,;.?!\n]|\.(?=\d))*/)![0].trim().split(/\s+/);
      for (let n = Math.min(4, where.length); n > 0 && cut === 0; n -= 1) {
        const said = where.slice(0, n).join(" ");
        const use = USED_FOR.find(([place]) => place.test(corrected(said)))?.[1];
        const key = use ? same(use) : same(corrected(said));
        if (!RULES.has(key) || (!use && /^(?:hotel|bar|resort)$/.test(key))) continue;
        takeOut(key);
        cut = (usedIn ?? 0) + after.slice(usedIn ?? 0).indexOf(said) + said.length;
      }
    }
    // "Non-chlorine sanitizer" wants a sanitizer.
    const least = /^non-?$/i.test(m[0].trim());
    for (let i = 1; i <= words.length && cut === 0; i += 1) {
      const said = words.slice(0, least ? i : words.length + 1 - i).join(" ");
      // "Not sanitizing" is a fault, not a choice.
      const key = same(corrected(said));
      const found = /^\S*(?:ing|ed)$/i.test(said) && key !== "matting" ? undefined : RULES.get(key);
      if (!found && !NOT_SAID.has(key)) continue;
      if (!found) unread = true;
      // "Replacement for the ES-2000" is another machine.
      const before = /^(?:instead of|in place of|in lieu of|rather than)/i.test(m[0].trim()) ? named(rest.slice(0, m.index), true) : undefined;
      if (before && found) swaps.push([key, before]);
      if (!(/^(?:alternative|substitute|replacement)/i.test(m[0]) && [...(found ?? [])].some((id) => EQUIPMENT.has(id)))) takeOut(key);
      cut = said.length;
    }
    if (cut === 0) {
      // The dry wipes come as refills, and that one is printed.
      const says = /^(?:the )?refills?\b/i.test(after) && /\b(?:wipes?|rolls?|canisters?)\b/i.test(rest) ? null : DESCRIBING.exec(after);
      if (says) {
        cant.push(`${/\bnot\s*(?:(?:the|any|an?)\s+)*$/i.test(m[0]) ? "not" : "no"} ${says[1]!.replace(/^(?:(?:too|so|very|super|really|that|the|a|an|any)\s+)+/i, "")}`);
        cut = says[0].length;
      }
      const other = says ? null : NOT_HERE.exec(after);
      if (other) {
        notHere.push(other[1]!.replace(/^(?:(?:the|a|an|any)\s+)+/i, ""));
        if (/\bpaper towels?\b/i.test(other[1]!)) takeOut("towel");
        cut = other[0].length;
      }
      // "2 cs bleach, no chicken": nothing here is food, so nothing here goes. An allergy is another matter.
      const food = says || other ? null : /^(?:(?:the|any|a|an) )?([a-z]{3,})\b/i.exec(after);
      if (food && (FOODS.has(food[1]!.toLowerCase()) || FOODS.has(food[1]!.toLowerCase().replace(/s$/, "")) || /^(?:fries|chicken|milk|rice|food|drinks?)$/i.test(food[1]!)) && !/^(?:(?:pea|tree)? ?nuts?|gluten|latex|soy|shellfish|dairy|wheat|eggs?)$/i.test(food[1]!) && !RULES.has(same(food[1]!)) && !ON_A_DIET.test(query) && !/\bfood[ -](?:safe|grade|contact)/i.test(query)) {
        notHere.push(food[1]!);
        cut = food[0].length;
      }
    }
    if (cut === 0) continue;
    // "No glass cleaner" isn't a wish for a cleaner.
    if (!least) cut += /^ ?cleaners?\b/i.exec(after.slice(cut))?.[0].length ?? 0;
    // "Skip the wet ones."
    cut += ONES.exec(after.slice(cut))?.[0].length ?? 0;
    // "No bleach or quat", "without bleach and ammonia": the next one is out too.
    let left = after.slice(cut);
    if (COULD_BE.test(left.replace(JOINED_NAME, "item"))) unread = true;
    const next = () => LISTED.exec(left) ?? JOINED.exec(left);
    for (let more = next(); more; more = next()) {
      const alsoSize = SIZE.exec(left.slice(more[0].length))?.[0];
      if (alsoSize) {
        for (const code of sized(alsoSize)) packs.add(code);
        left = left.slice(more[0].length + alsoSize.length);
        continue;
      }
      const words = left.slice(more[0].length).split(/[\s,;.?!()]+/).slice(0, 4);
      let n = words.length;
      while (n > 0 && !RULES.has(same(corrected(words.slice(0, n).join(" ")))) && !NOT_SAID.has(same(corrected(words.slice(0, n).join(" "))))) n -= 1;
      if (n === 0) {
        if (/^\s*(?:,|n?or|\/)/i.test(more[0])) unread = true;
        break;
      }
      const said = words.slice(0, n).join(" ");
      takeOut(same(corrected(said)));
      if (NOT_SAID.has(same(corrected(said)))) unread = true;
      left = left.slice(more[0].length + said.length).replace(/^ ?cleaners?\b/i, "");
    }
    // "Bleach or quat but no quat": the "but" was only for the no.
    const kept = rest.slice(0, m.index).replace(/\s*,?\s*\bbut(?: (?:please|pls|just|also|maybe))*\s*$/i, "");
    rest = `${kept} ${left}`;
    start.lastIndex = kept.length;
  }
  // "No bleach, quat instead."
  if (outs.length > 0) rest = rest.replace(/\binstead\b(?! of\b)/i, " ");
  // "Detergent, no machine": what goes in it is out as well, unless they named one.
  if (/\b(?:detergents?|soaps?|saniti[sz]ers?|chemicals?|cleaners?)\b/i.test(rest) && !/\b(?:machines?|dish ?washers?|rinse (?:aid|additive|agent))\b/i.test(rest) && !new RegExp(String.raw`\b(?:${IN_FULL})\b`, "i").test(rest)) {
    if (outs.some((o) => /^(?:dish )?machine$/.test(o))) takeOut(same("for machine"));
    if (outs.some((o) => /^(?:dish(?:washing)?(?: (?:soap|detergent|liquid))?|warewashing)$/.test(o)) && !/\b(?:dish|glass|laundry|linen|floor|hand)/i.test(rest)) takeOut(same("for dishes"));
  }
  // Never the wide one for the narrow one: "sanitizer rather than bleach" isn't bleach.
  for (const [out, wanted] of swaps) if (!GAS.test(out) && [...(RULES.get(out) ?? [])].some((id) => !RULES.get(wanted)?.has(id))) for (const id of RULES.get(wanted) ?? []) if (id !== "smartpower" && outs.every((o) => o === out || !RULES.get(o)?.has(id))) ids.delete(id);
  for (const id of new Set(PARTS.map((part) => part.id))) {
    const parts = PARTS.filter((part) => part.id === id);
    const gone = parts.filter(({ words }) => outs.some((o) => words.test(o)));
    if (gone.length === 0) continue;
    // "Bar mats, no strips" keeps the mats. "No strips, no SMARTPOWER" keeps none of it.
    const whole = outs.some((o) => RULES.get(o)?.has(id) && !gone.some(({ words }) => words.test(o)));
    // "Smartpower, no rinse aid" is still SMARTPOWER.
    if (id === "smartpower" && ids.has(id) && !whole && /\bsmart ?power\b/i.test(rest)) both.delete(id);
    else if (ids.has(id) && (whole || !parts.some((part) => !gone.includes(part) && part.has.test(rest)))) continue;
    ids.delete(id);
    if (id === "stainless" || id === "blue-towel") both.add(id);
    for (const { code } of gone) if (code) packs.add(code);
  }
  // "Dish machines except ES-2000", "PanTastic only, no Lime-A-Way": the row stays, without that name.
  for (const [id, said] of INSIDE) {
    if (!ids.has(id) || !outs.every((o) => !RULES.get(o)?.has(id) || said.some(([key]) => key === o))) continue;
    const left = namesLeft(PRODUCTS.find((p) => p.id === id)!, outs);
    const wish = same(corrected(rest));
    const asked = said.filter(([key]) => ` ${wish} `.includes(` ${key} `)).map(([, name]) => name);
    if (left.size === 0 || (asked.length > 0 && !asked.some((name) => left.has(name))) || !about(rest).has(id)) continue;
    if (JUST_FOR.some(([job, names]) => job.test(wish) && ![...left].some((name) => names.test(name)))) continue;
    ids.delete(id);
  }
  // "Only 6117781", "bar mat strips only", "one gallon only": the rest of what's on that row can't be tapped.
  rest = rest.replace(ONLY_CODE, (all, a?: string, b?: string) => {
    const p = PRODUCTS.find((x) => x.packs?.some((k) => k.code === (a ?? b)));
    if (!p) return all;
    for (const k of p.packs!) if ((k.code ?? SHARED_CODE.code) !== (a ?? b)) packs.add(k.code ?? SHARED_CODE.code);
    return ` ${a ?? b} `;
  });
  rest = rest.replace(ONLY_KIND, (all, a?: string, b?: string) => {
    const said = plain(a ?? b!);
    if (/\b(?:test|quat|chlorine|bleach|sanitizer) strips?$/.test(said)) return all;
    const half = PARTS.find(({ words, id, code }) => code && said.split(" ").some((_, n, w) => words.test(w.slice(n).join(" "))) && (id !== "bar-mat" || /\b(?:bar|mats?|rails?)\b/i.test(rest)));
    if (!half) return all;
    for (const h of PARTS) if (h.id === half.id && h.code && h.code !== half.code) {
      packs.add(h.code);
      outs.push(OTHER_HALF[h.code]!);
    }
    return ` ${a ?? b} `;
  });
  rest = rest.replace(new RegExp(String.raw`\b(${NUMBERS.join("|")})(?=[\s-]*(?:gal|gals|gallons?|oz|ounces?|l|lit(?:er|re)s?)\b)`, "gi"), (n) => (ONLY_NEAR.test(rest) ? String(NUMBERS.indexOf(n.toLowerCase())) : n));
  for (const m of rest.matchAll(ONLY)) only.push(m[1] ?? m[2]!);
  if (only.length > 0) rest = rest.replace(ONLY, " ");
  // SMARTPOWER's sanitizers are the solid ones.
  if (outs.some((o) => /^solid(?: sanitizer)?$/.test(o)) && /\bsanitizers?\b/i.test(rest) && !/\b(?:detergents?|soap|smart ?power)\b/i.test(rest)) ids.add("smartpower");
  // "Hand soap, no dispenser."
  if (/\bdispens/.test(outs.join(" ")) && /\b(?:soap|sanitizer)\b/i.test(rest)) ids.delete("hand-care");
  // "Hand soap, not hand sanitizer": both are on the one row, and they want the row.
  if (/\bhand ?soaps?\b/i.test(rest) && !outs.some((o) => /^(?:(?:foam |antibacterial )?hand soap|hand care|for hand|hand)$/.test(o))) ids.delete("hand-care");
  const said = plainly(query);
  const diet = dietRequest(ON_A_DIET.test(query) ? said : notHere.reduce((t, food) => t.replace(new RegExp(String.raw`\b(?:no|not|without|skip|minus)\s+(?:(?:the|any|a|an)\s+)?${food.replace(/[^a-z ]/gi, ".")}\b`, "gi"), " "), said), { names: PRINTED });
  if (diet && diet.kind !== "contents") unread = true;
  if (UNSAID.test(said) || NOT_THIS.test(said) || THE_FOLLOWING.test(said) || NOBODY.test(said) || COVER_UP.test(said)) unread = true;
  if (rest.replace(FINE[DROPPED]!, " ").split(/[,;?!\n]|\.(?!\d)/).some((said) => SOFT_NO.test(plain(corrected(said)).replace(ORDINARY, " ")))) unread = true;
  const left = [...FINE, BARS].reduce((t, fine) => t.replace(fine, " | "), rest);
  // "Maybe Oasis 146 next time" reads the same as "maybe bleach next time".
  if (saysNo(left, PRINTED) || saysNo(left.replace(LONG_NAMES, "item"))) unread = true;
  return { others: false, ids, packs, only, outs, unproven, unread, cant, notHere, both, rest: rest.replace(/[^\S\n]+/g, " ").replace(/[\s,;]+$/, "").trim() };
}
