import { slips } from "./spelling.ts";

/*
 * Any word that could be about an accident, in English, Spanish, Filipino or CHamoru, spelled right or not.
 * It's cast wide on purpose: one of these only opens the first aid above the results. Whether somebody
 * really is hurt is read in safety.ts.
 */

const BODY = "(?:mata|kamay|balat|lalamunan|ilong|bibig|mukha|dibdib|braso|paa|tiyan|labi|dila)";
/** The same things said in Spanish, Filipino or CHamoru, as they'd be said in English. */
const ALSO_SAID: [RegExp, string][] = [
  // Filipino puts "my" after: "ang mata ko".
  [new RegExp(`\\b(${BODY}) (?:ko|namin)\\b`, "gi"), "my $1"],
  [new RegExp(`\\b(${BODY}) (?:niya|nya)\\b`, "gi"), "his $1"],
  [/\b(?:anak|bata|baby) (?:ko|namin)\b/gi, "my child"],
  [/\bhirap (?:na )?(?:ako |siya |sya )?(?:maka ?)?hu?m?inga\b/gi, "cant breathe"],
  [/\b(?:hindi|di) (?:ako |siya |sya |kami )?(?:maka ?)?hinga\b/gi, "cant breathe"],
  [/\b(?:naka|na|um|in|iin|ma) ?in[ou]m\b|\b(?:ininom|uminom|iniinom)\b/gi, "drank"],
  [/\b(?:nakakain|nakain|kinain|comio|comieron)\b/gi, "ate"],
  [/\b(?:nalunok|lumunok|nilunok|nakalunok)\b/gi, "swallowed"],
  [/\b(?:nalanghap|nakalanghap|nasinghot)\b/gi, "inhaled"],
  [/\b(?:napaso|nasunog|(?<!el )paso|sinengge|kimason)\b/gi, "burned"],
  [/\b(?:na)?talsik(?:an)?\b/gi, "splashed"],
  [/\b(?:natapon|natapunan|machuda|chuda|derram\w*)\b/gi, "spilled"],
  [/\b(?:nahalo|naghalo|hinalo|pinaghalo|mezcl\w*)\b/gi, "mixed"],
  [/\b(?:(?:ma|huma)?hapdi)\b/gi, "stinging"],
  [/\b(?:makati|nangangati)\b/gi, "itching"],
  [/\b(?:masakit|sumasakit|duelen?|dolor|puti|se siente mal)\b/gi, "hurts"],
  [/\b(?:namamaga|hinchad[oa]s?)\b/gi, "swollen"],
  [/\b(?:nahihilo|nahilo|maread[oa]s?|mareos?)\b/gi, "dizzy"],
  [/\b(?:nahimatay|hinimatay|desmay\w*)\b/gi, "fainted"],
  [/\b(?:na(?:g|su)*suka|sumu(?:su)?ka|mumuta)\b/gi, "vomiting"],
  [/\b(?:inuubo|umuubo|inubo|tosiendo|tos)\b/gi, "coughing"],
  [/\b(?:nalason|nalalason|intoxic\w*|envenen\w*)\b/gi, "poisoned"],
  [/\b(?:lason|veneno)\b/gi, "poison"],
  [/\b(?:amoy|mabaho|olor|huele|mutong)\b/gi, "smell"],
  [/\bmalangu\b/gi, "sick"],
  [/\b(?:humagong|hinagong|respir(?:ar?|o|an|ando|amos))\b/gi, "breathe"],
  [/\bno pued[oe]n?\b/gi, "i cant"],
  [/\b(?:nakainom|g(?:i|ui|umi|imi|uini|ini|umimi)men|(?:me|yo|se(?: lo)?|lo) tom[eo]|tomaron|tomo|beb(?:io|i|ieron)|trag(?:o|ue|aron)|ingir\w+)\b/gi, "drank"],
  [/\bquem(?:o|e|ad[oa]s?|aduras?|an?|aron|ando|aba)\b/gi, "burned"],
  [/\bard(?:en?|ia|or|iendo)\b/gi, "burning"],
  [/\bsalpic\w*\b|\b(?:me|le|se|nos) cay(?:o|eron)\b/gi, " me splashed "],
  [/\b(?:na)?buhusan\b/gi, " me splashed "],
  [/\b(?:me|le) entro\b/gi, " me got "],
  [/\b(?:(?:my|his) )?(?:mata|matak?hu|atado[kg]|ojos?)\b/gi, "my eye"],
  [/\b(?:(?:my|his) )?(?:balat|lass?as|piel)\b/gi, "my skin"],
  [/\b(?:(?:my|his) )?(?:kamay|kann?ai|canai|manos?|braso|brazos?)\b/gi, "my hand"],
  [/\b(?:(?:my|his) )?(?:mukha|(?:la|su|mi) cara)\b/gi, "my face"],
  [/\b(?:(?:my|his) )?(?:bibig|boca)\b/gi, "my mouth"],
  [/\b(?:(?:my|his) )?(?:lalamunan|garganta)\b/gi, "my throat"],
  [/\b(?:(?:my|his) )?(?:dibdib|pecho)\b/gi, "my chest"],
  [/\bpulmon(?:es)?\b/gi, "my lungs"],
  [/\b(?:batang|bata|patgon|hij[oa]s?|nin[oa]s?|bebe|neni)\b/gi, "child"],
  [/\b(?:sahig|satge)\b/gi, "floor"],
  [/\b[ck]loro\b/gi, "bleach"],
  [/\bjabon\b/gi, "soap"],
  [/\b(?:desinfectante|limpiador|quimicos?|kemikal\w*|kemicals?)\b/gi, "chemical"],
  [/\bdesengrasante\b/gi, "degreaser"],
  [/\b(?:ayuda|tulong|saklolo)\b/gi, "help"],
  [/\b(?:en|in) (?:el|los|las|la|mi|su)\b/gi, "in my"],
  [/\b(?:gi|sa)\b/gi, "in"],
  [/\b(?:ang|ng|yung|ung|mga|i(?= (?:child|bleach|eye|skin|hand|floor)))\b/gi, " "],
  // "Mata ko may bleach": there's bleach in it.
  [/\b(my (?:eyes?|hands?|face|skin|mouth|arms?|legs?|feet|foot)) (?:may|mayroon|meron|merong)\b/gi, "$1 has"],
  // The verb comes first in Filipino: "nainom ng anak ko".
  [/\b(drank|ate|swallowed) +(?:ng |ang |i )?my child\b/gi, "my child $1 it"],
  // "Bleach in my i", and "burning" typed in a hurry.
  [/\b(in (?:my|his|her|the)) i\b/gi, "$1 eye"],
  [/\beyez\b/gi, "eyes"],
  [/\bhes (?=(?:eyes?|hands?|face|mouth|arms?|skin|legs?)\b)/gi, "his "],
  [/\b(on (?:my|his|her)) fase\b/gi, "$1 face"],
  [/\bbre+the?\b|\bbreeth\b/gi, "breathe"],
  [/\bthro(?:w|)i?n?g? ?up\b/gi, "throwing up"],
  [/\bbru+n(ed|t|s|ing)?\b/gi, "burn$1"],
  [/\bdrnk\b/gi, "drank"],
  [/\bdi[zs]+y\b/gi, "dizzy"],
  [/\bit?ch(?:y|in|ing)\b/gi, "itching"],
  [/\bmou[ft]h?\b/gi, "mouth"],
  [/\bsipt\b/gi, "sipped"],
  [/\bpor (?:error|accidente|equivocacion)\b|\bsin querer\b/gi, "by mistake"],
  [/\bunc?on[cs]\w*us\b/gi, "unconscious"],
  [/\bpast out\b/gi, "passed out"],
  [/\bpois[eo]?n+e?d\b/gi, "poisoned"],
];
const translated = (query: string) => ALSO_SAID.reduce((t, [said, means]) => t.replace(said, means), query.normalize("NFD").replace(/[\u0300-\u036f]/g, "")).replace(/[^\S\n]+/g, " ");

