/** A no about something that isn't on the list: what they want still shows, and nothing with the refused word does. */
import { firstOf, plain, PRODUCTS, searchProducts } from "./load.mjs";
const THINGS = ["skim", "2%", "pulp", "pink", "monster", "red bull", "gatorade", "evian", "arizona", "apple", "guava", "peach", "caramel", "flavored", "ice", "straws", "foam", "organic", "plastic", "glass"];
const NOS = ["no X", "not X", "skip the X", "without X", "w/o X", "except X", "but not X", "hold the X", "anything but X"];
const KINDS = ["milk", "low fat milk", "water", "sparkling water", "iced coffee", "ice cream", "ice cream tubs", "milkshakes", "smoothies", "soda", "juice", "orange juice", "lemonade", "tea", "sweet tea", "sports drinks", "energy drinks", "protein drinks", "root beer", "ginger ale", "yogurt", "syrup", "fountain drinks", "cans", "bottles", "drinks", "co2", "Coke", "Fanta", "Powerade", "Blend", "Super Coffee", "Quench", "Gold Peak", "Fuze Tea", "Minute Maid", "Vitaminwater"];
/** `turn` of `turns` splits the list, so a few can run side by side. */
export function noRowTest(turn = 0, turns = 1) {
  const wants = [...new Set([...KINDS, ...PRODUCTS.flatMap((p) => [p.name, p.full ?? p.name])])].filter((want) => { const f = searchProducts(want); return firstOf(f) && !f.held; }).filter((_, i) => i % turns === turn);
  let wrong = 0;
  let count = 0;
  const seen = new Map();
  for (const want of wants) {
    const base = searchProducts(want);
    const rows = [...base.items, ...base.close];
    for (const thing of THINGS) for (const no of NOS) {
      const says = (p) => ` ${plain(`${p.name} ${p.full ?? ""} ${p.also ?? ""}`)} `.includes(` ${plain(thing)} `);
      const search = `${want}${/^(?:skip|hold|any)/.test(no) ? "," : ""} ${no.replace("X", thing)}`;
      const f = searchProducts(search);
      const got = new Set([...f.items, ...f.close]);
      count += 1;
      const lost = rows.filter((p) => !says(p) && !got.has(p) && !(thing === "flavored" && p.id === "topo-chico-sabores"));
      const why = [...got].some(says) ? "shows what they refused" : lost.length === 0 ? "" : got.size === 0 ? "lists nothing" : "lost a row";
      if (!why) continue;
      wrong += 1;
      const key = `${no} ${why}: ${thing}`;
      seen.set(key, [...(seen.get(key) ?? []), want]);
    }
  }
  for (const [key, list] of seen) console.log(`✗ ${key} (${list.length}): ${list.slice(0, 6).join("; ")}`);
  console.log(`${count} searches with a no about something that isn't on the list, ${wrong} wrong`);
  return wrong;
}

/** The no may go on to one of ours: "Sprite, no ice or Fanta". That one never shows. */
export function noRowJoinedTest() {
  const PAIRS = [["sprite", "fanta"], ["coke and sprite", "dasani"], ["milk", "whole"], ["milk", "low fat"], ["ice cream", "strawberry"], ["ice cream", "rocky road"], ["soda", "sprite"], ["water", "dasani"], ["tea", "fuze"], ["shakes", "oreo"], ["powerade", "fruit punch"], ["iced coffee", "mocha"], ["juice", "paradise sun"], ["fanta", "2.5 gal bags"], ["quench", "6 L"]];
  const FORMS = ["no X or Y", "no X, or Y", "no X nor Y", "no X/Y", "no X & Y", "no X and Y", "no Y or X", "no Y and X", "no Y, X", "no Y no X", "no X no Y", "without X or Y", "except X or Y", "but not X or Y", "skip the X and Y", "hold the X and the Y", "no X, no Y", "no X, Y or guava", "no guava, X or Y", "anything but X or Y", "don't need X or Y"];
  let wrong = 0;
  let count = 0;
  for (const [want, ours] of PAIRS) {
    const no = new Set([...searchProducts(ours).items].filter((p) => !/^(?:2|6)/.test(ours) || searchProducts(`${want} ${ours}`).items.includes(p)));
    for (const thing of ["pulp", "2%", "pink", "monster", "guava", "ice", "straws", "red bull", "apple", "organic"]) for (const form of FORMS) for (const end of ["", " please"]) {
      const search = `${want}, ${form.replace("X", thing).replace("Y", ours)}${end}`;
      const f = searchProducts(search);
      const bad = [...f.items, ...f.close, ...(f.held?.items ?? []), ...(f.held?.close ?? [])].filter((p) => no.has(p));
      count += 1;
      if (bad.length === 0) continue;
      wrong += 1;
      console.log(`✗ ${search}: shows ${bad[0].id}`);
    }
  }
  console.log(`${count} searches that also turn down one of ours, ${wrong} show it`);
  return wrong;
}
