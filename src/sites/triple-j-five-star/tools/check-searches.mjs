#!/usr/bin/env node
/**
 * Tests of the search, and of what every Ask opens with.
 *
 *   node src/sites/triple-j-five-star/tools/check-searches.mjs
 *
 * The one rule for messages: whatever they typed is the question, exactly. So every search here checks
 * every Ask it leads to, word for word.
 */
import fs from "node:fs";
import path from "node:path";
import { load } from "./load.mjs";
import { shows } from "./shows.mjs";

const { answer, elsewhere, CUTS, BRANDS, EPISODES, done } = await load();
let failed = 0;
const fail = (test, query, wanted, got) => {
  failed += 1;
  if (failed <= 60) console.log(`✗ ${test}: ${JSON.stringify(query)}\n    wanted ${wanted}\n    got    ${JSON.stringify(got)}`);
};
const count = {};
/** How often a search is met with "We may have read that wrong". */
const asked = {};
const ITEMS = [...CUTS, ...BRANDS];
const ABOUT = new Map([...ITEMS, ...EPISODES].map((i) => [i.id, i.name]));

/** Their words on every way in. */
function ask(test, query) {
  count[test] = (count[test] ?? 0) + 1;
  const a = answer(query);
  if (a.asksFirst) asked[test] = (asked[test] ?? 0) + 1;
  if (a.own.about !== null || a.own.text !== query.trim()) fail(test, query, "their text exactly, with no subject", a.own);
  for (const row of a.rows) {
    if (row.about !== ABOUT.get(row.id)) fail(test, query, `the row to say only ${ABOUT.get(row.id)}`, row.about);
    if (row.text !== query.trim()) fail(test, query, "their text exactly", row.text);
    if (a.out.includes(row.id)) fail(test, query, `no row for ${row.id}, which they ruled out`, shows(a));
  }
  return a;
}

/* ---------------------------------------------------------------- every name printed on the site finds its own row first */
const NAMES = [
  ...CUTS.flatMap((c) => [[c.name, c.id], ...c.dishes.map((d) => [d.name, c.id])]),
  ...BRANDS.flatMap((b) => [[b.name, b.id], [b.short, b.id]]),
  ...EPISODES.map((e) => [e.name, e.id]),
];
for (const [name, id] of NAMES) {
  for (const typed of [name, name.toLowerCase(), name.toUpperCase(), name.replace(/[’®,]/g, ""), name.replace(/-/g, " "), ...[..."‐‑–—−"].map((dash) => name.replace(/-/g, dash)), `2 cases of ${name}`, `40 lb ${name}`, `${name} 5 lbs by Friday`, `3 boxes ${name} for Saipan`]) {
    const a = ask("names", typed);
    if (a.rows[0]?.id !== id || !a.whole) fail("names", typed, `${id} first`, shows(a));
  }
  for (const typed of [`do you have ${name}?`, `Håfa adai ${name}`]) {
    const a = ask("names", typed);
    if (a.rows[0]?.id !== id) fail("names", typed, `${id} first`, shows(a));
  }
}

