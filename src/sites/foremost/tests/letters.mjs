/** Every name, brand and kind, one letter at a time: its row comes up by the second letter and never leaves, and nothing says it failed on the way. */
import { GROUPS, PRODUCTS, searchProducts, whileTyping, onceTyped } from "./load.mjs";

const BRANDS = ["Coke", "Coca-Cola", "Foremost", "Indulgence", "f’real", "Blend", "Super Coffee", "Quench", "Dasani", "Smartwater", "Topo Chico", "Powerade", "Bodyarmor", "Vitaminwater", "Minute Maid", "Gold Peak", "Fuze", "Fanta", "Sprite", "Fresca", "Barq's", "Mello Yello", "Seagram's", "Crystal Creamery", "McColl's", "Core Power", "Paradise Sun"];
const KINDS = [...GROUPS.filter((g) => g.id !== "more").map((g) => g.short), "milk", "chocolate milk", "whole milk", "low fat milk", "1% milk", "soda", "sports drinks", "orange juice", "juice", "tea", "sweet tea", "root beer", "ginger ale", "milkshakes", "smoothies", "ice cream", "syrup", "cans", "bottles", "CO2"];
const NOS = [["coke no diet", /^diet/], ["sprite no zero", /zero/], ["coke and sprite, no sprite", /^sprite/], ["milk no quarts", /quart/]];
export const names = () => {
  const own = PRODUCTS.flatMap((p) => [...new Set([p.name, p.full].filter(Boolean))].map((name) => ({ name, ids: [p.id] })));
  return [...own, ...[...BRANDS, ...KINDS].map((name) => ({ name, ids: [] }))];
};
export function lettersTest(cases = []) {
  let steps = 0;
  let wrong = 0;
  const say = (text) => { wrong += 1; if (wrong <= 40) console.log(`LETTERS ${text}`); };
  for (const { name, ids } of names()) {
    const rest = searchProducts(name);
    const want = ids.length > 0 ? ids : [[...rest.items, ...rest.close][0]?.id].filter(Boolean);
    if (want.length === 0) { say(`${name}: finds nothing when it's finished`); continue; }
    let up = false;
    for (let n = 1; n <= name.length; n += 1) {
      const typed = name.slice(0, n).trim();
      steps += 1;
      const f = whileTyping(typed);
      const has = want.every((id) => f.items.some((p) => p.id === id));
      if (up && !has) say(`"${typed}" on the way to ${name}: the row left`);
      if (n >= 2 && !has) say(`"${typed}" on the way to ${name}: no row yet`);
      if (f.say || f.close.length > 0 || f.missing.length > 0) say(`"${typed}" on the way to ${name}: says something`);
      up ||= has;
    }
    if (!onceTyped(name).items.concat(onceTyped(name).close).some((p) => want.includes(p.id))) say(`${name}: lost once they stop`);
  }
  // A no takes its rows away on its last letter, before any wait.
  for (const [text, out] of NOS) for (const p of whileTyping(text).items) if (out.test(p.id)) say(`"${text}" while typing shows ${p.id}`);
  // Nor does a half-typed reading bring back what the full one left out, or what went to a person.
  // One word by itself may be the start of another: "gin" is on the way to ginger ale.
  for (const search of cases) {
    if (!/\s/.test(search.trim()) || /^\S+ gin$/i.test(search)) continue;
    const f = searchProducts(search);
    const rows = [...f.items, ...f.close];
    const back = whileTyping(search).items.filter((p) => f.gone.includes(p) || (rows.length === 0 && (f.held || f.say)));
    if (back.length > 0) say(`"${search}" while typing shows ${back[0].id}`);
  }
  console.log(`${steps} letters typed on the way to ${names().length} names, ${wrong} wrong`);
  return wrong;
}
