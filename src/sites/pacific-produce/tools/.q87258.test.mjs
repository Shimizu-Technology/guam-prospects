/**
 * Checks what the food list answers. Run it from anywhere:
 *   node src/sites/pacific-produce/tools/find.test.mjs
 *
 * find.cases.txt: search = lines that match ~ close ones ^ flavor only. "-" means nothing at all.
 * hear.cases.txt: search = kind | lines that match ~ close ones.
 * no.cases.txt: ways to rule a food out.
 * orders.cases.txt: order = lines shown | what's named as not found.
 * unsure.cases.txt: sentences that turn X down without a "no". plain.cases.txt: orders that must never be taken for one.
 *   kind is foods, list, need, question or none.
 * The first match has to come first. An id can be cut short as long as it's still one item.
 */
import fs from "node:fs";
import { splitOrder } from "../../../kit/order.ts";
import { makeFinder } from "../find.ts";

const items = JSON.parse(fs.readFileSync(new URL("../items.json", import.meta.url), "utf8"));
const read = (name) => fs.readFileSync(new URL(name, import.meta.url), "utf8").split("\n").filter((line) => line.trim() && !line.startsWith("//"));
const { find, hear, namesAnother } = makeFinder(items);
let count = 0;
const failed = [];
const check = (ok, text) => {
  count += 1;
  if (!ok) failed.push(text);
};
const ids = (list) => list.map((it) => it.id);
const idFor = (short) => {
  const exact = items.find((it) => it.id === short);
  const starts = items.filter((it) => it.id.startsWith(short));
  if (!exact && starts.length !== 1) throw new Error(`"${short}" is ${starts.length} items`);
  return (exact ?? starts[0]).id;
};
const PLAIN = new Set("broccoli-florets-frozen carrots-frozen cut-green-beans-frozen peas-frozen whole-kernel-corn-frozen mini-corn-on-the-cob brown-rice-enriched".split(" "));
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
const rows = (heard) => [...heard.matches, ...heard.near];
const reach = (text) => ids(rows(hear(text)));
const drawn = (heard) => [...rows(heard), ...(heard.exact ?? [])];
const rowText = (it) => `${it.name} ${it.says ?? ""} ${it.pack ?? ""}`;
const plainName = (it) => it.name.toLowerCase().replace(/ \(.*\)/, "").replace(/,.*| or .*/, "").replace("purée", "puree");
const sameFood = (it, x) => x.toLowerCase().split(/[^a-zé]+/).every((w) => new RegExp(`\\b${w.replace(/(?<=o|ch)es$|s$/, "")}(?:e?s)?\\b`).test(rowText(it).toLowerCase().replace("purée", "puree")));
/** Everything the buyer sees printed about one line. */