/* ---------------------------------------------------------------- everything on the page × everything a buyer adds */
const AMOUNTS = ["2 cases of", "40 lbs", "3 boxes", "10 lbs of", "half a case of", "need 5 cases of", "a dozen", "5-6 cases", "2 1/2 cases", "1/2 case", "$5"];
const MONTHS = "January February March April May June July August September October November December Jan Feb Mar Apr Jun Jul Aug Sep Sept Oct Nov Dec".split(" ");
const DATES = [
  ...MONTHS.flatMap((m, i) => [`${m} ${(i % 28) + 1}`, `${(i % 28) + 1} ${m}`, `by ${m} ${(i % 28) + 1}th`]),
  ..."12/31|12/31/26|1/15|1-15-27|2027-01-15|by the 5th|by Friday|next Tuesday|tomorrow|for Christmas|this weekend|in 2 weeks".split("|"),
];
const LEFT = "for 300 people|every week|not frozen|per pound|how much|USDA choice|lip on|16 oz|6/#10|80/20|2%|4x10 lb|454g|12 pack|ba kayo|para sa fiesta|for my restaurant|smoked|grass fed|wagyu|for tacos|with garlic|cut 1 inch thick|xyzzy".split("|");
const PLACES = [["for Guam", "Guam"], ["to Saipan", "Saipan"], ["for Garapan", "Saipan"], ["hotel in Tumon", "Guam"], ["Dededo", "Guam"], ["Chalan Kanoa", "Saipan"], ["Hagåtña", "Guam"], ["Talo’fo’fo’", "Guam"]];
const NEEDS = ["halal", "no shellfish", "pork free", "gluten free", "walang baboy", "alergic to eggs", "without nuts", "vegan"];
const names = [...new Set(NAMES.map(([name]) => name))];
const idOf = new Map(NAMES.map(([name, id]) => [name, id]));
for (const name of names) {
  for (const extra of [...AMOUNTS, ...DATES, ...LEFT]) for (const query of [`${extra} ${name}`, `${name} ${extra}`]) ask("added words", query);
  for (const [words, island] of PLACES)
    for (const query of [`${name} ${words}`, `${words} ${name}`]) {
      const a = ask("places", query);
      if (a.island !== island) fail("places", query, island, a.island);
      const other = island === "Guam" ? "Saipan" : "Guam";
      if (elsewhere(query, other)?.island !== island || elsewhere(query, island)) fail("places", query, `a warning on ${other} only`, elsewhere(query, other));
    }
  for (const need of NEEDS)
    for (const query of [`${need} ${name}`, `${name} ${need}`, `do you have ${name}, ${need}?`]) {
      const a = ask("needs", query);
      if (a.rows.length > 0 || !a.unsure) fail("needs", query, "nothing listed, and the line that says we can't tell", shows(a));
    }
  for (const other of names) {
    if (idOf.get(name) === idOf.get(other)) continue;
    for (const query of [`${name} and ${other}`, `${name}, ${other}`, `2 cases ${name} and 5 lb ${other} by 1/4`]) {
      const a = ask("two things", query);
      for (const id of [idOf.get(name), idOf.get(other)]) if (!a.rows.some((row) => row.id === id)) fail("two things", query, `${id} listed`, shows(a));
    }
  }
  /* A brand or cut they've ruled out is never offered. */
  for (const item of ITEMS) {
    if (item.id === idOf.get(name)) continue;
    const out = item.kind === "cut" ? item.said : item.short;
    for (const query of [`${name}, no ${out}`, `${name} but not ${out}`, `${name} without ${out}`, `no ${out}, just ${name}`, `no ${out}, 2 cases ${name}`, `${name}, omit ${out}`, `${name}, avoid ${out}`, `${name}, ${out}-free`, `${name}, keep the ${out} out`, `${name}, leave out ${out}`, `${name}, nothing with ${out}`]) {
      const a = ask("ruled out", query);
      if (!a.out.includes(item.id)) fail("ruled out", query, `${item.id} left out`, shows(a));
      // Every cut here is Certified Angus Beef, so none is left when they rule that out.
      const kept = !(item.id === "cab" && CUTS.some((c) => c.id === idOf.get(name)));
      if (kept !== a.rows.some((row) => row.id === idOf.get(name))) fail("ruled out", query, `${idOf.get(name)} ${kept ? "still" : "not"} listed`, shows(a));
    }
  }
}
for (const item of ITEMS) {
  const out = item.kind === "cut" ? item.said : item.short;
  for (const query of [`no ${out}`, `anything but ${out}`, `other than ${out}`, `2 cases of chicken, no ${out}`, `milk but not ${out}`, `bacon, not ${out}`, `steak, not ${out}`]) ask("ruled out", query);
}

/* "Fries, no Simplot": a brand they refuse isn't the closest thing to its own food. */
const MADE = { simplot: ["fries", "hash browns"], pauls: ["milk", "uht milk"], "california-sunshine": ["milk", "fresh milk"], tyson: ["chicken", "nuggets"], dreyers: ["ice cream"], kraft: ["cheese", "mac and cheese"], hormel: ["spam", "bacon"], "hawaii-water": ["water", "bottled water"], pampangas: ["tocino", "longanisa"], saags: ["sausage"], nathans: ["hot dogs", "beef franks"], hereford: ["beef"], cab: ["beef", "steak"] };
const refused = (query, ids) => {
  const a = ask("refused", query);
  const shown = ids.filter((id) => a.rows.some((row) => row.id === id));
  if (shown.length > 0) fail("refused", query, `${shown.join(" and ")} left out`, shows(a));
};
for (const { id, short } of BRANDS) for (const food of MADE[id]) for (const query of [`${food}, no ${short}`, `${food} no ${short}`, `${food} (not ${short})`, `no ${short} ${food}`, `3 cases ${food}, no ${short}, for Friday`, `${food}, ${short}? no`, `${food}, stop ${short}`]) refused(query, [id]);
/* Two things after one "no", both ways round, with what a brand makes or without it. Nothing is asked for, so nothing is listed. */
const nothing = (query) => {
  const a = ask("nothing asked for", query);
  if (a.rows.length > 0) fail("nothing asked for", query, "nothing listed", shows(a));
};
const NOES = [...BRANDS.flatMap(({ id, short }) => [`${short} ${MADE[id][0]}`, `${short} brand`]), ...CUTS.map((c) => c.said), "steak", "ribs", "beef", "roast"];
for (const a of NOES) for (const b of NOES) if (a !== b) for (const join of [" or ", " and ", ", ", "/", " / ", " & "]) nothing(`no ${a}${join}${b}`);
for (const { id, short } of BRANDS) for (const food of MADE[id]) for (const query of [`non-${short} ${food}`, `non ${short} ${food}`, `different brand than ${short}`, `${short} alternative`, `${short} ${food} alternative`, `alternative to ${short}`, `substitute for ${short} ${food}`, `replacement for ${short}`]) nothing(query);
for (const { said } of CUTS) for (const query of [`non-${said}`, `${said} alternative`, `substitute for ${said}`]) nothing(query);
/* "No A, B or C" is three things, however they're joined. */
const called = (item) => (item.kind === "cut" ? item.said : item.short);
ITEMS.forEach((one, i) => {
  for (const [j, k] of [[1, 2], [3, 7], [5, 11]]) {
    const trio = [one, ITEMS[(i + j) % ITEMS.length], ITEMS[(i + k) % ITEMS.length]];
    const [a, b, c] = trio.map(called);
    for (const query of [`no ${a}, ${b} or ${c}`, `no ${a}, ${b}, or ${c}`, `no ${a}, ${b} and ${c}`, `no ${a}, ${b}, ${c}`, `no ${a}/${b}/${c}`, `no ${a}, no ${b}, no ${c}`, `skip ${a}, ${b} & ${c}`]) refused(query, trio.map((t) => t.id));
  }
});