/** The long ones, as they're spelled when they're typed right. */
const LONG = "swallow swallowed swallowing breath breathe breathed breathing inhale inhaled inhaling burning burned stinging itching itchy blister blisters vomit vomiting vomited unconscious collapsed fainted fainting dizzy cough coughing choking choked poison poisoned poisoning fumes drinking drank splashed splash splashing throat accident accidentally irritated irritation swollen swelling bleeding headache allergic nauseous nausea wheezing seizure ingested licked sipped gulped".split(" ");
/** Real words a letter away from one of those. */
const NOT_THOSE = new Set("bread breads breadth broth breach beach fixed fixing mixer couch rough tough dough though through turning burner burners burnish learning blinking drinkable drains drain draining drunken person persons prison raisin poise paint painted painting saint tainted fuses flumes plumes perfume perfumes fuzzy ditzy busy stringing string strings sting singing slinging swinging signing pitching stitching pitchy witching ditching catching stitchy bleaching bluster cluster blusters clusters booster boosters plaster threat threats treat treats shallow wallow hallow follow followed following allow allowed allowing hallowed swallows checking shocking cooking chopping cocking joking smoking soaking poking stocking sleeping peeling feeling sealing dealing ceiling spelling smelling shelling selling welling spleen flashed flash flashing splashy slashed squash washed wash washing stash slash slashing plash bedding breeding feeding seeding reeding wheeling seizures liked linked ticked picked kicked packed locked looked slipped shipped zipped tipped dipped ripped skipped snipped clipped pulped gulf gulped helped invested digested tested nested licked accent accents incident accidental comet edible dozy dizzily drank drink drinks breathable ancient banister banisters bitter bitters biter blaster blasters blasted blotter blotters blender blending blinder blinders blinker blinkers boasted bolster bolsters boring buried burying burping bursting burst buster busters breaking cooked collared collated couching drunk chopped chosen fanned feint flint fumed imitated imitation invitation invitations incitation infested irrigated irrigation lacked lucked secure seize sizzle scallop scallops scalloped shallot shallots shallows sullen stinking stolen supper sipper throw thrown throne squashed bathe bathed bathing beneath berth berry".split(" "));

