#!/usr/bin/env node
/**
 * Runs the real search and messages against searches.mjs, against every product in the catalog by name, and against
 * searches made by joining products with amounts, weights, days, a second product and other words.
 * For every one, on every way into Ask, nothing typed may be missing from the message. Exits with an error when one is wrong.
 *   node src/sites/pdc-wholesale/tools/try-searches.mjs ["a search" "another"]
 *   ONLY="Long orders|Messages" runs those parts of it.
 *   SAMPLE=20 runs every search written by hand, and about 1 in 20 of the ones made by joining things.
 */
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as cases from "./searches.mjs";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const contents = 'export * from "./find"; export * from "./asks"; export { fullName } from "./data"; export { startCut, withDraft } from "./cutting"; export { asksForAnother } from "./picked";';
const { outputFiles } = await build({ stdin: { contents, resolveDir: site }, bundle: true, format: "esm", write: false, external: ["react", "react-router"] });
const { askBrand, asksForAnother, askCut, askItem, askSource, BLANK, findItems: search, fullName, isClosest, namedBrand, outOf, startCut, whileTyping, withDraft } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);
const { items } = JSON.parse(fs.readFileSync(path.join(site, "catalog.json"), "utf8"));

const rows = (ask) => ask.about.map(([label, value]) => `${label}: ${value}`).join("\n");
/** The message as the shared sheet previews it. */
const preview = (ask) => [...ask.about.map(([label, value]) => `${label}: ${value}`), "", "Question from the website:", ask.question, "", "Test Kitchen · 555-0100"].join("\n");
const label = (item) => `${item.brand} ${item.name}${item.pack ? ` [${item.pack}]` : ""}`.trim();
let wrong = 0;
let ran = 0;
let shown = 0;
/* A sample: the ones that aren't its turn get the same ready answer, and aren't counted. A short name on its own is always looked up, since the tests compare with it. */
let every = 1;
let place = 0;
const ready = search(items, "romaine");
const isTurn = () => every === 1 || (Math.imul(place + 1, 2654435761) >>> 0) / 2 ** 32 < 1 / every;
const findItems = (from, typed, answers = "") => (answers ? search(from, typed, answers) : isTurn() || (typed.split(/\s+/).length < 6 && !/\b(?:no|not|except|only|but)\b|[,;?]/.test(typed)) ? search(from, typed) : ready);
const only = process.env.FROM ? fs.readFileSync(process.env.FROM, "utf8").split("\n").filter(Boolean) : process.argv.slice(2);
function report(problems, line) {
  const turn = isTurn();
  place += 1;
  if (!turn) return;
  ran += 1;
  if (problems.length > 0) wrong += 1;
  if ((problems.length > 0 && (shown += 1) <= (process.env.ALL ? 9999 : 60)) || only.length > 0) console.log(`${problems.length > 0 ? "WRONG" : "ok   "} ${line}${problems.length > 0 ? `  <<< ${problems.join("; ")}` : ""}`);
}

/* ---- The lost-words test: on every way into Ask, all they typed is there, and nothing else ---- */

const lost = (typed, text) => typed.trim().split(/\s+/).filter((word) => !text.includes(word));
const ROWS = new Set(["Item", "Closest item listed", "Pack", "Order rule", "Brand", "Cut to order", "Listed pack"]);
function rules(typed, ask, item) {
  const problems = [];
  const need = (ok, problem) => ok || problems.push(problem);
  const text = typed.trim();
  for (const [where, said] of [["draft", ask.question], ["Preview", preview(ask)]]) {
    const gone = lost(text, said);
    need(gone.length === 0, `lost in ${where}: ${gone.join(", ")}`);
  }
  need(ask.question === text, `box says ${ask.question}`);
  need(/^[A-Z].*\?$/.test(ask.suggest ?? "") && !preview(ask).includes(ask.suggest), "nothing offered, or added without a tap");
  need(ask.about.every(([name, value]) => ROWS.has(name) && value), `rows ${rows(ask)}`);
  if (item) need(rows(ask).replace(/^Closest item listed:/, "Item:").startsWith(`Item: ${fullName(item)}`), "wrong rows");
  return problems;
}
/** What the form would send if they went straight from the search to it: the one they tapped, and all they typed. */
function viaForm(typed, to) {
  const params = new URL(to, "https://x").searchParams;
  const { kind, order } = startCut(params, BLANK);
  const problems = rules(typed, askCut(kind, order)).map((problem) => `cutting form: ${problem}`);
  if ([...params.keys()].some((key) => !/^(kind|item|for|listed|pack)$/.test(key))) problems.push(`the form is filled in for them: ${to}`);
  return problems;
}
const onScreen = ({ list, near, lines = [] }) => [...new Set([...list, ...near.flatMap((group) => group.list), ...lines.flatMap((line) => [...line.list, ...line.near.flatMap((group) => group.list)])])];
const printed = ({ brand, name, pack }) => `${brand} ${name} ${pack}`.toLowerCase();
/** "We left out X" is true: none of X is in sight, and X isn't named as something else they asked for. */
function honest(typed, found) {
  const problems = [];
  for (const page of [found, ...(found.doubt ? [found.doubt] : [])]) {
    for (const said of page.without ?? []) {
      const word = new RegExp(`${/^\d+$/.test(said) ? "(?<!\\d\\.)" : ""}\\b${said.toLowerCase().replace(/[^\w\s]/g, "\\$&").replace(/s$/, "")}(?:s|es)?\\b${/^\d+$/.test(said) ? "(?!\\.\\d)" : ""}`);
      // "Strawberry Air (Non Driscolls)" says whose they aren't
      const seen = onScreen(page).filter((item) => word.test(printed(item).replace(/\(non \w+\)/, "")));
      if (seen.length > 0) problems.push(`says it left out ${said} and shows ${label(seen[0])}`);
      if (page.also?.some((one) => word.test(one.toLowerCase()))) problems.push(`left out ${said} and names it as something else`);
    }
  }
  return problems;
}
function everyWay(typed, found) {
  if (process.env.FAST) return [];
  const problems = honest(typed, found);
  const { list, near } = found.doubt ?? found;
  const all = [...new Set([...list.slice(0, 3), ...near.flatMap((group) => group.list.slice(0, 2))])];
  for (const item of all) {
    const ask = askItem(item, typed, isClosest(found, item));
    problems.push(...rules(typed, ask, item).map((problem) => `${label(item)}: ${problem}`));
    if (ask.cut) problems.push(...viaForm(typed, ask.cut));
  }
  problems.push(...rules(typed, askBrand(typed) ?? askSource(typed)).map((problem) => `general Ask: ${problem}`));
  for (const { to } of (found.doubt ?? found).cut ?? []) problems.push(...viaForm(typed, to));
  return problems;
}

/* ---- Searches with an answer ---- */

const headingOf = (typed, found) => (found.doubt ? "doubt" : found.unsure ? "unsure" : found.request.topic ? "topic" : namedBrand(typed) ? "brand" : found.list.length > 0 ? (found.over ? "closest" : "items") : (found.near[0]?.why ?? "nothing"));
function tryOne([typed, want, extra]) {
  const answers = extra?.answers ?? "";
  const found = findItems(items, typed, answers);
  const { list, near, guess, cut, asked } = found;
  const { not, has, cut: link, first: lead, over, also, going, without, lines, browse, never, several, asks } = extra instanceof RegExp ? { cut: extra } : (extra ?? {});
  const to = (cut ?? []).map(({ name }) => name).join(", ");
  const heading = headingOf(typed, found);
  const problems = [];
  const need = (ok, problem) => ok || problems.push(problem);
  if (want === "unsure") need(found.unsure && (list.length === 0 || lead), `should say it can't tell (${heading})`);
  else if (want === "doubt") need(found.doubt && list.length + near.length === 0 && !cut, `should say it may have read that wrong (${heading})`);
  else if (want === "brand" || want === "topic") need(heading === want, `should be ${want}, not ${heading}`);
  else if (want === null) need(heading === "nothing", `should find nothing, not ${heading}`);
  else if (want instanceof RegExp) need(list[0] && want.test(label(list[0])), `wrong first result (${heading})`);
  else if (want) need(!list.length && near[0]?.why === want.why && want.near.test(label(near[0].list[0])), `should only be near (${want.why}), not ${heading}`);
  if (has) need(near.some(({ why, list }) => why === has.why && list.some((item) => has.near.test(label(item)))), `no ${has.why} group with that`);
  if (lead) need(list[0] && lead.test(label(list[0])), "wrong first result");
  if (over !== undefined) need(Boolean(found.over) === over, over ? "should say these come closest" : "should be plain items");
  if (also === null) need(!found.also?.length, `lists ${found.also?.join(" + ")} as left out`);
  if (going) need(going.test(found.going ?? ""), `should answer the question in it, not ${found.going}`);
  if (without) need(JSON.stringify(found.without ?? []) === JSON.stringify(without), `says it left out ${found.without}`);
  if (lines) need(JSON.stringify(found.lines?.map(({ said }) => said)) === JSON.stringify(lines), `lines ${JSON.stringify(found.lines?.map(({ said }) => said))}`);
  if (browse) need(found.browse && list.length === items.length, "should be the whole list");
  if (also) need(also.test(found.also?.join(" + ") ?? ""), `should name what it left out, not ${found.also?.join(" + ")}`);
  if (several !== undefined) need(Boolean(found.several) === several, several ? "should offer to ask about the whole order" : "is only one thing");
  if (never) need(![list, ...near.map((group) => group.list)].flat().some((item) => never.test(label(item))), `shows ${[list, ...near.map((group) => group.list)].flat().filter((item) => never.test(label(item))).slice(0, 2).map(label).join(", ")}`);
  // After a no, "rice and eggs" may be wanted or not. It's asked, and it's nowhere on the page until they say.
  need(JSON.stringify(found.asks?.filter(({ answer }) => !answer).map(({ said }) => said.join(" + ")) ?? []) === JSON.stringify(asks ?? []), `asks about ${JSON.stringify(found.asks)}`);
  if (link) need(link.test(to), `cut link: ${to}`);
  if (not) need(!list.some((item) => not.test(label(item))), `counts ${list.filter((item) => not.test(label(item))).slice(0, 2).map(label).join(", ")}`);
  const groups = [list, ...near.map((group) => group.list)].flat();
  // Rule of thumb for "We left out X by name": something was, and nothing on screen is one
  const seen = found.doubt ? [...found.doubt.list, ...found.doubt.near.flatMap((group) => group.list)] : groups;
  for (const { is } of outOf(items, typed, answers).out) need(!seen.some(is), `shows ${seen.filter(is).slice(0, 2).map(label).join(", ")}, which they ruled out`);
  need(new Set(groups).size === groups.length || !typed, "the same item twice");
  problems.push(...everyWay(typed, found));

  const some = (few) => few.slice(0, 4).map(label).join(" · ");
  const first = list[0] ?? near[0]?.list[0];
  const ask = first ? askItem(first, typed, isClosest(found, first)) : (askBrand(typed) ?? askSource(typed));
  report(problems, `${typed.padEnd(20)} ${heading} ${list.length}${guess ? ` (${guess})` : ""}${found.over ? " over" : ""}${found.rest ? " rest" : ""}${found.also?.length ? ` ALSO ${found.also.join(" + ")}` : ""}${asked ? " ASKED" : ""}${cut ? ` ->${cut.map(({ name }) => name).join("|")}` : ""}${found.request.topic ? ` "${found.request.topic.title} ${found.request.topic.answer}"` : ""}  ${some(list)}${near.map((group) => `  || ${group.why} ${group.list.length}: ${some(group.list)}`).join("")}\n        ${preview(ask).split("\n\nTest Kitchen")[0].replaceAll("\n", " / ")}`);
}
/** The longer lists: the heading it comes under, how many, and the first item. */
function row(typed) {
  const found = findItems(items, typed);
  const item = found.list[0] ?? found.near[0]?.list[0];
  return [typed, headingOf(typed, found), found.list.length || (found.near[0]?.list.length ?? 0), item ? label(item) : ""];
}
function tryRow(kept) {
  const now = row(kept[0]);
  report([...(JSON.stringify(now) === JSON.stringify(kept) ? [] : [`now ${now.slice(1).join(" ")}`]), ...everyWay(kept[0], findItems(items, kept[0]))], kept.join(" | "));
}

