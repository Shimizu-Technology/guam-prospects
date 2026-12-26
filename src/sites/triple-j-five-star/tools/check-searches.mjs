#!/usr/bin/env node
/**
 * Tests of the search, and of what every Ask opens with.
 *
 *   node src/sites/triple-j-five-star/tools/check-searches.mjs
 *
 * The one rule for messages: whatever they typed is the question, exactly. Only a cut or brand's own name
 * gets the plain standard question. So every search here checks every Ask it leads to, word for word.
 */
import fs from "node:fs";
import path from "node:path";
import { load } from "./load.mjs";
import { shows } from "./shows.mjs";

const { answer, standard, elsewhere, CUTS, BRANDS, done } = await load();
let failed = 0;
const fail = (test, query, wanted, got) => {
  failed += 1;
  if (failed <= 60) console.log(`✗ ${test}: ${JSON.stringify(query)}\n    wanted ${wanted}\n    got    ${JSON.stringify(got)}`);
};
const count = {};
const ITEMS = [...CUTS, ...BRANDS];
const ABOUT = new Map([...CUTS.map((c) => [c.id, `${c.name}, Certified Angus Beef®`]), ...BRANDS.map((b) => [b.id, b.name])]);
const STANDARD = new Map(ITEMS.map((i) => [i.id, standard(i)]));

/** Their words on every way in. `own` is the item whose bare name this is, the only one that may be rewritten. */
function ask(test, query, own) {
  count[test] = (count[test] ?? 0) + 1;
  const a = answer(query);
  if (a.own.about !== null || a.own.text !== query.trim()) fail(test, query, "their text exactly, with no subject", a.own);
  for (const row of a.rows) {
    if (row.about !== ABOUT.get(row.id)) fail(test, query, `the row to say only ${ABOUT.get(row.id)}`, row.about);
    const wanted = row.id === own ? STANDARD.get(own) : query.trim();
    if (row.text !== wanted) fail(test, query, wanted, row.text);
    if (a.out.includes(row.id)) fail(test, query, `no row for ${row.id}, which they ruled out`, shows(a));
  }
  return a;
}

/* ---------------------------------------------------------------- every name printed on the site finds its own row first */
const NAMES = [
  ...CUTS.flatMap((c) => [[c.name, c.id, true], ...c.dishes.map((d) => [d.name, c.id, false])]),
  ...BRANDS.flatMap((b) => [[b.name, b.id, true], [b.short, b.id, true]]),
];
const NAME_ITSELF = new Set(NAMES.filter(([, , own]) => own).map(([name]) => name.toLowerCase()));
for (const [name, id, own] of NAMES) {
  const itself = own || NAME_ITSELF.has(name.toLowerCase()) ? id : undefined;
  for (const typed of [name, name.toLowerCase(), name.toUpperCase(), name.replace(/[’®,]/g, ""), name.replace(/-/g, " ")]) {
    const a = ask("names", typed, itself);
    if (a.rows[0]?.id !== id || !a.whole) fail("names", typed, `${id} first`, shows(a));
  }
  for (const typed of [`do you have ${name}?`, `2 cases of ${name}`, `Håfa adai ${name}`]) {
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
/** With one of these added, it's still the name of something: "smoked brisket", "2% California Sunshine Milk". */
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
    for (const query of [`${name}, no ${out}`, `${name} but not ${out}`, `${name} without ${out}`, `no ${out}, ${name}`]) {
      const a = ask("ruled out", query);
      if (!a.out.includes(item.id)) fail("ruled out", query, `${item.id} left out`, shows(a));
      if (!a.rows.some((row) => row.id === idOf.get(name))) fail("ruled out", query, `${idOf.get(name)} still listed`, shows(a));
    }
  }
}
for (const item of ITEMS) {
  const out = item.kind === "cut" ? item.said : item.short;
  for (const query of [`no ${out}`, `anything but ${out}`, `other than ${out}`, `2 cases of chicken, no ${out}`, `milk but not ${out}`, `bacon, not ${out}`, `steak, not ${out}`]) ask("ruled out", query);
}

/* ---------------------------------------------------------------- everyday English is never corrected into a cut, a brand or a dish */
const EVERYDAY =
  "about after again also always amount another around away back been before being below best better between bring budget business call card carry catch change charge check chief children church class clean clear close come cost could couple course daily date deal deliver different dinner door down drive drop during each early easy email enough even event every extra family fast feed feel fill find fine first five folks follow food forget form four fresh friend from full game gather getting give good great group grow guest half hall hand happen happy hard have hear heavy help here high hold home hope hotel hour house however hungry idea into just keep kids kind kitchen know land large last late later learn least leave left less letter light like line list little live local long look love lunch made make many maybe mean meet member mind minute money month more morning most move much must name near need never next nice night none note nothing number offer office often okay once only open order other over page paid part party past people person pick pickup place plan play please plenty point present price problem quality question quick quote reach ready real receive regular repeat reply rest right road room rush safe same save school seat seen sell send serve service serving servings share ship shop short should show side sign since size slow small some soon sorry sort speak staff stand start stay still stock stop store street such supply sure table take talk team tell than thank that their them then there these they thing think this those time today together tomorrow tonight town travel truck type under until upon used usual very visit wait walk want warm week weekend well went were what when where which while whole will wish with without wonder work world would write year yesterday your chuck trip crisp basket tender tyke craft herald simple nation sage panel hornet";
for (const word of EVERYDAY.split(" ")) {
  const a = ask("everyday", word);
  if (a.typed.pieces.some((p) => p.meant)) fail("everyday", word, "no correction", a.typed.pieces);
}

/* ---------------------------------------------------------------- the written cases */
for (const line of fs.readFileSync(path.resolve(import.meta.dirname, "../find.cases.txt"), "utf8").split("\n")) {
  if (!line || line.startsWith("#")) continue;
  const [query, wanted] = line.split(" | ");
  const itself = answer(query).rows.find((row) => row.text === STANDARD.get(row.id))?.id;
  if (itself && !/^[^\s,]+(?:[\s-][^\s,]+){0,3}$/.test(query)) fail("cases", query, "their own words", STANDARD.get(itself));
  const a = ask("cases", query, itself);
  if (shows(a) !== wanted) fail("cases", query, wanted, shows(a));
}

console.log(`${Object.entries(count).map(([k, n]) => `${n} ${k}`).join(", ")}. ${failed} ${failed === 1 ? "problem" : "problems"}.`);
await done();
process.exit(failed > 0 ? 1 : 0);
