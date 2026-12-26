/** Places and offices, what's left out, who gets it once the text is edited, and long or odd text that must never be lost. */
import { CANT_TELL, contactsFor, firstOf, islandFor, messageOf, placesIn, PRODUCTS, searchProducts, sheetFor, sideFor } from "./load.mjs";

/** An island's region is part of its address. A region alone means every island in it. */
const PLACES = {
  "10 cases sprite for Saipan, CNMI": "saipan", "Coke syrup, Pohnpei, FSM": "pohnpei", "Guam, Micronesia": "guam", "Yap, FSM": "yap", "Rota CNMI": "rota", "Colonia, Pohnpei": "pohnpei", "Kolonia, Pohnpei": "pohnpei",
  "Please do not send this to Saipan": "", "we are not in Saipan": "", "not Saipan, Guam": "", "don't ship to Rota": "", "milk for Saipan, no rush": "saipan", "fountain machine not working at our branch in Tamuneng": "guam", "Saipan juice no orange": "saipan", "ice cream no nuts for Saipan": "saipan",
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

/** What each way of leaving something out must keep off the rows, and which kinds "vs" must show. */
const OUT = ["skip whole milk", "leave out whole milk", "milk leave out whole", "milk, leave out whole milk", "hold the whole milk", "hold whole milk", "milk hold the whole", "milk minus whole", "minus whole milk", "no whole milk", "milk no whole", "milk without whole"];
export function outTest() {
  let wrong = 0;
  const say = (typed, why) => {
    wrong += 1;
    console.log(`✗ ${typed}: ${why}`);
  };
  const ids = (typed) => [...searchProducts(typed).items, ...searchProducts(typed).close].map((p) => p.id);
  for (const typed of OUT) if (ids(typed).join(" ") !== "milk-lowfat-quart milk-lowfat-gallon milk-lowfat-250") say(typed, `shows ${ids(typed).join(" ") || "nothing"}`);
  for (const p of PRODUCTS) for (const how of ["skip", "leave out", "minus", "hold the", "no"]) {
    const typed = `${how} ${p.full ?? p.name}`;
    if (ids(typed).includes(p.id)) say(typed, `${p.id} is still a row`);
  }
  for (const typed of ["coffee no sugar", "sugar-free coffee", "ice cream no nuts"]) if (ids(typed).length > 0 || sideFor(undefined, typed) !== "foremost") say(typed, `shows ${ids(typed)}, goes to ${sideFor(undefined, typed)}`);
  if (ids("ice cream no strawberry").length !== 6 || sideFor(undefined, "ice cream no strawberry") !== "foremost") say("ice cream no strawberry", "should show the other six");
  for (const typed of ["fountain vs cans", "fountain or cans", "fountain and cans"]) {
    const rows = ids(typed);
    if (!rows.includes("coke-fountain") || !rows.includes("coke-cans") || sideFor(undefined, typed) !== "coke") say(typed, "should show both kinds");
  }
  for (const typed of ["coke zero sugar packaged", "coke zero cans", "coke zero bottles", "coke zero ready to drink"]) if (ids(typed)[0] !== "coke-zero-packaged") say(typed, `${ids(typed)[0]} is first`);
  if (!searchProducts("chamoorita").cow || !searchProducts("ebeye coke").far) say("chamoorita, ebeye", "not read");
  // One line over the rows: never "closest" and "can't tell" together. A flavor or a kind they left out is named, and stays out.
  for (const [typed, head, out] of [
    ["shakes no cake batter", "We left out cake batter.", /cake/],
    ["shakes no oreo, snickers, vanilla", "We left out Oreo, Snickers and vanilla.", /oreo|snickers|vanilla/],
    ["drinks no tea no coffee", "We left out tea and coffee.", /^(?:gold-peak|fuze|blend|super)/],
    ["drinks no milk no ice cream", "We left out milk and ice cream.", /^(?:milk|indulgence|blend|super|freal)/],
  ]) {
    const f = searchProducts(typed);
    if (f.head !== head || f.say === CANT_TELL || ids(typed).length === 0 || ids(typed).some((id) => out.test(id))) say(typed, `${f.head}, ${f.say}, shows ${ids(typed).join(" ")}`);
  }
  if (ids("milk no whole no low fat").length > 0 || sideFor(undefined, "milk no whole no low fat") !== "foremost") say("milk no whole no low fat", "is for Foremost Foods only");
  console.log(`left out, compared and packaged: ${wrong} wrong`);
  return wrong;
}

/** Ways of ruling out X. It's never a row after any of them, whether we can read it (the rest is shown) or can't (nothing is, and Ask is offered). */
const NO_X = ["no X", "no X for me", "without X for us", "w/o X", "drinks minus X", "drinks except X", "drinks other than X", "drinks apart from X", "drinks besides X", "drinks aside from X", "drinks, not X", "drinks sans X", "anything but X", "all your drinks but X", "drinks -X", "drinks 🚫 X", "nix the X", "ditch the X", "drinks, drop the X", "drinks, forget the X", "drinks, lose the X", "get rid of the X", "leave the X out", "leave X behind", "skip X please", "please don't send X", "don't want X", "we can't have X", "never X", "none of the X", "hates X", "stop sending X", "remove X", "X is banned", "X is off the list", "X is a no go", "X excluded", "X not wanted", "X? no thanks", "neither milk nor X", "drinks rather than X", "replace X with milk", "milk instead of X", "makes him sick, X", "he's allergic to X", "walang X", "ayaw ko ng X", "sick of X", "no longer want X", "drinks, with the exception of X", "any drink bar X", "nobody here drinks X", "X upsets my stomach", "X gives my son hives", "we have plenty of X", "86 the X", "cancel the X", "prefer milk to X", "taya X", "munga X", "3 cases milk (no X), 2 cases Quench 6 L"];
/** One slip in what they ruled out. */
const SLIPS = [["ice cream no strawbery", /strawberry/], ["ice cream no choclate for us", /chocolate|rocky|mint/], ["ice cream without vannila or strawbery for me", /vanilla|strawberry/], ["fanta no ornge", /orange/], ["milk without whol", /whole/], ["soda, no sprtie or cherri coke for us", /sprite|cherry/], ["coke no diett", /diet/], ["iced coffee no moca or vanila for me", /mocha|vanilla/], ["2 cases fanta (no ornge), 3 cases coke", /orange/], ["2 cases coke cans (no diet), 3 cases sprite", /diet/], ["5 tubs ice cream (no strawbery), 2 cases whole milk", /strawberry/], ["water, no dasni", /dasani/], ["soda, no fanta, sprite, or barqs", /fanta|sprite|barqs/], ["soda, no fanta/sprite", /fanta|sprite/], ["soda (no sprite, fanta)", /fanta|sprite/], ["soda, no fanta sprite barqs", /fanta|sprite|barqs/]];
/** A "no" that rules nothing out, so the rows stay. */
const STILL = ["coke, no rush", "we have no more coke", "no more coke, need 5 cases", "no sprite left", "coke is out, need 5 cases", "out of coke", "do you not have sprite", "why don't you have sprite", "can't find quench", "not sure what size, coke syrup", "free delivery for milk", "caffeine free diet coke", "nothing but coke", "don't forget the coke", "we prefer diet coke", "switch to coke cans", "drop the coke at our store", "do you have enough sprite for 300 people"];
/** Every brand on the list, with the kind it comes in, and other companies'. */
const OURS = ["Quench", "Blend", "Super Coffee", "Indulgence", "f’real", "Crystal Creamery", "McColl’s", "Coca-Cola", "Diet Coke", "Coke Zero", "Cherry Coke", "Sprite", "Fanta", "Barq’s", "Mello Yello", "Fresca", "Seagram’s", "Powerade", "Bodyarmor", "Core Power", "Vitaminwater", "Dasani", "Smartwater", "Topo Chico", "Minute Maid", "Paradise Sun", "Gold Peak", "Fuze"];
const KIND = { Quench: "water", Dasani: "water", Smartwater: "water", "Topo Chico": "sparkling water", Blend: "iced coffee", "Super Coffee": "iced coffee", Indulgence: "ice cream", "f’real": "milkshakes", "Crystal Creamery": "dairy", "McColl’s": "dairy", Powerade: "sports drinks", Bodyarmor: "sports drinks", "Minute Maid": "juice", "Paradise Sun": "juice", "Gold Peak": "tea", Fuze: "tea", Sprite: "soda", Fanta: "soda", "Diet Coke": "soda", "Coca-Cola": "soda", "Mello Yello": "soda", Fresca: "soda", "Barq’s": "soda" };
const THEIRS = ["Pepsi", "Mountain Dew", "Mug", "Gatorade", "Lipton", "Starbucks", "Red Bull", "Monster", "Dr Pepper", "7up", "Aquafina", "Fiji", "Tropicana", "Canada Dry", "Crush", "Fairlife", "Snapple", "Lactaid"];
export function noTest() {
  let wrong = 0;
  let count = 0;
  const ids = (typed) => [...searchProducts(typed).items, ...searchProducts(typed).close].map((p) => p.id);
  const say = (typed, why) => {
    wrong += 1;
    if (wrong <= 60) console.log(`✗ ${typed}: ${why}`);
  };
  for (const [i, how] of NO_X.entries()) for (const [j, p] of PRODUCTS.entries()) {
    // A quarter of the list for each wording, a different quarter each time.
    if ((i + j) % 4 !== 0) continue;
    const name = p.full ?? p.name;
    // "Milk instead of milk" says nothing.
    if (p.group === "milk" && /milk/.test(how)) continue;
    const typed = how.replace("X", name);
    count += 1;
    if (ids(typed).includes(p.id)) say(typed, `${p.id} is still a row`);
    if (ids(typed).length === 0 && !searchProducts(typed).say) say(typed, "nothing is shown, and nothing says why");
  }
  for (const [typed, out] of SLIPS) {
    count += 1;
    if (ids(typed).some((id) => out.test(id))) say(typed, `shows ${ids(typed).filter((id) => out.test(id))}`);
  }
  // A refused brand is never a row or a name, alone or in a list of three, whichever comes first.
  const say34 = (typed, test) => {
    count += 1;
    const f = searchProducts(typed);
    const shown = [...f.items, ...f.close].filter((p) => test.test(`${p.full ?? p.name}`));
    const named = [f.say, f.sister, ...f.missing].find((line) => line && test.test(line) && !/ comes in /.test(line));
    if (shown.length > 0 || named) say(typed, `still has ${shown.map((p) => p.id)} ${named ?? ""}`);
  };
  const any = (names) => new RegExp(names.map((name) => name.replace(/[+.]/g, "\\$&")).join("|"), "i");
  for (const [i, name] of OURS.entries()) {
    const kind = KIND[name] ?? "drinks";
    for (const typed of [`${kind}, no ${name}`, `${kind} no ${name}`, `${kind} without ${name} for us`]) say34(typed, any([name]));
    const trio = [name, OURS[(i + 5) % OURS.length], OURS[(i + 11) % OURS.length]];
    for (const typed of [`no ${trio[0]}, ${trio[1]} or ${trio[2]}`, `${kind}, no ${trio[0]}, ${trio[1]} or ${trio[2]}`, `${kind}, no ${trio[0]}, ${trio[1]}, and ${trio[2]}`, `${kind} no ${trio[0]} or ${trio[1]} or ${trio[2]}`, `3 cases ${kind}, no ${trio[0]}, ${trio[1]} or ${trio[2]}, 2 cases napkins`]) say34(typed, any(trio));
  }
  for (const [i, name] of THEIRS.entries()) {
    const trio = [name, THEIRS[(i + 3) % THEIRS.length], THEIRS[(i + 7) % THEIRS.length]];
    for (const typed of [`soda, no ${name}`, `no ${name}, milk`, `no ${trio[0]}, ${trio[1]} or ${trio[2]}`, `soda, no ${trio[0]}, ${trio[1]} or ${trio[2]}`]) say34(typed, any(trio));
  }
  for (let i = 0; i < PRODUCTS.length; i += 1) {
    const trio = [PRODUCTS[i], PRODUCTS[(i + 7) % PRODUCTS.length], PRODUCTS[(i + 19) % PRODUCTS.length]];
    const bare = (p) => (p.full ?? p.name).replace(/,/g, "");
    const typed = `drinks, no ${bare(trio[0])}, ${bare(trio[1])} or ${bare(trio[2])}`;
    count += 1;
    const left = ids(typed).filter((id) => trio.some((p) => p.id === id));
    if (left.length > 0) say(typed, `still has ${left}`);
  }
  for (const typed of STILL) {
    count += 1;
    if (ids(typed).length === 0) say(typed, "shows nothing");
  }
  console.log(`${count} searches with a "no": ${wrong} wrong`);
  return wrong;
}

/** Foods people avoid, by every kind of thing we list. A kind of thing is never listed for one: it would read as if these had none. */
const FOODS = ["nuts", "peanuts", "peanut butter", "almonds", "milk", "dairy", "lactose", "soy", "wheat", "gluten", "eggs"];
const KINDS = ["ice cream", "milkshakes", "smoothies", "iced coffee", "coffee", "milk", "soda", "water", "juice", "tea", "sports drinks", "drinks"];
const AVOID = ["K no F", "F free K", "K, my customer is allergic to F", "do the K have F", "K without F for our store", "K for someone who can't have F"];
/** What each flavor is in, by name, description or picture. */
const HAS = {
  chocolate: /chocolate|mocha|super-protein|indulgence-(?:banana|mint|rocky|cookies)|freal-(?:mint|snickers|pb-cup|oreo|mystery)/, mint: /mint|mystery/, vanilla: /vanilla|super-protein|mystery/, strawberry: /strawberry|mystery/,
  banana: /banana|mystery/, orange: /orange|-oj/, grape: /grape/, cherry: /cherry/, "fruit punch": /punch/, lemon: /lemon|sprite/, mango: /mango|mystery/, cookies: /cookies|oreo|mystery/, oreo: /oreo/, mocha: /mocha|super-protein/,
};
export function avoidTest() {
  let wrong = 0;
  let count = 0;
  const rows = (typed) => [...searchProducts(typed).items, ...searchProducts(typed).close];
  const say = (typed, why) => {
    wrong += 1;
    if (wrong <= 60) console.log(`✗ ${typed}: ${why}`);
  };
  for (const kind of KINDS) for (const food of FOODS) for (const how of AVOID) {
    // "Water, no milk" is an order without milk, so the water stays.
    if (food === "milk" ? /^(?:milk|soda|water|juice|tea|sports drinks|drinks)$/.test(kind) : kind === "milk" && /dairy|lactose/.test(food)) continue;
    const typed = how.replace("K", kind).replace("F", how.startsWith("F") ? food.replace(/s$/, "") : food);
    count += 1;
    if (rows(typed).length > 0) say(typed, `shows ${rows(typed).slice(0, 4).map((p) => p.id)}`);
    if (!searchProducts(typed).say) say(typed, "nothing says why");
  }
  for (const [i, [flavor, inside]] of Object.entries(HAS).entries()) {
    const [other, alsoInside] = Object.entries(HAS)[(i + 3) % Object.keys(HAS).length];
    for (const kind of ["ice cream", "milkshakes", "f'real", "iced coffee", "soda", "juice", "drinks"]) for (const [typed, out] of [
      [`${kind} no ${flavor}`, [inside]], [`${kind}, no ${flavor} please`, [inside]], [`no ${flavor} ${kind}`, [inside]], [`${kind} without ${flavor} or ${other}`, [inside, alsoInside]], [`${kind} no ${flavor} no ${other}`, [inside, alsoInside]], [`Saipan ${kind} no ${flavor} or ${other}`, [inside, alsoInside]],
    ]) {
      count += 1;
      const left = rows(typed).filter((p) => out.some((test) => test.test(p.id)));
      if (left.length > 0) say(typed, `shows ${left.map((p) => p.id)}`);
      if (rows(typed).length === 0 && !searchProducts(typed).say) say(typed, "nothing says why");
    }
    const typed = `ice cream, allergic to ${flavor}`;
    if (rows(typed).length > 0) say(typed, "is an allergy, and shows rows");
  }
  // No sugar: only what says Zero in its name. Calories, carbs and diabetes can't be told from a name.
  for (const [what, want] of [["coke", 3], ["soda", 5], ["sprite", 2], ["powerade", 1], ["bodyarmor", 1], ["vitaminwater", 1], ["drinks", 8], ["ice cream", 0], ["milk", 0], ["juice", 0], ["iced coffee", 0], ["fanta", 0]]) for (const how of ["X no sugar", "no sugar X", "sugar free X", "sugar-free X", "X without sugar", "X with no sugar please"]) {
    const typed = how.replace("X", what);
    count += 1;
    if (rows(typed).length !== want || rows(typed).some((p) => !/Zero/.test(p.name))) say(typed, `shows ${rows(typed).map((p) => p.id)}`);
  }
  for (const typed of ["no calorie soda", "zero calorie coke", "low calorie drinks", "calorie free soda", "low sugar juice", "no added sugar juice", "keto drinks", "soda for a diabetic", "low carb milk"]) if (rows(typed).length > 0 || !searchProducts(typed).say) say(typed, `shows ${rows(typed).map((p) => p.id)}`);
  for (const [typed, out] of [["quench no 20 oz or 600ml", /20oz|600/], ["quench no 591 ml", /20oz/], ["quench no 350 or 600", /350|600/], ["water no 6 L or 1.5 L", /6l|15l/], ["milk no quarts", /quart/], ["coke syrup no 2.5 gal", /-25$/]]) if (rows(typed).length === 0 || rows(typed).some((p) => out.test(p.id))) say(typed, `shows ${rows(typed).map((p) => p.id)}`);
  if (!rows("quench no 591 ml").some((p) => p.id === "quench-600")) say("quench no 591 ml", "600 mL is another bottle");
  console.log(`${count} searches with a food, a flavor or sugar left out: ${wrong} wrong`);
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
  // "No peanuts at all" could be about anything in it, so nothing is listed. Without that, its sentences still aren't an order, so the rows wait for a tap.
  if (firstOf(searchProducts(ORDER)) || searchProducts(ORDER).held) {
    wrong += 1;
    console.log("✗ the long order: lists items beside a no");
  }
  const answer = searchProducts(ORDER.replace(", and no peanuts at all", ""));
  const f = answer.held ?? answer;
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
