/**
 * Checks what the search finds, what the page says about it, and every word of the message it writes.
 *   node src/sites/quality-distributors/search.check.mjs
 * Prints the misses and exits 1 if there are any.
 */
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const at = (file) => JSON.stringify(fileURLToPath(new URL(file, import.meta.url)));
const { outputFiles } = await build({
  stdin: { contents: `export * from ${at("search.ts")}; export * from ${at("ask.ts")}; export * from ${at("data.ts")}; export * from ${at("guide.ts")}; export * from ${at("everyday.ts")};`, resolveDir: fileURLToPath(new URL(".", import.meta.url)) },
  bundle: true,
  write: false,
  format: "esm",
  logLevel: "error",
});
// The search as it is inside its net, so anything it throws stops the check instead of reading as "nothing found".
const { goodOf, find: netted, lookFor: find, settled, isDropped: nettedDrop, turnsDown: isDropped, isRefused: nettedRefusal, refuses: isRefused, VARIETIES, said, sayFound, askFood, askWords, FOODS, HINTS, EVERYDAY, MARKED_PC } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);

const CLOSEST = "These come closest.";
const AS_TYPED = "Your question goes as you typed it.";
const CANT_TELL = "We can’t tell from here. Ask us.";
/** The page's own headings. None of them says what we have, or that anything matched. */
const NO_BRANDS = /^Our past orders don’t list brands\. Ask us about [^.]+\.$/;
/** "Left out: shrimp." goes under the foods they do want. */
const LEFT = /^Left out: [a-z\d][^.()]*[a-z]\. ?/;
const LEFT_ALL = /^We’ve left (?:that out|out [^.]+)\. Ask us what else is in\.$/;
/** They don't eat pork, and want other things. The page went by the names, and says so. */
const BY_NAME = /^We left out [^.]+ by name\.(?: Ask us what’s in the rest\.)?$/;
const fits = (text, want) => (want instanceof RegExp ? want.test(text) : text === want);
const NOT_SURE = "We may have read that wrong, so we haven’t guessed.";
const INGREDIENTS = "We can’t confirm ingredients or allergens here. Ask us.";
const HEADINGS = [/^Our orders list [a-z ]+ as P\/C\.$/, /^[A-Z][a-z -]+ (?:is|are) [a-z ]+\. Ask us, and say which you mean\.$/, /^Past orders include raw and breaded (?:shrimp|fish|chicken)\. Ask which is available\.$/, "Here’s our list from past orders.", /^Past orders list [a-z -]+ as (?:breaded|raw|frozen|sliced|cooked|boneless|bone-in|smoked|whole|peeled|deveined|chilled|diced|canned)\. Ask us\.$/i, /^\d+ items(?: in past orders)?$/, /^(?:(?:All the|The) [^.]+ we list (?:is|are) in our [A-Z][a-z]+(?:(?:, [A-Z][a-z]+)? and [A-Z][a-z]+)? holds?\. ?)+$/, NO_BRANDS, LEFT_ALL, INGREDIENTS, NOT_SURE, "We couldn’t match that wording. Ask us.", "That’s not listed in our past orders. Ask us.", "That’s one for our sales team.", /^Ask us about \d+ lb (?:bags of )?[a-z -]+\.$/, "Here’s where we are.", "Call us for our hours.", "Call or email us.", BY_NAME, CANT_TELL, "Paper products aren’t listed in these orders. Ask us what we carry."];
/** What the Ask sheet's preview shows, put together the way src/kit/AskSheet.tsx does it. */
const LABEL = "Question from the website:";
const preview = ({ about, question }) => [...about.map(([label, value]) => `${label}: ${value}`), "", LABEL, question, "", "Test Kitchen · 555-0100"].join("\n").trim();

const misses = [];
let checked = 0;
const miss = (typed, wrong) => wrong.length > 0 && misses.push(`${typed}\n    ${wrong.join("\n    ")}`);

/** Typed words that aren't in the message, read from the draft and again from the preview. */
const lost = (typed, text) => typed.split(/\s+/).filter((word) => !text.split(/\s+/).includes(word));

let leftOut = 0;
/** One spelling for a name, singular or not. */
const plainly = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").map((word) => word.replace(/ies$/, "y").replace(/oes$/, "o").replace(/(?<=[a-z]{2})s$/, "")).join(" ");
const KNOWN = new Set([...FOODS.flatMap((food) => [food.name, ...(food.aka ?? "").split(", ")]), ...HINTS.flatMap((hint) => hint.ask.split(", ")), "meat", "beef", "pork", "poultry", "seafood"].map(plainly));
let pairs = 0;
let messages = 0;
let dropped = 0;
const NAMED = (foods) => foods.map((food, i) => (i > 0 ? said(food.name) : food.name)).join(" and ");
/** Everything that can go over the foods it found. */
function overFoods(found) {
  const names = (found.wanted ?? []).filter((one) => one.foods.some((food) => found.foods.includes(food))).map((one) => one.name);
  const list = names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
  const named = NAMED(found.foods);
  return [...(found.foods.length < 3 ? [named, `${named} ${found.foods.length > 1 || named.endsWith("s") ? "come" : "comes"} closest.`] : []), ...(found.foods.length > 2 || found.kind === "dish" ? [CLOSEST] : []), ...(found.every ? [names.length > 6 ? `All ${names.length} foods you named` : list.charAt(0).toUpperCase() + list.slice(1)] : [])];
}
/** The heading, and what was left out under it. */
const onTop = (found) => {
  const { heading, line = "" } = sayFound(found);
  return [heading, LEFT.exec(line)?.[0].trim()].filter(Boolean).join(" / ");
};
/** What has to be true of every message, whatever was typed. */
function rules(text, found) {
  const typed = text.trim();
  const wrong = [];
  const all = [[undefined, askWords(found)], ...found.foods.map((food) => [food, askFood(food, found)])];
  for (const [food, ask] of all) {
    messages += 1;
    const where = food ? `${food.name}: ` : "";
    const gone = [...lost(typed, ask.question), ...lost(typed, preview(ask).split(`${LABEL}\n`)[1])];
    dropped += gone.length;
    if (gone.length > 0) wrong.push(`${where}lost ${gone.join(", ")}: “${ask.question}”`);
    if (ask.question !== typed) wrong.push(`${where}rewrote it: “${ask.question}”`);
    if (!preview(ask).endsWith(`${LABEL}\n${ask.question}\n\nTest Kitchen · 555-0100`)) wrong.push(`${where}preview differs`);
    // One row at most, for the food they tapped. Asked for more than one, no row stands for part of it.
    if (!ask.typed) wrong.push(`${where}could be taken for our words`);
    const row = food && !found.many ? [[["near", "closest"].includes(found.kind) && !found.no ? "Closest item listed" : "Asking about", food.name]] : [];
    if (JSON.stringify(ask.about) !== JSON.stringify(row)) wrong.push(`${where}has the wrong rows: ${ask.about.join("; ")}`);
    // Our own question is offered beside theirs, and never put in for them.
    const offer = row.length > 0 ? `${food.name.endsWith("s") ? "Are" : "Is"} ${said(food.name)} in this week?` : ["question", "need", "supplies"].includes(found.kind) ? undefined : "Do you have any this week?";
    if (ask.suggest !== offer) wrong.push(`${where}offers “${ask.suggest}”`);
    if (food?.hold === "paper") wrong.push("paper is among the foods");
    if (ask.title !== (row.length > 0 ? `Ask about ${said(food.name)}` : "Ask a question")) wrong.push(`${where}titled “${ask.title}”`);
  }
  // "We've left out …" names foods they turned down, and nothing else.
  for (const name of found.out ?? []) {
    leftOut += 1;
    if (/^(?:n?or|and)\b|\bn?or\b|\b(?:and|the|please)$/.test(name) || !(KNOWN.has(plainly(name)) || find(name).foods.length > 0)) wrong.push(`says it left out “${name}”`);
    if (found.foods.some((food) => food.name.toLowerCase() === name)) wrong.push(`says it left out ${name}, and shows it`);
  }
  const { heading, line = "", also = "" } = sayFound(found);
  const twice = saysBoth(found);
  if (twice.length > 0) wrong.push(`says ${twice.join(", ")} is wanted and left out`);
  // The foods go by the names they typed or by ours, or they only come closest. "1 item" is never said.
  const over = overFoods(found).includes(heading);
  if (!over && !HEADINGS.some((one) => (one instanceof RegExp ? one.test(heading) : one === heading))) wrong.push(`headed “${heading}”`);
  // Whatever we've left out is under them, and so is a brand. When some of it is a guess, the line says their words go as they are.
  const under = line.replace(LEFT, "");
  if (found.foods.length > 0 && found.no === "out" && found.out && !BY_NAME.test(heading) && !line.startsWith(`Left out: ${found.out.length < 2 ? found.out[0] : `${found.out.slice(0, -1).join(", ")} and ${found.out.at(-1)}`}.`)) wrong.push(`doesn't say it left out ${found.out.join(", ")}: “${line}”`);
  if (found.brands && found.foods.length > 0 && found.kind !== "question" ? !NO_BRANDS.test(under.replace(/ Possible.*/, "")) : /closest\.$/.test(heading) && !under.startsWith(AS_TYPED)) wrong.push(`headed “${heading}”, with “${line}”`);
  if (found.every && /closest/.test(heading)) wrong.push(`says “${heading}” when all of it was found`);
  if (`${heading} ${line} ${also}`.split("Ask us").length > 2) wrong.push(`says “Ask us” twice: ${heading} ${line} ${also}`);
  return wrong;
}

function check(typed, { kind, names = [], not = [], line }) {
  checked += 1;
  const found = find(typed);
  const got = found.foods.map((food) => food.name);
  const wrong = rules(typed, found);
  if (found.kind !== kind) wrong.push(`${found.kind}, not ${kind}`);
  if (got.slice(0, names.length).join(", ") !== names.join(", ")) wrong.push(`${got.slice(0, 5).join(", ") || "nothing"}, not ${names.join(", ")}`);
  for (const name of not) if (got.includes(name)) wrong.push(`${name} shouldn't be there`);
  if (["frozen", "chilled", "dry", "paper"].includes(line)) {
    if (found.hold?.id !== line) wrong.push(`${found.hold?.id ?? "no"} hold, not ${line}`);
  } else if (line && sayFound(found).line !== line) wrong.push(`says “${sayFound(found).line}”`);
  miss(typed, wrong);
}

/** Every food by its own name, in a sentence, with a size, misspelled and with a need. */
function catalog() {
  const has = (typed, food, { kind = "match", first = false } = {}) => {
    checked += 1;
    const found = find(typed);
    const wrong = rules(typed, found);
    if (found.kind !== kind) wrong.push(`${found.kind}, not ${kind}`);
    const at = found.foods.indexOf(food);
    if (at < 0 || (first && at > 0)) wrong.push(`${food.name} is ${at < 0 ? "missing" : "not first"}`);
    miss(typed, wrong);
  };
  for (const food of FOODS.filter((one) => one.hold !== "paper")) {
    const name = food.name.toLowerCase();
    has(food.name, food, { first: true });
    has(`do you have ${name}?`, food, { first: true });
    has(`need 3 cases of ${name} by friday`, food, { first: true });
    has(`any ${name} in stock this week`, food, { first: true });
    has(`Hi, how much is ${name}`, food, { first: true });
    has(`${name} 6/#10`, food, { first: true });
    has(`21/25 ${name}`, food, { first: true });
    has(`do you carry 80/20 ${name}`, food, { first: true });
    // Each food beside every other whose name is inside its own, both ways round, and an amount never lands on one of them.
    for (const inner of FOODS.filter((other) => other !== food && ` ${name} `.includes(` ${other.name.toLowerCase().replace(/s$/, "")}`)))
      for (const [a, b] of [[name, inner.name.toLowerCase()], [inner.name.toLowerCase(), name]])
        for (const typed of [`${a} and ${b}`, `2 cases of ${a} and ${b}`, `${a} and 3 cases of ${b}`, `2 cases ${a}, 3 cases ${b}`, `${a} ${b}`, `${a}/${b}`, `do you have ${a} or ${b}?`]) {
          pairs += 1;
          has(typed, food);
          has(typed, inner);
          for (const one of [food, inner]) if (askFood(one, find(typed)).question !== typed) miss(typed, [`${one.name} doesn't send all of it`]);
        }
    for (const other of food.aka?.split(", ").filter(Boolean) ?? []) has(other, food);
    for (const said of food.says?.split("; ") ?? []) for (const word of said.split(" ")) if (!["whole", "fat", "low", "off", "cap", "bone", "in"].includes(word)) has(`${word} ${name}`, food);
    // One letter left out of the longest word, as long as that isn't another food's name.
    const long = name.split(/[ -]/).sort((a, b) => b.length - a.length)[0];
    if (long.length < 6) continue;
    const typo = name.replace(long, long.slice(0, 3) + long.slice(4));
    has(typo, food);
  }
}

/** Dates never reach a heading, and an address never answers where food is from. */
function sayings() {
  // On the ship, paper is asked about as paper, with no word of the orders.
  const paper = askFood(goodOf("paper-products"));
  const tapped = askFood(goodOf("milk"));
  if (tapped.question !== "Is milk in this week?" || tapped.suggest !== tapped.question || paper.suggest !== paper.question) miss("milk on the ship", [tapped.question]);
  if (paper.note || !paper.question.startsWith("Do you sell paper products?")) miss("paper on the ship", [paper.question]);
  const counts = { "beef 2026": 0, "chicken by 12/30/2026": 0, "eggs on the 24th": 0, "21/25 shrimp": 0, "80/20 ground beef": 0, "raw breaded chicken wings": 0, "eggs 12/28": 0, "hard candy": 0, "chicken every week": 0, "cheapest rice": 0, chicken: 8, chiken: 8, mannok: 8, prawns: 2, "10 cases of beef ribeye": 1, "need eggs and rice": 3, "beef without bones": 3 };
  const headed = { "no bacon or ham with the eggs": "Eggs / Left out: bacon and ham.", "instead of salmon can we get halibut": "Halibut / Left out: salmon.", "chicken breast - no thighs - 5 cs": "Chicken breasts / Left out: thighs.", "shrimp ❌ cod ✅": "Cod / Left out: shrimp." };
  for (const [typed, want] of Object.entries(headed)) miss(typed, onTop(find(typed)) === want ? [] : [`headed “${onTop(find(typed))}”`]);
  for (const typed of ["chicken instead of shrimp", "shrimp ✅ lobster ❌"]) miss(typed, sayFound(find(typed)).also ? [`says “${sayFound(find(typed)).also}”`] : []);
  for (const [typed, shown, hidden] of [["rice only, shrimp can wait", "Rice", "Shrimp"], ["chicken, shrimp on hold", "Chicken", "Shrimp"], ["bacon was spoiled send ham instead", undefined, "Sliced bacon"]]) {
    const names = (find(typed).guess ?? find(typed)).foods.map((food) => food.name);
    miss(typed, [shown && !names.includes(shown) && `the button hides ${shown}`, names.includes(hidden) && `the button shows ${hidden}`].filter(Boolean));
  }
  for (const [typed, count] of Object.entries(counts)) {
    checked += 1;
    const { heading: said, line } = sayFound(find(typed));
    miss(typed, [!(count > 1 && said === `${count} items` ? true : overFoods(find(typed)).includes(said)) && `headed “${said}”`, line !== (count ? undefined : AS_TYPED) && `says “${line}”`].filter(Boolean));
  }
  for (const [typed, want] of [["Do you have shrimp in stock?", "2 items in past orders"], ["any milk in this week", "3 items in past orders"], ["shrimp", "2 items"], ["what's in this week for beef", "18 items in past orders"], ["whats in for beef this week", "18 items in past orders"], ["do you carry soy sauce or oyster sauce?", "That’s not listed in our past orders. Ask us."], ["soy sauce", "That’s not listed in our past orders. Ask us."], ["cornish hen", "We couldn’t match that wording. Ask us."], ["no shrimp", LEFT_ALL], ["no eggs for me", LEFT_ALL], ["swap bacon for ham", LEFT], ["meat -pork", LEFT], ["vinegar", "That’s not listed in our past orders. Ask us."], ["tofu", "That’s not listed in our past orders. Ask us."], ["trigger: shellfish", INGREDIENTS], ["halal beef", INGREDIENTS], ["hello", "That’s one for our sales team."], ["cancel my order", "That’s one for our sales team."], ["bone-in", "Beef short ribs"]]) {
    checked += 1;
    miss(typed, fits(sayFound(find(typed)).heading, want) ? [] : [`headed “${sayFound(find(typed)).heading}”`]);
  }
  for (const [typed, place] of [["where is your beef from", undefined], ["where are your eggs from", undefined], ["where are you", "place"], ["where is your warehouse", "place"], ["wheres your office", "place"], ["What are your warehouse hours?", "hours"], ["is the warehouse open on Sunday", "hours"], ["how do i reach you", "call"], ["whats your phone number", "call"], ["where can i find you guys", "place"], ["4 cs coffee, same address as before", undefined], ["coffee for the office", undefined]]) {
    checked += 1;
    miss(typed, find(typed).answer === place ? [] : [`answers ${find(typed).answer}`]);
  }
  for (const typed of ["chicken and wrapping paper", "eggs and paper"]) miss(typed, sayFound(find(typed)).also ? [] : ["says nothing about the paper"]);
}

/** Everyday words are never corrected into a food or a page. At most they're the start of a food's own name. */
const THE_WORD_ITSELF = new Set("leg tail dry corn round produce may roll cook ground whole".split(" "));
function everyday() {
  for (const typed of EVERYDAY) {
    checked += 1;
    const found = find(typed);
    const begins = found.kind === "start" && found.foods.every((food) => food.name.toLowerCase().startsWith(typed));
    const fine = found.foods.length === 0 || begins || THE_WORD_ITSELF.has(typed);
    miss(typed, [...rules(typed, found), ...(fine ? [] : [`${found.kind}: ${found.foods.slice(0, 3).map((food) => food.name)}`])]);
  }
}

/** One letter wrong, missing or doubled, anywhere in a one-word name. Skipped when that spells something else we know. */
// The kit takes the three meatloafs for "meatless".
const REAL = new Set("haa meatleaf meatlosf meatloas batter bitter product paste jam yam ice floor creamed custard eggo".split(" "));
function slipsOfTheFinger() {
  for (const { name } of FOODS.filter((food) => !/[ -]/.test(food.name))) {
    const word = name.toLowerCase();
    const typos = new Set();
    for (let i = 0; i < word.length; i += 1) {
      typos.add(word.slice(0, i) + word.slice(i + 1)).add(word.slice(0, i + 1) + word.slice(i));
      for (const letter of "abcdefghijklmnopqrstuvwxyz") typos.add(word.slice(0, i) + letter + word.slice(i + 1));
    }
    typos.delete(word);
    for (const typed of typos) {
      const found = find(typed);
      checked += 1;
      const wrong = rules(typed, found);
      // "Jam" and "banana" are what they say. They're listed below, so a new one shows up.
      if (REAL.has(typed) || EVERYDAY.has(typed)) continue;
      if (!found.foods.some((food) => food.name === name)) wrong.push(`${name} is missing (${found.kind} ${found.foods.slice(0, 2).map((food) => food.name)})`);
      miss(typed, wrong);
    }
  }
}

/** Foods to leave out, allergies and diets, beside every food. Nothing is listed or named, and what they typed is the message. */
const LEAVE_OUT = "no @|without @|avoid @|anything but @|allergic to @|halal @|kosher @|halaal @|hallal @|@ free|vegan @|i dont eat @|walang @|keep the @ out|keep @ out of it|leave out the @|leave the @ out|nothing with @|nothing containing @|omit @|skip the @|dont send @|free of @|not a fan of @".split("|");
function leaveOut() {
  for (const food of FOODS.filter((one) => one.hold !== "paper")) {
    const whole = food.name.toLowerCase();
    for (const ask of LEAVE_OUT) {
      // The kit knows the common foods by one word: "no beef", not "no beef rib".
      const word = /^(?:halal|kosher|halaal|hallal|vegan)/.test(ask) ? whole : (whole.split(" ").find((one) => LEFT_OUT.has(one.replace(/s$/, ""))) ?? "");
      if (!word) continue;
      const typed = ask.replace("@", word);
      checked += 1;
      const found = find(typed);
      const wrong = rules(typed, found);
      if (found.kind !== "need" || found.foods.length > 0) wrong.push(`${found.kind}: ${found.foods.slice(0, 3).map((one) => one.name)}`);
      if (!LEFT_ALL.test(sayFound(found).heading) && sayFound(found).heading !== INGREDIENTS) wrong.push(`headed “${sayFound(found).heading}”`);
      miss(typed, wrong);
    }
  }
}
const LEFT_OUT = new Set("beef bacon shrimp chicken lobster crab cod milk butter cheese egg pasta cereal candy pork salmon halibut catfish pollock haddock trout fish turkey ham rice flour tuna pineapple bean raisin cookie mustard ketchup yogurt potato tortilla lasagna okra waffle pastry muffin".split(" "));

/** The other ways people say no. What they rule out is never listed, whoever it's for, with a second food or in the middle of an order. */
const NOES = (
  "take a rain check on the @|@ didn't sell so don't bring it|we're phasing out @|kindly omit @ from the delivery|@ can stay in your warehouse|nobody here eats @ anymore|@ is a no for us this month|we got stuck with too much @ last time so skip it|please strike the @|@ no longer needed|not in the market for @|we switched away from @|do not load @ on the truck|leave @ for the next guy|we'll sit out the @ this week|@ - cancel that|@ got cut from our menu|let's not do @ this round|hold back the @|our chef vetoed the @|the @ order is off|we won't be needing @|@ - not this week|keep your @|didn't ask for @|@ out of the question|the @ is out of the question|@ is off limits|no substitutions such as @|no substitutes like @|no alternatives such as @|@? hard no|@: absolutely not|please pull the @|@ was a hard sell, leave it out|the @ can wait|not feeling the @ this week|don't you dare send @|we're staying away from @|our @ freezer is full, no need|86 list: @|banned list: @|" +
  "we have @ coming from sysco|no thank you to the @|no thanks to @|retire the @ from our order|enough with the @|@ gets a hard pass from me|we already get @ from someone else|scratch the @ this time|we're all set on @|hold off on the @|everything except for the @|please don't put any @ in the order|@ isn't something we want|we've got plenty of @, skip it|take @ off my order|not a single case of @|zero @|count me out for @|my crew won't touch @|we stopped buying @|@ is banned here|absolutely no @|definitely not @|under no circumstances @|we're done with @|@ makes my dad sick|@ gives me hives|I'd rather not get @|never @ again|@? nah|@ we can do without|don't bother with @|we quit serving @|get rid of the @|not @, please|you can keep the @|@ is a hard no|86 @|cancel the @|drop the @|stop sending us @|no more @|no need @|@ no|munga @|taya @|ti ya-hu @|ayaw ko ng @|no need for @|@ is out|@ are a no-go|no thanks on the @|w/o @|n0 @|nothing but @"
).split("|").slice(0, -1);
if (NOES.length < 91) throw new Error("The list of ways to say no is broken.");
const OURS = [["ham", /^ham$/i], ["lobster", /lobster/i], ["corned beef", /corned/i], ["okra", /okra/i], ["yogurt", /yogurt/i], ["butter", /^butter/i], ["turkey", /turkey/i], ["shrimp", /shrimp/i], ["pork", /pork|bacon|^ham$/i]];
function noes() {
  for (const say of NOES)
    OURS.forEach(([name, is], i) => {
      const [other, alsoIs] = OURS[(i + 3) % OURS.length];
      const one = say.replace("@", name);
      for (const [typed, gone] of [[one, [is]], [`${one} for me`, [is]], [say.replace("@", `${name} or ${other}`), [is, alsoIs]], [`2 cases rice, ${one}, 3 cases of candy`, [is]], [`${one}. need 4 cases pasta`, [is]], [`2 cases rice\n${one}`, [is]], [`${one}\n2 cases rice`, [is]]]) {
        checked += 1;
        const found = find(typed);
        const wrong = rules(typed, found);
        const there = [...found.foods, ...(found.guess?.foods ?? [])].filter((food) => gone.some((one) => one.test(food.name)));
        if (there.length > 0) wrong.push(`${there.map((food) => food.name)} shouldn't be there`);
        if (/^\d/.test(sayFound(found).heading)) wrong.push(`headed “${sayFound(found).heading}”`);
        miss(typed, wrong);
      }
    });
}

