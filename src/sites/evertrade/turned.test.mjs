/**
 * Generated from the list itself. Every fact an item prints (sizes, roll lengths, packs, ply, thickness, color, material,
 * wrapper, brand, country, code) is turned down three ways: "(kind) no (fact)", "(kind) not (fact)" and
 * "(fact) no good, need (kind)". No row shown may have it, and a kind with rows that don't have it must show one.
 *
 *   node src/sites/evertrade/turned.test.mjs            all of it
 *   node src/sites/evertrade/turned.test.mjs --sample   every 40th, for `npm run check`
 *   node src/sites/evertrade/turned.test.mjs 2/8        the second of eight shares
 *
 * What an item prints is worked out here from data/items.json, not read back from the search.
 */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const { outputFiles } = await build({ stdin: { contents: 'export { search, heading, codesLeft } from "./search"', resolveDir: here, loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node", external: ["react"] });
const { search, heading, codesLeft } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text.replace(/^import .* from "react";$/m, "const createContext = () => ({}), useContext = () => null;")).toString("base64")}`);
const { items } = JSON.parse(readFileSync(`${here}data/items.json`, "utf8"));
const byId = new Map(items.map((one) => [one.id, one]));

const PART = { "½": ".5", "⅓": ".33", "⅔": ".67", "¼": ".25", "¾": ".75", "⅜": ".375", "⅞": ".875" };
const flat = (text) => text.replace(/(\d),(?=\d{3})/g, "$1").replace(/(\d*)([½⅓⅔¼¾⅜⅞])/g, (_, n, part) => `${n || 0}${PART[part]}`);
const COLORS = "black|white|red|blue|green|yellow|tan|beige|brown|clear|gray|amber|natural|smoke|cream";
const MATERIALS = "foam|paper|plastic|bagasse|bamboo|wood|stainless steel|aluminum|vinyl|nitrile|latex|pvc|poly|polypropylene|parchment|cotton|rayon|fiberglass|kraft|brass|rubber|abs|ldpe|silver-plated";
const BRANDS = "karat|cambro|dominion|regal|windsor|pebbled?|swedish modern|prestige|el dorado|spring grove|western|3m|scotch-brite|alegacy|convermex|eagleware|wetnap|nob hill|esquire|everest|embassy|gibraltar|libbey|camwear";
const FEATURES = "perforated|heavy duty|non-stick|powder free|biodegradable|interfold|tall fold|wide mouth|scalloped grip|wave cut|hollow handle|unwrapped|squat|shallow|deep|medium weight|mirror polish|dome|sipper|no hole";
const all = (pattern, text) => [...text.matchAll(new RegExp(`(?<![\\w-])(?:${pattern})(?![\\w-])`, "gi"))].map(([hit]) => hit.toLowerCase());

/** What some words print, as a buyer would say each one. */
function said(text, group) {
  const facts = new Set();
  let left = flat(text);
  const take = (pattern, put) => {
    left = left.replace(pattern, (...hit) => {
      for (const fact of [put(...hit)].flat()) facts.add(fact);
      return " ";
    });
  };
  // A roll is inches by feet. Pallet wrap says how many come in a case first.
  if (group === "wraps") {
    take(/(?:\b4 × )?(?<![\d.])(\d+) × (\d{3,4})(?!\d)/g, (_, wide, long) => [`${wide} inch`, `${long} ft`]);
    take(/(\d+) gauge/g, (_, n) => `${n} gauge`);
  }
  take(/(?<![\d.])([\d.]+)″? × ([\d.]+)″?(?: × ([\d.]+)″?)?/g, (_, a, b, c) => [[a, b, c].filter(Boolean).join("x"), ...(a === b ? [`${a} inch`] : [])]);
  take(/([\d.]+)″/g, (_, n) => `${n} inch`);
  take(/([\d.]+)–([\d.]+) (oz|gal)/g, (_, lo, hi, unit) => [`${lo} ${unit}`, `${hi} ${unit}`]);
  take(/([\d.]+)[- ](oz|gal|mm|mic|mil|ply|ft)\b/g, (_, n, unit) => `${Number(n)} ${unit}`);
  take(/#(\d+)/g, (_, n) => `#${n}`);
  take(/(\d) compartments?/g, (_, n) => `${n} compartment`);
  take(/\b(paper|poly|cello) wrap(?:ped)?\b/gi, (_, kind) => `${kind.toLowerCase()} wrapped`);
  take(/\((China|Japan|Taiwan)\)/g, (_, place) => `made in ${place.toLowerCase()}`);
  take(/U\.S\. made/g, () => "made in usa");
  for (const hit of all(MATERIALS, left.replace(/styrofoam/gi, "foam").replace(/\b(?:hard)?wood(?:en)?\b/gi, "wood"))) facts.add(hit);
  for (const hit of all(COLORS, left)) facts.add(hit);
  for (const hit of all(BRANDS, left)) facts.add(hit.replace("pebbled", "pebble"));
  for (const hit of all(FEATURES, left)) facts.add(hit);
  return facts;
}
function packs(text) {
  const facts = new Set();
  const words = flat(text ?? "");
  for (const [, n, unit] of words.matchAll(/(\d+)(?: rolls)? per (case|box|carton|pack|roll)/g)) facts.add(`${n} per ${unit}`);
  // "750/6/cs" may be 750 ft or 750 to a case, so it's neither when they turn one of them down.
  const odd = /^(\d+)\/\d+\/cs/.exec(words)?.[1];
  if (odd) facts.add(`${odd} ft`).add(`${odd} per case`);
  const whole = /^(\d+)(?= \(| lids| kits|$)/.exec(words)?.[1];
  if (whole) facts.add(`${whole} per case`);
  for (const [, unit, n] of words.matchAll(/\d+ (sleeve|bag|pack|boxe?)s of (\d+)/g)) facts.add(`${n} per ${unit.replace("boxe", "box")}`);
  return facts;
}
const LETTER = { S: "small", M: "medium", L: "large", XL: "xl", XXL: "xxl" };
/** What each code of an item prints, or what the item prints when its codes don't differ. `any` is what it has several of to pick from. */
function prints(one) {
  const about = (one.detail ?? "").replace(/\b(?:For|Listed|Does not|Its listing|Rolls, and|Lids sold|Handle color|The [\d.]+ oz has)\b[^.]*\.?/g, " ");
  const handles = /(?:[A-Za-z]+, )+[a-z]+ or [a-z]+ handle/.exec(about)?.[0] ?? "";
  const shared = new Set([...said(`${one.title}. ${about.replace(handles, " ")}`, one.group), ...packs(one.pack)]);
  const codes = one.codes ?? [];
  const sizes = (one.size ?? "").split(/, | to /).filter(Boolean);
  const unit = / ?(?:oz|″)$/.exec(one.size ?? "")?.[0] ?? "";
  const size = (text, last) => (LETTER[text] ? new Set([LETTER[text]]) : said(last || /oz|″/.test(text) ? text : `${text}${unit}`, one.group));
  const any = [handles ? all(COLORS, handles).map((hue) => new Set([hue])) : [], codes.length > 1 ? [] : sizes.map((text, i) => size(text, i === sizes.length - 1))].filter((each) => each.length > 1);
  if (codes.length < 2 && sizes.length === 1) for (const fact of size(sizes[0], true)) shared.add(fact);
  const lines = (codes.length ? codes : [["", ""]]).map(([label, code]) => {
    const has = new Set([...shared, ...said(sizes.length > 1 && /^[\d.]+$/.test(label) ? `${label}${unit}` : label, one.group), ...packs(label), ...(LETTER[label] ? [LETTER[label]] : [])]);
    if (codes.length > 1 && sizes.length === 1 && !/^\d/.test(label)) for (const fact of size(sizes[0], true)) has.add(fact);
    if (code) for (const each of code.split(/, | or /)) has.add(each.toLowerCase());
    return { code, has };
  });
  return { lines, any };
}
const PRINTS = new Map(items.map((one) => [one.id, prints(one)]));
/** One of the codes shown has it, and so does every size or color there is to pick from. */
const has = (one, fact, codes) => {
  const { lines, any } = PRINTS.get(one.id);
  const mine = lines.filter(({ code }) => !codes || !code || codes.includes(code));
  return mine.some((line) => line.has.has(fact)) || any.some((each) => each.every((one) => one.has(fact)));
};
/** It has it, whether or not it has something else as well. */
const some = (one) => [...PRINTS.get(one.id).lines.flatMap(({ has: each }) => [...each]), ...PRINTS.get(one.id).any.flat().flatMap((each) => [...each])];

/** What a buyer calls it: its name, without what it's made of and who makes it. */
const kindOf = (one) => {
  const head = /^Candy/.test(one.title) ? "thermometer" : one.title.split(",")[0].replace(/\(.*?\)/g, " ").replace(/ (?:for|with|and lid)\b.*/i, " ").replace(/#\d+/g, " ").replace(new RegExp(`(?<![\\w-])(?:${COLORS}|${MATERIALS}|styrofoam|wooden|pebbled)(?![\\w-])`, "gi"), " ");
  return head.replace(/\s+/g, " ").trim().toLowerCase();
};
const kinds = Map.groupBy(items, (one) => `${kindOf(one)}|${one.group}`);
const cases = [];
for (const [key, mine] of kinds) {
  const kind = key.split("|")[0];
  if (kind.length < 3) continue;
  for (const fact of new Set(mine.flatMap(some))) {
    // "Dome lids no dome" is no thing anybody asks for, and "no unwrapped" and "no no hole" say two things.
    if (kind.includes(fact) || /^(?:unwrapped|no hole)$/.test(fact)) continue;
    for (const [way, query] of [`${kind} no ${fact}`, `${kind} not ${fact}`, `${fact} no good, need ${kind}`].entries()) cases.push({ way, query, fact, mine });
  }
}

const rowsIn = (answer) => (answer.parts ? answer.parts.flatMap((part) => rowsIn(part.answer)) : [...new Set([...answer.found, ...answer.near, ...answer.more.flatMap((part) => part.items), ...(answer.chart ? [...answer.chart.sold, ...answer.chart.lids, ...answer.chart.cups.flatMap((cup) => [...cup.ids, ...cup.lids.flat(), ...(cup.ask ?? []).flat()]).map((id) => byId.get(id))] : [])])].map((one) => ({ one, codes: codesLeft(one, answer).map(([, code]) => code) })));

const [share, of] = (process.argv.find((arg) => /^\d+\/\d+$/.test(arg)) ?? "1/1").split("/").map(Number);
const run = cases.filter((_, i) => (process.argv.includes("--sample") ? i % 40 === 7 : i % of === share - 1));
const shows = [];
const empty = [];
for (const { query, fact, mine } of run) {
  const answer = search(query);
  const rows = rowsIn(answer);
  const bad = rows.filter(({ one, codes }) => has(one, fact, codes));
  if (bad.length) shows.push(`${query}: shows ${bad.length}: ${bad.slice(0, 4).map(({ one, codes }) => `${one.title} ${one.size ?? ""} [${codes.slice(0, 3)}]`).join("; ")}`);
  const without = mine.filter((one) => PRINTS.get(one.id).lines.some((line) => !line.has.has(fact)) && !PRINTS.get(one.id).any.some((each) => each.every((some) => some.has(fact))));
  if (without.length && !rows.some(({ one }) => without.some(({ id }) => id === one.id))) empty.push(`${query}: nothing, and ${without.length} don't have it: "${heading(answer, "")}"${answer.say ? ` ${answer.say}` : ""}`);
}
if (shows.length + empty.length) console.log([...shows, ...empty].join("\n"));
console.log(`${run.length} searches made from the list: ${shows.length} show what was turned down, ${empty.length} show nothing when they could.`);
process.exit(shows.length + empty.length ? 1 : 0);
