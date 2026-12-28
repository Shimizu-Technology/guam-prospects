/**
 * A "no" with more than one thing after it, a "no" in brackets, and whole orders.
 * What fits each piece is written out here, so none of it comes from the code being checked.
 */
import { PRODUCTS, searchProducts, sideFor } from "./load.mjs";

const shown = (f) => [...f.items, ...f.close, ...(f.held ? [...f.held.items, ...f.held.close] : [])];
const fits = (test) => PRODUCTS.filter((p) => test.test(p.id));
const row = (test) => (p) => test.test(p.id);
/** What a buyer calls it, and which rows that is. The first of each kind is what's asked for. */
const HEADS = [
  ["milk", /^milk/, [["1%", /lowfat/], ["low fat", /lowfat/], ["whole", /^milk-whole/], ["gallon packs", /-gallon$/], ["gallons", /-gallon$/], ["quarts", /^milk-.*-quart$/], ["250ml", /-250$/], ["250 mL cartons", /-250$/]]],
  ["quench", /^quench/, [["6L", /quench-6l/], ["6 L jugs", /quench-6l/], ["1.5L", /quench-15l/], ["600ml", /quench-600/], ["350 mL bottles", /quench-350/], ["20 oz", /quench-20oz/]]],
  ["fanta", /^fanta/, [["orange", /fanta-orange/], ["grape", /fanta-grape/], ["pineapple", /fanta-pine/], ["fruit punch", /fanta-punch/], ["strawberry", /fanta-straw/], ["cans", /^fanta.*-cans/], ["syrup", /^fanta.*-fountain/], ["2.5 gal bags", /fanta-strawberry-fountain/]]],
  ["coke", /coke/, [["diet", /diet-coke/], ["zero", /zero/], ["cherry", /cherry/], ["cans", /coke-cans/], ["fountain syrup", /coke.*fountain/], ["2.5 gal", /diet-coke-fountain-25/]]],
  ["powerade", /^powerade/, [["fruit punch", /powerade-punch/], ["mountain blast", /powerade-blast/], ["zero", /powerade-zero/], ["20 oz bottles", /powerade.*-bottles/], ["2.5 gal bags", /powerade-blast-fountain-25/], ["5 gal", /powerade-(?:blast|punch)-fountain$/]]],
  ["sprite", /^sprite/, [["zero", /sprite-zero/], ["cans", /sprite-cans/], ["syrup", /sprite.*fountain$/], ["5 gal bags", /sprite-fountain/]]],
  ["ice cream", /^indulgence/, [["vanilla", /-vanilla/], ["strawberry", /indulgence-straw/], ["rocky road", /-rocky/], ["mint chocolate chip", /-mint/], ["banana susana", /-banana$/]]],
];
const JOINED = [["or", " or "], ["nor", " nor "], ["and", " and "], ["comma or", ", or "], ["comma", ", "], ["slash", "/"], ["spaced slash", " / "]];
/** Every pair, both ways round, with seven ways to join them. Neither may show, and what's left has to. */
export function mixTest(every = 1) {
  let wrong = 0;
  let empty = 0;
  let n = 0;
  let turn = 0;
  for (const [head, all, pieces] of HEADS) for (const [a, isA] of pieces) for (const [b, isB] of pieces) {
    if (a === b || String(isA) === String(isB)) continue;
    const left = fits(all).filter((p) => !isA.test(p.id) && !isB.test(p.id));
    for (const [, mark] of JOINED) for (const typed of [`${head}, no ${a}${mark}${b}`, `${head} without ${a}${mark}${b} please`]) {
      if ((turn += 1) % every) continue;
      n += 1;
      const f = searchProducts(typed);
      // "Milk, no 1%, whole" would leave nothing if it refused both, so the whole milk is what they'd like.
      const wish = left.length === 0 && mark === ", ";
      const bad = shown(f).filter((p) => isA.test(p.id) || (!wish && isB.test(p.id)));
      if (bad.length > 0) {
        wrong += 1;
        if (wrong <= 40) console.log(`MIXED ${typed}: ${bad.map((p) => p.id).slice(0, 4).join(" ")}`);
      } else if (left.length > 0 && !shown(f).some((p) => left.includes(p))) {
        empty += 1;
        if (process.env.EMPTY) console.log(`EMPTY ${typed}: ${f.say}`);
      }
    }
  }
  console.log(`${n} searches with two kinds of "no", ${wrong} wrong, ${empty} where nothing was listed`);
  return wrong;
}