/** A "no" carries through the whole list, and a brand they won't have leaves nothing we can promise. */
const LISTS = ["no A, B or C", "no A, B, or C", "no A, B and C", "no A or B or C", "no A, B, C", "no A B or C", "A, B and C no", "without A, B or C", "don't send A, B or C", "A, B and C are out", "keep A, B and C out", "chicken thighs, no A, B or C", "no A, B or C, just chicken thighs", "no A, B or C, 3 cases chicken thighs"];
const BRANDS = "Tyson|Armour|Hormel|Farmland|Perdue|Kraft|Heinz|Dole|Del Monte|Foster Farms|Land O Lakes|Eggo|Sysco|Bar S|Best Foods".split("|");
function lists() {
  const trios = [...OURS, ["bacon", /bacon/i], ["milk", /milk/i], ["cookies", /cookie/i], ["rice", /^rice/i], ["salmon", /salmon/i], ["french fries", /fries/i], ["wings", /wings/i], ["pollock", /pollock/i]];
  for (const say of LISTS)
    for (let i = 0; i < trios.length; i += 1)
      for (const [b, c] of [[1, 2], [4, 9], [7, 3]]) {
        const three = [trios[i], trios[(i + b) % trios.length], trios[(i + c) % trios.length]];
        const typed = say.replace(/\b[ABC]\b/g, (one) => three["ABC".indexOf(one)][0]);
        checked += 1;
        const found = find(typed);
        const wrong = rules(typed, found);
        const { heading, line = "", also = "" } = sayFound(found);
        const there = found.foods.filter((food) => three.some(([, is]) => is.test(food.name)));
        if (there.length > 0) wrong.push(`${there.map((food) => food.name)} shouldn't be there`);
        if (three.some(([, is]) => is.test(also) || is.test(line.replace(LEFT, ""))) || /^\d/.test(heading)) wrong.push(`says “${heading} ${line} ${also}”`);
        if (say.includes("thighs") && !found.foods.some((food) => food.name === "Chicken thighs")) wrong.push("no chicken thighs");
        miss(typed, wrong);
      }
  for (const [i, brand] of BRANDS.entries())
    for (const food of FOODS.filter((one) => one.hold !== "paper"))
      for (const typed of [`${food.name.toLowerCase()}, no ${brand}`, `no ${brand} ${food.name.toLowerCase()}`, `${food.name.toLowerCase()} but not ${brand}, ${BRANDS[(i + 1) % BRANDS.length]} or ${BRANDS[(i + 2) % BRANDS.length]}`]) {
        checked += 1;
        const found = find(typed);
        const wrong = found.foods.length > 0 ? [`${found.foods.slice(0, 3).map((one) => one.name)} shouldn't be there`] : [];
        if (/^\d/.test(sayFound(found).heading)) wrong.push(`headed “${sayFound(found).heading}”`);
        miss(typed, wrong);
      }
}

/** However much of it, and however it's cut, a "no" reaches the food. What they do want still shows. */
const HOW_MUCH = "no X|no X or Y|no Y or X|no 2 cases of X|no 40 lb X|no 16/20 X|no jumbo X|don't send 3 cs X|not 2 boxes of X|no 5 lb bags of X|cancel 2 cases of X|don't bring 2 boxes of X|please hold the 3 cases of X|take 2 cases of X off my order|zero cases of X|leave the two cases of X off|X x, thanks|do not include any boxes of X|2 cases rice, no 10 lb X or 2 cases of Y|remove 1 case of X and add 2 cases of rice|instead of X, rice|X x / rice ok|X? no thanks, rice|no X, just rice".split("|");
function howMuch() {
  const foods = FOODS.filter((food) => food.hold !== "paper");
  for (const say of HOW_MUCH)
    foods.forEach((food, i) => {
      const other = foods[(i + 37) % foods.length];
      const typed = say.replace(/\bX\b/, food.name.toLowerCase()).replace(/\bY\b/, other.name.toLowerCase());
      checked += 1;
      const found = find(typed);
      const wrong = rules(typed, found);
      const gone = say.includes("Y") ? [food, other] : [food];
      for (const one of gone) if ([...found.foods, ...(found.guess?.foods ?? [])].includes(one)) wrong.push(`shows ${one.name}`);
      const { heading } = sayFound(found);
      if (/^\d/.test(heading) || (heading === NOT_SURE && food.name !== "Rice")) wrong.push(`headed “${heading}”`);
      // An allergen stops the whole order, and "no sugar" is a diet.
      if (say.includes("rice") && !gone.some((one) => ["Rice", "Peanut butter", "Sugar"].includes(one.name)) && !found.foods.some((one) => one.name === "Rice")) wrong.push("no rice");
      miss(typed, wrong);
    });
}

/** A whole order in one breath: every food in it is shown, or named under the heading. */
const EXTRAS = ["foil", "soy sauce", "tofu", "napkins"];
const ORDERS = [(a) => a.join(" "), (a, x) => `need ${a.join(" ")} and ${x}`, (a, x) => `hey can we get ${a[0]} ${a[1]} plus ${a[2]} ${x} ${a[3]} for friday`, (a, x) => `2 cs ${a[0]} 1 cs ${a[1]} 3 cs ${a[2]} 1 cs ${x} 4 cs ${a[3]}`, (a) => `kids menu ${a[0]} and ${a[1]}`];
function nothingLost() {
  const foods = FOODS.filter((food) => food.hold !== "paper" && !food.quiet);
  ORDERS.forEach((order, n) =>
    foods.forEach((_, i) => {
      const four = [0, 17, 41, 73].map((step) => foods[(i + step * (n + 1)) % foods.length]);
      const extra = EXTRAS[i % EXTRAS.length];
      const typed = order(four.map((food) => food.name.toLowerCase()), extra);
      // "Peanut butter cheese pizza" and "napkins cream cheese" run two names together.
      if (/peanut butter cheese|napkins cream cheese|soy sauce cream cheese/.test(typed)) return;
      checked += 1;
      const found = find(typed);
      const also = (sayFound(found).also ?? "").toLowerCase();
      const wrong = rules(typed, found);
      for (const food of four.filter((one) => typed.includes(one.name.toLowerCase()))) if (!found.foods.includes(food) && !also.includes(food.name.toLowerCase())) wrong.push(`${food.name} is gone`);
      if (typed.includes(extra) && !also.includes(extra === "napkins" ? "paper" : extra)) wrong.push(`${extra} is gone: ${also}`);
      miss(typed, wrong);
    }),
  );
}

/** A brand in front of a food shows the food and asks about the brand. It's never read as a food itself. */
const MAKERS = [...BRANDS.filter((one) => !["Armour", "Farmland", "Eggo"].includes(one)), "Lamb Weston", "Oscar Mayer", "Chicken of the Sea", "Bumble Bee", "Land O'Lakes", "Hidden Valley", "Farmer John", "Butterball", "Foremost", "Meadow Gold", "Tillamook", "Simplot"];
function makers() {
  for (const [n, brand] of MAKERS.entries()) {
    const alone = find(brand);
    checked += 1;
    miss(brand, [...rules(brand, alone), ...(alone.foods.length > 0 ? [`shows ${alone.foods[0].name}`] : [])]);
    for (const food of FOODS.filter((one, i) => one.hold !== "paper" && i % 4 === n % 4))
      for (const typed of [`${brand} ${food.name.toLowerCase()}`, `need 3 cases of ${brand.toLowerCase()} ${food.name.toLowerCase()} by friday`]) {
        checked += 1;
        const found = find(typed);
        const { heading, line = "" } = sayFound(found);
        const wrong = rules(typed, found);
        if (found.foods[0] !== food) wrong.push(`${found.foods[0]?.name ?? "nothing"} comes first`);
        if (!overFoods(found).includes(heading) || !line.toLowerCase().includes(`ask us about ${brand.toLowerCase()}.`)) wrong.push(`says “${heading} ${line}”`);
        miss(typed, wrong);
      }
  }
}

/** The same order on one line, on two, and as sentences of its own. What they turned down never shows, and isn't behind the button. */
const LAID_OUT = ["no X or Y, just Z", "no X or\nY, just Z", "no X\nor Y\njust Z", "no X. No Y. Just Z.", "no X. Y. Just Z.", "no X nor Y. Z please", "2 cs Z\nno X or\nY", "2 cs Z, no X and\nY", "no X, Y or\nZZ", "X is off the list. Y too", "no X:\nY\n2 cases Z", "no X - Y - just Z", "ayaw ko ng X, Z lang", "walang X, Z lang po", "Z lang, walang X", "Z except X and Y", "Z, but not X or Y", "We don't eat X. Need Z"];
function laidOut() {
  const foods = FOODS.filter((food) => food.hold !== "paper");
  const names = (food) => plainly(food.name).split(" ");
  for (const say of LAID_OUT)
    foods.forEach((food, i) => {
      const [y, z] = [foods[(i + 29) % foods.length], foods[(i + 53) % foods.length]];
      // "No canned pineapple, just canned goods" turns down part of what it asks for.
      if ([[food, z], [y, z], [food, y]].some(([a, b]) => names(a).some((word) => names(b).includes(word)))) return;
      const typed = say.replace("ZZ", "hot sauce").replace(/\bX\b/, food.name.toLowerCase()).replace(/\bY\b/, y.name.toLowerCase()).replace(/\bZ\b/, z.name.toLowerCase());
      checked += 1;
      const found = find(typed);
      const wrong = rules(typed, found);
      for (const one of say.includes("Y") ? [food, y] : [food]) {
        // Said with an "either way", nobody can tell, and then neither is listed or named.
        if ([...found.foods, ...(found.guess?.foods ?? [])].includes(one)) wrong.push(`shows ${one.name}`);
      }
      if (found.foods.length > 0 && !found.foods.includes(z) && !(sayFound(found).also ?? "").includes(z.name.toLowerCase())) wrong.push(`no ${z.name}`);
      if (/^\d/.test(sayFound(found).heading)) wrong.push(`headed “${sayFound(found).heading}”`);
      miss(typed, wrong);
    });
}

/** "Please", "thanks", "tnx" and "hi" change nothing, in front or behind, whichever way they say no. */
function politely() {
  const cases = CASES.split("\n").filter((one) => one.includes("| ") && one.includes("!")).map((text) => text.split("|")[0].trim().replaceAll("⏎", "\n"));
  const fill = (say, ...foods) => ["X", "Y", "ZZ", "Z"].reduce((now, at, i) => now.replace(new RegExp(`\\b${at}\\b`), foods[i]), say);
  const said = [
    ...NOES.map((say, i) => say.replace("@", OURS[i % OURS.length][0])),
    ...HOW_MUCH.map((say) => fill(say, "shrimp", "bacon")),
    ...LAID_OUT.map((say) => fill(say, "shrimp", "bacon", "hot sauce", "rice")),
    ...LISTS.map((say) => ["ham", "milk", "cookies"].reduce((now, food, i) => now.replace(new RegExp(`\\b${"ABC"[i]}\\b`), food), say)),
  ];
  for (const typed of new Set([...cases, ...said])) {
    // As a sentence of its own, "beef please" is how we know they want it.
    if (typed === "no pork. beef and chicken") continue;
    const rows = (one) => find(one).foods.map((food) => food.name).join(", ");
    const plain = rows(typed);
    const bare = /[a-z]$/i.test(typed);
    for (const say of [`hi, ${typed}`, `hi ${typed}`, `hello ${typed}`, `please ${typed}`, `${typed} please`, `${typed}${bare ? ", thanks" : " thanks"}`, `${typed} tnx`, `${typed}, tnx`]) {
      checked += 1;
      const now = rows(say);
      miss(say, now === plain ? [] : [`${now || "nothing"}, not ${plain || "nothing"}`]);
    }
  }
}

/** "No breaded or raw shrimp" is both kinds of shrimp, in either order, and "only cooked" after it brings neither back. */
const HOW_ITS_CUT = [["breaded", "raw"], ["raw", "frozen"], ["cooked", "breaded"], ["peeled", "deveined"], ["boneless", "skinless"], ["smoked", "sliced"]];
function eachKind() {
  for (const [at, food] of FOODS.filter((one) => one.hold !== "paper").entries()) {
    const name = food.name.toLowerCase();
    const own = [...new Set([...(food.says ?? "").split(/;? /), ...name.split(" ")])].filter((word) => /^(?:raw|breaded|frozen|chilled|cooked|boneless|peeled|deveined|smoked|sliced|diced|whole|canned|ground|nonfat|lowfat|skim)$/.test(word));
    const thing = name.split(" ").filter((word) => !own.includes(word)).join(" ") || name;
    const twos = own.flatMap((a, i) => own.slice(i + 1).map((b) => [a, b]));
    for (const [a, b] of [...twos, HOW_ITS_CUT[at % HOW_ITS_CUT.length], HOW_ITS_CUT[(at + 1) % HOW_ITS_CUT.length]])
      for (const end of ["", " only cooked", ", only fresh", ", cooked only"]) {
        const [one, two] = [`no ${a} or ${b} ${thing}${end}`, `no ${b} or ${a} ${thing}${end}`];
        const rows = [one, two].map((typed) => {
          checked += 1;
          const found = find(typed);
          const wrong = rules(typed, found);
          for (const row of [...found.foods, ...(found.guess?.foods ?? [])]) if (row === food || isRefused(row, typed)) wrong.push(`shows ${row.name}`);
          if (/^\d/.test(sayFound(found).heading)) wrong.push(`headed “${sayFound(found).heading}”`);
          miss(typed, wrong);
          return found.foods.map((row) => row.name).join(", ");
        });
        if (rows[0] !== rows[1]) miss(one, [`${rows[0] || "nothing"} one way round, ${rows[1] || "nothing"} the other`]);
      }
  }
}

/** A cut that comes inside something bigger takes the bigger one out too, however they say it. */
const INSIDE_OF = {
  drumsticks: ["Chicken", "Chicken quarters", "Eight-cut chicken"],
  legs: ["Chicken", "Chicken quarters", "Eight-cut chicken"],
  "leg quarters": ["Chicken", "Chicken quarters", "Eight-cut chicken"],
  wings: ["Chicken", "Chicken wings", "Eight-cut chicken"],
  thighs: ["Chicken", "Chicken thighs", "Chicken quarters", "Eight-cut chicken"],
  "breast meat": ["Chicken", "Chicken breasts", "Eight-cut chicken"],
  "dark meat": ["Chicken", "Chicken thighs", "Chicken quarters", "Eight-cut chicken"],
  "white meat": ["Chicken", "Chicken breasts", "Chicken tenderloins", "Eight-cut chicken"],
};
function inside() {
  for (const [cut, gone] of Object.entries(INSIDE_OF))
    for (const say of ["chicken no @", "chicken, no @", "chicken but not @", "chicken without @", "chicken but please leave out the @", "chicken, but no @ please", "no @, just chicken", "2 cs rice, chicken no @", "any chicken except @", "chicken (no @)", "chicken\nno @"]) {
      const typed = say.replace("@", cut);
      checked += 1;
      const found = find(typed);
      const wrong = rules(typed, found);
      const names = found.foods.map((food) => food.name);
      for (const name of gone) {
        if (names.includes(name)) wrong.push(`shows ${name}`);
        if (!isRefused(FOODS.find((food) => food.name === name), typed)) wrong.push(`opens ${name} without asking`);
      }
      if (!found.foods.some((food) => /^Chicken/.test(food.name))) wrong.push("no chicken left");
      if (!onTop(found).includes(`eft out${found.foods.length > 0 ? ":" : ""} ${cut}`)) wrong.push(`headed “${sayFound(found).heading}”`);
      miss(typed, wrong);
    }
}

/** A kind of apple or onion is produce, and never one of the brands we ask about. */
const GROWN = {
  tomatoes: "roma vine beefsteak heirloom campari kumato plum",
  apples: "fuji gala granny-smith braeburn honeycrisp pink-lady mcintosh",
  oranges: "navel valencia cara-cara satsuma",
  mangoes: "ataulfo champagne",
  avocados: "haas hass",
  pears: "bartlett bosc anjou",
  grapes: "concord thompson globe",
  onions: "vidalia maui walla-walla bermuda cipollini red yellow sweet",
  potatoes: "kennebec fingerling yukon-gold",
  lettuce: "romaine iceberg butterhead bibb",
  mushrooms: "crimini cremini portobello shiitake enoki oyster button",
  cucumbers: "persian english kirby",
  cabbage: "napa savoy",
  bananas: "cavendish",
  peppers: "tricolor bicolor assorted",
};
function varieties() {
  const brandless = (typed, found) => [...rules(typed, found), ...(/brand/i.test(Object.values(sayFound(found)).join(" ")) ? [`says “${Object.values(sayFound(found)).join(" ")}”`] : [])];
  for (const [fruit, kinds] of Object.entries(GROWN))
    for (const kind of kinds.split(" ").map((one) => one.replace("-", " ")))
      for (const typed of [`${kind} ${fruit}`, `2 cases of ${kind} ${fruit.replace(/(?<!u)(?:oe)?s$/, (end) => (end === "oes" ? "o" : ""))}`, `do you have ${kind} ${fruit}?`]) {
        checked += 1;
        const found = find(typed);
        miss(typed, [...brandless(typed, found), ...((found.foods[0]?.name === "Produce" || (fruit === "potatoes" && found.foods[0]?.name === "Potatoes")) ? [] : [`${found.foods[0]?.name ?? "nothing"}, not Produce`])]);
      }
  for (const kind of VARIETIES) {
    checked += 1;
    miss(kind, brandless(kind, find(kind)));
  }
}

/** They said which animal, so the same thing from another one never comes up, whatever's around it. */
const FROM = { beef: /chicken|turkey|pork|bacon|^ham$|sausage/i, chicken: /beef|turkey|pork|bacon|^ham$|sausage|rib|steak|chops/i, turkey: /beef|chicken|pork|bacon|^ham$|sausage|rib|steak|chops/i, pork: /beef|chicken|turkey|steak/i };
function animals() {
  for (const [animal, others] of Object.entries(FROM))
    for (const thing of ["bacon", "sausage", "sausages", "sausage links", "ham", "ribs", "patties", "burger patties", "burgers", "hot dogs", "hotdogs", "franks", "meatballs", "wings", "chops", "nuggets"])
      for (const say of ["A T", "do you have A T?", "2 cases of A T for friday", "smoked A T", "T (A)", "T made from A", "rice, 3 cs A T, eggs"]) {
        const typed = say.replace("A", animal).replace("T", thing);
        checked += 1;
        const found = find(typed);
        const wrong = rules(typed, found);
        for (const food of [...found.foods, ...(found.guess?.foods ?? [])]) if (others.test(food.name) && !(animal === "beef" && food.name === "Corned beef")) wrong.push(`offers ${food.name}`);
        if (say.startsWith("rice") && !["Rice", "Eggs"].every((name) => found.foods.some((food) => food.name === name))) wrong.push("no rice or eggs");
        miss(typed, wrong);
      }
}

/** Rice and canned meat by the names on the bag and the tin. */
const ON_THE_SHELF = {
  Rice: "Kokuho Rose|Hinode|Tamanishiki|Nishiki|Botan|Homai|Shirakiku|Sunrice|Sunwhite|Tamaki|Kokuho|Diamond G|Royal Umbrella|Golden Phoenix|Pacific Rose|Three Ladies|Mahatma|Dynasty|Elephant|Uncle Bens",
  "Corned beef": "Hereford|Palm|Ox and Palm|Argentina|Purefoods|Exeter|Highlands|Delimondo|Libbys|Pacific",
  "Luncheon meat": "Spam|Tulip|Treet|Ma Ling|Maling|Dak|Bristol|Celebrity|Armour|Hormel",
};
function onTheShelf() {
  for (const [food, names] of Object.entries(ON_THE_SHELF))
    for (const name of names.split("|"))
      for (const typed of [`${name} ${food.toLowerCase()}`, `${name.toLowerCase()} ${food.toLowerCase()}`, `need 5 cs ${name.toLowerCase()} ${food.toLowerCase()} by friday`, `eggs, 2 cs ${name.toLowerCase()} ${food.toLowerCase()}`]) {
        checked += 1;
        const found = find(typed);
        const wrong = rules(typed, found);
        if (!found.foods.some((one) => one.name === (food === "Luncheon meat" ? "Canned goods" : food))) wrong.push(`${found.foods[0]?.name ?? "nothing"}, not ${food}`);
        if (!(sayFound(found).line ?? "").includes(`Ask us about ${name}.`)) wrong.push(`says “${sayFound(found).line}”`);
        miss(typed, wrong);
      }
}

