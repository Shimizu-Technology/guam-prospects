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

/* 36. "Only this now, that later": the one put off is never shown, in either order, and the one they want now is. */
const EVERY_FOOD = [...new Set(items.map((it) => (it.names.includes("bell pepper") || /noodles|peppers|oil,|snacks|cabbage|lettuce|frozen/i.test(it.name) ? it.name.replace(/ \(.*\)/, "").replace(/, /g, " ") : plainName(it)).toLowerCase()))];
for (const food of EVERY_FOOD) {
  const [now, nowId] = /celery/.test(food) ? ["oranges", "oranges"] : ["celery", "celery"];
  const off = hear(food).matches;
  for (const when of ["next month", "later", "next week", "another time"]) {
    for (const text of [`${now} only. ${food} ${when}`, `${food} ${when}. ${now} only`, `just ${now} for now, ${food} ${when}`, `${food} ${when}, just ${now} for now`]) {
      const got = hear(text);
      check(!drawn(got).some((it) => off.includes(it)) && ids(rows(got)).includes(nowId), `"${text}" shows ${ids(drawn(got)).join(" ") || "nothing"}${got.unsure ? ` and waits on ${got.unsure}` : ""}`);
    }
  }
}
for (const text of ["need bacon next week", "bacon next month please", "2 cs bacon next week"]) check(reach(text).includes("bacon-pre-cooked"), `"${text}" isn't an order`);

/* 37. "No X, how much for Y" is the same as "Y, no X": two kinds of one food, and two foods with nothing in common. */
const ASKS = ["need Y", "how much for Y", "do you have Y", "can I get Y", "send Y", "looking for Y", "we'll take Y", "just Y", "what's the price on Y", "Y only"];
const KIN = [
  ["chicken wings", "chicken thighs"], ["red cabbage", "green cabbage"], ["iceberg lettuce", "romaine lettuce"], ["green lettuce", "iceberg lettuce"], ["red bell peppers", "green bell peppers"], ["yellow bell peppers", "orange bell peppers"],
  ["brown sugar", "powdered sugar"], ["beef cup noodles", "chicken cup noodles"], ["tomato sauce", "tomato puree"], ["beef patties", "chicken patties"], ["frozen broccoli", "fresh broccoli"], ["frozen carrots", "fresh carrots"],
  ["beef stew meat", "beef top round"], ["macaroni", "rigatoni"], ["5 gallon oil", "1 gallon oil"], ["red cabbage", "green cabbage"], ["chicken base", "beef base"], ["ground turkey", "turkey roll"],
];
for (const [one, other] of [...KIN, ...KIN.map(([a, b]) => [b, a])]) {
  const [no, yes] = [hear(one).matches, ids(hear(other).matches)].map((list) => (Array.isArray(list) ? list : []));
  for (const text of [...ASKS.map((ask) => `no ${one}, ${ask.replace("Y", other)}`), `no ${one}. ${ASKS[0].replace("Y", other)}`, `${other}, no ${one}`, `no ${one}, ${other} please`]) {
    const got = hear(text);
    check(!drawn(got).some((it) => no.includes(it) && !yes.includes(it.id)) && ids(rows(got)).some((id) => yes.includes(id)), `"${text}" shows ${ids(drawn(got)).join(" ") || "nothing"}`);
  }
}
const APART = ["bananas", "celery", "bacon", "chicken wings", "macaroni", "raisins", "brown rice", "tomatoes"];
for (const [i, one] of APART.entries()) for (const other of [APART[(i + 3) % 8], APART[(i + 5) % 8]]) {
  const [no, yes] = [hear(one).matches, ids(hear(other).matches)];
  for (const text of [...ASKS.map((ask) => `no ${one}, ${ask.replace("Y", other)}`), `${other}, no ${one}`]) check(!drawn(hear(text)).some((it) => no.includes(it)) && reach(text).some((id) => yes.includes(id)), `"${text}" shows ${reach(text).join(" ") || "nothing"}`);
  // Two foods with nothing in common: "please" could be about both.
  check(!drawn(hear(`no ${one}, ${other} please`)).some((it) => no.includes(it)), `no ${one}, ${other} please: shows ${one}`);
}

