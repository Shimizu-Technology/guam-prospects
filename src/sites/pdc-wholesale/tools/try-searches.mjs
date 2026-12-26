#!/usr/bin/env node
/**
 * Runs the real search and messages against searches.mjs, and against every product name in the catalog.
 * Exits with an error when one is wrong.
 *   node src/sites/pdc-wholesale/tools/try-searches.mjs ["a search" "another"]
 */
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as cases from "./searches.mjs";

const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { outputFiles } = await build({ stdin: { contents: 'export * from "./find"; export * from "./asks"; export { fullName } from "./data";', resolveDir: site }, bundle: true, format: "esm", write: false, external: ["react", "react-router"] });
const { askBrand, askCut, askItem, askSource, BLANK, change, findItems, fullName, namedBrand } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);
const { items } = JSON.parse(fs.readFileSync(path.join(site, "catalog.json"), "utf8"));

const rows = (ask) => ask.about.map(([label, value]) => `${label}: ${value}`).join("\n");
const label = (item) => `${item.brand} ${item.name}${item.pack ? ` [${item.pack}]` : ""}`.trim();
let wrong = 0;
let ran = 0;
function report(ok, line) {
  ran += 1;
  if (!ok) wrong += 1;
  if (!ok || process.argv.length > 2 || process.env.ALL) console.log(`${ok ? "ok   " : "WRONG"} ${line}`);
}

/** The words for a group have to be in the question for it. */
const WHY_ASKS = { confirm: /Can you confirm/, total: /whole case/, size: /in that size|Can you do that/, diet: /Can you confirm this is/, close: /closest you have/, dish: /^This is for/ };

function tryOne([typed, want, extra]) {
  const found = findItems(items, typed);
  const { list, near, guess, cut, asked, request } = found;
  const brand = namedBrand(typed);
  const first = list[0] ?? near[0]?.list[0];
  const message = brand ? askBrand(typed, found) : first ? askItem(first, found) : askSource(found);
  const { not, says, asks, has, cut: link } = extra instanceof RegExp ? { cut: extra } : (extra ?? {});
  const to = decodeURIComponent(cut?.[0]?.to ?? "").replaceAll("+", " ");
  const [text, question] = [rows(message), message.question];
  const problems = [];
  const need = (ok, problem) => ok || problems.push(problem);

  if (want === "brand") need(brand && !first, "should name the brand");
  else if (want === "topic") need(request.topic && !first && !brand, "should be a question for the office");
  else if (want === null) need(!first && !brand && !request.topic, "should find nothing");
  else if (want instanceof RegExp) need(list[0] && want.test(label(list[0])) && !brand, "wrong first result");
  else if (want) need(!list.length && near[0]?.why === want.why && want.near.test(label(near[0].list[0])), `should only be near (${want.why})`);
  if (has) need(near.some(({ why, list }) => why === has.why && list.some((item) => has.near.test(label(item)))), `no ${has.why} group with that`);
  if (link) need(link.test(to), `cut link: ${to}`);
  if (not) need(!list.some((item) => not.test(label(item))), `counts ${list.filter((item) => not.test(label(item))).slice(0, 2).map(label).join(", ")}`);
  if (says) need(says.test(text), "message rows");
  if (asks) need(asks instanceof RegExp ? asks.test(question) : question === asks, "message question");

  // "Ask for something else", under matches, still says what they searched for
  if (list.length > 0 && !request.topic) need(askSource(found).question.includes(`“${request.text}”`), "something else loses what they typed");

  // True of every message, whatever was typed
  need(/^[A-Z“].*[?.]$/.test(question) && !/undefined|NaN| {2}|\?.*\?.*\?/.test(question), "question isn't a sentence");
  need(!/Listed under|Type:|undefined/.test(text), "says where they were browsing");
  need(!/“[^”]*(do you|how much|\?)[^”]*”/i.test(question), "a question inside the question");
  if (request.sizes.length > 0 && !request.topic) for (const { typed: said } of request.sizes) need(`${text} ${question}`.toLowerCase().includes(said.toLowerCase().trim().replace(/^1 (?=gal)/, "")), `their size (${said}) is lost`);
  if (request.amount) need(/Quantity: /.test(text), "their amount is lost");
  if (request.amount && !request.amount.less) need(!/fewer/.test(question), "asks for less than they typed");
  if (request.diet) need(`${text} ${question}`.toLowerCase().replaceAll("-", " ").includes(request.diet), "their diet word is lost");
  if (first && !list.length && WHY_ASKS[near[0].why] && !request.diet) need(WHY_ASKS[near[0].why].test(question), "question doesn't fit the heading");
  const groups = [list, ...near.map((group) => group.list)].flat();
  need(new Set(groups).size === groups.length || !typed, "the same item twice");

  const shown = (some) => some.slice(0, 4).map(label).join(" · ");
  const what = brand ? `named brand: ${brand}` : shown(list) || (first ? "" : "nothing, offers to ask");
  const groupsShown = near.map((group) => `  || ${group.why} ${group.list.length}: ${shown(group.list)}`).join("");
  report(problems.length === 0, `${typed.padEnd(20)} ${String(list.length).padStart(3)}${guess ? ` (${guess})` : ""}${asked ? ` ASKED:${asked.what}` : ""}${cut ? ` ->${cut.map((c) => c.base || "form").join("|")}` : ""}  ${what}${groupsShown}${problems.length > 0 ? `  <<< ${problems.join("; ")}` : ""}\n        ${text.replaceAll("\n", " / ")} / ${question}`);
}