/** Round eleven, as three buyers typed it: exactly these foods, in this order, under exactly this heading. */
const PINNED = `
no breaded or raw shrimp only cooked | nothing | We’ve left out breaded shrimp and raw shrimp. Ask us what else is in.
no raw or breaded shrimp only cooked | nothing | We’ve left out raw shrimp and breaded shrimp. Ask us what else is in.
no breaded or raw fish | nothing | We’ve left out breaded fish and raw fish. Ask us what else is in.
no raw or breaded fish | nothing | We’ve left out raw fish and breaded fish. Ask us what else is in.
no raw or breaded shrimp, cooked only | nothing | We’ve left out raw shrimp and breaded shrimp. Ask us what else is in.
chicken no drumsticks | Chicken breasts, Chicken thighs, Chicken wings, Chicken tenderloins, Chicken nuggets | Chicken / Left out: drumsticks.
chicken no legs | Chicken breasts, Chicken thighs, Chicken wings, Chicken tenderloins, Chicken nuggets | Chicken / Left out: legs.
chicken no wings | Chicken breasts, Chicken thighs, Chicken tenderloins, Chicken nuggets | Chicken / Left out: wings.
chicken no thighs | Chicken breasts, Chicken wings, Chicken tenderloins, Chicken nuggets | Chicken / Left out: thighs.
chicken no breast | Chicken thighs, Chicken wings, Chicken nuggets | Chicken / Left out: breast.
beef no ribs | Beef loin, Beef ribeye, Beef top round, Ground beef +12 | These come closest. / Left out: ribs.
beef no shank | Beef rib, Beef loin, Beef ribeye, Beef top round +13 | Beef / Left out: shank.
pork no ribs | Sliced bacon, Pork loin, Pork chops, Diced pork, Pork sausage | These come closest. / Left out: ribs.
chicken no dark meat | Chicken breasts, Chicken wings, Chicken tenderloins | Chicken / Left out: dark meat.
chicken no white meat | Chicken thighs | Chicken / Left out: white meat.
no red meat, beef or pork | nothing | We’ve left out red meat, beef and pork. Ask us what else is in.
no breaded seafood | nothing | We’ve left out breaded seafood. Ask us what else is in.
potatoes yes / french fries no / okra yes | Potatoes, Okra | Potatoes and okra / Left out: french fries.
w/o eight-cut chicken: sweet and sour sauce 2, beef patties 2 | Sweet and sour sauce, Beef patties | We left out eight-cut chicken by name. Ask us what’s in the rest.
minus eight-cut chicken: 2 cs sweet and sour sauce, 2 cs beef patties | Sweet and sour sauce, Beef patties | We left out eight-cut chicken by name. Ask us what’s in the rest.
rice no / eggs yes | Eggs, Liquid eggs | Eggs / Left out: rice.
no beef, just steak | Beef ribeye, Striploin steaks, T-bone steaks, Swiss steak | 4 items
no beef, just ground beef | Ground beef | Ground beef
no shrimp, just breaded shrimp | Breaded shrimp | Breaded shrimp
no eggs, just egg rolls | Egg rolls | Egg rolls
no beef, just oxtail | nothing | We may have read that wrong, so we haven’t guessed.
no milk, just almond milk | nothing | We’ve left out milk. Ask us what else is in.
no beef, just burgers, 2 cs rice | Rice | Rice comes closest. / Left out: beef.
we have a shrimp boil coming up, need shrimp | Shrimp, Breaded shrimp | Shrimp and breaded shrimp
crab boil saturday, need corn and potatoes | Produce, Potatoes | Produce and potatoes come closest.
fish fry friday, need cod | Cod fillets | Cod fillets
pig roast next week, need rice | Rice | Rice
breaded shrimp but no butterfly | Breaded shrimp | Breaded shrimp comes closest.
breaded shrimp, no butterfly, 2 cs rice | Breaded shrimp, Rice | Breaded shrimp and rice come closest.
whats good this week for a pot luck, maybe lasagna or enchiladas | Lasagna, Enchiladas | 2 items in past orders
what's good for a potluck, maybe lasagna or enchiladas | Lasagna, Enchiladas | 2 items
rice only. bacon next month | Rice | Rice / Left out: bacon.
bacon later, just rice for now | Rice | Rice / Left out: bacon.
need bacon next week | Sliced bacon | Sliced bacon
hold bacon until next month, rice 4 cases now | Rice | Rice / Left out: bacon.
Breakfast list: bacon, eggs, waffles | Sliced bacon, Eggs, Liquid eggs, Waffles | Bacon, eggs and waffles
for chili: ground beef, beans | Ground beef, Green beans, Canned kidney beans | Ground beef and beans
allergy list: shrimp, bacon | nothing | We can’t confirm ingredients or allergens here. Ask us.
86 list: shrimp, bacon | nothing | We’ve left out shrimp and bacon. Ask us what else is in.
cancelled items: shrimp, bacon | nothing | We’ve left out shrimp and bacon. Ask us what else is in.
removed: shrimp, bacon | nothing | We’ve left out shrimp and bacon. Ask us what else is in.
rejected items: shrimp, bacon | nothing | We’ve left out shrimp and bacon. Ask us what else is in.
2 bags of rice. No other brands. | Rice | Rice
our usual guy is out, need 5 cases bacon by tomorrow | Sliced bacon | Sliced bacon
we have no more eggs, send two cases | Eggs, Liquid eggs | Eggs and liquid eggs come closest.
don't have enough bacon, send 4 cs | Sliced bacon | Sliced bacon comes closest.
not looking for a quote, just need to know if you sell bacon | Sliced bacon | Sliced bacon comes closest.
shrimp out of the question, rice ok | Rice | Rice / Left out: shrimp.
rice, no substitutions such as pasta | Rice | Rice / Left out: pasta.
do not substitute rice with pasta | Rice | Rice comes closest. / Left out: pasta.
no wings, how much for chicken thighs | Chicken thighs | Chicken thighs come closest. / Left out: wings.
egg rolls. need rice | Egg rolls, Rice | Egg rolls and rice
just steak. 2 cases rice | Beef ribeye, Striploin steaks, T-bone steaks, Swiss steak, Rice | Steak and rice
need rice asap 10 bags | Rice | Rice
1 case okra 2 case catfish. tell your driver to use the back gate | Okra, Catfish fillets | Okra and catfish
taco tuesday, tortillas and cheese | Tortillas, Cheese, Cream cheese | Tortillas and cheese
doing tacos so tortillas ground beef and cheese pls | Tortillas, Ground beef, Cheese, Cream cheese | These come closest.
do u have the breaded fish squares | Breaded fish portions, Pollock fillets | Breaded fish portions and pollock fillets come closest.
2 cases rice, our chef vetoed the shrimp | Rice | Rice / Left out: shrimp.
2 cases rice, shrimp didn't sell so don't bring it | Rice | Rice comes closest.
no beef, just burgers | nothing | We may have read that wrong, so we haven’t guessed.
rice yes, shrimp nope | Rice | Rice / Left out: shrimp.
rice yes | Rice | Rice
nope | nothing | We can’t tell from here. Ask us.
no | nothing | We can’t tell from here. Ask us.
yes | nothing | We couldn’t match that wording. Ask us.
2 cs pork chops, no pork loin, 1 cs eggs | Pork chops, Eggs, Liquid eggs | Pork chops and eggs / Left out: pork loin.
pork chops not pork loin | Pork chops | Pork chops / Left out: pork loin.
pork loin no pork chops | Pork loin | Pork loin / Left out: pork chops.
chicken but please leave out the wings | Chicken breasts, Chicken thighs, Chicken tenderloins, Chicken nuggets | Chicken / Left out: wings.
chicken but not wings | Chicken breasts, Chicken thighs, Chicken tenderloins, Chicken nuggets | These come closest. / Left out: wings.
4 cs bacon / 2 cs unsalted butter / no eggs | Sliced bacon, Butter | Sliced bacon and butter come closest. / Left out: eggs.
bacon is out, ham is in | Ham | Ham / Left out: bacon.
Need: chicken breast 4cs, bacon 2cs. Don't need: rice, eggs | Chicken breasts, Sliced bacon | Chicken breasts and bacon / Left out: rice and eggs.
cancel the bacon, add eggs and sausage | Eggs, Liquid eggs, Pork sausage | Eggs and sausage / Left out: bacon.
crab leggs | Crab legs | Crab legs
chicken leggs | Eight-cut chicken, Chicken quarters, Chicken | These come closest.
AP flour | Flour | Flour comes closest.
bf patty | Beef patties | Beef patties
3 bg AP flour, 2 cs eggs, 1 cs butter | Flour, Eggs, Liquid eggs, Butter | These come closest.
roma tomatoes | Produce | Produce comes closest.
granny smith apples | Produce | Produce comes closest.
fuji apples | Produce | Produce comes closest.
honeycrisp apples | Produce | Produce comes closest.
vidalia onions | Produce | Produce comes closest.
maui onions | Produce | Produce comes closest.
cavendish bananas | Produce | Produce comes closest.
persian cucumber | Produce | Produce comes closest.
eggs x 2 trays | Eggs, Liquid eggs | 2 items
2 trays of eggs | Eggs, Liquid eggs | 2 items
eggs 2 trays | Eggs, Liquid eggs | 2 items
no breast meat, thighs only | Chicken thighs | Thighs / Left out: breast meat.
ground beef 80/20 | Ground beef | Ground beef
how much is a case of chicken wings | Chicken wings | Chicken wings
2x50lb rice 3x40lb chicken thighs deliver to Dededo | Rice, Chicken thighs | Rice and chicken thighs come closest.
2x50lb rice 3x40lb chicken thighs | Rice, Chicken thighs | Rice and chicken thighs
products please | nothing | Here’s our list from past orders.
86 the shrimp | nothing | We’ve left out shrimp. Ask us what else is in.
walang baboy | nothing | We’ve left out pork. Ask us what else is in.
munga babui | nothing | We’ve left out pork. Ask us what else is in.
no shirmp just cod | Cod fillets | Cod fillets come closest. / Left out: shrimp.
bacon ✖ ham ✔ | Ham | Ham / Left out: bacon.
walang gatas | nothing | We’ve left out gatas. Ask us what else is in.
sin mariscos | nothing | We can’t confirm ingredients or allergens here. Ask us.
no leche | nothing | We’ve left out leche. Ask us what else is in.
no huevos | nothing | We’ve left out eggs. Ask us what else is in.
chicken (no wings) and rice | Chicken breasts, Chicken thighs, Chicken tenderloins, Chicken nuggets, Rice | Chicken and rice / Left out: wings.
napkins, not dinner napkins | nothing | Paper products aren’t listed in these orders. Ask us what we carry.
chicken breast, no skin-on breast | Chicken breasts | Chicken breasts
shrimp and chicken but no chicken wings | Shrimp, Breaded shrimp, Chicken breasts, Chicken thighs, Chicken tenderloins, Chicken nuggets | These come closest. / Left out: chicken wings.
chicken, no chicken wings, and rice | Chicken breasts, Chicken thighs, Chicken tenderloins, Chicken nuggets, Rice | Chicken and rice / Left out: chicken wings.
beef bacon | nothing | That’s not listed in our past orders. Ask us.
beef sausage | nothing | That’s not listed in our past orders. Ask us.
chicken sausage | nothing | That’s not listed in our past orders. Ask us.
turkey bacon | Turkey breast, Turkey roast | Turkey breast and turkey roast come closest.
turkey sausage links | Turkey breast, Turkey roast, Whole turkey | These come closest.
beef hot dogs | Ground beef, Beef patties | Ground beef and beef patties come closest.
turkey patties | Turkey breast, Turkey roast, Whole turkey | These come closest.
kokuho rose rice | Rice | Rice comes closest.
hinode rice | Rice | Rice comes closest.
kokuho rose | Rice | Rice comes closest.
dak ham | Canned goods, Ham | Canned goods and ham come closest.
breast meat | Chicken breasts, Turkey breast | 2 items
leggs | Eggs, Chicken quarters, Eight-cut chicken, Crab legs | These come closest.
no drumsticks | nothing | We’ve left out drumsticks. Ask us what else is in.
no legs | nothing | We’ve left out legs. Ask us what else is in.
wings x 3 | Chicken wings | Chicken wings
Håfa adai! Please quote rice. And 2 trays of eggs. | Rice, Eggs, Liquid eggs | These come closest.
No beef. Just eggs please. | Eggs, Liquid eggs | Eggs / Left out: beef.
drop the milk, keep butter and cheese | Butter, Cheese, Cream cheese | Butter and cheese / Left out: milk.
5 cs chicken (no wings), 2 cs rice | Chicken breasts, Chicken thighs, Chicken tenderloins, Chicken nuggets, Rice | Chicken and rice / Left out: wings.
4 cs striploin steaks, 2 cs pork chops -Joe | Striploin steaks, Pork chops | Striploin steaks and pork chops
Hi, this is Maria from Hyatt, 4 cs yogurt, 2 cs rice | Yogurt, Rice | Yogurt and rice
Received: 3 cs yogurt | nothing | We’ve left out yogurt. Ask us what else is in.
Have: rice. Need: yogurt | Yogurt | Yogurt / Left out: rice.
Missing: 2 cs yogurt | Yogurt | Yogurt
no shrimp, just prawns | nothing | We can’t tell from here. Ask us.
no prawns, just shrimp | nothing | We can’t tell from here. Ask us.
no eggs, just chada | nothing | We can’t tell from here. Ask us.
no butter, just mantekiya | nothing | We can’t tell from here. Ask us.
no beef, just ground beef | Ground beef | Ground beef
no shellfish, just shrimp | nothing | Shrimp is shellfish. Ask us, and say which you mean.
chicken, no boneless cuts | Chicken, Chicken breasts, Chicken wings, Chicken tenderloins +3 | Chicken
chicken, no breaded cuts | Chicken, Chicken breasts, Chicken thighs, Chicken wings, Eight-cut chicken, Chicken quarters | Chicken
chicken, no 8 cut | Chicken, Chicken breasts, Chicken thighs, Chicken wings +3 | Chicken / Left out: eight-cut chicken.
steak, no bone in | Beef ribeye, Striploin steaks, Swiss steak | Steak
breaded shrimp, no breading | nothing | Past orders include raw and breaded shrimp. Ask which is available.
Already have eggs. Looking for milk. | Milk, Chocolate milk, Dry milk | Milk / Left out: eggs.
2 cases chicken wings, scratch the wings, get thighs instead | Chicken thighs | Chicken thighs
swap 3 cs rice for 2 cs yogurt | Yogurt | Yogurt / Left out: rice.
swap shrimp for prawns | nothing | We can’t tell from here. Ask us.
rice please, don't be late | Rice | Rice
shrimp fresh, never frozen | nothing | All the shrimp we list is in our Frozen hold.
rice: no yogurt: yes | Yogurt | Yogurt / Left out: rice.
yogurt (yes) rice (no) | Yogurt | Yogurt / Left out: rice.
rice no yogurt yes | Yogurt | Yogurt / Left out: rice.
hi good morning its Mika from Lotte 2 cs yogurt | Yogurt | Yogurt
5 cs yogurt. Invoice to Joe's Diner | Yogurt | Yogurt
2 cs yogurt, bill to Proa, no rice | Yogurt | Yogurt / Left out: rice.
Unwanted: 2 cs yogurt | nothing | We’ve left out yogurt. Ask us what else is in.
Overstock: rice, yogurt | nothing | We’ve left out rice and yogurt. Ask us what else is in.
Unwanted: rice. Need 2 cs yogurt | Yogurt | Yogurt / Left out: rice.
2 cs yogurt. Overstock: rice | Yogurt | Yogurt / Left out: rice.
Damaged: 3 cs rice, 1 cs yogurt | nothing | We’ve left out rice and yogurt. Ask us what else is in.
Hi, this is Maria from Hyatt, 2 cs yogurt, no rice | Yogurt | Yogurt / Left out: rice.
no 8-cut chicken, need thighs | Chicken thighs | Thighs / Left out: 8-cut chicken.
breakfast no pork | Waffles, French toast, Eggs | These come closest. / Left out: pork.
❌ shrimp ✅ cod | Cod fillets | Cod / Left out: shrimp.
2 cs beef bacon, 3 cs eggs | Eggs, Liquid eggs | Eggs and liquid eggs come closest.
Hafa adai! We need 3 cases Tyson chicken thighs, 2 cases 16/20 shrimp, 4 bags 50lb Diamond G rice, and 2 cases Tulip luncheon meat for Tumon hotel Friday delivery | Chicken thighs, Shrimp, Breaded shrimp, Rice, Canned goods | These come closest.
2 cases luncheon meat, delivery friday | Canned goods | Canned goods come closest.
3 cs deli meat and 2 cs eggs, deliver monday | Ham, Turkey breast, Eggs, Liquid eggs | These come closest.
do you have Impossible beef or Marufuku eggs? | Eggs, Liquid eggs | Eggs and liquid eggs come closest.
Impossible beef and eggs | Eggs, Liquid eggs | Eggs and liquid eggs come closest.
impossible beef patties, eggs | Eggs, Liquid eggs | Eggs and liquid eggs come closest.
fake crab, 2 cs shrimp | Shrimp, Breaded shrimp | Shrimp and breaded shrimp come closest.
No worries if out of stock, looking for salmon and halibut | Salmon fillets, Halibut steaks | Salmon and halibut
need salmon and halibut, no worries if out of stock | Salmon fillets, Halibut steaks | Salmon and halibut
Never ordered from you before — can I get chicken breasts and eggs? | Chicken breasts, Eggs, Liquid eggs | Chicken breasts and eggs
Do you have beef ribeye and lobster tails in stock this week? | Beef ribeye, Lobster tails | Beef ribeye and lobster tails
Need chicken breast and some glorpz for Tuesday | Chicken breasts | Chicken breasts come closest.
hineksa aga ga | Rice | Rice comes closest.
canned pineapple and rice, no pineapple | Rice | Rice comes closest. / Left out: pineapple.
canned pineapple, no pineapple | nothing | We can’t tell from here. Ask us.
canned goods, no pineapple | nothing | We can’t tell from here. Ask us.
rice, no dragonfruit | Rice | Rice
2 cs beef pot roast, 3 cs canned pineapple, no dragonfruit | Beef pot roast, Canned pineapple | Beef pot roast and canned pineapple
2 cs sports drinks, 3 cs canned goods, no dragonfruit | Sports drinks, Canned goods | Sports drinks and canned goods
produce, no dragonfruit | nothing | We can’t tell from here. Ask us.
shrimp no good, need cod | Cod fillets | Cod / Left out: shrimp.
bacon, ham no good | Sliced bacon | Bacon / Left out: ham.
fish, tuna no good | Cod fillets, Salmon fillets, Halibut steaks, Catfish fillets +4 | Fish / Left out: tuna.
seafood, crab no good | Shrimp, Lobster tails, Cod fillets, Breaded shrimp +7 | Seafood / Left out: crab.
chicken, nuggets no go | Chicken, Chicken breasts, Chicken thighs, Chicken wings +3 | Chicken / Left out: nuggets.
chicken, nuggets not good | Chicken, Chicken breasts, Chicken thighs, Chicken wings +3 | Chicken / Left out: nuggets.
eggs y bacon y ham n | Eggs, Liquid eggs, Sliced bacon | Eggs and bacon / Left out: ham.
~~cod~~ halibut | Halibut steaks | Halibut / Left out: cod.
halibut from now on, cod is over | Halibut steaks | Halibut / Left out: cod.
Fresh eggs only | Eggs | Eggs
fresh eggs | Eggs | Eggs
eggs and bacon, ham we have | Eggs, Liquid eggs, Sliced bacon | Eggs and bacon / Left out: ham.
chicken leg qtrs | Chicken quarters | Chicken quarters
leg qtrs | Chicken quarters | Chicken quarters
leg quarters | Chicken quarters | Chicken quarters
you got ribeye or no | Beef ribeye | Beef ribeye
Ribeye or no | Beef ribeye | Beef ribeye
is there no more milk? | Milk, Chocolate milk, Dry milk | 3 items in past orders
don't forget the eggs | Eggs, Liquid eggs | 2 items
cod or if none pollock | Cod fillets, Pollock fillets | Cod and pollock
No shirmp, cod pls | Cod fillets | Cod / Left out: shrimp.
skip cod this wk. halibut 4 | Halibut steaks | Halibut / Left out: cod.
10 bacon 5 ham 0 sausage | Sliced bacon, Ham | Bacon and ham / Left out: sausage.
eggs10 bacon5 | Eggs, Liquid eggs, Sliced bacon | Eggs and bacon
5 cases eggs. We are overstocked on sausage. | Eggs, Liquid eggs | Eggs / Left out: sausage.
need 3 cs bacon, 5 cases eggs. We are overstocked on sausage. | Sliced bacon, Eggs, Liquid eggs | Bacon and eggs / Left out: sausage.
crab legs vs shrimp | Crab legs, Shrimp, Breaded shrimp | Crab legs and shrimp
chicken (nuggets are a pass) | Chicken, Chicken breasts, Chicken thighs, Chicken wings +3 | Chicken / Left out: nuggets.
5cs chicken thighs, 2cs bacon, 30dz eggs, no shrimp | Chicken thighs, Sliced bacon, Eggs, Liquid eggs | Chicken thighs, bacon and eggs / Left out: shrimp.
tyson | nothing | Our past orders don’t list brands. Ask us about Tyson.
tyson chicken | Chicken, Chicken breasts, Chicken thighs, Chicken wings +4 | These come closest.
no steak or ribs, need tyson wings | Chicken wings | Chicken wings come closest. / Left out: steak and ribs.
why no eggs | Eggs, Liquid eggs | 2 items in past orders
5 lb ground beef no shrimp | Ground beef | Ground beef / Left out: shrimp.
milk, no eggs, bacon 2 cs, chicken thighs 4cs | Milk, Chocolate milk, Dry milk, Sliced bacon, Chicken thighs | Milk, bacon and chicken thighs / Left out: eggs.
2 cs waffles, 5 cs chicken thighs, 2 cs bacon, eggs | Waffles, Chicken thighs, Sliced bacon, Eggs, Liquid eggs | Waffles, chicken thighs, bacon and eggs
wings but not tyson | Chicken wings | Chicken wings come closest.
wings, eggs, milk, rice, bacon, ham, shrimp | Chicken wings, Eggs, Liquid eggs, Milk +7 | All 7 foods you named
no chicken (or nuggets), rice | nothing | We may have read that wrong, so we haven’t guessed.
do you have eggs and milk | Eggs, Liquid eggs, Milk, Chocolate milk, Dry milk | Eggs and milk
2 cs beef no frozen, 3 cs waffles | Waffles | Waffles
2 cs rice, no eggs, milk | Rice, Milk, Chocolate milk, Dry milk | Rice and milk / Left out: eggs.
beef and chicken, no frozen | nothing | All the beef and chicken we list are in our Frozen hold.
beef and rice, no frozen | Rice | Rice
beef chilled only | nothing | All the beef we list is in our Frozen hold.
beef frozen only | Beef rib, Beef loin, Beef ribeye, Beef top round +14 | Beef
beef no frozen | nothing | All the beef we list is in our Frozen hold.
beef not frozen | nothing | All the beef we list is in our Frozen hold.
beef rib, no shrimp or eggs | Beef rib | Beef rib / Left out: shrimp and eggs.
beef rib, no shrimp, eggs | Beef rib, Eggs, Liquid eggs | Beef rib and eggs / Left out: shrimp.
beef rib, no shrimp, eggs please | Beef rib, Eggs, Liquid eggs | Beef rib and eggs / Left out: shrimp.
beef that isn't frozen | nothing | All the beef we list is in our Frozen hold.
beef, nothing frozen | nothing | All the beef we list is in our Frozen hold.
bread no frozen | nothing | The dinner rolls we list are in our Frozen hold.
breakfast no frozen | Cereal, Eggs | Cereal and eggs come closest.
cheese not frozen | Cheese, Cream cheese | Cheese
chicken frozen or chilled | Chicken, Chicken breasts, Chicken thighs, Chicken wings +4 | 8 items
chicken no freezer burn please | Chicken, Chicken breasts, Chicken thighs, Chicken wings +4 | 8 items
chicken no frozen | nothing | All the chicken we list is in our Frozen hold.
chicken not frozen | nothing | All the chicken we list is in our Frozen hold.
chicken not frozen or chilled | nothing | All the chicken we list is in our Frozen hold.
chicken not frozen yet | Chicken, Chicken breasts, Chicken thighs, Chicken wings +4 | 8 items
chicken not frozen, call me friday | nothing | All the chicken we list is in our Frozen hold.
chicken, no freezer burn | Chicken, Chicken breasts, Chicken thighs, Chicken wings +4 | 8 items
desserts no frozen | Cookies, Candy | Cookies and candy come closest.
eggs no frozen | Eggs | Eggs
eggs, no milk, no ham, bacon | Eggs, Liquid eggs, Sliced bacon | Eggs and bacon / Left out: milk and ham.
fish no frozen, 2 cs rice | Light tuna, Rice | Fish and rice
fresh beef, not frozen | nothing | All the beef we list is in our Frozen hold.
frozen beef | Beef ribeye, Beef top round, Ground beef, Striploin steaks +8 | 12 items
fruit no chilled | Canned pineapple, Raisins | Canned pineapple and raisins come closest.
is your beef not frozen? | nothing | All the beef we list is in our Frozen hold.
meat no frozen | Ham | Ham comes closest.
milk no dry | Milk, Chocolate milk | Milk and chocolate milk come closest. / Left out: dry milk.
milk not chilled | Dry milk | Milk
need 5 cs beef (not frozen) and 2 cs eggs | Eggs, Liquid eggs | Eggs
no dry goods | nothing | We can’t tell from here. Ask us.
no frozen | nothing | We can’t tell from here. Ask us.
no frozen beef | nothing | We’ve left out frozen beef. Ask us what else is in.
no frozen beef, need eggs | Eggs, Liquid eggs | Eggs / Left out: frozen beef.
no frozen foods | nothing | We can’t tell from here. Ask us.
no refrigerated items, just rice and eggs | Rice, Liquid eggs | Rice and eggs
nothing frozen please | nothing | We can’t tell from here. Ask us.
pastries no frozen | nothing | All the pastries we list are in our Frozen hold.
pork butt, no beef, chicken wings | Pork loin, Pork spareribs, Diced pork, Pork chops, Chicken wings | These come closest. / Left out: beef.
pork loin, no beef, chicken wings | Pork loin, Chicken wings | Pork loin and chicken wings / Left out: beef.
ribs, no bacon, 2 cs shrimp and eggs | Beef rib, Beef short ribs, Pork spareribs, Shrimp +3 | Ribs, shrimp and eggs / Left out: bacon.
ribs, no bacon, also shrimp and eggs | Beef rib, Beef short ribs, Pork spareribs, Shrimp +3 | Ribs, shrimp and eggs / Left out: bacon.
ribs, no bacon, plus shrimp | Beef rib, Beef short ribs, Pork spareribs, Shrimp, Breaded shrimp | Ribs and shrimp / Left out: bacon.
ribs, no bacon, shrimp and eggs | Beef rib, Beef short ribs, Pork spareribs | Ribs / Left out: bacon.
ribs, no bacon, shrimp or eggs | Beef rib, Beef short ribs, Pork spareribs | Ribs / Left out: bacon, shrimp and eggs.
ribs, no bacon, shrimp, eggs | Beef rib, Beef short ribs, Pork spareribs | Ribs / Left out: bacon.
rice, no eggs, milk | Rice, Milk, Chocolate milk, Dry milk | Rice and milk / Left out: eggs.
seafood not chilled | Shrimp, Lobster tails, Crab legs, Cod fillets +8 | Seafood
snacks no dry | nothing | All the snacks we list are in our Dry hold.
unfrozen chicken | nothing | We may have read that wrong, so we haven’t guessed.
vegetables no chilled | Green beans, Okra | Green beans and okra come closest.
what do you have, no frozen | nothing | Here’s our list from past orders.
`;
/** And the line under it. */
const NO_PAPER = "Paper products aren’t listed in these orders. Ask us what we carry.";
const ASK_PC = "So ask whether they’re cooked before you serve them.";
const AND_PC = "Our orders list chicken nuggets as P/C, so ask whether they’re cooked before you serve them.";
const ALSO = [
  ["do you have Impossible beef or Marufuku eggs?", "Our past orders don’t list brands. Ask us about Impossible and Marufuku.", undefined],
  ["Impossible beef and eggs", "Your question goes as you typed it.", "Also in your question: Impossible beef."],
  ["Do you have beef ribeye and lobster tails in stock this week?", "They’re in our past orders. Ask what’s in this week.", undefined],
  // Whatever the heading is about, the rest of what they typed is still answered.
  ["chicken nuggets, paper plates", "Your question goes as you typed it.", NO_PAPER],
  ["cooked chicken nuggets, paper plates", ASK_PC, NO_PAPER],
  ["cooked chicken nuggets and duck", ASK_PC, "Also in your question: duck."],
  ["tyson cooked chicken nuggets", "Our past orders don’t list brands. Ask us about Tyson.", AND_PC],
  ["cooked chicken nuggets, what are your hours", undefined, AND_PC],
  ["cooked chicken nuggets, no shrimp, paper plates", "Left out: shrimp. Your question goes as you typed it.", `${NO_PAPER} ${AND_PC}`],
  ["bacon, no shrimp, paper plates", "Left out: shrimp. Your question goes as you typed it.", NO_PAPER],
  ["bacon, no shrimp, no paper plates", "Left out: shrimp and paper plates.", undefined],
  ["Need chicken breast and some glorpz for Tuesday", "Your question goes as you typed it.", "We weren’t sure about “glorpz”."],
];
/** Every row's hold is something it prints: a kind of food and a "no" to a hold never shows a row from it, and a row elsewhere still shows. */
function holdsRuledOut() {
  const kinds = [...FOODS.filter((food) => food.hold !== "paper").map((food) => food.name.toLowerCase()), "beef", "pork", "chicken", "seafood", "fish", "meat", "vegetables", "fruit", "desserts", "bread", "snacks", "dairy", "steak", "breakfast"];
  for (const kind of new Set(kinds))
    for (const [hold, say] of [["frozen", "no frozen"], ["frozen", ", not frozen please"], ["chilled", "no chilled"], ["dry", "no dry goods"]]) {
      const typed = `${kind}${say.startsWith(",") ? "" : " "}${say}`;
      checked += 1;
      const found = find(typed);
      const { heading } = sayFound(found);
      const shown = [...found.foods, ...(found.all ?? []), ...(found.guess?.foods ?? [])];
      const wrong = rules(typed, found);
      if (shown.some((food) => food.hold === hold)) wrong.push(`shows ${shown.find((food) => food.hold === hold).name}`);
      if (shown.length === 0 && find(kind).foods.some((food) => food.hold !== hold)) wrong.push(`lists nothing: ${heading}`);
      if (shown.length === 0 && !heading.includes(`in our ${hold[0].toUpperCase()}${hold.slice(1)} hold`)) wrong.push(`headed “${heading}”`);
      miss(typed, wrong);
    }
}
/** How a food is prepared is a fact about it too. Said any way, with a slip or without, no row shows that only came that way, and one that didn't is still there. */
const PREPARED = ["breaded", "cooked", "raw", "smoked", "boneless", "bone-in", "sliced", "diced", "canned"];
const PREPARED_SAID = [(food, how) => `${food}, no ${how} ${food}`, (food, how) => `${food}, no ${how} cuts`, (food, how) => `${food} no ${how} ones`, (food, how) => `${food}, nothing ${how}`];
const SLIPPED = { breaded: "braded", cooked: "cookd", smoked: "smokd", boneless: "bonless", sliced: "slced", canned: "canend" };
const cameAs = (food, how) => (food.says ?? "").split(";").every((line) => new RegExp(`(?<![\\w-])${how.replace("-", "[- ]")}(?![\\w-])`, "i").test(`${food.name} ${line}`)) || (how === "bone-in" && /T-bone|spareribs/.test(food.name));
/** Words said to be left out that are also in a name on the page, or in what they asked for. */
const wronglyLeft = (found, wanted = []) => {
  const { heading, line = "" } = sayFound(found);
  const names = (/^Left out: ([^.]+)\./.exec(line) ?? /^We’ve left out ([^.]+)\./.exec(heading))?.[1]?.split(/, | and (?!sour\b)/) ?? [];
  const isIn = (one, other) => plainly(one).split(" ").every((word) => plainly(other).split(" ").includes(word));
  return names.filter((name) => found.foods.some((food) => isIn(name, food.name)) || wanted.some((one) => isIn(name, one)));
};
function preparedOut() {
  const kinds = ["chicken", "turkey", "beef", "steak", "pork", "ham", "bacon", "fish", "shrimp", "beans", "chicken wings", "chicken nuggets", "pineapple", "chicken breasts", "beef patties"];
  for (const kind of kinds)
    for (const how of PREPARED)
      for (const [i, say] of [...PREPARED_SAID, ...(SLIPPED[how] ? [(food) => `${food}, no ${SLIPPED[how]} cuts`] : [])].entries()) {
        const typed = say(kind, how);
        checked += 1;
        const found = find(typed);
        const shown = [...found.foods, ...(found.all ?? []), ...(found.guess?.foods ?? [])];
        const bad = shown.filter((food) => cameAs(food, how));
        const { heading } = sayFound(found);
        const left = i === 0 && heading.startsWith("We’ve") ? [] : wronglyLeft(found, [kind]);
        miss(typed, [...rules(typed, found), bad.length > 0 && `shows ${bad.map((food) => food.name).join(", ")}`, shown.length === 0 && find(kind).foods.some((food) => !cameAs(food, how)) && `lists nothing: ${heading}`, left.length > 0 && `says ${left.join(", ")} left out`].filter(Boolean));
      }
  for (const food of FOODS.filter((one) => one.hold !== "paper")) {
    const name = food.name.toLowerCase();
    for (const typed of [`no ${name}, just ${name}`, `${name}, no ${name.split(" ")[0]}`, `No 10 lb bags of ${name}, 25 lb only`]) {
      checked += 1;
      const found = find(typed);
      const left = wronglyLeft(found, [name]);
      miss(typed, [...rules(typed, found), left.length > 0 && `says ${left.join(", ")} left out`].filter(Boolean));
    }
  }
}
/** What the page names as wanted: every line, button and suggestion but "Left out". Nothing in it may also be said to be left out, or be off the order. */
function saysBoth(found) {
  const { heading, line = "", also = "" } = sayFound(found);
  const all = [heading, line, also].join(" ");
  const names = [...all.matchAll(/(?:Left|We’ve left|We left) out:? ([^.]+?)(?: by name)?\./g)].flatMap(([, list]) => list.split(/, | and (?!sour\b)/));
  const wanted = [all.replace(/(?:Left|We’ve left|We left) out:? [^.]+\./g, ""), ...found.foods.map((food) => food.name), found.either?.names ?? ""].map((one) => ` ${plainly(one)} `);
  return names.filter((name) => wanted.some((one) => one.includes(` ${plainly(name)} `)));
}
/** "Get Y instead" always turns X down, and asks about the amount they gave last. [typed, X, foods, line] */
const INSTEAD = [
  ["2 cases wings, get thighs instead", "Chicken wings", "Chicken thighs", "Two cases of thighs instead?"],
  ["2 cases cod, get salmon instead", "Cod fillets", "Salmon fillets", "Two cases of salmon instead?"],
  ["2 cases wings, make it thighs instead", "Chicken wings", "Chicken thighs", "Two cases of thighs instead?"],
  ["3 cs bacon, send ham instead", "Sliced bacon", "Ham", "Three cases of ham instead?"],
  ["2 bags rice, want flour instead", "Rice", "Flour", "Two bags of flour instead?"],
  ["2 cases wings. Can we get thighs instead?", "Chicken wings", "Chicken thighs", "Two cases of thighs instead?"],
  ["2 cs shrimp, get tofu instead", "Shrimp", "", "Two cases of tofu instead?"],
  ["wings, get thighs instead", "Chicken wings", "Chicken thighs", "Left out: wings."],
  ["2 cases chicken wings, scratch the wings, get a case of thighs instead", "Chicken wings", "Chicken thighs", "One case of thighs instead?"],
  ["2 cases wings, get a case of thighs instead", "Chicken wings", "Chicken thighs", "One case of thighs instead?"],
  ["2 cases wings, get 5 cases of thighs instead", "Chicken wings", "Chicken thighs", "Five cases of thighs instead?"],
  ["2 cs cod, make it one case salmon instead", "Cod fillets", "Salmon fillets", "One case of salmon instead?"],
  ["2 bags rice, send 4 bags flour instead", "Rice", "Flour", "Four bags of flour instead?"],
  ["2 cs bacon, want 10 lb of ham instead", "Sliced bacon", "Ham", "10 lb of ham instead?"],
];
const [TEN, TEN_FLOUR] = ["Ask us about 25 lb bags of rice.", "Ask us about 50 lb bags of flour."];
/** [typed, what it asks about the pack, what's left out] */
const PACKS_SAID = [
  ...["No 10-pound bags of rice, 25-pound only", "no 10 pound bags of rice, 25 pounds only", "no 10-lb bags of rice, 25-lb only", "no 10 lbs bags of rice, 25 lbs only", "no 10# bags of rice, 25# only", "no 10lb bags of rice, 25lb only"].map((typed) => [typed, TEN, undefined]),
  ["no 5-pound bags of flour, 50-pound only", TEN_FLOUR, undefined],
  ["No 10 lb bags of rice, 25 lb only. Actually no rice, just eggs", undefined, "rice"],
  ["No 10-pound bags of rice, 25-pound only. Actually no rice, just eggs", undefined, "rice"],
  ["no 5 lb bags of flour, 50 lb only, 2 cs eggs, no flour", undefined, "flour"],
  ["no 5 lb bags of flour, 50 lb only. Cancel the flour, just milk", undefined, "flour"],
  ["No 10 lb bags of rice, 25 lb only. Skip the rice, send eggs", undefined, "rice"],
  ["No 10 lb bags of rice, 25 lb only. Get eggs instead", undefined, "rice"],
];
/** [typed, the one thing left out, still there, gone] */
const ONE_NAME_OUT = [
  ["Chicken, no breaded chicken wings", "breaded chicken wings", "Chicken tenderloins, Chicken nuggets", "Chicken wings"],
  ["chicken, no cooked chicken wings", "cooked chicken wings", "Chicken tenderloins", "Chicken wings"],
  ["chicken no breaded chicken nuggets", "breaded chicken nuggets", "Chicken tenderloins, Chicken wings", "Chicken nuggets"],
  ["chicken, no raw chicken breasts", "raw chicken breasts", "Chicken wings", "Chicken breasts"],
  ["chicken, no boneless chicken thighs", "boneless chicken thighs", "Chicken wings", "Chicken thighs"],
  ["fish, no breaded fish portions", "breaded fish portions", "Cod fillets", "Breaded fish portions"],
];
function changedMinds() {
  const row = (typed, wrong) => {
    checked += 1;
    const found = find(typed);
    const both = saysBoth(found);
    miss(typed, [...rules(typed, found), ...wrong(found, sayFound(found), found.foods.map((food) => food.name)), both.length > 0 && `says ${both.join(", ")} is wanted and left out`].filter(Boolean));
  };
  for (const [typed, gone, foods, line] of INSTEAD)
    row(typed, (found, says, names) => [names.join(", ") !== foods && `lists ${names}`, says.line !== line && `says “${says.line}”`, !nettedDrop(FOODS.find((food) => food.name === gone), typed) && `opens ${gone} without asking`]);
  for (const [typed, pack, out] of PACKS_SAID) row(typed, (_, { line = "", also = "" }) => [pack ? line !== pack && `says “${line}”` : `${line}${also}`.includes("Ask us about") && `still says “${also}”`, out && !line.startsWith(`Left out: ${out}.`) && `says “${line}”`]);
  for (const [typed, out, stay, gone] of ONE_NAME_OUT) row(typed, (found, { line = "" }, names) => [found.out?.join() !== out && `left out ${found.out}`, !line.startsWith(`Left out: ${out}.`) && `says “${line}”`, !stay.split(", ").every((one) => names.includes(one)) && `lists ${names}`, names.includes(gone) && `shows ${gone}`]);
  for (const [typed] of EITHER) for (const want of [true, false]) {
    checked += 1;
    const both = saysBoth(settled(find(typed), want));
    miss(typed, both.length > 0 ? [`answered, says ${both.join(", ")} is wanted and left out`] : []);
  }
}
/** [typed, foods, heading, line] */
const PUT_PLAINLY = [
  ["No 10 lb bags of rice, 25 lb only", "Rice", "Rice", "Ask us about 25 lb bags of rice."],
  ["2 cases chicken wings, scratch the wings, get thighs instead", "Chicken thighs", "Chicken thighs", "Two cases of thighs instead?"],
  ["2 cases chicken wings, scratch the wings, get 3 cases thighs instead", "Chicken thighs", "Chicken thighs", "Three cases of thighs instead?"],
  ["Fish, no seafood", "", "Fish is seafood. Ask us, and say which you mean.", undefined],
  ["no seafood, just fish", "", "Fish is seafood. Ask us, and say which you mean.", undefined],
  ["chicken, no fancy cuts", "", CANT_TELL, undefined],
  ["pineapple, nothing canned", "", "Past orders list pineapple as canned. Ask us.", undefined],
];
function putPlainly() {
  for (const [typed, foods, heading, line] of PUT_PLAINLY) {
    checked += 1;
    const found = find(typed);
    const got = sayFound(found);
    miss(typed, [...rules(typed, found), found.foods.map((food) => food.name).join(", ") !== foods && `lists ${found.foods.map((food) => food.name)}`, got.heading !== heading && `headed “${got.heading}”`, got.line !== line && `says “${got.line}”`].filter(Boolean));
  }
  // The breaded wings are only marked P/C, so without the raw ones, or the cooked, there isn't one word for what's left.
  for (const [how, way] of [["breaded", "unbreaded"], ["cooked", undefined], ["raw", undefined]]) {
    checked += 1;
    const { ways } = find(`wings, no ${how}`);
    miss(`wings, no ${how}`, ways?.["chicken-wings"] === way ? [] : [`named ${ways?.["chicken-wings"]}`]);
  }
}
/** "Ribs, no bacon, shrimp and eggs": [typed, listed first, once they want it, once they don't]. */
const EITHER = [
  ["ribs, no bacon, shrimp and eggs", "shrimp and eggs", "Beef rib, Beef short ribs, Pork spareribs", "Shrimp, Breaded shrimp, Eggs, Liquid eggs"],
  ["2 cs rice, no eggs, milk, bacon", "milk and bacon", "Rice", "Milk, Chocolate milk, Dry milk, Sliced bacon"],
];
function askedOnce() {
  for (const [typed, names, first, more] of EITHER) {
    const [found, listed] = [find(typed), (one) => one.foods.map((food) => food.name).join(", ")];
    const [yes, no] = [settled(found, true), settled(found, false)];
    checked += 3;
    miss(typed, [...rules(typed, found), ...rules(typed, yes), ...rules(typed, no), found.either?.names !== names && `asks about ${found.either?.names}`, listed(found) !== first && `lists ${listed(found)}`, listed(yes) !== `${first}, ${more}` && `wanted, lists ${listed(yes)}`, listed(no) !== first && `not wanted, lists ${listed(no)}`].filter(Boolean));
  }
  for (const typed of ["ribs, no bacon, 2 cs shrimp and eggs", "ribs, no bacon, also shrimp and eggs", "ribs, no bacon, shrimp or eggs", "beef rib, no shrimp, eggs"]) {
    checked += 1;
    miss(typed, find(typed).either ? ["asks, when it's plain"] : []);
  }
}
/** Whatever they ask about cooking, a food marked P/C is never called cooked, raw or precooked. The page says what's printed, and their words go to Ask. */
const COOKING = ["X not cooked", "cooked X", "X, no cooked X", "raw X", "is the X cooked", "X precooked", "fully cooked X", "X, nothing raw", "2 cs cooked X, 1 cs bacon", "X uncooked", "partially cooked X", "are the X already cooked?"];
function markedPC() {
  for (const [id, called] of Object.entries(MARKED_PC)) {
    const food = FOODS.find((one) => one.id === id);
    if (!food || /cooked|raw/.test(id === "chicken-wings" ? food.says.split("; ").find((line) => /^breaded/.test(line)) : (food.says ?? ""))) miss(called, ["its orders say P/C, and the list says more"]);
    for (const say of COOKING) {
      const typed = say.replaceAll("X", called);
      checked += 1;
      const found = find(typed);
      const { heading, line = "", also = "" } = sayFound(found);
      const all = `${heading} ${line} ${also}`;
      miss(typed, [
        ...rules(typed, found),
        !found.foods.includes(food) && `lists ${found.foods.map((one) => one.name).join(", ") || "nothing"}`,
        found.kind === "match" && "calls it a match",
        !(/Our orders list [a-z ,]+ as P\/C/.test(all) && all.includes(called)) && `says “${all}”`,
        !/o ask whether (?:it’s|they’re) cooked before you serve (?:it|them)\./.test(all) && `doesn't say to ask: “${all}”`,
        /\b(?:pre|partially |fully |un)cooked|\braw\b|as cooked/i.test(all) && `claims “${all}”`,
        askFood(food, found).question !== typed && "loses their words",
      ].filter(Boolean));
    }
  }
}
function pinned() {
  for (const [typed, line, also] of ALSO) {
    checked += 1;
    const got = sayFound(find(typed));
    miss(typed, [...(got.line === line ? [] : [`says “${got.line}”`]), ...(got.also === also ? [] : [`adds “${got.also}”`])]);
  }
  for (const text of PINNED.trim().split("\n")) {
    const [typed, want, headed] = text.split(" | ");
    checked += 1;
    const found = find(typed);
    const names = found.foods.map((food) => food.name);
    const got = names.length > 6 ? `${names.slice(0, 4).join(", ")} +${names.length - 4}` : names.join(", ") || "nothing";
    miss(typed, [...rules(typed, found), ...(got === want ? [] : [`${got}, not ${want}`]), ...(onTop(found) === headed ? [] : [`headed “${onTop(found)}”`])]);
  }
}

