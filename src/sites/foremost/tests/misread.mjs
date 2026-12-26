/** Sentences that turn a product away in words no list has. Nothing may be listed for them until the buyer asks to see it. */
import { readFileSync } from "node:fs";
import { firstOf, searchProducts } from "./load.mjs";

/** Made up without looking at the kit's list. */
const OWN = [
  "the Sprite can retire",
  "Sprite gives me the creeps",
  "we broke up with Diet Coke",
  "Coke and I are through",
  "our customers turn their noses up at Fanta",
  "Dasani tastes like metal to us",
  "the Powerade just sits there",
  "please pull the Barq's from our list",
  "strike the whole milk",
  "my boss banned Coke",
  "let's phase out the Fuze tea",
  "we're winding down the Topo Chico",
  "Rocky Road was a mistake",
  "the kids won't touch strawberry ice cream",
  "Minute Maid didn't work out for us",
  "send back the Sprite",
  "return the Quench cases",
  "we got burned on the mocha last time",
  "spare us the Snickers shakes",
  "Mello Yello is dead to us",
  "that Coke Zero syrup expired on us",
  "don't bother with Smartwater",
  "keep your vanilla ice cream",
  "Blend Classic isn't our thing",
  "Fanta Grape? hard no",
  "we could live without root beer",
  "Cherry Coke never moves here",
  "the milk truck can turn around",
  "kill the Powerade order",
  "Bodyarmor got voted down",
  "Oreo shakes are history",
  "whole milk: thumbs down",
  "we switched away from Dasani",
  "cancel my Seagram's",
  "the 6 L jugs were a flop",
  "who even drinks Fresca",
  "stop the 1% milk deliveries",
  "Gold Peak has worn out its welcome",
  "less Coke please",
  "Paradise Sun is off our menu",
];
const ITEMS = ["Sprite", "whole milk", "Banana Susana", "Dasani", "Snickers shake", "Fuze Tea"];
const KIT = readFileSync(new URL("../../../../scripts/plain-check.mjs", import.meta.url), "utf8");
/** The kit's own lines, read from its test so they never fall behind. */
const linesOf = (name) => JSON.parse(`[${new RegExp(`const ${name} = \\[([\\s\\S]*?)\\n\\];`).exec(KIT)[1].trim().replace(/,$/, "")}]`);

/** `cases` are the saved searches. Every one that names something we list has to be answered straight away, but for a very few. */
export function misreadTest(cases) {
  let wrong = 0;
  const say = (line) => { wrong += 1; console.log(`✗ ${line}`); };
  const shows = (search) => { const f = searchProducts(search); return f.items.length + f.close.length > 0 ? f : undefined; };
  for (const search of OWN) if (shows(search)) say(`listed for a refusal: ${search}`);
  const refusals = linesOf("NOT_PLAIN");
  for (const item of ITEMS) for (const line of refusals) {
    const search = line.replaceAll("X", item);
    // Sprite Zero, said the other way round.
    if (search === "zero Sprite") continue;
    const f = shows(search);
    // What's left once it's out may still be shown: "everything but the X".
    if (f && [...f.items, ...f.close].some((p) => searchProducts(item).items.includes(p))) say(`listed for a refusal: ${search}`);
  }
  const plain = linesOf("PLAIN");
  for (const item of ITEMS) for (const line of plain) if (searchProducts(line.replaceAll("X", item)).held) say(`not answered: ${line.replaceAll("X", item)}`);
  const found = cases.filter(({ search }) => { const f = searchProducts(search); return firstOf(f.held ?? f); });
  const quiet = found.filter(({ search }) => searchProducts(search).held);
  if (quiet.length > found.length * 0.02) say(`${quiet.length} of ${found.length} saved searches weren't answered straight away`);
  console.log(`${OWN.length} of our own refusals, ${refusals.length} of the kit's with ${ITEMS.length} items and ${plain.length} plain searches: ${wrong} wrong. ${quiet.length} of ${found.length} saved searches wait for a tap`);
  return wrong;
}
