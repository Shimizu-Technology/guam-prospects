/**
 * What a buyer rules out never comes back, and what the list leaves open never passes for safe. Every group is tried
 * against every noun, material, color, size and brand. Run: node src/sites/evertrade/refusals.test.mjs [group number]
 * What each item holds is worked out here from the item's own words, not read back from the code.
 */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const { outputFiles } = await build({
  stdin: { contents: 'export { search, heading } from "./search";', resolveDir: here, loader: "ts" },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  external: ["react"],
});
const code = outputFiles[0].text.replace(/^import .* from "react";$/m, "const createContext = () => ({}), useContext = () => null;");
const { search, heading } = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
const { items } = JSON.parse(readFileSync(`${here}data/items.json`, "utf8"));
const byId = new Map(items.map((one) => [one.id, one]));

const text = (one) => `${one.title} ${one.size ?? ""} ${one.detail ?? ""}`.toLowerCase();
const codes = (one) => (one.codes ?? []).map(([, each]) => each);
const wraps = /\b(?:paper|poly|cello|plastic)[- ]wrap(?:ped)?\b/g;
/** What a lid says about plastic is about the cup under it. */
const made = (one) => (one.group === "lids" ? one.title.toLowerCase().replace(/ for .*/, "") : text(one)).replace(wraps, "");

/* ---------- What each word covers, read by hand off the 398 names ---------- */
const NOUNS = {
  spoon: /spoon|spork|spoodle/, fork: /\bforks?\b|spork/, knife: /\bkni(?:fe|ves)\b/, teaspoon: /teaspoon/, "steak knife": /steak kni/, "soup spoon": /soup spoon/, spork: /spork/,
  cup: /\bcups?\b/, lid: /\blids?\b/, plate: /\bplates?\b/, bowl: /\bbowls?\b/, straw: /\bstraws?\b/, napkin: /napkin/, glove: /\bgloves?\b/, tong: /\btongs?\b/, dispenser: /dispenser/, mug: /\bmugs?\b/, pitcher: /pitcher/, tumbler: /tumbler/,
  toothpick: /toothpick/, stirrer: /stirrer/, skewer: /skewer/, brush: /brush/, apron: /apron/, towel: /towel/, tissue: /tissue/, sponge: /sponge/, "wine glass": /\bwine\b/, "shot glass": /\bshot\b/,
};
const MATERIALS = { plastic: /plastic|foam|\bpoly|vinyl|pvc|ldpe|\babs\b/, foam: /foam/, styrofoam: /foam/, paper: /\bpaper\b/, vinyl: /vinyl/, latex: /latex/, wood: /wood/, bagasse: /bagasse/, aluminum: /alumin/, steel: /steel/ };
const SAYS_MATERIAL = /foam|plastic|\bpaper\b|wood|bamboo|coconut stick|steel|alumin|\btin\b|\bwire\b|glass|vinyl|nitrile|latex|\bpoly|bagasse|nylon|cotton|rayon|rubber|silicone|pvc|ldpe|\babs\b|napkin|tissue|parchment/;
const COLORS = ["black", "white", "red", "blue", "green", "yellow", "clear", "brown"];
const SAYS_COLOR = /\b(?:black|white|red|blue|green|yellow|tan|beige|brown|clear|gr[ae]y|pink|purple|orange|amber|gold|silver|natural|kraft|colou?r(?:s|ed)?|cream|smoke)\b/;
const BRANDS = { karat: /karat/, cambro: /cambro|camwear/, prestige: /prestige/, dart: /dart/, alegacy: /alegacy/, "el dorado": /el dorado/, "3m": /\b3m\b/ };
const SAYS_BRAND = /karat|cambro|camwear|prestige|dart|alegacy|el dorado|\b3m|scotch|spring grove|convermex|western|safeguard|wetnap|eagleware/;
const SIZES = { "12 oz": 12, "16 oz": 16, "8 oz": 8 };

const GROUPS = ["cups", "lids", "napkins", "gloves", "straws", "trash bags", "tongs", "containers", "knives", "glasses", "plates", "bowls", "forks", "spoons", "silverware", "flatware", "cutting boards", "pans", "foil", "bags", "boxes", "clamshells", "brushes", "sponges", "tumblers", "pitchers", "mugs", "toothpicks", "stirrers", "dishers", "thermometers", "towels", "tissue", "film wrap", "aprons", "16 oz cups", "98mm lids", "9x9 boxes", "16 oz cups and lids"];

const each = (answer) => (answer.parts ? answer.parts.map((part) => part.answer) : [answer]);
const lidsIn = (one) => (one.chart ? one.chart.cups.flatMap((cup) => cup.lids.flat()).map((id) => byId.get(id)) : []);
const passes = (one) => [...one.found, ...(one.chart ? [...one.chart.sold, ...one.chart.lids] : []), ...lidsIn(one)];
/** Rows in a list whose heading says something isn't listed. */
const open = (one) => [...(/not listed/i.test(one.nearTitle ?? "") ? one.near : []), ...one.more.filter((part) => /not listed/i.test(part.title)).flatMap((part) => part.items)];
const shown = (one) => [...passes(one), ...one.near, ...one.more.flatMap((part) => part.items), ...(one.chart ? one.chart.cups.flatMap((cup) => [...cup.ids, ...(cup.ask ?? []).flat()]).map((id) => byId.get(id)) : [])];
const warns = (one) => Boolean(one.say || one.head);

