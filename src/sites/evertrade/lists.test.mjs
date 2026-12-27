/**
 * Whole orders. A material turned down anywhere in a list goes from every line of it, no line disappears without a word,
 * and every printed code is found with hyphens, with spaces and with neither.
 * Run: node src/sites/evertrade/lists.test.mjs [materials|lines|codes]
 */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const { outputFiles } = await build({ stdin: { contents: 'export { search, heading, askAnyway } from "./search"', resolveDir: here, loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node", external: ["react"] });
const { search, heading } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text.replace(/^import .* from "react";$/m, "const createContext = () => ({}), useContext = () => null;")).toString("base64")}`);
const { items } = JSON.parse(readFileSync(`${here}data/items.json`, "utf8"));
const byId = new Map(items.map((one) => [one.id, one]));
const only = process.argv[2];
const wrong = [];
let count = 0;
const each = (answer) => (answer.parts ? answer.parts.map((part) => part.answer) : [answer]);
const isAsk = (title) => / not listed/i.test(title ?? "");
/** What a line offers, without the rows it says to ask about. */
const offered = (one) => [...one.found, ...(isAsk(one.nearTitle) ? [] : one.near), ...one.more.filter((part) => !isAsk(part.title)).flatMap((part) => part.items), ...(one.chart ? [...one.chart.cups.flatMap((cup) => cup.ids).map((id) => byId.get(id)), ...one.chart.sold] : [])];
const all = (one) => [...one.found, ...one.near, ...one.more.flatMap((part) => part.items), ...(one.chart ? [...one.chart.cups.flatMap((cup) => [...cup.ids, ...cup.lids.flat()]).map((id) => byId.get(id)), ...one.chart.sold, ...one.chart.lids] : [])];

if (!only || only === "materials") {
  const MATERIALS = { foam: /styrofoam|foam/i, styrofoam: /styrofoam|foam/i, plastic: /\bplastic\b|styrofoam|\bpoly\b|vinyl/i, paper: /\bpaper\b(?! wrapped)/i, bagasse: /bagasse/i, latex: /latex/i, vinyl: /vinyl/i, nitrile: /nitrile/i, poly: /^poly /i, wood: /wood/i, bamboo: /bamboo/i, aluminum: /aluminum/i, glass: /^(?!.*brush).*\bglass\b/i, "stainless steel": /stainless/i, stainless: /stainless/i, cotton: /cotton/i, rayon: /rayon/i, fiberglass: /fiberglass/i, kraft: /kraft/i };
  const ORDERS = [
    ["9x9 boxes", "16 oz cups", "bowls"], ["12 oz cups", "forks", "plates"], ["vinyl gloves", "nitrile gloves", "housekeeping gloves"], ["2 cs gloves", "3 cs cups", "1 cs straws"], ["10 plates", "20 forks", "30 cups"],
    ["mop heads", "mop handles", "brooms"], ["tongs", "spatulas", "steak knives"], ["bags", "napkins", "takeout containers"], ["half pans", "foil", "film wrap"], ["aprons", "food containers", "spoons"],
  ];
  for (const [material, has] of Object.entries(MATERIALS)) for (const [a, b, c] of ORDERS) {
    const front = [`no ${material}: ${a}, ${b}, ${c}`, `no ${material}, ${a}, ${b}, ${c}`, `no ${material} anywhere: ${a}, ${b}, ${c}`, `no ${material}\n${a}\n${b}\n${c}`, ...(/^\d/.test(a) ? [`no ${material} ${a}, ${b}, ${c}`] : [])];
    for (const query of [...front, `${a}, no ${material}, ${b}, ${c}`, `${a}, ${b}, ${c}, no ${material}`, `${a}, ${b}, ${c}. No ${material} please`]) {
      count += 1;
      const answer = search(query);
      const bad = each(answer).flatMap(offered).filter((row) => has.test(row.title));
      // "No vinyl: vinyl gloves" asks for the thing it turns down, so either reading may stand.
      const own = [a, b, c].some((thing) => thing.includes(material.split(" ")[0]));
      if (bad.length && !own) wrong.push(`${query.replace(/\n/g, " / ")}: shows ${bad.slice(0, 3).map((row) => row.title).join("; ")}`);
      else if (!own && !answer.parts && !answer.unclear && !all(answer).length) wrong.push(`${query.replace(/\n/g, " / ")}: nothing shown, "${heading(answer, "")}"`);
    }
  }
}

if (!only || only === "lines") {
  const THINGS = ["forks", "spoons", "napkins", "straws", "stir sticks", "gloves", "aprons", "hair nets", "chef hats", "tongs", "spatulas", "whisks", "trash bags", "t-shirt bags", "paper bags", "plates", "bowls", "clear cups", "foam cups", "lids", "9x9 boxes", "food containers", "bento boxes", "aluminum pans", "foil", "film wrap", "paper towels", "toilet paper", "mop heads", "brooms", "dust pans", "scouring pads", "cutting boards", "chef knives", "can openers", "squeeze bottles", "thermometers", "dishers", "wine glasses", "pitchers", "tumblers", "toothpicks", "chopsticks", "skewers", "cocktail shakers", "ladles", "parchment paper", "portion cups"];
  const said = (answer, thing) => {
    const words = thing.replace(/^9x9 /, "").split(/[ -]/).map((word) => word.replace(/(?:es|s)$/, "").slice(0, 4));
    const text = [answer.title, ...(answer.parts ?? []).map((part) => part.title), ...(answer.also ?? []), ...(answer.missing ?? []), answer.parts ? "" : answer.core].join(" | ").toLowerCase();
    return words.every((word) => text.includes(word));
  };
  THINGS.forEach((a, i) => {
    for (const step of [1, 5, 11, 19]) {
      const [b, c] = [THINGS[(i + step) % THINGS.length], THINGS[(i + step * 2 + 3) % THINGS.length]];
      if (new Set([a, b, c]).size < 3) continue;
      for (const query of [`${a}, ${b}, ${c}`, `${a}\n${b}\n${c}`, `2 cs ${a}, 3 cs ${b}, 1 cs ${c}`, `${a}, ${b} and ${c}`, `need 2 ${a}, 3 ${b}, 4 ${c}`, `${a} ${b} ${c}`, `12 oz paper cups, matching lids, ${a}`]) {
        count += 1;
        const answer = search(query);
        const lost = (query.startsWith("12 oz") ? [a] : [a, b, c]).filter((thing) => !said(answer, thing));
        if (lost.length) wrong.push(`${query.replace(/\n/g, " / ")}: nothing said about ${lost.join(", ")} (${(answer.parts ?? []).map((part) => part.title).join(" | ") || heading(answer, "")})`);
      }
    }
  });
}

if (!only || only === "codes") {
  for (const one of items) for (const [, code] of one.codes ?? []) {
    if (!/\d/.test(code) || !/[- ]/.test(code) || /, | or |[():]/.test(code)) continue;
    for (const query of new Set([code, code.toLowerCase(), code.replace(/[- ]/g, ""), code.replace(/-/g, " "), code.replace(/ /g, "-"), code.replace(/[- ]/, ""), code.replace(/[- ]/, " "), `2 cs ${code.replace(/-/g, " ")}`])) {
      count += 1;
      const answer = search(query);
      if (!each(answer).flatMap(all).some((row) => row.id === one.id)) wrong.push(`${query}: ${code} isn't shown, "${heading(answer, "")}"`);
      else if (/^These come closest/.test(heading(answer, ""))) wrong.push(`${query}: ${code} is only "closest"`);
    }
  }
}
console.log(wrong.length ? `${wrong.slice(0, 200).join("\n")}\n\n${wrong.length} wrong of ${count}` : `${count} searches, all right.`);
process.exit(wrong.length ? 1 : 0);
