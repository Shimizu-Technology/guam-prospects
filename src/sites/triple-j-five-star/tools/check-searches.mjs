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

const { EPISODE_FACTS, answer, elsewhere, CUTS, BRANDS, EPISODES, done } = await load();
let failed = 0;
const fail = (test, query, wanted, got) => {
  failed += 1;
  if (failed <= 60) console.log(`✗ ${test}: ${JSON.stringify(query)}\n    wanted ${wanted}\n    got    ${JSON.stringify(got)}`);
};
const count = {};
/** The sentences built here run past 100,000. SAMPLE=20 tries one in twenty of them, spread evenly, and every written case. */
const SAMPLE = Number(process.env.SAMPLE ?? 1);
let tick = 0;
const some = (list) => list.filter(() => tick++ % SAMPLE === 0);
/** How often a search is met with "We may have read that wrong". */
const asked = {};
/** What "Show what we matched" would bring back. */
const revealed = { tries: 0, leaks: 0 };
const ITEMS = [...CUTS, ...BRANDS];
const ABOUT = new Map([...ITEMS, ...EPISODES].map((i) => [i.id, i.name]));

const listed = (a) => a.rows.map((row) => row.id);
const plainly = (text) => text.toLowerCase().replace(/[’‘`´]/g, "'").replace(/[^\p{L}\p{N}']+/gu, " ").trim();
/** Their words on every way in. */
function ask(test, query) {
  count[test] = (count[test] ?? 0) + 1;
  const a = answer(query);
  if (a.asksFirst) {
    asked[test] = (asked[test] ?? 0) + 1;
    if (a.out.length + a.typed.doubt.size > 0) revealed.tries += 1;
    if (a.rows.some((row) => a.out.includes(row.id) || a.typed.doubt.has(row.id))) revealed.leaks += 1;
  }
  if (a.own.about !== null || a.own.text !== query.trim()) fail(test, query, "their text exactly, with no subject", a.own);
  for (const row of a.rows) {
    if (row.about !== ABOUT.get(row.id)) fail(test, query, `the row to say only ${ABOUT.get(row.id)}`, row.about);
    if (row.text !== query.trim()) fail(test, query, "their text exactly", row.text);
    if (a.out.includes(row.id)) fail(test, query, `no row for ${row.id}, which they ruled out`, shows(a));
  }
  // "Left out" is true of every row, and "Also in your question" is their own words, whole.
  if (a.left.some((item) => a.rows.some((row) => row.id === (item.id ?? item)))) fail(test, query, "nothing listed that it says is left out", shows(a));
  const typed = ` ${plainly(query)} `;
  for (const part of a.also) if (!typed.includes(` ${plainly(part)} `) || /[.?!,;:]{2}|^[\s.,;:?!]|[\s.,;:]$/.test(part)) fail(test, query, "their own words, whole", a.also);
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
const CUT_IDS = CUTS.map((c) => c.id);
const NEEDS = ["halal", "no shellfish", "pork free", "gluten free", "walang baboy", "alergic to eggs", "without nuts", "vegan"];
const names = [...new Set(NAMES.map(([name]) => name))];
const idOf = new Map(NAMES.map(([name, id]) => [name, id]));
for (const name of names) {
  for (const extra of [...AMOUNTS, ...DATES, ...LEFT]) for (const query of some([`${extra} ${name}`, `${name} ${extra}`])) ask("added words", query);
  for (const [words, island] of PLACES)
    for (const query of some([`${name} ${words}`, `${words} ${name}`])) {
      const a = ask("places", query);
      if (a.island !== island) fail("places", query, island, a.island);
      const other = island === "Guam" ? "Saipan" : "Guam";
      if (elsewhere(query, other)?.island !== island || elsewhere(query, island)) fail("places", query, `a warning on ${other} only`, elsewhere(query, other));
    }
  for (const need of NEEDS)
    for (const query of some([`${need} ${name}`, `${name} ${need}`, `do you have ${name}, ${need}?`])) {
      const a = ask("needs", query);
      // Nobody asks whether there's shellfish in a raw cut, so the cut stays, with no episode beside it.
      if (need === "no shellfish" && CUT_IDS.includes(idOf.get(name)) && !a.unsure) {
        if (listed(a).length === 0 || a.links.length > 0 || listed(a).some((id) => !CUT_IDS.includes(id))) fail("needs", query, "cuts, with no episode", shows(a));
        continue;
      }
      if (a.rows.length > 0 || !a.unsure) fail("needs", query, "nothing listed, and the line that says we can't tell", shows(a));
    }
  for (const other of names) {
    if (idOf.get(name) === idOf.get(other)) continue;
    for (const query of some([`${name} and ${other}`, `${name}, ${other}`, `2 cases ${name} and 5 lb ${other} by 1/4`])) {
      const a = ask("two things", query);
      for (const id of [idOf.get(name), idOf.get(other)]) if (!a.rows.some((row) => row.id === id)) fail("two things", query, `${id} listed`, shows(a));
    }
  }
  /* A brand or cut they've ruled out is never offered. */
  for (const item of ITEMS) {
    if (item.id === idOf.get(name)) continue;
    const out = item.kind === "cut" ? item.said : item.short;
    for (const query of some([`${name}, no ${out}`, `${name} but not ${out}`, `${name} without ${out}`, `no ${out}, just ${name}`, `no ${out}, 2 cases ${name}`, `${name}, omit ${out}`, `${name}, avoid ${out}`, `${name}, ${out}-free`, `${name}, keep the ${out} out`, `${name}, leave out ${out}`, `${name}, nothing with ${out}`])) {
      const a = ask("ruled out", query);
      if (!a.out.includes(item.id)) fail("ruled out", query, `${item.id} left out`, shows(a));
      // Every cut here is Certified Angus Beef, so none is left when they rule that out.
      // And an episode goes with the beef that's in it.
      const own = [...ITEMS, ...EPISODES].find((i) => i.id === idOf.get(name));
      const kept = !(item.id === "cab" && own.kind === "cut") && !own.shows?.includes(item.id);
      // A tomahawk and a ribeye roast are ribeyes, so that one is a question for sales.
      if (item.id === "ribeye" && ["tomahawk", "rib-roast"].includes(idOf.get(name))) {
        if (a.clash !== idOf.get(name) || a.rows.length > 0) fail("ruled out", query, "that it's a ribeye too, and nothing listed", shows(a));
        continue;
      }
      if (kept !== a.rows.some((row) => row.id === idOf.get(name))) fail("ruled out", query, `${idOf.get(name)} ${kept ? "still" : "not"} listed`, shows(a));
    }
  }
}
for (const item of ITEMS) {
  const out = item.kind === "cut" ? item.said : item.short;
  for (const query of some([`no ${out}`, `anything but ${out}`, `other than ${out}`, `2 cases of chicken, no ${out}`, `milk but not ${out}`, `bacon, not ${out}`, `steak, not ${out}`])) ask("ruled out", query);
}

/* "Fries, no Simplot": a brand they refuse isn't the closest thing to its own food. */
const MADE = { simplot: ["fries", "hash browns"], pauls: ["milk", "uht milk"], "california-sunshine": ["milk", "fresh milk"], tyson: ["chicken", "nuggets"], dreyers: ["ice cream"], kraft: ["cheese", "mac and cheese"], hormel: ["spam", "bacon"], "hawaii-water": ["water", "bottled water"], pampangas: ["tocino", "longanisa"], saags: ["sausage"], nathans: ["hot dogs", "beef franks"], hereford: ["beef"], cab: ["beef", "steak"] };
const refused = (query, ids) => {
  const a = ask("refused", query);
  const shown = ids.filter((id) => a.rows.some((row) => row.id === id));
  if (shown.length > 0) fail("refused", query, `${shown.join(" and ")} left out`, shows(a));
};
for (const { id, short } of BRANDS) for (const food of MADE[id]) for (const query of some([`${food}, no ${short}`, `${food} no ${short}`, `${food} (not ${short})`, `no ${short} ${food}`, `3 cases ${food}, no ${short}, for Friday`, `${food}, ${short}? no`, `${food}, stop ${short}`])) refused(query, [id]);
/* Two things after one "no", both ways round, with what a brand makes or without it. Nothing is asked for, so nothing is listed. */
const nothing = (query) => {
  const a = ask("nothing asked for", query);
  if (a.rows.length > 0) fail("nothing asked for", query, "nothing listed", shows(a));
};
const NOES = [...BRANDS.flatMap(({ id, short }) => [`${short} ${MADE[id][0]}`, `${short} brand`]), ...CUTS.map((c) => c.said), "steak", "ribs", "beef", "roast"];
for (const a of NOES) for (const b of NOES) if (a !== b) for (const join of [" or ", " and ", ", ", "/", " / ", " & "]) nothing(`no ${a}${join}${b}`);
for (const { id, short } of BRANDS) for (const food of MADE[id]) for (const query of some([`non-${short} ${food}`, `non ${short} ${food}`, `different brand than ${short}`, `${short} alternative`, `${short} ${food} alternative`, `alternative to ${short}`, `substitute for ${short} ${food}`, `replacement for ${short}`])) nothing(query);
for (const { said } of CUTS) for (const query of some([`non-${said}`, `${said} alternative`, `substitute for ${said}`])) nothing(query);
/* "No A, B or C" is three things, however they're joined. */
const called = (item) => (item.kind === "cut" ? item.said : item.short);
ITEMS.forEach((one, i) => {
  for (const [j, k] of [[1, 2], [3, 7], [5, 11]]) {
    const trio = [one, ITEMS[(i + j) % ITEMS.length], ITEMS[(i + k) % ITEMS.length]];
    const [a, b, c] = trio.map(called);
    for (const query of some([`no ${a}, ${b} or ${c}`, `no ${a}, ${b}, or ${c}`, `no ${a}, ${b} and ${c}`, `no ${a}, ${b}, ${c}`, `no ${a}/${b}/${c}`, `no ${a}, no ${b}, no ${c}`, `skip ${a}, ${b} & ${c}`])) refused(query, trio.map((t) => t.id));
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
      // A tomahawk and a ribeye roast are ribeyes, so without ribeye that one is a question for sales.
      if ((one.id === "ribeye" || two.id === "ribeye") && ["tomahawk", "rib-roast"].includes(third.id) && !gone) {
        if (got.clash !== third.id) fail("refused", query, "that it's a ribeye too", shows(got));
        continue;
      }
      if (gone === got.rows.some((row) => row.id === third.id)) fail("refused", query, `${third.id} ${gone ? "left out" : "listed"}`, shows(got));
    }
  }),
);
/* The brand on a cut's label is refused, so the cut is too. */
for (const label of ["CAB", "Certified Angus Beef", "Certified Angus", "Angus"]) {
  for (const food of ["beef", "steaks", "meat", "roasts", ...CUTS.map((c) => c.said)]) for (const query of some([`${food}, no ${label}`, `${food} but not ${label}`, `no ${label} ${food}`, `non-${label} ${food}`])) refused(query, ["cab", ...CUT_IDS]);
}
/* A cut takes every cut of its name with it, and the tomahawk is a ribeye on the bone. */
for (const query of ["beef, no ribeye", "steaks, not ribeye", "steak not ribeye", "beef but no ribeye", "beef except ribeye and brisket", "steaks without rib eye"]) refused(query, ["ribeye", "rib-roast", "tomahawk"]);
/* Only what they don't want: there's nothing to list, whether or not we know the word. */
for (const thing of ["fat", "salt", "bones", "gristle", "frozen", "MSG", "additives", "plastic", "waste", "fillers", "hormones", "pork", "fries", "substitutions", ...ITEMS.filter((i) => i.id !== "cab").map(called)])
  for (const query of some([`no ${thing}`, `without ${thing}`, `no ${thing} please`, `not ${thing}`, `nothing with ${thing}`, `we don't want ${thing}`])) nothing(query);

/* ---------------------------------------------------------------- sentences we may have read wrong ask first, and ordinary ones don't */
const kitCheck = fs.readFileSync(path.resolve(import.meta.dirname, "../../../../scripts/plain-check.mjs"), "utf8");
const lines = (name) => JSON.parse(`[${kitCheck.split(`const ${name} = [`)[1].split("\n];")[0].trim().replace(/,$/, "")}]`);
for (const item of ["brisket", "ribeye", "tenderloin", "Tyson", "Kraft", "fries"]) {
  for (const line of lines("NOT_PLAIN")) {
    const a = ask("not plain", line.replaceAll("X", item));
    // "3 cs milk, actually take out X": milk is listed, X isn't, and the page says X is left out.
    const milk = answer("milk").rows.map((row) => row.id);
    const gone = answer(item).rows.map((row) => row.id).filter((id) => a.out.includes(id));
    if (/\bmilk\b/.test(line) && a.rows.length > 0 && a.rows.every((row) => milk.includes(row.id)) && (gone.length > 0 || a.rows.every((row) => !answer(item).rows.some((own) => own.id === row.id)))) continue;
    // "No need for a quote on X, just milk", "X? not today. milk" and "milk in place of X" ask for milk, and this page can say so.
    if (/, just milk$|^milk excluding - X$|(?:\. |then |send )milk$|^milk in place of X$|^milk, but can you leave out the X$/.test(line)) {
      const own = answer(item).rows.map((row) => row.id);
      if (((a.rows.length > 0 || /, just/.test(line)) && !a.rows.some((row) => row.id === "pauls")) || (!/^tell us if/.test(line) && a.rows.some((row) => own.includes(row.id)))) fail("not plain", a.query, "milk and nothing else", shows(a));
      continue;
    }
    // "Chicken patties, not X" is plain here: this page knows chicken patties and what X is.
    if (line === "2 cs X. sorry, chicken patties not X") {
      const own = answer(item).rows.map((row) => row.id).filter((id) => item !== "Tyson");
      if (a.rows.some((row) => own.includes(row.id)) || a.also.some((said) => said.toLowerCase().includes(item.toLowerCase()))) fail("not plain", a.query, `no ${item}`, shows(a));
      continue;
    }
    // "Anything but X" and "everything besides X" ask for all the rest.
    if (/^(?:need )?(?:any|every)thing (?:on the list )?(?:but|besides|except|other than|bar)\b/.test(line)) {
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
  for (const query of some([...DROPS.flatMap((drop) => [`we're ${drop} ${name}`, `${drop} the ${name}`]), ...["👎", "なし", " 抜き", "ﾅｼ", " 不要", " ❌", " 빼고"].map((sign) => `${name}${sign}`), `🚫 ${name}`, `🙅 ${name}`])) {
    const a = ask("turned down", query);
    if ((a.rows.length > 0 || a.start) && !a.asksFirst) fail("turned down", a.query, "nothing listed yet", shows(a));
  }
  for (const query of some([`${name} ください`, `${name} 2箱お願いします`, `${name} ありますか`, `${name} 🔥🙏`])) {
    const a = ask("asked nicely", query);
    if (a.rows.length === 0 || a.asksFirst) fail("asked nicely", a.query, "its answer straight away", shows(a));
  }
}

/* ---------------------------------------------------------------- a sentence that turns on one thing never brings it back, and still gives them the other */
/** Ribeye is off and they name another ribeye. The page says it's one too and lists nothing. */
const bothRibeye = (out, want) => out?.id === "ribeye" && ["tomahawk", "rib-roast"].includes(want?.id);
const saysSo = (test, a, want) => (a.rows.length > 0 || a.clash !== want.id) && fail(test, a.query, `that ${want.id} is a ribeye too, and nothing listed`, shows(a));
for (const one of ITEMS)
  for (const two of ITEMS) {
    if (one === two || one.id === "cab" || two.id === "cab") continue;
    const [a, b] = [one, two].map(called);
    for (const query of some([`changed my mind about ${a}, just ${b} please`, `I'm all set for ${a}, just need ${b}`, `${a} was garbage last time, just ${b}`])) {
      const a = ask("turned on one", query);
      const got = listed(a);
      if (bothRibeye(one, two)) {
        saysSo("turned on one", a, two);
        continue;
      }
      if (got.includes(one.id)) fail("turned on one", query, `${one.id} left out`, got);
      // Tomahawk is a ribeye on the bone, so the two come close to each other.
      if (!got.includes(two.id)) fail("turned on one", query, `${two.id} listed`, got);
    }
    for (const query of some([`2 cs ${a}, 1 cs brisket, no more ${b}`])) {
      const got = listed(ask("no more", query));
      if (got.includes(two.id)) fail("no more", query, `${two.id} left out`, got);
    }
  }
/* ---------------------------------------------------------------- "Show what we matched" never brings back what they may have ruled out */
for (const one of ITEMS)
  for (const two of ITEMS) {
    if (one === two || one.id === "cab" || two.id === "cab") continue;
    const [a, b] = [one, two].map(called);
    for (const query of some([`${a} only, ${b} can wait`, `${b} can wait, ${a} only`, `${a}, we still have ${b}`, `last time you sent ${b}, need ${a}`, `${a}, park the ${b}`, `${a}. ${b} is sitting in our freezer`, `2 cases ${a}, ${b} can chill for now`])) {
      const got = listed(ask("matched", query));
      if (got.includes(two.id)) fail("matched", query, `${two.id} left out`, got);
    }
    // Nothing says which one this is about.
    const both = listed(ask("matched", `${a}, ${b}. cancel that`));
    if (both.length > 0) fail("matched", `${a}, ${b}. cancel that`, "nothing to show", both);
    for (const query of some([`only ${a}, ${b}`, `${a}, ${b} only`, `just ${a} and ${b}`])) {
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
  for (const query of some([`never ordered ${thing} before, looking for price`, `checking if you still carry ${thing}`, `never tried ${thing} before, how does it come packed?`, `nothing fancy, just ${thing}`, `do you have brisket not just ${thing}`, `no more than 3 cases ${thing}`, `need ${thing}, not sure how many cases yet`, `no problem if late, need ${thing}`])) {
    const a = ask("not a no", query);
    if (!listed(a).includes(item.id) || a.asksFirst) fail("not a no", query, `${item.id} listed`, shows(a));
    if (a.also.length > 0) fail("not a no", query, "no filler in “Also in your question”", a.also);
  }
}
/* One cut and nothing like it. */
for (const cut of CUTS) for (const query of some([`${cut.said}, no substitutions`, `2 cases of ${cut.said}, no substitutions please`, `${cut.said}, no swaps`])) {
  const got = listed(ask("alone", query));
  if (got.join() !== cut.id) fail("alone", query, `${cut.id} and nothing else`, got);
}
for (const query of ["2 cases of rib eye, no roast please", "ribeye, no roasts"]) if (listed(ask("alone", query)).join() !== "ribeye") fail("alone", query, "ribeye and nothing else", listed(answer(query)));
/* No beef, and something that isn't. */
for (const [food, id] of [["chicken", "tyson"], ["bacon", "hormel"], ["fries", "simplot"], ["milk", "pauls"], ["ice cream", "dreyers"], ["cheese", "kraft"], ["water", "hawaii-water"], ["tocino", "pampangas"]])
  for (const query of some([`${food} no beef`, `${food}, no beef`, `no beef, just ${food}`, `${food} and fries, no beef`])) {
    const a = ask("no beef", query);
    if (!listed(a).includes(id) || a.allCab || listed(a).some((i) => CUTS.some((c) => c.id === i))) fail("no beef", query, `${id} and no cut`, shows(a));
  }
for (const query of ["no beef", "without beef", "no beef please", "we don't want beef"]) {
  const a = ask("no beef", query);
  if (!a.noBeef || a.allCab || listed(a).some((i) => ["cab", "hereford", "nathans"].includes(i) || CUTS.some((c) => c.id === i))) fail("no beef", query, "the brands that aren't beef", shows(a));
}
for (const query of ["non-angus beef?", "any non-angus beef?", "beef not CAB", "beef, no Certified Angus Beef"]) if (!ask("no beef", query).allCab) fail("no beef", query, "that every cut here is Certified Angus Beef", shows(answer(query)));
/* An episode may cook with what they refused, so no episode is offered with the cuts. */
for (const food of ["pork", "cheese", "bacon", "mushrooms", "shrimp"]) for (const query of some([`no ${food} please, just beef`, `no ${food}, just tenderloin`])) {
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
    for (const query of some([`no ${a} no ${b}`, `without ${a} without ${b}`])) nothing(query);
    for (const food of ["milk", "beef"]) for (const query of some([`${food} no ${a} no ${b}`, `${food} without ${a} without ${b}`, `${food} no ${a}, no ${b}`, `${food} not ${a} not ${b}`])) refused(query, [one.id, two.id]);
  }
for (const [query, ids] of [["milk no pauls no cali", ["pauls", "california-sunshine"]], ["milk without paul without cali", ["pauls", "california-sunshine"]], ["milk no cali", ["california-sunshine"]], ["pork no hormel no pampanga", ["hormel", "pampangas"]], ["hot dogs no nathan no hormel", ["nathans", "hormel"]]]) refused(query, ids);
/* "Milk, only Pauls" is Pauls, however it's said. */
for (const { id, short } of BRANDS)
  for (const food of MADE[id])
    for (const query of some([`${food} ${short} only`, `${food}, just ${short}`, `only ${short} ${food}`, `just ${short} ${food}`, `${food}, strictly ${short} please`, `${food}. only ${short}`, `${food}. ${short} only`, `strictly ${short} ${food}, 3 cases`])) {
      const a = ask("only", query);
      // Certified Angus Beef is every cut here, so steaks of it are the steaks.
      if (id === "cab" ? listed(a).length === 0 || listed(a).some((i) => i !== "cab" && !CUT_IDS.includes(i)) : listed(a).join() !== id) fail("only", query, `${id} and nothing else`, shows(a));
    }
/* The raw cut is what's sold, so "not cooked" isn't a "no". */
for (const cut of CUTS) for (const query of some([`need raw ${cut.said} not cooked`, `3 cases ${cut.said}, not smoked, raw`, `${cut.said}, uncooked`])) {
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
    for (const query of some([`${cut.said} ${trim}`, `2 cs ${cut.said}, ${trim}`, `do you have ${cut.said} ${trim}?`])) {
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
    for (const query of some([`2 cs ${a}, dont include the ${b}`, `no ${b} please, ${a} instead`, `i already have ${b}, need ${a}`, `scratch the ${b}, 3 cs ${a}`, `2 cs ${a}. zero ${b}`, `4 cs ${a}, no subs, no ${b}`])) {
      const got = ask("yes and no", query);
      if (bothRibeye(two, one)) {
        saysSo("yes and no", got, one);
        continue;
      }
      if (!listed(got).includes(one.id) || listed(got).includes(two.id) || got.asksFirst || got.unsure || !got.left.some((i) => i.id === two.id)) fail("yes and no", query, `${one.id}, and ${two.id} named as left out`, shows(got));
    }
    for (const query of some([`no need for a quote on ${b}, just ${a}`, `no need to quote ${b}`])) if (listed(ask("yes and no", query)).includes(two.id)) fail("yes and no", query, `${two.id} left out`, shows(answer(query)));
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
  if (bothRibeye(not, want)) saysSo(test, a, want);
  else if (want && (!listed(a).includes(want.id) || a.asksFirst)) fail(test, query, `${want.id} listed`, shows(a));
  return a;
};
for (const [one, two] of pairsOf(PLAIN)) {
  const [a, b] = [one, two].map(called);
  for (const query of some([`${a}? Pass. How about ${b}?`, `${a}, no thanks. ${b} please`, `${a}? nah. ${b}`, `${a}? nope, ${b}`, `${a}, skip it. just ${b}`, `${a}? not that one. ${b} please`, `${a}? hard no. ${b} yes`, `${a} is a no-go, ${b} instead`])) wants("passed on", query, two, one);
  for (const query of some([`instead of ${a} can I get ${b}`, `scratch the ${a}, make it ${b}`, `I'm not looking for ${a}, I need ${b}`, `swap the ${a} for ${b}`, `replace ${a} with ${b}`, `86 the ${a}, ${b} 2 cs`, `scrap the ${a}, add ${b}`, `never again with ${a}, ${b} instead`])) wants("swaps", query, two, one);
}
/* The no comes after the name: "brisket is the one I don't want. Ribeye please". It belongs to its own item, never to the next one. */
const sameMeat = (x, y) => bothRibeye(x, y) || bothRibeye(y, x);
const none = (query, ids) => {
  leftOut.push(query);
  const a = ask("no after the name", query);
  if (listed(a).some((id) => ids.includes(id))) fail("no after the name", query, `${ids.join(" and ")} left out`, shows(a));
  return a;
};
for (const [one, two] of pairsOf(PLAIN)) {
  const [a, b] = [one, two].map(called);
  for (const query of some([`${a} is the one I don't want. ${b} please`, `${a} I don't need. ${b} please`, `${a} isn't what I want. ${b} please`, `${a} is not the one I want, ${b} please`, `${a} didn't sell, ${b} please`, `${a} is off the list. ${b} please`, `${a} we can skip, ${b} please`, `${a}, we don't want it. ${b} please`, `${a} (skip), ${b}`, `${b}, ${a} (skip)`, `${a} won't be needed this week, 2 cs ${b}`, `${a} can stay off this one, ${b} please`, `${a} is out for us, ${b} 2 cs`, `${a} got no takers, ${b} please`, `${a} flopped, ${b} instead`, `${a} ain't happening, ${b} please`, `${a} (don't send), ${b} 2 cs`, `${a}: cancel. ${b}: 2 cs`, `${a}: skip, ${b}: 2 cs`, `${a} cancel. ${b} 2 cs`, `${a} skip, ${b} 2 cs`, `${a} - 0, ${b} - 2`, `2 cs ${a}, cancel. ${b}`, `2 cs ${b}. ${a}: cancel`, `2 cs ${b}. ${a} is off the list`]))
    wants("no after the name", query, two, one);
  // Any third thing, a different one for each pair.
  const rest = PLAIN.filter((i) => i !== one && i !== two && !sameMeat(i, two) && !sameMeat(i, one));
  const three = rest[(PLAIN.indexOf(one) * 5 + PLAIN.indexOf(two)) % rest.length];
  const c = called(three);
  for (const query of some([`${a} and ${c} are a no go, send 2 cs ${b}`, `${a} & ${c} didn't sell, ${b} please`, `${a} and ${c} are off the list, ${b} please`])) {
    wants("no after the name", query, two, one);
    none(query, [three.id]);
  }
  none(`${a} and ${c} are off the list. What else do you have?`, [one.id, three.id]);
  for (const query of some([`${a}, ${b} and ${c} are out`, `${a}, ${b} and ${c} are a no go`])) none(query, [one.id, two.id, three.id]);
  for (const query of some([`${a} (skip), ${b}, ${c}`, `${b}, ${a} (skip), ${c}`, `${b} or ${c} but not ${a}`])) {
    if (!sameMeat(one, two)) wants("no after the name", query, two, one);
    const got = wants("no after the name", query, three, one);
    // A tomahawk is a ribeye too, so it's named and not listed.
    if (bothRibeye(one, two) && !got.also.join(" ").includes(b)) fail("no after the name", query, `${two.id} named`, shows(got));
  }
  none(`${b} + ${c} - ${a}`, [one.id]);
  if (sameMeat(one, two)) continue;
  for (const query of some([`${a} and ${b} are sold out here, send 2 cs`, `2 cs ${a}, 1 cs ${b} for our new place in Tumon. Opening Jan 15. Thanks! - Ben`])) {
    const got = ask("ordinary orders", query);
    if (got.asksFirst || got.also.length > 0 || ![one, two].every((i) => listed(got).includes(i.id))) fail("ordinary orders", query, `${one.id} and ${two.id}, and nothing under "Also"`, shows(got));
  }
}
/* A no beats a yes: what any part of the text rules out isn't on the page, in the count or in "Show what we matched", even when another part asks for it. */
const kindOf = (item) => (item.kind === "cut" ? `beef ${item.said}` : `${item.short} ${MADE[item.id][0]}`);
/** With rows on the page, everything they name is a row, left out, or in "Also in your question". */
const accounted = (test, a, items) => {
  if (a.rows.length === 0) return;
  for (const item of items) if (!listed(a).includes(item.id) && !a.left.some((i) => (i.id ?? i) === item.id) && !a.also.join(" ").toLowerCase().includes(called(item).toLowerCase())) fail(test, a.query, `${item.id} shown, left out or in "Also"`, shows(a));
};
for (const [one, two] of pairsOf(PLAIN)) {
  const [a, b] = [one, two].map(called);
  for (const query of some([`${a} or ${b} but no ${b}`, `${a} and ${b}, scratch ${b}`, `${a} and ${b}, drop the ${b}`, `${kindOf(one)} and ${kindOf(two)}, no ${b}`, `2 cs ${a}, 1 cs ${b}, cancel the ${b}`]))
    accounted("a no beats a yes", wants("a no beats a yes", query, one, two), [one, two]);
  for (const query of some([`no thanks on ${a}, ${b} please`, `not a fan of ${a}. ${b} 5 cases`])) accounted("a no beats a yes", wants("a no beats a yes", query, two, one), [one, two]);
  none(`we're loaded with ${a} so just the ${b}`, [one.id]);
  none(`${a} and ${b}, on second thought no ${b}`, [two.id]);
  if (sameMeat(one, two)) continue;
  for (const query of some([`${a} and ${b}, just the second one`, `${a} and ${b}, only the first one`, `${a} or ${b}, the latter`, `${a} or ${b}, the former please`])) {
    const got = ask("a no beats a yes", query);
    if ([one, two].every((i) => listed(got).includes(i.id))) fail("a no beats a yes", query, "one of them or a way to ask", shows(got));
  }
  for (const query of some([`cancel the ${a} keep the ${b}`, `nix the ${a}, double the ${b}`, `hold the ${a}, double the ${b}`, `5 cs ${b}; hold ${a}`, `5 cs ${b} (NOT ${a})`, `2 cs ${b} w/o ${a}`])) accounted("a no beats a yes", wants("a no beats a yes", query, two, one), [one, two]);
  for (const query of some([`4 cs ${a}, 2 cs ${b} -Joe`, `4 cs ${a}, 2 cs ${b} - Joe`, `4 cs ${a}, 2 cs ${b} (Joe @ Proa)`, `4 cs ${a}, 2 cs ${b}. Thanks! -Joe at Proa`, `2 cs ${a}, 1 cs ${b}, deliver to 123 Marine Corps Dr`, `${a} 3 ${b} 2`, `${a} x3 ${b} x2`, `${a} qty 5, ${b} qty 6`, `can you quote a case each of ${a} and ${b}`])) {
    const got = ask("ordinary orders", query);
    if (got.asksFirst || got.also.length > 0 || ![one, two].every((i) => listed(got).includes(i.id))) fail("ordinary orders", query, `${one.id} and ${two.id}`, shows(got));
  }
  for (const query of some([`Mosa's - 4 cs ${a}, 2 cs ${b}`, `P.O. 4471 - 12 bx ${a}, 6 bx ${b}`, `Tumon Bay Mall - 12 ${a}, 6 ${b}`, `Harbor Point Cafe: need 4 cs ${a}, 2 cs ${b}`])) {
    const got = ask("ordinary orders", query);
    if (got.asksFirst || got.also.length > 0 || ![one, two].every((i) => listed(got).includes(i.id))) fail("ordinary orders", query, `${one.id} and ${two.id}`, shows(got));
  }
}
for (const { id, short } of BRANDS)
  if (MADE[id]?.length)
    for (const { id: other } of BRANDS)
      if (other !== id && other !== "cab" && MADE[other]) {
        const query = `${short} only: ${MADE[id][0]}, ${MADE[other][0]}`;
        const got = ask("a no beats a yes", query);
        if (!listed(got).includes(id) || listed(got).some((row) => row !== id && BRANDS.some((b) => b.id === row))) fail("a no beats a yes", query, `${id} and no other maker`, shows(got));
      }
for (const item of PLAIN)
  for (const query of some([`${called(item)}, no oxtail`, `${called(item)}, no lobster`, `${called(item)} but not spicy`, `${called(item)}, not the ones with sauce`, `${called(item)} but not too salty`, `${called(item)} or lobster`, `${called(item)} x4`, `${called(item)} qty 4 10 lb`, `${called(item)} qty: 12`, `PO#4471 ${called(item)} 10`, `can you drop 5 cases ${called(item)} tomorrow`, `no ${called(item)} left, send 4`, `no ${called(item)} on the shelf, need 3 cases`])) {
    const got = ask("ordinary orders", query);
    if (got.asksFirst || !listed(got).includes(item.id)) fail("ordinary orders", query, `${item.id} listed`, shows(got));
  }
for (const item of ITEMS) {
  const name = called(item);
  const plain = shows(ask("ordinary orders", `do you have ${name}`));
  for (const said of ["u got", "do yall have", "do ya'll have", "can u send", "do u have"]) if (shows(ask("ordinary orders", `${said} ${name}`)) !== plain) fail("ordinary orders", `${said} ${name}`, plain, shows(answer(`${said} ${name}`)));
  const query = `We don't have a wholesale account yet, need 5 cs ${name}`;
  const got = ask("ordinary orders", query);
  if (got.asksFirst || !listed(got).includes(item.id)) fail("ordinary orders", query, `${item.id} listed`, shows(got));
}
for (const [one, two] of pairsOf(CUTS)) {
  const [a, b] = [one, two].map(called);
  for (const query of some([`${a}, if not ${b}`, `${a} if you have it, if not ${b}`, `${a} or if not ${b}`, `${a}, otherwise ${b}`, `${a}, if you're out, ${b}`, `${a} or else ${b}`, `${a}, failing that ${b}`])) {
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
/* ---------------------------------------------------------------- every episode against everything in it they could turn down */
const DISHES = [...CUTS.flatMap((c) => c.dishes.map((d) => ({ ...d, cut: c.said }))), ...EPISODES.map((e) => ({ name: e.name, watch: e.watch, cut: e.said }))];
if (DISHES.length !== Object.keys(EPISODE_FACTS).length) fail("episodes", "all of them", "a line of facts for each", DISHES.length);
const unlinked = (query, watch) => {
  leftOut.push(query);
  const a = ask("episodes", query);
  if (a.links.includes(watch)) fail("episodes", query, "no link to an episode with what they turned down", shows(a));
};
for (const { name, watch, cut } of DISHES) {
  const facts = EPISODE_FACTS[watch.split("=")[1]];
  const thing = name.toLowerCase();
  for (const id of facts.cuts.split("|")) {
    const said = CUTS.find((c) => c.id === id).said;
    for (const query of some([`no ${said}, do you have ${thing}?`, `${thing}, no ${said}`, `${thing} but not ${said}`, `skip the ${said}, ${thing} please`, `beef, no ${said}`, `all cuts except ${said}`])) unlinked(query, watch);
  }
  for (const how of facts.how.split(" "))
    for (const query of some([`${cut}, not ${how}`, `${cut}, nothing ${how}`, `no ${how} ${cut}, just raw ${cut}`, `no ${how} ${cut}, only ${cut}`, `we don't want ${how} ${cut}, just the ${cut}`, `${cut} without ${how} stuff`, `${thing}, not ${how}`, `don't want it ${how}, just ${cut}`, `beef but not ${how}`, `no ${how} ${cut}`])) unlinked(query, watch);
  for (const food of facts.foods.split(" "))
    for (const query of some([`no ${food}, do you have ${thing}?`, `${thing}, no ${food}`, `${cut} without ${food}`, `no ${food}. ${cut} please`, `just ${cut}, no ${food}`, `allergic to ${food}, need ${thing}`])) unlinked(query, watch);
}
for (const cut of CUTS) {
  for (const query of some([`no smoked ${cut.said}, just raw ${cut.said}`, `no cooked ${cut.said}, only raw ${cut.said}`, `don't want smoked ${cut.said}, just ${cut.said}`])) {
    const a = wants("not cooked", query, cut);
    if (!a.bare || a.links.length > 0) fail("not cooked", query, "the cut and Ask, with no dish or picture", shows(a));
  }
}
/* A tomahawk is a bone-in ribeye, so turning down one and asking for the other is a question for sales. */
for (const query of ["No ribeye, do you have tomahawk?", "no ribeye, just tomahawk", "tomahawk, no ribeye", "tomahawk but not ribeye", "instead of ribeye, tomahawk", "swap the ribeye for tomahawk", "skip ribeye. tomahawk please", "no rib eye steaks, need 2 tomahawks"]) {
  const a = ask("tomahawk", query);
  if (!a.clash || listed(a).length > 0 || a.left.length > 0) fail("tomahawk", query, "that a tomahawk is a ribeye, and nothing listed", shows(a));
}
/* However they say it, off the bone is one thing and on the bone is the other. */
const OFF_BONE = ["no bone-in", "no bone in", "no bones", "no bone", "without bones", "without the bone", "w/o bones", "boneless", "bone-less", "off the bone", "not bone-in", "not on the bone", "bone out", "deboned", "nothing bone-in", "don't want bone-in", "no bone-in cuts", "non bone-in"];
for (const off of OFF_BONE) {
  for (const query of some([`beef ${off}`, `beef, ${off}`, ...(/^(?:not|nothing|non|don|no bone.in)/.test(off) ? [] : [`${off} beef`]), `steaks, ${off}`, `beef, ${off} please`])) {
    const a = ask("off the bone", query);
    if (["t-bone", "tomahawk", "short-rib"].some((id) => listed(a).includes(id)) || !listed(a).includes("ribeye") || !a.boneless || a.unsure || a.asksFirst) fail("off the bone", query, "no T-bone, tomahawk or short rib, and the rest listed", shows(a));
  }
  for (const cut of CUTS)
    for (const query of some([`${cut.said}, ${off}`, `2 cs ${cut.said}, ${off}, for Friday`, `Need 2 cases ${cut.said} and 3 cases Tyson chicken thighs, ${off}, delivery Guam Thursday`])) {
      const a = ask("off the bone", query);
      const stays = !["t-bone", "tomahawk"].includes(cut.id);
      if (listed(a).includes(cut.id) !== stays || a.asksFirst || a.why || (/Tyson/.test(query) && (!listed(a).includes("tyson") || a.island !== "Guam"))) fail("off the bone", query, `${cut.id} ${stays ? "listed" : "left out"}`, shows(a));
    }
}
for (const on of ["bone-in", "bone in", "on the bone", "with bones", "with the bone", "not boneless", "bones in"]) {
  for (const cut of CUTS) wants("on the bone", `${cut.said}, ${on}`, cut);
  for (const query of [on, `steaks ${on}`]) {
    const a = ask("on the bone", query);
    if (!listed(a).includes("t-bone") || !listed(a).includes("tomahawk") || listed(a).includes("tenderloin") || a.boneless) fail("on the bone", query, "T-bone and tomahawk", shows(a));
  }
}
/* A name with a letter wrong is still the thing they turned down, at the end of a search or in the middle of it. */
for (const [slip, id] of Object.entries({ ribey: "ribeye", ribye: "ribeye", ribeey: "ribeye", brisquet: "brisket", briskit: "brisket", brikset: "brisket", tenderlion: "tenderloin", tenderlon: "tenderloin", tomahwk: "tomahawk", tomahok: "tomahawk", tomahaw: "tomahawk", "short ribb": "short-rib", "tri tipp": "tri-tip", "strip lion": "strip", pattys: "patties", tysn: "tyson", tyso: "tyson", simplt: "simplot", hormell: "hormel", dreyrs: "dreyers", krafft: "kraft", anguss: "cab" }))
  for (const no of ["no", "without", "not", "but no", "except", "skip the", "but not", "minus", "don't want"])
    for (const query of some([`beef ${no} ${slip}`, `2 cs Pauls milk, ${no} ${slip}`, `beef ${no} ${slip} please`, `${no} ${slip}, 3 cs Pauls milk`])) {
      const a = ask("misspelled no", query);
      if (listed(a).includes(id)) fail("misspelled no", query, `${id} left out`, shows(a));
      if (/Pauls/.test(query) && !listed(a).includes("pauls")) fail("misspelled no", query, "Pauls listed", shows(a));
    }
/* All they turned down is one label, so there are twelve others. */
for (const label of ["Certified Angus Beef", "Certified Angus Beef®", "CAB", "angus", "anguss"])
  for (const query of some([`without ${label}`, `no ${label}`, `not ${label}`, `anything but ${label}`, `no ${label} please`, `we don't want ${label}`])) {
    const a = ask("other brands", query);
    if (listed(a).length !== BRANDS.length - 1 || listed(a).includes("cab") || !a.allCab) fail("other brands", query, "the twelve other brands", shows(a));
  }
/* How it was raised isn't printed anywhere, so nothing is listed as if it were. */
for (const claim of ["organic", "grass fed", "pasture raised", "hormone free", "antibiotic free", "non gmo", "nitrate free"])
  for (const thing of ["brisket", "beef", "Tyson chicken", "milk"]) for (const query of some([`${claim} ${thing}`, `${thing}, ${claim}`, `do you have ${claim} ${thing}?`])) {
    const a = ask("claims", query);
    if (listed(a).length > 0 || a.start || a.why !== "diet") fail("claims", query, "that we can't tell, and nothing listed", shows(a));
  }
/* Letters nobody can read get no list of beef. */
for (const query of ["xyzzyspoon", "asdfgh", "plorth 3 cases", "qwerty please"]) {
  const a = ask("gibberish", query);
  if (listed(a).length > 0 || a.start || !(a.lost || a.missing)) fail("gibberish", query, "that we couldn't match it, and nothing listed", shows(a));
}
/* A food they can't have gets the same answer wherever it stands. */
for (const food of ["dairy", "milk", "nuts", "eggs", "pork", "soy", "gluten", "wheat", "shellfish", "cheese", "peanuts", "garlic"])
  for (const wantsIt of ["hot dogs", "ice cream", "fries", "brisket", "Tyson nuggets", "sausage", "tocino", "loco moco"])
    for (const query of some([`No ${food}, do you have ${wantsIt}?`, `${wantsIt}, no ${food}`, `do you have ${wantsIt}? no ${food}`, `no ${food}. ${wantsIt}?`, `we can't have ${food}. do you have ${wantsIt}`, `allergic to ${food}, looking for ${wantsIt}`, `${wantsIt} for a kid allergic to ${food}`, `my son can't eat ${food}, any ${wantsIt}?`, `do you have ${wantsIt} without ${food}`])) {
      const a = ask("can't have", query);
      // Raw beef has no garlic, pork or shellfish in it, so the cut stays, with no episode beside it.
      if (wantsIt === "brisket" && /^(?:garlic|pork|shellfish)$/.test(food) && a.why !== "diet") {
        if (listed(a).join() !== "brisket" || a.links.length > 0) fail("can't have", query, "brisket and Ask, with no episode", shows(a));
        continue;
      }
      if (listed(a).length > 0 || !a.unsure || a.why !== "diet") fail("can't have", query, "that we can't tell, and nothing listed", shows(a));
    }
/* ---------------------------------------------------------------- a brand, with a product of theirs this page doesn't know */
const NEW = ["stadium", "velvet", "duchess", "skillet kickers", "medley", "griddlers", "clusters", "harvest", "poppers", "zingers", "tornados", "party minis", "croquetas", "dippers", "blorps"];
for (const brand of BRANDS)
  for (const word of NEW) {
    const thing = `${brand.short} ${word}`;
    for (const query of [thing, `2 cases ${thing}`, `do you have ${thing}?`, `need ${thing} for Friday`, `how much is ${thing}`]) {
      const a = ask("new products", query);
      if (!listed(a).includes(brand.id) || a.asksFirst || a.unsure || listed(a).some((id) => id !== brand.id && !(brand.id === "cab" && CUT_IDS.includes(id)))) fail("new products", query, `${brand.id} and nothing else`, shows(a));
      if (a.whole) fail("new products", query, "the line that says the question goes as they typed it", shows(a));
    }
    for (const query of some([`no ${thing}`, `we don't want ${thing}`, `${thing}? nah`, `${thing}, no thanks`, `skip the ${thing}`, `yeet the ${thing}`, `${thing} was awful`, `${thing} sucks`, `we're done with ${thing}`, `cancel the ${thing}`, `never again ${thing}`, `${thing} arrived spoiled`, `ditch ${thing}`, `${thing} can wait`])) {
      const a = ask("new products refused", query);
      if (listed(a).includes(brand.id)) fail("new products refused", query, `${brand.id} left out`, shows(a));
    }
    const other = BRANDS[(BRANDS.indexOf(brand) + 4) % BRANDS.length];
    refused(`${thing}, no ${other.short}`, [other.id]);
    refused(`no ${thing}, just ${other.short}`, [brand.id]);
  }
/* One word after a brand may be its product, but not one of these. */
for (const brand of BRANDS)
  for (const word of "sucks stinks blows bombed flopped tanked reeks yuck gross nasty meh ew nope nah nada zilch adios bye kaput overrated overpriced trash garbage banned axed dropped cancelled discontinued recalled slipping failing rotten moldy expired ayaw munga huwag basta scam downer vetoed nixed disappoints ghosted yeeted".split(" "))
    for (const query of some([`${brand.short} ${word}`, `${word} ${brand.short}`])) {
      const a = ask("turned down", query);
      if (listed(a).includes(brand.id) && !a.asksFirst) fail("turned down", query, "nothing listed yet", shows(a));
    }
/* The "no" ends with its sentence. */
for (const [one, two] of pairsOf(PLAIN)) {
  const [a, b] = [one, two].map(called);
  if (one.id === "ribeye" && ["tomahawk", "rib-roast"].includes(two.id)) continue;
  for (const query of some([`Skip ${a}. ${b} only.`, `No ${a}. ${b} please.`, `No ${a}. Do you have ${b}?`])) wants("sentences", query, two, one);
}
for (const [one, two] of pairsOf(PLAIN).filter((_, i) => i % 5 === 0)) for (const query of some([`No ${called(one)}. Or ${called(two)}.`, `No ${called(one)}. Also no ${called(two)}.`, `No ${called(one)}. And ${called(two)} either.`])) refused(query, [one.id, two.id]);
/* Something wrong with an order is for sales to help with. */
for (const query of ["expired product complaint", "I have a complaint", "damaged goods", "damaged boxes in my order", "return policy", "how do I return a case", "refund please", "can I get a refund", "product recall", "is there a recall on Tyson", "spoiled chicken delivery", "milk arrived spoiled", "wrong order", "missing items", "the brisket was rotten", "credit memo", "my order came damaged", "Tyson recall", "returns", "we got expired milk products"]) {
  const a = ask("complaints", query);
  if (!a.helps || listed(a).length > 0 || a.start) fail("complaints", query, "that sales can help", shows(a));
}
/* A flavor with "and" in it is one name. */
for (const [query, id] of [["dreyers cookies and cream 3 gal", "dreyers"], ["cookies & cream ice cream", "dreyers"], ["cookies n cream dreyers", "dreyers"], ["Dreyer's mint and chip, 2 tubs", "dreyers"], ["kraft mac & cheese", "kraft"], ["tyson salt and pepper wings", "tyson"], ["honey and garlic wings", "tyson"], ["simplot garlic & herb wedges", "simplot"], ["peaches and cream ice cream", "dreyers"]]) {
  const a = ask("flavors", query);
  if (!listed(a).includes(id) || a.also.length > 0 || a.asksFirst || a.order) fail("flavors", query, `${id}, as one thing`, shows(a));
}
for (const query of ["low sodium spam", "Spam 25% less sodium", "reduced sodium bacon", "lower sodium ham", "spam less sodium"]) if (shows(answer(query)) !== shows(answer("low sodium spam"))) fail("low sodium", query, shows(answer("low sodium spam")), shows(answer(query)));
/* Kitchen shorthand. */
for (const [query, id] of [["chix thighs", "tyson"], ["chix leg qtr", "tyson"], ["chkn breast", "tyson"], ["bnls sknls chix brst", "tyson"], ["brskt flat", "brisket"], ["2 cs brskt", "brisket"], ["t/loin", "tenderloin"], ["3 cs t/loin", "tenderloin"], ["striploin MB4", "strip"], ["ribeye mb 5", "ribeye"], ["brisket MS6", "brisket"]]) {
  const a = ask("shorthand", query);
  if (listed(a)[0] !== id || a.asksFirst || a.unsure) fail("shorthand", query, id, shows(a));
}
for (const query of ["no chix", "no brskt", "no t/loin", "chix, no brskt", "beef, no t/loin", "tyson, hold the brskt"]) refused(query, query.includes("chix, no") || query.includes("the brskt") ? ["brisket"] : query.includes("chix") ? ["tyson"] : query.includes("brskt") ? ["brisket"] : ["tenderloin"]);
/* The ten cuts only start a search that's about beef, or one that names nothing but how many and by when. */
for (const query of ["zxcv", "chuk", "gatorade", "hello", "blorp fries", "do you have treet", "2 cases xyzzy", "paper towels", "🍜"]) if (ask("no start", query).start) fail("no start", query, "no beef under it", shows(answer(query)));
for (const query of ["oxtail", "beef stew meat", "40 lb for Friday", "how much"]) if (!ask("start", query).start) fail("start", query, "the ten to start from", shows(answer(query)));

/* A list that answers yes or no for each name shows every yes and never a no, however it's written. */
const CASED = [(t) => t, (t) => t.toUpperCase(), (t) => t.replace(/\b[a-z]/g, (c) => c.toUpperCase())];
const FORMS = [(n, a) => `${n}(${a})`, (n, a) => `${n} (${a}),`, (n, a) => `${n}: ${a}`, (n, a) => `${n}: ${a},`, (n, a) => `${n}=${a}`, (n, a) => `${n} ${a}`, (n, a) => `${n} ${a},`, (n, a) => `${n} - ${a},`, (n, a) => `${n}: ${a}\n`];
const RIBS = ["ribeye", "rib-roast", "tomahawk"];
const together = (list) => list.filter((i) => RIBS.includes(i.id)).length < 2;
let turn = 0;
for (const [one, two] of pairsOf(PLAIN))
  for (const [f, form] of FORMS.entries()) {
    turn += 1;
    if (!process.env.FULL && turn % 3 !== 0) continue;
    const third = PLAIN[(turn * 7) % PLAIN.length];
    const fourth = PLAIN[(turn * 11 + 3) % PLAIN.length];
    const list = [one, two, ...(turn % 2 ? [third] : []), ...(turn % 5 === 0 ? [fourth] : [])].filter((i, at, all) => all.indexOf(i) === at);
    if (!together(list)) continue;
    const says = list.map((_, at) => ((at + (turn % 4 < 2 ? 0 : 1)) % 2 === 0 ? "no" : "yes"));
    const query = CASED[turn % 3](list.map((i, at) => form(called(i).toLowerCase(), says[at])).join(" ").replace(/[,\n]$/, ""));
    const a = ask("yes or no", query);
    const rows = listed(a);
    const yes = list.filter((_, at) => says[at] === "yes");
    if (list.some((i, at) => says[at] === "no" && rows.includes(i.id)) || a.left.some((i) => yes.some((y) => y.id === (i.id ?? i))) || (rows.length > 0 && yes.some((i) => !rows.includes(i.id)))) fail("yes or no", query, `${yes.map((i) => i.id).join(" ")} and nothing else (form ${f})`, shows(a));
    else if (rows.length === 0) fail("yes or no", query, `${yes.map((i) => i.id).join(" ")} listed`, shows(a));
  }
/* The "no" on the front ends at its colon, and one over a brand's product stays with that brand. */
for (const [one, two] of pairsOf(PLAIN).filter((_, i) => i % 3 === 0 || process.env.FULL)) {
  if (!together([one, two])) continue;
  const [a, b] = [called(one), called(two)];
  for (const query of some([`minus ${a}: 2 cs ${b}`, `w/o ${a}: ${b} 2`, `no ${a} - 2 cs ${b}`, `not doing ${a} anymore, need ${b}`, `nobody here eats ${a}, 2 cs ${b}`, `2 cs ${b}, forget about the ${a}`, `we stopped buying ${a}, send ${b}`, `${a} is out, ${b} is in`, `2 cs ${b}, no ${a}, thx - Joann`])) wants("left out first", query, two, one);
}
/* "Tri-tip not today" turns down the tri-tip, wherever it stands and however politely. */
for (const [one, two] of pairsOf(PLAIN).filter((_, i) => i % 4 === 0 || process.env.FULL)) {
  if (!together([one, two])) continue;
  const [a, b] = [called(one), called(two)];
  for (const [i, no] of [`${a} not today`, `${a} not yet`, `${a}'s a no this week`, `${a} is a no`, `${a} not until next month`, `${a} some other time`, `we have plenty of ${a}`, `${a} not needed`, `${a} not right now`].entries())
    for (const query of some([`2 cs ${b}, ${no}`, `hi ${no}, 2 cs ${b}`, `${no}. 2 cs ${b} thanks`]).slice(i % 3, (i % 3) + (process.env.FULL ? 3 : 1))) wants("not today", query, two, one);
  wants("not today", `${b} x1 (skip ${a}), thanks`, two, one);
  for (const query of some([`last time ${a}, this time ${b}`, `we got ${a} last week so this week only ${b}`, `${a}, no longer needed. 2 cs ${b}`, `no problem if you're out of ${a}, ${b} works`, `cancel ${a}. keep ${b}`])) wants("not today", query, two, one);
}
/* A swap, whichever way round they put it: one goes, the other comes. */
for (const [one, two] of pairsOf(PLAIN)) {
  if (!together([one, two])) continue;
  const [a, b] = [called(one), called(two)];
  for (const query of some([`swap ${b} in for the ${a}`, `swap in ${b} for ${a}`, `sub in ${b} for the ${a}`, `switch ${b} in for ${a}`, `substitute ${a} with ${b}`, `sub ${a} with ${b}`, `substitute ${b} for ${a}`, `sub ${b} for ${a}`, `substitute 2 cs ${a} with 2 cs ${b} please`, `swap ${a} for ${b}`, `replace ${a} with ${b}`, `not ${a} but ${b}`, `2 cs ${a}, scratch the ${a}, get ${b} instead`, `already have ${a}. looking for ${b}`, `${a} is a no this week, 3 cs ${b}`, `returning 2 cs ${a}, need ${b}`])) wants("swapped", query, two, one);
}
/* An order, and a no about something that isn't listed: the order stays, and nothing cooked is offered beside it. */
for (const [one, two] of pairsOf(CUTS))
  for (const no of ["no chicken", "skip the fries", "no bacon", "no milk this week", "no pork", "no oxtail", "hold the rice"])
    for (const query of some([`2 cs ${called(one)}, 3 cs ${called(two)}, ${no}`, `${called(one)} and ${called(two)}, ${no} please`])) {
      const a = wants("order and a no", query, one);
      if (!listed(a).includes(two.id) || a.links.length > 0 || a.unsure) fail("order and a no", query, `${one.id} and ${two.id}, with no episodes`, shows(a));
    }
/* Asking why there's none is asking for it. */
for (const item of PLAIN)
  for (const query of some([`why is there no ${called(item)}`, `how come no ${called(item)}`, `you have no ${called(item)}?`, `you don't have any ${called(item)}?`, `why no ${called(item)}?`, `${called(item)} please, don't be late`, `${called(item)} fresh, never frozen`])) wants("not a no", query, item);
/* No smoke and no fire are about how it's cooked. */
for (const cut of CUTS)
  for (const query of some([`${called(cut)}, no smoke`, `${called(cut)} without smoke`, `${called(cut)}, without grilling`, `${called(cut)}, without fire`, `${called(cut)}, leave out smoked ${called(cut)}`, `${called(cut)} not spicy please`])) {
    const a = wants("how it's cooked", query, cut);
    if (a.links.some((watch) => !/^raw$/.test(EPISODE_FACTS[watch.split("=")[1]].how) && (!/leave out/.test(query) || /smoked/.test(EPISODE_FACTS[watch.split("=")[1]].how)))) fail("how it's cooked", query, "the cut, with no dish that's made that way", shows(a));
  }
/* Raw is the cut itself, with no cooked dish beside it. */
for (const cut of CUTS)
  for (const query of some([`raw ${called(cut)} only`, `${called(cut)} raw only`, `uncooked ${called(cut)} only`, `raw ${called(cut)}`, `${called(cut)}, uncooked`])) {
    const a = ask("raw", query);
    if (!a.bare || listed(a)[0] !== cut.id || a.asksFirst) fail("raw", query, `${cut.id}, raw only`, shows(a));
  }
/* Who to call and where to leave it change nothing. */
for (const item of PLAIN)
  for (const note of ["Call Mike.", "Text Leon", "Contact Steve at Proa", "call before delivery - ask for Joe", "Sorry for texting so late!", "Leave with security if nobody's there", "Manny will sign for it", "Invoice to Joe's Diner", "no lids", "no bags, no ice", "- Vicente", "Thanks, Lorna"]) {
    const query = `3 cases ${called(item)} for Friday. ${note}`;
    const a = ask("notes", query);
    if (listed(a)[0] !== item.id || a.asksFirst || a.unsure || a.out.length > 0) fail("notes", query, item.id, shows(a));
  }
/* What someone can't eat, said first or last. */
for (const food of ["peanuts", "milk", "eggs", "dairy", "cheese", "soy", "gluten"])
  for (const thing of ["beef patties", "ribeye", "brisket", "tri tip"])
    for (const query of some([`no ${food}, need ${thing}`, `no ${food}. 2 cs ${thing}`, `${thing}, no ${food}`, `need ${thing} no ${food}`])) {
      const a = ask("can't eat", query);
      if (a.why !== "diet" || a.rows.length > 0) fail("can't eat", query, "that we can't tell from here", shows(a));
    }

/* A kind word never changes what's left out. */
for (const line of fs.readFileSync(path.resolve(import.meta.dirname, "../find.cases.txt"), "utf8").split("\n")) {
  const [query] = line.split(" | ");
  if (query && !line.startsWith("#") && /\b(?:no|not|non|without|w\/o|except|but|besides|skip|leave|hold|instead|pass|nope|nah|never|minus|excluding|avoid|omit|scratch|swap)\b/i.test(query)) leftOut.push(query);
}
// Every one of them takes a long while, so FULL=1 does that and a plain run takes a share.
const polite = SAMPLE > 1 ? some([...new Set(leftOut)]) : process.env.FULL ? leftOut : leftOut.filter((_, i) => i % 7 === 0 || i > leftOut.length - 900);
for (const query of new Set(polite)) {
  const was = answer(query);
  for (const word of ["please", "thanks", "tnx", "hi"])
    for (const said of [`${query} ${word}`, `${word} ${query}`, ...(word === "hi" ? [`Hi, ${query}, thank you`] : [])]) {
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
console.log(`"Show what we matched": ${revealed.tries} tries at something they turned down, ${revealed.leaks} shown`);
console.log(`asked first: ${JSON.stringify(asked)}`);
console.log(`${Object.entries(count).map(([k, n]) => `${n} ${k}`).join(", ")}. ${failed} ${failed === 1 ? "problem" : "problems"}.`);
await done();
process.exit(failed > 0 ? 1 : 0);
