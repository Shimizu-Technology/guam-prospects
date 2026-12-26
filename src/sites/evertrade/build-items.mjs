#!/usr/bin/env node
/* global process, console */
/**
 * Builds data/items.json: Evertrade's published catalog with title, size, pack and code as separate fields.
 *
 *   ASSET_SOURCES=/path/to/prospects node src/sites/evertrade/build-items.mjs
 *
 * facts.json has the catalog as published. data/names.txt holds the cleaned wording, one line per item.
 * The script takes codes from the source and stops if a cleaned line has a number or a code the source doesn't.
 */
import fs from "node:fs";
import path from "node:path";

const here = import.meta.dirname;
const { products } = JSON.parse(fs.readFileSync(path.join(process.env.ASSET_SOURCES, "evertrade/facts.json"), "utf8"));
const lines = fs
  .readFileSync(path.join(here, "data/names.txt"), "utf8")
  .split("\n")
  .filter((l) => l && !l.startsWith("#"));

const GROUPS = {
  cups: "Cups",
  lids: "Lids",
  takeout: "Takeout containers",
  plates: "Plates and cutlery",
  paper: "Napkins, towels and tissue",
  straws: "Straws and picks",
  bags: "Trash bags",
  bags2: "Grocery, paper and produce bags",
  wraps: "Foil, film and pan liners",
  pans: "Pans",
  glass: "Libbey glassware",
  tumblers: "Tumblers and pitchers",
  flatware: "Silverware",
  knives: "Knives and cutting boards",
  tools: "Kitchen and bar tools",
  gloves: "Gloves, aprons and hats",
  cleaning: "Cleaning",
};
const FRACTIONS = { "½": "1/2", "⅓": "1/3", "⅔": "2/3", "¼": "1/4", "¾": "3/4", "⅙": "1/6", "⅑": "1/9", "⅜": "3/8", "⅞": "7/8" };
const plain = (s) => s.replace(/[½⅓⅔¼¾⅙⅑⅜⅞]/g, (f) => ` ${FRACTIONS[f]}`).replace(/(\d),(\d{3})/g, "$1$2");
const numbers = (s) => plain(s).match(/\d*\.?\d+/g) ?? [];
const squash = (s) => s.replace(/\s+/g, "");

const errors = [];
const seen = new Set();
const items = lines.map((line) => {
  const [index, group, title, size, pack, detail, codeText] = line.split("|");
  const source = products[Number(index)];
  const text = `${source.name} ${source.pack}`.replace(/&amp;/g, "&");
  if (seen.has(index)) errors.push(`${index}: listed twice`);
  seen.add(index);
  if (!GROUPS[group]) errors.push(`${index}: unknown group ${group}`);

  let codes = [];
  if (codeText === "-") codes = [];
  else if (codeText?.includes("="))
    codes = codeText.split(";").map((pair) => {
      const at = pair.lastIndexOf("=");
      return [pair.slice(0, at).trim(), pair.slice(at + 1).trim()];
    });
  else if (codeText) codes = [["", codeText.trim()]];
  else {
    const found = /Codes?\s*:?\s*(.*)$/.exec(text)?.[1].replace(/\*?\s*Lids sold separately.*$/, "").trim();
    if (!found) errors.push(`${index}: no code in source (${source.name})`);
    else codes = [["", found]];
  }
  for (const [, code] of codes)
    for (const part of code.split(/, | or /)) if (!squash(text).includes(squash(part))) errors.push(`${index}: code ${part} not in source`);

  const known = new Set(numbers(text));
  for (const n of numbers([title, size, pack, detail, ...codes.map((c) => c[0])].join(" ")))
    if (!known.has(n)) errors.push(`${index}: number ${n} not in source: ${text}`);

  const tags = [];
  if (/BIO\/PAPER/.test(source.category)) tags.push(/biodegradable|bagasse|bamboo/i.test(text) ? "bio" : "paper");
  else if (/biodegradable/i.test(text)) tags.push("bio");
  if (/STYROFOAM|Styrofoam/.test(source.category)) tags.push("foam");
  // Portion cups and bento boxes say plastic only in the category Evertrade files them under.
  if (/Plastic Cups|\(Plastic\)/.test(source.category) && !/plastic/i.test(title)) tags.push("plastic");
  return {
    id: Number(new URL(source.url).pathname.split("/").pop()),
    group,
    title,
    ...(size && { size }),
    ...(pack && { pack }),
    ...(detail && { detail }),
    ...(codes.length && { codes }),
    ...(tags.length && { tags }),
  };
});
if (items.length !== products.length) errors.push(`${items.length} lines for ${products.length} products`);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
const groups = Object.entries(GROUPS).map(([id, name]) => ({ id, name, count: items.filter((i) => i.group === id).length }));
fs.writeFileSync(
  path.join(here, "data/items.json"),
  `{\n"groups": ${JSON.stringify(groups)},\n"items": [\n${items.map((i) => JSON.stringify(i)).join(",\n")}\n]\n}\n`,
);
console.log(`${items.length} items in ${groups.length} groups`, groups.map((g) => `${g.name} ${g.count}`).join(", "));
