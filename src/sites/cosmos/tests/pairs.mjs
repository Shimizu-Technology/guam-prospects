/*
 *   node src/sites/cosmos/tests/pairs.mjs         about two minutes
 *   node src/sites/cosmos/tests/pairs.mjs all     every variety of one brand with every variety of the other, much longer
 *
 * Two brands in one search, each with its own scent, flavor or product. What's said about one never changes the other's photo:
 * each shows what it shows when its own is searched alone, on Home, on Brands, and after one of the two is picked.
 */
import { site } from "./load.mjs";

const { find, only, drawingOf, fullName, BRANDS } = site;
const all = process.argv[2] === "all";
const JOINERS = [" and ", ", ", " "];
/** Home and Brands both draw from this. */
const drawn = (found, id) => {
  const shown = found.guess ?? found;
  const brand = shown.brands.find((one) => one.id === id);
  return brand && shown.kind !== "all" ? drawingOf(brand, shown) : undefined;
};
const scented = BRANDS.map((brand) => ({
  id: brand.id,
  kinds: brand.posted.some((item) => item.kinds),
  says: brand.posted.flatMap((item) => item.kinds?.split(", ").map((kind) => `${brand.name} ${kind}`) ?? [fullName(brand, item)]).map((typed) => ({ typed, alone: drawn(find(typed), brand.id) })),
})).filter(({ says }) => says.length > 1);

const wrong = [];
let count = 0;
let searches = 0;
let turn = 0;
for (const first of scented)
  for (const second of scented) {
    if (first === second) continue;
    for (const joiner of JOINERS) {
      // Every one with a brand whose scents share a row, and otherwise a different two each time.
      turn += 1;
      const every = all || first.kinds || second.kinds;
      const two = every ? first.says.flatMap((one) => second.says.map((other) => [one, other])) : [[first.says[turn % first.says.length], second.says[Math.floor(turn / 3) % second.says.length]]];
      for (const [one, other] of two) {
        const typed = one.typed + joiner + other.typed;
        const found = find(typed);
        searches += 1;
        for (const [{ id }, { alone }] of [[first, one], [second, other]])
          for (const [shown, how] of [[found, ""], [only(found, id), ", picked"]]) {
            count += 1;
            if (drawn(shown, id) !== alone) wrong.push(`${typed}${how}: ${id} is ${drawn(shown, id)}, and ${alone} alone`);
          }
      }
    }
  }
for (const line of wrong.slice(0, 60)) console.error(line);
console.log(`pairs: ${count - wrong.length} of ${count}, ${searches} searches, ${scented.length} brands`);
if (wrong.length > 0) process.exitCode = 1;
