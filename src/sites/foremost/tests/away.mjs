/** The question box: "Still asking about ...?" shows when their words turn down the row they tapped or move on, and only then. */
import { leavesOut, PRODUCTS } from "./load.mjs";
const MOVED = [["sprite-cans", "86 the sprite"], ["sprite-cans", "stop the sprite order"], ["sprite-cans", "sprite is out, send coke"], ["sprite-cans", "hindi na sprite"], ["sprite-cans", "actually make it root beer"], ["sprite-cans", "instead of this send root beer"], ["sprite-cans", "coke 5 cs / no sprite / root beer 2 cs"], ["sprite-cans", "cut the sprite, 3 coke"], ["dasani-bottles", "cut the dasani, quench only"], ["milk-lowfat-quart", "take off the low fat"], ["milk-lowfat-quart", "take off low fat and add whole milk"], ["milk-lowfat-quart", "delete low fat, add whole milk"], ["milk-lowfat-quart", "pause low fat, send whole milk"], ["milk-lowfat-quart", "whole milk, wala low fat"], ["milk-lowfat-quart", "whole milk (low fat x)"], ["milk-lowfat-quart", "no lf"], ["milk-lowfat-quart", "no 1%"], ["sprite-cans", "no need sprite, coke only"], ["sprite-cans", "overstocked on sprite, send coke"], ["milk-whole-quart", "never mind the milk, 6L water jugs x 20"], ["sprite-cans", "2 cases of Dasani by Friday"], ["quench-6l", "10 cs whole milk"], ["coke-cans", "no Coca-Cola products"], ["quench-6l", "no Foremost products please"], ["milk-lowfat-quart", "10 whole milk"]];
const STAYS = [["barqs-cans", "coke 5 cs / skip the sprite / root beer 2 cs"], ["sprite-cans", "actually make it 5 cases"], ["sprite-cans", "send 2 cases of sprite, no diet"], ["sprite-cans", "can we get 3 cases"], ["sprite-cans", "also 2 cases of Coke"], ["sprite-cans", "2 cases Sprite, 3 Coke"], ["indulgence-rocky", "no nuts please"], ["indulgence-rocky", "no almonds please"], ["indulgence-cookies", "no cookies please"], ["coke-cans", "no caffeine please"], ["coke-cans", "is it sweeter than Diet Coke"], ["milk-lowfat-quart", "5 cases 1% milk"], ["quench-6l", "20 water"], ["quench-6l", "6L water jugs x 20"], ["milk-whole-quart", "4 cases of eggs by Friday"]];
/** The tapped row, what buyers call it, and another item. */
const TAPPED = [["coke-cans", "Coke", "Sprite"], ["sprite-cans", "Sprite", "Dasani"], ["barqs-cans", "root beer", "Diet Coke"], ["diet-coke-cans", "Diet Coke", "root beer"], ["quench-6l", "Quench 6 L", "Sprite"], ["indulgence-vanilla", "vanilla ice cream", "rocky road"], ["milk-whole-quart", "whole milk", "orange juice"], ["dasani-bottles", "Dasani", "Quench 6 L"], ["freal-mint", "mint milkshake", "Coke Zero"], ["gold-peak-sweet", "Gold Peak sweet tea", "Fanta"]];
const ASKS = ["I don't want X anymore", "forget X. I need 2 Y", "forget the X. I need 2 cases of Y", "never mind the X, 2 cases Y", "actually I want the Y instead", "not this one, do you have Y?", "I changed my mind, how do I open an account instead?", "we no longer need X"];
const QUIET = ["can I get X instead", "2 cases of X for Friday", "how much is this one", "do you have X?", "actually 3 cases of X", "X please, no rush", "how do I open an account?", "is this one in stock on Saipan?"];
/** The row's own size against another size of the same item. */
const SIZES = [["quench-6l", ["6 L", "6L"], ["1.5 L", "1.5L"]], ["quench-15l", ["1.5 L", "1.5L"], ["6 L", "600 mL"]], ["quench-600", ["600 mL", "600ml"], ["350 mL", "6 L"]], ["diet-coke-fountain-25", ["2.5 gal"], ["5 gal"]]];
export function awayTest() {
  let [count, wrong] = [0, 0];
  const check = (id, words, want, alone = false) => {
    count += 1;
    if (leavesOut(PRODUCTS.find((p) => p.id === id), words, alone) === want) return;
    wrong += 1;
    console.log(`✗ ${id}, "${words}": ${want ? "doesn't ask" : "asks"}`);
  };
  for (const [id, x, y] of TAPPED) {
    for (const form of ASKS) check(id, form.replace("X", x).replace("Y", y), true);
    for (const form of QUIET) check(id, form.replace("X", x), false);
  }
  for (const [id, own, others] of SIZES) for (const a of own) {
    for (const b of others) for (const form of ["no A, just the B", "not the A, the B please", "no A please", "can I get the B instead"]) check(id, form.replace("A", a).replace("B", b), true);
    for (const form of ["can I get the A", "the A please", "2 cases of the A", "is the A in stock?"]) check(id, form.replace("A", a), false);
    for (const b of others) check(id, `no ${b}, just the ${a}`, false);
  }
  // "Not this one" counts even when they name the same item again.
  check("coke-cans", "not this one, do you have Coke in bottles?", true);
  check("quench-6l", "wrong one, I need the Quench 1.5 L", true);
  // Cut, delete, enough of it and other ways to say no, and a message that only names another item. "No nuts" isn't a no to the ice cream.
  for (const [id, words] of MOVED) check(id, words, true, true);
  for (const [id, words] of STAYS) check(id, words, false, true);
  console.log(`${count} questions about the item they tapped: ${wrong} wrong`);
  return wrong;
}