/* ---- Searches made from the catalog ---- */

/** [what's joined on, should the product still be a match] */
const JOINS = [
  [(n) => `5 cases of ${n}`, true], [(n) => `do you have ${n} in stock?`, true], [(n) => `${n} for 12/31`, true], [(n) => `3 cases of ${n} by Friday`, true], [(n) => `${n} every week`, true],
  [(n) => `need 2 cases ${n} weekly`, true], [(n) => `how much is ${n} delivered to Tumon`, true], [(n) => `can i get 10 boxes of ${n} on Jan 15`, true], [(n) => `${n} for 300 people`, true], [(n) => `half a pallet of ${n}`, true],
  [(n) => `5-6 cases ${n}`], [(n) => `2 1/2 cases of ${n}`], [(n) => `${n} under $40`], [(n) => `${n} without salt`], [(n) => `is ${n} halal`], [(n) => `does the ${n} contain peanuts?`], [(n) => `${n} but not frozen`], [(n) => `${n} next tuesday morning please`, true],
  [(n) => `40 lbs of ${n} every friday`, true], [(n) => `${n} to saipan before the 5th`, true], [(n) => `1 case ${n}, and call me first`], [(n) => `${n} for a peanut allergy`], [(n) => `cheapest ${n}`], [(n) => `${n} 2x a month`],
];
/** Two products, each with its own amount, whichever is said first and whichever is picked. */
const PAIRS = [(a, b) => `2 cases of ${a} and 3 cases of ${b}`, (a, b) => `3 cases ${a}, 2 cases ${b}`, (a, b) => `${a} and ${b}`, (a, b) => `${a}, ${b} for Friday`, (a, b) => `5 ${a} 4 ${b}`, (a, b) => `20 lbs ${a} + 1 case ${b}`];

function made() {
  items.forEach((item, i) => {
    const n = fullName(item);
    for (let k = 0; k < 6; k += 1) {
      const [join, match] = JOINS[(i * 5 + k * 5 + k) % JOINS.length];
      const typed = join(k % 2 ? n.toLowerCase() : n);
      const found = findItems(items, typed);
      const ask = askItem(item, typed);
      const problems = [...rules(typed, ask, item), ...everyWay(typed, found)];
      if (ask.cut) problems.push(...viaForm(typed, ask.cut));
      if (match && !found.list.includes(item)) problems.push(`not a match (${headingOf(typed, found)}, ${found.near.find(({ list }) => list.includes(item))?.why ?? "missing"})`);
      report(problems, typed);
    }
    const other = items[(i * 7 + 13) % items.length];
    if (other === item) return;
    const pair = PAIRS[i % PAIRS.length];
    for (const typed of [pair(n, fullName(other)), pair(fullName(other), n)]) {
      const found = findItems(items, typed);
      const problems = everyWay(typed, found);
      for (const one of [item, other]) {
        const ask = askItem(one, typed);
        problems.push(...rules(typed, ask, one));
      }
      report(problems, typed);
    }
  });
}