/* 38. "Both fresh", "all of it canned", "everything frozen": the word is on every food in the order before a row is picked. */
{
  const comes = ["carrots", "broccoli", "corn", "green beans", "peas", "tomatoes", "chicken wings", "celery", "potatoes", "peaches", "pineapple", "mushrooms", "olives"];
  for (const state of ["fresh", "frozen", "canned"]) for (const [i, a] of comes.entries()) for (const b of comes.slice(i + 1)) {
    const that = [a, b].map((food) => hear(food).matches.filter((it) => it.state === state));
    if (that.some((list) => list.length === 0)) continue;
    for (const text of [`${a} and ${b}, both ${state}`, `both ${state}: ${a} and ${b}`, `2 cs ${a}, 3 cs ${b}, all ${state}`, `${a}, ${b}. all of it ${state}`, `${a}, ${b}, everything ${state} please`, `${a} and ${b} ${state} only`]) {
      const got = hear(text);
      check(rows(got).every((it) => it.state === state) && that.every((list) => list.some((it) => got.matches.includes(it))), `"${text}" shows ${ids(rows(got)).join(" ") || "nothing"}`);
    }
  }
}

/* 39. No record says what's in a bag of mixed vegetables or a fruit cocktail, so a "no" to any vegetable or fruit takes them out. */
for (const [asks, mixed, names] of [
  [["vegetables", "veggies", "frozen vegetables", "all vegetables"], ["mixed-vegetables-frozen"], "broccoli cauliflower carrots celery corn peas cabbage lettuce romaine cucumbers potatoes tomatoes spinach okra squash zucchini eggplant onions mushrooms asparagus kale beets radishes turnips|green beans|lima beans|bell peppers|red bell peppers|green onions|red cabbage|brussels sprouts"],
  [["fruit", "canned fruit", "all fruit"], ["fruit-cocktail"], "peaches pears grapes cherries pineapple apples oranges bananas mango papaya strawberries melon"],
]) {
  for (const name of names.split("|").flatMap((part, i) => (i === 0 ? part.split(" ") : [part]))) for (const ask of asks) for (const text of [`${ask}, no ${name}`, `${ask} except ${name}`, `${ask} but not ${name}`, `no ${name}. ${ask}`, `${ask} without ${name}`]) {
    const got = hear(text);
    check(!drawn(got).some((it) => mixed.includes(it.id)), `"${text}" shows ${mixed}`);
  }
}

/* 40. Every food of ours in every order here is shown or named, going by the names on the list and not by the search. */
for (const file of ["./hear.cases.txt", "./orders.cases.txt", "./plain.cases.txt"]) for (const line of read(file)) {
  const query = (file.includes("plain") ? line : line.slice(0, line.lastIndexOf(" = "))).replaceAll("\\n", "\n").replaceAll("\\t", "\t");
  const got = hear(query);
  if (got.kind !== "foods" || got.refused || got.unsure || got.placed || /\b(?:not|sorry|oops|meant|instead|actually|except|without|skip|cancel|drop|no|but)\b|n't\b/i.test(query)) continue;
  // "For soup", "from the snack bar", "in juice" say where it's going, who's asking, or how it's packed.
  const aside = /\bfor (?:soup|burgers|potato salad)|\bin (?:juice|heavy syrup|water or oil)|\bsnack (?:bar|shack)|\bon (?:the )?base|\bto the base|\bnoodle stall|\bbeef(?= franks)/gi;
  const said = ` ${query.toLowerCase().replace(aside, " ").replace(/[^\p{L}]+/gu, " ")} `;
  const told = ` ${[...(got.unlisted ?? []), ...(got.lost ?? []), ...(got.asked ?? [])].join(" ").toLowerCase().replace(/[^\p{L}]+/gu, " ")} `;
  const named = (name) => [name, `${name}s`, `${name}es`].some((way) => said.includes(` ${way} `));
  const missing = [...new Set(items.flatMap((it) => it.names))].filter((name) => named(name) && !rows(got).some((it) => it.names.includes(name) || (it.near ?? []).includes(name) || rowText(it).toLowerCase().includes(name)) && !told.includes(name.split(" ")[0]));
  // "Chicken base" has chicken in it. What counts is the longest name.
  const left = missing.filter((name) => !items.some((it) => it.names.some((longer) => longer !== name && longer.includes(name) && named(longer))) && !(got.unlisted ?? []).join(" ").toLowerCase().includes(name));
  check(left.length === 0, `${JSON.stringify(query)} says nothing about ${left.join(", ")}`);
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
    check(own.get(name).some((id) => ids(rows(hear(`We don't have a wholesale account yet, need 5 cs ${name}.`))).includes(id)), `no account yet loses ${name}`);
  }
  for (const place of ["Saipan", "Rota", "Tinian", "Palau", "Chuuk", "Pohnpei"]) for (const text of [`do u deliver to ${place}`, `do you deliver to ${place}?`, `can u ship to ${place}`]) check(hear(text).kind === "question", `${text} isn't a question`);
}

for (const text of failed.slice(0, 600)) console.log(`✗ ${text}`);
console.log(`${count - failed.length} of ${count} right`);
process.exit(failed.length > 0 ? 1 : 0);