/** Before the preview: a food they've turned down is asked about again even if they never touched the box, and one we list isn't. */
function lastLook() {
  for (const text of CASES.split("\n").filter((one) => one.includes("|") && !one.startsWith("# "))) {
    const [typed] = text.replaceAll("⏎", "\n").split("|").map((part) => part.trim());
    const found = find(typed);
    checked += 1;
    miss(typed, found.foods.filter((food) => isRefused(food, typed)).map((food) => `asks again about ${food.name}, which it lists`));
  }
  for (const [name, is] of OURS)
    for (const say of [...HOW_MUCH, "no X, rice please", "rice yes, X nope", "X no thanks, rice yes"]) {
      const typed = say.replace(/\bX\b/, name).replace(/\bY\b/, "salmon");
      checked += 1;
      miss(typed, FOODS.filter((food) => food.hold !== "paper" && is.test(food.name) && (name !== "pork" || /pork/i.test(food.name)) && !isRefused(food, typed)).map((food) => `opens ${food.name} without asking`));
    }
}

/** Sentences that aren't plain searches list nothing until the buyer asks to see it. Plain ones aren't held up. */
const NOT_PLAIN = ["the @ tasted like cardboard", "our landlord banned @ from the building", "@ got recalled didn't it", "I'm breaking up with @", "somebody else handles our @", "the walk-in is overflowing with @", "@ belongs in the trash", "please spare my customers the @", "we ate @ for a month straight, enough", "bury the @", "@ disagrees with my stomach", "our freezer won't fit any @", "scale back the @", "@ was a flop at the wedding", "I regret buying @", "veto on @", "mother in law is anti @", "drop everything called @", "whoever ordered @ made a mistake", "we outgrew @", "@ is the one thing I never want to see", "let @ rot", "sworn off @", "tired of seeing @ every monday", "@ expired last time you sent it", "the doctor told me to quit @", "retire the @", "@ scares my kids", "phase out @ by june", "don't even think about @", "@ upsets the baby", "we lost money on @", "my cook refuses to touch @", "nobody ordered @", "the @ can stay on the truck", "@ smells funny", "boycotting @", "unsubscribe me from @", "we swapped @ out months ago", "@ lost its spot on our menu", "we voted against @", "tell the driver @ stays in the van", "@ and I are not friends", "grandpa choked on @, never mind", "our lent menu bans @", "save @ for the other customers", "@ keeps getting thrown away here", "let's pretend @ doesn't exist", "nobody touched the @ at the party", "please forget I mentioned @", "@ is a waste of money", "the inspector flagged our @", "donate the @ somewhere", "enough with the @ already", "@ has worn out its welcome", "sub something for the @", "@ triggers my gout", "we'll survive without @", "nobody needs @ around here", "the last thing i need is @", "why would i want @", "i need @ like i need a hole in my head", "you keep trying to sell me @", "i need @ gone by friday", "send @ to somebody else", "if i wanted @ i'd say so", "i want @ out of my kitchen", "do you have to send @ every time", "we need rice, the @ has to go", "i thought i wanted @ but no", "need less @ on the truck", "want @? not me", "send the @ back", "you sell @ that tastes like rubber", "i need you to stop with the @", "order of @ was a disaster", "@? we've moved on", "need @ like yesterday's trash", "can you get @ off my invoice", "we need a break from @", "give @ a rest"];
const PLAIN = ["could I get twenty pounds of chicken thighs by thursday", "hello do you supply bacon to small cafes", "looking for cheapest price on eggs per case", "we have a food truck in dededo and need ground beef weekly", "how many eggs come in a case", "do you guys carry halibut or salmon steaks", "need lobster tails for a wedding of 150", "rice 50lb bag price", "pork spareribs for a fiesta saturday", "want to order 4 cases of french fries", "what kind of cheese do you have", "is your shrimp peeled and deveined", "milk for our school cafeteria", "got any crab legs this month", "quote please: 10 cs butter, 5 cs cream cheese", "send me a price for whole turkey", "i run a bakery and need flour and sugar in bulk", "do you have beef short ribs sliced thin for korean bbq", "our hotel buffet needs waffles and syrup", "chicken nuggets for kids party", "canned corn", "50 cases of energy drinks for a gym", "where can i buy cod fillets in tamuning", "interested in opening an account and ordering yogurt", "corned beef for hash", "do you have potatoes today", "i need tortillas for taco tuesday", "ketchup and mustard packets for a snack bar", "ice cream and cookies", "mom needs ham for easter", "pasta, tomato sauce and cheese for 200 people", "beef patties 6 oz for burgers", "jumbo shrimp for scampi", "who sells okra on guam", "coffee and creamer for the office", "frozen egg rolls 200 count", "peanut butter and jelly", "striploin steaks aged 21 days", "hey its sam from the beach grill, can u do 4 cs chicken wings for sat", "hafa adai! need ribeyes for my dads 70th birthday", "yo you got bacon rn", "can i swing by tomorrow and grab 2 boxes of shrimp", "hi mam good am, how much po ang manok per case", "my nephew's christening is on the 14th and i need about 80 lbs of pork spareribs", "sorry to bother you, any idea when you'll have lobster", "running a food stall at the night market, looking for hot dogs and corned beef", "could you let me know if eggs are cheaper by the pallet", "we do breakfast plates every morning so we need eggs, bacon and rice", "just checking on milk for the daycare", "hey boss do you have the big bags of rice", "need something for sunday brunch, maybe waffles and syrup", "our chef is asking about halibut steaks", "im new on island and opening a small cafe, need coffee and creamer", "what would 20 cases of french fries run me", "do you happen to carry catfish", "hoping to get 3 cs ground beef before the long weekend", "the church is feeding 300 this friday, need rice and chicken thighs", "good evening, do you guys have okra by any chance", "wondering if you have cream cheese for cheesecakes", "can you hook me up with some crab legs", "4 cs butter pls and thank u!!", "hello again, same as last month, 10 cases chicken quarters", "its for my sister's wedding in december, thinking lobster and ribeye", "do you still have those chicken nuggets", "quick one: price on turkey breast?", "we're a family restaurant in malesso, need cod fillets weekly", "gonna need more ketchup and mustard for the snack shack", "my boss wants to know if you sell peanut butter by the case", "hey, following up on the pork loin i asked about", "any chance of getting potatoes delivered to yigo", "looking to stock up on canned goods for typhoon season", "can i order online or do i text you, i need 5 cases of candy", "got a big softball tournament, need gatorade and granola bars", "please call me about beef patties when you get a chance", "how are your pork chops packed", "need egg rolls asap for a retirement party", "trying to feed 12 hungry teenagers, chicken tenderloins and fries", "would love some salmon for new years eve", "good morning maam, would like to ask if you have tilapia or cod", "hey its me again lol need 6 cs bacon", "can yall squeeze in an order of 3 cases eggs for monday", "our usual guy ran late this week so we need chicken breasts today", "throwing a luau, need pork loin for 80 ppl", "pls send me your best price for short ribs", "do i have to be a business to buy rice from you", "we're opening back up after renovations and need waffles", "planning my grandmas 90th, want crab legs and lobster", "is it possible to get half a case of yogurt", "random question do you carry flour tortillas", "u guys got corned beef hash or just corned beef", "i saw your truck in harmon, do you sell shrimp to regular people", "hiya, 2 bags sugar and 2 bags flour if you got it", "what do you recommend for a steak night", "just need a few cases of peanut butter for the food bank", "hey there, my team is playing sunday and we want hot dogs", "can you do cream cheese in the big blocks", "looking for the pork chops you sold my aunt", "do you deliver ice cream or just frozen meat", "need turkey for thanksgiving, around 20 lbs each", "hi, first time buyer here, wanna try your beef patties", "any specials on cereal", "my wife wants okra for gumbo", "hows the price on butter these days", "gimme 10 cases energy drinks", "heard you guys have good prices on lobster", "need muffins and pastries for a morning meeting", "ty! also add 1 case mustard", "whats up guys, we need 5 cases of chicken quarters by noon", "lol forgot to order, please send 2 cases bacon", "hi its sam, do you have corned beef in the small cans", "our delivery got messed up elsewhere so i need eggs asap", "hey bud can you do 3 cs shrimp for thursday", "i'd like to order some lobster for my anniversary dinner", "we just signed a lease in tamuning and need rice, flour and sugar", "do u sell halibut by the pound", "making chowder tonight, looking for cod", "what kind of pork chops do you carry", "our soccer team eats a ton of pasta, can you send 10 cases", "do you guys carry french toast for hotel breakfasts", "looking for beef short ribs, korean style if you know what i mean", "hey can i get a rough price on turkey breast", "the kids want chicken nuggets every single day haha so need 6 cases", "can i pay cash for 2 cases of butter", "need 4 cs yogurt and 2 cs milk for the preschool", "hello po, magkano po ang bigas", "is there a chance you have salmon", "pls add 3 cs potatoes to tuesdays truck", "wife says get more coffee, need 2 cases", "do you carry the good bacon, the thick kind", "i run the snack bar at the pool, need candy and chips", "do you have okra or anything like it", "need mustard packets, like the little ones", "got room for one more order? 2 cases ground beef", "im cooking for 60 marines, need pork spareribs", "can you check if you have catfish", "do you sell cookies already baked", "i wanna try the egg rolls", "please quote 20 cases of canned pineapple", "whos the best person to talk to about lobster", "need cereal for my campers", "do you have ham for sandwiches", "need 3 cases of ground beef for meatballs", "yo can i get a price on lobster", "hey auntie, do you have the big chocolate milk for the kids party", "looking for turkey roast for our employee dinner", "can u bring 2 cs rice and 1 cs sugar to the dock by 6am", "hey do yall do shrimp by the 5 lb box", "please send bacon, eggs and potatoes for our breakfast truck", "do you carry anything for tacos, like ground beef or tortillas", "how many cases of chicken wings can you do by saturday", "we're hosting a tailgate and need hot dogs", "hey its sam, i need to double my yogurt this week", "do you have peanut butter in single packs", "need striploin steaks cut 8 oz if possible", "hi there, whats the smallest order of crab legs you take", "4 cs coffee, same address as before", "can i add cream cheese to my order from this morning", "send me 6 cs energy drinks before the race", "my freezer is empty, need chicken thighs and pork chops", "hello! interested in okra, how is it packed", "need rice. how fast can you get here", "do you have beef patties for a school of 300", "whats good for a potluck, thinking egg rolls or french fries", "any lobster coming in before valentines", "would like 10 lbs butter if thats ok", "do you have halibut, asking for a customer", "need candy for the parade throw", "hey chief, need corned beef by the case", "ok im ready to order, 5 cs chicken 2 cs shrimp", "do you have beef top round for roast beef sandwiches"];
/** The same behind and in front of an order for rice. The rice can show, and what they turned down can't. */
function besideRice() {
  for (const say of NOT_PLAIN)
    for (const [name, is] of OURS.slice(0, 4))
      for (const typed of ["2 cases rice, X", "2 cases rice\nX", "X, 2 cases rice", "X\n2 cases rice", "X. Need 2 cases rice."].map((one) => one.replace("X", say.replace("@", name)))) {
        checked += 1;
        const found = find(typed);
        const there = [...found.foods, ...(found.guess?.foods ?? [])].filter((food) => is.test(food.name));
        miss(typed, [...rules(typed, found), ...there.map((food) => `shows ${food.name}`)]);
      }
}