if (only[0] === "--keep") {
  // Writes what comes back now into searches.json. Only after reading what changed.
  const file = path.join(site, "tools/searches.json");
  const sets = Object.entries(JSON.parse(fs.readFileSync(file, "utf8")));
  fs.writeFileSync(file, `{\n${sets.map(([set, list]) => `  ${JSON.stringify(set)}: [\n${list.map(([typed]) => `    ${JSON.stringify(row(typed))}`).join(",\n")}\n  ]`).join(",\n")}\n}\n`);
  process.exit();
}
if (only[0] === "--rows") {
  // Prints rows to read through and then keep in searches.json
  for (const typed of only.slice(1)) console.log(`    ${JSON.stringify(row(typed))},`);
  process.exit();
}
if (only.length > 0) only.forEach((typed) => tryOne([typed]));
else {
  const byHand = new RegExp(`^(?:Searches|Messages|Long orders|When|Two names|The cutting form|The item they picked|${Object.keys(JSON.parse(fs.readFileSync(path.join(site, "tools/searches.json"), "utf8"))).join("|")})`);
  const count = (name, run) => {
    if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) return;
    const [before, from] = [wrong, ran];
    every = byHand.test(name) ? 1 : Number(process.env.SAMPLE ?? 1);
    run();
    console.log(`${name}: ${ran - from - wrong + before} of ${ran - from} right`);
  };
  const { KEPT, MESSAGES, CUTS } = cases;
  count("Searches", () => KEPT.forEach(tryOne));
  for (const [set, list] of Object.entries(JSON.parse(fs.readFileSync(path.join(site, "tools/searches.json"), "utf8")))) count(set, () => list.forEach(tryRow));
  count("Messages", () => {
    for (const [typed, pick, says, question] of MESSAGES) {
      const item = pick && items.find((one) => pick.test(label(one)));
      const ask = item ? askItem(item, typed) : (askBrand(typed) ?? askSource(typed));
      const more = ask.about.filter(([name]) => !/^(Item|Pack)$/.test(name)).map(([name, value]) => `${name}: ${value}`).join(", ");
      const said = typed ? ask.suggest : ask.question;
      report([...(typed ? rules(typed, ask, item) : []), ...(more === says ? [] : [`rows: ${more}`]), ...(said === question ? [] : [`${typed ? "offers" : "says"} ${said}`])], typed || "(nothing typed)");
    }
  });
  // Every product, by its own name as printed, with and without its pack
  count("Product names", () => {
    for (const item of items) {
      for (const typed of [fullName(item), `${fullName(item)} ${item.pack}`.trim()]) {
        const found = findItems(items, typed);
        const said = Object.fromEntries(askItem(item, typed).about);
        report(
          [
            !found.list.includes(item) && `not listed for its own name (${headingOf(typed, found)})`,
            found.guess && "taken for a slip",
            (said.Pack ?? "") !== item.pack && "wrong pack",
            found.over && "says a word is left over",
            ...rules(typed, askItem(item, typed), item),
          ].filter(Boolean),
          typed,
        );
      }
    }
  });
  count("Made from the catalog", made);
  // The shared list of sentences that aren't a plain search, each with six things from the list
  // One that only turns down a size ("no 16 to 20") is read here, so just that size has to be gone.
  count("Not a plain search", () => {
    const [, list] = fs.readFileSync(path.join(site, "../../../scripts/plain-check.mjs"), "utf8").match(/const NOT_PLAIN = (\[[\s\S]*?\n\]);/);
    for (const said of JSON.parse(list.replace(/,\s*\]$/, "]"))) for (const [word, name] of [["brisket", /Brisket/], ["romaine", /Romaine/], ["shrimp", /Shrimp/], ["eggs", /Eggs/], ["Skittles", /Skittles/], ["Tyson wings", /Wing/]]) {
      const typed = said.replaceAll("X", word);
      const found = findItems(items, typed);
      const { out } = outOf(items, typed);
      const size = out.length > 0 && out.every((one) => /\d/.test(one.said));
      const shown = [...found.list, ...found.near.flatMap((group) => group.list)].filter((item) => name.test(label(item)) && !(size && !out.some(({ is }) => is(item))));
      report([shown.length > 0 && `shows ${shown.slice(0, 2).map(label).join(", ")}`, found.cut?.some((cut) => name.test(cut.name)) && "offers to cut it", ...rules(typed, askSource(typed))].filter(Boolean), typed);
    }
  });
  // Every brand against its own products, and every product in a trio, with the "no" carried through commas, "and" and "or"
  count("What they say no to", () => {
    const plain = (text) => ` ${text.toLowerCase().normalize("NFD").replace(/[\p{M}'’]/gu, "").replace(/[^a-z0-9]+/g, " ").trim()} `;
    const brands = [...new Set(items.map(({ brand }) => brand).filter(Boolean))];
    const tryNo = (typed, refused) => {
      const found = findItems(items, typed);
      const shown = [...found.list, ...found.near.flatMap(({ list }) => list)].filter(refused);
      report([shown.length > 0 && `shows ${shown.slice(0, 2).map(label).join(", ")}`, ...rules(typed, askSource(typed))].filter(Boolean), typed);
    };
    brands.forEach((brand, i) => {
      const [second, third] = [brands[(i + 7) % brands.length], brands[(i + 19) % brands.length]];
      // "Strawberry Air (Non Driscolls)" is what someone who wants no Driscolls is after
      const by = (...names) => (item) => names.some((name) => plain(`${item.brand} ${item.name}`).includes(plain(name)) && !item.name.includes(`Non ${name}`));
      const thing = items.find((item) => item.brand === brand).name.split(/[ (]/).find((word) => /^[a-z]{4,}$/i.test(word) && !plain(brand).includes(plain(word))) ?? "snacks";
      for (const typed of [`${thing}, no ${brand}`, `${thing.toLowerCase()} no ${brand.toLowerCase()}`, `any ${thing} except ${brand}`, `no ${brand}`]) tryNo(typed, by(brand));
      for (const typed of [`${thing}, no ${brand}, ${second} or ${third}`, `${thing}, no ${second}, ${third} and ${brand}`]) tryNo(typed, by(brand, second, third));
    });
    items.forEach((item, i) => {
      const names = [item, items[(i + 1) % items.length], items[(i * 7 + 13) % items.length]].map(fullName);
      const [a, b, c] = names;
      // "Show what we matched" never brings back the piece that may be a no
      const waits = [`${b} only, ${a} can wait`, `${a} can wait, 2 cases ${b}`, `2 cases ${b}, skip the ${a} this time`][i % 3];
      const { doubt } = findItems(items, waits);
      const back = doubt ? [...doubt.list, ...doubt.near.flatMap(({ list }) => list)].filter((one) => fullName(one) === a && a !== b) : [];
      report([back.length > 0 && `brings back ${label(back[0])}`].filter(Boolean), waits);
      // On its own, and either side of "or"
      tryNo(`no ${i % 2 ? a.toLowerCase() : a}`, (one) => fullName(one) === a);
      for (const typed of [`no ${a} or ${b}`, `no ${b} or ${a}`]) tryNo(typed, (one) => names.slice(0, 2).includes(fullName(one)));
      tryNo([`no ${a}, ${b} or ${c}`, `no ${a}, ${b} and ${c}`, `no ${a}, no ${b} and no ${c}`][i % 3], (one) => names.includes(fullName(one)));
    });
  });
  const NOUNS = { vegetables: "vegetables", fruit: "fruit", dairy: "dairy", juice: "juice", "ice-cream": "ice cream", "frozen-veg": "mity fresh", beef: "beef", pork: "pork", poultry: "chicken", seafood: "shrimp", sauces: "mars masterfoods", bread: "franz", cookies: "cookies", chips: "chips", chocolate: "chocolate", candy: "candy", gum: "gum", drinks: "okf", rice: "rice" };
  // One, two and three sizes they don't want, however the list is written
  count("Sizes they refuse", () => {
    const size = (item) => {
      const pair = item.category === "seafood" && /\b\d+\/\d+\b(?! ?%)/.exec(item.name)?.[0];
      const pack = /(\d[\d.]*(?:–\d+)?) ?(oz|lb|g|ml|L|ct|kg|dozen|gal)\b[^×]*$/.exec(item.pack);
      return pair || (pack ? `${pack[1].replace("–", "-")} ${pack[2]}` : "");
    };
    const lists = [(a) => a, (a, b) => `${a} or ${b}`, (a, b) => `${a} and ${b}`, (a, b) => `${a}, ${b}`, (a, b) => `${a} / ${b}`, (a, b, c) => `${a}, ${b} or ${c}`, (a, b, c) => `${a}, ${b}, ${c}`, (a, b, c) => `${a}, ${b} and ${c}`, (a, b, c) => `${a}/${b}/${c}`, (a, b, c) => `${a} or ${b} or ${c}`];
    for (const [shelf, noun] of Object.entries(NOUNS)) {
      const there = onScreen(findItems(items, noun)).filter((item) => item.category === shelf && size(item));
      const sizes = [...new Set(there.map(size))];
      sizes.forEach((_, k) => {
        for (const list of lists) {
          if (sizes.length < list.length) continue;
          const refused = [0, 1, 2].slice(0, list.length).map((d) => sizes[(k + d) % sizes.length]);
          for (const no of ["no", "except"]) {
            const typed = `${noun}, ${no} ${list(...refused)}`;
            const found = findItems(items, typed);
            const shown = onScreen(found.doubt ?? found);
            const bad = shown.filter((item) => there.includes(item) && refused.includes(size(item)));
            report([bad.length > 0 && `shows ${bad.slice(0, 2).map(label).join(", ")}`, shown.length === 0 && there.some((item) => !refused.includes(size(item))) && "lists nothing"].filter(Boolean), typed);
          }
        }
      });
    }
  });
  // A bare number after a "no" is the size, the count or the percent printed on it: every number in every name and pack
  count("Numbers they refuse", () => {
    const numbers = (item) => [...new Set((printed(item).match(/\d+(?:\.\d+)?/g) ?? []).map(Number))];
    const byName = new Map();
    for (const item of items) {
      const short = item.name.replace(/\(.*?\)/g, " ").split(/[\d#/,]/)[0].replace(/\s+/g, " ").trim().toLowerCase();
      if (/[a-z]{3}/.test(short) && !/\d/.test(item.brand)) byName.set(short, [...(byName.get(short) ?? []), item]);
    }
    for (const x of byName.keys()) {
      const plain = findItems(items, x);
      const here = onScreen(plain.doubt ?? plain);
      const all = [...new Set(here.flatMap(numbers))];
      all.forEach((n, i) => {
        const m = all[(i + 1) % all.length];
        const forms = [[`${x} no ${n}`, [n]], [`${x} not ${n}`, [n]], [`${x}, no ${n}`, [n]], ...(m === n ? [] : [[`${x} ${m} not ${n}`, [n]], [`${x}, no ${n} or ${m}`, [n, m]], [`${x} not ${m} or ${n}`, [n, m]]])];
        for (const [typed, refused] of forms) {
          const found = findItems(items, typed);
          const bad = [...onScreen(found), ...(found.doubt ? onScreen(found.doubt) : [])].filter((item) => refused.some((one) => numbers(item).includes(one)));
          // "No 10" may be the can, when nothing here by that name has a 10
          const pass = plain.list.filter((item) => (!typed.includes(`${m} not ${n}`) || numbers(item).includes(m)) && !refused.some((one) => numbers(item).includes(one)));
          report([bad.length > 0 && `shows ${bad.slice(0, 2).map(label).join(", ")}`, !found.doubt && onScreen(found).length === 0 && pass.length > 0 && `lists nothing, not even ${label(pass[0])}`, ...honest(typed, found)].filter(Boolean), typed);
        }
      });
    }
  });
  // "No choc", "no pb", "2 cs chx": a short word is read as the whole one, so it finds and leaves out the very same rows
  count("Short words", () => {
    const SHORT = { chocolate: ["choc", "choco"], "peanut butter": ["pb"], chicken: ["chx", "chix"], quarters: ["qtrs"], breast: ["brst"], frozen: ["froz", "frzn"], boneless: ["bnls"], skinless: ["sknls"], organic: ["org"], regular: ["reg"], large: ["lg"], medium: ["med"], small: ["sm"] };
    const noun = { chocolate: ["cookies", "ice cream", "snacks", "tim tam", "candy", "drinks"], "peanut butter": ["snickers", "m&ms", "violet crumble", "chocolate", "ice cream"], chicken: ["poultry", "ground", "chips"], quarters: ["chicken", "poultry"], breast: ["chicken", "ground chicken"], frozen: ["ribeye", "brisket", "strawberries", "chuck roll"], boneless: ["chicken thighs", "pork butt", "pork chop"], skinless: ["chicken thighs", "chicken breast"], organic: ["raspberries"], regular: ["eggs"], large: ["eggs", "asparagus"], medium: ["onions", "asparagus"], small: ["ham hocks", "pork"] };
    const whole = Object.entries(noun).flatMap(([word, nouns]) => nouns.flatMap((n) => [`${n} no ${word}`, `${n}, no ${word}`, `${n} not ${word}`, `${n} w/o ${word}`, `${n} without ${word} please`, `${n} except ${word}`, `${n} and eggs, no ${word}`, `${word} ${n}`, `2 cs ${word} ${n}`]));
    const kept = [...cases.KEPT, ...Object.values(JSON.parse(fs.readFileSync(path.join(site, "tools/searches.json"), "utf8"))).flat()].map(([typed]) => typed).filter((typed) => outOf(items, typed).out.length > 0);
    const page = (found) => JSON.stringify([onScreen(found).map(({ id }) => id), found.doubt ? onScreen(found.doubt).map(({ id }) => id) : [], found.without]);
    for (const typed of new Set([...whole, ...kept])) {
      for (const [word, shorts] of Object.entries(SHORT)) {
        const at = new RegExp(`\\b${word}\\b(?! ?[a-z]*(?:bar|cubes|churros))`, "i");
        if (!at.test(typed) || items.some((item) => typed.toLowerCase().includes(fullName(item).toLowerCase()) && at.test(fullName(item)))) continue;
        for (const short of shorts) {
          const now = typed.replace(at, short);
          report([page(findItems(items, now)) !== page(findItems(items, typed)) && `not the same as "${typed}"`, ...honest(now, findItems(items, now))].filter(Boolean), now);
        }
      }
    }
  });
  // Every way of refusing bones gives the same rows, and white meat is what "no dark meat" is
  count("Bones, white meat and dark meat", () => {
    const page = (found) => JSON.stringify([...onScreen(found)].map(({ id }) => id).sort());
    const same = (typed, as) => {
      const found = findItems(items, typed);
      const want = page(findItems(items, as));
      report([page(found) !== want && page(found.doubt ?? found) !== want && `not the same rows as "${as}"`, ...honest(typed, found)].filter(Boolean), typed);
    };
    const NO_BONE = [(x) => `${x} no bones`, (x) => `${x}, nothing with bones`, (x) => `${x} nothing with bones`, (x) => `${x} without bones`, (x) => `${x} bone free`, (x) => `${x} with no bones`, (x) => `${x}, don't want bones`, (x) => `${x} no bones please`, (x) => `nothing with bones, ${x}`];
    for (const x of ["chicken", "pork", "beef", "chicken thighs", "pork butt", "pork chops", "ribs"]) for (const say of NO_BONE) same(say(x), `${x} no bone`);
    const [white, dark] = [/breast|wing|drumette/i, /thigh|drumstick|\bleg|feet|gizzard|liver|whole|fryer|stewing/i];
    for (const [kind, other, never] of [["white", "dark", dark], ["dark", "white", white]]) {
      for (const say of [`${kind} meat chicken`, `chicken ${kind} meat`, `only ${kind} meat chicken`, `chicken, ${kind} meat only`, `we want ${kind} meat chicken please`, `${kind} meat`, `chicken no ${other} meat`, `chicken without ${other} meat`, `chicken, not ${other} meat`, `2 cases ${kind} meat chicken`]) {
        const found = findItems(items, say);
        const shown = [...onScreen(found), ...(found.doubt ? onScreen(found.doubt) : [])];
        const bad = shown.filter((item) => (never.test(item.name) && !/chicken breast/i.test(item.name)) || !/^(?:poultry|frozen-meals)$/.test(item.category));
        report([bad.length > 0 && `shows ${bad.slice(0, 2).map(label).join(", ")}`, shown.length === 0 && "lists nothing"].filter(Boolean), say);
      }
      same(`${kind} meat chicken, no bones`, `chicken no ${other} meat, nothing with bones`);
    }
  });
  // "Ribeye and brisket are off the list": a no after joined names is about every one of them
  count("A no after joined names", () => {
    const groups = [["ribeye", "brisket", "oxtail"], ["romaine", "iceberg", "kale"], ["cilantro", "limes", "onions"], ["snickers", "twix", "skittles"], ["bagels", "milk", "eggs"]];
    const joins = [(a, b) => `${a} and ${b}`, (a, b) => `${a} or ${b}`, (a, b) => `${a} & ${b}`, (a, b) => `${a}/${b}`, (a, b) => `${a}, ${b}`, (a, b, c) => `${a}, ${b} and ${c}`, (a, b, c) => `${a}, ${b}, ${c}`, (a, b, c) => `${a} and ${b} and ${c}`, (a, b, c) => `${a}, ${b} & ${c}`];
    for (const [a, b, c] of groups) {
      for (const join of joins) {
        for (const names of [[a, b, c]]) {
          for (const no of ["are off the list", "are a no go", "are out", "didn't sell", "are no good", "are not for us", "are out of the question", "are off the table"]) {
            for (const rest of ["", ", need garlic", ". send 2 cs butter lettuce"]) {
              const typed = `${join(...names)} ${no}${rest}`;
              const found = findItems(items, typed);
              const refused = names.slice(0, join.length).flatMap((name) => findItems(items, name).list);
              const bad = [...onScreen(found), ...(found.doubt ? onScreen(found.doubt) : [])].filter((item) => refused.includes(item));
              report([bad.length > 0 && `shows ${bad.slice(0, 2).map(label).join(", ")}`].filter(Boolean), typed);
            }
          }
        }
      }
    }
  });
  const things = ["ribeye", "brisket", "oxtail", "tripe", "romaine", "iceberg", "kale", "cilantro", "limes", "snickers", "skittles", "bagels", "milk", "eggs", "garlic", "carrots", "bananas", "tilapia", "pork belly", "chicken thighs", "cream cheese", "hot sauce", "blueberries", "ginger", "onions", "taro", "chuck roll", "shrimp", "calrose", "ketchup"];
  const alone = new Map(things.map((thing) => [thing, findItems(items, thing).list]));
  /** Every line they want has a row it has by itself, or it's named. Nothing they ruled out is anywhere, and nothing is made up. */
  const judge = (typed, yes, no, { ask = false, plain = false } = {}) => {
    const rowsOf = (thing) => alone.get(thing) ?? findItems(items, thing).list;
    const found = findItems(items, typed);
    const refused = no.flatMap(rowsOf);
    const shown = onScreen(found);
    const bad = [...shown, ...(found.doubt ? onScreen(found.doubt) : [])].filter((item) => refused.includes(item));
    // What may have it in it is a question for the office, and it says so or names the line.
    const inFood = ask === "food" && no.some((thing) => /^(?:milk|eggs|cream cheese|garlic|onions|shrimp|tilapia|ginger|limes)$/.test(thing));
    const held = (thing) => (ask === true && shown.length === 0) || (inFood && (found.unsure || (found.also ?? []).some((one) => one.includes(thing))) && rowsOf(thing).some((item) => !/^(?:fruit|vegetables|air-flown|bananas|beef|pork|poultry|seafood|philippine|frozen-veg)$/.test(item.category)));
    const missing = yes.filter((thing) => rowsOf(thing).some((item) => !refused.includes(item)) && !rowsOf(thing).some((item) => !refused.includes(item) && shown.includes(item)));
    const most = Math.max(...yes.map((thing) => rowsOf(thing).length), 3) * yes.length + 6;
    const also = found.also ?? [];
    return [
      bad.length > 0 && `shows ${bad.slice(0, 2).map(label).join(", ")}`,
      missing.length > 0 && !missing.every(held) && `doesn't list ${missing.join(", ")}`,
      yes.length > 0 && found.list.length > most && `lists ${found.list.length}`,
      yes.length > 0 && also.some((one) => !/[a-z]{3}/i.test(one.replace(/\b(?:\d+|cs|cases?|now|today|po|p\.o\.|order|asap|please|pls)\b/gi, "")) || yes.some((thing) => one.toLowerCase().includes(thing) && !held(thing))) && `"Also in your question": ${also.join(", ")}`,
      plain && found.over && "says closest",
    ].filter(Boolean);
  };
  /** Every pair that's near enough to try: each thing with six others, near and far. */
  const each = (run) => things.forEach((a, i) => (process.env.FAST ? [[1, 4, 9, 14, 20, 27][i % 6]] : [1, 4, 9, 14, 20, 27]).forEach((far) => run(a, things[(i + far) % things.length], things[(i + far * 2 + 1) % things.length])));
  // However it's said, what one part rules out isn't on the page because another part asks for it
  count("A no beats a yes", () => {
    const ways = [
      [(a, b) => `${a} or ${b} but no ${b}`, "a", "b"], [(a, b) => `${a} and ${b}, scratch ${b}`, "a", "b"], [(a, b) => `${a} and ${b}, drop the ${b}`, "a", "b"], [(a, b) => `no thanks on ${a}, ${b} please`, "b", "a"],
      [(a, b) => `not a fan of ${a}. ${b} 5 cases`, "b", "a"], [(a, b) => `we're loaded with ${a} so just the ${b}`, "b", "a", true], [(a, b) => `${a}, no lactaid`, "a", ""], [(a, b) => `${a}, no frobnitz`, "a", ""],
      [(a, b) => `we're all good on ${a} just ${b}`, "b", "a"], [(a, b) => `cancel the ${a}, double the ${b}`, "b", "a"], [(a, b) => `nix the ${a}, double the ${b}`, "b", "a"], [(a) => `${a} but not wilted`, "a", ""],
      [(a, b) => `4 cs ${a}, 2 cs ${b} -Joe`, "ab", ""], [(a, b) => `4 cs ${a}, 2 cs ${b} - Joe`, "ab", ""], [(a, b) => `4 cs ${a}, 2 cs ${b} (Joe @ Proa)`, "ab", ""], [(a, b) => `4 cs ${a}, 2 cs ${b}. Thanks! -Joe at Proa`, "ab", ""],
      [(a) => `2 cs ${a}, deliver to 123 Marine Corps Dr`, "a", ""], [(a, b) => `5 cs ${a}; hold ${b}`, "a", "b"], [(a) => `2 boxes ${a}`, "a", ""],
      [(a, b) => `hold off on ${a} til january. ${b} 4 cs now`, "b", "a"], [(a, b) => `${a} (skip), ${b}`, "b", "a"], [(a, b) => `${b}, ${a} (skip)`, "b", "a"],
      [(a, b) => `${a}, ${b} not till friday`, "a", "b"], [(a, b) => `${b} next month, ${a} now`, "a", "b"], [(a, b) => `i'm good on ${a}, just the ${b}`, "b", "a"], [(a, b) => `Hi, this is Maria from Hyatt, 3 ${a} and 2 ${b}`, "ab", ""], [(a) => `its joe at proa, need 2 ${a}`, "a", ""], [(a) => `${a} x4`, "a", ""],
      ...["cancel", "hold", "drop", "lose", "nix", "scratch"].flatMap((no) => [[(a, b) => `${no} the ${a} keep the ${b}`, "b", "a"], [(a, b) => `keep the ${b} ${no} the ${a}`, "b", "a"], [(a, b) => `${no} the ${a}, keep the ${b}`, "b", "a"], [(a, b) => `keep the ${b}, ${no} the ${a}`, "b", "a"]]),
    ];
    for (const [say, yes, no, ask] of ways) each((a, b, c) => { const it = { a, b, c }; const typed = say(a, b, c); report([...judge(typed, [...yes].map((x) => it[x]), [...no].map((x) => it[x]), { ask }), ...everyWay(typed, findItems(items, typed))], typed); });
    each((a, b) => { const typed = `${a} and ${b}, just the second one`; const shown = onScreen(findItems(items, typed)); report([shown.length > 0 && !shown.every((item) => alone.get(b).includes(item)) && "shows both together"].filter(Boolean), typed); });
  });
  // A food nobody here lists takes nothing off: it's left out, not missing, and the order is still on the page
  count("Not on the list, and the order stays", () => {
    const not = ["cucumbers", "okra", "turnips", "artichokes", "plums", "apricots", "plantain", "figs", "cranberries", "salmon", "halibut", "cod", "sardines", "catfish", "squid", "octopus", "clams", "scallops", "veal", "goat", "venison", "salami", "chorizo", "spam", "pasta", "noodles", "flour", "oatmeal", "lentils", "quinoa", "tofu", "olives", "pickles", "popcorn", "walnuts", "raisins", "bangus", "ampalaya", "cucmbers", "salmn"]
      .filter((name) => onScreen(findItems(items, name)).length === 0);
    const orders = [["iceberg", "romaine"], ["iceberg", "romaine", "tomatoes"], ["ribeye", "eggs"], ["pork belly", "garlic", "limes"], ["calrose rice", "chuck roll", "cilantro"], ["tilapia", "bananas"], ["brisket", "onions", "kale"]];
    const say = [(list, no) => `${list.map((one) => `2 cs ${one}`).join(", ")}, no ${no}`, (list, no) => `${list.slice(0, -1).join(", ")} and ${list.at(-1)}, no ${no}`, (list, no) => `no ${no}, ${list.map((one) => `2 cs ${one}`).join(", ")}`, (list, no) => `${list.map((one) => `2 cs ${one}`).join(", ")} (no ${no})`, (list, no) => `${list.map((one) => `1 cs ${one}`).join("; ")}; without ${no} please`, (list, no) => `cancel the ${no}, keep the ${list.join(" and ")}`];
    for (const no of not) for (const list of orders) for (const [i, one] of say.entries()) {
      if (process.env.FAST && (i + list.length + no.length) % 3) continue;
      const typed = one(list, no);
      const found = findItems(items, typed);
      const shown = onScreen(found);
      report([...list.filter((thing) => !findItems(items, thing).list.some((item) => shown.includes(item))).map((thing) => `doesn't list ${thing}`), found.unsure && "asks first", (![no, { cucmbers: "cucumbers", salmn: "salmon" }[no]].includes(found.without?.join()) || found.going) && `says ${found.going ?? "nothing"}, not that it left out ${no}`, (found.also ?? []).length > 0 && `also: ${found.also}`, ...everyWay(typed, found)].filter(Boolean), typed);
    }
    // Something we do list, cancelled: the others are listed, it isn't, and picking one of the others asks nothing
    for (const [no, ...list] of [["eggs", "ribeye", "romaine"], ["bananas", "tilapia", "eggs"], ["ribeye", "eggs", "garlic"], ["romaine", "brisket", "limes", "cilantro"], ["tilapia", "bananas", "iceberg"]]) for (const [cancel, keep] of [["cancel", "keep"], ["skip", "but keep"], ["no", "please keep"]]) {
      const typed = `${cancel} the ${no}, ${keep} the ${list.join(" and ")}`;
      const found = findItems(items, typed);
      const shown = [...onScreen(found), ...(found.doubt ? onScreen(found.doubt) : [])];
      const those = (thing) => findItems(items, thing).list;
      report([...(keep === "keep" ? list.filter((thing) => !those(thing).some((item) => shown.includes(item))).map((thing) => `doesn't list ${thing}`) : []), those(no).some((item) => shown.includes(item)) && `shows ${no}`, ...(keep === "keep" ? list.filter((thing) => asksForAnother(items, { id: those(thing)[0]?.id }, typed)).map((thing) => `asks about the ${thing} they picked`) : [])].filter(Boolean), typed);
    }
    // Cancelled names of two words, letter by letter: no piece of one is ever wanted, listed or missing
    for (const [no, ...list] of [["ice cream", "butter", "mangoes"], ["orange juice", "apples", "eggs"], ["potato chips", "potatoes", "eggs"], ["sour cream", "limes", "cilantro"], ["hot sauce", "rice", "garlic"]]) for (const cancel of ["cancel", "remove"]) {
      const typed = `${cancel} the ${no}, keep the ${list.join(" and ")}`;
      const pieces = new RegExp(`\\b(?:${no.replace(" ", "|")})\\b`, "i");
      for (let end = `${cancel} the ${no}`.length; end <= typed.length; end++) {
        const found = whileTyping(items, typed.slice(0, end));
        const kept = typed.slice(typed.indexOf("keep"), end);
        report([!pieces.test(kept) && [...(found.also ?? []), found.going ?? "", ...(found.lines ?? []).map((line) => line.said)].some((one) => pieces.test(one)) && "names a piece of it", found.doubt && "guesses", onScreen(found).some((item) => label(item).toLowerCase().includes(no)) && `shows ${no}`, end < typed.indexOf("keep") + 5 && onScreen(found).length > 0 && `lists ${label(onScreen(found)[0])}`].filter(Boolean), typed.slice(0, end));
      }
    }
    // What could be in it is still a question
    for (const [want, no] of [["cookies", "nuts"], ["cookies", "raisins"], ["cookies", "walnuts"], ["cookies", "oatmeal"], ["candy", "cashews"], ["ice cream", "pistachios"], ["bread", "sesame"], ["bagels", "raisins"], ["chocolate", "pecans"], ["sausage", "pork"], ["franks", "veal"], ["corned beef", "goat"], ["chips", "squid"], ["hot sauce", "vinegar"], ["caesar dressing", "anchovies"], ["mayo", "mustard"], ["juice", "cucumbers"], ["yogurt", "granola"]]) for (const typed of [`${want}, no ${no}`, `2 cs eggs, 2 cs ${want}, no ${no}`, `${want} without ${no}`]) {
      const found = findItems(items, typed);
      report([!found.unsure && !found.foods && !found.doubt && !(found.without ?? []).length && "doesn't ask"].filter(Boolean), typed);
    }
    // A slip for a food is that food
    for (const [slip, food] of [["rasins", "raisins"], ["raisens", "raisins"], ["penuts", "peanuts"], ["peenuts", "peanuts"], ["shirmp", "shrimp"], ["shrmp", "shrimp"], ["chese", "cheese"], ["chesse", "cheese"], ["wallnuts", "walnuts"], ["cashws", "cashews"], ["almnds", "almonds"], ["pecuns", "pecans"], ["pistachos", "pistachios"], ["anchovys", "anchovies"]]) for (const want of ["cookies", "candy", "sauce", "chips", "ice cream", "bread", "bagels", "chocolate"]) for (const no of ["no", ", no", "without", ", not"]) {
      const [typed, right] = [slip, food].map((name) => `${want}${no.startsWith(",") ? "" : " "}${no} ${name}`);
      const page = (typed) => { const found = findItems(items, typed); return JSON.stringify([onScreen(found).map(({ id }) => id), Boolean(found.unsure), Boolean(found.doubt), found.without ?? []]); };
      report([page(typed) !== page(right) && `not the same as "${right}"`].filter(Boolean), typed);
    }
  });
  count("Yes to this and no to that", () => {
    const say = [(a, b) => `${a}(no) ${b}(yes)`, (a, b) => `${a}: no ${b}: yes`, (a, b) => `${a} no ${b} yes`, (a, b) => `${a}: no, ${b}: yes`, (a, b) => `${b} yes ${a} no`, (a, b) => `${b}: yes, ${a}: no`, (a, b) => `${a} (no) ${b} (yes) 2 cs`, (a, b) => `${a}=no ${b}=yes`, (a, b) => `${b} y ${a} n`];
    for (const one of say) each((a, b) => { const typed = one(a, b); report(judge(typed, [b], [a]), typed); });
    for (const one of [(a, b, c) => `${a}: yes ${b}: no ${c}: yes`, (a, b, c) => `${b} no ${a} yes ${c} yes`]) each((a, b, c) => { const typed = one(a, b, c); report(judge(typed, [a, c], [b]), typed); });
  });
  count("Last time, besides, and the next sentence", () => {
    const made = (thing) => ({ ask: alone.get(thing).some((item) => !/^(?:fruit|vegetables|air-flown|bananas|beef|pork|poultry|seafood|philippine|rice)$/.test(item.category)) });
    // Only the second. What they had last time isn't what they want now.
    const second = [(a, b) => `last time ${a}, this time ${b}`, (a, b) => `last week 2 cs ${a}, this week 3 cs ${b}`, (a, b) => `${a} last time, ${b} this time`, (a, b) => `do not include ${a} with my ${b}`, (a, b) => `the customers dont like ${a}, send ${b}`, (a, b) => `nobody buys ${a}, send ${b}`, (a, b) => `2 cs ${b}. no ${a}`, (a, b) => `I need ${b}. Please leave out ${a}`, (a, b) => `${b}. skip the ${a}`,
      (a, b) => `${a}, no longer needed. 5 cs ${b}`, (a, b) => `5 cs ${b}. ${a} later`, (a, b) => `5 cs ${b}, ${a} next week`, (a, b) => `we got ${a} last week so this week only ${b}`, (a, b) => `${a} ❌ ${b} ✅`, (a, b) => `got ${a}, wanted ${b}`, (a, b) => `you sent ${a}, we ordered ${b}`, (a, b) => `yes to ${b}, no to ${a}`, (a, b) => `switch from ${a} to ${b}`, (a, b) => `send ${b}. not the ${a} one`, (a, b) => `cancel ${a}. keep ${b}`, (a, b) => `no problem if out of ${a}, 2 cs ${b} is fine`];
    // Plain orders, whatever else is said, and never "these come closest"
    for (const one of [(a) => `dont want to run out of ${a} this weekend`, (a) => `we dont have any ${a} left for the weekend`, (a) => `4 cs ${a} no subs for Tumon cafe Friday`, (a, b) => `not a huge order, just 2 cs ${a} and 1 ${b}`]) each((a, b) => { const typed = one(a, b); const found = findItems(items, typed); report([...judge(typed, one.length > 1 ? [a, b] : [a], []), found.over && !findItems(items, a).over && !findItems(items, b).over && "says these come closest"].filter(Boolean), typed); });
    each((a, b, c) => { const typed = `${a}, no ${b}, plus 2 cs ${c}`; report(judge(typed, [a, c], [b], { ask: made(a).ask || made(c).ask }), typed); });
    // What's in ketchup, or in a candy bar, is a question for the office
    for (const one of second) each((a, b) => { const typed = one(a, b); report(judge(typed, [b], [a], made(b)), typed); });
    for (const one of [(a, b, c) => `no ${a} or ${b} just ${c}`, (a, b, c) => `I need ${c}. Please leave out ${a} and ${b}`]) each((a, b, c) => { const typed = one(a, b, c); report(judge(typed, [c], [a, b], made(c)), typed); });
    // Both, and it never says one was left out
    const both = [(a, b) => `besides ${a} we also need ${b}`, (a, b) => `besides ${a} we need ${b} too`, (a, b) => `${a} if you have it, if not ${b}`, (a, b) => `${b} if no ${a}`];
    for (const one of both) each((a, b) => { const typed = one(a, b); report([...judge(typed, [a, b], []), (findItems(items, typed).without ?? []).length > 0 && "says it left something out"].filter(Boolean), typed); });
    // A brand with a flavor it doesn't come in is still that brand
    for (const [brand, flavors] of [["Skittles", ["mango", "peach", "banana"]], ["Topps", ["strawberry", "lime"]], ["Extra", ["banana", "coconut"]], ["OKF", ["cherry", "aloe"]], ["Nerds", ["lime", "peach"]], ["Franz", ["raspberry", "garlic"]], ["Lucerne", ["strawberry", "mint"]]]) for (const flavor of flavors) for (const typed of [`${brand} ${flavor}`, `2 cs ${brand} ${flavor}`, `${brand} ${flavor}, 1 cs romaine`]) {
      const shown = onScreen(findItems(items, typed)).filter(({ name }) => !/Romaine/.test(name));
      report([(shown.length === 0 || shown.some((item) => item.brand !== brand)) && `shows ${shown.filter((item) => item.brand !== brand).slice(0, 2).map(label).join(", ") || "nothing"}`].filter(Boolean), typed);
    }
  });
  // Every way round a swap is written: only the new one, never the one that goes. And a kind with one member, and two names for one thing.
  count("Swaps, all ways round", () => {
    const swaps = [(a, b) => `swap ${b} in for the ${a}`, (a, b) => `swap in ${b} for ${a}`, (a, b) => `sub in ${b} for ${a}`, (a, b) => `switch ${b} in for ${a}`, (a, b) => `substitute ${a} with ${b}`, (a, b) => `sub ${a} with ${b}`, (a, b) => `substitute ${b} for ${a}`, (a, b) => `sub ${b} for ${a}`, (a, b) => `swap ${a} for ${b}`, (a, b) => `replace ${a} with ${b}`, (a, b) => `trade ${a} for ${b}`,
      (a, b) => `not ${a} but ${b}`, (a, b) => `2 cs ${a}, scratch the ${a}, get ${b} instead`, (a, b) => `2 cs ${a}, scratch that, get ${b} instead`, (a, b) => `already have ${a}. looking for ${b}`, (a, b) => `${a} is a no this week, 3 cs ${b}`, (a, b) => `returning 2 cs ${a}, need ${b}`, (a, b) => `${a} not today, 2 cs ${b}`, (a, b) => `swap in 2 cs ${b} for the 2 cs ${a}`, (a, b) => `sub 2 cs ${a} with 3 cs ${b}`];
    for (const one of swaps) {
      each((a, b) => { for (const typed of [one(a, b), `${one(a, b)} please`]) report(judge(typed, [b], [a], { ask: "food" }), typed); });
      each((a, b, c) => { const typed = `${one(a, b)}, 1 cs ${c}`; report(judge(typed, [b, c], [a], { ask: "food" }), typed); });
      if (!/^\d|^already|^returning|^\w+ (?:is|not) /.test(one("x", "y"))) each((a, b, c) => { const typed = `1 cs ${c}, ${one(a, b)}`; report(judge(typed, [b, c], [a], { ask: "food" }), typed); });
    }
    for (const one of [(a) => `why is there no ${a}`, (a) => `how come no ${a}`, (a) => `you have no ${a}?`, (a) => `you don't have any ${a}?`]) each((a) => { const typed = one(a); report(judge(typed, [a], []), typed); });
    for (const one of [(a, b) => `86 list: ${a}, ${b}`, (a, b) => `86 list: gizmos, ${a}, ${b}`, (a, b) => `don't swap ${a} for ${b}`]) each((a, b) => { const typed = one(a, b); report([onScreen(findItems(items, typed)).length > 0 && "lists something"].filter(Boolean), typed); });
  });
  count("Two names, one thing, by hand", () => {
    for (const [a, b] of [["shrimp", "prawns"], ["eggs", "chada"], ["shoyu", "soy sauce"], ["green onions", "scallions"], ["cilantro", "coriander"], ["oxtail", "ox tail"], ["spare ribs", "spareribs"], ["ribeye", "rib eye"], ["ground beef", "hamburger meat"]]) for (const [x, y] of [[a, b], [b, a]]) for (const typed of [`no ${x}, just ${y}`, `no ${x} just ${y} please`, `no ${x}, only ${y}`, `no ${x}. just 2 cs ${y}`]) {
      const found = findItems(items, typed);
      report([onScreen(found).length > 0 && `shows ${label(onScreen(found)[0])}`, (found.without ?? []).length > 0 && "says it left something out"].filter(Boolean), typed);
    }
    for (const [a, b] of [["beef", "ground beef"], ["lettuce", "romaine"], ["onions", "red onions"], ["pork", "pork belly"], ["cheese", "cheddar"], ["ribs", "short ribs"], ["candy", "skittles"], ["chicken", "chicken wings"], ["potatoes", "russet potatoes"]]) for (const typed of [`no ${a}, just ${b}`, `no ${a}, only ${b} please`, `no ${a}, just 2 cs ${b}`, `2 cs garlic, no ${a}, just ${b}`]) {
      const [found, alone] = [findItems(items, typed), onScreen(findItems(items, b))];
      const shown = onScreen(found).filter(({ name }) => !/^Garlic/.test(name));
      report([(shown.length === 0 || shown.some((item) => !alone.includes(item))) && `not just ${b}`, (found.without ?? []).length > 0 && "says it left something out"].filter(Boolean), typed);
    }
  });
  // Said once, in front of the list or after it, and it's about every line
  count("Only one kind, on every line", () => {
    const prints = {
      frozen: [/\bfrozen\b|\biqf\b/i, /\bchill(?:ed)?\b/i, ["mango", "strawberries", "peas", "ribeye", "brisket", "chuck roll", "tilapia", "corn"]], chilled: [/\bchill(?:ed)?\b/i, /\bfrozen\b|\biqf\b/i, ["ribeye", "brisket", "chuck roll", "top round", "flank steak"]],
      fresh: [/./, /\bfrozen\b|\biqf\b/i, ["mango", "strawberries", "peas", "corn", "carrots", "broccoli"]], boneless: [/\bboneless\b/i, /bone[- ]in/i, ["pork butt", "chicken thighs", "chicken breast", "pork loin"]], "bone-in": [/bone[- ]in/i, /\bboneless\b/i, ["pork butt", "chicken thighs"]],
      US: [/\bU\.?S\.?(?![a-z])/, /\bNZ\b/, ["chuck roll", "flank steak", "ground beef", "oxtail", "stew meat"]], NZ: [/\bNZ\b/, /\bU\.?S\.?(?![a-z])/, ["chuck roll", "flank steak", "stew meat"]],
    };
    const brands = { Lucerne: ["ice cream", "cheese", "cream cheese"], Franz: ["bread", "bagels"], "Mity Fresh": ["carrots", "broccoli", "corn", "peas"], "Mars Masterfoods": ["ketchup", "mustard", "mayo"], "Fedilani": ["shrimp", "black tiger shrimp"], OKF: ["coffee", "melon drink"], Tyson: ["chicken", "wings"] };
    const ways = (kind, list) => [`${kind} only: ${list.join(", ")}`, `${kind} only ${list.join(", ")}`, `only ${kind}: ${list.join(", ")}`, `only ${kind} ${list.slice(0, -1).join(", ")} and ${list.at(-1)}`, `${list.join(", ")}, ${kind} only`, `${list.join(", ")} - ${kind} only`, `${list.join(", ")} (${kind} only)`, `${list.join(", ")}. ${kind} only`, `${list.join(", ")}, all ${kind}`, `2 cs ${list.join(", 2 cs ")}, only ${kind}`];
    for (const [kind, [, other, lines]] of Object.entries(prints)) for (let i = 0; i < lines.length; i += 1) for (const long of [2, 3]) {
      const list = [...new Set([0, 1, 2].slice(0, long).map((k) => lines[(i + k) % lines.length]))];
      for (const typed of ways(kind, list)) {
        const found = findItems(items, typed);
        const isOff = (item) => other.test(label(item)) || (kind === "frozen" && /^(?:fruit|vegetables|air-flown|bananas)$/.test(item.category)) || (kind === "fresh" && item.category === "frozen-veg");
        const bad = [...onScreen(found), ...(found.doubt ? onScreen(found.doubt) : [])].filter(isOff);
        const missing = list.filter((thing) => { const it = findItems(items, `${kind} ${thing}`).list.filter((item) => prints[kind][0].test(label(item)) && !isOff(item)); return it.length > 0 && !it.some((item) => onScreen(found).includes(item)); });
        report([bad.length > 0 && `shows ${bad.slice(0, 2).map(label).join(", ")}`, missing.length > 0 && `doesn't list ${missing.join(", ")}`, ...everyWay(typed, found)].filter(Boolean), typed);
      }
    }
    for (const [brand, list] of Object.entries(brands)) for (const typed of ways(brand, list)) {
      const found = findItems(items, typed);
      const bad = [...onScreen(found), ...(found.doubt ? onScreen(found.doubt) : [])].filter((item) => item.brand !== brand);
      report([bad.length > 0 && `shows ${label(bad[0])}`, onScreen(found).length === 0 && "shows nothing"].filter(Boolean), typed);
    }
    // Eggs and rice have no bone to say either way, so they stay
    for (const [said, off] of [["boneless", /\bboneless\b/i], ["bone-in", /\bbone[- ]in\b/i]]) for (const cut of ["pork butt", "chicken thighs", "chicken breast"]) for (const other of ["eggs", "rice", "romaine", "ketchup"]) {
      for (const [typed, no] of [[`no ${said}: ${other}, ${cut}`, true], [`${other}, ${cut}, no ${said}`, true], [`${cut}, ${other}, no ${said}`, true], [`${said} only: ${other}, ${cut}`, false], [`${cut}, ${other}, ${said} only`, false]]) {
        const found = findItems(items, typed);
        const bad = onScreen(found).filter((item) => (no ? off.test(label(item)) : /\bboneless\b|\bbone[- ]in\b/i.test(label(item)) && !off.test(label(item))));
        report([bad.length > 0 && `shows ${label(bad[0])}`, !findItems(items, other).list.some((item) => onScreen(found).includes(item)) && `doesn't list ${other}`].filter(Boolean), typed);
      }
    }
    // "No pork: ribs, ground, belly": the pork is off every line, and the rest of each is shown
    const made = { pork: /pork|\bham\b|bacon/i, beef: /\bbeef\b/i, chicken: /chicken|party wings|drumette|thigh/i };
    for (const [no, is] of Object.entries(made)) for (const list of [["ribs", "ground", "belly"], ["ribs", "ground"], ["ground", "thighs", "ribs"], ["feet", "ground meat", "liver"]]) for (const typed of [`no ${no}: ${list.join(", ")}`, `no ${no}, ${list.join(", ")}`, `no ${no} ${list.join(", ")}`, `${list.join(", ")}, no ${no}`]) {
      const found = findItems(items, typed);
      const bad = [...onScreen(found), ...(found.doubt ? onScreen(found.doubt) : [])].filter((item) => is.test(item.name) || (item.category === no && no !== "chicken"));
      const missing = list.filter((thing) => { const it = findItems(items, thing).list.filter((item) => !is.test(item.name) && item.category !== no); return it.length > 0 && !it.some((item) => onScreen(found).includes(item)); });
      report([bad.length > 0 && `shows ${label(bad[0])}`, !/^no [a-z]+,? [a-z]/.test(typed) && missing.length > 0 && `doesn't list ${missing.join(", ")}`].filter(Boolean), typed);
    }
  });
  count("Ordinary orders", () => {
    const ways = [
      [(a, b) => `Mosa's - 4 cs ${a}, 2 cs ${b}`, "ab"], [(a, b) => `P.O. 4471 - 12 bx ${a}, 6 bx ${b}`, "ab"], [(a) => `${a} qty 12`, "a"], [(a) => `${a} qty: 12`, "a"], [(a) => `${a} quantity 4`, "a"], [(a) => `${a} ea 5`, "a"], [(a) => `${a} x5`, "a"],
      [(a, b) => `${a} 10 ${b} 6`, "ab"], [(a) => `PO#4471 ${a} 10`, "a"], [(a, b) => `${a} qty 5, ${b} qty 6`, "ab"], [(a, b) => `${a} w/o ${b}`, "a", "b", true], [(a, b) => `5 cs ${a} (NOT ${b})`, "a", "b", "food"], [(a, b, c) => `2 cs ${a}, no ${b}, and 2 cs ${c}`, "ac", "b", "food"],
      [(a) => `Hey, could you guys send over a couple cases of ${a} to our restaurant tomorrow morning?`, "a"], [(a) => `${a} or frobnitz`, "a"], [(a) => `can you drop 5 cases ${a} tomorrow`, "a"], [(a) => `no ${a} left, send 4`, "a"], [(a) => `no ${a} on the shelf, need 3 cases`, "a"],
      [(a, b) => `2 cs ${a}, 1 cs ${b} for our new place in Tumon. Opening Jan 15. Thanks! - Ben`, "ab"], [(a) => `We don't have a wholesale account yet, need 5 cs ${a}`, "a"],
      [(a) => `${a} 2 cs asap po 5521`, "a"], [(a) => `${a} 2 cs PO# 5521`, "a"], [(a) => `invoice 4471 ${a} 2 cs`, "a"], [(a) => `order #5521: ${a} 2 cs`, "a"], [(a) => `${a} 2 cs account number 20031`, "a"], [(a) => `acct 20031 ${a} 2 cs`, "a"], [(a, b) => `P.O. 881 ${a}, ${b} 3 cs`, "ab"], [(a, b) => `${a} 2 cs, ${b} 1 cs, invoice # 8812`, "ab"],
    ];
    for (const [say, yes, no = "", ask] of ways) each((a, b, c) => { const it = { a, b, c }; const typed = say(a, b, c); report([...judge(typed, [...yes].map((x) => it[x]), [...no].map((x) => it[x]), { ask }), ...everyWay(typed, findItems(items, typed))], typed); });
    for (const say of [(a) => `u got ${a}`, (a) => `do yall have ${a}`, (a) => `can u send ${a}`]) for (const a of things) report(judge(say(a), [a], [], { plain: true }), say(a));
  });
  // "Onion red 3 onion yellow 2 garlic 1": three things with nothing but how many between them
  count("Three things, how many after each", () => {
    const names = [...things, "onion red", "onion yellow", "lettuce romaine", "potato russet", "cabbage green", "beef brisket", "maitake", "shiitake mushrooms", "pork spareribs", "red cabbage", "thai basil", "napa cabbage", "yellow onions", "green onions", "spinach", "celery", "salmon", "broccoli", "avocado", "limes"];
    for (let i = 0; i < 240; i += 1) {
      const three = [0, 1, 2].map((k) => names[(i * 7 + k * (11 + (i % 5) * 6) + k) % names.length]);
      if (new Set(three).size < 3) continue;
      const typed = three.map((name, k) => [`${name} ${k + 1}`, `${name} x${k + 2}`, `${name} qty ${k + 1}`, `${name} ${k + 2} cs`][i % 4]).join(" ");
      const found = findItems(items, typed);
      const lost = three.filter((name) => {
        const by = findItems(items, name);
        const own = by.list.length > 0 ? by.list : by.near.flatMap(({ list }) => list);
        return !own.some((item) => onScreen(found).includes(item)) && !found.also?.some((one) => one.toLowerCase().includes(name));
      });
      report([lost.length > 0 && `loses ${lost.join(", ")}`, ...everyWay(typed, found)].filter(Boolean), typed);
    }
  });
  // How many, said after it: the same items as without it, wherever it stands
  count("How many, after the item", () => {
    const things = ["black tiger 13/15", "top round chilled", "flank steak", "calrose 50 lb", "romaine", "eggs", "oxtail", "shrimp 16/20", "chicken thighs", "limes", "snickers", "cream cheese 8 oz", "ground beef 80%", "whole milk", "tomato 5x5", "OKF sparkling peach", "pork belly", "russet potatoes 70 ct"];
    const alone = new Map(things.map((thing) => [thing, findItems(items, thing).list]));
    things.forEach((a, i) => {
      const b = things[(i + 5) % things.length];
      for (const many of ["x4", "x 4", "qty 4", "quantity 4", "4 ea"]) {
        for (const [typed, ...want] of [[`${a} ${many}`, a], [`${a} ${many}, ${b} ${many}`, a, b], [`${b} for friday, ${a} ${many}`, b, a], [`need ${a} ${many} please`, a], [`${a} ${many}\n${b} ${many}`, a, b]]) {
          const found = findItems(items, typed);
          const shown = onScreen(found);
          const missing = want.filter((name) => !alone.get(name).every((item) => shown.includes(item)));
          const more = found.list.filter((item) => !want.some((name) => alone.get(name).includes(item)));
          report([missing.length > 0 && `doesn't list ${missing.join(", ")}`, more.length > 0 && `lists ${label(more[0])}`, ...everyWay(typed, found)].filter(Boolean), typed);
        }
      }
    });
  });
  // One flavor off a brand: nothing that names it, and every other one whose name says what it is
  count("A brand without one flavor", () => {
    const flavors = "almond apple blueberry calamansi cappuccino cherry chives cinnamon garlic ginger grape guava habanero jamocha kiwi lemon lime mala mango melon mint mustard neapolitan orange peach peppermint pineapple pomegranate raspberry sour spearmint strawberry strawberries tropical truffle vanilla vinegar wasabi watermelon yuzu".split(" ");
    /** Nothing else of theirs says what flavor it is, so these ask. */
    const asks = /^(?:Topps, no raspberry|Eclipse, no mint|Mike & Ike, no cinnamon|PRIME, no orange)$/;
    for (const brand of new Set(items.map((item) => item.brand).filter(Boolean))) {
      const theirs = items.filter((item) => item.brand === brand);
      for (const flavor of flavors) {
        const says = new RegExp(`\\b${flavor}`, "i");
        if (theirs.length < 3 || !theirs.some(({ name }) => says.test(name)) || theirs.every(({ name }) => says.test(name))) continue;
        for (const typed of [`${brand}, no ${flavor}`, `${brand} except ${flavor}`]) {
          const found = findItems(items, typed);
          const shown = onScreen(found);
          const bad = [...shown, ...(found.doubt ? onScreen(found.doubt) : [])].filter((item) => says.test(item.name));
          const others = shown.filter((item) => item.brand !== brand);
          report([bad.length > 0 && `shows ${label(bad[0])}`, others.length > 0 && `shows ${label(others[0])}`, shown.length === 0 && !asks.test(`${brand}, no ${flavor}`) && "shows nothing"].filter(Boolean), typed);
        }
      }
    }
  });
  // Two words that are in only one name here find it, by themselves and as a line of an order
  count("A short name only one item has", () => {
    const runs = new Map();
    for (const item of items) {
      const words = item.name.toLowerCase().replace(/[()]/g, " ").split(/\s+/);
      for (let i = 0; i + 2 <= words.length; i += 1) {
        const two = words.slice(i, i + 2);
        if (two.every((word) => /^[a-z][a-z.'’-]{2,}$/.test(word) && !/^(?:and|with|the|for|out|drop)$/.test(word))) runs.set(two.join(" "), new Set([...(runs.get(two.join(" ")) ?? []), item]));
      }
    }
    /** Cut out of the middle of a name, these read as something else or say only how it comes. */
    const other = /^(?:non driscolls|pepper hot|duds candy|fruit lime|orange fruit|seedless u\.s\.|select chilled|reduced fat)$/;
    [...runs].filter(([said, found]) => found.size === 1 && !other.test(said)).forEach(([said, [item]], i) => {
      const typed = [said, `2 cs ${said}`, `4 cs eggs, 2 cs ${said}`, `4 cs eggs + 2 cs ${said}`][i % 4];
      report([!onScreen(findItems(items, typed)).includes(item) && `doesn't find ${label(item)}`].filter(Boolean), typed);
    });
  });
  // The no after the name, one item of an order, and who's asking: what they do want is listed, and what they don't never is
  count("A no after the name", () => {
    const things = ["ribeye", "brisket", "oxtail", "romaine", "iceberg", "kale", "cilantro", "limes", "snickers", "skittles", "bagels", "milk", "eggs", "garlic", "carrots", "bananas", "tilapia", "pork belly", "chicken thighs", "cream cheese", "hot sauce", "blueberries", "ginger", "onions"];
    const says = [
      [(a, b) => `${a} is the one I don't want. ${b} please.`, "a", "b"], [(a, b) => `${a} I don't need. ${b} please`, "a", "b"], [(a, b) => `${a} isn't what I want. ${b} please`, "a", "b"],
      [(a, b) => `${a} and ${b} are off the list. What else do you have?`, "ab", ""], [(a, b, c) => `${a} and ${b} are a no go, send 2 cs ${c}`, "ab", "c"], [(a, b, c) => `${a} & ${b} didn't sell, ${c} please`, "ab", "c"],
      [(a, b, c) => `${a}, ${b} and ${c} are out`, "abc", ""], [(a, b) => `${a} and ${b} are sold out here, send 2 cs`, "", "ab"],
      [(a, b, c) => `${a} (skip), ${b}, ${c}`, "a", "bc"], [(a, b, c) => `${b}, ${a} (skip), ${c}`, "a", "bc"], [(a, b, c) => `${a} or ${b} but not ${c}`, "c", "ab"], [(a, b, c) => `${a} + ${b} - ${c}`, "c", "ab"],
      [(a, b) => `2 cs ${a}, 1 cs ${b} for our new place in Tumon. Opening Jan 15. Thanks! - Ben`, "", "ab"], [(a) => `We don't have a wholesale account yet, need 5 cs ${a}`, "", "a"], [(a) => `u got ${a}`, "", "a"], [(a) => `do yall have ${a}`, "", "a"], [(a) => `can u send ${a}`, "", "a"], [(a) => `make that 2 cs ${a} only`, "", "a"], [(a, b, c) => `2 cs ${a}, do not include ${b} or ${c}`, "bc", ""], [(a, b, c) => `${a} and ${b} didn't sell, ${c} too please`, "abc", ""],
    ];
    const alone = new Map(things.map((thing) => [thing, findItems(items, thing).list]));
    things.forEach((a, i) => {
      for (const far of [1, 5, 11]) {
        const it = { a, b: things[(i + far) % things.length], c: things[(i + far * 2 + 1) % things.length] };
        for (const [say, no, yes] of says) {
          const typed = say(it.a, it.b, it.c);
          const found = findItems(items, typed);
          const shown = onScreen(found);
          const refused = [...no].flatMap((x) => alone.get(it[x]));
          const bad = [...shown, ...(found.doubt ? onScreen(found.doubt) : [])].filter((item) => refused.includes(item));
          const missing = [...yes].filter((x) => !alone.get(it[x]).filter((item) => !refused.includes(item)).some((item) => shown.includes(item)))
            // "Snickers or skittles but not milk": nothing says there's no milk in a Snickers, on either side of the no. They ask.
            .filter((x) => !/not|-|no go/.test(say("", "", "")) || onScreen(findItems(items, `${it[x]}, ${[...no].map((y) => `no ${it[y]}`).join(", ")}`)).length > 0);
          report([bad.length > 0 && `shows ${bad.slice(0, 2).map(label).join(", ")}`, missing.length > 0 && `doesn't list ${missing.map((x) => it[x]).join(", ")}`, missing.length > 0 && found.also?.length > 0 && `"Also in your question": ${found.also.join(", ")}`, yes === "a" && found.over && "says closest"].filter(Boolean), typed);
        }
      }
    });
    for (const place of ["Saipan", "Rota", "Tinian", "Palau", "Chuuk", "Pohnpei"]) {
      const { request } = findItems(items, `do u deliver to ${place}`);
      report([!request.topic?.title.includes(place) && "isn't about there", /17 delivery|Guam/i.test(request.topic?.answer ?? "") && "answers for Guam"].filter(Boolean), `do u deliver to ${place}`);
    }
  });
  // Sixty names in a row never stop the page
  count("When it goes on and on", () => {
    const names = ["egg", "ribeye", "milk", "kale", "brisket", "lime", "corn"];
    for (const join of [" and ", ", ", " & ", "/", " ", " or ", " n "]) for (const end of ["", " are", " I don't", " are off the list", " too"]) {
      const typed = Array.from({ length: 60 }, (_, i) => names[i % 7]).join(join) + end;
      const from = process.cpuUsage().user;
      const found = findItems(items, typed);
      const took = (process.cpuUsage().user - from) / 1e6;
      report([took > 5 && `takes ${took.toFixed(1)} s`, end.includes("off") && onScreen(found).length > 0 && "lists what's off the list"].filter(Boolean), `${typed.slice(0, 30)}…${end}`);
    }
  });
  // A search that breaks inside still answers: their words, nothing listed, and "Ask us"
  count("When the search itself breaks", () => {
    const broken = new Proxy(items, { get() { throw new Error("on purpose"); } });
    for (const typed of ["eggs", "2 cs romaine, no iceberg", "can you tell me if the bakery department is open or if we can pick up butter"]) {
      const found = findItems(broken, typed);
      report([found.request.raw !== typed && "loses their words", (!found.unsure || found.list.length + found.near.length > 0) && "isn't an Ask"].filter(Boolean), typed);
    }
  });
  // "Fruit platter: melon, pineapple": each food after the heading has the rows it has by itself, and the heading isn't one
  count("A heading before the order", () => {
    const ids = (list) => JSON.stringify(list.map(({ id }) => id));
    const foods = { "Fruit platter": ["watermelon", "honeydew", "cantaloupe", "pineapple", "strawberries"], "Looking for fruit platter items": ["mango", "papaya", "kiwi", "limes", "blueberries"], "Cheese platter": ["cheddar", "monterey jack", "mozzarella", "grapes", "honeydew"], "Produce list": ["romaine", "tomatoes", "onions", "garlic", "carrots"], "Seafood order": ["mahi", "tilapia", "shrimp", "lobster tail", "oysters"], "Meat order": ["ribeye", "brisket", "pork belly", "chicken thighs", "oxtail"], "Veggie tray": ["broccoli", "cauliflower", "carrots", "celery", "zucchini"], "Taco bar": ["ground beef", "cilantro", "limes", "onions", "jalapeno"], "For chili": ["ground beef", "garlic", "onions", "tomatoes", "bell peppers"], "Weekly order": ["eggs", "yogurt", "milk", "rice", "ice cream"], "Birthday party": ["ice cream", "chips", "juice", "candy", "cookies"], "Platter of": ["watermelon", "honeydew", "cantaloupe", "pineapple", "grapes"] };
    for (const [heading, order] of Object.entries(foods)) {
      for (const typed of [`${heading}${heading.endsWith(" of") ? "" : ":"} ${order.join(", ")}`, `${heading.toLowerCase()}${heading.endsWith(" of") ? "" : ":"} ${order.slice(0, 4).join(", ")} and ${order[4]}`]) {
        const found = findItems(items, typed);
        const lines = found.lines ?? [];
        const missing = order.filter((food) => {
          const alone = findItems(items, food);
          return onScreen(alone).length > 0 && !lines.some((line) => line.said.toLowerCase() === food && ids(line.list) === ids(alone.list));
        });
        report([found.doubt && "needs the button", missing.length > 0 && `not as alone: ${missing.join(", ")}`, lines.some(({ said }) => /platter|list|order|tray|bar|party|chili/i.test(said)) && "the heading is a line"].filter(Boolean), typed);
      }
    }
  });
  // "Not the frozen kind", "no bone-in", "I don't want chilled": one that says so itself is never shown
  count("How it comes, refused", () => {
    const FROZEN = ({ name, category }) => /\bfrozen\b|\biqf\b/i.test(name) || /^(?:frozen-veg|frozen-meals|ice-cream)$/.test(category);
    const says = (word) => ({ name }) => new RegExp(`\\b${word}\\b`, "i").test(name);
    const states = { frozen: FROZEN, fresh: (item) => /^(?:vegetables|fruit|air-flown|bananas|flowers|philippine)$/.test(item.category) || says("fresh")(item), chilled: says("chill(?:ed)?"), "bone-in": says("bone[- ]in"), boneless: says("boneless"), "skin-on": says("skin[- ]on"), skinless: says("skinless") };
    const says_no = [(x, s) => `${x}, not the ${s} kind`, (x, s) => `${x} not ${s}`, (x, s) => `${x}, no ${s}`, (x, s) => `${x} no ${s} ones`, (x, s) => `${x} but not the ${s} one`, (x, s) => `${x}, don't want ${s}`, (x, s) => `any ${x} except ${s}?`, (x, s) => `${x} not the ${s} type please`, (x, s) => `maybe ${x} or eggs, not the ${s} kind`, (x, s) => `2 cs ${x}, 1 cs rice, no ${s}`];
    for (const x of ["ribeye", "brisket", "chuck roll", "short loin", "top round", "flank steak", "striploin", "chicken thighs", "chicken breast", "pork butt", "pork chops", "pork loin", "strawberries", "mango", "pineapple", "corn", "peas", "tuna", "shrimp", "wings"]) {
      for (const [state, is] of Object.entries(states)) for (const say of says_no) {
        const typed = say(x, state);
        const found = findItems(items, typed);
        const bad = [...onScreen(found), ...(found.doubt ? onScreen(found.doubt) : [])].filter((item) => is(item) && !/rice/i.test(item.name));
        report([bad.length > 0 && `shows ${bad.slice(0, 2).map(label).join(", ")}`, ...honest(typed, found)].filter(Boolean), typed);
      }
    }
  });
  // "2 romaine 1 iceberg 1 cilantro 30ct": two to five things with only a number between them, each on its own line
  count("Only a number between", () => {
    const things = ["romaine", "iceberg", "cilantro 30ct", "eggs", "garlic", "yellow onions", "ribeye", "brisket", "pork belly", "chicken thighs", "oxtail", "bananas", "limes", "lemons 115ct", "skittles", "ground beef", "wheat bread", "shrimp 16/20", "russet potatoes", "carrots", "ginger", "hot sauce", "tilapia", "spinach", "cream cheese"];
    for (let i = 0; i < 400; i += 1) {
      const some = Array.from({ length: 2 + (i % 4) }, (_, k) => things[(i * 7 + k * (3 + (i % 5))) % things.length]);
      if (new Set(some).size < some.length) continue;
      const typed = `${["", "", "need ", "hi can i get "][i % 4]}${some.map((thing, k) => `${1 + ((i + k) % 9)}${i % 5 === 4 ? "x" : ""} ${thing}`).join(" ")}`;
      const found = findItems(items, typed);
      const shown = onScreen(found);
      const lost = some.filter((thing) => !onScreen(findItems(items, thing)).some((item) => shown.includes(item)));
      report([lost.length > 0 && `lost ${lost.join(" + ")}`, found.lines?.length !== some.length && `${found.lines?.length ?? 0} lines`, ...rules(typed, askSource(typed))].filter(Boolean), typed);
    }
  });
  // "Fruit except X and Y", for every product
  count("All of it except", () => {
    items.forEach((item, i) => {
      const noun = NOUNS[item.category] ?? "snacks";
      const other = items.filter(({ category }) => category === item.category);
      const [a, b] = [item, other[(other.indexOf(item) + 1) % other.length]].map(fullName);
      for (const typed of [`${noun} except ${a} and ${b}`, `${noun} except ${b}, ${a}`, `${noun}, no ${a} or ${b}`, `${noun} but not ${b} or ${a} please`].filter((_, k) => k % 2 === i % 2)) {
        const found = findItems(items, typed);
        const bad = [...onScreen(found), ...(found.doubt ? onScreen(found.doubt) : [])].filter((one) => [a, b].includes(fullName(one)));
        report([bad.length > 0 && `shows ${bad.slice(0, 2).map(label).join(", ")}`].filter(Boolean), typed);
      }
    });
  });
  // Manners never change the answer
  count("With a please", () => {
    const all = [...KEPT, ...Object.values(JSON.parse(fs.readFileSync(path.join(site, "tools/searches.json"), "utf8"))).flat()].map(([typed]) => typed);
    for (const typed of new Set(all.filter((one) => outOf(items, one).out.length > 0))) {
      const same = ({ doubt, ...found }) => JSON.stringify([onScreen(found).map(({ id }) => id), doubt ? onScreen(doubt).map(({ id }) => id) : []]);
      let plain;
      // Read once, on the first turn that needs it: a sample skips most of them.
      const before = () => (isTurn() ? (plain ??= same(findItems(items, typed))) : "");
      for (const word of ["please", "thanks", "tnx", "hi"]) for (const now of [`${typed} ${word}`, `${word} ${typed}`]) report([same(findItems(items, now)) !== before() && "changes what's listed"].filter(Boolean), now);
    }
  });
  // Two to six things, written the way orders are written. Every one of them is on the page, or named under "Also in your question".
  count("Orders of a few things", () => {
    let seed = 20261227;
    const pick = (list) => list[(seed = (seed * 48271) % 2147483647) % list.length];
    const casual = "eggs|romaine|iceberg|50lb calrose rice|calrose rice|garlic|yellow onions|red onions|russet potatoes|carrots|celery|broccoli|cilantro|limes|lemons|bananas|pineapple|watermelon|mangoes|strawberries|blueberries|avocados|pork belly|pork butt|pork butt pancit cut|spareribs|ribeye|striploin|brisket|ground beef|oxtail|short ribs|chicken wings|chicken thighs|drumsticks|leg quarters|chicken feet|duck|turkey tails|shrimp|16/20 shrimp|tilapia|mahi|lobster tail|crab|galunggong|Tim Tams|Nutella|Skittles|Snickers|M&M's|Twix|Starburst|PRIME|C2O coconut water|OKF|Mentos|King's Hawaiian rolls|bagels|wheat bread|whipping cream|cream cheese|cheddar|milk|oat milk|yogurt|hot sauce|ranch dressing|soy sauce|mayonnaise|Orion Turtle Chips|gum|ice cream|orange juice|waffles|chicken nuggets|habanero|kabocha|eggplant|mushrooms|spinach|cabbage|ginger".split("|");
    const hello = ["", "", "", "Hafa adai, need ", "hi, can i get ", "Hi we need ", "Good morning! Please send ", "Just checking if you have ", "need ", "Order for Friday: ", "hello po, order lang ", "do you have ", "Please quote me ", "can you do "];
    const bye = ["", "", "", " please", " thanks", ". Thanks!", " for friday", "?", ". Deliver to Tumon please", " asap"];
    const amount = [(n) => `${n} cases `, (n) => `${n} cs `, (n) => `${n} `, () => "", () => "", (n) => `${n} bags `, (n) => `${n} boxes of `, () => "a case of ", (n) => `${n * 10} lb `, (n) => `${n}x `];
    for (let i = 0; i < Number(process.env.ORDERS ?? 2000); i += 1) {
      const things = [...new Set(Array.from({ length: 2 + (i % 5) }, () => (i % 3 ? pick(casual) : pick(items.filter(({ brand, name }) => !/[,&/()]/.test(brand + name)).map(fullName)))))];
      const counted = pick([true, true, false]);
      const mixed = [", ", "\n", "; ", " and ", " + ", ",", " & "];
      const one = pick([", ", ", ", "\n", "\n", "", " and ", ";"]);
      const typed = pick(hello) + things.map((thing, k) => `${k === 0 ? "" : k === things.length - 1 && one === ", " ? pick([", ", ", and ", " and "]) : one || pick(mixed)}${counted ? pick(amount.slice(0, 2))(1 + (i % 9)) : pick(amount)(1 + (i % 9))}${thing}`).join("") + pick(bye);
      const found = findItems(items, typed);
      const shown = onScreen(found);
      const lost = things.filter((thing) => !onScreen(findItems(items, thing)).some((item) => shown.includes(item)) && !(found.also ?? []).join(" ").toLowerCase().includes(thing.toLowerCase()));
      report([lost.length > 0 && `${found.doubt ? "HELD, " : found.unsure ? "UNSURE, " : ""}lost ${lost.join(" + ")}`].filter(Boolean), JSON.stringify(typed));
    }
  });
  // Every way of saying no that we know of, beside something they do want: neither the page nor the button may show it
  count("Through the button", () => {
    const [, list] = fs.readFileSync(path.join(site, "../../../scripts/plain-check.mjs"), "utf8").match(/const NOT_PLAIN = (\[[\s\S]*?\n\]);/);
    for (const said of JSON.parse(list.replace(/,\s*\]$/, "]"))) {
      // "Shrimp, no 6 or 12 pack" is still shrimp
      if (/\d/.test(said)) continue;
      for (const [word, name, want] of [["romaine", /Romaine/, "2 cs eggs"], ["shrimp", /Shrimp/, "3 cases bananas"], ["Skittles", /Skittles/, "iceberg only"]]) {
        const no = said.replaceAll("X", word);
        for (const typed of [`${want}. ${no}`, `${no}, ${want}`]) {
          const found = findItems(items, typed);
          const bad = [...onScreen(found), ...(found.doubt ? onScreen(found.doubt) : [])].filter((item) => name.test(label(item)));
          report([bad.length > 0 && `${found.doubt ? "the button" : "the page"} shows ${bad.slice(0, 2).map(label).join(", ")}`].filter(Boolean), typed);
        }
      }
    }
  });
  // A pasted order of 1,200 characters and more, whose last words are the ones that matter, and every shelf's first item
  count("Long orders", () => {
    const firsts = [...new Map(items.map((item) => [item.category, item])).values()];
    const lines = items.filter((_, i) => i % 17 === 0).map((item, i) => `${(i % 9) + 1} cases ${fullName(item)}`);
    for (const [join, end] of [[", ", "No substitutions."], ["\n", "Call me before you load it."], [" and ", "and no peanuts anywhere."]]) {
      const typed = `${lines.join(join)}${join}${end}`;
      report([...(typed.length < 1200 ? [`only ${typed.length} characters`] : []), ...everyWay(typed, findItems(items, typed))], typed.slice(0, 60));
    }
    for (const item of firsts) for (const typed of [`no ${fullName(item)}, just eggs`, `Actually no ${fullName(item)}. Do you have eggs?`]) {
      const found = findItems(items, typed);
      report([found.list.includes(item) && item.name !== "Eggs" && "shows what they ruled out", ...rules(typed, askItem(item, typed), item)].filter(Boolean), typed);
    }
  });
  count("The cutting form", () => {
    // From the sheet, the question goes along as it stands now
    const { cut } = askItem(items.find(({ name }) => /Ribeye/.test(name)), "2 cases rib-eye for Friday");
    for (const [draft, typed, box] of [["Change to 3 cases for Monday & no Friday?\n#2 only", "Change to 3 cases for Monday & no Friday?\n#2 only", true], ["", "", true], [undefined, "", false]]) {
      const params = new URL(withDraft(cut, draft), "https://x").searchParams;
      const { order } = startCut(params, BLANK);
      report([order.typed !== typed && `says ${order.typed}`, !/Ribeye/.test(order.item) && `starts with ${order.item}`, params.has("for") !== box && "wrong box"].filter(Boolean), `the draft ${JSON.stringify(draft)}`);
    }
    for (const [what, link, kind, picked, says, question] of CUTS) {
      const problems = [];
      let order = BLANK;
      if (link) {
        const found = findItems(items, link.typed);
        const to = link.item ? askItem(items.find((one) => link.item.test(label(one))), link.typed).cut : (found.cut?.find(({ name }) => name === link.name) ?? found.cut?.[0])?.to;
        const start = to && startCut(new URL(to, "https://x").searchParams, BLANK);
        if (start?.kind !== kind) problems.push(`opens ${to}`);
        order = start?.order ?? BLANK;
      }
      const ask = askCut(kind, { ...order, ...picked });
      const said = rows(ask).replaceAll("\n", " / ");
      if (said !== says) problems.push(`rows: ${said}`);
      if (ask.question !== question) problems.push(`says ${ask.question}`);
      report(problems, what);
    }
  });
  count("The item they picked", () => {
    const check = (picked, typed, asks, what) => report([asksForAnother(items, picked, typed) !== asks && (asks ? "should ask first" : "asks for nothing")].filter(Boolean), `${what}: ${typed}`);
    for (const [picked, typed, asks] of cases.PICKED) {
      const row = Array.isArray(picked) && items.find((item) => fullName(item) === picked[0] && item.pack === picked[1]);
      check(row ? { id: row.id } : { cut: picked }, typed, asks, row ? label(row) : picked);
    }
    // Every other name with more than one pack, both ways round
    for (const one of items) for (const two of items) if (one !== two && fullName(one) === fullName(two)) {
      const [mine, theirs] = [one.pack, two.pack].map((pack) => pack.replace(/^\d+ × /, ""));
      for (const [typed, asks] of [[`Just the ${mine}, no ${theirs} please`, false], [`Just the ${theirs}, no ${mine} please`, true], [`Can I get the ${mine}?`, false], [`Can I get the ${theirs}?`, true]]) check({ id: one.id }, typed, asks, label(one));
    }
  });
  console.log(`\n${ran - wrong} of ${ran} right`);
}
process.exit(wrong ? 1 : 0);
