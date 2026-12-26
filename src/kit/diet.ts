/**
 * Does this search ask to leave a food out, or whether a food is safe or allowed for someone?
 * "pork free", "no shellfish", "allergic to eggs", "halal beef", "walang baboy".
 *
 * Run it before matching products. When it answers, list nothing except an item whose own source prints the claim,
 * show "We can't tell from here. Ask us.", and send the buyer's text exactly as typed.
 *
 * Fat, sugar, salt and caffeine aren't covered: those are printed facts about a product, so the site's own search answers them.
 */

export interface DietRequest {
  /** "avoid": they named a food they don't want. "suitable": an allergy, a diet or a religious rule. */
  kind: "avoid" | "suitable";
  /** The foods they named, folded to lowercase and singular. Never list anything that is, or contains, one of these. */
  foods: string[];
}

interface Options {
  /** Printed product names and brands. One that holds a word like "free" ("Non-Dairy Creamer") is a product, not a request. */
  names?: Iterable<string>;
  /** Is this lowercase, singular word a food on this site? Adds the site's own foods to the common ones below. */
  isFood?: (word: string) => boolean;
}

const FOODS = new Set(
  // English
  ("shellfish seafood fish shrimp prawn crab lobster crawfish clam mussel oyster scallop squid octopus calamari tuna salmon anchovy " +
    "egg milk dairy cheese butter cream lactose whey casein soy soya soybean wheat gluten flour barley rye oat corn yeast " +
    "peanut nut almond walnut pecan pistachio cashew hazelnut macadamia coconut sesame mustard celery sulfite sulphite msg " +
    "meat pork ham bacon lard beef chicken poultry turkey duck lamb gelatin sausage onion garlic mushroom pineapple chocolate alcohol " +
    // Tagalog and Ilocano
    "baboy baka manok hipon isda alimango pusit itlog gatas keso mani toyo trigo karne " +
    // CHamoru
    "babui guaka katne mannok guihan uhang chada leche").split(" "),
);

const SUITABLE = ("allergy allergic allergen anaphylaxis anaphylactic epipen celiac coeliac intolerant intolerance halal haram kosher " +
  "vegan vegetarian pescatarian gluten meatless").split(" ");
/** Real words one slip away from a word above. */
const NOT_SUITABLE = new Set(["vegas", "began", "energy", "alleged", "glutes", "median"]);

const NO = new Set(["no", "without", "minus", "except", "avoid", "avoiding", "exclude", "excluding", "omit", "zero", "never", "not", "wo", "walang", "wala", "bawal", "ayaw", "sin"]);
const REFUSE = new Set(["eat", "eats", "have", "want", "wants", "like", "use", "take", "consume", "touch", "contain", "contains", "include", "includes"]);
const NEGATED = new Set(["dont", "doesnt", "cant", "cannot", "wont", "didnt", "isnt", "shouldnt", "mustnt", "arent"]);
/** Words that can stand between "no" and the food. */
const BETWEEN = new Set(["any", "added", "a", "an", "the", "of", "kind", "type", "trace", "traces", "tree", "real", "from", "ng", "sa", "na", "to"]);
const JOIN = new Set(["or", "and", "nor", "at", "o", "tree"]);
/** After "free": the buyer means no charge. */
const FREE_OF_CHARGE = new Set(["delivery", "shipping", "sample", "pickup", "range", "refill", "charge", "trial", "gift", "parking", "on", "with", "cooler", "dispenser"]);

function fold(text: string): string[] {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\bw\s?\/\s?o\b/g, "without")
    .replace(/['’‘`´]/g, "")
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
  if (target.length < 7) return false;
  for (let i = 1; i <= word.length; i++) {
    if (oneSlip(word.slice(0, i) + word.slice(i + 1), target)) return true;
    if (oneSlip(word.slice(0, i) + (target[i] ?? "") + word.slice(i), target)) return true;
    if (oneSlip(word.slice(0, i) + (target[i] ?? "") + word.slice(i + 1), target)) return true;
  }
  return false;
}

/** Japanese is written without spaces, so these are read from the text itself. */
const JAPANESE = /アレルギ|グルテン|ハラル|ハラール|ビーガン|ヴィーガン|ベジタリアン|コーシャ|不使用|入っていない|入ってない|.(?:抜き|ぬき|無し|なし)(?:$|[\sのでをはが、。])/;

function readWords(words: string[], isFood: (word: string) => boolean): DietRequest | null {
  const food = words.map((word) => isFood(single(word)) || isFood(word));
  const foods = new Set<string>();
  const add = (word: string) => foods.add(isFood(single(word)) ? single(word) : word);
  let avoid = false;

  /** Foods in a row from here: "shrimp or crab", "nuts, eggs and milk". */
  const takeFrom = (from: number): boolean => {
    let at = from;
    while (at < from + 4 && BETWEEN.has(words[at] ?? "")) at++;
    if (!food[at]) return false;
    while (food[at] || (JOIN.has(words[at] ?? "") && (food[at + 1] || food[at + 2]))) {
      if (food[at]) add(words[at] ?? "");
      at++;
    }
    return true;
  };

  words.forEach((word, i) => {
    const next = words[i + 1] ?? "";
    // "no shellfish", "without pork or beef". Not "no 10 can", "no more beef" or "no eggs left": those are running out.
    if (NO.has(word) && next !== "more" && !words.slice(i, i + 5).includes("left")) avoid = takeFrom(i + 1) || avoid;
    // "don't eat pork", "can't have dairy", "do not want fish"
    if ((NEGATED.has(word) || (word === "not" && i > 0)) && REFUSE.has(next)) avoid = takeFrom(i + 2) || avoid;
    // "anything but shrimp", "other than pork"
    if ((word === "but" && /^(?:any|every)(?:thing)?$/.test(words[i - 1] ?? "")) || (word === "than" && words[i - 1] === "other")) avoid = takeFrom(i + 1) || avoid;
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

  const suitable = words.findIndex((word) => SUITABLE.some((target) => word === target || single(word) === target || near(word, target) || near(single(word), target)));
  const plantBased = words.some((word, i) => word === "plant" && words[i + 1] === "based") || words.some((word, i) => word === "veggie" && /^(?:burger|patt|dog|sausage|meat)/.test(words[i + 1] ?? ""));
  if (suitable >= 0) {
    if (words[suitable + 1] === "to") takeFrom(suitable + 2);
    for (let at = suitable - 1; food[at] || JOIN.has(words[at] ?? ""); at--) if (food[at]) add(words[at] ?? "");
    return { kind: "suitable", foods: [...foods] };
  }
  if (plantBased) return { kind: "suitable", foods: [...foods] };
  return avoid ? { kind: "avoid", foods: [...foods] } : null;
}

export function dietRequest(text: string, { names = [], isFood }: Options = {}): DietRequest | null {
  const known = (word: string) => FOODS.has(word) || (isFood?.(word) ?? false);
  let typed = ` ${fold(text).join(" ")} `;
  for (const name of names) {
    const printed = fold(name);
    // Only a name that would read as a request needs taking out.
    if (printed.length > 1 && typed.includes(` ${printed.join(" ")} `) && readWords(printed, known)) typed = typed.replace(` ${printed.join(" ")} `, " | ");
  }
  const found = readWords(typed.trim().split(" "), known);
  return found ?? (JAPANESE.test(text) ? { kind: "suitable", foods: [] } : null);
}
