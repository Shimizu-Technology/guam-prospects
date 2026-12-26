#!/usr/bin/env node
/**
 * Runs the real search and messages against searches.mjs, against every product in the catalog by name, and against
 * searches made by joining products with amounts, weights, days, a second product and other words.
 * For every one, on every way into Ask, nothing typed may be missing from the message. Exits with an error when one is wrong.
 *   node src/sites/pdc-wholesale/tools/try-searches.mjs ["a search" "another"]
 */
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as cases from "./searches.mjs";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const contents = 'export * from "./find"; export * from "./asks"; export { fullName } from "./data"; export { startCut } from "./cutting"; export { fold } from "../../kit/search";';
const { outputFiles } = await build({ stdin: { contents, resolveDir: site }, bundle: true, format: "esm", write: false, external: ["react", "react-router"] });
const { askBrand, askCut, askItem, askSource, BLANK, change, findItems, fold, fullName, namedBrand, startCut } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);
const { items } = JSON.parse(fs.readFileSync(path.join(site, "catalog.json"), "utf8"));

const rows = (ask) => ask.about.map(([label, value]) => `${label}: ${value}`).join("\n");
/** The draft, and the message as the shared sheet previews it. */
const preview = (ask) => [...ask.about.map(([label, value]) => `${label}: ${value}`), "", ask.question, "", "Test Kitchen · 555-0100"].join("\n");
const label = (item) => `${item.brand} ${item.name}${item.pack ? ` [${item.pack}]` : ""}`.trim();
let wrong = 0;
let ran = 0;
let shown = 0;
const only = process.argv.slice(2);
function report(problems, line) {
  ran += 1;
  if (problems.length > 0) wrong += 1;
  if ((problems.length > 0 && (shown += 1) <= (process.env.ALL ? 9999 : 60)) || only.length > 0) console.log(`${problems.length > 0 ? "WRONG" : "ok   "} ${line}${problems.length > 0 ? `  <<< ${problems.join("; ")}` : ""}`);
}

/* ---- The lost-words test. It reads words its own way, not the site's. ---- */

const SMALL = new Set("a an the of some any do does did can could would will you u we i im me us is are there have carry sell get need want like to order buy please pls thanks thank hi hello hey hafa adai pdc in stock available quote".split(" "));
const wordsOf = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’]/g, "").replace(/×/g, "x").replace(/–/g, "-").match(/\d+(?:\.\d+)?(?:\s*[x/]\s*\d+(?:\.\d+)?)*|\p{L}+|[$@%½¼¾]/gu)?.map((word) => word.replace(/\s/g, "")) ?? [];
const single = (word) => word.replace(/ies?$|y$/, "i").replace(/(?<=[oxz]|ch|sh)es$/, "").replace(/(?<!s)s$/, "").replace(/^pound$/, "lb");
function lost(typed, ask) {
  const message = preview(ask);
  if (message.includes(typed.trim())) return [];
  const there = wordsOf(message).map(single);
  const run = there.join("");
  const said = wordsOf(typed);
  // "Ox tail" is there when "oxtail" is.
  const joined = (i) => [said.slice(i, i + 2), said.slice(Math.max(0, i - 1), i + 1)].some((pair) => pair.length > 1 && run.includes(pair.map(single).join("")));
  return said.filter((word, i) => !SMALL.has(word) && !there.includes(single(word)) && !(word.length > 2 && run.includes(single(word))) && !joined(i));
}
/** True of every message, whatever was typed and whichever item was picked. */
function rules(typed, ask, item) {
  const problems = [];
  const need = (ok, problem) => ok || problems.push(problem);
  const gone = lost(typed, ask);
  need(gone.length === 0, `lost: ${gone.join(", ")}`);
  const text = typed.trim();
  const own = ask.question === text || ask.question === `${text}\nCan you help with this?`;
  need(own || !ask.question.includes("“"), "their words inside a sentence of ours");
  need(!/Looking for|Searched for|Needed|undefined|NaN/.test(rows(ask)), "a rewritten row");
  const quantity = /^Quantity: (.*)$/m.exec(rows(ask))?.[1];
  if (quantity) need(/^\d+ ?\S+$/.test(quantity) && text.includes(quantity) && (text.match(/\d+(?:\.\d+)?/g) ?? []).filter((n) => !label(item).includes(n)).length <= 1, `quantity ${quantity}`);
  if (quantity) need(!own && ask.question.startsWith(`Can you quote ${quantity} of `), "quantity and question differ");
  need(own || /^[A-Z].*\?$/.test(ask.question), "not a question");
  if (item) need(rows(ask).startsWith(`Item: ${fullName(item)}`), "wrong item row");
  return problems;
}
/** Everything the form would send if they went straight from the search to it. */
function viaForm(to) {
  const params = new URL(to, "https://x").searchParams;
  const { kind, order } = startCut(params, BLANK);
  return askCut(kind, order);
}
function everyWay(typed, found) {
  const problems = [];
  const all = [...new Set([...found.list.slice(0, 3), ...found.near.flatMap(({ list }) => list.slice(0, 2))])];
  for (const item of all) {
    const ask = askItem(item, typed);
    for (const problem of rules(typed, ask, item)) problems.push(`${label(item)}: ${problem}`);
    if (ask.cut) for (const word of lost(typed, viaForm(ask.cut))) problems.push(`form from ${label(item)} lost ${word}`);
  }
  for (const problem of rules(typed, askBrand(typed) ?? askSource(typed))) problems.push(`general Ask: ${problem}`);
  for (const { to } of found.cut ?? []) for (const word of lost(typed, viaForm(to))) problems.push(`form lost ${word} (${to})`);
  return problems;
}

