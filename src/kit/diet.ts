/**
 * Does this search ask to leave a food out, or whether a food is safe or allowed for someone?
 * "pork free", "no shellfish", "allergic to eggs", "halal beef", "walang baboy", 卵アレルギー, えびが食べられない.
 *
 * Run it before matching products. When it answers, list nothing except an item whose own source prints the claim,
 * show "We can't tell from here. Ask us.", and send the buyer's text exactly as typed.
 *
 * Fat, sugar, salt and caffeine aren't covered: those are printed facts about a product, so the site's own search answers them.
 */

export interface DietRequest {
  /**
   * "avoid": they named a food they don't want. "suitable": an allergy, a diet or a religious rule.
   * "contents": they ask whether something contains a food ("does 000826 contain wheat?"). The item they ask about may be shown, never the food.
   */
  kind: "avoid" | "suitable" | "contents";
  /** The foods they named, folded to lowercase and singular (Japanese in hiragana). Never list anything that is, or contains, one of these. */
  foods: string[];
}

interface Options {
  /** Printed product names and brands. One that holds a word like "free" ("Non-Dairy Creamer") is a product, not a request. */
  names?: Iterable<string>;
  /** Is this lowercase, singular word a food on this site? Adds the site's own foods to the common ones below. */
  isFood?: (word: string) => boolean;
}

export const FOODS = new Set(
  // English
  ("shellfish seafood fish shrimp prawn crab lobster crawfish clam mussel oyster scallop squid octopus calamari tuna salmon anchovy " +
    "egg milk dairy cheese butter cream lactose whey casein soy soya soybean wheat gluten flour barley rye oat corn yeast " +
    "peanut nut almond walnut pecan pistachio cashew hazelnut macadamia coconut sesame mustard celery sulfite sulphite msg " +
    "meat pork ham bacon lard beef chicken poultry turkey duck lamb gelatin sausage onion garlic mushroom pineapple chocolate alcohol " +
    "aspartame sucralose saccharin stevia splenda xylitol sorbitol nitrate nitrite preservative additive dye colorant carrageenan bpa fructose " +
    // Tagalog and Ilocano
    "baboy baka manok hipon isda alimango pusit itlog gatas keso mani toyo trigo karne " +
    // CHamoru
    "babui guaka katne mannok guihan uhang chada leche " +
    // Spanish
    "huevo queso pescado marisco mariscos camaron camarones cacahuate cacahuates nueces cerdo puerco pollo carne").split(" "),
);

/** What to call one of the words above in a sentence: "no leche" is about milk, so never print "its page doesn't list leche". Match on this too. */
const IN_ENGLISH = new Map(
  ("baboy pork,babui pork,cerdo pork,puerco pork,baka beef,guaka beef,manok chicken,mannok chicken,pollo chicken,hipon shrimp,uhang shrimp,camaron shrimp,camarones shrimp," +
    "isda fish,guihan fish,pescado fish,alimango crab,pusit squid,marisco shellfish,mariscos shellfish,itlog egg,chada egg,huevo egg,gatas milk,leche milk,keso cheese,queso cheese," +
    "mani peanut,cacahuate peanut,cacahuates peanut,nueces nut,toyo soy,trigo wheat,karne meat,katne meat,carne meat").split(",").map((pair) => pair.split(" ") as [string, string]),
);
/** The English for a Tagalog, CHamoru or Spanish food word, or the word itself. */
export const foodInEnglish = (word: string) => IN_ENGLISH.get(word.toLowerCase()) ?? IN_ENGLISH.get(word.toLowerCase().replace(/s$/, "")) ?? word;

/** A brand asked about one of these ("does SkyFlakes have wheat") is a question about the label. */
/** After "any nuts in": a pack or a place, so they're shopping. */
const PACKS = new Set("stock bulk small large smaller larger can bag box case carton jar bottle gallon pack tray flat tub pouch bucket pail pound dozen size".split(" "));
/** Typed alone, these are still a question about what's in something. */
const ASKED_ABOUT = new Set("redyellowblue tartrazine phenylalanine phenylketonuric phenylketonuria pku aspartame sucralose carrageenan bpa nitrate nitrite sulfite sulphite".split(" "));
const ALLERGENS = new Set("wheat gluten lactose casein whey soy nut peanut egg milk dairy sesame sulfite shellfish".split(" "));
/** Nobody shops for these, so "does pepsi have aspartame" can only be about what's in it. "Does your store have eggs" is about stock. */
const ADDITIVES = new Set("aspartame sucralose saccharin xylitol sorbitol nitrate nitrite sulfite sulphite preservative additive dye colorant carrageenan bpa msg fructose".split(" "));

const SUITABLE = ("arerugi arerugii areregii areregi guruten allergy allergic allergen anaphylaxis anaphylactic epipen celiac coeliac intolerant intolerance halal haram kosher " +
  "vegan vegetarian pescatarian gluten gf meatless muslim islamic jewish hindu jain passover ramadan " +
  "diabetic diabetes keto ketogenic").split(" ");
/** Real words one slip away from a word above. */
const NOT_SUITABLE = new Set(["alley", "alleys", "valley", "gallery", "vegas", "began", "energy", "alleged", "glutes", "median", "muslin", "hind", "jean", "jeans", "jains", "raman", "ramon"]);
/** Japanese foods typed in our letters, before "nashi" or "nuki" (without). On its own, nashi is a pear. */
const ROMAJI = new Set("tamago butaniku buta gyuniku niku toriniku tori ebi kani ika tako kai sakana gyunyu komugi daizu soba shoyu miso mame goma nattsu piinattsu katsuobushi dashi wasabi negi tamanegi ninniku mayo mayonezu chiizu bata sake arukoru".split(" "));

/** Real words one or two slips away from a food. "no batter" isn't "no butter". */
const NOT_FOODS = new Set("catfish better batter bitter butler daily floor clamp turnkey scallion addition additional gelato chopping orion union guava calamansi kalamansi".split(" "));

const NO = new Set(["no", "without", "minus", "except", "avoid", "avoiding", "exclude", "excluding", "omit", "zero", "never", "wo", "neither", "nor", "walang", "wala", "bawal", "ayaw", "hindi", "huwag", "sin"]);
const REFUSE = new Set(["eat", "eats", "have", "want", "wants", "like", "use", "take", "consume", "touch", "serve", "serves", "cook", "cooks", "allow", "allows", "contain", "contains", "include", "includes", "show", "shows", "give", "list"]);
const NEGATED = new Set(["dont", "doesnt", "cant", "cannot", "wont", "didnt", "isnt", "shouldnt", "mustnt", "arent"]);
/** Words that can stand between "no" and the food. */
const BETWEEN = new Set(["any", "added", "a", "an", "the", "of", "kind", "type", "trace", "traces", "tree", "real", "from", "me", "us", "ko", "ako", "namin", "kami", "po", "ng", "sa", "na", "to"]);
/** Something here "has eggs" when it stocks them. */
const PLACES = new Set("store shop market supermarket warehouse branch location office company bakery place truck island guam saipan tinian rota harmon tamuning dededo barrigada tumon".split(" "));
/** In "do ___ have eggs": people and lists, which have eggs by stocking them. */
const NOT_THINGS = new Set("you we i they he she it u ya yall guy folk people anyone anybody someone somebody everyone everybody team staff driver supplier vendor distributor wholesaler farm hotel restaurant customer brand website site list catalog menu department section shipment order price sale special".split(" "));
const JOIN = new Set(["or", "and", "nor", "at", "o", "tree"]);
/** After "free": the buyer means no charge. */
const FREE_OF_CHARGE = new Set(["delivery", "shipping", "sample", "pickup", "range", "refill", "charge", "trial", "gift", "parking", "on", "with", "cooler", "dispenser"]);

/** A second choice, not a "no": "if you don't have shrimp, crab is fine". "If no nuts, muffins are fine" may be an allergy, so it stays a "no". */
const FALLBACK = /\bif (?:you|u|yall|you guys|they) (?:dont|do not) (?:have|carry|got) (?:any )?(?=[a-z])(?!.*\bin (?:it|them|this|that|those|these|the)\b)(?=(?:[\w&]+ ){0,3}[\w&]+ ?(?:,|then\b).*\b(?:fine|ok|okay|good|works?|will do|instead|send|get|give)\b)(?!.*\b(?:forget|cancel|skip|nothing|never ?mind)\b)/g;

