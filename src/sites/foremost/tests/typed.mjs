/** The question is exactly what the buyer typed, whatever they tapped, and no row comes from their words. */
import { messageOf, PRODUCTS, searchProducts, sheetFor } from "./load.mjs";

const LABELS = new Set(["Product", "Closest item listed", "Type", "Size", "Container", "Flavors", "Nutrition"]);

const LEFT = ["for 300 people", "without shells", "every week", "by Friday", "and rice", "contain peanuts", "no sugar", "for my store in Saipan", "price", "halal", "not the diet one", "12 pack", "3 liter", "x2", "$20 or less", "gluten free", "instead of Pepsi", "delivered to Rota", "and 2 cases of Dasani", "again", "in glass", "asap", "sugar free", "extra cold", "wheat", "2-3 cases", "half a case", "500", "ünsüß", "Jan 15", "by the 5th", "12/31"];
/** The rows, whichever way the first one is labelled. */
const rowsOf = (about) => JSON.stringify(about).replace('"Closest item listed"', '"Product"');
/** These the list can answer. */
const SIZES = new Set(["no sugar", "price", "12 pack", "3 liter", "sugar free", "and 2 cases of Dasani", "500"].filter((l) => l !== "price"));
/** Short, or only a name. */
const SHORT = ["creamer", "sugar free soda", "sugar free coke", "halal milk", "Pepsi", "peanut allergy", "can of soda water", "delivery to Pohnpei", "truk", "price list", "milk", "vanilla ice cream", "sprite cans", "sprite 🥤", "牛奶 milk", "2 sprite", "the sprite", "sprite", "desani", "Coca-Cola", "CO2", "saipan"];
const AMOUNTS = ["2 cases of", "10 cases", "one box of", "3 pallets of"];
const LEADS = ["do you have", "I need", "how much is", "looking for", "can we get", "can you get me", "who sells"];


export function typedTest(searches) {
  const made = PRODUCTS.flatMap((p, i) => {
    const name = p.full ?? p.name;
    return [...LEFT.map((l) => `${name} ${l}`), ...AMOUNTS.map((a) => `${a} ${name}`), ...LEADS.map((l) => `${l} ${name.toLowerCase()}`), `${name} and ${PRODUCTS[(i + 17) % PRODUCTS.length].name}`, `2 cases of ${name} and 5 cases of ${PRODUCTS[(i + 31) % PRODUCTS.length].name}`, `no ${name}`];
  });
  const all = [...new Set([...searches, ...SHORT, ...made])];
  let messages = 0;
  let wrong = 0;
  for (const typed of all) {
    const f = searchProducts(typed);
    const ways = [...f.items.map((p) => p.id), ...f.close.map((p) => p.id), ...f.places.map((p) => `island:${p.id}`), `find:${typed}`];
    for (const what of ways) {
      const { about, question, suggest } = sheetFor(what, typed);
      const alone = sheetFor(what);
      messages += 1;
      let why = "";
      if (question !== typed || !messageOf(about, undefined, question, "").endsWith(`Question from the website:\n${typed}`)) why = `the question is “${question}”`;
      else if (!suggest) why = "no plain question to add";
      else if (!PRODUCTS.some((p) => p.id === what)) why = about.length > 0 ? "a row nobody tapped" : "";
      else if (about.some(([label]) => !LABELS.has(label)) || rowsOf(about) !== rowsOf(alone.about)) why = "a row came from their words";
      else if (alone.question !== suggest || alone.suggest !== suggest) why = "the plain question isn't what the box opens with alone";
      if (!why) continue;
      wrong += 1;
      if (wrong <= 40) console.log(`✗ ${typed} → ${what}: ${why}`);
    }
  }
  console.log(`${all.length} searches, ${messages} messages: ${wrong} not as typed`);
  return wrong;
}

/** An item they ruled out is never a row. */
export function ruledTest() {
  let count = 0;
  let wrong = 0;
  for (const p of PRODUCTS) for (const typed of [`no ${p.name}`, `drinks but not ${p.name}`, `anything except ${p.name}`, `Dasani, not ${p.name}`, `ice cream without ${p.name}`]) {
    const f = searchProducts(typed);
    count += 1;
    if (![...f.items, ...f.close].includes(p) && f.items.length === 0) continue;
    wrong += 1;
    console.log(`✗ ${typed}: ${f.items.length > 0 ? "counted as understood" : `${p.id} is still a row`}`);
  }
  console.log(`${count - wrong} of ${count} ruled-out items stay out`);
  return wrong;
}

/** A word nothing used means these are only the closest. */
export function leftTest() {
  let wrong = 0;
  for (const p of PRODUCTS) for (const l of LEFT) {
    const f = searchProducts(`${p.name} ${l}`);
    if (f.items.length === 0 || SIZES.has(l)) continue;
    wrong += 1;
    console.log(`✗ ${p.name} ${l}: ${f.items.length} items, as if every word was understood`);
  }
  console.log(`${PRODUCTS.length * (LEFT.length - SIZES.size)} searches with a word left over: ${wrong} counted as understood`);
  return wrong;
}