/** The same check for the longer lists: the heading it comes under, how many, the first item, and the whole question. */
function tryRow([typed, heading, count, first, asks]) {
  const now = row(typed);
  const is = JSON.stringify(now) === JSON.stringify([typed, heading, count, first, asks]);
  report(is, `${typed}\n        wanted ${heading} ${count} ${first} / ${asks}\n        got    ${now.slice(1).join(" ")}`);
  tryOne([typed]);
}
function row(typed) {
  const found = findItems(items, typed);
  const brand = namedBrand(typed);
  const [group] = found.near;
  const item = found.list[0] ?? group?.list[0];
  const { question } = brand ? askBrand(typed, found) : item ? askItem(item, found) : askSource(found);
  const heading = found.request.topic ? "topic" : brand ? "brand" : found.list.length > 0 ? "matches" : (group?.why ?? "nothing");
  return [typed, heading, found.list.length || (group?.list.length ?? 0), item ? label(item) : "", question];
}

const only = process.argv.slice(2);
// Prints rows to read through and then keep in searches.json
if (only[0] === "--rows") {
  for (const typed of only.slice(1)) console.log(`    ${JSON.stringify(row(typed))},`);
  process.exit();
}
if (only.length > 0) only.forEach((typed) => tryOne([typed]));
else {
  const { CUTS, ...lists } = cases;
  for (const [set, list] of Object.entries(lists)) {
    const before = wrong;
    list.forEach(tryOne);
    console.log(`${set}: ${list.length - wrong + before} of ${list.length} right`);
  }

  const listed = JSON.parse(fs.readFileSync(path.join(site, "tools/searches.json"), "utf8"));
  for (const [set, list] of Object.entries(listed)) {
    const before = wrong;
    list.forEach(tryRow);
    console.log(`${set}: ${list.length} searches, ${wrong - before} wrong`);
  }

  // Every product, by its own name as printed
  const before = wrong;
  for (const item of items) {
    const typed = fullName(item);
    const found = findItems(items, typed);
    const { about, question } = askItem(item, found);
    const row = Object.fromEntries(about);
    const problems = [
      !found.list.includes(item) && `not listed for its own name (${found.near.find(({ list }) => list.includes(item))?.why ?? "missing"})`,
      found.guess && "taken for a slip",
      row.Item !== typed && "wrong item",
      (row.Pack ?? "") !== item.pack && "wrong pack",
      row.Quantity && "reads its name as an amount",
      /looking for|closest|confirm/.test(question) && "question doubts it",
    ].filter(Boolean);
    report(problems.length === 0, `${typed}  <<< ${problems.join("; ")} / ${question}`);
  }
  console.log(`Product names: ${items.length - wrong + before} of ${items.length} right`);

  for (const [what, kind, steps, says, asks] of CUTS) {
    const message = askCut(kind, steps.reduce(change, BLANK));
    report(says.test(rows(message)) && asks.test(message.question), `form: ${what}  ${rows(message).replaceAll("\n", " / ")} / ${message.question}`);
  }
  console.log(`\n${ran - wrong} of ${ran} right`);
}
process.exit(wrong ? 1 : 0);