/** A "no" in brackets, with one or two more items around it. */
const OTHERS = [["dasani", /^dasani/], ["whole milk", /^milk-whole/], ["quench 6L", /quench-6l/], ["barq's root beer", /barqs/], ["blend mocha", /blend-mocha/], ["sprite cans", /sprite-cans/]];
const onlyIn = (is, a) => (/^cans?$/.test(a) ? fits(is).every((p) => / cans?\b/.test(p.pack)) : /^20 oz(?: bottles?)?$/.test(a) ? fits(is).every((p) => /20 oz bottle/.test(p.pack)) : false);
export function bracketTest() {
  let wrong = 0;
  let n = 0;
  for (const [head, all, pieces] of HEADS) for (const [a, isA] of pieces) for (const [i, [other, isOther]] of OTHERS.entries()) {
    if (all.test(fits(isOther)[0].id)) continue;
    const [third, isThird] = OTHERS[(i + 1) % OTHERS.length];
    for (const no of ["no", "not", "without"]) for (const [typed, want, said = want] of [
      [`${head} (${no} ${a}) and ${other}`, [isOther]], // At the end it's about every line, so one that only comes in cans goes too.
      [`${other}, ${head} (${no} ${a})`, onlyIn(isOther, a) && !/cans$/.test(other) ? [] : [isOther], [isOther]], [`${head} (${no} ${a}), ${other} and ${third}`, all.test(fits(isThird)[0].id) ? [isOther] : [isOther, isThird]],
    ]) {
      n += 1;
      const f = searchProducts(typed);
      const rows = [...f.items, ...f.close];
      const own = rows.filter((p) => all.test(p.id));
      const why = own.some((p) => isA.test(p.id) && !want.some((w) => w.test(p.id)) && !OTHERS.some(([name, is]) => typed.includes(name) && is.test(p.id))) ? "shows what they left out" : own.length === 0 ? "lost the item" : want.some((w) => !rows.some(row(w))) ? "lost another" : sideFor(undefined, typed) !== (said.some((w) => coke(fits(w)[0])) === said.some((w) => !coke(fits(w)[0])) || coke(own[0]) !== coke(fits(said[0])[0]) ? "both" : coke(own[0]) ? "coke" : "foremost") ? "office" : "";
      if (why) {
        wrong += 1;
        if (wrong <= 30) console.log(`BRACKETS ${typed}: ${why} | ${f.say ?? ""} | ${rows.slice(0, 6).map((p) => p.id).join(" ")}`);
      }
    }
  }
  console.log(`${n} searches with a "no" in brackets, ${wrong} wrong`);
  return wrong;
}
const coke = (p) => !/^(?:milk|quench|blend|super|indulgence|freal|crystal|mccolls)/.test(p.id);