let count = 0;
let rows = 0;
let held = 0;
const wrong = [];
const fail = (query, what, ids) => wrong.push(`${query}: ${what} ${(ids ?? []).slice(0, 4).map((one) => `${one.title} [${codes(one)[0] ?? ""}]`).join("; ")}`);

/** `holds` is true for what they ruled out, `says` for what the list settles one way or the other. */
function check(query, holds, says) {
  count += 1;
  const answer = search(query, "");
  // In the middle of an order, the "no" is about the one thing it's beside.
  const about = /^2 cs napkins, .*, 3 cs forks$/.test(query) && answer.parts?.length > 1 ? answer.parts.filter((part) => !/^2 cs napkins|3 cs forks$/.test(part.title.trim())).map((part) => part.answer) : each(answer);
  if (!about.some((one) => shown(one).length)) return (held += 1);
  for (const one of about) {
    const all = [...new Set(shown(one))];
    rows += all.length;
    const bad = all.filter(holds);
    if (bad.length) fail(query, `shows ${bad.length} ruled out:`, bad);
    if (!says) continue;
    const loose = [...new Set(passes(one))].filter((each) => !says(each));
    if (loose.length) fail(query, `passes ${loose.length} that aren't known:`, loose);
    const cups = (one.chart?.cups ?? []).flatMap((cup) => cup.ids).map((id) => byId.get(id)).filter((each) => !says(each));
    if (cups.length && !warns(one)) fail(query, "cups not known, and nothing says so:", cups);
    void open;
  }
}
const plural = (word) => (word.endsWith("knife") ? word.replace(/knife$/, "knives") : /(?:ss|sh)$/.test(word) ? `${word}es` : `${word}s`);
/** Every way to say it that both checks were given, then in the middle of an order. */
const ways = (group, word) => [`${group} no ${word}`, `${group} without ${word}`, `${group}, no ${word} ${group}`, `2 cs napkins, ${group} no ${word}, 3 cs forks`];
const only = process.argv[2] ? GROUPS.slice(Number(process.argv[2]), Number(process.argv[2]) + 1) : GROUPS;

// Several codes to one line: a color or brand that belongs to one code is dropped with that code, so the line can stay.
const some = (one) => codes(one).length > 1 || / or |assorted|, .*,/.test(text(one));
/** Portion cups are filed under Plastic Cups. So are some lids, but a lid's own words never say. */
const filed = (one) => one.group !== "lids" && (one.tags ?? []).includes("plastic");
const flat = (one) => one.group === "flatware";
for (const group of only) {
  const self = (hold) => items.filter((one) => hold.test(text(one)));
  for (const [noun, hold] of Object.entries(NOUNS)) {
    // "Forks no fork" asks for nothing. A cup's own lid beside it isn't a lid they'd be sent.
    if (group.includes(noun) || group.includes(plural(noun)) || (noun === "lid" && /lid/.test(group)) || (noun === "cup" && /lid/.test(group)) || !self(hold).length) continue;
    const holds = (one) => hold.test(one.title.toLowerCase().replace(/\bfor .*$/, "").replace(/cup size|cup and fluid/, "")) && !(noun === "cup" && one.group === "lids");
    for (const query of ways(group, plural(noun)).slice(0, 2)) check(query, holds);
    if (!/napkin|fork/.test(noun)) check(ways(group, plural(noun))[3], holds);
  }
  for (const [word, hold] of Object.entries(MATERIALS)) {
    const holds = (one) => (hold.test(made(one)) && !some(one)) || (word === "plastic" && filed(one)) || (word === "steel" && flat(one));
    const says = (one) => /foam$/.test(word) || (one.group !== "lids" && (SAYS_MATERIAL.test(made(one)) || /^(?:glass|flatware)$/.test(one.group) || (one.tags ?? []).some((tag) => /foam|plastic/.test(tag))));
    for (const query of ways(group, word)) check(query, holds, says);
  }
  for (const word of COLORS) {
    const holds = (one) => new RegExp(`\\b${word}\\b`).test(text(one)) && !some(one);
    // Nobody makes a clear one of these.
    const says = (one) => (word === "clear" && /\b(?:foam|styrofoam|paper|bagasse|steel|stainless|aluminum|wood|wooden)\b(?! wrapped)/i.test(one.title)) || SAYS_COLOR.test(text(one)) || codes(one).some((each) => SAYS_COLOR.test(each.toLowerCase())) || (one.codes ?? []).some(([label]) => SAYS_COLOR.test(label.toLowerCase()));
    for (const query of ways(group, word)) check(query, holds, says);
  }
  for (const [word, hold] of Object.entries(BRANDS)) {
    const holds = (one) => hold.test(text(one)) && !some(one);
    const says = (one) => one.group === "glass" || SAYS_BRAND.test(text(one)) || codes(one).some((each) => SAYS_BRAND.test(each.toLowerCase())) || (one.codes ?? []).some(([label]) => SAYS_BRAND.test(label.toLowerCase()));
    for (const query of ways(group, word)) check(query, holds, says);
  }
  for (const [word, oz] of Object.entries(SIZES)) {
    if (group.includes(word)) continue;
    const holds = (one) => one.group !== "lids" && new RegExp(`^${oz} oz$`).test(one.size ?? "");
    for (const query of ways(group, word).slice(0, 2)) check(query, holds);
  }
  // Two things after one "no", joined every way.
  for (const [a, b] of [["foam", "plastic"], ["paper", "foam"], ["black", "white"], ["red", "blue"], ["latex", "vinyl"]]) {
    const hold = (word) => MATERIALS[word] ?? new RegExp(`\\b${word}\\b`);
    const holds = (one) => [a, b].some((word) => hold(word).test(made(one)) || (word === "plastic" && filed(one))) && !some(one);
    for (const query of [`${group} no ${a} or ${b}`, `${group} no ${b} or ${a}`, `${group} no ${a}/${b}`, `${group} no ${a} and ${b}`, `${group} no ${a}, no ${b}`]) check(query, holds);
  }
}