/* Every two names here after one "no", and then "just" a third. */
ITEMS.forEach((one, i) =>
  ITEMS.forEach((two, j) => {
    if (one === two) return;
    let n = (i + j) % ITEMS.length;
    while (ITEMS[n] === one || ITEMS[n] === two) n = (n + 1) % ITEMS.length;
    const third = ITEMS[n];
    const [a, b, c] = [one, two, third].map(called);
    for (const pair of [`no ${a} / ${b}`, `no ${a}/${b}`, `no ${a} or ${b}`]) {
      nothing(pair);
      const query = `${pair}, just ${c}`;
      refused(query, [one.id, two.id]);
      // Every cut here is Certified Angus Beef, so without it there's no cut to show.
      const gone = third.kind === "cut" && (one.id === "cab" || two.id === "cab");
      const got = answer(query);
      if (gone === got.rows.some((row) => row.id === third.id)) fail("refused", query, `${third.id} ${gone ? "left out" : "listed"}`, shows(got));
    }
  }),
);
/* The brand on a cut's label is refused, so the cut is too. */
const CUT_IDS = CUTS.map((c) => c.id);
for (const label of ["CAB", "Certified Angus Beef", "Certified Angus", "Angus"]) {
  for (const food of ["beef", "steaks", "meat", "roasts", ...CUTS.map((c) => c.said)]) for (const query of [`${food}, no ${label}`, `${food} but not ${label}`, `no ${label} ${food}`, `non-${label} ${food}`]) refused(query, ["cab", ...CUT_IDS]);
}
/* A cut takes every cut of its name with it, and the tomahawk is a ribeye on the bone. */
for (const query of ["beef, no ribeye", "steaks, not ribeye", "steak not ribeye", "beef but no ribeye", "beef except ribeye and brisket", "steaks without rib eye"]) refused(query, ["ribeye", "rib-roast", "tomahawk"]);
/* Only what they don't want: there's nothing to list, whether or not we know the word. */
for (const thing of ["fat", "salt", "bones", "gristle", "frozen", "MSG", "additives", "plastic", "waste", "fillers", "hormones", "pork", "fries", "substitutions", ...ITEMS.map(called)])
  for (const query of [`no ${thing}`, `without ${thing}`, `no ${thing} please`, `not ${thing}`, `nothing with ${thing}`, `we don't want ${thing}`]) nothing(query);

