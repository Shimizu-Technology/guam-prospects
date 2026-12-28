/**
 * For every item and every fact its own words give: "(kind) no (fact)", "no (fact) (kind)" and "(kind), (fact) only".
 * No row may break it. Run: node src/sites/evertrade/facts.test.mjs
 * What each item holds is worked out here from its words, not read back from the code.
 */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const { outputFiles } = await build({ stdin: { contents: 'export { search, heading, askAnyway } from "./search"', resolveDir: here, loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node", external: ["react"] });
const { search, heading } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text.replace(/^import .* from "react";$/m, "const createContext = () => ({}), useContext = () => null;")).toString("base64")}`);
const { items } = JSON.parse(readFileSync(`${here}data/items.json`, "utf8"));
const byId = new Map(items.map((one) => [one.id, one]));

const wrong = [];
let count = 0;
const names = (all) => all.slice(0, 5).map((one) => `${one.title} [${one.codes?.[0]?.[1] ?? ""}]`).join("; ");
const fail = (query, what, all = []) => wrong.push(`${query}: ${what} ${names(all)}`);
const each = (answer) => (answer.parts ? answer.parts.map((part) => part.answer) : [answer]);
const lids = (one) => (one.chart?.cups ?? []).flatMap((cup) => cup.lids.flat()).map((id) => byId.get(id));
const cups = (one) => (one.chart?.cups ?? []).flatMap((cup) => cup.ids).map((id) => byId.get(id));
/** Rows under a heading that says something isn't listed, and lids under "ask". */
const asks = (one) => [...(/ not listed/i.test(one.nearTitle ?? "") ? one.near : []), ...one.more.filter((part) => / not listed/i.test(part.title)).flatMap((part) => part.items), ...(one.chart?.cups ?? []).flatMap((cup) => (cup.ask ?? []).flat()).map((id) => byId.get(id))];
const plain = (one) => [...one.found, ...(/ not listed/i.test(one.nearTitle ?? "") ? [] : one.near), ...one.more.filter((part) => !/ not listed/i.test(part.title)).flatMap((part) => part.items), ...lids(one), ...cups(one), ...(one.chart ? [...one.chart.sold, ...one.chart.lids] : [])];

const words = (one) => `${one.title} ${one.size ?? ""} ${one.detail ?? ""}`;
const title = (one) => one.title;
/** Its codes come in more than one of these, so the line stays with the codes that are left. */
const several = (one) => (one.codes ?? []).length > 1 || / or |assorted|seven colors|mixed|, .*,.* or /i.test(words(one));
const sizes = (one) => (one.size ?? "").split(/, | to /).length > 1;
const t = (pattern, over = title) => (one) => pattern.test(over(one));
/** A material, color or brand can belong to one code of several. */
const FACTS = [
  ["wrap", (one) => /\bwrap(?:ped)?\b/i.test(words(one)) && one.group !== "wraps", (one) => one.group !== "wraps"], ["paper wrap", (one) => /\bwrap(?:ped)?\b/i.test(words(one)) && one.group !== "wraps", (one) => one.group !== "wraps"],
  ["wrapped", (one) => /\bwrap(?:ped)?\b/i.test(words(one)) && one.group !== "wraps", (one) => one.group !== "wraps"], ["wrapper", (one) => /\bwrap(?:ped)?\b/i.test(words(one)) && one.group !== "wraps", (one) => one.group !== "wraps"],
  ["1 compartment", t(/\b1 compartment\b/)], ["3 compartment", t(/\b3 compartment/)], ["3 compartments", t(/\b3 compartment/)],
  ["powder free", t(/powder free/i)], ["biodegradable", t(/biodegradable/i)], ["heavy duty", t(/heavy duty|extra heavy/i)], ["perforated", t(/^perforated|, perforated/i)],
  ["non-stick", t(/non-stick/i)], ["wide mouth", t(/wide mouth/i)], ["reinforced", t(/reinforced/i)], ["2 ply", t(/2[- ]ply/i)], ["wood handle", t(/wood(?:en)? handle|hardwood handle/i)], ["plastic handle", t(/plastic handle/i)], ["ABS handle", t(/ABS handle/i, words)],
  ["scalloped grip", t(/scalloped/i)], ["jumbo", t(/jumbo/i)], ["squat", t(/squat/i)], ["tall", t(/\btall\b/i)], ["dome", t(/\bdome\b/i)], ["flat", t(/^flat lid/i)], ["sipper", t(/sipper/i)], ["flexible", t(/flexible/i)], ["interfold", t(/, interfold/i)], ["tall fold", t(/tall fold/i)],
  ["multifold", t(/multifold/i)], ["shallow", t(/shallow/i)], ["deep", t(/, deep/i)], ["scraper", t(/scraper/i)], ["plastic", t(/\bplastic\b/i)], ["paper", (one) => /\bpaper\b(?! wrapped)/i.test(one.title)], ["styrofoam", t(/styrofoam|foam/i)], ["foam", t(/styrofoam|foam/i)], ["bagasse", t(/bagasse/i)],
  ["wooden", t(/wood/i)], ["latex", t(/latex/i)], ["vinyl", t(/vinyl/i)], ["nitrile", t(/nitrile/i)], ["poly", t(/^poly /i)], ["cotton", t(/cotton/i)], ["rayon", t(/rayon/i)], ["fiberglass", t(/fiberglass/i)], ["aluminum", t(/aluminum/i)], ["stainless steel", (one) => /stainless/i.test(words(one))], ["kraft", t(/kraft/i)], ["bamboo", t(/bamboo/i)],
  ["black", t(/\bblack\b/i)], ["white", t(/\bwhite\b/i)], ["clear", t(/\bclear\b/i)], ["red", t(/\bred\b/i)], ["blue", t(/\bblue\b/i)], ["green", t(/\bgreen\b/i)], ["brown", t(/\bbrown\b/i)], ["natural", t(/\bnatural\b/i)], ["amber", t(/\bamber\b/i)],
  ["karat", t(/karat/i)], ["cambro", t(/cambro|camwear/i)], ["convermex", t(/convermex/i)], ["alegacy", t(/alegacy/i)], ["prestige", t(/prestige/i)], ["western", t(/western/i)], ["3m", (one) => /\b3M\b/.test(one.title) || (one.codes ?? []).some(([, code]) => /^3M/.test(code))],
  ["dominion", t(/dominion/i)], ["regal", t(/regal/i)], ["windsor", t(/windsor/i)], ["pebbled", t(/pebble/i)], ["swedish modern", t(/swedish/i)], ["chinese", t(/\(china\)/i)], ["made in japan", t(/\(japan\)/i)],
  ["generic", t(/generic/i)], ["hinged", t(/hinged/i)], ["dispenser", t(/^dispenser/i)], ["beverage", t(/^beverage napkin/i)], ["dinner", t(/^dinner napkin/i)], ["salad", t(/^salad/i)], ["dessert", t(/^dessert/i)], ["iced tea", t(/^iced tea/i)], ["mint", t(/\bmint\b/i)], ["digital", t(/digital/i)], ["pocket", t(/pocket/i)],
  ["ketchup", t(/ketchup/i)], ["mustard", t(/mustard/i)], ["custom", t(/custom/i)], ["thin probe", t(/thin probe/i)], ["no hole", t(/no hole/i)], ["straw hole", t(/straw hole/i)],
];
for (const size of ["6 inch", "7 inch", "8 inch", "9 inch", "10 inch", "12 inch"]) FACTS.push([size, (one) => new RegExp(`^${parseInt(size)}″(?: ×|$)`).test(one.size ?? "")]);
for (const size of [2, 4, 8, 12, 16, 20, 24, 32]) FACTS.push([`${size} oz`, (one) => (one.size === `${size} oz` || (one.size ?? "").startsWith(`${size}–`) && /oz$/.test(one.size)) && one.group !== "lids"]);
for (const size of [33, 45, 55]) FACTS.push([`${size} gallon`, (one) => one.size === `${size} gal`]);
for (const size of [16, 17, 19]) FACTS.push([`${size} mic`, t(new RegExp(`\\b${size} mic`))]);

/** What a buyer calls it. */
const KINDS = [
  ["straws", /\bstraws?\b(?! hole)/i], ["cups", /^(?!lid).*\bcup\b/i], ["paper cups", /^paper cup/i], ["lids", /\blid\b(?! \()/i], ["napkins", /napkin/i], ["gloves", /\bgloves\b/i], ["trash bags", /^trash bag/i], ["t-shirt bags", /^t-shirt/i], ["paper bags", /paper bag/i], ["tongs", /\btongs?\b/i],
  ["hinged containers", /^hinged/i], ["containers", /container(?! and lid)/i], ["plates", /\bplate\b(?! scraper|d)/i], ["trays", /\btray\b/i], ["forks", /\bfork\b/i], ["spoons", /spoon\b/i], ["knives", /\bknife\b(?! holder)/i], ["steak knives", /steak knife/i], ["dinner knives", /^dinner knife/i], ["chopsticks", /chopstick/i], ["toothpicks", /toothpick/i], ["cutlery", /cutlery|^plastic (?:fork|spoon|knife|spork)|^wooden (?:fork|spoon)/i],
  ["mop heads", /mop head/i], ["mop handles", /mop handle/i], ["brooms", /broom/i], ["dust pans", /dust pan/i], ["turners", /turner/i], ["spatulas", /spatula/i], ["dishers", /disher/i], ["squeeze bottles", /squeeze bottle/i], ["thermometers", /thermometer/i], ["cutting boards", /cutting board(?! rack)/i], ["scouring pads", /scouring/i], ["sponges", /sponge/i], ["brushes", /brush/i],
  ["aprons", /apron/i], ["hats", /\bhat\b/i], ["tumblers", /tumbler/i], ["pitchers", /pitcher/i], ["paper towels", /paper towel\b|paper towel roll/i], ["aluminum pans", /^aluminum pan/i], ["frying pans", /frying pan/i], ["skimmers", /skimmer/i], ["bowls", /\bbowl$/i], ["can openers", /can opener/i], ["stirrers", /stirrer|stir straw/i], ["portion cups", /^portion cup/i], ["food containers", /food container$|food container,/i], ["bento boxes", /bento/i], ["foil", /foil/i], ["film wrap", /film wrap/i],
];
/** What a lid has says nothing about a cup, and these two are things of their own. */
const OF_ANOTHER = /cups, (?:dome|sipper|flat) only|(?:spatulas|brushes|sponges), scraper only|no squat portion cups|\blids\b.*\b(?:squat|tall)\b|\b(?:squat|tall) lids/;
const kindRows = (of) => items.filter((one) => of.test(one.title));
let open = 0;
let empty = 0;
const seen = process.argv[2] ? new RegExp(process.argv[2]) : /./;
for (const [kind, of] of KINDS) {
  const mine = kindRows(of);
  for (const [fact, holds, applies] of FACTS) {
    const have = mine.filter(holds);
    if (!have.length || (applies && !mine.every(applies)) || kind.includes(fact)) continue;
    for (const query of [`${kind} no ${fact}`, `no ${fact} ${kind}`]) {
      if (!seen.test(query) || /no no hole/.test(query) || OF_ANOTHER.test(query)) continue;
      count += 1;
      const answer = search(query);
      for (const one of each(answer)) {
        const bad = [...plain(one), ...asks(one)].filter((row) => holds(row) && !(several(row) && /^(?:black|white|clear|red|blue|green|brown|amber|natural|prestige|western|karat|cambro|perforated)$/.test(fact)) && !(sizes(row) && /\d/.test(fact)));
        if (bad.length) fail(query, `shows ${bad.length} with it under "${heading(answer, "")}":`, bad);
      }
      if (!each(answer).some((one) => plain(one).length + asks(one).length) && have.length < mine.length) {
        empty += 1;
        if (process.argv[3] === "empty") console.log(`nothing: ${query} (${mine.length - have.length} left) "${heading(answer, "")}"`);
      }
    }
    const query = `${kind}, ${fact} only`;
    if (!seen.test(query) || OF_ANOTHER.test(query)) continue;
    count += 1;
    const answer = search(query);
    for (const one of each(answer)) {
      const bad = plain(one).filter((row) => !holds(row) && !several(row) && !sizes(row) && !(one.chart && !of.test(row.title)));
      if (bad.length) fail(query, `shows ${bad.length} without it under "${heading(answer, "")}":`, bad);
      open += asks(one).length;
    }
    if (!each(answer).some((one) => plain(one).length)) {
      empty += 1;
      if (process.argv[3] === "empty") console.log(`nothing: ${query} (${have.length} have it) "${heading(answer, "")}"`);
    }
  }
}
console.log(wrong.length ? `${wrong.slice(0, 400).join("\n")}\n\n${wrong.length} wrong of ${count}. ${empty} with nothing shown.` : `${count} searches, all right. ${empty} with nothing shown, ${open} rows to ask about.`);
process.exit(wrong.length ? 1 : 0);