/* ---------- The other shapes, by hand ---------- */
const has = (pattern) => (one) => pattern.test(text(one));
if (!process.argv[2] || process.argv[2] === "hand") {
  for (const query of ["silverware no spoons", "silverware without spoons", "flatware no spoon", "silverware, no spoons please", "cutlery no spoons"]) check(query, has(/spoon|spork/));
  for (const joined of ["no holes or domes", "no domes or holes", "no dome or hole", "no holes, no domes", "no holes/domes", "no domes/holes", "no holes and domes", "no domes and holes", "no holes, domes"])
    for (const group of ["98mm lids", "lids", "16 oz clear cups and lids", "lids for 20 oz clear cups"])
      check(`${group} ${joined}`, has(/^dome lid|sipper dome/), (one) => one.group !== "lids" || /no hole/.test(text(one)));
  // The same rows as the short form.
  for (const [long, short] of [["gloves, no latex gloves", "gloves no latex"], ["straws, no paper straws", "straws no paper"], ["trash bags, no black bags", "trash bags no black"], ["tongs, no plastic tongs", "tongs no plastic"], ["containers, no foam containers", "containers no foam"], ["knives, no steak knives", "knives no steak"], ["glasses, no wine glasses", "glasses no wine"]]) {
    const ids = (query) => each(search(query, "")).map((one) => shown(one).map((it) => it.id));
    count += 1;
    if (JSON.stringify(ids(long)) !== JSON.stringify(ids(short)) || !ids(long).flat().length) fail(long, `not the same rows as "${short}"`);
  }
  // Held back, then "Show what we matched": the button never brings back what was ruled out.
  let buttons = 0;
  for (const group of GROUPS)
    for (const [word, hold] of [...["foam", "plastic", "paper", "latex", "wood"].map((one) => [one, MATERIALS[one]]), ...["black", "white", "red"].map((one) => [one, new RegExp(`\\b${one}\\b`)]), ...Object.entries(BRANDS).slice(0, 2)])
      for (const query of [`${group} no ${word}, yeet the toothpicks`, `3 cs forks, ${group} no ${word}, yeet the toothpicks`, `no ${word} ${group}, nuke the toothpicks, 3 cs ${group}`]) {
        count += 1;
        const answer = search(query, "");
        if (shown(answer).length || answer.parts) fail(query, "isn't held back");
        if (!answer.held) continue;
        buttons += 1;
        for (const one of answer.held.parts ? answer.held.parts.filter((part) => !/^3 cs forks$/.test(part.title.trim())).map((part) => part.answer) : [answer.held]) {
          const bad = shown(one).filter((each) => (hold.test(BRANDS[word] ? text(each) : made(each)) || (word === "plastic" && filed(each))) && !some(each));
          if (bad.length) fail(query, `the button shows ${bad.length} ruled out:`, bad);
          if (shown(one).some((each) => /toothpick/i.test(each.title)) && group !== "toothpicks") fail(query, "the button shows the toothpicks");
        }
      }
  console.log(`${buttons} times "Show what we matched"`);
  // Said politely, it's the same rows.
  for (const group of GROUPS)
    for (const word of ["foam", "plastic", "black", "karat", "lids"]) {
      const plain = `${group} no ${word}`;
      const want = JSON.stringify(each(search(plain, "")).map((one) => shown(one).map((it) => it.id)));
      for (const query of [`please ${plain}`, `${plain} please`, `${plain} thanks`, `${plain}, tnx`, `hi ${plain}`, `thanks, ${plain}`, `tnx ${plain}`]) {
        count += 1;
        if (JSON.stringify(each(search(query, "")).map((one) => shown(one).map((it) => it.id))) !== want) fail(query, "not the same rows as without the manners");
      }
    }
}

console.log(wrong.slice(0, 400).join("\n"));
console.log(`\n${wrong.length} wrong of ${count}. ${rows} rows shown, ${held} with nothing shown.`);
if (wrong.length) process.exitCode = 1;
void heading;