/**
 * Taken, breathed in, on the skin or in the eyes, how it feels, what comes off it, and mixing. A place is never
 * one of these: a hospital, a clinic or an ambulance is somewhere that gets cleaned.
 */
const SAID = new RegExp(
  [
    String.raw`swallow\w*|ingest\w*|drank|drunk|drinks?|drinking|sip(?:s|ped|ping)?|swigs?|gulp\w*|chug\w*|guzzl\w*|slurp\w*|lick\w*|tast(?:e|es|ed|ing)|ate|eaten|chew\w*|mouth\w*`,
    String.raw`breath\w*|inhal\w*|fumes?|smell\w*|odou?rs?|stinks?|vapou?rs?|whiffs?|gas|gass?es|gass(?:ed|ing)|smok(?:e|es|ed|ing)|clouds?|bubbl\w*|fizz\w*|hiss\w*|foaming|foggy`,
    String.raw`eyes?|eyeballs?|eyelids?|contacts|contact lens(?:es)?|blind\w*|blurr\w*|(?:cant|cannot|couldnt|hard to|trouble) see(?:ing)?`,
    String.raw`burn\w*|sting\w*|stung|itch\w*|irritat\w*|rash(?:es)?|hives|blister\w*|(?:peel|flak)(?:s|ed|es|ing)|swell\w*|swollen|numb(?:ness|ed|ing)?|sore|tingl\w*|welts?|bumps?|bruis\w*|hurt\w*|pain(?:s|ful)?|bleed\w*|scald\w*|on fire|allerg\w*|reactions?|react(?:s|ed|ing)`,
    String.raw`dizz\w*|faint\w*|light ?headed|woozy|pass(?:e[ds]|ing)? out|black(?:ed|ing)? out|collaps\w*|unconscious\w*|vomit\w*|thr(?:ow|ew)\w* up|pu(?:k|ck)(?:ed|ing|es)|nause\w*|sick\w*|ill|cough\w*|wheez\w*|chok\w*|gag(?:s|ged|ging)?|gasp\w*|headaches?|seizures?|convuls\w*|diarrhea|the runs|foam\w* at|unwell|not feeling well|feel(?:s|ing)? (?:funny|weird|off|bad|strange|awful)|cr(?:y|ies|ied|ying)|tears|teary|hacking|shaky|sweaty|shaking|sweating|drool\w*|stomach|tummy|throat|lungs?|chest|tongue|lips?|nose|nostrils?|help me|is down (?:by|on|in|at|near|behind)|skin (?:\w+ ){0,2}red`,
    String.raw`poison\w*|toxic|antidotes?|overdos\w*|harmful|dangerous|lethal|deadly|fatal|hazard\w*|accidents?|accidentally|by mistake|911|wrong (?:bottles?|cups?|glass|jugs?|buckets?|pails?|chemicals?|drink)`,
    String.raw`mix(?:es|ed|ing)?|splash\w*|splatter\w*|squirt\w*|face ?ful?l?|the face|(?:hands?|arms?|legs?|knees?|feet|fingers?|head|face) (?:is|are|was|were|went|goes|gone|got|felt|feels?|turn(?:s|ed|ing)?)|(?:my|his|her|their|someones|somebodys|the \w+s) (?:skin|fingertips?|hands?|fingers?|face|arms?|legs?|foot|feet|neck|head|hair|scalp|back|lap|wrists?|forearms?|thumbs?|palms?|toes?|knees?|ears?|cheeks?|cuts?|gloves?|boots?|shoes?|shirt|sleeves?|pants|masks?|goggles|ring|clothes)`,
    String.raw`(?:on|at|over|hit|burned|sprayed) (?:me|him|her|them|myself|himself|herself)`,
    String.raw`touch(?:ed|es|ing)|to touch|bare (?:hands?|arms?|feet|foot|skin)|expos(?:ed|ure)|not (?:responding|moving|waking|breathing)`,
  ].map((x) => `\\b(?:${x})\\b`).join("|"),
);

const ending = (word: string) => /(?:ing|ed)$/.exec(word)?.[0] ?? "";
/** "Inhailed" is inhaled: one letter out, or two in a long word. */
function righted(word: string): string {
  if (word.length < 5 || word.length > 14 || NOT_THOSE.has(word) || LONG.includes(word) || !/^[a-z]+$/.test(word)) return word;
  return LONG.find((right) => {
    if (right[0] !== word[0] || Math.abs(right.length - word.length) > 2) return false;
    return slips(word, right) <= (right.length - ending(right).length > 6 ? 2 : 1);
  }) ?? word;
}
/** The request in plain English words, for reading only. */
export const inEnglish = (query: string) => translated(query).replace(/[A-Za-z]{5,}/g, (w) => righted(w.toLowerCase()) === w.toLowerCase() ? w : righted(w.toLowerCase()));

/** Whether any word of it could be about an accident. `text` is lowercase, with what an order says already out of it. */
export const sounds = (text: string) => SAID.test(text);
