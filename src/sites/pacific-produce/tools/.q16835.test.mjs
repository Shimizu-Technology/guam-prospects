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

/* 8. Anything typed besides the food is left over, so asking about the whole request comes first. */
const LEFTOVER = ["for 300 people", "without shells", "every week", "by Friday", "contain peanuts", "halal", "no salt", "delivered to Saipan", "20 cases", "price", "wheat free", "by the 5th", "under $30", "unsliced", "organic", "or similar", "80/20"];
for (const it of items) {
  for (const name of [it.name, it.names.at(-1)]) {
    for (const extra of LEFTOVER) {
      const got = hear(`${name} ${extra}`);
      if (got.kind === "foods") check(got.leftover, `"${name} ${extra}" says every word was understood`);
    }
  }
}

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
  for (const [form, want, no] of SAID)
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
  for (const name of NAMES) {
    const plain = hear(name);
    for (const form of ["u got A", "do yall have A", "can u send A"]) {
      const got = hear(form.replace("A", name));
      check(ids(got.matches).join() === ids(plain.matches).join() && !got.unsure && !got.unlisted?.length, `"${form.replace("A", name)}" isn't "${name}"`);
    }
    check(own.get(name).every((id) => ids(rows(hear(`We don't have a wholesale account yet, need 5 cs ${name}.`))).includes(id)), `no account yet loses ${name}`);
  }
  for (const place of ["Saipan", "Rota", "Tinian", "Palau", "Chuuk", "Pohnpei"]) for (const text of [`do u deliver to ${place}`, `do you deliver to ${place}?`, `can u ship to ${place}`]) check(hear(text).kind === "question", `${text} isn't a question`);
}

for (const text of failed.slice(0, 600)) console.log(`✗ ${text}`);
console.log(`${count - failed.length} of ${count} right`);
process.exit(failed.length > 0 ? 1 : 0);
