/** Does the finished message keep every word a buyer typed? This has its own lists on purpose, so a mistake in message.ts can't hide here. */
import { islandFor, messageOf, PRODUCTS, searchProducts, sheetFor } from "./load.mjs";

const FILLER = new Set("a an the i we you u id im do does have has got need want would like please pls hi hello hey hafa adai thanks some any is are it there in of to my our get buy order carry sell can".split(" "));
/** Losing one of these changes the question, so the text must go as typed. */
const MUST = /\b(?:no|not|without|for|every|price|wheat|halal|kosher|vegan|free of|gluten|allerg\w*|nuts?|friday|saipan|people|deliver\w*|instead|except|sugar free|dairy free|contains?)\b/i;
/** Two spellings of one name. */
const SAME = [["coca cola", "coke"], ["cocacola", "coke"], ["bag in box", "bib"], ["peanut butter", "pb"], ["orange juice", "oj"], ["cookies and cream", "cookies n cream"], ["fl oz", "oz"], ["ounces", "oz"], ["ounce", "oz"], ["gallons", "gal"], ["gallon", "gal"], ["liters", "l"], ["liter", "l"], ["percent", "%"], ["one", "1"], ["two", "2"], ["three", "3"], ["four", "4"], ["five", "5"], ["six", "6"], ["ten", "10"]];
const flat = (text) => {
  let s = ` ${text.normalize("NFKD").replace(/[\u0300-\u036f\u2060'’‘`´]/g, "").toLowerCase().replace(/(\d)(?=[a-z])|([a-z])(?=\d)/g, "$1$2 ").replace(/%/g, " % ").replace(/(?<!\d)[.,]|[.,](?!\d)|[^\p{L}\p{N}%$., ]+/gu, " ").replace(/\s+/g, " ")} `;
  for (const [from, to] of SAME) s = s.replaceAll(` ${from} `, ` ${to} `);
  return s.trim().split(/\s+/);
};
const one = (word) => (word.length > 3 ? word.replace(/ies?$/, "y").replace(/(?<=x|ch|sh|ss)es$|(?<!s)s$/, "") : word);
/** Words of `typed` that `message` doesn't have, counting "smart water" and "Smartwater" as the same. */
function missing(typed, message) {
  const has = new Set();
  const words = flat(message).map(one);
  words.forEach((_, i) => [1, 2, 3].forEach((n) => has.add(words.slice(i, i + n).join(""))));
  const want = flat(typed).map(one);
  const ok = want.map((w) => FILLER.has(w) || has.has(w));
  want.forEach((_, i) => [2, 3].forEach((n) => { if (i + n <= want.length && has.has(want.slice(i, i + n).join(""))) ok.fill(true, i, i + n); }));
  return want.filter((_, i) => !ok[i]);
}

/** Typed as a few words, the text gets one line under it. A question or a request gets nothing. */
const HELP = "Can you help with this?";
const FEW = ["creamer", "sugar free soda", "halal milk", "Pepsi", "peanut allergy", "sprite cans for 300 people", "can of soda water", "delivery to Pohnpei", "gluten free ice cream", "oat milk", "truk", "coke by Friday", "price list"];
const WHOLE = ["how much is Banana Susana", "need 5 cases of creamer by Friday", "do you have oat milk", "creamer?", "I want 3 cases of coke every friday", "looking for pepsi", "deliver sprite to rota", "can you get fairlife", "hi, do you sell yogurt", "what time do you open", "please send 2 cases of dasani by Friday", "kids need lactose free milk", "sprite, how much for 20 cases", "who sells creamer"];

const LEFT = ["for 300 people", "without shells", "every week", "by Friday", "and rice", "contain peanuts", "no sugar", "for my store in Saipan", "price", "halal", "not the diet one", "12 pack", "3 liter", "x2", "$20 or less", "gluten free", "instead of Pepsi", "delivered to Rota", "and 2 cases of Dasani", "again", "in glass", "asap", "sugar free", "extra cold", "wheat", "2-3 cases", "half a case", "500", "ünsüß", "Jan 15", "by the 5th", "12/31"];
const AMOUNTS = ["2 cases of", "10 cases", "one box of", "3 pallets of"];
const LEADS = ["do you have", "I need", "how much is", "looking for", "can we get", "can you get me", "who sells"];

export function lostWords(searches) {
  const made = PRODUCTS.flatMap((p, i) => {
    const name = p.full ?? p.name;
    return [...LEFT.map((l) => `${name} ${l}`), ...AMOUNTS.map((a) => `${a} ${name}`), ...LEADS.map((l) => `${l} ${name.toLowerCase()}`), `${name} and ${PRODUCTS[(i + 17) % PRODUCTS.length].name}`, `2 cases of ${name} and 5 cases of ${PRODUCTS[(i + 31) % PRODUCTS.length].name}`, `no ${name}`];
  });
  const all = [...new Set([...searches, ...made])];
  let messages = 0;
  let lost = 0;
  let short = 0;
  for (const typed of all) {
    const f = searchProducts(typed);
    const taps = [...f.items, ...f.close].map((p) => p.id);
    for (const what of [...taps, ...f.places.map((p) => `island:${p.id}`), `find:${typed}`]) {
      const sheet = sheetFor(what, typed);
      const message = messageOf(sheet.about, islandFor(sheet.place)?.name ?? (what.startsWith("island:") ? islandFor(what.slice(7)).name : undefined), sheet.question, "");
      const asTyped = sheet.question === typed || sheet.question === `${typed}\n${HELP}`;
      const gone = missing(typed, message);
      const bad = gone.length > 0 ? `lost ${gone.join(", ")}` : !asTyped && MUST.test(typed) && !MUST.test(message) ? "rewritten" : /Do you carry|Looking for/.test(message.replace(typed, "")) ? "added a template" : "";
      messages += 1;
      if (!asTyped) short += 1;
      if (!bad) continue;
      lost += 1;
      if (lost <= 40) console.log(`✗ ${typed} → ${what}: ${bad}`);
    }
  }
  for (const [list, end] of [[FEW, `\n${HELP}`], [WHOLE, ""]]) for (const typed of list) {
    const f = searchProducts(typed);
    for (const what of [`find:${typed}`, ...[...f.items, ...f.close].map((p) => p.id)]) {
      if (sheetFor(what, typed).question === typed + end) continue;
      lost += 1;
      console.log(`✗ ${typed} → ${what}: ${end ? "should" : "shouldn’t"} have the line under it`);
    }
  }
  console.log(`${all.length} searches, ${messages} messages (${short} short, ${messages - short} as typed): ${lost} lost a word`);
  return lost;
}