/* ---------------------------------------------------------------- sentences we may have read wrong ask first, and ordinary ones don't */
const kitCheck = fs.readFileSync(path.resolve(import.meta.dirname, "../../../../scripts/plain-check.mjs"), "utf8");
const lines = (name) => JSON.parse(`[${kitCheck.split(`const ${name} = [`)[1].split("\n];")[0].trim().replace(/,$/, "")}]`);
for (const item of ["brisket", "ribeye", "tenderloin", "Tyson", "Kraft", "fries"]) {
  for (const line of lines("NOT_PLAIN")) {
    const a = ask("not plain", line.replaceAll("X", item));
    // "No need for a quote on X, just milk", "X? not today. milk" and "milk in place of X" ask for milk, and this page can say so.
    if (/, just milk$|^milk excluding - X$|(?:\. |then |send )milk$|^milk in place of X$/.test(line)) {
      const own = answer(item).rows.map((row) => row.id);
      if (((a.rows.length > 0 || /, just/.test(line)) && !a.rows.some((row) => row.id === "pauls")) || (!/^tell us if/.test(line) && a.rows.some((row) => own.includes(row.id)))) fail("not plain", a.query, "milk and nothing else", shows(a));
      continue;
    }
    // "Anything but X" and "everything besides X" ask for all the rest.
    if (/^(?:any|every)thing (?:but|besides|except)\b/.test(line)) {
      if (a.rows.some((row) => a.out.includes(row.id))) fail("not plain", a.query, "what they ruled out left out", shows(a));
      continue;
    }
    if ((a.rows.length > 0 || a.start) && !a.asksFirst) fail("not plain", a.query, "nothing listed yet", shows(a));
  }
  for (const line of lines("PLAIN")) {
    const a = ask("plain", line.replaceAll("X", item));
    if (a.asksFirst) fail("plain", a.query, "its answer straight away", a.typed.strange);
  }
}

/* ---------------------------------------------------------------- a word one letter from a harmless one still isn't harmless, and signs and Japanese can say no */
const DROPS = "moving on from,stopping,stopped,dropping,ditching,dumping,killing,losing,leaving,hating,cancelling,quitting,scrapping,returning,removing,refusing,rejecting,ending,ended,pausing,skipping,retiring,replacing,binning,tossing,wasting,wasted,burning,banning,blocking,shelving,parked,delaying,sending back,throwing out,pulling,phasing out,reducing,firing,fired,letting go of,giving up,swapping,cursing,fearing,dreading,souring on,sick of".split(",");
for (const name of names) {
  for (const query of [...DROPS.flatMap((drop) => [`we're ${drop} ${name}`, `${drop} the ${name}`]), ...["👎", "なし", " 抜き", "ﾅｼ", " 不要", " ❌", " 빼고"].map((sign) => `${name}${sign}`), `🚫 ${name}`, `🙅 ${name}`]) {
    const a = ask("turned down", query);
    if ((a.rows.length > 0 || a.start) && !a.asksFirst) fail("turned down", a.query, "nothing listed yet", shows(a));
  }
  for (const query of [`${name} ください`, `${name} 2箱お願いします`, `${name} ありますか`, `${name} 🔥🙏`]) {
    const a = ask("asked nicely", query);
    if (a.rows.length === 0 || a.asksFirst) fail("asked nicely", a.query, "its answer straight away", shows(a));
  }
}

/* ---------------------------------------------------------------- a sentence that turns on one thing never brings it back, and still gives them the other */
const listed = (a) => a.rows.map((row) => row.id);
for (const one of ITEMS)
  for (const two of ITEMS) {
    if (one === two || one.id === "cab" || two.id === "cab") continue;
    const [a, b] = [one, two].map(called);
    for (const query of [`changed my mind about ${a}, just ${b} please`, `I'm all set for ${a}, just need ${b}`, `${a} was garbage last time, just ${b}`]) {
      const got = listed(ask("turned on one", query));
      if (got.includes(one.id)) fail("turned on one", query, `${one.id} left out`, got);
      // Tomahawk is a ribeye on the bone, so the two come close to each other.
      if (!got.includes(two.id)) fail("turned on one", query, `${two.id} listed`, got);
    }
    for (const query of [`2 cs ${a}, 1 cs brisket, no more ${b}`]) {
      const got = listed(ask("no more", query));
      if (got.includes(two.id)) fail("no more", query, `${two.id} left out`, got);
    }
  }
/* ---------------------------------------------------------------- "Show what we matched" never brings back what they may have ruled out */
for (const one of ITEMS)
  for (const two of ITEMS) {
    if (one === two || one.id === "cab" || two.id === "cab") continue;
    const [a, b] = [one, two].map(called);
    for (const query of [`${a} only, ${b} can wait`, `${b} can wait, ${a} only`, `${a}, we still have ${b}`, `last time you sent ${b}, need ${a}`, `${a}, park the ${b}`, `${a}. ${b} is sitting in our freezer`, `2 cases ${a}, ${b} can chill for now`]) {
      const got = listed(ask("matched", query));
      if (got.includes(two.id)) fail("matched", query, `${two.id} left out`, got);
    }
    // Nothing says which one this is about.
    const both = listed(ask("matched", `${a}, ${b}. cancel that`));
    if (both.length > 0) fail("matched", `${a}, ${b}. cancel that`, "nothing to show", both);
    for (const query of [`only ${a}, ${b}`, `${a}, ${b} only`, `just ${a} and ${b}`]) {
      const got = listed(ask("only", query));
      if (got.length !== 2 || !got.includes(one.id) || !got.includes(two.id)) fail("only", query, `${one.id} and ${two.id}`, got);
    }
  }
/* "Only" covers the whole request, on either side of a comma. */
for (const cut of CUTS)
  for (const wide of ["beef", "meat", "Certified Angus Beef", "beef for Saipan"])
    for (const said of [`just ${called(cut)}`, `only ${called(cut)}`, `strictly ${called(cut)}`, `${called(cut)} only`, `${called(cut)} strictly`, `just ${called(cut)}, 2 cases`]) {
      const a = ask("only", `${wide}, ${said}`);
      if (listed(a).join() !== cut.id || a.asksFirst) fail("only", `${wide}, ${said}`, `${cut.id} and nothing else`, shows(a));
    }
for (const [query, ...want] of [["2 cases chicken, 3 cases ribeye only", "tyson", "ribeye"], ["fries, Simplot strictly", "simplot"], ["steaks, strictly ribeye", "ribeye"]]) {
  const got = listed(ask("only", query));
  if (got.length !== want.length || !want.every((id) => got.includes(id))) fail("only", query, want.join(" "), got);
}
/* Said about something, and not a "no" to it. */
for (const item of ITEMS) {
  const thing = called(item);
  for (const query of [`never ordered ${thing} before, looking for price`, `checking if you still carry ${thing}`, `never tried ${thing} before, how does it come packed?`, `nothing fancy, just ${thing}`, `do you have brisket not just ${thing}`, `no more than 3 cases ${thing}`, `need ${thing}, not sure how many cases yet`, `no problem if late, need ${thing}`]) {
    const a = ask("not a no", query);
    if (!listed(a).includes(item.id) || a.asksFirst) fail("not a no", query, `${item.id} listed`, shows(a));
    if (a.also.length > 0) fail("not a no", query, "no filler in “Also in your question”", a.also);
  }
}
/* One cut and nothing like it. */
for (const cut of CUTS) for (const query of [`${cut.said}, no substitutions`, `2 cases of ${cut.said}, no substitutions please`, `${cut.said}, no swaps`]) {
  const got = listed(ask("alone", query));
  if (got.join() !== cut.id) fail("alone", query, `${cut.id} and nothing else`, got);
}
for (const query of ["2 cases of rib eye, no roast please", "ribeye, no roasts"]) if (listed(ask("alone", query)).join() !== "ribeye") fail("alone", query, "ribeye and nothing else", listed(answer(query)));
/* No beef, and something that isn't. */
for (const [food, id] of [["chicken", "tyson"], ["bacon", "hormel"], ["fries", "simplot"], ["milk", "pauls"], ["ice cream", "dreyers"], ["cheese", "kraft"], ["water", "hawaii-water"], ["tocino", "pampangas"]])
  for (const query of [`${food} no beef`, `${food}, no beef`, `no beef, just ${food}`, `${food} and fries, no beef`]) {
    const a = ask("no beef", query);
    if (!listed(a).includes(id) || a.allCab || listed(a).some((i) => CUTS.some((c) => c.id === i))) fail("no beef", query, `${id} and no cut`, shows(a));
  }
for (const query of ["no beef", "without beef", "no beef please", "we don't want beef"]) {
  const a = ask("no beef", query);
  if (!a.noBeef || a.allCab || listed(a).some((i) => ["cab", "hereford", "nathans"].includes(i) || CUTS.some((c) => c.id === i))) fail("no beef", query, "the brands that aren't beef", shows(a));
}
for (const query of ["non-angus beef?", "any non-angus beef?", "beef not CAB", "beef, no Certified Angus Beef"]) if (!ask("no beef", query).allCab) fail("no beef", query, "that every cut here is Certified Angus Beef", shows(answer(query)));
/* An episode may cook with what they refused, so no episode is offered with the cuts. */
for (const food of ["pork", "cheese", "bacon", "mushrooms", "shrimp"]) for (const query of [`no ${food} please, just beef`, `no ${food}, just tenderloin`]) {
  const a = ask("cooked with", query);
  if (listed(a).length > 0 && !a.cooking) fail("cooked with", query, "cuts without their episodes, or nothing", shows(a));
}
/* A brand's food may hold what they refused. */
for (const [query, id] of [["no pork, just sausage", "saags"], ["no pork just hot dogs", "nathans"], ["no pork, just tocino", "pampangas"], ["no milk, just ice cream", "dreyers"], ["hot dogs no beef", "nathans"], ["no chicken, just sausage", "saags"]])
  if (listed(ask("may hold", query)).includes(id)) fail("may hold", query, `${id} left out`, shows(answer(query)));
/* One "no" after another, with nothing between them. */
for (const one of ITEMS)
  for (const two of ITEMS) {
    if (one === two) continue;
    const [a, b] = [one, two].map(called);
    for (const query of [`no ${a} no ${b}`, `without ${a} without ${b}`]) nothing(query);
    for (const food of ["milk", "beef"]) for (const query of [`${food} no ${a} no ${b}`, `${food} without ${a} without ${b}`, `${food} no ${a}, no ${b}`, `${food} not ${a} not ${b}`]) refused(query, [one.id, two.id]);
  }
for (const [query, ids] of [["milk no pauls no cali", ["pauls", "california-sunshine"]], ["milk without paul without cali", ["pauls", "california-sunshine"]], ["milk no cali", ["california-sunshine"]], ["pork no hormel no pampanga", ["hormel", "pampangas"]], ["hot dogs no nathan no hormel", ["nathans", "hormel"]]]) refused(query, ids);
/* "Milk, only Pauls" is Pauls, however it's said. */
for (const { id, short } of BRANDS)
  for (const food of MADE[id])
    for (const query of [`${food} ${short} only`, `${food}, just ${short}`, `only ${short} ${food}`, `just ${short} ${food}`, `${food}, strictly ${short} please`, `${food}. only ${short}`, `${food}. ${short} only`, `strictly ${short} ${food}, 3 cases`]) {
      const a = ask("only", query);
      // Certified Angus Beef is every cut here, so steaks of it are the steaks.
      if (id === "cab" ? listed(a).length === 0 || listed(a).some((i) => i !== "cab" && !CUT_IDS.includes(i)) : listed(a).join() !== id) fail("only", query, `${id} and nothing else`, shows(a));
    }
/* The raw cut is what's sold, so "not cooked" isn't a "no". */
for (const cut of CUTS) for (const query of [`need raw ${cut.said} not cooked`, `3 cases ${cut.said}, not smoked, raw`, `${cut.said}, uncooked`]) {
  const a = ask("raw", query);
  if (!listed(a).includes(cut.id) || a.unsure || a.asksFirst) fail("raw", query, `${cut.id} listed`, shows(a));
}
/* Nothing here says what's made without sugar, however it's put. */
for (const query of ["sugar free ice cream", "sugar-free ice cream", "no sugar ice cream", "ice cream without sugar", "ice cream, no added sugar", "unsweetened milk"]) {
  const a = ask("no sugar", query);
  if (listed(a).length > 0 || a.start || !a.unsure || a.asWritten) fail("no sugar", query, "that we can't tell, and nothing listed", shows(a));
}
/* Ground beef is patties here, so "beef, not ground" is every cut but those. */
for (const query of ["beef no ground", "beef not ground", "beef without ground", "beef, no ground", "beef, not ground please", "beef but not ground", "beef w/o ground", "meat, not ground"]) {
  const a = ask("not ground", query);
  if (listed(a).includes("patties") || !listed(a).includes("ribeye") || a.unsure || a.asksFirst) fail("not ground", query, "every cut but patties", shows(a));
}
/* How a butcher trims it is never a "no" to the cut. */
for (const cut of CUTS)
  for (const trim of ["no chain", "chain off", "chain on", "without the chain", "no lip", "lip off", "lip on", "side muscle on", "side muscle off", "denuded", "cap off", "fat cap on", "no silver skin", "peeled", "whole", "bone in", "boneless"])
    for (const query of [`${cut.said} ${trim}`, `2 cs ${cut.said}, ${trim}`, `do you have ${cut.said} ${trim}?`]) {
      const a = ask("trimmed", query);
      // A tomahawk and a T-bone are their bones.
      if (trim === "boneless" && ["tomahawk", "t-bone"].includes(cut.id)) continue;
      if (!listed(a).includes(cut.id) || a.unsure || a.asksFirst || a.out.includes(cut.id)) fail("trimmed", query, `${cut.id} listed`, shows(a));
    }
/* A clear yes and a clear no: they get the yes, and hear what was left out. */
for (const one of ITEMS)
  for (const two of ITEMS) {
    if (one === two || one.id === "cab" || two.id === "cab") continue;
    const [a, b] = [one, two].map(called);
    for (const query of [`2 cs ${a}, dont include the ${b}`, `no ${b} please, ${a} instead`, `i already have ${b}, need ${a}`, `scratch the ${b}, 3 cs ${a}`, `2 cs ${a}. zero ${b}`, `4 cs ${a}, no subs, no ${b}`]) {
      const got = ask("yes and no", query);
      if (!listed(got).includes(one.id) || listed(got).includes(two.id) || got.asksFirst || got.unsure || !got.left.some((i) => i.id === two.id)) fail("yes and no", query, `${one.id}, and ${two.id} named as left out`, shows(got));
    }
    for (const query of [`no need for a quote on ${b}, just ${a}`, `no need to quote ${b}`]) if (listed(ask("yes and no", query)).includes(two.id)) fail("yes and no", query, `${two.id} left out`, shows(answer(query)));
  }
/* A dish that isn't beef gets no beef. */
for (const dish of ["finadene", "red rice", "kadon pika", "estufao", "lumpia", "pancit", "titiyas", "sinigang"]) {
  const a = ask("other dishes", dish);
  if (listed(a).length > 0 || a.start || !a.missing) fail("other dishes", dish, "that it isn't listed here, and nothing else", shows(a));
}

/* ---------------------------------------------------------------- a "no" after the name, a second choice, a swap */
const leftOut = [];
const pairsOf = (list) => list.flatMap((one) => list.filter((two) => two !== one).map((two) => [one, two]));
const PLAIN = ITEMS.filter((i) => i.id !== "cab");
/** They want `want` and never see `not`. */
const wants = (test, query, want, not) => {
  leftOut.push(query);
  const a = ask(test, query);
  if (not && listed(a).includes(not.id)) fail(test, query, `${not.id} left out`, shows(a));
  // Ribeye, the rib roast and the tomahawk come close to each other.
  if (want && (!listed(a).includes(want.id) || a.asksFirst)) fail(test, query, `${want.id} listed`, shows(a));
  return a;
};
for (const [one, two] of pairsOf(PLAIN)) {
  const [a, b] = [one, two].map(called);
  for (const query of [`${a}? Pass. How about ${b}?`, `${a}, no thanks. ${b} please`, `${a}? nah. ${b}`, `${a}? nope, ${b}`, `${a}, skip it. just ${b}`, `${a}? not that one. ${b} please`, `${a}? hard no. ${b} yes`, `${a} is a no-go, ${b} instead`]) wants("passed on", query, two, one);
  for (const query of [`instead of ${a} can I get ${b}`, `scratch the ${a}, make it ${b}`, `I'm not looking for ${a}, I need ${b}`, `swap the ${a} for ${b}`, `replace ${a} with ${b}`, `86 the ${a}, ${b} 2 cs`, `scrap the ${a}, add ${b}`, `never again with ${a}, ${b} instead`]) wants("swaps", query, two, one);
}
for (const [one, two] of pairsOf(CUTS)) {
  const [a, b] = [one, two].map(called);
  for (const query of [`${a}, if not ${b}`, `${a} if you have it, if not ${b}`, `${a} or if not ${b}`, `${a}, otherwise ${b}`, `${a}, if you're out, ${b}`, `${a} or else ${b}`, `${a}, failing that ${b}`]) {
    const got = wants("second choice", query, two);
    if (listed(got)[0] !== one.id || got.left.length > 0 || got.out.length > 0) fail("second choice", query, `${one.id} first, and nothing said to be left out`, shows(got));
  }
}
/* "Brisket, not smoked" keeps the cut and drops the dish. */
for (const cut of CUTS)
  for (const how of ["not smoked", "not grilled", "not cooked", "but not roasted", "not seasoned", "not marinated"]) {
    const a = wants("not cooked", `${cut.said} ${how}`, cut);
    if (!a.bare) fail("not cooked", a.query, "the cut without its dishes or pictures", shows(a));
  }
for (const cut of CUTS)
  for (const trim of ["without the fat cap", "not the flat", "no point", "no silverskin", "no deckle", "0 x 1"]) {
    const a = wants("trims", `${cut.said}, ${trim}`, cut);
    if (a.left.length > 0 || a.unsure) fail("trims", a.query, "the cut and nothing left out", shows(a));
  }
/* "No substitutions" switches off every other brand and hides nothing they named. */
for (const { id, short } of BRANDS)
  if (id !== "cab")
    for (const food of MADE[id])
      for (const said of ["only, no substitutions", "no subs please", "please don't sub", "exact brand", "- no swaps", "and don't substitute"]) {
        const a = wants("no substitutions", `${short} ${food} ${said}`, BRANDS.find((b) => b.id === id));
        if (listed(a).join() !== id) fail("no substitutions", a.query, `${id} and nothing else`, shows(a));
      }
/* "All brands but Kraft" is the other twelve, and so on for every one and every two. */
const others = (query, all, not) => {
  leftOut.push(query);
  const a = ask("all but", query);
  const want = all.filter((i) => !a.out.includes(i.id)).map((i) => i.id);
  if (a.asksFirst || not.some((i) => listed(a).includes(i.id)) || !want.every((id) => listed(a).includes(id)) || want.length < all.length - not.length - 2) fail("all but", query, `all but ${not.map((i) => i.id).join(" and ")}`, shows(a));
};
for (const one of BRANDS) for (const said of ["all brands but", "all brands except", "every brand except", "any brand but", "brands other than", "brands besides", "show me all your brands except", "everything except"]) others(`${said} ${one.short}`, BRANDS, [one]);
for (const [one, two] of pairsOf(BRANDS)) for (const said of ["all brands except", "any brand but"]) for (const join of ["and", "or"]) others(`${said} ${one.short} ${join} ${two.short}`, BRANDS, [one, two]);
const STEAK_CUTS = CUTS.filter((c) => ["ribeye", "strip", "t-bone", "tomahawk", "tenderloin"].includes(c.id));
for (const one of STEAK_CUTS) for (const said of ["any steak besides", "any steak but", "steaks except", "all steaks other than", "steaks but no"]) others(`${said} ${one.said}`, STEAK_CUTS, [one]);
for (const one of CUTS) for (const said of ["all cuts except", "any cut besides", "every cut but"]) others(`${said} ${one.said}`, CUTS, [one]);
/* "X except Y and Z", for every name with every two after it. */
for (const one of ITEMS)
  for (const [i, two] of ITEMS.entries())
    for (const three of ITEMS.slice(i + 1)) {
      if (one === two || one === three) continue;
      refused(`${called(one)} except ${called(two)} and ${called(three)}`, [two.id, three.id]);
    }
/* The words on our own menu and headlines find something. */
for (const word of ["meat", "groceries", "meat and groceries", "wholesale", "cuts", "brands", "cuts & brands", "dish", "case", "hotels", "restaurants", "retail grocery stores", "who we supply", "meat minutes", "portfolio", "price", "pack sizes", "availability", "military"]) {
  const a = ask("our own words", word);
  if (a.rows.length === 0 && !a.see && !a.helps && !a.start) fail("our own words", word, "somewhere to go", shows(a));
}
for (const word of ["who do you supply", "who do you supply on Guam", "who do you supply in Saipan?", "who do you sell to", "which hotels do you supply", "do you supply restaurants on Guam"]) if (ask("our own words", word).see !== "supply") fail("our own words", word, "the page about who we supply", shows(answer(word)));
/* A kind word never changes what's left out. */
for (const line of fs.readFileSync(path.resolve(import.meta.dirname, "../find.cases.txt"), "utf8").split("\n")) {
  const [query] = line.split(" | ");
  if (query && !line.startsWith("#") && /\b(?:no|not|non|without|w\/o|except|but|besides|skip|leave|hold|instead|pass|nope|nah|never|minus|excluding|avoid|omit|scratch|swap)\b/i.test(query)) leftOut.push(query);
}
const polite = leftOut.filter((_, i) => i % 3 === 0 || i > leftOut.length - 900);
for (const query of new Set(polite)) {
  const was = answer(query);
  for (const said of [`${query} please`, `${query} thanks`, `hi ${query}`, `Hi, ${query}, thank you`]) {
    const got = ask("kind words", said);
    // Held for the office is always safe, and so is asking first.
    const leaks = listed(got).filter((id) => was.out.includes(id));
    if (leaks.length > 0) fail("kind words", said, `${leaks.join(" and ")} left out`, shows(got));
    else if (listed(got).join() !== listed(was).join()) fail("kind words", said, `the same rows as ${JSON.stringify(query)}: ${listed(was).join(" ")}`, shows(got));
  }
}

/* ---------------------------------------------------------------- whole orders: nothing in one goes missing without being named */
for (const name of names) {
  for (const other of ["eggs", "rice", "oxtail", "paper towels", "xyzzy"]) {
    // A word nobody knows is only an item when it comes with an amount.
    for (const query of other === "xyzzy" ? [`2 cases ${name}, 3 cases ${other}`, `${name} and 4 boxes ${other}`] : [`${name}, ${other}`, `${other} and ${name}`, `${name}\n${other}`, `2 cases ${name} 3 cases ${other}`]) {
      const a = ask("orders", query);
      if (!a.rows.some((row) => row.id === idOf.get(name)) || !a.also.join(" ").includes(other) || !a.order) fail("orders", query, `${idOf.get(name)} listed and ${other} named`, shows(a));
    }
  }
}

/* ---------------------------------------------------------------- nothing typed can stop the page, and nothing is cut short */
const LONG = `${Array.from({ length: 40 }, (_, i) => `${i + 1} cases of ${names[i % names.length]}`).join(", ").slice(0, 1150)}, and last of all no substitutions please`;
for (const typed of ["🍜", "🙏🏽", "👨‍👩‍👧", "🇬🇺", "𩸽", "𠮷", "%", "(((", "\\", "constructor", "__proto__", "toString", "hasOwnProperty", "\u0000", "x".repeat(3000), "brisket ".repeat(400), LONG])
  for (const query of [typed, `brisket ${typed}`, `${typed} brisket`]) {
    // Its own time, so a busy machine doesn't fail it.
    const start = process.cpuUsage();
    ask("odd", query);
    const spent = Math.round(process.cpuUsage(start).user / 1000);
    if (spent > 400) fail("odd", query.slice(0, 40), "an answer in under 400 ms", spent);
  }

/* ---------------------------------------------------------------- everyday English is never corrected into a cut, a brand or a dish */
const EVERYDAY =
  "about after again also always amount another around away back been before being below best better between bring budget business call card carry catch change charge check chief children church class clean clear close come cost could couple course daily date deal deliver different dinner door down drive drop during each early easy email enough even event every extra family fast feed feel fill find fine first five folks follow food forget form four fresh friend from full game gather getting give good great group grow guest half hall hand happen happy hard have hear heavy help here high hold home hope hotel hour house however hungry idea into just keep kids kind kitchen know land large last late later learn least leave left less letter light like line list little live local long look love lunch made make many maybe mean meet member mind minute money month more morning most move much must name near need never next nice night none note nothing number offer office often okay once only open order other over page paid part party past people person pick pickup place plan play please plenty point present price problem quality question quick quote reach ready real receive regular repeat reply rest right road room rush safe same save school seat seen sell send serve service serving servings share ship shop short should show side sign since size slow small some soon sorry sort speak staff stand start stay still stock stop store street such supply sure table take talk team tell than thank that their them then there these they thing think this those time today together tomorrow tonight town travel truck type under until upon used usual very visit wait walk want warm week weekend well went were what when where which while whole will wish with without wonder work world would write year yesterday your chuck trip crisp basket tender tyke craft herald simple nation sage panel hornet";
for (const word of EVERYDAY.split(" ")) {
  const a = ask("everyday", word);
  if (a.whole) fail("everyday", word, "no correction", shows(a));
}

/* ---------------------------------------------------------------- the written cases */
for (const line of fs.readFileSync(path.resolve(import.meta.dirname, "../find.cases.txt"), "utf8").split("\n")) {
  if (!line || line.startsWith("#")) continue;
  const [query, wanted] = line.split(" | ");
  const a = ask("cases", query);
  if (shows(a) !== wanted) fail("cases", query, wanted, shows(a));
}

for (const test of ["names", "added words", "places", "needs", "two things", "everyday"]) if ((asked[test] ?? 0) / count[test] >= 0.02) fail(test, "all of them", "under 2 in 100 asking first", `${asked[test]} of ${count[test]}`);
console.log(`asked first: ${JSON.stringify(asked)}`);
console.log(`${Object.entries(count).map(([k, n]) => `${n} ${k}`).join(", ")}. ${failed} ${failed === 1 ? "problem" : "problems"}.`);
await done();
process.exit(failed > 0 ? 1 : 0);
