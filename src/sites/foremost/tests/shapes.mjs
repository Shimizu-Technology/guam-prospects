/** How an order says no, or both, without the word "no" doing it: "last time A, this time B", "besides A we also need B", "A ❌ B ✅". Every item, brand, kind and pack takes its turn. */
import { PRODUCTS, searchProducts, sheetFor, UNSORTED } from "./load.mjs";
/** A name buyers use, and the rows it means. */
const THINGS = {
  Coke: /^coke-(?!zero)/, "Diet Coke": /^diet-coke/, "Coke Zero": /^coke-zero/, "Cherry Coke": /^cherry-coke/, Sprite: /^sprite-(?!zero)/, "Sprite Zero": /^sprite-zero/, Fanta: /^fanta/, "Fanta Orange": /^fanta-orange/, "Fanta Grape": /^fanta-grape/, "Mello Yello": /^mello/, "Barq's": /^barqs/, "root beer": /^barqs/, "ginger ale": /^seagrams/, Fresca: /^fresca/,
  Powerade: /^powerade/, Bodyarmor: /^bodyarmor/, Vitaminwater: /^vitaminwater/, "Core Power": /^core-power/, Dasani: /^dasani/, Smartwater: /^smartwater/, "Topo Chico": /^topo/, Quench: /^quench/, "Quench 6L": /^quench-6l/, "Gold Peak": /^gold-peak/, "Fuze Tea": /^fuze/, "Minute Maid": /^(?:mm|minute-maid)/, "orange juice": /^minute-maid-oj/, "Paradise Sun": /^paradise/, CO2: /^co2/,
  "whole milk": /^milk-whole/, "1% milk": /^milk-lowfat/, "ice cream": /^indulgence/, "vanilla ice cream": /^indulgence-vanilla/, "rocky road": /^indulgence-rocky/, milkshakes: /^freal-(?!strawberry|mango|acai)/, "Snickers shake": /^freal-snickers/, "Super Coffee": /^super/, "Blend iced coffee": /^blend/, "mocha iced coffee": /mocha/, "Crystal Creamery": /^crystal/,
};
const names = Object.keys(THINGS);
const rows = (name) => PRODUCTS.filter((p) => THINGS[name].test(p.id));
/** Two that share no row, and aren't one brand said two ways. */
const apart = (a, b) => rows(a).every((p) => !rows(b).includes(p)) && !(/coke/i.test(a) && /coke/i.test(b)) && !(/sprite/i.test(a) && /sprite/i.test(b)) && !(/coffee/i.test(a) && /coffee/i.test(b)) && !(/minute|juice/i.test(a) && /minute|juice/i.test(b));
/** The items on both sides of the wish: only B, both, or only A. */
const ONLY_B = [
  "last time A, this time B", "last time we got A, this time just B", "last week 2 cs A, this week 3 cs B", "A last time, B this time", "A last week, B this week please", "do not include A with my B", "don't put any A in with my B", "the customers dont like A, send B", "our customers don't like A so just send B", "nobody buys A, send B", "no one drinks A. send 2 cs B",
  "2 cs B. no A", "I need B. Please leave out A", "B. skip the A", "cancel A. keep B", "cancel the A, keep the B", "A, no longer needed. 5 cs B", "A not needed. 5 cs B", "5 cs B. A later", "5 cs B, A next week", "we got A last week so this week only B", "A ❌ B ✅", "A 👎 B 👍", "❌ A ✅ B", "✅ B ❌ A", "✖ A ✔ B", "no A, B instead", "no A. B instead please", "B exclude A", "B, do not show A", "do not show A, B", "no A, B", "A can wait, B", "we ordered A by mistake, wanted B", "last guy sent A, we need B not that", "send B, NOT the A ones, those are too big", "A no, B", "B please, A we still got tons", "i dont want A, what about B", "B, dont show me A",
  "got A, wanted B", "you sent A, we ordered B", "yes to B, no to A", "switch from A to B", "send B. not the A one", "no problem if out of A, 2 cs B is fine",
  "A not today, 2 cs B", "A not this week, 2 cs B", "A is a no this week, 3 cs B", "2 cs B, A not this time", "B 2 cs, A not needed",
  "swap B in for the A", "swap in B for A", "sub in B for A", "switch B in for A", "swap 2 cs B in for the 2 cs A please", "substitute A with B", "sub A with B please", "substitute 2 cs A with 3 cs B", "substitute B for A", "sub B for A", "swap A for B", "replace A with B", "not A but B",
  "cut the A, B only", "take off A and add B", "delete A, add B", "pause A, send B", "B, wala A", "B, ayaw A", "B (A x)", "no need A, B only", "overstocked on A, send B", "enough A already, need B", "never mind the A, 2 cs B", "A won't work, send B", "Can I get 2 cs B? No A please.", "B. No A.",
  "2 cs A, scratch the A, get B instead", "already have A. looking for B", "returning 2 cs A, need B", "do not swap A in for B", "don't sub A for B",
];
/** The same swaps with a third item before or after. */
const SWAP_THREE = ["2 cs C, swap B in for the A", "swap in B for A, 2 cs C", "sub A with B, plus 3 cs C please", "3 cs C, substitute B for A please", "2 cs C, 3 cs A, scratch the A, get B instead"];
/** A question about one they'd like, and a no about something that isn't an item. */
const WANTED = ["why is there no A", "how come no A", "you have no A?", "you don't have any A?", "A please, don't be late", "need sum A 4 da weekend", "2 cs A, no chicken", "A, skip the fries", "A, no beer this week"];
/** Two names for one item. */
const SAME = [["Coke", "Coca-Cola"], ["soda", "pop"], ["OJ", "orange juice"], ["root beer", "Barq's"], ["low fat milk", "1% milk"], ["ginger ale", "Seagram's"], ["CO2", "carbon dioxide"], ["syrup", "bag in box"], ["Coke Zero", "Coca-Cola Zero Sugar"], ["Diet Coke", "Coke Light"], ["cookies n cream ice cream", "cookies and cream ice cream"]];
/** The second is one kind of the first. */
const ONE_KIND = [["soda", "Coke"], ["water", "Dasani"], ["milk", "whole milk"], ["ice cream", "rocky road"], ["tea", "unsweetened tea"], ["Coke", "Coke Zero"], ["Coke", "Diet Coke"], ["Powerade", "Powerade Zero"], ["milkshakes", "Snickers"], ["juice", "orange juice"]];
/** A list of what they don't want: a person reads it. */
const BANNED = ["86 list: A, B", "86 list: A", "banned items: A", "cancelled items: A", "not this week: A"];
/** A no at the end covers every line, with a comma, in brackets or after "all". */
const FOR_ALL = ["A, B and C all non TRAIT", "A, B and C all no TRAIT", "A, B and C everything non TRAIT", "A and B both without TRAIT", "A and B (no TRAIT)", "A, B, C (no TRAIT)", "A, B and C (not TRAIT)", "A and B no TRAIT", "A, B, C, no TRAIT"];
const TRAITS = { diet: (p) => /^diet/.test(p.id), zero: (p) => /zero/.test(p.id), cans: (p) => / cans?\b/i.test(p.pack), bottles: (p) => /bottles?\b/i.test(p.pack), fountain: (p) => /fountain/.test(p.id), "zero sugar": (p) => /zero/.test(p.id) };
const BOTH = ["besides A we also need B", "besides A we need B too", "besides the A, we also want 2 cs B", "A if you have it, if not B", "B if no A", "A if you got it, otherwise B", "if no A then B", "A and B, looking for both", "looking for the A and the B", "looking for A, B", "A ✅ B ✅", "✅ A, ✅ B", "4 cs A, 1 cs B no subs for the cafe Friday", "not a huge order, just 2 cs A and 1 B"];
/** They want what we have, without A. */
const NOT_A = ["besides A what do you have", "besides A what else do you have?", "what do you have besides A", "everything except A", "anything other than A"];
const PERSON = ["[x] A [ ] B", "[x] A\n[ ] B", "A (x) B (check)", "☒ A ☐ B"];
const ONLY_A = ["dont want to run out of A this weekend", "we dont have any A left for the weekend", "looking for the A", "we are looking for A", "im looking for some A for my store"];
/** A no, then "plus": A and C, never B. */
const PLUS = ["A, no B, plus C", "A, not B, plus C and D", "A but no B, plus C", "A, no B, plus we need C", "A, no B. C and D"];
const NEITHER = ["no A or B just C and D", "no A or B, just C and D please", "C and D, no A or B"];
/** A search that is only a no refuses everything joined to it, until a new wish starts. */
const ONLY_NO = ["no A and B", "no A or B", "no A, B and C", "no A, B or C", "without A and B", "skip the A and B", "no A and B please", "don't send A and B", "no A and B this week"];
const THEN_WISH = ["no A and B, just C", "no A and B, need C", "no A and B, 2 cs C", "no A, B, also C"];
const PACKED = ["bottled water", "canned soda", "Coke cans", "Powerade bottles", "20 oz Quench", "milk quarts", "ice cream", "fountain syrup", "whole milk", "Coke"];
const KINDS = { soda: /^(?:coke|diet-coke|cherry|sprite|fanta|mello|barqs|fresca|seagrams)/, water: /^(?:quench|dasani|smartwater|topo)/, tea: /^(?:gold-peak|fuze)/, "ice cream": /^indulgence/, milkshake: /^freal/, "sports drink": /^(?:powerade|bodyarmor)/, milk: /^milk/, "iced coffee": /^(?:blend|super)/ };
const IN_KIND = { soda: ["Coke", "Diet Coke", "Coke Zero", "Cherry Coke", "Sprite", "Fanta", "Mello Yello", "root beer", "Barq's", "ginger ale", "Fresca"], water: ["Dasani", "Smartwater", "Topo Chico", "Quench"], tea: ["Gold Peak", "Fuze Tea"], "ice cream": ["vanilla", "rocky road", "strawberry"], milkshake: ["Snickers", "vanilla", "mint"], "sports drink": ["Powerade", "Bodyarmor"], milk: ["1%", "whole"], "iced coffee": ["Super Coffee", "Blend"] };
const FLAVORS = { vanilla: /vanilla/, "rocky road": /rocky/, strawberry: /strawberry/, Snickers: /snickers/, mint: /mint/, "1%": /lowfat/, whole: /whole/, Blend: /^blend/ };
const OTHERS = ["other KIND than A", "any other KIND than A", "another KIND than A", "some other KIND besides A", "do you have any other KIND than A?", "different KIND than A", "KIND other than A", "what other KIND do you have besides A"];
const CHOCOLATE = /choc|mocha|snickers|rocky|cookies|oreo|mint|banana$|pb-cup|mystery/;
/** A no to a company takes out all it sells, beside an item of the other one. "No Coke" is only the drink. */
const SOLD_BY = [["Coca-Cola", /^(?!milk|quench|blend|super|indulgence|freal|crystal|mccolls|co2|dispensers)/, ["Quench", "whole milk", "vanilla ice cream", "Super Coffee"]], ["Foremost", /^(?:milk|quench|blend|super|indulgence|freal|crystal|mccolls)/, ["Sprite", "Dasani", "orange juice", "Powerade"]]];
const NO_COMPANY = ["B, no A products", "no A brands, just B", "B, nothing from A", "B, no A stuff", "2 cs B. No A products please.", "B but not the A side", "5 cs B and 2 cs water, no A products"];
const allOf = (f) => [...f.items, ...f.close, ...(f.held?.items ?? []), ...(f.held?.close ?? [])];