/** "No beef, just ground beef": what's after "just" is all that shows, though it's a kind of what they turned down, with rice on either side or not. */
const KINDS_OF = {
  beef: ["ground beef", "steak", "ribeye", "beef brisket", "beef short ribs", "beef patties", "corned beef", "t-bone steaks"],
  chicken: ["wings", "chicken thighs", "chicken nuggets", "chicken breasts"],
  turkey: ["turkey breast", "whole turkey"],
  pork: ["pork chops", "bacon", "ham", "pork sausage"],
  shrimp: ["breaded shrimp"],
  fish: ["cod", "salmon", "catfish"],
  seafood: ["lobster", "crab legs", "shrimp"],
  eggs: ["egg rolls"],
  cheese: ["cream cheese"],
  milk: ["chocolate milk", "dry milk"],
};
function justThat() {
  for (const [no, kinds] of Object.entries(KINDS_OF))
    for (const kind of kinds)
      for (const say of ["no X, just Y", "no X just Y", "no X, only Y", "no X. just Y please", "no X, Y only", "no X except Y", "don't need X, just Y", "no other X, just Y"])
        for (const order of ["@", "2 cases rice, @", "@, 2 cases rice", "@\n2 cases rice", "2 cases rice\n@", "@. 2 cases rice"]) {
          if (say.includes("except") && order === "@, 2 cases rice") continue;
          const typed = order.replace("@", say.replace("X", no).replace("Y", kind));
          checked += 1;
          const found = find(typed);
          const want = [...find(kind).foods.map((food) => food.name), ...(order === "@" ? [] : ["Rice"])].sort().join(", ");
          const got = found.foods.map((food) => food.name).sort().join(", ");
          const wrong = rules(typed, found);
          if (got !== want) wrong.push(`${got || "nothing"}, not ${want}`);
          if (new RegExp(`eft out:? ${no}\\b`).test(onTop(found))) wrong.push(`headed “${sayFound(found).heading}”`);
          for (const food of found.foods) if (isDropped(food, typed)) wrong.push(`asks again about ${food.name}`);
          const other = FOODS.find((food) => food.name === { beef: "Beef rib", chicken: "Eight-cut chicken", pork: "Pork loin", fish: "Haddock" }[no]);
          if (other && !isDropped(other, typed)) wrong.push(`opens ${other.name} without asking`);
          miss(typed, wrong);
        }
}

/** A shrimp boil is something they're having. The food in its name shows when they ask for it, or for nothing else. */
const PARTIES = ["we have a X coming up, need Y", "X this weekend, need Y", "X saturday need 3 cases Y", "doing a X, can we get Y", "2 cases Y for our X", "planning our annual X next month, looking for Y"];
function parties() {
  for (const what of ["shrimp boil", "crab boil", "seafood boil", "fish fry", "pig roast", "steak cookout", "chicken bbq", "beef bbq", "turkey roast", "fish bake", "crab feast", "lobster feast"])
    for (const say of PARTIES)
      for (const [need, is] of [["rice", /^Rice$/], ["potatoes", /^Potatoes$/], ["shrimp", /shrimp/i], ["crab legs", /^Crab legs$/], ["cod", /^Cod/], ["ribeye", /ribeye/i]]) {
        // "Turkey roast saturday" is a roast they want by Saturday.
        if (what === "turkey roast" && say.startsWith("X")) continue;
        const typed = say.replace("X", what).replace("Y", need);
        checked += 1;
        const found = find(typed);
        const wrong = rules(typed, found);
        if (!found.foods.some((food) => is.test(food.name))) wrong.push(`no ${need}`);
        for (const food of found.foods) if (!is.test(food.name)) wrong.push(`shows ${food.name}`);
        miss(typed, wrong);
      }
  for (const [typed, is] of [["shrimp boil", /shrimp/i], ["crab boil this weekend", /crab/i], ["supplies for a fish fry", /cod/i], ["pork roast", /pork/i], ["turkey roast", /^Turkey roast$/], ["2 cases pot roast", /pot roast/i], ["3 cases beef roast for sunday", /pot roast/i], ["french fry", /fries/i]]) {
    checked += 1;
    miss(typed, [...rules(typed, find(typed)), ...(find(typed).foods.some((food) => is.test(food.name)) ? [] : ["nothing for it"])]);
  }
}

/** Two and three questions in one never go round in circles. And if the search breaks anyway, their words are safe and they can still ask. */
function net() {
  const asks = ["you're open sunday", "we can pick up butter", "you deliver to Saipan", "there's any shrimp", "the warehouse has parking", "it's sugar\u2013free candy", "eggs come by the case"];
  const joins = [" or if ", " and if ", ", if not, ", " or whether ", " and do you know if ", " or "];
  for (const [i, one] of asks.entries())
    for (const [j, join] of joins.entries())
      for (const start of ["can you tell me if ", "do you know if ", "wondering whether ", "if "])
        for (const typed of [`${start}${one}${join}${asks[(i + j + 1) % asks.length]}`, `${start}${one}${join}${asks[(i + j + 1) % asks.length]}${joins[(j + 1) % joins.length]}${asks[(i + j + 3) % asks.length]}?`]) {
          checked += 1;
          miss(typed, rules(typed, find(typed)));
        }
  const { flatMap } = Array.prototype;
  for (const typed of ["2 cases bacon", "no shrimp, just rice", "can you tell me if you're open or if we can pick up butter", "  eggs\nand milk "]) {
    const wrong = [];
    Array.prototype.flatMap = () => {
      throw new RangeError("Maximum call stack size exceeded");
    };
    let found, dropped, refused, loud;
    try {
      found = netted(typed);
      [dropped, refused] = [nettedDrop(FOODS[0], typed), nettedRefusal(FOODS[0], typed)];
      try {
        find(typed);
      } catch {
        loud = true;
      }
    } catch (error) {
      wrong.push(`threw ${error.message}`);
    } finally {
      Array.prototype.flatMap = flatMap;
    }
    checked += 1;
    if (!loud) wrong.push("didn't break, so this proves nothing");
    if (found) wrong.push(...rules(typed, found), ...(found.foods.length > 0 ? ["lists something"] : []), ...(sayFound(found).heading === "We couldn’t match that wording. Ask us." ? [] : [`headed “${sayFound(found).heading}”`]));
    if (dropped || refused) wrong.push("asks about an item for no reason");
    miss(typed, wrong);
  }
}

