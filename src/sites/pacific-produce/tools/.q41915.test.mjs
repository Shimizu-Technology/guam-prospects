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
const { find, hear } = makeFinder(items);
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

/* 42. A word nobody knows in front of a food is taken for its brand: the food is shown and the brand asked about. Never a word that turns the food down. */
{
  const foods = [["portuguese sausage", "portuguese-sausage"], ["luncheon meat", "luncheon-meat"], ["hotdog", "frankfurters"], ["chili", "chili"], ["bacon", "bacon"], ["corned beef", "corned-beef"], ["fish sticks", "fish-sticks"], ["macaroni", "macaroni"], ["raisins", "raisins"], ["peanut butter", "peanut-butter"]];
  for (const brand of ["redondo", "ma ling", "purefoods", "zippys", "zippy's", "mirabel", "tostino", "gortons", "kahiki", "van holten", "marukan", "frisco bay", "delmarva", "oxford", "bristol farms"]) for (const [food, id] of foods) for (const text of [`${brand} ${food}`, `2 cs ${brand} ${food}, 1 cs celery`]) {
    const got = hear(text);
    check(got.kind === "foods" && !got.unsure && got.brand && ids(rows(got)).some((one) => one.startsWith(id)), `"${text}" shows ${ids(rows(got)).join(" ") || "nothing"}${got.brand ? "" : " and no word on the brand"}`);
  }
  for (const no of "yank yeet chuck dump bin trash axe ban veto halt pause purge erase delete ditch scrap toss nuke hate detest despise ayaw huwag nada nein bye adios spoiled expired unwanted removing canceled skipp forgt".split(" ")) for (const [food, id] of foods) {
    const got = hear(`${no} ${food}`);
    check(!drawn(got).some((it) => it.id.startsWith(id)), `"${no} ${food}" shows ${id}`);
  }
}

/* 43. A short word that is a food never becomes a brand. */
for (const word of "parm ham jam yam lamb clam rice peas pear plum lime kale leek beet corn tuna oats milk eggs egg nori miso mayo salt soy tofu taro ube figs dates beans bread buns cod crab roe brie feta soda tea cola pita naan nuts malt mint dill sage thyme curry cumin chard squid prawn steak veal duck goose liver tripe suet lard ghee whey yeast bran".split(" ")) for (const text of [word, `2 cs ${word}`, `2 cs celery, 3 cs ${word}`]) {
  const got = hear(text);
  check(!got.brand && (rows(got).some((it) => rowText(it).toLowerCase().includes(word.replace(/s$/, "")) || [...it.names, ...(it.near ?? [])].some((name) => name.includes(word.replace(/s$/, "")))) || !drawn(got).some((it) => it.id !== "celery") || (got.unlisted ?? []).join(" ").includes(word)), `"${text}" shows ${ids(rows(got)).join(" ")}${got.brand ? " as a brand" : ""}`);
}

/* 44. How it's served never joins the next word, and it's never said to be missing. */
for (const dish of ["fiesta plates", "party trays", "platters of", "bento", "hotel pans of", "catering trays of", "lunch plates"]) for (const food of ["chicken", "bacon and carrots", "chicken wings", "broccoli and celery", "fruit"]) {
  const plain = reach(food).sort().join();
  const got = hear(`${dish} ${food}`);
  check(ids(rows(got)).sort().join() === plain && !got.unlisted?.length, `"${dish} ${food}" shows ${ids(rows(got)).join(" ")}, not ${plain}${got.unlisted?.length ? `, and names ${got.unlisted}` : ""}`);
}

/* 45. How it's cooked, asked about the food, is never something to buy. */
for (const how of "fully really actually already completely totally thoroughly partly properly lightly mostly usually normally still freshly".split(" ")) for (const cooked of ["cooked", "thawed", "steamed", "smoked", "cured", "baked"]) for (const [food, id] of [["ham", "pullman-ham-cooked"], ["bacon", "bacon-pre-cooked"], ["turkey roll", "turkey-roll"]]) {
  const got = hear(`is your ${food} ${how} ${cooked}? need 6`);
  check(!got.unlisted?.length && !got.unsure && ids(rows(got)).includes(id), `"is your ${food} ${how} ${cooked}? need 6" shows ${ids(rows(got)).join(" ")} and names ${got.unlisted ?? got.unsure}`);
}

/* 46. "Bacon, no onions": the food they named is shown, and the page says what to ask. An allergy, a diet, "without" and "free" still list nothing made. */
for (const [food, id] of [["bacon", "bacon-pre-cooked"], ["chicken wings", "chicken-wings-frozen"], ["beef patties", "beef-patties"], ["macaroni", "macaroni"]]) {
  for (const no of ["onions", "garlic", "eggs", "cheese"]) {
    for (const text of [`${food}, no ${no}`, `no ${no}, need ${food}`, `romaine, ${food}. no ${no}`]) {
      const got = hear(text);
      check(ids(rows(got)).includes(id) && got.without?.join() === no, `"${text}" shows ${ids(rows(got)).join(" ")} and leaves out ${got.without}`);
    }
    for (const text of [`${food}, ${no} allergy`, `${food} without ${no}`, `${food} ${no.replace(/s$/, "")} free`, `${food}, no ${no}, allergic`, `vegan ${food}, no ${no}`]) check(!ids(drawn(hear(text))).includes(id), `"${text}" shows ${food}`);
  }
  for (const no of ["peanuts", "nuts", "gluten", "soy", "wheat"]) check(!ids(drawn(hear(`${food}, no ${no}`))).includes(id), `"${food}, no ${no}" shows ${food}`);
}
for (const no of ["pork", "beef", "seafood", "fish", "poultry"]) for (const text of [`meat, no ${no}`, `no ${no}, need meat`, `rice and meat, no ${no}`]) {
  const got = hear(text);
  const kind = { pork: /pork|ham|bacon/i, beef: /beef/i, seafood: /tuna|fish/i, fish: /tuna|fish/i, poultry: /chicken|turkey/i }[no];
  check(rows(got).length > 3 && !drawn(got).some((it) => kind.test(rowText(it))), `"${text}" shows ${ids(drawn(got)).join(" ")}`);
  if (/pork|beef|poultry/.test(no)) check(!drawn(got).some((it) => /bologna|salami|frankfurters|luncheon|portuguese|hot-links/.test(it.id)), `"${text}" shows a blend`);
}
for (const text of ["halal meat, no pork", "we don't eat pork, need chicken", "pork free chicken wings", "muslim school, no pork, need chicken"]) check(rows(hear(text)).length === 0, `"${text}" lists ${reach(text)}`);

for (const text of failed.slice(0, 600)) console.log(`✗ ${text}`);
console.log(`${count - failed.length} of ${count} right`);
process.exit(failed.length > 0 ? 1 : 0);