/** An item we list by that very name is never "the closest". */
const plainly = (f) => (f.items.length === 0 && f.close.length > 0 && !f.say ? f.close[0].id : "");

export function shapesTest(turn = 0, turns = 1) {
  let count = 0;
  let wrong = 0;
  const check = (search, { want = [], never = [], only, person = false, held = false, both = false }) => {
    count += 1;
    if (count % turns !== turn) return;
    const f = searchProducts(search);
    const shown = [...f.items, ...f.close];
    const every = allOf(f);
    const bad = never.find((test) => every.some((p) => test.test(p.id)));
    const why = bad ? `shows ${every.find((p) => bad.test(p.id)).id}`
      : person ? (every.length > 0 || f.say !== UNSORTED ? `isn't left to a person: ${f.kind} ${f.say}` : "")
      : held && shown.length === 0 ? ""
      : want.some((test) => !shown.some((p) => test.test(p.id))) ? `lost ${want.find((test) => !shown.some((p) => test.test(p.id)))}`
      : only && shown.find((p) => !only.test(p.id)) ? `adds ${shown.find((p) => !only.test(p.id)).id}`
      : both && f.head ? `says ${f.head}` : both && plainly(f) ? `calls ${plainly(f)} the closest` : "";
    if (!why) return;
    wrong += 1;
    console.log(`✗ ${search.replace(/\n/g, "⏎")}: ${why}`);
  };
  const put = (form, at) => form.replace(/\b[ABCD]\b/g, (key) => at[key] ?? key);
  names.forEach((a, i) => {
    // Each name meets seven others, near and far in the list.
    const others = [1, 4, 9, 13, 17, 22, 31].map((n) => names[(i + n) % names.length]).filter((b) => apart(a, b));
    for (const b of others) {
      const [ra, rb] = [THINGS[a], THINGS[b]];
      // The mocha has milk in it, so a no to milk beside it goes to a person.
      for (const form of ONLY_B) if (!((form.includes("show A") || form === "no A, B") && /milk/.test(a) && /coffee/.test(b))) check(put(form, { A: a, B: b }), { want: [rb], never: [ra], held: /[👎❌✖]/u.test(form) });
      for (const form of BOTH) check(put(form, { A: a, B: b }), { want: [ra, rb], both: true });
      for (const form of PERSON) check(put(form, { A: a, B: b }), { person: true });
    }
    for (const b of others.slice(0, 2)) for (const form of BANNED) check(put(form, { A: a, B: b }), { never: [/./], held: true });
    for (const b of others.slice(2, 5)) for (const form of ONLY_NO.filter((form) => !form.includes("C"))) check(put(form, { A: a, B: b }), { never: [THINGS[a], THINGS[b]], held: true });
    for (const form of WANTED) check(put(form, { A: a }), { want: [THINGS[a]] });
    for (const form of ONLY_A) check(put(form, { A: a }), { want: [THINGS[a]], both: true });
    for (const form of NOT_A) check(put(form, { A: a }), { want: [/^(?!x)/], never: [THINGS[a]], held: true });
    others.slice(1, 5).forEach((b, n) => {
      const c = names.find((name, at) => at > (i + n * 7) % names.length && apart(a, name) && apart(b, name) && ![...rows(a), ...rows(b)].some((p) => p.group === rows(name)[0].group && p.group !== "fountain" && p.group !== "packaged"));
      const d = c && names.findLast((name) => name !== a && name !== b && apart(a, name) && apart(b, name) && apart(c, name) && name !== "mocha iced coffee");
      if (c) for (const form of SWAP_THREE) check(put(form, { A: a, B: b, C: c }), { want: [THINGS[b], THINGS[c]], never: [THINGS[a]] });
      if (c) for (const form of THEN_WISH) check(put(form, { A: a, B: b, C: c }), { want: [THINGS[c]], never: [THINGS[a], THINGS[b]] });
      if (c) for (const form of ["no A, B and C", "no A, B or C"]) check(put(form, { A: a, B: b, C: c }), { never: [THINGS[a], THINGS[b], THINGS[c]], held: true });
      if (c && d) for (const form of PLUS) check(put(form, { A: a, B: b, C: c, D: d }), { want: [THINGS[a], THINGS[c], ...(/\bD\b/.test(form) ? [THINGS[d]] : [])], never: [THINGS[b]] });
      // One item after the no is wanted. A list there is left out and asked about.
      if (c) check(put("A, no B, C", { A: a, B: b, C: c }), { want: [THINGS[a], THINGS[c]], never: [THINGS[b]] });
      // A new line, a slash, a semicolon or a dash ends the no, and an amount after a comma does, too.
      if (c) for (const form of ["A 5 cs\nno B\nC 2 cs", "A / skip the B / C", "A 5; no B; C", "A - no B - C 3", "A 3, no B, C 4 cs", "A, no B, 2 cs C"]) check(put(form, { A: a, B: b, C: c }), { want: [THINGS[a], THINGS[c]], never: [THINGS[b]] });
      if (c && d) {
        const listed = put("A, no B, C and D", { A: a, B: b, C: c, D: d });
        check(listed, { never: [THINGS[b], THINGS[c], THINGS[d]], held: true });
        const either = searchProducts(listed).either;
        if (either) check(either.want, { want: [THINGS[a], THINGS[c], THINGS[d]], never: [THINGS[b]] });
      }
      if (c && d) for (const form of NEITHER) check(put(form, { A: a, B: b, C: c, D: d }), { want: [THINGS[c], THINGS[d]], never: [THINGS[a], THINGS[b]] });
    });
  });
  for (const [company, its, others] of SOLD_BY) for (const b of others) for (const form of NO_COMPANY) check(put(form, { A: company, B: b }), { want: [THINGS[b]], never: [its] });
  for (const [one, two] of SAME) for (const form of ["no A, just B", "no A just B please", "no B, just A", "no A, only B"]) check(put(form, { A: one, B: two }), { never: [/./], held: true });
  for (const [kind, one] of ONE_KIND) for (const form of ["no A, just B", "no A, only B please"]) {
    const own = new Set(searchProducts(one).items.map((p) => p.id));
    check(put(form, { A: kind, B: one }), { want: [new RegExp(`^(?:${[...own].join("|")})$`)], only: new RegExp(`^(?:${[...own].join("|")})$`), both: true });
  }
  const packaged = ["Coke", "Sprite", "Fanta", "Powerade", "Vitaminwater", "Bodyarmor", "Dasani", "Gold Peak", "whole milk"];
  packaged.forEach((a, i) => {
    for (const [trait, has] of Object.entries(TRAITS)) for (const step of [1, 2, 4]) for (const form of FOR_ALL) {
      const [b, c] = [packaged[(i + step) % packaged.length], packaged[(i + step + 2) % packaged.length]];
      check(put(form, { A: a, B: b, C: c }).replace("TRAIT", trait), { never: PRODUCTS.filter(has).map((p) => new RegExp(`^${p.id}$`)) });
    }
  });
  for (const a of PACKED) for (const b of PACKED) if (a !== b) for (const form of ["no A and B", "no A or B"]) {
    const never = [a, b].flatMap((name) => searchProducts(name).items.map((p) => new RegExp(`^${p.id}$`)));
    check(put(form, { A: a, B: b }), { never, held: true });
  }
  // Three sizes with one unit at the end are three sizes.
  for (const form of ["350 600 mL and 1.5 L Quench", "Quench 350 mL, 600 mL and 1.5 L"]) check(form, { want: [/^quench-350/, /^quench-600/, /^quench-15l/], only: /^quench-(?:350|600|15l)/, both: true });
  // The rest of the kind, never the one they named.
  for (const [kind, of] of Object.entries(KINDS)) for (const name of IN_KIND[kind]) {
    const no = kind === "ice cream" || kind === "milkshake" || kind === "milk" || name === "Blend" ? FLAVORS[name] : THINGS[name] ;
    for (const form of OTHERS) for (const k of [kind, `${kind}s`]) check(form.replace("KIND", k).replace(/\bA$|\bA(?=\?)/, name), { want: [of], never: [no], only: of });
    for (const form of ["everything but NAME KIND", "anything but NAME KIND", "anything except NAME KINDs", "anything besides the NAME KIND"]) if (/ice cream|milkshake/.test(kind) && name !== "Snickers" && name !== "rocky road") check(form.replace("KIND", kind).replace("NAME", name), { want: [of], never: [no], only: of });
  }
  for (const kind of ["ice cream", "milkshakes", "shakes"]) for (const form of ["anything but chocolate KIND", "everything except chocolate KIND", "KIND, anything but chocolate", "any KIND but chocolate"]) check(form.replace("KIND", kind), { never: [CHOCOLATE, /^(?!indulgence|freal)/], want: [/vanilla/] });
  // A pack made of quart cartons goes with the quart cartons.
  for (const milk of ["milk", "whole milk", "1% milk", "low fat milk", "UHT milk", "milk and Sprite"]) for (const form of ["MILK, no quart cartons", "MILK no quarts", "MILK, not in quarts", "MILK but no quart cartons please", "no quart cartons, MILK", "MILK without quarts"]) check(form.replace("MILK", milk), { never: [/milk-.*(?:quart|gallon)/] });
  for (const [name, test] of Object.entries(THINGS)) if (/coke|sprite|fanta orange|barq|dasani|powerade/i.test(name)) for (const [pack, had] of [["cans", / cans?\b/i], ["bottles", /bottles?/i], ["bag in box", /bag-in-box/i], ["12 packs", /12-packs?/i]]) for (const form of ["NAME, no PACK", "NAME but not in PACK", "no PACK, NAME"]) {
    const never = PRODUCTS.filter((p) => test.test(p.id) && had.test(p.pack)).map((p) => new RegExp(`^${p.id}$`));
    if (never.length > 0) check(form.replace("NAME", name).replace("PACK", pack), { never });
  }
  // Half a gallon is not a gallon, however it's written, and the item line never carries another size.
  for (const [ways, size] of [[["1/2 gallon", "½ gallon", "half gallon", "half-gallon", "1/2 gal", "½ gal", "half gal"], "half"], [["1/4 gallon", "¼ gallon", "quarter gallon"], "quarter"]]) for (const milk of ["whole milk", "1% milk", "low fat milk"]) for (const way of ways) for (const form of [`${way} ${milk}`, `${milk} ${way}`, `2 ${way} ${milk}`, `${way} of ${milk}`]) {
    count += 1;
    if (count % turns !== turn) continue;
    const f = searchProducts(form);
    const first = f.items[0] ?? f.close[0];
    const line = first ? `${sheetFor(first.id, form).about?.[0]?.join(" ") ?? ""}` : "";
    // A quart is a quarter gallon, so that one is listed.
    if (size === "quarter" ? /quart$/.test(first?.id) && !f.items.some((p) => /gallon$/.test(p.id)) : f.items.length === 0 && /quart$/.test(first?.id) && /in a half gallon/.test(f.say ?? "") && !/\d|quart|gallon/.test(line.replace("1%", ""))) continue;
    wrong += 1;
    console.log(`✗ ${form} (${size}): ${f.kind} ${f.say} ${first?.id} ${line}`);
  }
  // "Looking for the" changes nothing.
  for (const name of names) for (const pack of ["", " in cans", " in bottles"]) {
    count += 1;
    if (count % turns !== turn) continue;
    const [f, g] = [`looking for the ${name}${pack}`, `${name}${pack}`].map((search) => searchProducts(search));
    if (JSON.stringify([f.items, f.close, f.say].map((x) => x ?? null)) === JSON.stringify([g.items, g.close, g.say].map((x) => x ?? null))) continue;
    wrong += 1;
    console.log(`✗ looking for the ${name}${pack}: ${allOf(f).map((p) => p.id).slice(0, 3)} | ${f.say}, not ${allOf(g).map((p) => p.id).slice(0, 3)} | ${g.say}`);
  }
  console.log(`${Math.ceil(count / turns)} searches in ${ONLY_B.length + ONLY_NO.length + THEN_WISH.length + BOTH.length + PERSON.length + PLUS.length + OTHERS.length} shapes: ${wrong} wrong`);
  return wrong;
}