function fold(text: string): string[] {
  return text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[\s\S]+/, spellNo)
    // "No baboy, manok lang", "ayaw ko ng hipon, isda na lang": lang is "only", after the thing.
    .replace(/(?<=[,.;]\s*)(?!(?:no|walang?|hindi|ayaw|huwag|wag|and|or)\b)((?:[a-z]+ ){0,3}?[a-z]+) (?:na ?lang|lang|lamang)\b/g, "just $1")
    // "No beef or pork. Chicken please": a new sentence that asks is what they want.
    .replace(/(?<=[a-z][.!?]\s+)(?!(?:no|not|nor|or|and|also|without|any|nothing|none|thanks?|allergic|same|skip|hold|leave|avoid|keep|remove|yes)\b)(?=(?:[a-z]+ ){1,3}(?:please|pls|plz)\b)(?!(?:[a-z]+ ){0,3}(?:too|either|also|free|out|off|no|not)\b)/g, "need ")
    // "86 the shrimp, tuna 2 cs": an amount makes it an order.
    .replace(/(?<=[a-z],\s*)(?!(?:no|not|nor|or|and|also|without|any|skip|hold|leave|avoid|keep|remove|than|need)\b)(?=(?:[a-z]+ ){1,3}\d+ ?(?:cs|c\/s|cases?|bags?|box(?:es)?|ctns?|dz|dozens?)\b)/g, "need ")
    // "no pork - beef and chicken only", "without shrimp. Lobster and crab only": what follows is all they want.
    .replace(/(?<=[a-z](?:\s+[-\u2013\u2014]\s+|\s*[;.:\n]\s*))(?!(?:no|not|nor|or|and|also|without|any|nothing|none|thanks?|allergic|same|skip|hold|leave|avoid|keep|remove|yes|just|only|the|if)\b)((?:[a-z]+,? ){1,6}?)only\b(?=[\s.!]*(?:please|pls|thanks?|thank you|po)?[\s.!]*$)/g, "just $1")
    .replace(/\bw\s?\/\s?o(?:ut)?\b/g, "without")
    // "croissants -chocolate", "n0 nuts", "g.f. muffins". Not "coca-cola" or "chips - large".
    .replace(/(^|[\s([{,;:])[-\u2212\u2013\u2014\uff0d](?=[a-z]{3})|([([{])[-\u2212\u2013\u2014\uff0d] (?=[a-z]{3})/g, "$1$2no ")
    .replace(/\bn0(?= )/g, "no").replace(/\b(?:x|s)?cept(?= [a-z])/g, "except")
    // "no pig", "pig free", "we don't eat swine": pork. "pigs feet" reads the same in a printed name, so it still matches.
    .replace(/\b(?:pigs?|swine|hogs?)\b/g, "pork")
    // "pork-less"
    .replace(/([a-z]{3})-less\b/g, "$1less")
    .replace(/\bg\.\s?f\b\.?/g, "gf")
    .replace(/['’‘`´]/g, "")
    .replace(FALLBACK, "if short ")
    .replace(/\bf+r+e+\b/g, "free")
    .replace(/\bp(?:ea)?nut?s?\b/g, "peanut")
    .replace(/\b(?:wihout|witout|withot|whithout|withuot|wihtout|witohut|withou|withouth|wthout|withought)\b/g, "without")
    .replace(/\bwhole[\s-]?(wheat|grain)/g, "$1")
    // "without red dye", "no food coloring", "artificial colors". Not "red food coloring", which is a bottle on a shelf.
    .replace(/\b(no|without|avoid|any|zero|omit|contain|contains) (?:(?:red|yellow|blue|green|artificial|added|food) ){1,3}(?:dyes?|colou?r(?:s|ing|ings|ant|ants)?)\b/g, "$1 dye")
    .replace(/\bartificial(?:ly)? colou?r(?:s|ing|ings|ed)?\b/g, "colorant free")
    // "keep the dairy out", "leave the egg out of it". Not "keep the milk out of the sun".
    .replace(/\b(?:keep|leave|take|taking|leaving|keeping) (?:the |any |all )?([a-z]+(?: [a-z]+)?) (?:out|off)\b(?! of (?!it\b|them\b|this\b|mine\b|ours\b))/g, "skip $1")
    // "coconut makes her sick", "strawberry gives him hives", "breaks out from strawberries", "coconut sensitivity", "reaction to eggs"
    .replace(/\b(?:gives?|gave|giving) (?:me|him|her|them|us|my [a-z]+) (?:hives|a rash|rashes|a reaction|a stomach ?ache|migraines?|headaches?)\b/g, "allergy")
    .replace(/\b(?:makes?|made) (?:me|him|her|them|us|my [a-z]+) (?:sick|ill|itch|itchy|swell|break out|throw up)\b/g, "allergy")
    .replace(/\b(?:break|breaks|broke|breaking|broken) out (?:from|with|in hives from|when (?:he|she|they|i) eats?)\b/g, "allergic to")
    .replace(/\b(?:sensitive|sensitivity|reacts|reaction|hives) (?:to|from) (?!heat|light|touch|water)/g, "allergic to ")
    .replace(/\b(?:sensitivity|sensitivities|hives|allergic reaction|reactions?\b)/g, "allergy")
    // "hates coconut", "can't stand coconut", "not a fan of raisins", "sans onion"
    .replace(/\b(?:hates?|hated|dislikes?|disliked|detests?|sans(?! rival)|can(?:t|not| not) stand|can(?:t|not| not) do|not (?:a )?(?:big )?fans? of|not into|sick of|tired of) /g, "no ")
    // "anything apart from rye", "donuts besides maple". Not "besides chicken, I need rice".
    .replace(/\bapart from /g, "other than ")
    .replace(/(\w) besides /g, "$1 other than ")
    // "no need for shrimp", "no thanks on the milk"
    .replace(/\b(?:no|dont|not) need (?:for |any )?(?=[a-z])/g, "no ")
    .replace(/\bno thanks? (?:on|to|for) /g, "no ")
    // "no pork, chicken only", "any milk in this week"
    .replace(/([,.;]) ?([a-z]+(?: [a-z]+)?) only\b/g, "$1 only $2")
    .replace(/\bin (?=(?:this week|today|yet|right now|now)\b)/g, "in stock ")
    // "prawns are a no-go", "pork is off the table", "pork is out, chicken only". Not "chicken is out, need 5 cases".
    .replace(/\b([a-z]+) (?:is|are) (?:a )?(?:no[\s-]?go|off the table|off limits|off-limits|a no)\b/g, "$1 free")
    .replace(/\b([a-z]+) (?:is|are) out\b(?! of)(?=.*\b(?:only|just|instead)\b)/g, "$1 free")
    // "No more beef". Not "we have no more beef" or "no more beef, need 5 cases".
    .replace(/^\s*no more (?!.*\b(?:need|order|left|send|until|than)\b)/, "no ")
    // "swap bacon for ham", "replace the bacon with ham": the first one goes
    .replace(/\b(?:swap|replace|switch|trade) (?:out )?(?:the |my |our )?([a-z]+(?: [a-z]+)?) (?:for|with) /g, "no $1 get ")
    // "Instead of shrimp, crab legs": the crab is what they want. Not "instead of shrimp, crab or lobster, send fish".
    .replace(/(^\s*|[.;,!?] ?|\bget )(?:instead of|rather than|in place of) ([a-z]+(?: [a-z]+)?) ?, ?(?!.*\b(?:or|nor)\b)(?=[^,]+(?:, ?(?:\d|please|pls|plz|thanks|thank)[^,]*)*$)/g, "$1get no $2 get ")
    // "rice instead of pork", "chicken rather than pork"
    .replace(/\b(?:instead of|rather than|in place of) /g, "get no ")
    // "prefer chicken to pork"
    .replace(/\bprefer ([a-z]+(?: [a-z]+)?) (?:to|over) /g, "$1 get no ")
    // "86 shrimp", "cancel the bacon", "stop sending us milk", "not interested in pork", and CHamoru "munga babui", "taya babui", "ti ya-hu babui"
    .replace(/\b(?:86|cancel|scratch|drop(?! (?:the |my |our |it )?(?:[a-z]+ ){0,3}(?:at|by) (?:the|our|my|your) )|(?:stop|quit) (?:sending|ordering|buying)(?: us| me)?|not interested in|pass on|munga|ahe|taya|ti ya-?hu) (?:the |any |yo )?(?=[a-z])/g, "no ")
    .replace(/\btriggers?(?: is| are|:) (?=[a-z])/g, "allergic to ")
    // "nothing with dairy", "nothing containing nuts"
    .replace(/\bnothing (?:with|containing|that has|that contains|made with) /g, "no ")
    // "no red 40", "without yellow dye 5". Not "red 40 oz cups".
    .replace(/\b(no|without|avoid|any) (?:red|yellow|blue) (?:dye )?(?:#|no\.? ?|number )?(?:40|[1-6])\b(?! ?(?:oz|lb|ct|gal|pack|case|inch))/g, "$1 dye")
    // "red 40", "yellow 5", "blue dye 1" by themselves. Not "blue 2 cases" or "yellow 5 gal".
    .replace(/\b(?:red (?:dye )?(?:#|no\.? ?|number )?40|yellow (?:dye )?(?:#|no\.? ?|number )?[56]|(?:red|blue) (?:dye |#|no\.? ?|number )[123]|blue [12] dye)\b(?! ?(?:oz|ounce|lb|pound|ct|count|gal|l\b|ml|pack|pk|pc|piece|case|box|bag|cup|plate|inch|in\b|ft|roll|dozen|"))/g, "redyellowblue")
    .replace(/\b(?:high[\s-]fructose )?corn syrup\b|\bhfcs\b/g, "fructose")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

function single(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  if (word.length > 4 && /(?:[sxz]|ch|sh|o)es$/.test(word)) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

/** One letter added, dropped, changed or swapped with its neighbor. */
function oneSlip(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const restA = a.slice(i);
  const restB = b.slice(i);
  return (
    restA.slice(1) === restB.slice(1) ||
    restA === restB.slice(1) ||
    restA.slice(1) === restB ||
    (restA.length > 1 && restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
  );
}

/** Two slips, for the long words people misspell most ("allergie", "vegitarien"). */
function near(word: string, target: string): boolean {
  if (word[0] !== target[0] || word.length < 5 || NOT_SUITABLE.has(word)) return false;
  if (oneSlip(word, target)) return true;
  // "meatleaf" and "meatloas" are meatloaf, not meatless.
  if (target.length < 7 || target === "meatless") return false;
  for (let i = 1; i <= word.length; i++) {
    if (oneSlip(word.slice(0, i) + word.slice(i + 1), target)) return true;
    if (oneSlip(word.slice(0, i) + (target[i] ?? "") + word.slice(i), target)) return true;
    if (oneSlip(word.slice(0, i) + (target[i] ?? "") + word.slice(i + 1), target)) return true;
  }
  return false;
}

/** Japanese foods, in hiragana and kanji. Katakana is turned into hiragana before reading, so エビ, えび and ｴﾋﾞ are one word. */
const JAPANESE_FOODS =
  "鶏卵|卵|玉子|たまご|えっぐ|まよねーず|乳製品|牛乳|乳糖|乳|みるく|ちーず|ばたー|くりーむ|小麦粉|小麦|麦|大豆|豆乳|そば|蕎麦|落花生|ぴーなっつ|あーもんど|かしゅーなっつ|なっつ|くるみ|胡桃|木の実|" +
  "えび|海老|かに|蟹|いか|烏賊|たこ|蛸|貝|牡蠣|かき|鮭|さけ|さば|鯖|鮑|あわび|いくら|魚卵|魚介|甲殻|魚|しーふーど|豚肉|豚|ぽーく|らーど|牛肉|牛|びーふ|鶏肉|鶏|ちきん|羊肉|羊|肉|べーこん|はむ|" +
  "ごま|胡麻|ぜらちん|化学調味料|うま味調味料|保存料|添加物|にんにく|玉ねぎ|ねぎ|きのこ|もも|りんご|きうい|ばなな|やまいも|山芋";
const AFTER_FOOD = "(?:類|製品|成分|粉|肉|由来|入り|えきす)?(?:など)?(?:を|が|は|も|の)?";
const J_AVOID = new RegExp(
  `(${JAPANESE_FOODS})${AFTER_FOOD}\\s?(?:抜き|ぬき|抜いて|無し|なし|無(?=$|\\s|の)|ふりー|不使用|未使用|除去|不可|ng|以外|除(?:いて|いた|く)|避け|で(?:蕁麻疹|じんましん|かゆ|発疹)|にあた(?:る|り|った)|食べ(?:られ)?(?:ない|ません|ず|れない|れません)|` +
    "使(?:わない|わず|いません|って(?:い)?(?:ない|ません)|用し(?:ない|て(?:い)?(?:ない|ません)))|含(?:まない|まず|みません|まれ(?:ない|ません|て(?:い)?(?:ない|ません))|んで(?:い)?(?:ない|ません))|" +
    "入って(?:い)?(?:ない|ません)|入れ(?:ない|ず)|苦手|だめ|駄目|いらない|いりません|要(?:らない|りません)|不要|対象外|たいしょうがい|じゃ(?:ない|ありません)|嫌い|きらい|結構です|けっこうです|遠慮|控え|(?:外|はず)(?:して|し\\S?て)|(?:に|は)?合(?:わない|いません))|のん(えっぐ|みるく|ちーず|ばたー|ぽーく)",
);
const J_CONTENTS = new RegExp(`(${JAPANESE_FOODS})${AFTER_FOOD}(?:入って(?:い)?(?:ます|る)|含(?:まれて(?:い)?(?:ます|る)|みます|まれます|んで(?:い)?(?:ます|る))|使(?:って|われて|用して)(?:い)?(?:ます|る))(?:の)?(?:か|\\?)`);
const J_SUITABLE = /あれるぎ|あれるげん|ぐるてん|はらー?る|はらーむ|むすりむ|いすらむ|こーしゃ|こしゃー|びーがん|ゔぃーがん|べじたりあん|菜食|精進|せりあっく|不耐/;

/** Half-width kana and full-width letters become the usual ones, and katakana becomes hiragana. */
function kana(text: string): string {
  return text.normalize("NFKC").toLowerCase().replace(/[\u30a1-\u30f6]/g, (letter) => String.fromCharCode(letter.charCodeAt(0) - 0x60));
}

/** Japanese is written without spaces, so it's read from the text itself. 栓抜き and 骨なし aren't requests: neither starts with a food. */
function readJapanese(text: string): DietRequest | null {
  const avoid = J_AVOID.exec(text);
  const contents = J_CONTENTS.exec(text);
  const food = avoid?.[1] ?? avoid?.[2] ?? contents?.[1];
  const foods = food ? [food] : [];
  if (J_SUITABLE.test(text)) return { kind: "suitable", foods: foods.length ? foods : [...(new RegExp(`(${JAPANESE_FOODS})${AFTER_FOOD}あれる`).exec(text)?.slice(1, 2) ?? [])] };
  if (avoid) return { kind: "avoid", foods };
  return contents ? { kind: "contents", foods } : null;
}

/** The common food a misspelled word was meant to be. */
function misspelledFood(word: string): string | undefined {
  const one = single(word);
  if (one.length < 5 || NOT_FOODS.has(one) || NOT_FOODS.has(word)) return undefined;
  return [...FOODS].find((target) => target.length >= 5 && (near(one, target) || near(word, target)));
}

function readWords(words: string[], isFood: (word: string) => boolean): DietRequest | null {
  const food = words.map((word) => isFood(single(word)) || isFood(word));
  const foods = new Set<string>();
  const add = (word: string) => foods.add(isFood(single(word)) ? single(word) : word);
  let avoid = false;
  let contents = false;

  /** Foods in a row from here: "shrimp or crab", "nuts, eggs and milk". */
  const takeFrom = (from: number, misspelled = false): boolean => {
    let at = from;
    while (at < from + 4 && BETWEEN.has(words[at] ?? "")) at++;
    if (!food[at]) {
      // "without walnts", "no choclate". Only after a plain "no", where a slip would show the food they ruled out.
      const meant = misspelled ? misspelledFood(words[at] ?? "") : undefined;
      if (!meant) return false;
      foods.add(meant);
      at++;
      if (JOIN.has(words[at] ?? "") && !takeFrom(at + 1, true)) return true;
      if (!food[at]) return true;
    }
    while (food[at] || (JOIN.has(words[at] ?? "") && (food[at + 1] || food[at + 2]))) {
      if (food[at]) add(words[at] ?? "");
      at++;
    }
    return true;
  };

  words.forEach((word, i) => {
    const next = words[i + 1] ?? "";
    // "no shellfish", "without pork or beef", "zero nuts". Not "coke zero, milk". Not "no 10 can", "no more beef" or "no eggs left": those are running out.
    if (NO.has(word) && (word !== "zero" || i === 0 || /^(?:with|has|have|contains?|and|or|wants?|needs?)$/.test(words[i - 1] ?? "")) && next !== "more" && !words.slice(i, i + 5).includes("left")) avoid = takeFrom(i + 1, true) || avoid;
    // "chicken, not pork", "ham, not salami". Not "fresh, not frozen tuna" or "rice, not sushi rice".
    if (word === "not" && (FOODS.has(single(next)) || (food[i + 1] && !food[i + 2]))) avoid = takeFrom(i + 1) || avoid;
    // "hotdogs that aren't pork". Not "why isn't chicken on your list".
    if (/^(?:arent|isnt)$/.test(word) && i > 0 && !/^(?:why|how)$/.test(words[i - 1] ?? "")) avoid = takeFrom(i + 1) || avoid;
    // "hold the pork", "leave out the egg". Not "hold the chicken until Friday".
    if ((/^(?:hold|skip|remove|omit|omitting|exclude|excluding)$/.test(word) || (/^(?:out|off)$/.test(word) && /^(?:leave|leaving|left)$/.test(words[i - 1] ?? ""))) && !words.some((later) => /^(?:until|till|til|for|order)$/.test(later))) avoid = takeFrom(i + 1) || avoid;
    // "does 000826 contain wheat", "is there egg in the noodles"
    if (word === "contain" || word === "contains" || (word === "there" && /^(?:is|are)$/.test(words[i - 1] ?? "") && / (?:in|on the) /.test(` ${words.slice(i + 2, i + 7).join(" ")} `) && !words.slice(i + 2).some((later) => PLACES.has(later) || PACKS.has(single(later))))) contents = takeFrom(i + 1) || contents;
    // "any nuts in the cadbury". Not "any shrimp in stock".
    if (word === "any" && /\bin (?:the|your|this|that|these|those|it|them)\b/.test(words.slice(i + 1, i + 7).join(" "))) contents = takeFrom(i + 1) || contents;
    // "which breads have milk". Not "which stores have milk" or "what brands have chicken".
    if (/^(?:has|have)$/.test(word) && i <= 4 && /^(?:which|what)$/.test(words[0] ?? "") && !words.slice(1, i).some((between) => /^(?:do|does|you|we|i|they|stores?|shops?|brands?|sizes?|days?|times?|locations?)$/.test(between))) contents = takeFrom(i + 1) || contents;
    // "do your rolls have milk in them"
    if (/^(?:has|have|got)$/.test(word) && /\bin (?:it|them|those|these)\b/.test(words.slice(i + 1, i + 7).join(" "))) contents = takeFrom(i + 1) || contents;
    // "does the peanut butter cookie have milk", "does the shake have nuts". Not "does your store have eggs" or "does the Harmon branch have eggs".
    if (word === "have" && words[0] === "does" && i <= 7 && (food.slice(1, i).some(Boolean) || /^(?:the|this|that)$/.test(words[1] ?? "")) && !words.slice(1, i).some((between) => PLACES.has(between))) contents = takeFrom(i + 1) || contents;
    // "do the muffins have eggs", "do these have nuts", "does your bread have milk". Not "do you have eggs", "do your stores have milk" or "do the drivers have milk".
    if (word === "have" && (words[0] === "do" || (words[0] === "does" && words[1] === "your")) && i >= 2 && i <= 7 && food[words.length - 1] && !words.slice(1, i).some((between) => PLACES.has(single(between)) || NOT_THINGS.has(single(between)))) contents = takeFrom(i + 1) || contents;
    // "does SkyFlakes have wheat". Not "does your store have nuts" or "does anyone have soy sauce".
    if (word === "have" && words[0] === "does" && i <= 5 && ALLERGENS.has(single(next)) && !words[i + 2] && !words.slice(1, i).some((between) => PLACES.has(between) || /^(?:any|some|every)(?:one|body)$|^(?:he|she|it|your|our)$/.test(between))) contents = takeFrom(i + 1) || contents;
    // "any nuts in mug", "any milk in the creamer". Not "any nuts in bulk" or "any eggs in Saipan".
    if (word === "any" && ALLERGENS.has(single(next)) && words[i + 2] === "in" && words[i + 3] && !/^\d/.test(words[i + 3] ?? "") && !words.slice(i + 3, i + 6).some((later) => PACKS.has(single(later)) || PLACES.has(later))) contents = takeFrom(i + 1) || contents;
    // "tartrazine", "which drinks have red 40"
    if (ASKED_ABOUT.has(single(word))) {
      foods.add(word === "redyellowblue" ? "dye" : single(word));
      contents = true;
    }
    // "does pepsi have aspartame"
    if (/^(?:has|have|got)$/.test(word) && words.slice(i + 1, i + 4).some((later) => ADDITIVES.has(single(later)))) contents = takeFrom(i + 1) || contents;
    // "don't eat pork", "can't have dairy", "we don't serve pork"
    // Not "do you not have pork": they're asking for it.
    if ((NEGATED.has(word) || (word === "not" && i > 0)) && REFUSE.has(next) && !(next === "have" && words[i - 1] === "you" && words[i - 2] === "do")) avoid = takeFrom(i + 2) || avoid;
    // "anything but shrimp", "all meat but pork", "other than pork"
    if ((word === "but" && [words[i - 1], words[i - 2]].some((before) => /^(?:all|(?:any|every)(?:thing)?)$/.test(before ?? ""))) || (word === "than" && words[i - 1] === "other")) avoid = takeFrom(i + 1) || avoid;
    if (word === "free") {
      // "free of nuts", "free from dairy"
      if ((next === "of" || next === "from") && takeFrom(i + 2)) avoid = true;
      // "nut free", "dairy and egg free". Not "chicken, free delivery".
      else if (food[i - 1] && !FREE_OF_CHARGE.has(single(next)) && !FREE_OF_CHARGE.has(next)) {
        let at = i - 1;
        while (food[at] || (JOIN.has(words[at] ?? "") && food[at - 1])) {
          if (food[at]) add(words[at] ?? "");
          at--;
        }
        avoid = true;
      }
    }
    // "coconut? no thanks", "nuts not ok", "pork not allowed"
    if (/^(?:no|not)$/.test(word) && /^(?:thanks|thank|thx|ok|okay|allowed|wanted|please)$/.test(next) && food[i - 1] && !food[i + 2]) {
      add(words[i - 1] ?? "");
      avoid = true;
    }
    // "pork no", "chicken yes, pork no"
    if (word === "no" && !next && food[i - 1]) {
      add(words[i - 1] ?? "");
      avoid = true;
    }
    // "ramen tamago nashi", "ebi-nuki". Not "nashi pear" or "2 cases nashi".
    if (/^(?:nashi|nuki|iranai|irimasen|fuyou)$/.test(word) && !/^pears?$/.test(next) && (ROMAJI.has(words[i - 1] ?? "") || FOODS.has(single(words[i - 1] ?? "")))) {
      foods.add(ROMAJI.has(words[i - 1] ?? "") ? (words[i - 1] ?? "") : single(words[i - 1] ?? ""));
      avoid = true;
    }
    // "nutfree", "eggless", "dairyless"
    const joined = /^(.{3,})(?:free|less)$/.exec(word)?.[1];
    if (joined && isFood(single(joined))) {
      add(joined);
      avoid = true;
    }
    // "non dairy"
    if (word === "non" && food[i + 1]) {
      add(next);
      avoid = true;
    }
  });

  const suitable = words.findIndex((word, i) => !(word === "kosher" && /^(?:salt|dill)/.test(words[i + 1] ?? "")) && SUITABLE.some((target) => word === target || single(word) === target || near(word, target) || near(single(word), target)));
  const plantBased = words.some((word, i) => word === "plant" && words[i + 1] === "based") || words.some((word, i) => word === "veggie" && /^(?:burger|patt|dog|sausage|meat)/.test(words[i + 1] ?? ""));
  if (suitable >= 0) {
    if (words[suitable + 1] === "to") takeFrom(suitable + 2);
    for (let at = suitable - 1; food[at] || JOIN.has(words[at] ?? ""); at--) if (food[at]) add(words[at] ?? "");
    return { kind: "suitable", foods: [...foods] };
  }
  if (plantBased) return { kind: "suitable", foods: [...foods] };
  if (avoid) return { kind: "avoid", foods: [...foods] };
  return contents ? { kind: "contents", foods: [...foods] } : null;
}

export function dietRequest(text: string, { names = [], isFood }: Options = {}): DietRequest | null {
  const known = (word: string) => FOODS.has(word) || (isFood?.(word) ?? false);
  let typed = ` ${fold(text).join(" ")} `;
  let japanese = kana(text);
  for (const name of names) {
    const printed = fold(name);
    // Only a name that would read as a request needs taking out.
    if (printed.length > 1 && typed.includes(` ${printed.join(" ")} `) && readWords(printed, known)) typed = typed.replace(` ${printed.join(" ")} `, " | ");
    const written = kana(name);
    if (/[^\u0020-\u024f]/.test(written) && japanese.includes(written) && readJapanese(written)) japanese = japanese.replace(written, "|");
  }
  return readWords(typed.trim().split(" "), known) ?? readJapanese(japanese);
}

/**
 * They've run out and want more: "Treet is out, need 3 cases for the weekend", "no more Treet on my shelf, need 5 cases".
 * Not "pork is out, need 3 cases of chicken".
 */
export const RAN_OUT = new RegExp([
  // "don't have enough hamburger buns, send 4 cs". Not "don't have enough eggs, send rice"
  /\b(?:don['\u2019]?t|do not) have enough (?=(?:[\w&]+(?![\w&]) ?){1,4}(?= ?[,.;!]? ?(?:(?:so|and|we|i|please|pls|can|could|u|you) )*(?:need|send|get|want|order|bring) (?:me |us )?(?:another |about |like )?(?:\d+|two|three|four|five|six|ten) ?(?:more )?(?:cases?|cs|boxes|box|bags?|packs?|pcs|pieces|trays?|lbs?|dozen)?(?: more)? ?(?:$|[,.;!]|(?:more|for|by|please|pls|today|tomorrow|asap)\b)))/,
  // "we have no more ketchup, please send two cases". Not "we have no more ketchup, send 2 cases mustard".
  /\b(?:have|got|theres|there is|there are) no more (?=(?:[\w&]+ ){0,2}[\w&]+ ?[,.;!] ?(?:(?:so|and|we|i|please|pls|can|could|u|you) )*(?:need|send|get|want|order|bring) (?:me |us )?(?:another |about )?(?:\d+|one|two|three|four|five|six|eight|ten|twelve|a few|a couple|some) (?:more ?)?(?:(?:cases?|cs|boxes|box|bags?|packs?|bottles|trays?|dozen) ?)?(?:$|[,.;!?|]|(?:asap|please|pls|by|today|tomorrow|this|thanks|soon|now)\b))/,
  // "no rice left, need more", "no gin left, can you send 3 more cases". Not "no rice left, need more beef".
  /\bno (?:more )?(?:[\w&]+ ){1,3}left(?= ?[,.;!]? ?(?:(?:so|and|we|i|please|pls|can|u|you) )*(?:need|send|get|want|order|bring) (?:me |us )?(?:(?:some |\d+ |a few |a lot )?(?:more|another|again)(?: (?:cases?|cs|bags?|box(?:es)?|packs?))?|\d+(?: ?(?:cases?|cs|bags?|box(?:es)?|packs?|boxes|trays?|lbs?))?)(?= ?(?:$|[,.;!?|]| (?:asap|please|pls|by|for|today|tomorrow|this|thanks|soon|now)\b)))/,
  /\b(?:is|are|were|was) (?:all |completely |totally )?out(?= ?[,.;]? ?(?:(?:so|and|we|i|please|pls|can|u|you) )*(?:need|send|get|want|order|bring) (?:me |us )?(?:another |about )?\d+ (?:more )?(?:cases?|cs|boxes|box|bags?|packs?|pcs|pieces|trays?|lbs?|dozen)? ?(?:more |asap |please |pls )?(?:$|[,.;!]|(?:for|by|before|to|today|tomorrow|tonight|this|on|asap|please|pls|thanks?)\b))/,
  /\bno more (?=(?:[\w&]+ ){1,3}(?:on (?:my|our|the) shel(?:f|ves)|at (?:my|our|the) (?:store|shop|restaurant|place)|in (?:my|our) (?:store|shop|kitchen|freezer|stockroom))\b.*\b(?:need|send|order|get)\b)/,
  // "no more Pepsi in the cooler, send 2 boxes", and at the very start "no more Pepsi, need 2 cases". Not "rice, no more Pepsi, need 2 cases"
  /\bno (?:more )?(?=(?:[\w&]+ ){1,3}(?:in|at|on|behind) (?:the|our|my) (?:walk[- ]?in |back |beer |drinks? |front )?(?:cooler|fridge|bar|walk[- ]?in|freezer|stockroom|storeroom|back|pantry|kitchen|store|shop|shelf|shelves|counter|case|chiller|reefer|house|restaurant)(?= ?[,.;!]? ?(?:(?:so|and|we|i|please|pls|can|could|u|you) )*(?:need|send|get|want|order|bring) (?:me |us )?(?:another |about |like )?\d+ (?:more )?(?:cases?|cs|boxes|box|bags?|packs?|pcs|pieces|trays?|lbs?|dozen)(?: more)? ?(?:$|[,.;!]|(?:more|for|by|before|to|today|tomorrow|tonight|this|on|asap|please|pls|thanks?)\b)))/,
  /^\s*(?:(?:hi|hey|hello|hafa adai|good morning|weve got|theres|there is|we|have|got|so|ok)\b[ ,.!]*)*no more (?=(?:[\w&]+(?![\w&]) ?){1,3}(?= ?[,.;!]? ?(?:(?:so|and|we|i|please|pls|can|could|u|you) )*(?:need|send|get|want|order|bring) (?:me |us )?(?:another |about |like )?\d+ (?:more )?(?:cases?|cs|boxes|box|bags?|packs?|pcs|pieces|trays?|lbs?|dozen)(?: more)? ?(?:$|[,.;!]|(?:more|for|by|before|to|today|tomorrow|tonight|this|on|asap|please|pls|thanks?)\b)))/,
].map((said) => said.source).join("|"), "g");

/** "No" words that rule nothing out: "no rush", "no. 10 can", "not today", "can't find", "free delivery". */
const HARMLESS = [
  // "2 loaves of Roman Meal. No other brands": the one they named is what they want. "Our usual guy is out, need 30 loaves."
  /\bno (?:others|other (?:brands?|kinds?|types?|sorts?|flavou?rs?|sizes?|ones?))\b(?=\W*(?:(?:please|pls|plz|thanks?|thank you|tnx|thx)\b\W*)*(?:$|[.,;!?\n]))/g,
  /\b(?:my|our|the) (?:usual|regular|normal|other) (?:guy|supplier|vendor|distributor|driver|source|rep) is (?:out|away|closed|sick)(?! (?:of|on)\b)/g,
  // "not looking for a quote, I just need to know if you sell ketchup", "2 cs ketchup asap or no deal"
  /\bnot (?:looking for|asking for|after|needing) an? (?:quote|price|discount|invoice|bill|receipt|meeting|demo|call)\b|\bor no deal\b(?= ?(?:$|[,.;!?|]))/g,
  // "no price on the tiramisu, how much?", "isn't there a bear claw"
  /\bno prices? (?:on|for|listed (?:on|for)|showing (?:on|for)) |\b(?:isnt|arent|wasnt) there (?:an? |any |some )(?!(?:way|chance|other|alternative|substitute)\b)/g,
  // "we don't have a supplier yet", "won't need it until Friday: 3 cs rice". Not "won't need the rice until Friday"
  /\b(?:dont|do not) (?:currently |really |even )?have (?:an? |any )?(?:\w+ )?(?:suppliers?|vendors?|distributors?|sales rep|rep|loading dock|forklift)\b(?: (?:yet|right now|at the moment|here|anymore))?|\b(?:wont|will not|dont|do not) (?:really )?need (?:it|them|this|these|any of it|the order|delivery) (?:until|till|til|before)\b/g,
  // "3 cs gin, nothing too expensive", "we never ordered sake before, want to try 2 cases". Not "we never want sake"
  /\bnothing (?:too|super|very|crazy|really) (?:expensive|pricey|costly|fancy|big|crazy)(?= ?(?:[,.;!?)|]|$))|\bnever (?:ordered|tried|bought|carried|had|used|sold)(?= (?:[^\s,.;!?|]+ ){0,4}before\b)/g,
  // "just the taro please, no pricing", "no prices needed"
  /\bno (?:pricing|prices?|quotes?)(?: (?:needed|necessary|required|yet|for now|please|pls))*(?= ?(?:[,.;!?)|]|$))/g,
  // "gin please, not the cheap one"
  /\bnot (?:the |a |any |some )?(?:cheap(?:est|er|o)?|fancy|fanciest|low[- ]end|expensive|priciest) (?:ones?|stuff|kinds?|versions?|types?|brands?)(?= ?(?:[,.;!?)|]|$))/g,
  // "if not too late", "don't worry if it's next week", "advise if anything is not available". Not "if X isn't available"
  /\bif (?:its |it is |thats )?not too (?:late|much trouble|early|busy|far)\b|\b(?:dont|do not) worry (?:if|about) (?:its|it is|it|the (?:date|time|timing|delivery|day|invoice|paperwork)|that)\b|\b(?:advise|know|tell (?:me|us)|call(?: (?:me|us))?|text(?: (?:me|us))?|email(?: (?:me|us))?|check) if (?:anything|something|any|any of (?:it|this|these|them)|any items?|its) (?:is |are |isnt |arent |not )?(?:not |isnt |arent )?(?:available|in stock|in|ready)\b/g,
  // "not 100% sure yet"
  /\bnot (?:100|a hundred|completely|totally|entirely) ?(?:%|percent)? ?(?:sure|certain|positive)\b/g,
  // "nothing but Pepsi" is only Pepsi
  /\bnothing but\b/g,
  // "I need a quote, not an order, for 2 cases of Dove", "not ordering yet, just pricing", "not a rush"
  /\bnot (?:an? (?:actual |real |firm )?|the )?(?:order|po)(?: yet| today| right now)?(?= ?(?:[,.;!?)|]|$))|\bnot (?:ordering|buying) (?:yet|today|now|right now|just yet|anything yet)(?= ?(?:[,.;!?)|]|$)| (?:just|only|but)\b)|\bnot (?:(?:really |in )?an? (?:big |huge |real )?(?:rush|hurry))\b/g,
  // "no invoice needed yet", "no weekend delivery", "Cost-U-Less"
  /\bno (?:invoices?|receipts?|signatures?|po|paperwork|samples?) (?:is |are )?(?:needed|necessary|required)(?: yet| today| for now| right now)?\b|\bno (?:(?:weekend|weekday|mon|tues|wednes|thurs|fri|satur|sun)(?:day)?s?|same[- ]day|next[- ]day|early|late|morning|afternoon|evening|night|holiday) deliver(?:y|ies)(?: (?:needed|necessary|required))?\b|\bcost[- ]?u[- ]?less\b/g,
  // "we usually get ribeye from Costco but they're out, can we get 4 cases?"
  /\bbut (?<=\b(?:get|buy|got|bought|order|ordered)\b.{3,80}\bfrom\b.{3,40}but )they ?(?:re|are|were|r) (?:all |sold |always |usually )?out(?= ?(?:[,.;!?|]|$)| (?:so|and|can|again|today|this week|right now|now)\b)(?: (?:again|today|this week|right now|now))?/g,
  FALLBACK,
  RAN_OUT,
  // "can you drop 5 cases gatorade tomorrow". Not "can you drop 5 cases from my order", "drop 5 cases and add 2"
  /\b(?:can|could|will|would) (?:u|you|ya|yall) (?:please |pls )?drop (?=\d+ (?:[\w&]+ ){1,5}?(?:today|tomorrow|tmrw|tonight|asap|(?:on |this |next )?(?:mon|tues?|wed(?:nes)?|weds|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:days?)?|by \w+|at \w+|this (?:week|morning|afternoon)|next week)\b)(?!.*\b(?:from|off|out|instead|add|down|change|replace|swap|keep|and|only|order|invoice)\b)/g,
  // "can u drop 6 cs", "not too fatty", "no smaller than 14 lb", "late notice", "looking to switch suppliers for beef", "send over pricing"
  /\b(?:can|could|will|would) (?:u|you|ya|yall) (?:please |pls )?drop (?=\d+ ?(?:cases?|cs|boxes|bags?|packs?|pcs|lbs?|gal\w*|bottles?)\b ?(?:$|[?,.!]|(?:today|tomorrow|tmrw|by|at|this|please|pls|asap|on|\w+day)\b)(?!.* (?:from|off|out)\b))|\bnot (?:too|so|super|very) (?:expensive|pricey|costly|fatty|lean|thick|thin|big|small|large|heavy|tough|chewy|hard|soft)\b|\bno (?:smaller|bigger|larger|less|more|fewer|thicker|thinner|heavier|lighter|older|later|earlier) than (?=\d|an? (?:inch|pound|week|day)|noon)|\b(?:late|short|last minute) notice\b|\b(?:switch|switching|change|changing) (?:suppliers?|vendors?|distributors?)\b/g,
  // "our current supplier can't keep up", "never ordered before, how do I", "no parking in front", "havent seen it in stores"
  /\b(?:supplier|vendor|distributor|warehouse|kitchen|store|they) (?:cant|cannot|can not) (?:keep up|supply us|deliver (?:on time|to us)|fill (?:our|my) orders?)\b|\b(?:cant|cannot) keep up with (?:demand|orders|the orders|our orders)\b|\b(?:i |we |ive |weve )?(?:have )?never (?:ordered|bought|done this|used you(?: guys)?|purchased) (?:from (?:you(?: guys| all)?|yall|u|here) )?(?:before|online)\b(?!.*\b(?:and|never) (?:never|wont|will not)\b)|\bno parking\b|\b(?:havent|have not) seen (?:it|them|that|those|one|any) (?:in|at) (?:the )?(?:stores?|shops?|payless|market|town)\b/g,
  // "no quote needed", "dont need a quote, 2 cs". Not "no quote needed on tyson"
  /\bno (?:quotes?|samples?) (?:needed|necessary|required)\b(?! (?:on|for|of)\b)|\b(?:dont|do not) need (?:an? |any )?(?:quotes?|samples?)(?= ?(?:$|[,.;!]|(?:just|please|thanks)\b))/g,
  // "what time does the pan de sal come out", "when do the donuts sell out"
  /\b(?:come|sell|run) out\b(?<=\b(?:what time|when) (?:do|does) (?:\w+ ){1,7}out)/g,
  // "salted or unsalted doesnt matter", "chocolate that wont melt", "my cook quit so I'm ordering", "can your driver drop 2 cases at the gate"
  /\b(?:doesnt|does not|dont|do not) (?:really )?matter\b(?! (?:anymore|now))|\b(?:that|which|it) (?:wont|doesnt|dont|will not|does not) (?:melt|leak|spill|break|tear|rip|spoil|stick|crack|burn|smear|streak)\b|\b(?:my|our|the) (?:\w+ )?(?:cook|chef|manager|purchaser|buyer|guy|girl|driver|cashier|baker|helper|server|dishwasher|kitchen manager) (?:just )?quit\b|\bdrop (?:me |us )?(?=\d+ ?(?:cases?|cs|boxes|bags?|packs?|pcs|lbs?|gal\w*|bottles?)\b.*\b(?:at|by|to) (?:the|our|my)\b)/g,
  // "before we fly out", "before it sells out", "texas toast for a grill out", "dont judge"
  /\b(?:fly|flying|flies|ship|shipping|head|heading|sail|deploy) out\b(?! (?:the|my|our)\b)|\b(?:sells?|selling) out\b|\b(?:grill|cook|camp) out\b|\b(?:dont|do not) (?:judge|laugh|tell (?:my|him|her|anyone))\b/g,
  // "no problem if frozen"
  /\bno (?:problem|big deal|issue|worries) (?:if|with|when) (?:its |theyre |it is |they are )?(?:frozen|fresh|chilled|late|early|small|big|large|a little|not \w+)\b/g,
  // "no gate pass needed"
  /\bno (?:gate pass|base pass|pass|badge|escort|appointment|reservation|id|forklift|liftgate|lift gate|dock) (?:is )?(?:needed|required|necessary)\b/g,
  // "dont care which size". Not "dont care for taro" or "dont care about taro".
  /\b(?:dont|do not|doesnt) (?:really )?(?:care|mind) (?:about )?(?:which|what|whether|how|the|if its)(?: (?:size|brand|kind|type|color|colour|flavor|pack|one|big|small|much|shape|frozen|fresh))+\b/g,
  // "we have no bread at home, need sliced white", "without a deposit"
  /\b(?:we|i|u|you)(?:ve)? (?:have|got) no (?:[\w&]+ ){1,3}(?:at (?:home|the (?:shop|store|house|restaurant|office))|in the (?:house|kitchen|freezer|fridge|pantry))\b|\b(?:no|without) (?:a |an |any |the )?(?:(?:wholesale|business|credit|customer|company|store|restaurant|trade|online|vendor|resale) )?(?:deposit|down payment|minimum|accounts?|appointment|reservation|contract|membership)\b/g,
  // "the grocery store was out, need brisket"
  /\b(?:store|stores|shop|market|supplier|costco|costless|cost u less|payless|pay less|kmart|donki|vendor|distributor|warehouse|everybody|everyone) (?:is|are|was|were|ran|got) (?:all |sold |completely )?out\b(?= ?(?:$|[,.;!]|of|so|and|again|today))/g,
  // "running low, nothing left in back", "without delay", "no-fee delivery"
  /\b(?:nothing|none|no more) left (?:in|at|on) (?:the |our |my )?(?:back|shelf|shelves|store|shop|kitchen|storeroom|stockroom|freezer|fridge|pantry|warehouse|house|home)\b|\bwithout (?:any |further |more )?delays?\b|\bno[\s-](?:fee|cost|charge)[\s-](?:delivery|shipping|pickup)\b/g,
  // "could you guys send over a couple cases", "send some brisket over", "yall mind sending 2 cs"
  /(?<=\b(?:send|sending|bring|bringing|drive|driving|run|running|ship|shipping|come|coming|swing|swinging) (?:[\w&]+ ){0,3})over\b(?! (?:the|my|our) (?:budget|limit))|\b(?:you|u|ya|yall|you guys) mind (?=[a-z]+ing\b)(?!(?:skipping|leaving|dropping|cancel\w*|removing|taking|not|holding|stopping|cutting)\b)/g,
  // "nothing fancy, just need regular M&Ms"
  /\bnothing (?:fancy|special|crazy|major|complicated|big|extravagant)\b/g,
  /\bno\.? ?#?\d+\b(?! ?(?:oz|ounces?|lbs?|pounds?|in|inch|inches|ct|count|packs?|pk|gal|gallons?|liters?|l|ml|")(?:\s|$))/g,
  /\b(?:no|not) (?:rush|hurry|problem|worries|later|idea|charge|clue|more than|less than|sure|yet|today|tomorrow|tonight|until|till|(?:before|after)(?= (?:the )?\d| (?:(?:the )?(?:first|last|end)|noon|midnight|dark|sun|hours|lunch|breakfast|dinner|school|work|church|mass|closing|opening|then|that|this|next|today|tomorrow|tonight|christmas|new year|easter|thanksgiving|the (?:holidays?|weekend|party|fiesta|event|wedding|rush|morning|afternoon|evening)|(?:mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*|we|i|you|they)\b|$)|(?<=\bnot )on(?! (?:the |any )?(?!(?:the|any|list|menu|site|website|page|shelf|shelves|account|phone|time|sale|hand|island|guam|base|this|that|your|my|our|it|here|(?:mon|tues?|wednes|wed|thurs?|fri|satur|sat|sun)(?:day)?s?|weekends?|holidays?|the \w+day)\b)[a-z])|this week|next week|urgent|(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:days?)?|weds)\b/g,
  /\b(?:dont|do not|didnt|did not) (?:know|remember|see|mind|forget|find|you)\b/g,
  // "Please don't substitute." Not "don't substitute chicken".
  /\b(?:dont|do not) (?:sub|substitute|swap)(?: (?:it|them|this|anything|any|please|pls|thanks?))*(?= ?(?:$|[,.;!?|]))/g,
  // "don't deliver until Friday", "don't deliver the rice before 9". Not "don't deliver any rice".
  /\b(?:dont|do not|didnt|did not) deliver(?= ?(?:$|[,.;!?|]|(?:(?:it|them|this|these|everything|anything|the order) )?(?:to|on|at|by|in|until|till|til|today|tomorrow|tmrw|now|yet|before|after|during|between|early|earlier|late|later|here|there|again|\w+day|mon|tues?|wed|thurs?|fri|sat|sun)\b|(?:just|please|pls|we|i|and|but|because|cause|cuz|so)\b|(?:\w+ ){1,4}(?:until|till|til|before)\b))/g,
  /\b(?:cant|cannot|can not|couldnt) (?:find|see|remember|wait|tell|you)\b/g,
  /\bwhy (?:dont|doesnt|isnt|arent|do you not|is there no)\b/g,
  /\bdo you not\b|\bwhether or not\b|\bor not\b|\bif not\b/g,
  // "すみません", "うどんはありませんか" and "醤油が足りない" order or ask; none of them refuses
  /すみません|かもしれ(?:ない|ません)|(?:あり|くれ|もらえ|いただけ|頂け|でき|出来|売って)ませんか|(?:は|が|って|も)ないですか|足り(?:ない|ません|なくて)|(?:残り|在庫が?|ストックが?)少な(?:い|く)|(?<=が|も)残り少な(?:い|く)/g,
  // "お米の在庫がないので急ぎです" (we've run out), "no preference on shipping"
  /(?:在庫|ストック)(?:が|も)(?:もう|ほとんど|まったく|全く|全然)?(?:ない|ありません|なくな\S?)(?=(?:ので|から|ため|の為|って|、|$|\s))|\bno preference\b/g,
  /\b(?:out of(?! (?:our|my|the|his|her|their) (?:budget|price range|league))|(?<!\bcount (?:me|us|him|her|them) )out for|out to|sold out|(?:try|test)(?:ing)? (?:it |them |this |these )?out|out front|run out|ran out|running out|check out|take out(?! the| of the)|takeout)\b/g,
  /\bfree (?:delivery|shipping|samples?|pickup|range|refills?|trial|parking|gift)\b|\bfor free\b/g,
  /\b(?:fat|sugar|suger|sugr|shugar|salt|caffeine|duty|toll|lead|acid)[\s-]free\b|\bno (?:sugar|suger|sugr|salt|fat|sodium)\b/g,
  // "hold the chicken until Friday", "forget the last email", "we already have an account"
  /\bhold (?:the |my |our |that |this )?(?:order|line|phone|call|delivery|door)\b|\bhold (?!off\b)(?:\w+ ){1,4}(?:until|till|til|for(?! now| good| the time))\b|\bforget (?:the last|my last|what|to|how|which|the name)\b|\balready (?:have|got) (?:an? )?(?:account|order|invoice|quote|login)\b/g,
  /\b(?:sick|tired) of (?:waiting|driving|calling|looking|searching|paying)\b|\bdidnt (?:get|receive|sell out)\b/g,
  // An order's notes: "no substitutions", "don't call before 8", "is shipping free", "do you have enough bacon for 200 people"
  /\b(?:no|without) (?:substitut\w*|subs|replacements?|partials?|back ?orders?|shortages?|exceptions?|signature|deposit|minimum|(?:alternatives?|alternates?|swaps|equivalents?)(?= ?(?:$|[,.;!?|]|please|pls|thanks?)))\b/g,
  // "3 cases blue towels, not 2", "not 2 but 3 cases of"
  /\bnot (?:\d+|one|two|three|four|five|six)(?= ?(?:$|[,.;]))|\bnot (?:\d+|one|two|three|four|five|six) but (?=\d|one|two|three|four|five|six)/g,
  // "its hot out here", "our manager is out sick", "there's no celery anywhere, do you have some"
  /\b(?:hot|cold|warm|nice|raining|rainy|humid|windy|sunny) out(?: here| there| today)?\b|\bout sick\b|\bsounds? (?:good|great|nice)\b|\b(?:theres|there is|there are|found|find|see) no (?:\w+ ){1,3}anywhere\b/g,
  // "we have no soap left, send Dove", "other than that, 2 cases of Dove"
  /\b(?:have|got|has|theres|is|are) (?:almost |nearly |basically )?no (?:more )?(?:\w+ ){1,3}left\b|\bother than that\b(?= ?[,.;]| (?:i|we|just|can|need|want)\b)/g,
  // "2 cases of OMO and no delivery": how it gets there, not what it is
  /\b(?:no|not|without) (?:the )?(?:deliver(?:y|ies)|shipping)\b/g,
  // "dont need it delivered"
  /\b(?:dont|do not) (?:need|want) (?:it |them |this |these |any )?deliver(?:y|ed)\b/g,
  // "no need to call", "you dont have to rush", "no need to send an invoice". Not "no need to send the milk".
  /\b(?:no need|(?:dont|do not|doesnt|didnt|not) (?:have|need)) (?:to |for (?:you|u) to )(?:individually |separately |pre ?)?(?:(?:call|text|email|rush|hurry|wait|worry|confirm|reply|respond|answer|follow up|sign|knock|unload|(?:deliver|ship)(?! (?:the |any |that |our |my |more )?(?!(?:to|it|them|this|on|at|by|in|until|till|today|tomorrow|now|yet|just|please|pls|we|i|and|but|because|\w+day)\b)[a-z\d])|bag|wrap|box|cut|slice|chop|trim|peel|label|stack|be|come|go|know|apologi[sz]e|explain|repeat|check|ask|pay|tell|say|match|go over|write|invoice|charge|discount|expedite)\b(?: (?:back|ahead|first|again|us|me))*|(?:send|include|give|bring|make|print|attach|add) (?:me |us )?(?:a |an |any |the |your |another |extra )?(?:receipts?|invoices?|quotes?|samples?|statements?|bills?|someone|anyone|anybody|somebody|drivers?|people|help|reply|confirmation|call|text|email|utensils|bags?|paperwork|catalogs?|brochures?|photos?|pictures?|note|notes)\b(?! (?:on|for|of|about|regarding) (?:the |any |that |our |my |your )?(?!(?:me|us|this|today|tomorrow|now|later|approval|reference|\w+day)\b)[a-z\d]))/g,
  /\bno need (?:for |to |of )?(?:(?:deliver\w*|shipping|ship)(?! (?:the |any |that |our |my |more )?(?!(?:to|it|them|this|on|at|by|in|until|till|today|tomorrow|now|yet|just|please|pls|we|i|and|but|because|\w+day)\b)[a-z\d])|(?:a |an |any )?(?:receipt|invoice|call|bags?|utensils|rush|hurry|reply|quote|sample))\b(?! (?:on|of|about|regarding|for (?!(?:me|us|this|today|tomorrow|now)\b)) ?[a-z\d])(?<!\bto quote(?= (?:the |any |that |our |my )?(?!(?:me|us|it|this|now|yet|today|please|pls|thanks|just|and|but|or|only|i|we|because|until|again|right|here)\b)[a-z\d]))/g,
  /\b(?:dont|do not) need (?:delivery|shipping|(?:a |any )?(?:receipt|invoice|bags?|utensils)\b)/g,
  /\b(?:dont|do not) (?:call|text|email|ring|knock|come|arrive|leave (?:it|them) (?:outside|out))\b/g,
  /\b(?:is|are) (?:the )?(?:shipping|delivery|samples?|parking|pick ?up) free\b/g,
  /\b(?:do|does|did|will|would) (?:you|they|we|it|harmon|the \w+) (?:guys )?have (?:plenty|enough)\b|\bto have enough\b/g,
  /\bleave (?:it |them |the order |my order )?(?:at|by|with|on) (?:the|our|my) (?:front |back |side |loading )?(?:desk|door|dock|gate|counter|guard|porch|office|reception|entrance)\b|\b(?:\w+ )?(?:less|reduced|low) (?:sodium|fat|sugar|suger|sugr|salt|carb)\b/g,
  /\bzero (?:sugar|suger|sugr|shugar|fat|sodium|salt|calories?|caffeine)\b/g,
  /\b(?:done|finished|through) with (?:my|the|our) (?:order|list|shopping|form)\b/g,
  // "want to switch our bar guns to Pepsi", "switch to Pepsi". Not "switch Pepsi to Coke".
  /\b(?:switch|switching|change|changing|chang|move|moving) (?:(?:us|me|everything|it all) )?(?:over )?(?:(?:our|my|the) (?:\w+ )?(?:guns?|fountains?|machines?|coolers?|stores?|shops?|restaurants?|suppliers?|vendors?|account|place|bar|kitchen|cafe|diner|hotel) )?to (?=[a-z])(?!(?:something|anything|another|someone|a different|other|less|no|zero)\b)/g,
  // "swap the tank today": an empty for a full one
  /\b(?:swap|change|exchange|switch)(?: out)? (?:the |our |my |out )*(?:empty |co2 |gas )?(?:tanks?|cylinders?|empties|kegs?|bottles for full)\b/g,
  // "can the truck turn around in our lot"
  /\bturn around (?=in|at|on|there|here)/g,
  // "4 cases this time, 2 next time"
  /(?<=\d ?(?:cs|cases?|boxes|box|bags?|lbs?|packs?)? ?)next time\b/g,
  // "we dont have any bacon left", not "we dont have any room left"
  /\b(?:dont|do not) have (?:any|much|many) (?:more )?(?!(?:room|space|use|need|demand|budget|money|patience|interest)\b)(?:\w+ ){1,3}left\b(?! for (?!(?:the |this |our )?(?:weekend|week|month|fiesta|party|event|holidays?|christmas|tomorrow|today|tonight)\b))/g,
  // "not a huge order, just 2 cases X"
  /\bnot (?:a|that|such a|too) (?:very |too )?(?:huge|big|large|major) (?:of an? )?(?:order|rush|emergency|deal)\b/g,
  // "delivery is free, right?"
  /\b(?:delivery|shipping|parking|pick ?up) (?:is |are |was )?(?:still |also )?free\b/g,
  // "see you next time", "last time and next time"
  /\b(?:see (?:you|u)|for|and) next time\b/g,
  // "no pallet", "no delivery on Sunday", "no straws needed", "we don't have an account yet"
  /\b(?:no|without) (?:pallets?|deliver(?:y|ies) (?:on|before|after|during|this|next|today|tomorrow|until|till|please)|(?:straws?|utensils|bags?|receipts?|signatures?|delivery|help|reply) (?:needed|necessary)|po box|answer)\b|\b(?:dont|do not|didnt|never) (?:have|set up|open|opened|get|got) (?:an? |any |our |the |my )?(?:(?:wholesale|business|credit|customer|company|store|restaurant|trade|online|vendor|resale) )?(?:accounts?|login|invoice|po|purchase order|forklift|loading dock|dock|license|permit)\b/g,
  // "nobody answered the phone", "is there one without too much sugar", "drop by with a quote", "pricing out a proposal"
  /\b(?:nobody|no one) (?:answers|answered|picked up|picks up|called|replied)\b|\bwithout (?:too much|a lot of|so much) (?:sugar|fat|salt|sodium|caffeine)\b|\b(?:drop|dropping|swing) by\b|\bpricing out\b|\b(?:find|finding|found|figure|figuring) out\b|\bswitch(?:ing)? (?:our|my|the|up our|up the) menu(?: up)?\b|\b(?:prices?|costs?) (?=(?:\w+ ){1,4}drop\b)|\b(?:sizes?|colou?rs?|flavou?rs?|kinds?|types?|brands?|options?) (?=(?:\w+ ){1,8}besides\b)|\bbesides (?:the )?(?:large|medium|small|plain|regular|that size|these)$|\bdrop if (?:i|we) (?:get|buy|order|take)\b|\bcost u less\b|\bhelp(?:ing)? (?:me|us) out\b/g,
  // "no swaps", "no invoice yet", "or salmon if you're out", "sorry, can't make it Friday", "don't drop them at the gate"
  /\b(?:no|without) (?:swaps?|swapping|(?:invoice|receipt|invoices|receipts)(?= ?(?:yet|please|pls|thanks|$|[,.;]))|fax|website)\b|\bif (?:youre|you are|theyre|its|you guys are|yall are) (?:sold )?out\b|\b(?:cant|cannot|can not) (?:decide|choose|pick (?:it |them |this )?up|make it(?! with)|come(?! near)|get there|leave work|read|open|log in|reach)\b|\b(?:dont|do not) drop (?:it|them|this|the (?:order|boxes|delivery)) (?:at|by|off)\b/g,
  /\bnot (?:too|so|super|overly) (?:thick|thin|big|small|large|sweet|salty|spicy|hard|soft|sour|oily|dark)\b/g,
  /\bcom(?:e|es|ing) out (?:wet|cloudy|dirty|spotty|spotted|streaky|greasy|hazy|sticky|foggy|clean|white|gray|grey)\b/g,
  /\bnot only\b|\bnothing else\b|\bno name\b|\bnon[\s-]?stick\b/g,
];
const SAYS_NO = new RegExp(
  "\\b(?:wag|no|not|nope|nah|zilch|off limits|without|minus|except|excepting|exclud\\w*|omit\\w*|avoid\\w*|skip(?:s|ped|ping)?|(?:all|any(?:thing)?|every(?:thing)?) bar (?!soap|stools?|mix\\w*|food|snacks?|suppl\\w*)(?=[a-z])|off the table|(?:out of|over|outside|beyond|not in|above) (?:our|my|the|his|her|their) (?:budget|price range)|had enough|(?:just|only) (?:kidding|joking)|jk|cure for|(?<=[a-z] )(?:alternatives?|substitutes?)$|lose (?!weight|track|count|power)(?=[a-z]{3,}(?: |$)(?!weight))|(?:will|would|could|might|can) (?:kill|hurt) (?:me|us|him|her|them|my|our|his|the|someone)|to the (?:hospital|emergency room)|leave (?!it|them|that|this|(?:the |my |our )?(?:order|delivery|boxes))(?:\\w+ ){1,3}at (?:the|your) (?:shop|bakery|warehouse)|never|nothing|none|neither|nor|nix|ditch|sans(?! rival)|hates?|dislikes?|detests?|refuse(?! (?:bags?|sacks?|bins?|liners?|containers?))\\w*|banned|forbidden|cant|cannot|dont|dnt|dosnt|doesnt|wont|isnt|arent|shouldnt|mustnt|" +
    "non[ -](?!(?:stick|fat|dairy|slip|skid|woven|alcohol\\w*|carbonated|absorbent|perishable|food|gmo|toxic|abrasive|scratch\\w*|sterile|medicated|vented|reusable|disposable|profit|military|commercial|sparkling|iodized|refillable|breakable|insulated|exclusive|stop|returnable|drip|glare|corrosive|prescription)\\b)(?=[a-z])|alternatives? (?:to|for)|substitutes? (?:to|for)|different (?:\\w+ )?(?:than|from|to)|" +
    "other than|apart from|aside from|instead of|rather than|(?:any|every)(?:thing|one)? (?:\\w+ ){0,3}but|all (?:\\w+ ){0,3}but|all (?:\\w+ ){1,2}bar(?= [a-z\\d])|unless|barring|exceptions? (?:of|for)|all the (?:\\w+ ){1,4}(?:i|we|you|they) (?:need|want|can use)|stay(?:ing)? away from|not (?:really |exactly )?(?:a )?(?:big |huge )?fans? of|(?:we|i|im|am|are|were|still|all|already) (?:\\w+ )?loaded (?:up )?(?:with|on)(?! (?:orders?|customers?|guests?|work|people|tourists|kids|catering|parties|events?))|(?:got|get|been|were) burned (?:on|by|with)|hold(?:ing)? back on|(?:(?:drowning|swimming) in|up to (?:our|my) (?:ears|eyeballs|necks?) in)(?! (?:orders?|customers?|guests?|work|people|tourists|kids|catering|parties|events?))|(?:steer|steering|stay|staying|keep|keeping) (?:\\w+ )?clear of|turn (?:the |that )?(?!(?:it|this|order|quote|an|a|my|our)\\b)(?:\\w+ ){1,3}around|truck (?:can|should|needs to|has to|better|to) (?:please )?(?:turn (?:around|back)|go back|go home|keep driving)|hold the|forget|(?:sick|tired) of|already (?:have|got|carry|stock)|(?:have|got) (?:plenty|enough)|didnt (?:sell|like|want|move|work|care)|(?<=(?:^|[,;.|] ?|with |want |need |and |have ) ?)zero (?=[a-z])|free|out|leave off|left off|take off|86(?:d| the| on)|(?<![\\d./$-] ?)86 (?!cases?|cs|ctns?|cartons?|box|boxes|bags?|bibs?|doz\\w*|pcs|pieces?|packs?|pks?|pallets?|bottles?|btls?|cans?|tubs?|trays?|flats?|jars?|rolls?|sacks?|pails?|lbs?|pounds?|kg|kilos?|oz|ounces?|gal\\w*|liters?|l|ml|ct|count|proof|more|of|x|in|inch\\w*|ft|each)(?=[a-z])|hold(?:ing)? off on|discontinu\\w*|for(?:e)?go(?:ing|es|ne)?|excl|dropping|(?<=(?:^|[,;.|]|please|now|and) ?)(?:pause|pausing|stopping|ban|banning|stop(?! by| at| in| sign| light| watch)|cut(?= the | out ))(?= [a-z])|eighty[ -]six|cancel\\w*|remove|scratch (?:the|that|those)|(?<=(?:^|[,;.|!?]|and|please|pls|then|actually|just|so) ?)scratch (?=[a-z])(?!(?:pads?|paper|cards?|off|made|resistant|proof|free|and|cook\\w*|bak\\w*|kitchen|dough|bread|recipe)\\b)|(?<=(?:^|[,;.|!?]) ?)not on (?:the |any )?(?!(?:the|any|list|menu|site|website|page|shelf|shelves|account|phone|time|sale|hand|island|guam|base|this|that|your|my|our|it|here|(?:mon|tues?|wednes|wed|thurs?|fri|satur|sat|sun)(?:day)?s?|weekends?|holidays?)\\b)(?=[a-z])|drop (?!off|ship|cloth|(?:the |my |our |it )?(?:\\w+ ){0,3}(?:at|by) (?:the|our|my|your) )|stop (?:sending|the|all|my|our|ordering)|replace|swap|switch(?:ing|ed)? (?:away )?from|switch|(?:done|finished|fed up|through) with|off (?:the|my|our) (?:menu|list|order)|nada|hard pass|stopped (?:using|buying|ordering|carrying|selling|stocking|serving)|(?:lose|strike|void|deduct) (?:the|that|those|all)|negative on|munga|ahe|taya|ti ya-?hu|iranai|irimasen|janai|fuyou|nozoku|nozoite|kirai|nigate|nuite|nuki|pass on|quit|prefer (?:\\w+ ){1,3}(?:to|over)|nobody|no one|save for|(?:were|we are|im|i am) good on|enough (?:\\w+ ){1,3}already|rather (?:\\w+ ){1,5}than|(?:sent|got|received) (?:\\w+ ){1,4}by mistake|scrap (?:the|that|those|all|my|our)|lay off|unacceptable|veto\\w*|deal[ -]?breakers?|(?:have|got) too (?:much|many)|(?:keep|leave) (?:\\w+ ){1,3}away|(?<=\\w )sin (?=[a-z])|ti malago|(?:keep|leave|take) (?:\\w+ ){1,3}(?:off|out)|(?<![.\\d])0 (?!trim)(?=[a-z])|(?<=[,;] ?)bar (?!(?:soaps?|stools?|mix\\w*|foods?|snacks?|suppl\\w*|glass\\w*|mats?|towels?|mops?|rags?|cloths?|sinks?|napkins?|straws?|picks?|spoons?|cadd(?:y|ies)|counters?|tops?|tools?|equipment|fridges?|coolers?|syrups?|area|staff|use|service|orders?|menu|keepers?|friends?|and|cleaners?|detergent|sanitizer)\\b)(?=[a-z])|(?<=[a-z]) x(?= ?(?:[,;|]|$))|boycott\\w*|donot|next time(?= ?(?:$|[,.;]))|walang|wala|bawal|ayaw|huwag|hindi(?! (?:pa|po ba|ba|ko pa|na)\\b)|" +
    "makes? \\w+ (?:sick|ill)|upsets? (?:my|his|her|their|our)|allerg\\w*|intoleran\\w*)\\b|(?<=\\S )(?<!^\\W*(?:(?:hi|hello|hey|so|and|please|good (?:morning|afternoon|evening|day)|morning)[\\s,.!]+)+)besides\\b|\\? ?no\\b|(?<=[a-z]) ?[-:=] ?0(?![\\d.])|ない|ません|以外|不要|いらな|(?<=[a-z]) ?(?:なし|無し|抜き|ナシ|ﾅｼ|ヌキ)|(?<![日時分月曜朝夜いれ])は(?:もう)?(?:大丈夫|だいじょうぶ)(?:です(?!か)|(?=、|,|。| |$))|自家製(?:です|なので|だから)|(?:地元|現地|他社|他店|別の(?:店|業者))(?:で|から)(?:仕入|買|購入)|自分(?:たち)?で作|(?<=は|も|^ ?|\\s)(?:結構|けっこう)(?=です|でーす| |$)|\\bugh\\b|\\byikes\\b|\\bkekk?ou desu|(?:やっぱり?|やはり).{1,20}だけ|(?<=^ ?|[\\s,;])!(?=[a-z]{3})|🙅|빼고|対象外|を除|(?:では|じゃ)なく|(?<=[^\\s\\d] ?)[×✕✖❌✗✘](?! ?\\d)|^ ?[✕✖❌✗✘]|🚫|👎|🤮|🤢",
  "u",
);

/** The slips that turn "leave this out" into a plain search: "other then Dove", "exept Dove", "witout Dove", "insted of Dove". Lowercase. */
export function spellNo(typed: string): string {
  return typed.replace(/\b(other|rather) then\b/g, "$1 than")
    // "86 list: shrimp, squid", "not this week: shrimp": a list of what they don't want. A person reads it.
    .replace(/\b(?:86(?:['\u2019]?e?d)?(?= ?(?:list|items|board)\b| ?:)|not (?:for )?(?:this (?:week|time|month|order)|today|tonight|now|yet)(?= ?:))/g, "banned")
    // "tri tip not today, 2 cs strip", "brisket's a no this week". Not "deliver not today, tomorrow".
    .replace(/(?<=[a-z\d])(?<!\b(?:but|if|or|why|maybe))(?: is| are|['\u2019]?s)? (?:not (?:today|tonight|this (?:time|week|month|order|round))|a (?:hard |big )?no(?: (?:for )?(?:today|tonight|this (?:time|week|month|order|round)|for (?:us|me|now)))?)(?= ?(?:$|[,;.!|\n]))(?! ?[,;.!|\n]+ ?(?:but |maybe |just |rather )?(?:tomorrow|tmrw?|tonight|next|on|by|for|after|later|(?:mon|tues?|wed(?:nes)?|weds|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:days?)?)\b)/g, " not needed")
    // "don't want to run out of X", "we don't have any X left for the weekend"
    .replace(/\b(?:don['\u2019]?t|do not) (?:want to|wanna|want) (?:run|be) (?:out of|short on|low on) (?=[a-z\d])/g, "running low on ")
    .replace(/\b(?:don['\u2019]?t|do not) have any ((?:(?!(?:room|space|use|need|demand|budget|money|patience|interest)\b)[\w&]+ ){1,3})left for (?=(?:the |this |our )?(?:weekend|week|month|fiesta|party|event|holidays?|christmas|tomorrow|today|tonight)\b)/g, "have no $1left for ")
    // "we don't have any more X can we get 3 cases": they've run out and want some.
    .replace(/\b(?:don['\u2019]?t|do not) have any more ((?:[\w&%'\u2019-]+ ){0,4}[\w&%'\u2019-]+)(?=(?: ?[,.;] ?| )(?:so |and |please |pls )*(?:can|could|need|send|we need|i need|order|want) )(?! ?[,.;]? ?(?:so |and |please |pls )*(?:can|could) (?:we |i |you )?(?:cancel|stop|skip|return))/g, "have no more $1")
    // "beer except IPA or any other wheat beer", "no taro or anything with pork": the no carries on. Not "not sure if you have taro or any pita".
    .replace(/(?<!\bif (?:[\w'\u2019]+ ){0,3})(\b(?:except(?:ing)?(?: for)?|excluding|without|minus|other than|no|not|nor)\b(?! (?:sure|certain|only|just|picky|idea|clue|preference|rush|hurry|problem|worries|matter|later|before|until)\b)[^,;.!?|\n]{2,60}?),? n?or any(?:thing)?(?: (?:other|else|(?:other )?(?:kinds?|types?|sorts?) of))*(?: (?:with|containing|made (?:with|of|from)|that (?:has|have|contains?)))? (?=[a-z])(?!(?:other ?(?=$|[,.;!?|\n])|(?:time|day|days|date|way|brands?|sizes?|colou?rs?|questions?|chance|help|advice|similar|like|close|you|we|is|are|will|works?|ok|fine)\b))/g, "$1, no ")
    // "all out of space for wine so only beer", "my other guy brings the beer", "beer (x lager)"
    .replace(/\b(?:(?:we['\u2019]?re|we are|i['\u2019]?m|am|are|is) )?(?:all |completely |totally )?out of (?:freezer |fridge |shelf |storage |cooler )?(?:space|room) for (?:the |any |more |any more )?(?=[a-z])/g, "no ")
    .replace(/\b(?:my|our) other (?:guy|lady|vendor|supplier|distributor|distro|rep|company) (?:already )?(?:brings?|handles?|has|does|sells?|supplies|covers?|delivers?|got|carries|takes care of) (?:us |me )?(?:the |our |my |all the |all our )?(?=[a-z])(?!(?:better|cheaper|lower|good|more|it|them|that|this|a|on|every|same)\b)/g, "no ")
    .replace(/\(x (?=[a-z]{3})(?!(?:large|small|long|heavy|strong|thick|lean|hot)\b)/g, "(no ")
    // "no problem if you're out of cans, bottles work"
    .replace(/\bno (?:problem|prob|worries|biggie) if (?:(?:you['\u2019]?re|you are|ur|u r|its|it is) )?(?:all )?out of (?=[a-z\d])/g, "no ")
    // "other waters than Quench", "another soda than Sprite". Not "another brand cheaper than Sprite", "any other day than Friday".
    .replace(/\b(?:some |any )?(?:other|another) (?!than\b)((?:(?!(?:and|or|but|than|days?|times?|way|place|reason|address|number)\b)[\w&%'\u2019-]+ ){1,4})(?<!\b(?:cheaper|better|bigger|smaller|larger|stronger|lighter|sweeter|thicker|milder|more|less|worse|later|sooner|rather|faster|newer|lower|higher) )than (?=[a-z\d])/g, "$1other than ").replace(/\b(?:forgt|foget|frget|fogret|forgett|forgat)\b/g, "forget").replace(/(^ ?|[,;.!?|] ?|\b(?:and|but|please|pls|just|then) )bin (?=(?:the |that |those )?[a-z]{3})(?!(?:liners?|bags?|lids?|covers?|labels?|scoops?|size|number)\b)/g, "$1drop ").replace(/\b(?:exept|excpet|exsept|excet|eccept|ecxept|exepct|execpt|xecpt|xcept|xept|xcpt|exepted|excep|'?cept|expect(?= for\b))\b/g, "except")
    // "everything exc mug", "all cans ex. dew". Not "ex large", "my ex"
    .replace(/\bexc(?:\. ?|\s)(?=[a-z])/g, "except ").replace(/\b((?:all|any|every|everything|anything)(?: \w+){0,4}) ex\.? (?=[a-z])(?!(?:large|lg|small|sm|strong|hot(?! ?dogs?\b)|long|thin|thick|tender|virgin|wife|husband|boss|employee)\b)/g, "$1 except ")
    // "you have no taro?", "why no taro", "how come there's no taro": they want it.
    .replace(/(^ ?|[,;.!?|\n] ?|\b(?:so|hi|hey|hello|wait) )(?:(?:you|u|ya|yall|y['\u2019]all) (?:guys )?(?:(?:have|got|carry|sell) no|(?:dont|don['\u2019]t|do not) (?:have|carry|sell) any) (?=[^,;.!?|\n]{3,50}\?)|(?:why|how come)(?: is| are|['\u2019]s)?(?: there(?:['\u2019]?s| is| are)?| you(?: guys)?(?: have| got| carry| sell)?)? no (?=[a-z]))(?!(?:one|response|reply|answer|delivery|call|email|more)\b)/g, "$1do you have ")
    // "any cakes accept taro"
    .replace(/\b((?:any|every|all|everything|anything)(?: \w+){0,3}) accept (?=[a-z]|\d+%)(?!(?:ebt|snap|wic|cards?|credit|checks?|cash|visa|amex|food|payments?)\b)/g, "$1 except ")
    .replace(/\b(?:witout|whitout|witohut|withot|wihtout|wihout|withuot|wthout)\b/g, "without").replace(/\b(?:insted|instaed|insead|intead)\b/g, "instead").replace(/\bbeside (?=[a-z])(?!the |my |our |your |a |an |it\b|us\b|me\b|you\b)/g, "besides ");
}

/** "tåya'" is "taya". Only Latin letters lose their marks: が must stay が. */
function plain(text: string) {
  return spellNo(text.normalize("NFKD").toLowerCase().replace(/(?<=[a-z])[\u0300-\u036f]+/g, "")).normalize("NFKC").replace(/['’‘`´]/g, "").replace(/\bw\s?\/\s?o(?:ut)?\b/g, "without").replace(/(^|[\s([{,;:])[-\u2212\u2013\u2014\uff0d](?=[a-z]{3})|([([{])[-\u2212\u2013\u2014\uff0d] (?=[a-z]{3})/g, "$1$2no ").replace(/\bn0(?= )/g, "no")
    // "latexfree", "powder-less"
    .replace(/\b(latex|powder)[\s-]?(?:free|less)\b/g, "$1 free").replace(/\s+/g, " ").trim();
}

/** Everyday first names, for reading a signature. None that is also a food, a drink or a brand (Ginger, Rosemary, Jack, Marie, Oscar). */
export const FIRST_NAMES =
  "Mika|Kenta|Hiroshi|Akira|Yumi|Yoko|Naoko|Satoshi|Takeshi|Daisuke|Haruki|Keiko|Kumiko|Tomoko|Ayumi|Yuka|Kazu|Takashi|Makoto|Junko|Noriko|Sachiko|Michiko|Naomi|Emiko|Joe|Joey|Joseph|Jose|Juan|Juana|John|Johnathan|Jon|Jonathan|Jason|James|Jim|Jeff|Jeffrey|Jerry|Jesse|Jessica|Jessie|Jen|Jenny|Jennifer|Jane|Janet|Jay|Jared|Jeremy|Josh|Joshua|Joy|Joyce|Julie|Julia|Julian|Justin|Maria|Mary|Mark|Marcus|Marco|Matt|Matthew|Mike|Michael|Michelle|Mel|Melissa|Megan|Ben|Benny|Benjamin|Bob|Bobby|Bill|Billy|Brian|Bryan|Brandon|Barbara|Beth|Becky|Ana|Anna|Anne|Annie|Ann|Andrea|Andrew|Andy|Anthony|Tony|Arthur|Alex|Alexis|Alan|Allen|Albert|Alfred|Amy|Amanda|Angela|Ashley|Carl|Carlos|Carla|Carol|Carmen|Cathy|Catherine|Cindy|Christina|Christine|Christian|Chris|Craig|Connie|Claire|Dan|Daniel|Danny|David|Dave|Dennis|Denise|Derek|Diana|Diane|Don|Donald|Donna|Doris|Doug|Ed|Eddie|Edward|Eduardo|Elaine|Elena|Elizabeth|Emily|Eric|Erica|Erika|Ernie|Eva|Evelyn|Francisco|Frank|Franklin|Fred|Gary|Gene|George|Gerald|Gina|Gloria|Grace|Greg|Gregory|Hannah|Harry|Heather|Helen|Henry|Ian|Irene|Isabel|Ivan|Jake|Jacob|Karen|Kathy|Kate|Katie|Keith|Ken|Kenny|Kenneth|Kevin|Kiko|Kim|Kyle|Larry|Laura|Lauren|Leo|Leon|Linda|Lisa|Liz|Lorenzo|Louis|Lou|Lucas|Lucy|Luis|Luke|Manny|Manuel|Marvin|Miguel|Monica|Nancy|Natalie|Nate|Nick|Nicole|Nicholas|Nina|Norma|Pam|Pamela|Pat|Patricia|Patrick|Patty|Paul|Paula|Pedro|Pete|Peter|Phil|Philip|Rachel|Ralph|Ramon|Randy|Raymond|Rebecca|Ricardo|Rick|Ricky|Rita|Rob|Robert|Rodney|Roger|Roland|Ron|Ronald|Roy|Russell|Ryan|Sally|Sam|Samantha|Sandra|Sandy|Sara|Sarah|Scott|Sean|Sharon|Shawn|Sheila|Sophia|Stephanie|Stephen|Steve|Steven|Sue|Susan|Tasi|Ted|Teresa|Theresa|Terry|Tess|Thomas|Tim|Timothy|Tina|Todd|Tom|Tommy|Tricia|Troy|Vanessa|Vera|Vicky|Victor|Victoria|Vince|Vincent|Walter|Wayne|Will|William|Yolanda|Yvonne|Zach|Mia|Vic|Al|Rey|Dante|Jess|Jojo|Kai|Kalani|Keoni|Leilani|Malia|Nikki|Noel|Omar|Owen|Paolo|Rene|Rico|Ross|Ruth|Sergio|Shane|Simon|Stan|Trisha|Tyler|Wes|Yuki|Kenji|Hiro|Abby|Adrian|Aaron|Bernie|Bert|Cesar|Charlie|Dean|Dylan|Emma|Ethan|Felix|Gabe|Glenn|Hector|Howard|Jacky|Jimmy|Johnny|Jordan|Kris|Kristine|Lena|Liza|Lynn|Marlon|Max|Neil|Rudy|Ruben|Toni|Tricia|Vivian";
const PLACE = "(?: ?@ ?| (?:from|at|with|of) )(?:the )?\\p{Lu}[\\p{L}\\d'\u2019&. -]{1,40}?";
const NOT_A_NAME = "(?!(?:No|Not|None|Nothing|Nada|Never|Nix|Skip|Cancel|Hold|Stop|Minus|Without|Less|Except|But|Instead|Wait|Forget|Scratch|Drop|Remove|Leave|Avoid|Ditch|Free|Only|Just|Actually|Pick|Deliver|Ship|Same|All|Any|Extra)\\b)";
/**
 * "-Joe", "- Joe", ", Maria from Jeff's", "- Kalani at Proa", "(Joe @ Proa)" at the very end: who's writing. Returns it, or "".
 * One word alone after a dash is only a name when it's a common first name: "rice -Milk" leaves milk out.
 */
const SIGNATURE = new RegExp(`(?<=[\\p{L}\\d.!,)]\\s*)(?:\\s*[-\u2013\u2014~]+\\s*(?:${NOT_A_NAME}\\p{Lu}(?!\\p{Lu})[\\p{L}'\u2019]+${PLACE}|(?:${FIRST_NAMES})(?: \\p{Lu}[\\p{L}'\u2019]*\\.?)?(?:, \\p{Lu}[\\p{L}'\u2019& ]{2,40})?|(?:Ray|Rosa|Robin|Wendy|Art), \\p{Lu}[\\p{L}'\u2019]+ \\p{Lu}[\\p{L}'\u2019& ]{1,40})|[,.!\\n]\\s*(?:${FIRST_NAMES})(?: \\p{Lu}[\\p{L}'\u2019]*\\.?)?(?:${PLACE})?|\\s*\\(${NOT_A_NAME}\\p{Lu}(?!\\p{Lu})[\\p{L}'\u2019]+${PLACE}\\)|\\s*\\((?:${FIRST_NAMES})(?:, ?\\p{Lu}[\\p{L}'\u2019&. -]{1,40})?\\))[\\s.!]*$`, "u");
export function signature(text: string): string {
  return SIGNATURE.exec(text)?.[0] ?? "";
}

/**
 * True when a search says "no" to something, however it's worded. It doesn't say what.
 * Use it last: when `dietRequest` and the site's own "leave out" reading both found nothing but this is true,
 * list no items, say "We can't tell from here. Ask us." and send their text. Showing the food they ruled out is the worst answer there is.
 */
export function saysNo(text: string, names: Iterable<string> = []): boolean {
  let typed = ` ${plain(text.slice(0, text.length - signature(text).length))} `;
  for (const name of names) {
    // The same steps as the text, or "PORK HOCK -CANADA" would never match itself.
    const printed = plain(name);
    if (printed && typed.includes(printed) && SAYS_NO.test(printed)) typed = typed.replaceAll(printed, " | ");
    // "powder free gloves" is a kind of glove where a glove is printed that way. Latex can be an allergy, so it's always a no.
    if (printed.includes("powder free")) typed = typed.replaceAll("powder free", " | ");
  }
  // "rice + tofu - fish", "米＋豆腐－魚": beside a plus, a dash takes away. Not "rice + tofu - deliver Friday".
  typed = typed.replace(/(?<=[a-z\p{L}] ?\+ ?[^+,.;|]{1,40}?)(?: [-\u2212\u2013\u2014] (?=[a-z]{3})(?!(?:deliver\w*|need\w*|please|pls|asap|thanks?|thank|pick\w*|for|send|ship\w*|by|can|quote|price\w*|the|this|our|also|call|text|email|urgent|today|tomorrow|(?:mon|tues?|wed(?:nes)?|weds|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:days?)?)\b)|(?<=[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]) ?[-\u2212] ?(?=[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}]))/gu, " no ");
  // "fresh out of love for toffee", "we need a break from earl grey", "giving the mocha a rest". Not "we need a break room snack".
  if (/\bout of love (?:for|with)\b|\b(?:need|needs|want|take|taking|having) (?:a |some )?(?:little |long |short )?break from (?=[a-z])|\bgiv(?:e|ing) (?:the |our |my )?(?:\w+ ){1,3}a (?:rest|break)\b(?! room)(?<!\b(?:me|us|him|her|them|yourself|yourselves|staff|crew|team|guys?|kids?) a \w+)/.test(typed)) return true;
  // "get rid of the rice, add tofu". Not "something to get rid of grease".
  if (/\b(?:get|gets|getting|got) rid of (?!(?:the |that |this |any |all |bad |hard |your |our )*(?:odou?rs?|smells?|grease|mou?ld|mildew|stains?|ants?|roach\w*|pests?|bugs?|fly|flies|rats?|mice|germs?|rust|scale|limescale|scum|soap|dust|dirt|grime|gum|graffiti|residue|build ?up|bacteria|virus\w*|weeds?|old \w+)\b)[a-z]/.test(typed)) return true;
  // "mentos out of the question, trident ok". Not "out of the question marks".
  if (/\bout of the question\b(?! marks?)/.test(typed)) return true;
  // "no substitutions such as persil", "no alternatives like dentyne". "No substitutions" alone is only a wish.
  typed = typed.replace(/\bno (?:subs?|substitut\w*|alternativ\w*|replacements?|swaps?|swapping|subbing) (?:such as|like|with|using|including|from|eg|to) (?=[a-z])/g, "not no ");
  // "keep the shrimp out of the gyoza". Not "keep the milk out of the sun".
  typed = typed.replace(/\b(?:keep|leave) (?:\w+ ){1,3}out of (?!(?:the |direct )?(?:sun|sunlight|rain|heat|cold|light|reach|way|freezer|fridge)\b)/g, "no ");
  // "need the milk out of my walk-in", "how do we get out of the milk order"
  typed = typed.replace(/\b(?:need|want|get) (?:[\w%]+ ){1,4}out of (?=(?:my|our|the|here)\b)|\b(?:do|can) (?:we|i) get out of\b/g, "no ");
  // "send fruit punch in lieu of mango", "in place of the rye"
  typed = typed.replace(/\b(?:in (?:lieu|place)|as (?:a |the )?(?:replacement|substitute|sub)) (?:of|for)\b/g, "instead of");
  // "3 cs milk, actually take out napkins"
  typed = typed.replace(/(?<=[a-z\d][,;.!] ?)(?:actually|and|but) take out (?=[a-z])/g, "no ");
  // "beer, take out stout", "actually take out the gin". Not "take out containers" or "do you do take out".
  typed = typed.replace(/(^ ?|[,;.!?|] ?|\b(?:and|but|please|pls|actually|just|now|you|then) )take ?out (?=[a-z])(?!(?!(?:the|that|those|these|any|my|our)\b)[a-z]+ (?:containers?|boxes|trays?|clamshells?|cups?|lids?|bags?|bowls?)\b)(?!(?:contain\w*|box\w*|orders?|food|trays?|cups?|bags?|bowls?|plates?|lids?|menus?|window|packag\w*|suppl\w*|clamshells?|utensils|spoons?|forks?|cutlery|napkins?|sauces?|for|and|or|place|shop|restaurant|business|counter|stand|service|only|orders)\b)/g, "$1no ");
  // "shrimp? not today"
  typed = typed.replace(/(?<=[a-z]\?) ?not (?:today|tonight|now|right now|really|this (?:time|week|month|year))(?=[ .!]*$|[ .!,;]+(?!(?:but |maybe |just )?(?:tomorrow|tmrw?|tonight|next|on|by|for|after|later|the|(?:mon|tues?|wed(?:nes)?|weds|thu(?:rs?)?|fri|sat(?:ur)?|sun)(?:days?)?)\b)[a-z\d])/g, " no ");
  // "peppers in every color bar red"
  typed = typed.replace(/\b(?:all|any|every|each) (?:\w+ )?(?:colou?rs?|kinds?|types?|sizes?|flavou?rs?|brands?|varieties|variety|styles?|cuts?) bar (?=[a-z\d])(?!(?:soap|stools?|mix\w*|food|snacks?|suppl\w*)\b)/g, "no ");
  // "switch to paper cups from foam". Not "switch to you from Sysco".
  typed = typed.replace(/\bswitch(?:ing|ed)? to (?!(?:you|yall|your)\b).{2,40}? from (?!(?:you|your|yall|us|another|a different|our)\b)/g, "no ");
  // "shrimp, no 16/20", "no 16 to 20", "no 12 x 1 lb", "rice no 50#". Not "no 10 can" or "no. 5 bags": those are numbers.
  typed = typed.replace(/\bno (?=\d[\d.]* ?(?:#|\/ ?\d|(?:to|thru|through) \d|(?<=\d)[-\u2013]\d|(?<=\d\d )\d\d\b(?! ?(?:cs|cases?|bags?|box(?:es)?|cans?|pcs?|pieces|trays?|packs?)\b)|[x×] ?\d[\d.]* ?(?:#|(?:lbs?|pounds?|oz|ounces?|kg|kilos?|grams?|gal|liters?|ct|count)\b)|(?:lbs?|pounds?|oz|ounces?|kg|kilos?|grams?|gal|gallons?|liters?|trays?|packs?|pks?|ct|count)\b))/g, "not no ");
  // "bread no 9-grain", "no 5-inch", "no 2 ply", "no 7up". Not "no 10-can".
  typed = typed.replace(/\bno (?=\d[\d.]*(?:-(?!(?:cans?|tins?|[a-z]?\d)\b)[a-z]{2,}| ?-? ?(?:inch(?:es)?|in|grains?|ply|layers?|tiers?|up|way|piece)\b(?! (?:the|my|our)\b)| ?["\u201d\u2033]))/g, "not no ");
  // "no 72 ea packs", "no 6 per case", "no 24/cs", "no 12 slice".
  typed = typed.replace(/\bno (?=\d[\d.]* ?(?:ea\b|each\b|per (?:cs|case|box|bag|pack|tray|carton)\b|(?:\/|a) ?(?:cs|case|box|bag|pk|pack|tray|carton)\b|slices?\b|sliced\b|sheets?\b|rolls?\b|dozen\b|dz\b))/g, "not no ");
  // "bread, no 16, 24 or 28 oz": one unit at the end of the list.
  typed = typed.replace(/\bno (?=\d[\d.]*(?: ?, ?\d[\d.]*)*,? (?:or|and|nor) \d[\d.]* ?(?:#|(?:lbs?|pounds?|oz|ounces?|kg|kilos?|grams?|gal|gallons?|liters?|packs?|pks?|ct|count|inch(?:es)?|in)\b))/g, "not no ");
  // "ground beef no 73", "lemons not 140", "rice no 50 or 25": a size said without its unit. Not "tomatoes no 10", "potatoes no 1", "item no 73", "no 5126".
  typed = typed.replace(/(?<!\b(?:po|p o|item|items|sku|code|invoice|order|ref|reference|account|acct|style|size|part|model|product|tel|phone|fax|room|gate|suite|unit|lot|store|customer|license|permit|dock|bldg|building|route|ticket|quote|contract|us) )\b(?:not (?:the )?(?!\d{1,3},? but \d)(?!(?<=\b\d+ ?(?:cases?|cs|bags?|box(?:es)?|packs?|cans?|bottles?|lbs?|pcs?|pieces|trays?|dozen)\b[^.;!?|]{0,60})(?:\d|1[0-2])(?![\d%.]))|no (?!(?:1|2|10)(?!\d|%|\.\d| ?%)))(?=\d{1,3}(?:\.\d+)?(?: ?%)?(?:(?: ?, ?| ?\/ ?| )(?:or |and |nor |no |not )?\d{1,3}(?:\.\d+)?(?: ?%)?)* ?(?:$|[,.;!?|)]|(?:please|pls|plz|thanks?|thx|tnx|and|but|just|only|ones?|for|i|we|if|this|on|today|though|tho)\b))/g, "not no ");
  // "hold sprite until next month, coke 4 cases now". Not "hold 5 cases of sprite until Friday", "hold my order until Friday, 3 cs coke".
  typed = typed.replace(/\bhold (?!(?:the |my |our |that |this )?(?:order|delivery|truck|phone|line|on|off|it|them)\b)(?=(?:(?!\d)[\w&]+ ){1,4}(?:until|till|til)\b.*\b(?:(?<!\bfor )now|instead|need|send|want|give|get|only|just)\b)/g, "not no ");
  // "romaine and oranges only. bacon next month", "bacon later, just rice for now"
  if (putOff(typed).length) return true;
  // "strip loin 0 x 1" is a trim.
  typed = typed.replace(/(?<![\d.])0 ?[x×] ?\d(?![\d.])/g, " | ");
  // "Tyson? Pass. How about Hormel?", "we'll pass". Not "pass this to sales".
  if (/(?:^ ?|[,;.!?|:] ?|\b(?:hard|ill|well|gonna|gotta|will|to|a|and|just|think) )pass ?(?:$|[,;.!?|])/.test(typed)) return true;
  // "milk 6, ice cream 0", "coke x5, sprite x0". "Coke 0" alone may be Coke Zero.
  if (/\d/.test(typed.replace(/\b0\b/g, "")) && /[a-z)] ?x?0(?= ?(?:[,;|]|\/ ?[a-z]|cases?\b|cs\b|and\b|$))/.test(typed.replace(/\d[\d.,]*0\b/g, "9"))) return true;
  // "milk again? really?", "milk? in this economy?"
  if (/\bagain ?\?+ ?(?:really|seriously|come on|smh|ugh|cmon)\b|\bin this economy\b/.test(typed)) return true;
  // "sprite (x) coke (check)", "[x] coke [ ] sprite": a mark we can't be sure of.
  if (/[a-z] ?\((?:x|check(?:ed)?)\)|\[ ?\]/.test(typed)) return true;
  // "ultra san x0 oasis x2"
  if (/[a-z)] x ?0(?![\d.])/.test(typed)) return true;
  return SAYS_NO.test(withoutHarmless(typed));
}

/**
 * The pieces that put an item off while another piece says what they want now: "bacon next month" in "rice only. bacon next month".
 * "Need bacon next week" on its own is an order, and so is a piece with an amount or an ask in it.
 */
export function putOff(text: string): string[] {
  const LATER = /^(?:the |maybe |we can do |ill do |well do )?(?:(?!\d|(?:need|want|send|order|can|could|do|deliver\w*|deliv|ship|pick\w*|quote|price|see|talk|call|get|have|will|are|is|for|by|on|back|open|party|event|wedding|only|just|until|till|til|thanks?|if|its?|dont|worry)\b)[\w&'\u2019%-]+ |(?<=[a-z] )\d[\d.]*[ -]?(?:gallons?|gal|oz|ounces?|lbs?|pounds?|kg|ct|count|inch|%) ){1,6}(?:later(?: on)?|(?:some )?(?:other|another) (?:time|day)|next (?:month|week|year|time|order))(?: maybe| instead| please| pls| thanks?)?$/;
  const NOW = /\b(?:only|(?:for|right) now|now|today|this (?:week|month|time|order))\b|\bjust (?!check\w*|wonder\w*|ask\w*|curious|looking|planning|a |like|in |so |want)/;
  const ASKS = /\d|\b(?:need|want|send|order|get|have|can|could|please|quote|how|price)\b/;
  // "pita 5 cases. taro later": an amount beside it is what they want now.
  const AMOUNT = /(?<![\w.])\d{1,3} ?(?:x|cs|cases?|box(?:es)?|bags?|packs?|pcs?|trays?|lbs?|dozen)\b/;
  const late: string[] = [];
  let now = false;
  for (const said of text.toLowerCase().split(/[.;!?|\n]+/)) {
    const pieces = said.split(/,|\b(?:and|but|then)\b|&/).map((piece) => piece.trim()).filter(Boolean);
    let last = -1;
    pieces.forEach((piece, at) => {
      if (LATER.test(piece)) {
        // "bacon and ham next month": the ham may bring the bacon with it.
        for (let i = at; i > last && (i === at || !(NOW.test(pieces[i] ?? "") || ASKS.test(pieces[i] ?? ""))); i--) late.push(pieces[i] ?? "");
        last = at;
      } else if (NOW.test(piece) || AMOUNT.test(piece)) now = true;
    });
  }
  return now ? late : [];
}

/** Takes out "no rush", "don't forget", "free delivery" and the like. Lowercase, no apostrophes. */
export function withoutHarmless(typed: string): string {
  return HARMLESS.reduce((left, harmless) => left.replace(harmless, " | "), typed);
}
