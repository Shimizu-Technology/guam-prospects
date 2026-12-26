/** Everyday uses beside a kind of drink, and two items in one search. */
import { answer, isCoke, plain, PRODUCTS, searchProducts, sheetFor } from "./load.mjs";

const KINDS = { milk: "milk", water: "water", "bottled water": "water", "ice cream": "ice-cream", "iced coffee": "coffee", juice: "coke", "sports drinks": "coke", soda: "coke", "iced tea": "coke", "fountain syrup": "coke", milkshakes: "more", "250ml milk": "milk" };
const USES = [
  "for school lunch, 300 students", "for typhoon supplies, 50 cases", "for beach cleanup Saturday", "for convenience store fridge", "for hospital patients", "for a 5k run", "for new restaurant opening in March",
  "for my daughter's birthday party", "for a wedding with 200 guests", "for fiesta in Inarajan", "for the church picnic", "for a construction crew", "for our hotel reopening after the typhoon", "for a village fundraiser", "for the snack bar", "for a funeral rosary",
  "for the softball league", "for an office meeting tomorrow", "for a food truck", "for the summer camp kids",
];
export function useTest() {
  let count = 0;
  let wrong = 0;
  for (const [kind, group] of Object.entries(KINDS)) for (const use of USES) {
    const typed = `${kind} ${use}`;
    const f = searchProducts(typed);
    const alone = searchProducts(kind);
    const [first] = [...f.items, ...f.close];
    const rows = [...f.items, ...f.close];
    const got = answer(typed);
    const right = first && (first.group === group || (group === "coke" && isCoke(first)) || (group === "more" && first.id.startsWith("freal"))) && [...alone.items].every((p) => rows.includes(p)) && got.question === typed && f.items.length === alone.items.length && f.close.every((p) => alone.close.includes(p));
    count += 1;
    if (right) continue;
    wrong += 1;
    console.log(`✗ ${typed}: ${f.kind}, ${first?.id ?? "nothing"}`);
  }
  console.log(`${count - wrong} of ${count} everyday uses show the kind of drink and carry the text`);
  return wrong;
}

/** Every item with one from each other group, joined three ways: a row for both, and both companies when it takes both. */
export function pairTest() {
  let count = 0;
  let wrong = 0;
  const some = PRODUCTS.filter((p, i) => i % 5 === 0 || p.id === "co2");
  const joins = [(a, b) => `${a} and ${b}`, (a, b) => `${a}, ${b}`, (a, b) => `3 cases ${a} plus 2 ${b} by Friday`];
  for (const [i, a] of PRODUCTS.entries()) for (const [k, b] of some.entries()) {
    if (a === b || (a.group === b.group && a.group === "milk" && a.pack !== b.pack && a.name === b.name) || plain(a.name).includes(plain(b.name)) || plain(b.name).includes(plain(a.name))) continue;
    const typed = joins[(i + k) % joins.length](a.full ?? a.name, b.full ?? b.name);
    const f = searchProducts(typed);
    const rows = [...f.items, ...f.close];
    const twins = (p) => rows.some((o) => o === p || o.name === p.name);
    const got = answer(typed);
    const both = isCoke(a) !== isCoke(b) || a.id === "co2" || b.id === "co2";
    const to = got.to.startsWith("Foremost Foods and Coca-Cola") ? "both" : got.to.startsWith("Coca-Cola") ? "coke" : "foremost";
    const want = both ? "both" : isCoke(a) ? "coke" : "foremost";
    count += 1;
    const why = !twins(a) ? `no row for ${a.id}` : !twins(b) ? `no row for ${b.id}` : sheetFor(`find:${typed}`, typed).about.length > 0 ? "an item row nobody tapped" : to !== want ? `goes to ${to}, not ${want}` : got.question !== typed ? "not as typed" : "";
    if (!why) continue;
    wrong += 1;
    if (wrong <= 60) console.log(`✗ ${typed}: ${why}`);
  }
  console.log(`${count - wrong} of ${count} two-item searches show both and go to the right company`);
  return wrong;
}
