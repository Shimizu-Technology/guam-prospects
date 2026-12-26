/**
 * Checks what the food list answers. Run it from anywhere:
 *   node src/sites/pacific-produce/tools/find.test.mjs
 *
 * find.cases.txt: search = lines that match ~ close ones ^ flavor only. "-" means nothing at all.
 * hear.cases.txt: search = kind | lines that match ~ close ones.
 * no.cases.txt: ways to rule a food out.
 * orders.cases.txt: order = lines shown | what's named as not found.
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
/** Everything the buyer sees printed about one line. */
const rowText = (it) => `${it.name} ${it.says ?? ""} ${it.pack ?? ""}`;

/* 11. A food they rule out is never shown: any wording, spelled right or a letter off, alone, with a second one, or in the middle of an order. */
const RULED = { banana: "bananas", celery: "celery", bacon: "bacon", raisin: "raisins", watermelon: "watermelon", broccoli: "broccoli", "corned beef": "corned beef", macaroni: "macaroni", carrot: "carrots", salami: "salami", popcorn: "popcorn", mayonnaise: "mayonnaise" };
const aLetterOff = (word) => word.replace(/^(.{3}).(.+)$/, "$1$2");
const SHAPES = ["{}", "{} for me", "{} for us", "2 cs limes, {}", "2 cases tomatoes\n{}\n3 cases oranges", "2 cases tomatoes ({}), 3 cases oranges"];
read("no.cases.txt").forEach((wording, i) => {
  const names = Object.entries(RULED);
  for (let k = 0; k < 4; k += 1) {
    const [own, name] = names[(i * 4 + k) % names.length];
    for (const said of [name, aLetterOff(name)]) {
      for (const shape of SHAPES) {
        const text = shape.replace("{}", wording.replace("X", said));
        check(!rows(hear(text)).some((it) => it.name.toLowerCase().includes(own)), `${text.replace(/\n/g, " / ")}: shows ${own}`);
      }
      const [second, secondName] = names[(i * 4 + k + 5) % names.length];
      const two = wording.replace("X", `${said} or ${secondName}`);
      check(!rows(hear(two)).some((it) => it.name.toLowerCase().includes(own) || it.name.toLowerCase().includes(second)), `${two}: shows one of them`);
    }
  }
});

for (const text of failed.slice(0, 80)) console.log(`✗ ${text}`);
console.log(`${count - failed.length} of ${count} right`);
process.exit(failed.length > 0 ? 1 : 0);