/** Orders of two to six items, joined every which way. Each item has a row, or its name under "Also in your question". */
const THINGS = [
  ["coke cans", /^coke-cans/], ["diet coke", /diet-coke/], ["coke zero", /coke-zero/], ["sprite", /^sprite/], ["sprite cans", /sprite-cans/], ["fanta orange", /fanta-orange/], ["root beer", /barqs/], ["cherry coke", /cherry/], ["mello yello", /mello/],
  ["powerade mountain blast", /powerade-blast/], ["powerade fruit punch", /powerade-punch/], ["dasani", /dasani/], ["smartwater", /smartwater/], ["minute maid lemonade", /lemonade/], ["orange juice", /minute-maid-oj/], ["gold peak tea", /gold-peak/], ["fuze raspberry", /fuze-r/], ["fresca", /fresca/], ["seagrams ginger ale", /seagrams/], ["core power", /core-power/], ["topo chico", /topo/], ["bodyarmor", /bodyarmor/], ["vitaminwater", /vitaminwater/],
  ["quench 600ml", /quench-600/], ["quench 6L", /quench-6l/], ["quench 350 ml", /quench-350/], ["whole milk", /^milk-whole/], ["1% milk", /lowfat/], ["whole milk quarts", /milk-whole-quart/], ["blend mocha", /blend-mocha/], ["foremost blend espresso", /blend-esp/], ["super coffee", /^super/],
  ["vanilla ice cream", /indulgence-van/], ["rocky road", /rocky/], ["banana susana", /-banana$/], ["cookies n cream ice cream", /cookies/], ["mint chocolate chip", /mint/], ["snickers shake", /snickers/], ["mango smoothie", /mango/], ["oreo milkshake", /oreo/], ["crystal creamery", /crystal/], ["mccolls", /mccolls/], ["co2", /co2/], ["coke syrup", /coke.*fountain/], ["sprite bib", /sprite.*fountain/],
];
const AMOUNTS = ["", "", "", "2 cases ", "5 cs ", "a case of ", "3 boxes ", "10 ", "1 pallet ", "2x "];
const MARKS = [", ", ", ", " and ", " & ", " + ", "; ", "\n", " / ", " plus ", ", and ", " with ", " - "];
const HELLOS = ["", "", "", "hi, ", "need ", "please send ", "can we get ", "good morning, we need ", "order: "];
const ENDS = ["", "", "", " please", " thanks", " for friday", " asap", "?"];
export function orderTest(count = 2000, seed = 7) {
  let state = seed;
  const next = (n) => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return Math.floor((state / 2147483648) * n);
  };
  let lost = 0;
  let quiet = 0;
  let held = 0;
  for (let i = 0; i < count; i += 1) {
    const things = [];
    const many = 2 + next(5);
    while (things.length < many) {
      const thing = THINGS[next(THINGS.length)];
      if (!things.includes(thing)) things.push(thing);
    }
    const typed = `${HELLOS[next(HELLOS.length)]}${things.map(([name], at) => `${at ? MARKS[next(MARKS.length)] : ""}${AMOUNTS[next(AMOUNTS.length)]}${name}`).join("")}${ENDS[next(ENDS.length)]}`;
    const f = searchProducts(typed);
    const rows = [...f.items, ...f.close];
    if (rows.length === 0) {
      // "Coke + Sprite - Fanta": plus and minus, or only dashes? The shared reader holds those.
      if (/ \+ [^]* - /.test(typed)) {
        held += 1;
        continue;
      }
      quiet += 1;
      if (process.env.EMPTY) console.log(`QUIET ${JSON.stringify(typed)}: ${f.say}`);
      continue;
    }
    // After a plus, a dash is a no: "Coke + Sprite - Fanta".
    const minus = (name) => typed.includes(" + ") && new RegExp(` \\+ [^]* - (?:[^,;+]*? )?${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(typed);
    const gone = things.filter(([name, is]) => !minus(name) && !rows.some(row(is)) && !f.missing.some((m) => m.toLowerCase().includes(name)));
    if (gone.length > 0) {
      lost += 1;
      if (lost <= 40) console.log(`LOST ${JSON.stringify(typed)}: ${gone.map(([name]) => name).join(", ")}`);
    }
  }
  console.log(`${count} orders of two to six items, ${lost} lost one, ${quiet} with nothing listed, ${held} with a plus and a minus wait for Ask`);
  return lost + quiet;
}

/** "Please", "thanks" and "hi" in front, or a last word like "today", change nothing about what they leave out. */
const AFTER = [" please", ", thanks", " tnx", " please thanks", ", hi", " in the order", " this week", " today", " this time", " for now", " on this order"];
export function politeTest(searches, every = 1) {
  const says = searches.filter((s) => s.length < 160 && !/^(?:please|pls|hi|hello|hey|thanks|good \w+|hafa adai)\b/i.test(s) && /\b(?:no|not|nor|without|except|besides|minus|skip|hold|avoid|instead|rather|don[’']?t|remove|cancel|stop|but)\b|\bfree\b/i.test(s)).filter((_, i) => i % every === 0);
  const key = (f) => `${shown(f).map((p) => p.id).sort().join(" ")}`;
  let wrong = 0;
  let n = 0;
  for (const search of says) {
    const plain = key(searchProducts(search));
    const end = search.replace(/[\s.!]+$/, "");
    const after = /[?)\]]$|\b(?:please|pls|plz|thanks|thank you|today|now|time)$/i.test(end) ? [] : AFTER;
    for (const said of [...["please ", "thanks, ", "tnx, ", "hi, "].map((before) => `${before}${search}`), ...after.map((last) => `${end}${last}`)]) {
      n += 1;
      const other = key(searchProducts(said));
      if (other === plain) continue;
      const more = other.split(" ").filter((id) => id && !plain.split(" ").includes(id));
      // Holding back is safe. Listing something the plain words left out isn't.
      const why = other === "" ? "held back" : plain === "" ? "listed" : more.length > 0 ? `adds ${more.slice(0, 3).join(" ")}` : "lists fewer";
      wrong += 1;
      if (wrong <= 60) console.log(`POLITE ${JSON.stringify(said)}: ${why}`);
    }
  }
  console.log(`${n} searches that leave something out, with a hello in front or a last word like "please", ${wrong} with other rows`);
  return wrong;
}

/** Every name on the list ruled out: alone, with a second one both ways round, and as an exception with a third. */
const HEAD_OF = { milk: "milk", water: "water", coffee: "iced coffee", "ice-cream": "ice cream", dairy: "shakes and smoothies", fountain: "drinks", packaged: "drinks", more: "drinks" };
export function namesTest(every = 1) {
  const names = [...new Map(PRODUCTS.filter((p) => p.id !== "dispensers").map((p) => [p.full ?? p.name, p])).entries()];
  let wrong = 0;
  let empty = 0;
  let n = 0;
  for (const [i, [name, p]] of names.entries()) {
    if (i % every) continue;
    const [other, q] = names[(i * 7 + 11) % names.length];
    const [third, r] = names[(i * 13 + 29) % names.length];
    const head = HEAD_OF[p.group];
    for (const [typed, out] of [[`no ${name}`, [p]], [`${head}, no ${name}`, [p]], [`no ${name} or ${other}`, [p, q]], [`no ${other} or ${name}`, [p, q]], [`${head}, no ${name} or ${other}`, [p, q]], [`${head} except ${name} and ${third}`, [p, r]], [`${head} but no ${third} or ${name}`, [p, r]]]) {
      n += 1;
      const f = searchProducts(typed);
      const bad = shown(f).filter((row) => out.some((o) => o.id === row.id || (o.name === row.name && !/\d|gallon|quart/.test(o.name))));
      if (bad.length > 0) {
        wrong += 1;
        if (wrong <= 40) console.log(`NAMES ${typed}: ${bad.map((row) => row.id).join(" ")}`);
      } else if (shown(f).length === 0 && !typed.startsWith("no ")) {
        empty += 1;
        if (process.env.EMPTY) console.log(`EMPTY ${typed}: ${f.say}`);
      }
    }
  }
  console.log(`${n} searches that leave out a name on the list, ${wrong} wrong, ${empty} where nothing was listed`);
  return wrong;
}

/** The ways a buyer writes "except" before a list, a container left out first, and "no need to send". */
export function markTest() {
  let wrong = 0;
  let n = 0;
  const look = (typed, bad, want) => {
    n += 1;
    const f = searchProducts(typed);
    const rows = shown(f);
    const shows = rows.filter((p) => bad.some((is) => is.test(p.id)));
    const why = shows.length > 0 ? `shows ${shows.map((p) => p.id).slice(0, 3).join(" ")}` : rows.length > 0 && want.some((is) => !rows.some(row(is))) ? "lost one they want" : "";
    if (!why) return;
    wrong += 1;
    if (wrong <= 40) console.log(`MARKS ${JSON.stringify(typed)}: ${why}`);
  };
  for (const [head, , pieces] of HEADS) for (const [i, [a, isA]] of pieces.entries()) {
    const [b, isB] = pieces[(i + 1) % pieces.length];
    for (const mark of ["excluding:", "except:", "no:", "minus -", "without:", "but not:", "excluding -"]) for (const join of [" and ", " or ", ", ", "\n"]) look(`${head}, ${mark} ${a}${join}${b}`, [isA, isB], []);
  }
  for (const [i, [name, is]] of THINGS.entries()) for (const [other, isOther] of [THINGS[(i * 5 + 3) % THINGS.length], THINGS[(i * 11 + 7) % THINGS.length]]) {
    if (name === other || PRODUCTS.some((p) => is.test(p.id) && isOther.test(p.id))) continue;
    for (const no of ["no need to send ", "you don't have to add ", "don't bring any ", "skip the "]) look(`${no}${name}, just ${other}`, [is], [isOther]);
    look(`no jugs, ${name} and ${other}`, [/quench-6l/], [is, isOther].filter((test) => fits(test).some((p) => p.id !== "quench-6l")));
  }
  console.log(`${n} searches with "except:", a container left out first and "no need to send", ${wrong} wrong`);
  return wrong;
}

/** Calories, sugar, caffeine and the rest: nothing here says, so that comes first, and only their item stands under it. */
const ASKED = [(x) => `how many calories in ${x}`, (x) => `calories in ${x}?`, (x) => `how much sugar is in ${x}`, (x) => `how much sugar does ${x} have`, (x) => `does ${x} have caffeine`, (x) => `is there caffeine in ${x}?`, (x) => `how much caffeine in ${x}`, (x) => `sodium in ${x}`, (x) => `how many carbs in ${x}`, (x) => `${x} nutrition facts`, (x) => `nutrition info for ${x}`, (x) => `what are the ingredients in ${x}`, (x) => `${x} ingredients`, (x) => `what's in the ${x}`, (x) => `what is ${x} made of`, (x) => `hi, how much protein is in ${x}? thanks`];
export function contentsTest() {
  let wrong = 0;
  let n = 0;
  for (const [name, is] of THINGS) for (const say of ASKED) {
    const typed = say(name);
    n += 1;
    const f = searchProducts(typed);
    const rows = shown(f);
    const why = !/^We can.t tell from here/.test(f.say ?? "") ? `says ${f.say ?? "nothing"}` : f.items.length > 0 ? "lists it as the answer" : rows.length === 0 ? "" : !is.test(rows[0].id) ? `shows ${rows[0].id}` : "";
    if (!why) continue;
    wrong += 1;
    if (wrong <= 40) console.log(`CONTENTS ${JSON.stringify(typed)}: ${why}`);
  }
  console.log(`${n} questions about what's in an item, ${wrong} answered as if the list said`);
  return wrong;
}

/** Every brand and flavor with one letter dropped, doubled or swapped, and how each sounds. The misses are listed. */
const SAID = [
  ["minute maid", /minute-maid|^mm-/, "minit maid,minute made,minnit maid,minute mayd,minut maid"], ["fuze tea", /^fuze/, "fuse tea,fuz tea,fuzz tea,fooze tea,fuze te"], ["vitaminwater", /^vitamin/, "vitamen water,vitimin water,vitamin watter,vitmin water"],
  ["barq's root beer", /barqs/, "barqs rootbear,barks root beer,barcs rootbeer,barx root beer,rootbeer barq"], ["diet coke", /diet-coke/, "dt coke,diet cok,diat coke,deit coke,diet koke"], ["banana susana", /-banana$/, "banana suzanna,banana sussanna,bannana susana,banana susanna,banana suzana"],
  ["crystal creamery", /crystal/, "krystal creamery,cristal creamery,crystal creamry,chrystal creamery"], ["paradise sun", /paradise/, "paradise sunn,paradice sun,paradise sun,pardise sun"], ["mello yello", /mello/, "mellow yellow,melo yelo,mellow yello,melloyellow"], ["gold peak", /gold-peak/, "gold peek,gold pick tea,goldpeek,gold peak te"],
  ["topo chico", /topo/, "topo chiko,topo cheeko,topa chico,toppo chico"], ["core power", /core-power/, "cor power,core powder,kore power,corepowr"], ["smartwater", /smartwater/, "smart watter,smrt water,smart watr"], ["bodyarmor", /bodyarmor/, "body armer,body armour,bodyarmer,body armr"],
  ["powerade", /powerade/, "poweraid,power aid,powerad,powrade,power ade"], ["seagram's ginger ale", /seagrams/, "segrams ginger ale,seagrams gingerale,seagrahams ginger ale"], ["fresca", /fresca/, "freska,frescca,fresco soda"], ["fanta orange", /fanta-orange/, "phanta orange,fanta ornge,fnta orange,fanta oringe"],
  ["sprite", /^sprite/, "spright,sprit,spryte,sprtie"], ["coca-cola", /coke/, "coka cola,cocacola,koka kola,coca colla,coco cola"], ["dasani", /dasani/, "dasanni,desani,dasony,dassani"], ["quench", /^quench/, "kwench,quinch,quensh,qwench"], ["indulgence", /indulgence/, "indulgance,indulgense,endulgence,indulgenc"],
  ["super coffee", /^super/, "super cofee,supercoffe,suprr coffee,super koffee"], ["foremost blend", /^blend/, "formost blend,foremost blnd,foremost bland"], ["cappuccino", /cappuccino/, "cappucino,capuccino,capuchino,cappacino"], ["espresso", /espresso/, "expresso,espreso,esspresso"], ["mocha", /mocha/, "moca,mocka,mokka coffee"],
  ["vanilla ice cream", /vanilla/, "vanila ice cream,vannilla ice cream,vanella ice cream"], ["chocolate ice cream", /chocolate/, "choclate ice cream,chocolat ice cream,chocolte ice cream"], ["strawberry ice cream", /strawberry/, "strawbery ice cream,stawberry ice cream,strawberrie ice cream"], ["rocky road", /rocky/, "rockey road,rocky rode,roky road,rocky raod"], ["mint chocolate chip", /mint/, "mint choc chip,mint chocolat chip,mint choclate chip"], ["cookies n' cream", /cookies|oreo/, "cookies and creme,cookie n cream,cookys and cream"],
  ["oreo", /oreo/, "orio shake,oreyo milkshake,orreo shake"], ["snickers", /snickers/, "snikers,snickars shake,snicker shake"], ["mango smoothie", /mango/, "mengo smoothie,mango smothie,manggo smoothie"], ["acai berry", /acai/, "acia berry,assai berry smoothie,acai bery"], ["mccoll's", /mccolls/, "mcolls,maccolls,mc colls,mccols"], ["f'real", /^freal/, "freal,f real,free real shakes,freel shakes"],
  ["lemonade", /lemonade/, "lemonaid,lemon ade,limonade"], ["raspberry tea", /raspberry/, "rasberry tea,raspbery tea,razberry tea"], ["pineapple fanta", /pineapple/, "pinapple fanta,pineaple fanta,pine apple fanta"], ["grape fanta", /grape/, "grap fanta,greap fanta"], ["cherry coke", /cherry/, "chery coke,cheery coke,cherrie coke"], ["fruit punch", /punch/, "froot punch,fruit punsh,fruitpunch"],
];
export function spellingTest() {
  let n = 0;
  const missed = [];
  const look = (typed, is) => {
    n += 1;
    const first = [...searchProducts(typed).items, ...searchProducts(typed).close][0];
    if (!first || !is.test(first.id)) missed.push(`${typed}${first ? ` (${first.id})` : ""}`);
  };
  for (const [name, is, said] of SAID) {
    for (const typed of said.split(",")) look(typed, is);
    const letters = [...name].flatMap((c, i) => (/[a-z]/.test(c) ? [i] : []));
    for (const i of letters) {
      const slipped = [`${name.slice(0, i)}${name.slice(i + 1)}`, `${name.slice(0, i)}${name[i]}${name.slice(i)}`, ...(/[a-z]/.test(name[i + 1] ?? "") && name[i] !== name[i + 1] ? [`${name.slice(0, i)}${name[i + 1]}${name[i]}${name.slice(i + 2)}`] : [])];
      for (const typed of new Set(slipped)) if (typed !== name) look(typed, is);
    }
  }
  console.log(`${n} slips in ${SAID.length} brands and flavors, ${missed.length} missed: ${missed.join("; ")}`);
  return missed.length;
}

/** "No A or B free": the "free" is refused too, never a wish. Every kind, both companies, both ways round. */
const FREES = ["sugar free", "sugar-free", "diet", "zero", "zero sugar", "fat free", "fat-free"];
export function freeTest(every = 5) {
  let turn = 0;
  const kinds = [...HEADS, ["soda", /^(?:coke|diet-coke|cherry-coke|sprite|mello|fanta|barqs|fresca|seagrams)/, [["coke", /coke/], ["sprite", /sprite/], ["fanta", /^fanta/]]], ["iced coffee", /^(?:blend|super)/, [["mocha", /mocha|super-protein/], ["vanilla", /vanilla/], ["espresso", /espresso/]]], ["shakes", /^freal/, [["vanilla", /vanilla|mystery/], ["snickers", /snickers|mystery/], ["oreo", /oreo|mystery/]]], ["2 cases of vitaminwater", /^vitaminwater/, [["bottles", /^$/]]], ["coke and sprite", /coke|sprite/, [["cherry", /cherry/], ["cans", /-cans/]]], ["soda for a fiesta", /./, [["fanta", /^fanta/], ["coke", /coke/]]]];
  let n = 0;
  let wrong = 0;
  let empty = 0;
  for (const [head, , pieces] of kinds) for (const [a, isA] of [...pieces, ["diet", /diet/], ["zero", /zero/]]) for (const b of FREES) {
    if (a === b) continue;
    for (const [x, y] of [[a, b], [b, a]]) for (const join of [" or ", " nor ", ", or ", " and "]) for (const typed of [`${head}, no ${x}${join}${y}`, `${head} no ${x}${join}${y} please`]) {
      if ((turn += 1) % every) continue;
      n += 1;
      const f = searchProducts(typed);
      const bad = shown(f).filter((p) => isA.test(p.id) || (/^(?:sugar|zero)/.test(b) && /zero/.test(p.id)) || (/^(?:sugar|diet)/.test(b) && /diet/.test(p.id)));
      if (bad.length > 0) {
        wrong += 1;
        if (wrong <= 40) console.log(`FREE ${typed}: ${bad.map((p) => p.id).slice(0, 4).join(" ")}`);
      } else if (shown(f).length === 0) {
        empty += 1;
        if (process.env.EMPTY) console.log(`EMPTY ${typed}: ${f.say}`);
      }
    }
  }
  console.log(`${n} searches with "no A or B free", ${wrong} show one of them, ${empty} where nothing was listed`);
  return wrong;
}

/** Every heading and drink word with two letters the wrong way round finds the same rows. */
const WORDS = ["water", "milk", "coffee", "iced coffee", "ice cream", "fountain", "syrup", "fountain syrup", "soda", "juice", "sports drink", "shakes", "smoothie", "cans", "bottles", "sparkling water", "still water", "ginger ale", "root beer", "dispenser", "dispensers", "lemonade", "concentrate", "carbon dioxide", "packaged drinks", "drinks", "milkshake", "protein", "equipment"];
export function swapTest() {
  const key = (f) => shown(f).map((p) => p.id).join(" ");
  let n = 0;
  let missed = 0;
  for (const word of new Set([...WORDS, ...PRODUCTS.map((p) => p.name.toLowerCase().replace(/[’']/g, "").replace(/,? \d.*$|, .*$/, ""))])) for (let i = 1; i < word.length - 1; i += 1) {
    const [a, b] = [word[i], word[i + 1]];
    if (!/[a-z]/.test(a) || !/[a-z]/.test(b) || a === b) continue;
    n += 1;
    const typed = `${word.slice(0, i)}${b}${a}${word.slice(i + 2)}`;
    if (key(searchProducts(typed)) === key(searchProducts(word)) && key(searchProducts(word)) !== "") continue;
    missed += 1;
    console.log(`SWAPPED ${typed}`);
  }
  console.log(`${n} names and headings with two letters swapped, ${missed} missed`);
  return missed;
}

/** "Need Coke Zero. Sprite and Fanta are a no go": a no after two or three names is about each of them, in any order. */
export function afterTest() {
  const ends = ["are off the list", "are a no go", "didn't sell", "are a pass", "can wait", "no thanks", "are not wanted", "no more please"];
  const sets = [["Coke", "Sprite"], ["Sprite", "Fanta"], ["Dasani", "Quench"], ["whole milk", "1% milk"], ["vanilla ice cream", "rocky road"], ["Sprite", "Fanta", "Dasani"], ["Barq's", "Coke", "Sprite"]];
  let n = 0;
  let wrong = 0;
  for (const set of sets) {
    const own = set.map((name) => searchProducts(name).items[0]);
    for (const end of ends) for (const mark of [" and ", " or ", " & ", "/", ", "]) for (const lead of ["", "need coke zero. "]) for (const names of [set, [...set].reverse()]) {
      const typed = `${lead}${/and|or|&/.test(mark) && names.length === 3 ? `${names[0]}, ${names[1]}${mark}${names[2]}` : names.join(mark)} ${end}`;
      const f = searchProducts(typed);
      n += 1;
      if (![...shown(f), ...(f.held ? shown(f.held) : [])].some((p) => own.includes(p))) continue;
      wrong += 1;
      if (wrong <= 40) console.log(`AFTER ${typed}`);
    }
  }
  console.log(`${n} searches with the no after two or three names, ${wrong} show one of them`);
  return wrong;
}