/** The no comes after the name, one item in an order is crossed off, and ordinary orders aren't turned away. [typed, shown, never shown] */
const AFTERWARDS = [
  ["A is the one I don't want. B please.", "B", "A"],
  ["A I don't need. B please", "B", "A"],
  ["A isn't what I want. B please", "B", "A"],
  ["A and B are off the list. What else do you have?", "", "AB"],
  ["A and B are a no go, send 2 cs C", "C", "AB"],
  ["A & B didn't sell, C please", "C", "AB"],
  ["A, B and C are out", "", "ABC"],
  ["A and B are sold out here, send 2 cs", "AB", ""],
  ["A (skip), B, C", "BC", "A"],
  ["B, A (skip), C", "BC", "A"],
  ["A or B but not C", "AB", "C"],
  ["A + B - C", "", "C"],
  ["2 cs A, 1 cs B for our new place in Tumon. Opening Jan 15. Thanks! - Ben", "AB", ""],
  ["We don't have a wholesale account yet, need 5 cs A.", "A", "", true],
  ["u got A", "A", "", true],
  ["do yall have A", "A", "", true],
  ["can u send A", "A", "", true],
  ["make that 2 cs B only", "B", "A"],
];
/** A "no" beats a "yes", wherever it's said. The last column is one that can't show both. */
const NO_WINS = [
  ["A or B but no B", "A", "B"],
  ["A and B, scratch B", "A", "B"],
  ["A and B, drop the B", "A", "B"],
  ["scratch B. A and B", "", "B"],
  ["2 cs A, 3 cs B, 1 cs C, cancel the C", "AB", "C"],
  ["no thanks on A, B please", "B", "A"],
  ["not a fan of A. B 5 cases", "B", "A"],
  ["we're loaded with A so just the B", "", "A"],
  ["A and B, just the second one", "", "A"],
  ["A and B, only the first one please", "", "B"],
  ["Mosa's - 4 cs A, 2 cs B", "AB", ""],
  ["P.O. 4471 - 12 bx A, 6 bx B", "AB", ""],
  ["can you drop 5 cases A tomorrow", "A", ""],
  ["no A left, send 4", "A", ""],
  ["no A on the shelf, need 3 cases", "A", ""],
];
/** Who signed it and where it goes, amounts on either side, and a no typed any old way. */
const ORDERLY = [
  ["4 cs A, 2 cs B -Joe", "AB", ""],
  ["4 cs A, 2 cs B - Joe", "AB", ""],
  ["4 cs A, 2 cs B (Joe @ Proa)", "AB", ""],
  ["4 cs A, 2 cs B. Thanks! -Joe at Proa", "AB", ""],
  ["2 cs A, deliver to 123 Marine Corps Dr", "A", ""],
  ["cancel the A keep the B", "B", "A"],
  ["nix the A, double the B", "B", "A"],
  ["hold the A, double the B", "B", "A"],
  ["5 cs A; hold B", "A", "B"],
  ["A w/o B", "A", "B"],
  ["5 cs A (NOT B)", "A", "B"],
  ["2 cs A, no B, and 2 cs C", "AC", "B"],
  ["A 3 B 2 C 1", "ABC", ""],
  ["A 10 B 6", "AB", ""],
  ["A x3 B x2", "AB", ""],
  ["A qty 5, B qty 6", "AB", ""],
  ["A qty 4", "A", ""],
  ["A qty: 12", "A", ""],
  ["A quantity 4", "A", ""],
  ["A ea 5", "A", ""],
  ["A x5", "A", ""],
  ["2 boxes A", "A", ""],
  ["PO#4471 A 10", "A", ""],
  ["Hey, could you guys send over a couple cases of A to our restaurant tomorrow morning?", "A", ""],
  ["A or dragonfruit", "A", ""],
  ["A, no tofu", "A", ""],
  ["A, no kimchi", "A", ""],
  ["A but not the sticky ones", "A", ""],
];
/** One off the order and another on it, and the notes around an order. */
const ONE_FOR_ANOTHER = [
  ["A(no) B(yes)", "B", "A"],
  ["A: no B: yes", "B", "A"],
  ["A=no B=yes", "B", "A"],
  ["A no B yes", "B", "A"],
  ["A (yes) B (no)", "A", "B"],
  ["minus A: 2 cs B, 2 cs C", "BC", "A"],
  ["w/o A: B 2, C 2", "BC", "A"],
  ["minus A: 2 cs B", "B", "A"],
  ["2 cs A before Friday", "A", ""],
  ["2 cs A, call before delivery - ask for Joe", "A", ""],
  ["5 cs A. Invoice to Joe's Diner", "A", ""],
  ["im a private chef need 2 A", "A", ""],
  ["B instead of A", "B", "A"],
  ["instead of A, B", "B", "A"],
  ["instead of A can we get B", "B", "A"],
  ["swap A for B", "B", "A"],
  ["replace A with B", "B", "A"],
  ["no A, B instead", "B", "A"],
  ["A is too expensive, B instead", "B", "A"],
  ["don't swap A for B", "", "AB"],
  ["you sent B instead of A", "", "AB"],
  ["2 cs A, no substitutes", "A", ""],
  ["2 cs A, no substitutions", "A", ""],
  ["2 cs A, no alternatives", "A", ""],
  ["get rid of the A, add B", "B", "A"],
  ["A and B, get rid of the B", "A", "B"],
  ["circle k tamuning A 2 cs", "A", ""],
  ["A deliver to Pay-Less Maite", "A", ""],
  ["no dragonfruits just A and B", "AB", ""],
  ["no kimchi just A and B", "AB", ""],
  ["3 cs A for Friday. Call Mike.", "A", ""],
  ["3 cs A. Call Mike.", "A", ""],
  ["A and B, no lids", "AB", ""],
  ["A and B, no straws", "AB", ""],
  ["A and B, no napkins", "AB", ""],
  ["A and B, no bags", "AB", ""],
  ["A and B, no labels", "AB", ""],
  ["A and B, no ice", "AB", ""],
  ["we never use A. what B do you have", "B", "A"],
  ["A next week, B now", "B", "A"],
  ["need food for fiesta this weekend: A, B", "AB", ""],
  ["Unwanted: 2 cs A. Need 3 cs B", "B", "A"],
];
/** One thing in for another, whichever comes first, and questions about something they want. */
const IN_FOR = [
  ["swap B in for the A", "B", "A"],
  ["swap in B for A", "B", "A"],
  ["sub in B for A", "B", "A"],
  ["switch B in for A", "B", "A"],
  ["please swap 2 cs B in for the 3 cs A", "B", "A"],
  ["substitute A with B", "B", "A"],
  ["sub A with B", "B", "A"],
  ["substitute B for A", "B", "A"],
  ["sub B for A", "B", "A"],
  ["replace A with B", "B", "A"],
  ["not A but B", "B", "A"],
  ["2 cs A, scratch the A, get B instead", "B", "A"],
  ["already have A. looking for B", "B", "A"],
  ["A is a no this week, 3 cs B", "B", "A"],
  ["A not today, 2 cs B", "B", "A"],
  ["returning 2 cs A, need B", "B", "A"],
  ["got A, wanted B", "B", "A"],
  ["2 cs C, swap B in for the A please", "BC", "A"],
  ["why is there no A", "A", ""],
  ["how come no A", "A", ""],
  ["you have no A?", "A", ""],
  ["you don't have any A?", "A", ""],
  ["86 list: A, B", "", "AB"],
  ["86 list: dragonfruit, A", "", "A"],
  ["2 cs A, 3 cs B, no dragonfruit", "AB", ""],
  ["A, skip the kimchi", "A", ""],
  ["A please, don't be late", "A", ""],
  ["need sum A n B 4 da weekend", "AB", ""],
];
/** This time and last time, and what they'd take if the other is out. */
const THIS_TIME = [
  ["last time A, this time B", "B", "A"],
  ["last week 2 cs A, this week 3 cs B", "B", "A"],
  ["A last time, B this time", "B", "A"],
  ["besides A we also need B", "AB", ""],
  ["besides A we need B too", "AB", ""],
  ["do not include A with my B", "B", "A"],
  ["A if you have it, if not B", "AB", ""],
  ["B if no A", "AB", ""],
  ["the customers dont like A, send B", "B", "A"],
  ["nobody buys A, send B", "B", "A"],
  ["A exclude B", "A", "B"],
  ["2 cs A. no B", "A", "B"],
  ["I need A. Please leave out B and C", "A", "BC"],
  ["A. skip the B", "A", "B"],
  ["no A or B just C", "C", "AB"],
  ["cancel A. keep B", "B", "A"],
  ["A, no longer needed. 5 cs B", "B", "A"],
  ["A not needed. 5 cs B", "B", "A"],
  ["5 cs B. A later", "B", "A"],
  ["5 cs B, A next week", "B", "A"],
  ["we got A last week so this week only B", "B", "A"],
];
/** A "no" or an "only" in front of a list covers every line of it, and "each" gives every one of them the last word. */
const LISTED = `
no pork: ribs, chops, sausage | | pork, bacon, ham
no pork ribs, chops, sausage | | pork, bacon, ham
no beef: ribs, steaks, patties | | beef, steak
no breaded: shrimp, wings, fish | Shrimp | Breaded shrimp, Breaded fish portions
no breaded: shrimp, cod | Shrimp, Cod fillets | Breaded shrimp, Breaded fish portions
beef only: ribs, steaks | Beef ribeye | pork, chicken, turkey, salmon, halibut
beef only: patties, ribs | Beef patties, Beef rib | pork, chicken
pork only: ribs, chops | Pork spareribs, Pork chops | beef, chicken
chicken only: wings, thighs | Chicken wings, Chicken thighs | turkey, beef
chicken only: breasts, nuggets | Chicken breasts, Chicken nuggets | turkey, beef
turkey only: breast, roast | Turkey breast, Turkey roast | chicken, beef, pork
frozen only: shrimp, eggs | Shrimp |
can you quote a case each of chicken wings, thighs and breasts | Chicken wings, Chicken thighs, Chicken breasts | beef
can you quote a case each of chocolate and dry milk | Chocolate milk, Dry milk | beef
can you quote a case each of halibut, swiss and t-bone steaks | Halibut steaks, Swiss steak, T-bone steaks | pork
no 4 oz beef patties, just 3 oz | Beef patties | pork
no 16/20 shrimp, just 21/25 | Shrimp | beef
milk, not the ones with chocolate | Milk | Chocolate milk
shrimp, not the ones with breading | Shrimp | Breaded shrimp
steak, not the ones with a bone | Striploin steaks | T-bone steaks
all beef cept steak | Ground beef | steak
all the chicken but the wings | Chicken thighs | wings
chicken except nuggets | Chicken thighs | nuggets
cheese but not smelly | Cheese |
`;
function listed() {
  for (const line of LISTED.trim().split("\n")) {
    const [typed, shown, never = ""] = line.split("|").map((one) => one.trim());
    checked += 1;
    const found = find(typed);
    const wrong = rules(typed, found);
    const got = found.foods.map((food) => food.name);
    for (const one of shown.split(", ").filter(Boolean)) if (!got.includes(one)) wrong.push(`no ${one}`);
    for (const one of never.split(", ").filter(Boolean)) for (const name of [...got, ...(found.all ?? []).map((food) => food.name)]) if (name.toLowerCase().includes(one.toLowerCase())) wrong.push(`shows ${name}`);
    miss(typed, wrong);
  }
}
function precheck(rows = [...AFTERWARDS, ...NO_WINS, ...ORDERLY, ...ONE_FOR_ANOTHER, ...THIS_TIME, ...IN_FOR]) {
  const foods = FOODS.filter((food) => food.hold !== "paper");
  // Nothing we say has a cut-up piece of their words in it, or two marks in a row.
  const tidy = (typed, found) => {
    const { heading, line = "", also = "" } = sayFound(found);
    const wrong = rules(typed, found);
    const says = `${heading} ${line} ${also}`;
    if (/[?!.,;:]\s*[?!.,;:]/.test(says.replace(/ B\.V\./g, ""))) wrong.push(`two marks in a row: “${says}”`);
    const words = ` ${typed.toLowerCase().replace(/[^a-z0-9'’-]+/g, " ")} `;
    for (const one of [...(found.others ?? []), ...(found.unsure ?? [])]) if (!words.includes(` ${one.toLowerCase().replace(/[^a-z0-9'’-]+/g, " ").trim()} `)) wrong.push(`says “${one}”, which they didn't type`);
    return wrong;
  };
  foods.forEach((a, i) => {
    for (const step of [23, 58]) {
      const [b, c] = [foods[(i + step) % foods.length], foods[(i + step + 31) % foods.length]];
      const by = { A: a, B: b, C: c };
      for (const [say, shown, never, exact] of rows) {
        const typed = say.replace(/\b[ABC]\b/g, (one) => by[one].name.toLowerCase());
        checked += 1;
        const found = find(typed);
        // Nuts could be an allergy, and a sandwich could have them. That one is for a person.
        if (/^no .*peanut butter.* just sandwiches$/.test(typed) && found.foods.length === 0) continue;
        // Canned goods can hold any meat, so with one ruled out it's for a person too.
        if (shown.includes("A") && a.id === "canned" && ["Beef", "Pork", "Chicken and turkey", "Seafood"].includes(b.group) && found.foods.length === 0) continue;
        const wrong = tidy(typed, found);
        const there = [...found.foods, ...(found.guess?.foods ?? [])];
        for (const one of shown) if (!found.foods.includes(by[one])) wrong.push(`no ${by[one].name}`);
        for (const one of never) {
          if (there.includes(by[one])) wrong.push(`shows ${by[one].name}`);
          if (!/^(?:don't swap|you sent)/.test(say) && !isDropped(by[one], typed)) wrong.push(`opens ${by[one].name} without asking`);
        }
        // Our orders don't say which are sticky, so that one asks.
        for (const one of say.includes("sticky") ? "" : shown) if (!(say.includes("the B") && b.name.toLowerCase().includes(a.name.toLowerCase())) && !(say === "2 cs A. no B" && b.name.toLowerCase().includes(a.name.toLowerCase())) && isDropped(by[one], typed)) wrong.push(`asks again about ${by[one].name}`);
        // Everything they named is on the page, left out by name, or in "Also in your question". "Two cases of ham instead?" says it too.
        const says = Object.values(sayFound(found)).join(" ").toLowerCase();
        // With liquid eggs on the page, "we've left out eggs" would read wrong, so that one isn't said.
        const inside = (one) => never.includes(one) && found.foods.some((food) => food.name.toLowerCase().includes(by[one].name.toLowerCase()));
        if (found.foods.length > 0) for (const one of new Set(say.match(/\b[ABC]\b/g))) if (!inside(one) && !found.foods.includes(by[one]) && !says.includes(by[one].name.toLowerCase()) && !says.includes("left that out") && !found.swap) wrong.push(`${by[one].name} is gone without a word`);
        const { heading, also = "" } = sayFound(found);
        if (say.startsWith("2 cs A") && also.includes("Also in your question") && !(say.includes("no B, and 2 cs C") && c.name.toLowerCase().includes(b.name.toLowerCase()))) wrong.push(`says “${also}”`);
        if (exact) {
          const plainly = say.startsWith("We") ? `need 5 cs ${by.A.name.toLowerCase()}` : typed.replace(/^u |\bu\b|\byall\b/, (one) => one.replace(/u|yall/, "you"));
          if (heading !== sayFound(find(plainly)).heading) wrong.push(`headed “${heading}”, and “${plainly}” isn't`);
        }
        miss(typed, wrong);
      }
    }
  });
  // "Chicken wings and chicken nuggets, no nuggets"
  for (const a of foods)
    for (const b of foods) {
      const [kind, ...own] = b.name.toLowerCase().split(" ");
      if (a === b || own.length === 0 || a.name.toLowerCase() === kind || a.name.toLowerCase().split(" ")[0] !== kind || !/^(?:beef|chicken|pork|turkey|canned)$/.test(kind) || a.name.toLowerCase().includes(own.join(" "))) continue;
      for (const say of ["A and B, no OWN", "A and B, scratch the OWN", "no OWN. A and B", "2 cs A, 1 cs B, no OWN"]) {
        const typed = say.replace("OWN", own.join(" ")).replace("A", a.name.toLowerCase()).replace("B", b.name.toLowerCase());
        const found = find(typed);
        const wrong = tidy(typed, found);
        checked += 1;
        if (!found.foods.includes(a) && !say.startsWith("no")) wrong.push(`no ${a.name}`);
        if ([...found.foods, ...(found.all ?? []), ...(found.guess?.foods ?? [])].includes(b)) wrong.push(`shows ${b.name}`);
        miss(typed, wrong);
      }
    }
  for (const [kind, ones] of Object.entries(KINDS_OF))
    for (const one of ones)
      for (const say of ["X other than Y", "X besides Y", "any X but Y"]) {
        const typed = say.replace("X", kind).replace("Y", one);
        const [all, gone] = [find(kind).foods, find(one).foods];
        const found = find(typed);
        const wrong = tidy(typed, found);
        checked += 1;
        for (const food of found.foods) if (gone.includes(food)) wrong.push(`shows ${food.name}`);
        if (found.foods.length === 0 && all.some((food) => !gone.includes(food))) wrong.push(`shows nothing: ${sayFound(found).heading}`);
        miss(typed, wrong);
      }
  for (const place of ["Saipan", "Rota", "Tinian", "Palau", "Chuuk", "Pohnpei"])
    for (const say of ["do u deliver to @", "do you deliver to @?", "can yall ship 5 cs rice to @"]) {
      const typed = say.replace("@", place);
      const found = find(typed);
      checked += 1;
      miss(typed, [...tidy(typed, found), ...(found.kind === "question" && !found.answer ? [] : [`answered: ${sayFound(found).heading}`])]);
    }
}

function guesses() {
  for (const say of NOT_PLAIN)
    for (const [name] of OURS.slice(0, 6)) {
      const typed = say.replace("@", name);
      checked += 1;
      const found = find(typed);
      const { heading, line = "", also = "" } = sayFound(found);
      const wrong = rules(typed, found);
      const gone = OURS.find(([one]) => one === name)[1];
      // What was clear is shown, and what wasn't is named: "we need rice, the ham has to go".
      const clear = found.unsure && !found.foods.some((food) => gone.test(food.name));
      if ((found.foods.length > 0 && !clear) || (!clear && !LEFT_ALL.test(heading) && `${heading}${line}${also}`.toLowerCase().includes(name))) wrong.push(`shows ${found.foods.slice(0, 3).map((food) => food.name)} under “${heading} ${line} ${also}”`);
      if (found.guess && heading !== NOT_SURE) wrong.push(`headed “${heading}”`);
      if (found.guess) wrong.push(...rules(typed, found.guess));
      // Asked to show what we matched, the page still doesn't bring it back.
      if (found.guess?.foods.some((food) => OURS.find(([one]) => one === name)[1].test(food.name))) wrong.push("the button brings it back");
      miss(typed, wrong);
    }
  for (const typed of ["chicken 👎", "👎 chicken", "chicken なし", "chicken 無し", "chicken抜き", "鶏肉なし", "❌ chicken", "chicken ❌", "🚫 chicken", "chicken ×", "chicken 要らない", "chicken いらない", "chicken 苦手"]) {
    checked += 1;
    const found = find(typed);
    miss(typed, [...rules(typed, found), ...(found.foods.length > 0 ? ["shows chicken"] : [])]);
  }
  for (const typed of PLAIN) {
    checked += 1;
    const found = find(typed);
    miss(typed, [...rules(typed, found), ...(found.foods.length > 0 ? [] : [`held up: ${sayFound(found).heading}`])]);
  }
}

/** Crosses and ticks go with the food beside them, whichever side they're on. X never shows, and Y does. */
const TICKED = ["X ❌ Y ✅", "X 👎 Y 👍", "X ✖ Y ✔", "X 🚫, Y ✅", "❌ X ✅ Y", "👎 X 👍 Y", "✅ Y ❌ X", "Y ✅ X ❌", "👍 Y 👎 X", "Y, X ❌", "2 cs X ❌ 3 cs Y ✅", "X ❌\nY ✅", "❌ X\n✅ Y"];
const TICKED_ALONE = ["X ❌", "❌ X", "🚫 X", "X 👎", "X ✖️", "X🚫", "2 cases of X ❌"];
/** And these could be either, so neither shows and neither is said to be left out. */
const TICKED_EITHER = ["X Y ❌", "✅ ❌ X Y", "X ❌ Y", "X and Y ❌"];
function ticks() {
  const foods = FOODS.filter((food) => food.hold !== "paper");
  foods.forEach((food, i) => {
    const other = foods[(i + 37) % foods.length];
    const say = (one) => one.replace("X", food.name.toLowerCase()).replace("Y", other.name.toLowerCase());
    for (const [n, one] of [...TICKED, ...TICKED_ALONE, ...TICKED_EITHER].entries()) {
      const typed = say(one);
      const found = find(typed);
      const { heading } = sayFound(found);
      const wrong = rules(typed, found);
      const all = [...found.foods, ...(found.guess?.foods ?? [])];
      checked += 1;
      if (all.includes(food)) wrong.push(`shows ${food.name}`);
      if (/^\d/.test(heading) || heading === NOT_SURE) wrong.push(`headed “${heading}”`);
      if (n < TICKED.length && !["Peanut butter"].includes(food.name) && !found.foods.includes(other)) wrong.push(`no ${other.name}`);
      // "Canned goods haddock" reads as one thing, so both are out.
      if (n >= TICKED.length + TICKED_ALONE.length && food.id !== "canned" && other.id !== "canned" && (all.length > 0 || heading !== CANT_TELL)) wrong.push(`headed “${heading}”`);
      miss(typed, wrong);
    }
    // They tapped it, and then wrote about something else, or turned it down.
    const theirs = other.name.toLowerCase();
    const mine = food.name.toLowerCase();
    for (const [text, dropped] of [[`Just ${theirs}, please. No ${mine}.`, true], [`no ${mine}, just ${theirs}`, true], [`need 3 cases of ${theirs}`, false], [`Hi, this is Ana. Is ${mine} in this week? Need 4 cases.`, false], ["No heads please", false], ["no skin, no bones, no rush", false], [`actually, cancel the ${mine}`, true], [`${mine} ❌ ${theirs} ✅`, true], [`Is ${mine} in this week?`, false], [`need 3 cases of ${mine} by friday`, false], ["how many come in a case?", false], ["can you deliver on friday", false], [`${mine} and ${theirs}`, false]]) {
      checked += 1;
      if (isDropped(food, text) !== dropped) miss(`${food.name}, then “${text}”`, [dropped ? "goes along with it" : "asks for no reason"]);
    }
  });
}

/** "All" asks for the lot. */
function everything() {
  for (const kind of ["beef", "pork", "chicken", "turkey", "seafood", "fish", "cheese", "milk", "steak", "drinks"]) {
    const plain = find(kind).foods.map((food) => food.name).join();
    for (const say of ["all X", "all your X", "all the X", "every X", "all the X you have", "any X", "all types of X", "every kind of X"]) {
      const typed = say.replace("X", kind);
      checked += 1;
      const found = find(typed);
      const got = (found.all ?? found.foods).map((food) => food.name).join();
      miss(typed, [...rules(typed, found), ...(got === plain ? [] : [`${got.split(",").length} foods, not ${plain.split(",").length}`])]);
    }
  }
}

/** Someone looking around gets the whole list, and no question about one thing does. */
function browsing() {
  for (const typed of ["what do you sell", "what do you have?", "What do you guys carry", "menu", "catalog", "full list", "everything", "show me everything", "can i see your menu please", "product list", "what kinds of food do you have", "what flavors do you have", "what's available this week", "whats in stock", "whats fresh this week", "hi, what do you sell?"]) {
    checked += 1;
    const found = find(typed);
    miss(typed, [...rules(typed, found), ...(found.answer === "list" ? [] : [`${found.kind}, not the list`])]);
  }
  for (const typed of ["what do you have for bbq", "what cheese do you have", "price list", "everything but shrimp", "all beef", "menu for a wedding with lobster", "what do you have that's not breaded", "is everything halal"]) {
    checked += 1;
    miss(typed, [...rules(typed, find(typed)), ...(find(typed).answer === "list" ? ["shows the list"] : [])]);
  }
}

/** Characters nobody expects, and a very long order: every word still goes. */
function oddWords() {
  const order = Array.from({ length: 48 }, (_, i) => `${i + 2} cases ${["chicken", "rice", "tofu", "egg rolls", "milk", "crème brûlée"][i % 6]}`).join(", ") + ", no shrimp, gate code is by the blue door";
    const long = `${order}${" and ring twice".repeat(24)}`;
  // On lines of their own
  for (const [typed, want, gone] of [["no shrimp\nrice\n3 cases eggs", ["Rice", "Eggs"], "Shrimp"], ["rice\nno shrimp, bacon\nor milk\nham", ["Rice", "Ham"], "Milk"], ["2 cs chicken\n1 cs ham\nno lobster", ["Chicken", "Ham"], "Lobster tails"], ["milk\r\nno eggs\r\ncandy", ["Milk"], "Eggs"]]) {
    checked += 1;
    const names = find(typed).foods.map((food) => food.name);
    miss(typed.replace(/\s+/g, " / "), [...rules(typed, find(typed)), ...want.filter((name) => !names.includes(name)).map((name) => `${name} is missing`), ...(names.includes(gone) ? [`shows ${gone}`] : [])]);
  }
  if (long.length < 1200) miss("the long order", [`only ${long.length} characters`]);
  for (const typed of [long, "jalapeño & piña 🍍", "¿tiene camarón?", "chicken ½ case – “fresh”", "冷凍エビ 5箱", "shrimp\u00a0and\u00a0eggs", "<b>milk</b> & \"eggs\"", "100% juice @ $5/#10", "no🦐", "rice あります", "rice\n\nno shrimp\n3 cases eggs", "\\ milk \\n", "eggs\t2 cs\tmilk", "&amp; milk", "?q=milk&hold=dry", "%F0 milk", "null", "undefined", "0", "...", "!!!"]) {
    checked += 1;
    miss(typed.slice(0, 60), rules(typed, find(typed)));
  }
  if (find(long).foods.some((food) => /shrimp/i.test(food.name))) miss("the long order", ["shows shrimp"]);
}

/** Every food with something else said about it. Whatever it is, the message has to say it too. */
const LEFTOVERS = "for 300 people|without shells|every week|by Friday|and rice|contain peanuts|to Saipan|not frozen|no salt added|halal|6/#10|2%|80/20|at a lower price|next month|low sodium|from Australia|for my daughter’s party|instead of beef|10 cases".split("|");
function leftovers() {
  for (const { name, group } of FOODS.filter((one) => one.hold !== "paper"))
    for (const left of LEFTOVERS)
      for (const typed of [`${name.toLowerCase()} ${left}`, `do you have ${name.toLowerCase()} ${left}?`, `${left} ${name.toLowerCase()}`]) {
        // "And rice milk" isn't about milk, "without shells eggs" isn't English, and nobody wants T-bone steaks instead of beef.
        if (/^(?:and rice|without shells)/.test(typed) || (left.endsWith("beef") && (group === "Beef" || /beef/i.test(name)))) continue;
        checked += 1;
        const found = find(typed);
        const wrong = rules(typed, found);
        // An allergy, or something that isn't it at all, is no reason to offer the ordinary food.
        if (found.kind !== "need" && !found.foods.some((food) => food.name === name)) wrong.push(`${name} is missing`);
        miss(typed, wrong);
      }
}

/**
 * typed | kind | foods, first ones in order, "!" for one that mustn't be there | what the page says, or the hold it points to
 */
const CASES = `
# Names, and whole requests
shrimp | match | Shrimp
Do you have shrimp? | match | Shrimp
do you have any chicken wings in stock this week? | match | Chicken wings
10 cases of ground beef | match | Ground beef
rib eye | match | Beef ribeye
chick | start | Chicken
potatos | match | Potatoes
prawns | match | Shrimp
grond beef | match | Ground beef
steak | match | Beef ribeye
halal chicken | need | !Chicken
do you have 21/25 shrimp? | match | Shrimp
need 5 cases by Friday | question
manok | match | Chicken
delivery | question
peanut allergy | need
tortiyas | match | Tortillas
bacon | match | Sliced bacon
need eggs | match | Eggs
Do you have milk in stock? | match | Milk
pinaple can | match | Canned pineapple
rice by Friday | match | Rice
2 cases of bacon and 3 cases of rice | match | Sliced bacon
oxtail | closest | Stewing beef
kelaguen | dish | Chicken | Your question goes as you typed it. Possible ingredients from our 2007 to 2014 orders:
soap | supplies | | Our lists only cover food.
napkins | paper
i have a peanut allergy, are the cookies safe | need | !Cookies, !Peanut butter
do the cookies contain peanuts | need | Cookies, !Peanut butter
# The buyer's words reach the message unchanged
do you have 21/25 shrimp? | match | Shrimp
Do you have 80/20 ground beef | match | Ground beef
do you have 2% milk? | closest | Milk
Do you have 1/2 gallon milk? | match | Milk
do you have 6/#10 canned pineapple? | match | Canned pineapple
80/20 ground beef | match | Ground beef
ground beef 80/20 | match | Ground beef
shrimp 16/20 | match | Shrimp
lobster tails 6 oz | match | Lobster tails
10 cases of bacon | match | Sliced bacon
2% | closest | Milk
# Questions that aren't about finding a food go through word for word
do you deliver to Saipan | question
do you deliver to tamuning | question
where are you located | question
what are your hours | question
How do I open an account? | question
who handles pricing | question
who do i talk to about pricing for my hotel | question
is your beef USDA choice | question | Beef rib
Can I pick up butter today? | question | Butter
do you have a minimum order | question
minimum order | question
delivery | question
account | question
do you supply schools | question
what do you have | question
is there parking | question
where does your beef come from | question | Beef rib
# Needs aren't optional
halal | need
kosher | need
gluten free | need
vegan | need
vegetarian | need
dairy free | need
sugar free | need
plant based | need
pork free | need
organic chicken | need | Chicken
Do you carry halal chicken? | need | !Chicken
kosher beef | need | !Beef rib
low sodium bacon | need | Sliced bacon
unsalted butter | need | Butter
butter unsalted 1 lb | need | Butter
gluten-free waffles | need | !Waffles
peanut-free cookies | need | !Cookies
lactose-free milk | need | !Milk
lactose free milk | need | !Milk
gluten free pasta | need | !Pasta
non-dairy milk | need | !Milk
vegan burger | need | !Beef patties
fat free milk | match | Milk
low fat milk | match | Milk
# Whole questions still find the food
need frozen shrimp for a restaurant | match | Shrimp
looking for crab legs for hotel buffet | match | Crab legs
what beef cuts do you have | match | Beef rib, Beef loin
any bacon in stock this week | match | Sliced bacon
where can i buy rice wholesale | match | Rice
turkey for thanksgiving | match | Turkey breast, Turkey roast, Whole turkey
can I order milk and eggs | match | Milk
do you have paper towels and napkins | paper
do you sell rice in bulk | match | Rice
what frozen foods do you carry | match | Beef rib
meron ba kayong bigas | match | Rice
magkano ang manok | match | Chicken
we need 20 cases of ground beef 80/20 for a wedding | match | Ground beef
can you get me ribeye steaks by friday? | match | Beef ribeye
do you have soju | none
# Spelling and trade short forms
grond beef | match | Ground beef, !Beef rib
choice ribeye 12 up | match | Beef ribeye
ribeye lip on 0x1 | match | Beef ribeye
chicken breast 6oz ivp | match | Chicken breasts
chix | match | Chicken
ckn brst | match | Chicken breasts
bnls chicken thighs | match | Chicken thighs
b/s chicken breast | near | Chicken breasts
cream chese | match | Cream cheese
spagetti | closest | Pasta
potatos | match | Potatoes
beef tenderlion | match | Beef tenderloin
sasage | match | Pork sausage
srimp | match | Shrimp
shimp | match | Shrimp
bakon | match | Sliced bacon
cheeze | match | Cheese
yoghurt | match | Yogurt
lobstr | match | Lobster tails
sausge | match | Pork sausage
chick | start | Chicken, !Beef chuck
ribey | start | Beef ribeye
rib eye | match | Beef ribeye
# Once led to the wrong food
#10 can | match | Canned goods, !Candy
#10 can tomatoes | closest | Canned goods, !Produce
bbq ribs | closest | Pork spareribs, !Chicken
sandwich | match | Sandwiches, !Tortillas
titiyas | closest | Tortillas, !Beef fajita strips
chicken kelaguen | dish | Chicken, !Shrimp, !Beef top round
kelaguen | dish | Chicken
pan tosta | closest | Dinner rolls
25 lb bag | none
# One order has to say all of it
raw breaded chicken wings | near | Chicken wings
raw chicken wings | match | Chicken wings
breaded chicken wings | match | Chicken wings
cooked chicken quarters | near | Chicken quarters
cooked breaded shrimp | near | Breaded shrimp
cooked chicken nuggets | near | Chicken nuggets
cooked breaded fish portions | near | Breaded fish portions
cooked beef pot roast | near | Beef pot roast
chicken nuggets not cooked | closest | Chicken nuggets | So ask whether they’re cooked before you serve them.
cooked chicken wings | match | Chicken wings
cooked breaded chicken wings | near | Chicken wings
whole lobster | closest | Lobster tails
lobster | match | Lobster tails
frozen waffles | near | Waffles
smoked turkey | near | Turkey breast
chicken thighs bone in | near | Chicken thighs
# From the reviews
oxtail | closest | Stewing beef
snow crab | closest | Crab legs
mahimahi | closest | Salmon fillets
cigarettes | supplies
tinaktak | dish | Ground beef
hineksa' aga'ga' | closest | Rice
laggua | closest | Salmon fillets
mafute' | closest | Salmon fillets
bangus | closest | Salmon fillets
calrose | closest | Rice
lumpia | closest | Egg rolls
longanisa | closest | Pork sausage
drumsticks | closest | Eight-cut chicken
to-go boxes | paper
nitrile gloves | supplies
aluminum foil | supplies
# Once wrong
bass | closest | Salmon fillets, !Candy, !Granola bars
whole chicken | closest | Eight-cut chicken
peanuts | hold | !Peanut butter | dry
cream | hold | !Cream cheese | chilled
chocolate | closest | Candy, !Chocolate milk
maple syrup | closest | Imitation maple syrup
chili powder | hold | !Dry milk, !Canned chili | dry
eggnog | hold | !Pasta, !Eggs | chilled
frog legs | hold | !Crab legs | frozen
swiss miss | hold | !Swiss steak | dry
motor oil | supplies | !Salad oil
water chestnuts | hold | !Spring water | dry
wine | none | !Energy drinks
hineksa' aga'ga | closest | Rice
gamson | hold |  | frozen
donne' sali | closest | Produce
laguas | closest | Salmon fillets
mafuti | closest | Salmon fillets
red rice | closest | Rice
octopus | hold |  | frozen
spam | closest | Canned goods
prawns | match | Shrimp, Breaded shrimp
uhang | match | Shrimp
kelaguen | dish | Chicken
shoyu | hold |  | dry
NY strip | match | Striploin steaks
# Near misses, other names and things we don't have
hamachi | closest | Salmon fillets, !Ham
cola | closest | Carbonated drinks
case of eggs | match | Eggs, !Egg rolls
ahi tuna | closest | Salmon fillets, !Light tuna
apple sauce | match | Canned applesauce
applesauce | match | Canned applesauce
milk powder | match | Dry milk
dry milk | match | Dry milk
powdered milk | match | Dry milk
canned tuna | closest | Light tuna
tuna | match | Light tuna
chicken | match | Chicken, Chicken breasts
shrimp 16/20 | match | Shrimp
do you have shrimp? | match | Shrimp
finadene | dish | Produce
imitation crab | hold | !Crab legs
napkins | paper |  | paper
soap | supplies
espresso machine | supplies | !Coffee
truffle oil | hold | !Salad oil | dry
sesame oil | hold | !Salad oil | dry
do you carry soy sauce or oyster sauce? | hold | !Shrimp, !Lobster tails, !Crab legs | dry
soy or fish sauce | hold | !Cod fillets | dry
cream of shrimp | hold | !Shrimp | dry
cream of chicken soup | hold | !Chicken | dry
do you carry crab paste | hold | !Crab legs | dry
do you have chicken bouillon or beef broth? | hold | !Chicken, !Ground beef | dry
need beef or chicken broth | hold | !Chicken, !Ground beef | dry
turkey gravy | hold | !Whole turkey | dry
shrimp chips | hold | !Shrimp | dry
2 cs chicken bouillon, 1 cs eggs | closest | Eggs, !Chicken
2 cs shrimp and oyster sauce | closest | Shrimp, !Lobster tails
no oyster sauce, need shrimp | closest | Shrimp
beef soup bones | closest | Beef rib
omit bacon, need eggs and waffles | closest | Eggs, Liquid eggs, Waffles, !Sliced bacon
skip bacon, need eggs and waffles | closest | Eggs, Liquid eggs, Waffles, !Sliced bacon
hold bacon, need eggs and waffles | closest | Eggs, Liquid eggs, Waffles, !Sliced bacon
eggs and waffles, hold bacon | closest | Eggs, Liquid eggs, Waffles, !Sliced bacon
hold 2 cases bacon for friday | closest | Sliced bacon
hold bacon, need it friday | need
eggs waffles no bacon | closest | Eggs, Liquid eggs, Waffles
hold the cheese, need beef patties and dinner rolls | closest | Beef patties, Dinner rolls
ham and bean soup | hold | !Ham | dry
no bacon, need egg rolls | need | !Egg rolls
no milk, need waffles | need | !Waffles
no shell fish, want chicken and cod | closest | Chicken, !Shrimp, !Lobster tails, !Crab legs
no shell-fish, want chicken and cod | closest | Chicken, !Shrimp
do you have shell fish | match | Shrimp, Lobster tails, Crab legs
what's in this week for beef | match | !Pork loin
what is in this week for beef and seafood? | match | !Pork loin
what beef is in this week | match | !Pork loin
what's in the chicken nuggets | question | Chicken nuggets
rice vinegar | hold | !Rice | dry
milk chocolate | closest | Candy, !Milk
orange chicken | closest | Chicken, !Orange juice
# Spelling, spacing, order and small talk
chiken | match | Chicken
shrmp | match | Shrimp
yogert | match | Yogurt
tortila | match | Tortillas
brocoli | closest | Produce
spagetti | closest | Pasta
mlik | match | Milk
socks | none | !Beef pot roast
rib-eye | match | Beef ribeye
t-bone | match | T-bone steaks
8-cut chicken | match | Eight-cut chicken
1000 island | match | Thousand Island dressing
breast of chicken | match | Chicken breasts
wings breaded | match | Chicken wings
i need 10 cases of chicken thighs please | match | Chicken thighs
40 lb box of chicken wings | match | Chicken wings
ketchup packets | match | Ketchup
eggs and bacon | match | Eggs, Liquid eggs, Sliced bacon
rice, eggs and flour | match | Rice, Eggs
shr | start | Shrimp, Breaded shrimp
cof | start | Coffee, Creamer
# Kinds of food and whole holds
beef | match | Beef rib, !Beef pot pie, !Pork loin
fish | match | Cod fillets, Salmon fillets, !Shrimp
dairy | match | Milk, Butter, Cheese
snacks | match | Candy, Raisins
dry goods | match | Pasta
steak | match | Beef ribeye, Striploin steaks
paper products | paper
# Not in the orders
tofu | hold |  | chilled
kimchi | hold |  | chilled
lamb chops | hold | !Pork chops | frozen
duck | hold |  | frozen
squid | hold |  | frozen
scallops | closest | Shrimp
mahi mahi | closest | Salmon fillets
salmon belly | closest | Salmon fillets
pork belly | closest | Sliced bacon
ground pork | hold | !Ground beef | frozen
hot dogs | closest | Pork sausage
kalbi | closest | Beef short ribs
wagyu | closest | Beef ribeye
sour cream | closest | Cream cheese
oat milk | hold | !Milk | chilled
margarine | closest | Butter
lettuce | closest | Produce
mangoes | closest | Produce
ice cream | hold |  | frozen
bagels | closest | Dinner rolls
pancit | closest | Pasta
instant noodles | hold |  | dry
soy sauce | hold | !Sweet and sour sauce | dry
mayonnaise | hold |  | dry
black pepper | hold |  | dry
honey | hold |  | dry
soup | hold |  | dry
olive oil | closest | Salad oil
honey mustard | closest | Mustard
gatorade | closest | Sports drinks
green tea | hold |  | dry
beer | none
soju | none
caviar | none
protein powder | hold |  | dry
gloves | supplies
bleach | supplies
dog food | supplies
styrofoam clamshell | supplies
paper towels | paper |  | paper
pizza boxes | paper |  | paper
qwerty | none
# Typed fresh once the rest passed
beef tenderloin steaks | match | Beef tenderloin
veal cutlets | hold |  | frozen
chicken strips | closest | Chicken tenderloins
buffalo wings | closest | Chicken wings
jumbo prawns | match | Shrimp
tiger prawns | closest | Shrimp
baby back ribs | closest | Pork spareribs
swai | closest | Cod fillets
tuna fish | match | Light tuna
crab legs 2 lbs | match | Crab legs
frozen pizza | closest | Pizza crusts
hash browns | closest | French fries
potatos | match | Potatoes
idaho potatoes | closest | Potatoes
romaine lettuce | closest | Produce
yellow onions | closest | Produce
cherry tomatoes | closest | Produce
half gallon milk | match | Milk
string cheese | closest | Cheese
parmesan | closest | Cheese
plain yogurt | closest | Yogurt
brown eggs | closest | Eggs
sticky rice | closest | Rice
25 lb bag of sugar | match | Sugar
vegetable shortening | closest | Shortening
peanut oil | closest | Salad oil
bbq sauce | closest | Ketchup
italian dressing | closest | Ranch dressing
diet soda | closest | Carbonated drinks
sparkling water | closest | Carbonated drinks
coffee beans | closest | Coffee
hot tea | hold |  | dry
choco chip cookies | closest | Cookies
rasins | match | Raisins
granola bar | match | Granola bars
tostadas | closest | Tortillas
fish sauce | hold |  | dry
plastic forks | supplies
paper plates | paper |  | paper
laundry detergent | supplies
baby wipes | supplies
asdf | none
beef cubes | closest | Beef rib
steak fries | closest | French fries
corned beef brisket | closest | Beef brisket
chicken leg quarters | match | Chicken quarters
honey baked ham | closest | Ham
turkey deli slices | closest | Turkey breast
clams | closest | Shrimp
salmon fillet 6oz | match | Salmon fillets
ribeye steaks 12 oz | match | Beef ribeye
whole wheat bread | closest | Dinner rolls
corn tortillas | closest | Tortillas
flour tortillas | closest | Tortillas
frozen strawberries | closest | Produce
coconut milk canned | hold |  | dry
evaporated milk | closest | Dry milk
liquid egg whites | closest | Liquid eggs
rice 50 pound bag | match | Rice
garlic | closest | Produce
fresh basil | closest | Produce
lemons and limes | closest | Produce
ketchup & mustard | match | Ketchup, Mustard
mayo packets | hold |  | dry
sugar substitute | none | !Sugar
orange soda | closest | Carbonated drinks
bottled water | closest | Spring water
kit kat | closest | Candy
beef broth | hold | !Beef rib | dry
canned peaches | closest | Canned goods
sweet corn | closest | Produce
chicken adobo | dish | Chicken
spring mix | closest | Produce
aluminum trays | supplies
to go containers | paper |  | paper
straws | paper |  | paper
dish sponge | supplies
birthday cake | closest | Pastries
frozen lasagna | match | Lasagna
hashbrown | closest | French fries
# Round 5: more than one thing, all of them shown and all of it sent
milk and chocolate milk | match | Milk, Chocolate milk
2 cases of eggs and egg rolls | match | Eggs, Liquid eggs, Egg rolls
shrimp lobster | closest | Shrimp, Breaded shrimp, Lobster tails
milk eggs butter | match | Milk
eggs/bacon | match | Eggs, Liquid eggs, Sliced bacon
ketchup mustard mayo | closest | Ketchup, Mustard
beef burritos | closest | Burritos, !Beef rib
pork and beans | closest | Canned goods, !Sliced bacon
fish and chips | closest | Cod fillets, !Potato chips
half and half | closest | Creamer
2 cases shrimp and 3 cases chicken | match | Shrimp
do you deliver chicken and rice to Yigo | question | Chicken
5 or 6 cases of eggs | match | Eggs
2 1/2 cases of butter | match | Butter
3 cases of eggs | match | Eggs
# Paper is never among the foods
rice paper | hold | !Rice
wrapping paper | paper
copy paper | paper
paper | paper
paper towels | paper
Do you carry paper towels and to-go boxes? | paper
chicken and wrapping paper | closest | Chicken
eggs and paper | closest | Eggs
# Words
1% milk | closest | Milk, !Chocolate milk
milk 2% | closest | Milk
corn beef | match | Corned beef, !Beef rib
cornbeef | match | Corned beef
corn beef hash | closest | Corned beef
karne norte | match | Corned beef
gata | hold | !Milk | dry
guaka | match | Beef rib
tinala' katne | dish | Beef top round, !Rice
tinapa | closest | Salmon fillets
giniling | closest | Ground beef
giniling na baka | match | Ground beef
giniling na baboy | hold | !Ground beef
liempo | closest | Sliced bacon
harina | match | Flour
tokwa | hold | | chilled
hånom | match | Spring water
sugpo | match | Shrimp
# Where it's from isn't where we are, and a date isn't a size
where is your beef from | question | Beef rib
where is your rice from | question | Rice
beef 2026 | match | Beef rib
chicken by 12/30/2026 | match | Chicken
need 5 cases of eggs by Jan 15 | match | Eggs
# Food to leave out
keep the dairy out | need
nothing with dairy | need
nothing with dairy in it please | need
omit Tyson | need
avoid Tyson | need
Tyson-free | need
nothing with Tyson in it | need
leave out beef stew | need
pork chops-free | need | !Pork chops
milk fat free | match
leave out the bacon, just rice | closest | Rice, !Sliced bacon
no bacon, just rice | closest | Rice, !Sliced bacon
chicken, omit the wings | closest | Chicken breasts, !Chicken, !Chicken wings
chicken, leave out the thighs please | closest | Chicken breasts, !Chicken, !Chicken thighs
rice and beans, leave out the kidney beans | closest | Rice, !Canned kidney beans
beef but keep the patties out | closest | Beef rib, !Beef patties
beef, hold the patties | closest | Beef rib, !Beef patties
milk but leave out the chocolate | closest | Milk, !Chocolate milk
chicken nuggets, nothing with cheese | need | !Cheese
can you leave the pork out | need | !Pork loin
don't want sausage, only bacon | closest | Sliced bacon, !Pork sausage
steer clear of peanuts | need
rice, anything but brown | closest | Rice
why don't you have rice | question | Rice
don't need delivery, just rice | question | Rice
cases of rice to keep out back | need
take out boxes | paper
# Nothing we can place, and nothing that stops the page
hello | question
thanks | question
the | none
a | none
hi there | none
... | none
🍜 | none
udon 🍜 | closest | Pasta
🙏🏽 | none
👨‍👩‍👧 | none
🇬🇺 | none
𩸽 | none
𠮷 | none
% | none
((( | none
\\ | none
constructor | none
__proto__ | none
toString | none
hasOwnProperty | none
milk constructor | need
no shellfish | need | !Shrimp
milk no lactose | need | !Milk
i dont eat pork | need | !Sliced bacon
anaphylaxis to shrimp | need | !Shrimp
no peanuts in cookies | need | !Cookies
veggie burger | need | !Beef patties
seafood no shellfish | closest | Cod fillets, !Shrimp, !Lobster tails, !Crab legs, !Breaded shrimp
gluten free pasta | need | !Pasta
does the peanut butter contain egg? | need | Peanut butter, !Eggs
# Typed fresh in round 4, once everything above passed
could you tell me if you have whole turkeys | match | Whole turkey
we're opening a cafe in Tumon and need coffee and creamer | match | Coffee
what kind of cheese do you guys carry? | match | Cheese
is there any lobster on island right now | match | Lobster tails
I'm trying to find beef short ribs for a bbq | match | Beef short ribs
who can deliver eggs every week | question | Eggs
do you have anything vegetarian for school lunches | need
hey do you guys still sell orange juice | match | Orange juice
how much for 5 cases of french fries | match | French fries
which shrimp do you carry | match | Shrimp
got any ham? | match | Ham
please send me prices for pork chops and pork loin | match | Pork chops
can we get rice delivered to Mangilao | question | Rice
do you stock paper cups | paper
I need a quote for ground beef | match | Ground beef
beef ribeye 112A | match | Beef ribeye
10/12 ct shrimp peeled deveined | match | Shrimp
chicken leg quarters 40# | match | Chicken quarters
pork loin 4/10 lb | match | Pork loin
ground beef 73/27 10 lb chub | match | Ground beef
bacon 18/22 layflat | match | Sliced bacon
cod loins 4-5 oz | closest | Cod fillets
frozen cod 10# | match | Cod fillets
t bone 14oz | match | T-bone steaks
wings 40# case | match | Chicken wings
fries 3/8" 6/5 lb | match | French fries
egg large grade AA 15 dz | match | Eggs
flour 50# | match | Flour
certified halal beef | need | !Beef rib
nut free snacks | need | !Granola bars
is your chicken halal certified? | need | !Chicken
wheat free bread | need | !Dinner rolls
low salt ham | need | Ham
organic milk | need | Milk
any keto options | need
do you have msg free seasoning | need
egg free mayo | need | !Eggs
brocolli | closest | Produce
hamburgr | dish | Beef patties
tortillia | match | Tortillas
buttr | match | Butter
salmn filet | match | Salmon fillets
panckakes | closest | Waffles
cofee | match | Coffee
granolla bars | match | Granola bars
mashmallow | hold
turky breast | match | Turkey breast
baboy | match | Sliced bacon
karne ng baka | match | Beef rib
may bacon ba kayo | match | Sliced bacon
itlog na maalat | near | Eggs
sinigang | dish | Pork spareribs
pancit canton | closest | Pasta
kadon pika | dish | Chicken
estufao | dish | Chicken
chalakiles | dish | Chicken
niyok | hold
do you take phone orders | question
can I talk to somebody about a big order | question
do you have a warehouse I can visit | question
are you guys closed on Liberation Day | question
is there a delivery fee | question
do you offer net 30 terms | question
how long does an order take | question
hi, what's the price on chicken wings | match | Chicken wings
we run a food truck and are looking for tortillas | match | Tortillas
do you have pollock fillets 4 oz | match | Pollock fillets
does anyone there sell canned pineapple | match | Canned pineapple
can u send me a list of your seafood | match | Shrimp
do yall got syrup | match | Imitation maple syrup
is haddock available | match | Haddock
is oxtail something you can get | question
my usual supplier is out of eggs, do you have any | match | Eggs
do you have fresh eggs or liquid eggs | match | Eggs
need waffles asap | match | Waffles
salmon 6oz portions | closest | Salmon fillets
beef patties 4/1 | match | Beef patties
shrimp 26/30 p&d tail on | near | Shrimp
bacon, eggs, rice | match | Sliced bacon
milk 1/2 pint | match | Milk
IQF chicken tenderloins 2/5 lb | match | Chicken tenderloins
flour, 25 lb | match | Flour
peanut butter 5 lb tub | match | Peanut butter
sugar 4/10# bags | match | Sugar
kosher salt | hold
kosher hot dogs | need
allergen free snacks | need | !Candy
diabetic friendly drinks | need
is the ice cream dairy free | need
do you carry low fat yogurt | match | Yogurt
no pork options | need
pork spair ribs | match | Pork spareribs
lasagnia | match | Lasagna
halibit | match | Halibut steaks
mustrd | match | Mustard
raisons | match | Raisins
catfsh | match | Catfish fillets
crossants | closest | Pastries
chedder cheese | match | Cheese
hipon | match | Shrimp
bigas 50 lb | match | Rice
manok wings | match | Chicken wings
chicharon | closest | Potato chips
tocino | closest | Diced pork
fina'denne' | dish | Produce
apigigi | closest | Pastries
do you deliver on Sundays | question
who is your sales rep for hotels | question
can we become a customer online | question
do you accept EBT | question
are you still the Navy's supplier | question
do you ship to Rota | question
what time does the warehouse open | question
is there a discount for churches | question
do you have boneless ribeye 13 up | match | Beef ribeye
what's the cost of a case of cod | match | Cod fillets
hello, looking for a supplier of eggs for our bakery | match | Eggs
we go through 30 lbs of bacon a week, can you supply that | closest | Sliced bacon
do you have enough chicken wings for a super bowl party | match | Chicken wings
can you match costco's price on milk | question
is there a limit on how much rice I can buy | question | Rice
what do you have for breakfast buffets | closest
got any deals on steak | match | Beef ribeye
how long do your eggs last | question | Eggs
are your eggs local | question | Eggs
anybody there have dinner rolls | match | Dinner rolls
pork butt bone in 8 lb | closest | Pork loin
ribeye steak 1" thick | match | Beef ribeye
rice jasmine 50# | closest | Rice
butter 36/1 lb | match | Butter
yogurt 24/6oz strawberry | closest | Yogurt
beef patty 1/3 lb | match | Beef patties
fz crab legs 10/12 | near | Crab legs
chix tenders 5# | match | Chicken tenderloins
gluten-free or vegan desserts | need
do u have anything without peanuts | need
nut-free granola bars | need | !Granola bars
halal lamb | need
is the turkey kosher | need | !Turkey breast
low-sodium canned goods | need | Canned goods
letuce | closest | Produce
pinapple | match | Canned pineapple
porkchops | match | Pork chops
icecream | hold
hot dog bunz | closest | Dinner rolls
applesause | match | Canned applesauce
mannok | match | Chicken
katne | match | Beef rib
lechon | closest | Pork loin
adobong manok | dish | Chicken
tamales gisu | none
suman | none
mantika | closest | Shortening
do you have parking for a truck | question
can someone call me back | question
do you do catering | question
how old is your company | question
do i need a business license to buy | question
can i return a case | question
do you have a freezer truck | question
who owns quality distributors | question
# Typed fresh once every message was built this way
eggs for a school of 400 kids | match | Eggs
do you have bacon that isn't smoked | closest | Sliced bacon
chicken wings but not breaded | match | Chicken wings
we need lobster on the 14th | match | Lobster tails
cheapest rice you have | match | Rice
4 bags of rice and 2 cases of eggs | match | Rice
is it ok to order just one case of butter | question | Butter
shrimp under $9 a pound | match | Shrimp
do you have waffles like Eggo | closest | Waffles
butter from New Zealand | closest | Butter
ham for Christmas | match | Ham
steaks thicker than an inch | closest | Beef ribeye
what sizes do your chicken breasts come in | question | Chicken breasts
beef ribeye never frozen | need | !Beef ribeye
milk that lasts longest | closest | Milk
crab legs, lobster and shrimp for a buffet | match | Crab legs
no pork please, just chicken | closest | Chicken, !Pork loin
nut allergy | need | !Peanut butter
allergic to shellfish what fish do you have | need | !Shrimp
does the bread contain milk | need | !Milk
no added sugar cereal | need | Cereal
halal certified beef patties for 200 | need | !Beef patties
kosher chicken every week | need | !Chicken
reduced sodium ham | need | Ham
celiac safe pasta | need
free of soy | need
liquid eggs 2 lb carton | match | Liquid eggs
coffee 42/2.5 oz | match | Coffee
pasta penne 2/10# | closest | Pasta
raisins 144 ct | match | Raisins
yogurt 4 oz cups | closest | Yogurt
granola bars variety 96ct | closest | Granola bars
pork chop center cut 8oz | closest | Pork chops
turkey breast skin on | near | Turkey breast
flour tortilla 10 inch | closest | Tortillas
chiken wngs | match | Chicken wings
sirimp | match | Shrimp
creem cheese | match | Cream cheese
beef pattys | match | Beef patties
mayonaise | hold
katnen babui | match | Sliced bacon
uhang fresko | closest | Shrimp
gatas | match | Milk
manteca | closest | Shortening
kadun guihan | closest | Cod fillets
eskabeche | dish | Cod fillets
empanada | dish | Ground beef
meron po ba kayong manok | match | Chicken
do you deliver chicken to Yigo | question | Chicken
price list please | question
what's your fax number | question
do you price match | question
can I pay with a check | question
is Harmon where I pick up | question
do you have Thanksgiving hours | question
can a food truck buy from you | question
do your drivers unload | question
how do I complain about an order | question
# Typed fresh in round 5, once everything above passed
bread with no dairy | need | !Dinner rolls
is the lasagna safe for someone with a nut allergy | need | !Lasagna
my kid cant have eggs | need | !Eggs
soy free ranch | need | !Ranch dressing
sausage without pork | need | !Pork sausage
do you have halal goat | need
vegitarian egg rolls | need | !Egg rolls
anything but seafood | need | !Shrimp
lactose free yogurt | need | !Yogurt
chicken nuggets no gluten | need | !Chicken nuggets
fish allergy | need | !Cod fillets
no crab please | need | !Crab legs
are your cookies kosher? | need | !Cookies
is there milk in the waffles | need | Waffles, !Milk
does the ham contain nitrates | need | Ham
walang hipon | need | !Shrimp
pancit without shrimp | need | !Shrimp
other than beef what meat do you have | closest | !Beef rib
shellfish-free fried rice | need | !Shrimp
bacon and bacon bits | closest | Sliced bacon
rice & brown rice | closest | Rice
turkey breast and whole turkey | match | Turkey breast, Whole turkey
5 cases orange juice, 2 cases apple juice | closest | Orange juice
chicken wings chicken thighs | match | Chicken wings, Chicken thighs
coffee/creamer/sugar | match | Coffee, Creamer, Sugar
ham turkey bacon eggs | closest | Ham
corned beef and cabbage | closest | Corned beef
steak and fries | match | Beef ribeye
napkins and coffee | closest | Coffee
paper cups and lids | paper
paper straws | paper
butcher paper | paper
rice noodles | hold | !Rice
milk 1 percent gallon | closest | Milk
skim milk half pints | match | Milk
eggs by the 3rd of January | match | Eggs
need lobster for Dec 31, 2026 | match | Lobster tails
pasta March 2027 | match | Pasta
4 to 6 cases of potato chips | match | Potato chips
$30 case of shrimp | match | Shrimp
where do your eggs come from | question | Eggs
where's the shrimp from | question | Shrimp
where is your main warehouse | question
what island are you on | question
salmon belly and salmon fillets | closest | Salmon fillets
karne norte at itlog | match | Corned beef, Eggs
sinangag | closest | Rice
harina de trigo | closest | Flour
fresh liempo 20 kg | closest | Sliced bacon
better butter | closest | Butter
couple cases of okra | match | Okra
frozen peas and carrots | closest | Green beans
hamburger buns and patties | closest | Dinner rolls, Beef patties
lobtser tails | match | Lobster tails
enchilladas | match | Enchiladas
tortilla chips and salsa | closest | Potato chips
can chicken | closest | Chicken
granola | closest | Granola bars
can you hold 10 cases of rice until Monday | question
# Typed fresh in round 6
which is better for soup, chicken thighs or quarters | question | Chicken thighs, Chicken quarters
peaches in syrup | closest | Produce, !Imitation maple syrup
sardines in oil | closest | Canned goods, !Salad oil
pineapple in juice | match | Canned pineapple, !Orange juice
hipon at isda | match | Shrimp, Breaded shrimp, Cod fillets
chada yan leche | match | Eggs, Milk
running low on fries and ketchup | match | French fries, Ketchup
drinks but no energy drinks | closest | Sports drinks, !Energy drinks
cheese, but not cream cheese | closest | Cheese, !Cream cheese
crab legs not lobster | closest | Crab legs, !Lobster tails
school lunch order: milk, burritos, green beans | match | Milk
breast thigh wing | match | Chicken breasts
mannok kelaguen | dish | Chicken, !Beef top round
which of your breads have egg | need | !Eggs
is there pork in the egg rolls | need | Egg rolls, !Pork loin
bacon thats not pork | need | !Pork loin
can i come see the warehouse | question
aluminum foil and eggs | closest | Eggs
# Round 6: the buyer's words, whatever they are
Do you sell chicken wings? | match | Chicken wings
Do you carry milk | match | Milk
5 cases of rice | match | Rice
10 cases of beef ribeye | match | Beef ribeye
10 cases beef ribeye | match | Beef ribeye
2 cases milk | match | Milk
milk | match | Milk
applesauce | match | Canned applesauce
chikcen brests | match | Chicken breasts
french tosat | match | French toast
Any rib-eye left for tomorrow morning? | closest | Beef ribeye
need sliced bacon and hashbrowns for a brunch on 1/18 | closest | Sliced bacon, French fries
Could you quote 4 cases of boneless chicken thighs and two flats of eggs by 1/14? | match | Chicken thighs, Eggs
whole milk 4 gallons | closest | Milk
3 cases 8-cut chicken | match | Eight-cut chicken
50 lb ground beef | match | Ground beef
20 lbs pork loin | match | Pork loin
5 lbs of shrimp | match | Shrimp
# What it's packed in, what it's for and when
canned tuna in water not oil | closest | Light tuna, !Spring water, !Salad oil
12/31 party: lobster 40 pcs, crab legs 30 lbs | closest | Lobster tails, Crab legs
order for friday: eggs, milk | match | Eggs, Liquid eggs, Milk
eggs 12/28 | match | Eggs
milk 12/30 | match | Milk
butter 1/5 | match | Butter
shrimp 16/20 for 2/4 | match | Shrimp
milk 1/2/27 | match | Milk
prawns for Jan 2nd, 5 lbs | match | Shrimp
need chicken wings by Friday Dec 18 | match | Chicken wings
turkey breast for 11/24 | match | Turkey breast
beef short ribs for 2026-03-10 | match | Beef short ribs
cod fillets by Jan 5 | match | Cod fillets
bacon for 12/31 | match | Sliced bacon
# Comparisons and runs
what's cheaper, cod or pollock | question | Cod fillets, Pollock fillets
wings thighs drumsticks | closest | Chicken wings, Chicken thighs, Eight-cut chicken
chicken thighs or wings whichever is cheaper | closest | Chicken thighs, Chicken wings, !Creamer
cheaper | none
shrimp and lobster tail | match | Shrimp, Breaded shrimp, Lobster tails
pork spareribs and rice | match | Pork spareribs, Rice
butter & cream cheese | match | Butter, Cream cheese
salmon or halibut | match | Salmon fillets, Halibut steaks
coffee and sugar | match | Coffee, Sugar
hot dogs and buns | closest | Pork sausage, Dinner rolls
# One sort and not another, which isn't an allergy
milk, but not chocolate | closest | Milk, !Chocolate milk
milk, not chocolate | closest | Milk, !Chocolate milk
coffee but no creamer | closest | Coffee, !Creamer
seafood but no shellfish | closest | Cod fillets, !Shrimp, !Lobster tails, !Crab legs
cookies but no nuts | need | !Cookies
bread but no milk | need | !Dinner rolls, !Milk
beef without bones | match | Beef ribeye, !Beef rib, !Beef short ribs
beef, no ground beef | closest | Beef rib, !Ground beef, !Beef patties
beef, no steak or ground beef | closest | Beef rib, !Beef ribeye, !Ground beef, !T-bone steaks
3 cases chicken no wings please | closest | Chicken breasts, !Chicken, !Chicken wings
chicken without wings | closest | Chicken breasts, !Chicken, !Chicken wings
chicken no Tyson | need | !Chicken
shrimp not breaded | closest | Shrimp, !Breaded shrimp
cookies with no peanuts | need | !Cookies
dairy free butter | need | !Butter
pork without bacon | closest | Pork loin, !Sliced bacon, !Pork sausage
seafood without shrimp | closest | Lobster tails, Crab legs, Cod fillets, !Shrimp, !Breaded shrimp
seafood, allergic to shellfish | need | !Cod fillets
snacks with no peanuts | need | !Candy
leave off the eggs | need | !Eggs
Do your rolls have milk in them? | need | Dinner rolls, !Milk
Do your dinner rolls contain milk? | need | Dinner rolls, !Milk
do the waffles contain milk | need | Waffles, !Milk
# Other names
mannok | match | Chicken, Chicken breasts, Chicken thighs, Chicken wings
ketsup | match | Ketchup
sugger | match | Sugar
hashbrowns | closest | French fries
tatiyas | closest | Tortillas
hard candy | closest | Candy
katne | match | Beef rib
donne sali | closest | Produce
spare-ribs | match | Pork spareribs
yougurt | match | Yogurt
lasanga | match | Lasagna
mozarella | closest | Cheese
prok chops | match | Pork chops
halibutt | match | Halibut steaks
watermelon | closest | Produce
zzzzq | none
# Questions
What are your warehouse hours? | question
Can I pick up at your warehouse? | question
Are you hiring drivers? | question
What is your phone number? | question
Do you deliver to Tumon hotels? | question
What is your minimum order? | question
Where does your beef come from? | question | Beef rib
Can you quote beef ribeye for a hotel banquet? | match | Beef ribeye
Any canned crushed pineapple in stock this week? | match | Canned pineapple
Looking for frozen shrimp and crab legs for a Saturday buffet | match | Shrimp, Breaded shrimp, Crab legs
Do you have boneless skinless chicken breast for Tuesday? | near | Chicken breasts
# Round 7: every search in the reports
neither beef nor pork | need
not interested in pork | need
prefer chicken to pork | closest | Chicken, !Pork loin, !Sliced bacon
86 shrimp | need
cancel the bacon | need
drop the bacon | need
swap bacon for ham | closest | Ham, !Sliced bacon
stop sending us milk | need
no more chicken | need
no need rice | need
pork no | need
munga babui | need
taya babui | need
ti ya-hu babui | need
ayaw ko ng manok | need
no need for shrimp | need
pork is out, chicken only | closest | Chicken, !Pork loin
No more beef | need
prawns are a no-go | need
no thanks on the milk | need
2 cases chicken 1 case shrimp 3 bags rice | match | Chicken
Do you have shrimp in stock? | match | Shrimp
trigger: shellfish | need
soy sauce | hold
vinegar | hold
tofu | hold
hello | question
bacon? no | need
chicken yes, pork no | closest | Chicken, !Pork loin
swap the milk for coffee | closest | Coffee, !Milk
replace rice with pasta | closest | Pasta, !Rice
swap rice for pasta | closest | Pasta, !Rice
prefer salmon over cod | closest | Salmon fillets, !Cod fillets
beef, no pork | closest | Beef rib, !Pork loin
no bacon, just rice | closest | Rice, !Sliced bacon
no rasins | need
without rasins | need
rice, no soy sauce | need
crab legs, not lobster | closest | Crab legs, !Lobster tails
seafood, but not shrimp | closest | Lobster tails, !Shrimp, !Breaded shrimp
wings, no skin | closest | Chicken wings
chicken, no Tyson | need
chicken, no rush | match | Chicken
never frozen fish | closest | Haddock, !Cod fillets
substitute ham for bacon | closest | Ham, !Sliced bacon
no more than 5 cases of beef | closest | Beef rib
why don't you have rice | question | Rice
2 cases shrimp, 1 case tofu, 3 cases diapers | closest | Shrimp
5 cases bacon 2 cases romaine 1 case fairy dust | closest | Sliced bacon, Produce
no noodles, just rice | closest | Rice, !Pasta
no oysters, just shrimp | closest | Shrimp
rice, no brown rice | closest | Rice
no eggs for me | need
no pork or beef for us | need
no pork, just egg rolls | need
wings -bacon | closest | Chicken wings, !Sliced bacon
w/out eggs | need
nothing but beef | closest | Beef rib
anything but beef | need
I do not eat meat | need
pork free sausage | need
cancel my order | question
stop delivery to Saipan | question
need rice but pork is a no go | closest | Rice, !Pork loin
2 cases rice, zero ham, 3 cases of candy | closest | Rice, !Ham
zero sugar drinks | need
please add rice and lose the ham | closest | Rice, !Ham
no pork, chicken only | closest | Chicken, !Pork loin
no shrimp, 3 cases rice | closest | Rice, !Shrimp
no ham and need eggs | closest | Eggs, !Ham
take 2 cases rice, leave the ham out | closest | Rice, !Ham
chicken nuggets, not breaded | need
beef ribeye, never frozen | need | !Beef ribeye
no fries | need
eggs - 0, milk - 0 | need
# What's printed on an order line
chicken not breaded | closest | Chicken, !Chicken nuggets, !Chicken tenderloins
chicken, no breading | closest | Chicken, !Chicken nuggets, !Chicken tenderloins
shrimp not breaded | closest | Shrimp, !Breaded shrimp
fish not frozen | closest | Light tuna, !Haddock, !Cod fillets
beef not cooked | closest | Beef rib, !Beef top round, !Corned beef
turkey not sliced | closest | Turkey roast, !Turkey breast
beef not bone-in | match | Beef ribeye, !Beef short ribs
wings not raw | closest | Chicken wings
meat but nothing smoked | closest
bone-in | match | Beef short ribs
bone in beef | match | Beef short ribs
boneless | match | Beef ribeye
breaded | match | Chicken wings
sliced | match | Sliced bacon
peeled | match | Shrimp
# A minus sign
meat -pork | closest | Beef rib, !Pork loin, !Sliced bacon, !Ham
seafood -shrimp | closest | Lobster tails, !Shrimp, !Breaded shrimp
fish -cod | closest | Salmon fillets, !Cod fillets
chicken -wings | closest | Chicken breasts, !Chicken, !Chicken wings
beef -bacon | closest | Beef rib, !Sliced bacon
# Typed fresh in round 7
6 cases halibut and 2 cases catfish for lent | match | Halibut steaks, Catfish fillets
can we get the ribeyes cut thinner | closest | Beef ribeye
no onions no garlic just potatoes | closest | Potatoes, !Produce
ranch and thousand island, not blue cheese | closest | Ranch dressing, Thousand Island dressing
turkey burgers | closest | Turkey breast, Turkey roast
do yall stock tater tots | closest | French fries
milk 2% x4 eggs x2 | match | Milk, Eggs
we don't do pork here | need | !Pork loin, !Pork chops, !Sliced bacon, !Ham
the kids hate okra | need | !Okra
hold the mustard, ketchup is fine | closest | Ketchup, !Mustard
no cod no pollock no haddock | need | !Cod fillets, !Pollock fillets, !Haddock
bacon but turkey bacon | need
chicken quarters, leg only | closest | Chicken quarters
beef chuck roast for pot roast sunday | closest | Beef chuck, Beef pot roast
no peanut butter in the cookies please | need | !Peanut butter
lactose intolerant customer, need creamer | need | !Creamer
is the meatloaf already cooked | question | Meatloaf
crab legs snow or king | closest | Crab legs
egg rolls veggie not pork | need | !Pork loin, !Pork chops
strip steaks 10 oz | match | Striploin steaks
gatorade | closest | Sports drinks
red bull | closest | Energy drinks
monster energy, not red bull | need
whole birds for the rotisserie | question
hot dogs, hamburger patties, buns, chips | closest | Pork sausage, Beef patties
mashed potato mix | closest | Potatoes
frozen strawberries | closest | Produce
anything that's not fish for friday | need | !Cod fillets, !Salmon fillets, !Halibut steaks
pls remove eggs from last order | need | !Eggs, !Liquid eggs
double the rice, drop the beans | closest | Rice, !Green beans, !Canned kidney beans
12 cs wings 4 cs fries 2 cs ranch | match | Chicken wings, French fries
hipon 5 kahon | match | Shrimp, Breaded shrimp
wala bang manok | need
baboy ayoko | need | !Pork loin, !Pork chops, !Sliced bacon
isda pero hindi bakalaw | need | !Cod fillets
guaka ground | match | Ground beef
wat time u close | question
fax a price sheet to my hotel | question
do i need an appointment to pick up | question
net terms? | question
are you guys the same as quality foods | question
apple juice not from concentrate | need
corn on the cob | closest | Produce
sour cream | closest | Cream cheese, Yogurt
half and half | closest | Creamer
pancake syrup | closest | Imitation maple syrup
taco shells or tortillas | closest | Tortillas
lasagna sheets | closest | Lasagna
canned corned beef not the frozen one | closest | Canned goods
steak fries no skin on | closest | French fries
shrimp, tail off, no shells | closest | Shrimp, Breaded shrimp
fish sticks | closest | Breaded fish portions, Pollock fillets
chicken minus the bones | match | Chicken thighs, !Chicken wings
nothing spicy, plain sausage | need
we ran out of cheese | question
skip bacon this week but double the ham | closest | Ham, !Sliced bacon
neither ranch nor italian dressing | need | !Ranch dressing
flour not self rising | closest | Flour
need everything on my list except the lobster | need | !Lobster tails
Kokuho rice | closest | Rice
Libby's corned beef | closest | Corned beef
2 cs Tyson wings, 1 cs Simplot fries | closest | Chicken wings, French fries
do you have Hormel bacon | closest | Sliced bacon
applewood smoked bacon | closest | Sliced bacon
crinkle cut fries | closest | French fries
shoestring fries | closest | French fries
parboiled rice | closest | Rice
salmon whole side | closest | Salmon fillets
p&d shrimp | match | Shrimp
2 cases p&d shrimp, 1 case eggs | match | Shrimp, Eggs
bacon x / eggs ok | closest | Eggs, !Sliced bacon
# The x could be on either, and that one asks.
shrimp x lobster ok | closest | Lobster tails, !Shrimp, !Breaded shrimp
wings x 3 | match | Chicken wings
shrimp x large | match | Shrimp
kids menu nuggets and fries | closest | Chicken nuggets, French fries
need burger patties buns fries and foil | closest | Beef patties, Ground beef, Dinner rolls, French fries
bacon, sausage, ham. actually scratch the ham | closest | Sliced bacon, Pork sausage, !Ham
Instead of shrimp, crab legs | closest | Crab legs, !Shrimp
we dont need shrimp anymore, just crab | closest | Crab legs, !Shrimp
Lamb Weston fries | closest | French fries
no eggs and no 8-cut chicken | need | !Eggs, !Eight-cut chicken
no shrimp or 2 cases of lobster, just cod | closest | Cod fillets, !Shrimp, !Lobster tails
do not send 2 cases of shrimp | need | !Shrimp
No 16/20 shrimp, just cod | closest | Cod fillets, !Shrimp, !Breaded shrimp
remove 1 case of shrimp and add 2 cases of eggs | closest | Eggs, Liquid eggs, !Shrimp
2 cases bacon, no substitutions | match | Sliced bacon | Your question goes as you typed it.
Tyson chicken thighs 2 x 10 lb | closest | Chicken thighs | Our past orders don’t list brands. Ask us about Tyson and the 2 x 10 lb pack.
Marufuku eggs | closest | Eggs
2 cs Krusteaz waffles | closest | Waffles | Our past orders don’t list brands. Ask us about Krusteaz.
Minute Maid orange juice | closest | Orange juice | Our past orders don’t list brands. Ask us about Minute Maid.
Skip Krusteaz waffles | need | !Waffles
unbreaded chicken nuggets | need | !Chicken nuggets
unbreaded fish | closest | Cod fillets, !Breaded fish portions
non-breaded fish | closest | Cod fillets, !Breaded fish portions
unbreaded shrimp | closest | Shrimp, !Breaded shrimp
un-breaded shrimp | closest | Shrimp, !Breaded shrimp
chicken, unbreaded | closest | Chicken, !Chicken nuggets, !Chicken tenderloins
unbreaded wings | match | Chicken wings
no Gatorade, need sports drinks | need | !Sports drinks
no Red Bull, need energy drinks | need | !Energy drinks
no Coke, need carbonated drinks | need | !Carbonated drinks
no Oreo, need cookies | need | !Cookies
no Snickers, need candy | need | !Candy
no Spam, need canned goods | need | !Canned goods
no Doritos, need potato chips | need | !Potato chips
no Hidden Valley Ranch, need dressing | need | !Ranch dressing
pork? no thanks, chicken thighs | closest | Chicken thighs, !Pork loin
skip the frozen cheese | need | !Cheese
thinking about adding lobster to the menu, what sizes do you get | closest | Lobster tails
trying to plan a menu for our golf tournament, thinking brisket and corn | closest | Beef brisket
Looking for coffee and creamer for our office in Tamuning | match | Coffee, Creamer
hi can i order 1 case of cereal or is that too small | closest | Cereal
shrimp ❌ cod ✅ | closest | Cod fillets, !Shrimp, !Breaded shrimp
shrimp ✖ cod ✔ | closest | Cod fillets, !Shrimp
shrimp 🙅‍♂️ cod 👍🏽 | closest | Cod fillets, !Shrimp
rice, eggs, shrimp ❌ | closest | Rice, Eggs, !Shrimp
head on shrimp ❌ peeled shrimp ✅ | need | !Shrimp
steaks other than ribeye and tbone | closest | Striploin steaks, Swiss steak, !T-bone steaks, !Beef ribeye
bacon was spoiled send ham instead | need | !Sliced bacon
chicken nothighs | closest | Chicken breasts, !Chicken, !Chicken thighs
canned goods no beans | need | !Canned goods, !Canned kidney beans
canned goods no corn | need | !Canned goods
canned goods except pineapple | need | !Canned goods, !Canned pineapple
no bacon or ham with the eggs | closest | Eggs, Liquid eggs, !Sliced bacon, !Ham
no shrimp in the kelaguen | closest | Chicken, !Shrimp
cant do shrimp, cod? | closest | Cod fillets, !Shrimp
no shrimp, bacon, ham? | need | !Shrimp, !Sliced bacon, !Ham
no shrimp, no bacon, any ham? | closest | Ham, !Shrimp, !Sliced bacon
no shrimp, cod | need | !Shrimp, !Cod fillets
okra is a no go, green beans? | closest | Green beans, !Okra
all seafood no lobster no crab | closest | Shrimp, Cod fillets, !Lobster tails, !Crab legs
tbone steak | match | T-bone steaks
2 cs tbone steak | match | T-bone steaks
need tbone steak for friday | match | T-bone steaks
beef short plate | closest | Beef short ribs
short plate | closest | Beef short ribs
beef plate ribs | closest | Beef short ribs
paper plates | paper
lunch plates | paper
beef stir fry strips | closest | Beef fajita strips
all beef hot dogs | closest | Ground beef, Beef patties, !Pork sausage
Diamond G rice | closest | Rice | Our past orders don’t list brands. Ask us about Diamond G.
gold medal flour | closest | Flour | Our past orders don’t list brands. Ask us about Gold Medal.
i already have shrimp just need cod | closest | Cod fillets, !Shrimp
we have enough rice, need flour and sugar | closest | Flour, Sugar, !Rice
we have beef ribeye, need 3 more cases | closest | Beef ribeye
chicken instead of shrimp | closest | Chicken, !Shrimp
instead of salmon can we get halibut | closest | Halibut steaks, !Salmon fillets
chicken breast - no thighs - 5 cs | closest | Chicken breasts, !Chicken thighs
shrimp? not today | need | !Shrimp
ham or okra? nah | need | !Ham, !Okra
i'm off shrimp | need | !Shrimp
we're off island, need eggs | match | Eggs, Liquid eggs
enough chicken for now, could use some pork | closest | Sliced bacon, !Chicken
we have rice, just need shrimp | closest | Shrimp, !Rice
minute maid oj 12 ct | closest | Orange juice | Our past orders don’t list brands. Ask us about Minute Maid.
whole birds | none
a mission lunch, need rice | match | Rice
mission tortillas | closest | Tortillas | Our past orders don’t list brands. Ask us about Mission.
if you don't have shrimp, cod is fine | question | Shrimp
shrimp is out, need 3 cases | closest | Shrimp
raisin bran without raisins | need | !Raisins
# Round ten
No shrimp or⏎lobster, just milk | closest | Milk, !Shrimp, !Lobster tails
No milk or⏎eggs | need | !Eggs, !Milk
2 cases wings, 1 case rice, no shrimp or⏎lobster | closest | Chicken wings, Rice, !Lobster tails
shrimp is off the list, rice please | closest | Rice, !Shrimp
No baboy, manok lang | closest | Chicken, !Sliced bacon, !Shrimp
ayaw ko ng hipon, isda lang | closest | Cod fillets, !Shrimp
No skim milk, just regular milk | closest | Milk, Chocolate milk, !Dry milk
Seafood except crab | closest | Shrimp, Lobster tails, !Crab legs
We don't eat pork. Need ground beef 20 lb and chicken thighs 40 lb | closest | Ground beef, Chicken thighs, !Pork loin
no shellfish, need cod | closest | Cod fillets, !Shrimp
allergic to shellfish, need cod | need | !Cod fillets
No pork, chicken thighs, rice | need | !Chicken thighs, !Rice
eggs, no cheese, butter | closest | Eggs, Liquid eggs, Butter, !Cheese, !Cream cheese
Party platter | dish | Ham
fruit platter | closest | Produce
paper platters | paper
reef fish | closest | Salmon fillets
50lb sack rice | match | Rice, !Candy
sack rice | match | Rice
rice 50 lb sack | match | Rice
25lb sack flour | match | Flour
no pork - beef and chicken only | closest | Beef rib, !Pork loin
without shrimp — lobster and crab only | closest | Lobster tails, Crab legs, !Shrimp
no pork. beef and chicken | need | !Beef rib, !Chicken
Hey boss, you guys got chicken wings, ranch, and potatoes this week? | match | Chicken wings, Ranch dressing, Potatoes
Looking to restock our kitchen — 4 cases boneless chicken breasts, 2 cases pork spareribs, 50lb rice, salad oil | closest | Chicken breasts, Pork spareribs, Rice, Salad oil, !Chicken thighs
skip shrimp. Rice and 1 case of eggs | closest | Rice, Eggs, !Shrimp
shrimp 86, rice 2 cs | closest | Rice, !Shrimp
yo, what's good for a bbq saturday? need ribs and hot dogs | closest | Beef rib, Beef short ribs, Pork spareribs, Pork sausage
Hi, we're a daycare in Dededo and we go through a lot of milk, cereal and apple juice | closest | Milk, Chocolate milk, Dry milk, Cereal
Our restaurant is out of salmon and cod, can you help? | closest | Salmon fillets, Cod fillets
We're doing breakfast for 200: eggs, sausage, pancakes, syrup | closest | Eggs, Liquid eggs, Pork sausage, Waffles
Good pm, available po ba ang chicken quarters at pork chops? | closest | Chicken quarters, Pork chops
Dear sales team, kindly provide pricing for beef brisket and pork loin | closest | Beef brisket, Pork loin
do you deliver? need seafood, my kid is allergic to shrimp | need | !Shrimp, !Lobster tails
what's good this week? need fish, no salmon | closest | Cod fillets, !Salmon fillets
no chicken please, beef instead | closest | Beef rib, !Chicken
not shrimp, chicken instead | closest | Chicken, !Shrimp
take shrimp off and put chicken on | closest | Chicken, !Shrimp
rice but let's drop the chicken | closest | Rice, !Chicken
can you leave out the chicken and send just rice instead | closest | Rice, !Chicken
don't quote me for shrimp, just chicken | closest | Chicken, !Shrimp
no to the shrimp, yes to rice | closest | Rice, !Shrimp
NO: beef, pork, shrimp. YES: rice | closest | Rice, !Beef rib, !Pork loin, !Shrimp
rice only. we already have chicken | closest | Rice, !Chicken
need rice. we already have an account | question | Rice
no more milk. Can you send eggs? | closest | Eggs, !Milk
no more than 5 cases rice | closest | Rice
# Round eleven, wordings nobody had tried
country style ribs | closest | Pork spareribs
smoked turkey legs | closest | Turkey breast, !Chicken quarters, !Crab legs
hello po magkano po ang isang sakong bigas | match | Rice
magkano ang manok | match | Chicken
chicken yes, pork no tnx | closest | Chicken, !Pork loin, !Sliced bacon, !Ham
ham, milk and cookies no, thanks | need | !Ham, !Milk, !Cookies
2 cases rice, no thank you to the shrimp | closest | Rice, !Shrimp, !Breaded shrimp
please #10 can | match | Canned goods
no crab meat | need | !Crab legs
1/2 & 1/2 | closest | Creamer
chicken, nothing breaded | closest | Chicken, Chicken breasts, !Chicken nuggets, !Chicken tenderloins
`;

for (const { ask, foods } of HINTS) for (const id of foods?.split(" ") ?? []) if (!FOODS.some((food) => food.id === id)) misses.push(`${ask.slice(0, 30)}: no food called ${id}`);
holdsRuledOut();
preparedOut();
putPlainly();
changedMinds();
askedOnce();
catalog();
check("rice ".repeat(600).trim(), { kind: find("rice ".repeat(600)).kind });
check("chickenrice".repeat(280), { kind: "none" });
ticks();
everything();
browsing();
leftovers();
leaveOut();
noes();
lists();
howMuch();
laidOut();
politely();
eachKind();
inside();
pinned();
markedPC();
varieties();
animals();
onTheShelf();
lastLook();
nothingLost();
makers();
guesses();
besideRice();
justThat();
parties();
net();
precheck();
listed();
oddWords();
sayings();
everyday();
slipsOfTheFinger();
for (const text of CASES.split("\n").filter((one) => one && !one.startsWith("# "))) {
  const [typed, kind, foods = "", line] = text.replaceAll("⏎", "\n").split("|").map((part) => part.trim() || undefined);
  const names = foods.split(", ").filter(Boolean);
  check(typed, { kind, names: names.filter((name) => !name.startsWith("!")), not: names.filter((name) => name.startsWith("!")).map((name) => name.slice(1)), line });
}

console.log(`${checked - misses.length} of ${checked} searches right. ${messages} messages, ${dropped} words lost. ${pairs} searches for a food and another inside its name. ${leftOut} foods said to be left out.`);
if (misses.length > 0) {
  console.log(misses.join("\n"));
  process.exitCode = 1;
}