/* ---- Searches with an answer ---- */

const headingOf = (typed, found) => (found.unsure ? "unsure" : found.request.topic ? "topic" : namedBrand(typed) ? "brand" : found.list.length > 0 ? "matches" : (found.near[0]?.why ?? "nothing"));
function tryOne([typed, want, extra]) {
  const found = findItems(items, typed);
  const { list, near, guess, cut, asked } = found;
  const { not, has, cut: link } = extra instanceof RegExp ? { cut: extra } : (extra ?? {});
  const to = decodeURIComponent(cut?.[0]?.to ?? "").replaceAll("+", " ");
  const heading = headingOf(typed, found);
  const problems = [];
  const need = (ok, problem) => ok || problems.push(problem);
  if (want === "unsure") need(found.unsure && list.length === 0, `should say it can't tell (${heading})`);
  else if (want === "brand" || want === "topic") need(heading === want, `should be ${want}, not ${heading}`);
  else if (want === null) need(heading === "nothing", `should find nothing, not ${heading}`);
  else if (want instanceof RegExp) need(list[0] && want.test(label(list[0])), `wrong first result (${heading})`);
  else if (want) need(!list.length && near[0]?.why === want.why && want.near.test(label(near[0].list[0])), `should only be near (${want.why}), not ${heading}`);
  if (has) need(near.some(({ why, list }) => why === has.why && list.some((item) => has.near.test(label(item)))), `no ${has.why} group with that`);
  if (link) need(link.test(to), `cut link: ${to}`);
  if (not) need(!list.some((item) => not.test(label(item))), `counts ${list.filter((item) => not.test(label(item))).slice(0, 2).map(label).join(", ")}`);
  const groups = [list, ...near.map((group) => group.list)].flat();
  need(new Set(groups).size === groups.length || !typed, "the same item twice");
  problems.push(...everyWay(typed, found));

  const some = (few) => few.slice(0, 4).map(label).join(" · ");
  const first = list[0] ?? near[0]?.list[0];
  const ask = first ? askItem(first, typed) : (askBrand(typed) ?? askSource(typed));
  report(problems, `${typed.padEnd(20)} ${heading} ${list.length}${guess ? ` (${guess})` : ""}${asked ? ` ASKED:${asked.what}` : ""}${cut ? ` ->${cut.map((c) => c.base || "form").join("|")}` : ""}  ${some(list)}${near.map((group) => `  || ${group.why} ${group.list.length}: ${some(group.list)}`).join("")}\n        ${preview(ask).split("\n\nTest Kitchen")[0].replaceAll("\n", " / ")}`);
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
      if (ask.cut) problems.push(...lost(typed, viaForm(ask.cut)).map((word) => `form lost ${word}`));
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
        if (/^Quantity/m.test(rows(ask))) problems.push(`gives ${label(one)} a quantity`);
        if (!ask.question.startsWith(typed)) problems.push("their text isn't the message");
      }
      report(problems, typed);
    }
  });
}

if (only[0] === "--rows") {
  // Prints rows to read through and then keep in searches.json
  for (const typed of only.slice(1)) console.log(`    ${JSON.stringify(row(typed))},`);
  process.exit();
}
if (only.length > 0) only.forEach((typed) => tryOne([typed]));
else {
  const count = (name, run) => {
    const [before, from] = [wrong, ran];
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
      report([...rules(typed, ask, item), ...(more === says ? [] : [`rows: ${more}`]), ...(ask.question === question ? [] : [`says ${ask.question}`])], typed);
    }
  });
  // Every product, by its own name as printed, with and without its pack
  count("Product names", () => {
    for (const item of items) {
      for (const typed of [fullName(item), `${fullName(item)} ${item.pack}`.trim()]) {
        const found = findItems(items, typed);
        const { about, question } = askItem(item, typed);
        const said = Object.fromEntries(about);
        report(
          [
            !found.list.includes(item) && `not listed for its own name (${headingOf(typed, found)})`,
            found.guess && "taken for a slip",
            (said.Pack ?? "") !== item.pack && "wrong pack",
            said.Quantity && "reads its name as an amount",
            question.startsWith(typed) && "not covered by its own row",
          ].filter(Boolean),
          typed,
        );
      }
    }
  });
  count("Made from the catalog", made);
  count("The cutting form", () => {
    for (const [what, link, kind, picked, says, question] of CUTS) {
      const problems = [];
      let order = BLANK;
      if (link) {
        const found = findItems(items, link.typed);
        const to = link.item ? askItem(items.find((one) => link.item.test(label(one))), link.typed).cut : found.cut?.[0]?.to;
        const start = to && startCut(new URL(to, "https://x").searchParams, BLANK);
        if (start?.kind !== kind) problems.push(`opens ${to}`);
        order = start?.order ?? BLANK;
      }
      const ask = askCut(kind, change(order, picked));
      const said = rows(ask).replaceAll("\n", " / ");
      if (said !== says) problems.push(`rows: ${said}`);
      if (ask.question !== question) problems.push(`says ${ask.question}`);
      report(problems, what);
    }
  });
  console.log(`\n${ran - wrong} of ${ran} right`);
}
process.exit(wrong ? 1 : 0);
