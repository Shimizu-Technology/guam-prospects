/** Places and offices, who gets it once the text is edited, and long or odd text that must never be lost. */
import { contactsFor, islandFor, messageOf, placesIn, PRODUCTS, searchProducts, sheetFor, sideFor } from "./load.mjs";

/** An island's region is part of its address. A region alone means every island in it. */
const PLACES = {
  "10 cases sprite for Saipan, CNMI": "saipan", "Coke syrup, Pohnpei, FSM": "pohnpei", "Guam, Micronesia": "guam", "Yap, FSM": "yap", "Rota CNMI": "rota", "Colonia, Pohnpei": "pohnpei", "Kolonia, Pohnpei": "pohnpei",
  "ice cream Saipan, Northern Mariana Islands": "saipan", "Majuro, Marshall Islands": "majuro", "milk for a store near Micronesia Mall": "guam", "Chuck's Steakhouse, 5 gal coke": "", "Chuck wants milk": "",
  CNMI: "saipan tinian rota", "milk for Saipan and Guam": "guam saipan",
  "As Lito": "saipan", "As Perdido": "saipan", "As Matuis": "saipan", "As Teo": "saipan", Finasisu: "saipan", Papago: "saipan", "Lower Base": "saipan", "Puerto Rico": "saipan", "Chalan Msgr. Guerrero": "saipan",
  Malojloj: "guam", Tamuneng: "guam", Tomhom: "guam", "milk to Lelu, Kosrae": "kosrae",
};
const sorted = (list) => [...list].sort().join(" ");

/** The item they tapped, what the text became, and who should get it. "" is an item taken off. */
const EDITS = [
  ["milk-lowfat-250", "milk 250ml", "foremost"], ["milk-lowfat-250", "milk 250ml and 2 cases of Sprite cans", "both"], ["milk-lowfat-250", "milk 250ml and 2 cases of Sprite cans for Dededo", "both"],
  ["sprite-cans", "no Sprite, just milk", "both"], ["", "no Sprite, just milk", "foremost"], ["", "no milk, just Sprite", "coke"], ["", "2 cases of Sprite cans", "coke"], ["", "Can we get this, and what does it cost?", "both"], ["", "", "both"],
  ["", "gluten free ice cream", "foremost"], ["", "kosher coke", "coke"], ["", "halal", "both"],
];

export function placeTest() {
  let wrong = 0;
  const say = (typed, why) => {
    wrong += 1;
    console.log(`✗ ${JSON.stringify(typed.slice(0, 60))}: ${why}`);
  };
  for (const [typed, want] of Object.entries(PLACES)) {
    const got = placesIn(typed);
    if (sorted(got.map((p) => p.id)) !== sorted(want.split(" "))) say(typed, `place is ${got.map((p) => p.id).join(" ") || "none"}, not ${want || "none"}`);
    const offices = (places) => contactsFor(places, "both").map((c) => c.phone).join();
    if (want && !want.includes(" ") && offices(got) !== offices(islandFor(want))) say(typed, "the wrong office");
    if (!want && contactsFor(undefined, "both").length > 0) say(typed, "an office with no place");
  }
  for (const [item, text, want] of EDITS) {
    const got = sideFor(PRODUCTS.find((p) => p.id === item), text);
    if (got !== want) say(text, `goes to ${got}, not ${want}, with ${item || "no item"}`);
  }
  // Taking an item off and writing what they do want.
  for (const p of PRODUCTS.filter((x) => x.group !== "milk")) {
    const text = `no ${p.name}, just milk`;
    const rows = [...searchProducts(text).items, ...searchProducts(text).close];
    if (rows.includes(p)) say(text, `${p.id} is still a row`);
    if (sideFor(undefined, text) !== "foremost") say(text, `goes to ${sideFor(undefined, text)}`);
  }
  console.log(`places, offices and edits: ${wrong} wrong`);
  return wrong;
}

/** A whole order, over 1,200 characters, with the words that matter at the end. */
export const ORDER = `Hafa adai, please quote these for our store in Susupe for next week:
${["12 cases Coke cans", "6 cases Diet Coke cans", "4 cases Sprite cans", "3 cases Fanta Orange", "2 bibs 5 gal Coke syrup", "1 bib Diet Coke 2.5 gal", "10 cases Dasani", "5 cases Powerade Mountain Blast", "8 cases whole milk quarts", "8 cases 1% milk 250 mL", "6 tubs Banana Susana", "4 tubs Rocky Road", "3 cases Blend Mocha", "5 cases Quench 6 L", "1 CO2 tank", "4 dozen eggs"].join("\n")}
${"Please call before you come, because the loading dock is shared with the shop next door and somebody has to move the van. ".repeat(8)}
The ice cream comes last, and no peanuts at all`;

export function longTest() {
  let wrong = 0;
  const odd = ["🍜", "🙏🏽", "👨‍👩‍👧", "🇬🇺", "𩸽", "𠮷", "%", "(((", "\\", "constructor", "__proto__", "toString", "hasOwnProperty", "%E0%A4%A", "a".repeat(3000), "milk ".repeat(600).trim(), "qwe,rty ".repeat(300).trim(), "no ".repeat(1000).trim(), ORDER];
  for (const typed of odd) {
    let why = "";
    try {
      const f = searchProducts(typed);
      for (const what of [...f.items, ...f.close].map((p) => p.id).concat(`find:${typed}`)) {
        const { about, question } = sheetFor(what, typed);
        if (question !== typed || !messageOf(about, undefined, question, "").endsWith(typed)) why = `words lost with ${what.slice(0, 30)}`;
      }
    } catch (e) {
      why = `stopped the page: ${e.message}`;
    }
    if (!why) continue;
    wrong += 1;
    console.log(`✗ ${JSON.stringify(typed.slice(0, 40))}: ${why}`);
  }
  const f = searchProducts(ORDER);
  const rows = [...f.items, ...f.close].map((p) => p.id);
  if (ORDER.length < 1200) wrong += 1;
  for (const id of ["coke-cans", "diet-coke-fountain-25", "milk-whole-quart", "milk-lowfat-250", "indulgence-banana", "co2"]) if (!rows.some((r) => r.startsWith(id))) {
    wrong += 1;
    console.log(`✗ the long order: no row for ${id}`);
  }
  if (placesIn(ORDER).map((p) => p.id).join() !== "saipan" || sideFor(undefined, ORDER) !== "both") {
    wrong += 1;
    console.log("✗ the long order: wrong place or company");
  }
  console.log(`${odd.length} odd and long searches, one of ${ORDER.length} characters: ${wrong} wrong`);
  return wrong;
}