const sample=(all)=>{const a=[...all]; const k=a.filter(()=>Math.random()<1/20); return k.length?k:[a[Math.floor(Math.random()*a.length)]];};
/* 41. A greeting or thanks in front or behind changes nothing, over every search in these files that leaves something out. */
{
  const seen = (heard) => `${heard.kind} ${ids(rows(heard)).sort().join()}`;
  const noes = ["./hear.cases.txt", "./orders.cases.txt"].flatMap((file) => read(file).map((line) => line.slice(0, line.lastIndexOf(" = ")).replaceAll("\\n", "\n"))).filter((text) => /\b(?:no|not|without|except|skip|minus|hold)\b|n't\b/i.test(text));
  noes.forEach((no, i) => {
    const plain = seen(hear(no));
    const words = ["please", "thanks", "tnx", "hi"];
    // "No wings, thighs please" is an ask because of the "please".
    const two = /^\W*no [^,.\n]+, [^,.\n]+$/i.test(no);
    for (const text of [`${words[i % 4]} ${no}`, `${words[(i + 1) % 4]}, ${no}`, ...(two ? [] : [`${no} ${words[(i + 2) % 4]}`, `${no}, ${words[(i + 3) % 4]}`])]) check(seen(hear(text)) === plain, `${JSON.stringify(text)} shows ${seen(hear(text))}, not ${plain}`);
  });
}

/* 42. A word nobody knows in front of a food is taken for its brand: the food is shown and the brand asked about. Never a word that turns the food down. */
{
  const foods = [["portuguese sausage", "portuguese-sausage"], ["luncheon meat", "luncheon-meat"], ["hotdog", "frankfurters"], ["chili", "chili"], ["bacon", "bacon"], ["corned beef", "corned-beef"], ["fish sticks", "fish-sticks"], ["macaroni", "macaroni"], ["raisins", "raisins"], ["peanut butter", "peanut-butter"]];
  for (const brand of sample(["redondo", "ma ling", "purefoods", "zippys", "zippy's", "mirabel", "tostino", "gortons", "kahiki", "van holten", "marukan", "frisco bay", "delmarva", "oxford", "bristol farms"])) for (const [food, id] of foods) for (const text of [`${brand} ${food}`, `2 cs ${brand} ${food}, 1 cs celery`]) {
    const got = hear(text);
    check(got.kind === "foods" && !got.unsure && got.brand && ids(rows(got)).some((one) => one.startsWith(id)), `"${text}" shows ${ids(rows(got)).join(" ") || "nothing"}${got.brand ? "" : " and no word on the brand"}`);
  }
  for (const no of sample("yank yeet chuck dump bin trash axe ban veto halt pause purge erase delete ditch scrap toss nuke hate detest despise ayaw huwag nada nein bye adios spoiled expired unwanted removing canceled skipp forgt".split(" "))) for (const [food, id] of foods) {
    const got = hear(`${no} ${food}`);
    check(!drawn(got).some((it) => it.id.startsWith(id)), `"${no} ${food}" shows ${id}`);
  }
}

/* 43. A short word that is a food never becomes a brand. */
for (const word of sample("parm ham jam yam lamb clam rice peas pear plum lime kale leek beet corn tuna oats milk eggs egg nori miso mayo salt soy tofu taro ube figs dates beans bread buns cod crab roe brie feta soda tea cola pita naan nuts malt mint dill sage thyme curry cumin chard squid prawn steak veal duck goose liver tripe suet lard ghee whey yeast bran".split(" "))) for (const text of [word, `2 cs ${word}`, `2 cs celery, 3 cs ${word}`]) {
  const got = hear(text);
  check(!got.brand && (rows(got).some((it) => rowText(it).toLowerCase().includes(word.replace(/s$/, "")) || [...it.names, ...(it.near ?? [])].some((name) => name.includes(word.replace(/s$/, "")))) || !drawn(got).some((it) => it.id !== "celery") || (got.unlisted ?? []).join(" ").includes(word)), `"${text}" shows ${ids(rows(got)).join(" ")}${got.brand ? " as a brand" : ""}`);
}

/* 44. How it's served never joins the next word, and it's never said to be missing. */
for (const dish of sample(["fiesta plates", "party trays", "platters of", "bento", "hotel pans of", "catering trays of", "lunch plates"])) for (const food of ["chicken", "bacon and carrots", "chicken wings", "broccoli and celery", "fruit"]) {
  const plain = reach(food).sort().join();
  const got = hear(`${dish} ${food}`);
  check(ids(rows(got)).sort().join() === plain && !got.unlisted?.length, `"${dish} ${food}" shows ${ids(rows(got)).join(" ")}, not ${plain}${got.unlisted?.length ? `, and names ${got.unlisted}` : ""}`);
}

/* 45. How it's cooked, asked about the food, is never something to buy. */
for (const how of sample("fully really actually already completely totally thoroughly partly properly lightly mostly usually normally still freshly".split(" "))) for (const cooked of ["cooked", "thawed", "steamed", "smoked", "cured", "baked"]) for (const [food, id] of [["ham", "pullman-ham-cooked"], ["bacon", "bacon-pre-cooked"], ["turkey roll", "turkey-roll"]]) {
  const got = hear(`is your ${food} ${how} ${cooked}? need 6`);
  check(!got.unlisted?.length && !got.unsure && ids(rows(got)).includes(id), `"is your ${food} ${how} ${cooked}? need 6" shows ${ids(rows(got)).join(" ")} and names ${got.unlisted ?? got.unsure}`);
}

/* 46. "Bacon, no onions": the food they named is shown, and the page says what to ask. An allergy, a diet, "without" and "free" still list nothing made. */
for (const [food, id] of sample([["bacon", "bacon-pre-cooked"], ["chicken wings", "chicken-wings-frozen"], ["beef patties", "beef-patties"], ["macaroni", "macaroni"]])) {
  for (const no of ["onions", "garlic", "eggs", "cheese"]) {
    // Egg may be what holds a patty together, so that one is named and not shown.
    if (id === "beef-patties" && no === "eggs") continue;
    for (const text of [`${food}, no ${no}`, `no ${no}, need ${food}`, `romaine, ${food}. no ${no}`]) {
      const got = hear(text);
      check(ids(rows(got)).includes(id) && got.without?.join() === no, `"${text}" shows ${ids(rows(got)).join(" ")} and leaves out ${got.without}`);
    }
    for (const text of [`${food}, ${no} allergy`, `${food} without ${no}`, `${food} ${no.replace(/s$/, "")} free`, `${food}, no ${no}, allergic`, `vegan ${food}, no ${no}`]) check(!ids(drawn(hear(text))).includes(id), `"${text}" shows ${food}`);
  }
  for (const no of ["peanuts", "nuts", "gluten", "soy", "wheat"]) check(!ids(drawn(hear(`${food}, no ${no}`))).includes(id), `"${food}, no ${no}" shows ${food}`);
}
for (const no of sample(["pork", "beef", "seafood", "fish", "poultry"])) for (const text of [`meat, no ${no}`, `no ${no}, need meat`, `rice and meat, no ${no}`]) {
  const got = hear(text);
  const kind = { pork: /pork|ham|bacon/i, beef: /beef/i, seafood: /tuna|fish/i, fish: /tuna|fish/i, poultry: /chicken|turkey/i }[no];
  check(rows(got).length > 3 && !drawn(got).some((it) => kind.test(rowText(it))), `"${text}" shows ${ids(drawn(got)).join(" ")}`);
  if (/pork|beef|poultry/.test(no)) check(!drawn(got).some((it) => /bologna|salami|frankfurters|luncheon|portuguese|hot-links/.test(it.id)), `"${text}" shows a blend`);
}
for (const text of sample(["halal meat, no pork", "we don't eat pork, need chicken", "pork free chicken wings", "muslim school, no pork, need chicken"])) check(rows(hear(text)).length === 0, `"${text}" lists ${reach(text)}`);

/* 47. The "no" said after the food ("bacon is the one I don't want"), in brackets, or as a minus, over pairs from all over the list. */
{
  const NAMES = "bacon,romaine,celery,bananas,tuna,macaroni,popcorn,broccoli,carrots,salami,bologna,potatoes,kiwi,watermelon,honeydew,oranges,pears,red apples,grapes,cauliflower,cucumbers,green cabbage,iceberg,chicken thighs,chicken wings,beef patties,stew meat,ground turkey,turkey roll,brown rice,oatmeal,raisins,fruit snacks,peanut butter,mayonnaise,fish sticks,applesauce,fruit cocktail,cornstarch,shortening,brown sugar,hot dogs,portuguese sausage,pullman ham,tomato sauce,mushrooms,olives,corned beef hash,spam,rigatoni,maple syrup,peas,green beans,mixed vegetables,green onions,vegetable oil,orange juice,beef base,red bell peppers,pork and beans,chili with beans".split(",");
  const own = new Map(NAMES.map((name) => [name, ids(rows(hear(name)))]));
  const words = (name) => name.split(" ");
  const apart = (a, b) => !own.get(a).some((id) => own.get(b).includes(id)) && !words(a).some((w) => words(b).includes(w));
  // What's shown, what's never shown.
  const SAID = [
    ["A is the one I don't want. B please.", "B", "A"],
    ["A are the ones we don't want, B please", "B", "A"],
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
    ["A + B - C", "AB", "C"],
    ["2 cs A, 1 cs B for our new place in Tumon. Opening Jan 15. Thanks! - Ben", "AB", ""],
  ];
  let seed = 11;
  const pick = () => NAMES[Math.floor(((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x80000000) * NAMES.length)];
  for (const [form, want, no] of sample(SAID))
    for (let i = 0; i < 40; i += 1) {
      let [A, B, C] = [pick(), pick(), pick()];
      while (!apart(A, B) || !apart(A, C) || !apart(B, C)) [A, B, C] = [pick(), pick(), pick()];
      const foods = { A, B, C };
      const text = form.replace(/\b[ABC]\b/g, (x) => foods[x]);
      const got = hear(text);
      const seen = ids(rows(got));
      check([...no].every((x) => !own.get(foods[x]).some((id) => seen.includes(id))), `${JSON.stringify(text)} shows what they turned down: ${seen}`);
      // A mix of vegetables, fruit or meat may hold what they said no to. Then it's left off, and named.
      const mixed = (name) => ["mixed vegetables", "fruit cocktail", "fruit snacks", "chili with beans", "pork and beans", "corned beef hash", "salami", "bologna", "hot dogs", "spam", "portuguese sausage", "mayonnaise", "beef base", "fish sticks", "beef patties"].includes(name) && no;
      check([...want].every((x) => mixed(foods[x]) || own.get(foods[x]).some((id) => seen.includes(id))), `${JSON.stringify(text)} loses ${want}: ${got.kind} ${seen}`);
      if (/Ben$/.test(form)) check(!got.unlisted?.length, `${JSON.stringify(text)} names ${got.unlisted}`);
    }
  for (const name of sample(NAMES)) {
    const plain = hear(name);
    for (const form of ["u got A", "do yall have A", "can u send A"]) {
      const got = hear(form.replace("A", name));
      check(ids(got.matches).join() === ids(plain.matches).join() && !got.unsure && !got.unlisted?.length, `"${form.replace("A", name)}" isn't "${name}"`);
    }
    check(own.get(name).some((id) => ids(rows(hear(`We don't have a wholesale account yet, need 5 cs ${name}.`))).includes(id)), `no account yet loses ${name}`);
  }
  for (const place of sample(["Saipan", "Rota", "Tinian", "Palau", "Chuuk", "Pohnpei"])) for (const text of [`do u deliver to ${place}`, `do you deliver to ${place}?`, `can u ship to ${place}`]) check(hear(text).kind === "question", `${text} isn't a question`);
}

/* 48. A name or a place around an order, a verb that keeps one food and cancels another, and "the … one", over pairs from all over the list. */
{
  const NAMES = "bacon,romaine,celery,bananas,tuna,macaroni,popcorn,broccoli,carrots,potatoes,kiwi,watermelon,cantaloupe,oranges,pears,cauliflower,cucumbers,green cabbage,chicken thighs,chicken wings,pullman ham,cornstarch,baking powder,shortening,grapes".split(",");
  const own = new Map(NAMES.map((name) => [name, ids(rows(hear(name)))]));
  const apart = (a, b) => !own.get(a).some((id) => own.get(b).includes(id)) && !a.split(" ").some((w) => b.split(" ").includes(w));
  let at = 0;
  const pairs = () => {
    for (;;) {
      const [A, B] = [NAMES[at % NAMES.length], NAMES[(at * 7 + 3) % NAMES.length]];
      at += 1;
      if (apart(A, B)) return [A, B];
    }
  };
  const both = (text, want, no) => {
    const seen = ids(rows(hear(text)));
    check(want.every((name) => own.get(name).some((id) => seen.includes(id))), `${JSON.stringify(text)} loses ${want}: ${seen}`);
    check(no.every((name) => !own.get(name).some((id) => seen.includes(id))), `${JSON.stringify(text)} shows ${no}: ${seen}`);
  };
  for (const drop of sample(["cancel", "hold", "drop", "lose", "nix", "scratch"]))
    for (const keep of ["keep", "double", "send", "add", "give us"])
      for (let i = 0; i < 6; i += 1)
        for (const form of [`${drop} the A ${keep} the B`, `${drop} the A, ${keep} the B`, `${keep} the B, ${drop} the A`, `${keep} the B ${drop} the A`]) {
          const [A, B] = pairs();
          both(form.replace(/\bA\b/, A).replace(/\bB\b/, B), [B], [A]);
        }
  const SIGNED = ["2 cs A, 1 cs B -Joe", "2 cs A, 1 cs B - Joe", "2 cs A, 1 cs B (Joe @ Proa)", "2 cs A, 1 cs B. Thanks! -Joe at Proa", "2 cs A, 1 cs B, Maria from Jeff's", "Mosa's - 2 cs A, 1 cs B", "2 cs A, 1 cs B - Ray, Harbor Grill", "2 cs A, 1 cs B. thanks! Mia @ Blue Reef Cafe", "2 cs A, 1 cs B, deliver to 123 Marine Corps Dr"];
  for (const form of sample(SIGNED))
    for (let i = 0; i < 25; i += 1) {
      const [A, B] = pairs();
      both(form.replace(/\bA\b/, A).replace(/\bB\b/, B), [A, B], []);
    }
  for (const name of sample(NAMES)) {
    both(`no ${name} left, send 4`, [name], []);
    both(`no ${name} on the shelf, need 3 cases: ${name}`, [name], []);
    both(`can you drop 5 cases ${name} tomorrow`, [name], []);
  }
  // Whether the sheet asks "Keep it on the message?" It does for another food, and never for an amount, a date or a note.
  const picked = (id) => ({ item: items.find((it) => it.id === id) });
  for (const text of sample(["make that 2 cs kiwi only", "kiwi instead", "change it to kiwi", "no bananas, just kiwi", "2 cs broccoli", "swap for pears", "scratch that, 2 cs oranges", "how much for bacon", "make that shrimp"])) check(namesAnother(text, picked("bananas")), `"${text}" isn't seen as another food than bananas`);
  const ADDS = "2 cs|make that 2 cs only|need by Friday|need this by Jan 5|for our store in Tumon|deliver to 123 Marine Corps Dr|2 cs bananas|2 cs bananas and 1 cs kiwi|also 2 cs kiwi|green ones please|yellow, not green|how many in a case?|need 40 lb by Monday morning|what size box|5|for banana bread|for fruit salad|for the school lunch program, 200 kids|-Joe|call Fish Eye front desk|not frozen|is it in stock|change to 3 cs|ripe ones for Saturday";
  for (const text of sample(ADDS.split("|"))) check(!namesAnother(text, picked("bananas")), `"${text}" is seen as another food than bananas`);
  for (const [id, text] of sample([["chicken-thighs-frozen", "dark meat ok"], ["chicken-thighs-frozen", "for chicken curry"], ["vegetable-oil-5-gallon", "for frying chicken"], ["tuna-water-packed", "not in oil"], ["bacon-pre-cooked", "not smoked"], ["ground-turkey", "for burgers"]])) check(!namesAnother(text, picked(id)), `"${text}" is seen as another food than ${id}`);
  check(namesAnother("make that 2 cs carrots", { about: "Seafood" }) && !namesAnother("by Friday", { about: "Seafood" }), "a kind of food isn't told from another food");
  // "No bananas please", on a message about bananas, asks too. "No stickers" doesn't.
  for (const it of sample(items)) for (const form of ["no X please", "cancel the X", "get rid of the X"]) {
    const text = form.replace("X", it.name.replace(/, .*$/, "").replace(/ \(.*\)$/, "").toLowerCase());
    check(namesAnother(text, { item: it }), `"${text}" on ${it.id} isn't asked about`);
  }
  for (const text of sample(["no brown spots", "no rush", "no stickers", "bananas, no lids", "2 cs bananas, no substitutes", "bananas not green", "no plastic please"])) check(!namesAnother(text, picked("bananas")), `"${text}" is read as turning bananas down`);
}

/* 49. Done with it, not yet, a list under a "no", everything but, swaps, and a "no" to the only way a food is listed. */
{
  const NAMES = "bacon,romaine,celery,bananas,macaroni,popcorn,broccoli,carrots,potatoes,kiwi,watermelon,cantaloupe,oranges,pears,cauliflower,cucumbers,green cabbage,chicken thighs,chicken wings,pullman ham,cornstarch,baking powder,grapes,stew meat,rigatoni".split(",");
  const own = new Map(NAMES.map((name) => [name, ids(rows(hear(name)))]));
  const apart = (a, b) => !own.get(a).some((id) => own.get(b).includes(id)) && !a.split(" ").some((w) => b.split(" ").includes(w));
  const FORMS = ["im good on A just the B", "I'm good on A, just the B", "we're all good on A, B please", "we're set on A just B", "we're set on A, B", "loaded with A, just the B", "we're loaded with A so just the B", "just the B, im good on A", "A next month, B now", "B now, A next month", "B, A not till friday", "A later, B now", "2 cs B now, A next month", "next month A, now B", "swap the A for B", "switch from A to B", "replace A with B", "B instead of A", "swap in B for A", "instead of A, B", "instead of the A can we get B", "instead of A send B please", "no A: B"];
  for (const form of sample(FORMS))
    for (const [i, A] of NAMES.entries())
      for (const step of [1, 7, 12]) {
        const B = NAMES[(i + step) % NAMES.length];
        if (!apart(A, B)) continue;
        const text = form.replace(/\bA\b/, A).replace(/\bB\b/, B);
        const got = hear(text);
        const seen = ids(rows(got));
        check(got.kind === "foods" && !got.unsure && own.get(B).some((id) => seen.includes(id)), `${JSON.stringify(text)} loses ${B}: ${got.kind}`);
        check(!own.get(A).some((id) => seen.includes(id)), `${JSON.stringify(text)} shows ${A}`);
        if (/^(?:swap|switch|replace|B instead|instead)/.test(form)) check(got.leftOut?.length > 0, `${JSON.stringify(text)} doesn't say what it left out`);
        // "We left out Bananas" is only said when no row is called that.
        check(!(got.leftOut ?? []).some((name) => rows(got).some((it) => it.name.toLowerCase().includes(name.toLowerCase()))), `${JSON.stringify(text)} says it left out ${got.leftOut}, and shows it`);
      }
  const everyRow = items.map((it) => it.name.replace(/, .*$/, "").replace(/ \(.*\)$/, "").toLowerCase());
  for (const no of sample([...NAMES, ...everyRow])) for (const form of ["everything except X", "everything but X", "all but the X", "everything minus X"]) {
    const text = form.replace("X", no);
    const got = hear(text);
    if (got.kind === "need") {
      check(/butter|egg|milk|fish|pork|cheese|nut/.test(no) && !/peanut|beans/.test(no), `${JSON.stringify(text)} is empty`);
      continue;
    }
    const seen = ids(got.matches);
    check(got.byGroup && got.leftOut?.length > 0 && got.matches.length > 30, `${JSON.stringify(text)} isn't the rest of the list`);
    check(!got.matches.some((it) => it.name.toLowerCase().includes(no)), `${JSON.stringify(text)} still shows it`);
    // Every row is shown, left out by name, or named as left off to be safe.
    const told = new Set([...seen, ...ids(got.held ?? [])]);
    const silent = items.filter((it) => !told.has(it.id) && !hear(no).matches.includes(it) && !hear(no).near.includes(it));
    check(silent.length === 0, `${JSON.stringify(text)} drops ${ids(silent)} without a word`);
  }
  for (const [group, id] of sample([["vegetables", "vegetable"], ["fruit", "fruit"], ["canned goods", "canned"], ["pantry", "pantry"], ["meat", "protein"], ["the vegetables", "vegetable"]])) for (const but of ["except", "but", "minus"]) {
    const got = hear(`everything ${but} ${group}`);
    check(got.byGroup && !got.matches.some((it) => it.group === id && !/^fish/i.test(it.name)), `everything ${but} ${group} shows ${got.kind}`);
  }
  for (const text of sample(["no pork: corned beef, tuna", "no fish: carrots, tuna", "no eggs: bacon, ham", "everything except pork", "everything except fish", "everything except nuts", "everything except eggs", "cancel everything but the bananas", "don't swap the bananas for kiwi"])) check(hear(text).kind === "need", `${text} is answered with rows`);
  const ONLY = [["pineapple not canned", "canned pineapple", "fresh"], ["rice not brown", "brown rice", "other rice"], ["juice no orange", "orange juice", "other juice"], ["fresh pineapple only", "canned pineapple", "fresh"], ["peas not frozen", "frozen peas", "fresh"], ["apples not red", "red apples", "other apples"], ["macaroni not whole wheat", "whole wheat macaroni", "other macaroni"], ["olives not pitted", "pitted olives", "other olives"], ["frozen bananas only", "fresh bananas", "frozen"], ["canned peas not frozen", "frozen peas", "canned"], ["canned corn not frozen", "frozen corn", "canned"]];
  for (const [text, listed, ask] of sample(ONLY)) check(hear(text).only?.listed === listed && hear(text).only.ask === ask, `${text} says ${JSON.stringify(hear(text).only)}`);
  for (const [text, name] of sample([["soy sauce low sodium only", "soy sauce"], ["frozen berries no strawberries", "berries"], ["soda no coke", "soda"]])) check(hear(text).kind === "none" && hear(text).unlisted?.join() === name, `${text} doesn't name ${name}`);
  check(ids(hear("corn cob not kernels").exact ?? []).join() === "mini-corn-on-the-cob", "corn cob not kernels isn't the mini corn");
  // Every way a food can come, said no to and asked for alone: an answer each time, and never the way they turned down.
  const WAYS = "canned frozen fresh cooked sliced whole ground pitted red green yellow white brown seedless".split(" ");
  const NOUNS = "turkey,bacon,beef patties,hot dogs,chicken thighs,onions,broccoli,cabbage,carrots,cauliflower,lettuce,bell peppers,potatoes,tomatoes,green beans,peas,corn,apples,bananas,grapes,oranges,pears,rice,macaroni,mushrooms,olives,peaches,pineapple".split(",");
  for (const food of sample(NOUNS)) for (const way of WAYS) {
    for (const text of [`${food} not ${way}`, `${food}, not the ${way} ones`]) {
      const got = hear(text);
      check(got.kind !== "need" || got.only, `${text} is empty`);
      check(!rows(got).some((it) => ` ${it.name.toLowerCase().replace(/[^a-z]+/g, " ")} `.includes(` ${way} `) || it.state === way), `${text} shows ${ids(rows(got))}`);
    }
  }
}

/* 50. Yes and no after each food, notes about the delivery, how to pack it, "no substitutes", and one food over another. */
{
  const NAMES = "bacon,romaine,celery,bananas,macaroni,popcorn,broccoli,carrots,potatoes,kiwi,watermelon,oranges,pears,cauliflower,green cabbage,chicken thighs,chicken wings,pullman ham,cornstarch,grapes,rigatoni,orange juice,tomato puree,peanut butter,raisins".split(",");
  const own = new Map(NAMES.map((name) => [name, ids(rows(hear(name)))]));
  const apart = (a, b) => !own.get(a).some((id) => own.get(b).includes(id)) && !a.split(" ").some((w) => b.split(" ").includes(w));
  // Each form, what has to show and what mustn't.
  const FORMS = [
    ...["A(no) B(yes)", "A (no), B (yes)", "A: no B: yes", "A: no\nB: yes", "A=no B=yes", "A no B yes", "B yes A no", "B(yes) A(no)", "minus A: 2 cs B", "w/o A: 2 cs B", "no A, B instead", "A is too expensive, B instead", "get rid of the A, add B", "get rid of A and add 2 cs B", "A next week, B now", "we never use A. what B do you have"].map((form) => [form, "B", "A"]),
    ...["2 cs A before Friday", "2 cs A, call before delivery - ask for Joe", "5 cs A. Invoice to Joe's Diner", "im a private chef need 2 A", "3 cs A for Friday. Call Mike.", "3 cs A. Call Mike.", "circle k tamuning A 2 cs", "A deliver to Pay-Less Maite", "2 cs A, no substitutes", "2 cs A, no substitutions", "2 cs A, no alternatives"].map((form) => [form, "A", ""]),
    ...["bags", "lids", "straws", "napkins", "labels", "ice", "plastic bags"].flatMap((packing) => [`A and B, no ${packing}`, `2 cs A, 1 cs B, no ${packing} please`, `no ${packing} just A and B`]).map((form) => [form, "AB", ""]),
    ...["no lobsters just A and B", "need drinks for fiesta this weekend: A, B", "need food for the party: A, B"].map((form) => [form, "AB", ""]),
    ...["don't swap A for B", "you sent B instead of A"].map((form) => [form, "", "AB"]),
  ];
  for (const [form, wanted, refused] of sample(FORMS))
    for (const [i, A] of NAMES.entries())
      for (const step of [1, 8, 13]) {
        const B = NAMES[(i + step) % NAMES.length];
        if (!apart(A, B)) continue;
        const food = { A, B };
        const text = form.replace(/\b[AB]\b/g, (letter) => food[letter]);
        const got = hear(text);
        const seen = ids(rows(got));
        for (const letter of wanted) check(got.kind === "foods" && !got.unsure && own.get(food[letter]).some((id) => seen.includes(id)), `${JSON.stringify(text)} loses ${food[letter]}: ${got.kind}`);
        for (const letter of refused) check(!own.get(food[letter]).some((id) => seen.includes(id)), `${JSON.stringify(text)} shows ${food[letter]}`);
        // Nobody's name, no place and nothing about packing is a food we don't have.
        check(!got.unlisted?.some((name) => !/lobster/.test(name)), `${JSON.stringify(text)} says ${got.unlisted} isn't on the list`);
      }
  for (const [text, name] of sample([["canned corn, no substitutes", "canned corn"], ["tomato paste, no substitutions", "tomato paste"], ["bacon and tomato paste, no alternatives", "tomato paste"]])) {
    const got = hear(text);
    check(got.near.length === 0 && got.unlisted?.includes(name), `${text} still suggests ${ids(got.near)}`);
  }
}

/* 51. This time and last time, "besides", "if not", and what nobody buys. */
{
  const NAMES = "bacon,romaine,celery,bananas,macaroni,popcorn,broccoli,carrots,potatoes,kiwi,watermelon,oranges,pears,cauliflower,corn on the cob,chicken thighs,chicken wings,pullman ham,cornstarch,grapes,rigatoni,orange juice,tomato sauce,peanut butter,raisins".split(",");
  const own = new Map(NAMES.map((name) => [name, ids(rows(hear(name)))]));
  const apart = (a, b) => !own.get(a).some((id) => own.get(b).includes(id)) && !a.split(" ").some((w) => b.split(" ").includes(w));
  const FORMS = [
    ...["last time A, this time B", "last week 2 cs A, this week 3 cs B", "A last time, B this time", "the customers dont like A, send B", "nobody buys A, send B", "got A, wanted B", "do not include A with my B", "2 cs B. no A", "B. skip the A", "2 cs B, A later", "cancel A. keep B"].map((form) => [form, "B", "A"]),
    ...["besides A we also need B", "besides A we need B too", "A if you have it, if not B", "B if no A"].map((form) => [form, "AB", ""]),
    ["besides A what do you have", "", "A"],
    ["not a huge order, 2 cs A", "A", ""],
    ["dont want to run out of A", "A", ""],
  ];
  for (const [form, wanted, refused] of sample(FORMS))
    for (const [i, A] of NAMES.entries())
      for (const step of [2, 9, 14]) {
        const B = NAMES[(i + step) % NAMES.length];
        if (!apart(A, B)) continue;
        const food = { A, B };
        const text = form.replace(/\b[AB]\b/g, (letter) => food[letter]);
        const got = hear(text);
        const seen = ids(rows(got));
        for (const letter of wanted) check(got.kind === "foods" && !got.unsure && own.get(food[letter]).some((id) => seen.includes(id)), `${JSON.stringify(text)} loses ${food[letter]}: ${got.kind}`);
        for (const letter of refused) check(!own.get(food[letter]).some((id) => seen.includes(id)), `${JSON.stringify(text)} shows ${food[letter]}`);
        if (!refused) check(!got.leftOut?.length, `${JSON.stringify(text)} says it left out ${got.leftOut}`);
      }
  for (const text of sample(["crackers if no nuts", "popcorn if no peanuts", "canned fruit, no cherries"])) check(hear(text).kind === "need", `${text} is answered with rows`);
  check(ids(hear("fruit exclude bananas").matches).join() === ids(hear("fruit except bananas").matches).join() && hear("everything exclude onions").byGroup, "exclude isn't except");
}

for (const text of failed.slice(0, 80)) console.log(`✗ ${text}`);
console.log(`${count - failed.length} of ${count} right`);
process.exit(failed.length > 0 ? 1 : 0);
