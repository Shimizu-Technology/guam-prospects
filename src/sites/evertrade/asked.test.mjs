/**
 * Every kind against every size, color, material, shape and origin, said as a limit and as a no:
 * "mop handles metal only", "only metal mop handles", "mop handles not metal", "mop handles, none metal",
 * "mop handles and brooms, neither metal", "mop handles, no metal no red".
 * A row that says so is shown, a row that says otherwise never is, and a row that doesn't say stands under "not listed: ask".
 * Run: node src/sites/evertrade/asked.test.mjs [part of 8] [pattern]
 * What each item says is worked out here from its own words, not read back from the code.
 */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const { outputFiles } = await build({ stdin: { contents: 'export { search, heading } from "./search"', resolveDir: here, loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node", external: ["react"] });
const { search, heading } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text.replace(/^import .* from "react";$/m, "const createContext = () => ({}), useContext = () => null;")).toString("base64")}`);
const { items } = JSON.parse(readFileSync(`${here}data/items.json`, "utf8"));
const byId = new Map(items.map((one) => [one.id, one]));

/** What a buyer calls it, and which rows that is. */
const KINDS = [
  ["straws", /\bstraws?\b(?! hole)(?!-less)/i, "stirrer|stir"], ["paper cups", /^paper cup/i], ["foam cups", /^styrofoam cup/i], ["portion cups", /^portion cup/i], ["napkins", /^(?!dispenser for).*napkin/i], ["dinner napkins", /^dinner napkin/i], ["gloves", /\bgloves\b/i], ["latex gloves", /^latex/i], ["nitrile gloves", /^nitrile/i], ["vinyl gloves", /vinyl gloves/i],
  ["trash bags", /^trash bag/i], ["paper bags", /paper bag/i], ["t-shirt bags", /^t-shirt/i], ["plates", /^(?:round|paper|foam) plate/i], ["forks", /\bfork\b/i], ["spoons", /(?<!tea)spoon\b/i], ["knives", /\bknife\b(?! holder)/i], ["steak knives", /steak knife/i], ["bread knives", /^bread knife/i], ["paring knives", /^paring knife/i], ["chef knives", /^chef's knife|^cook's knife/i], ["cleavers", /^cleaver/i], ["chopsticks", /chopstick/i], ["toothpicks", /toothpick/i],
  ["stir sticks", /stirrer|stir straw/i], ["mop heads", /mop head/i], ["mop handles", /mop handle/i], ["brooms", /broom/i], ["dust pans", /dust pan/i], ["scrubbers", /scrub|scouring|sponge/i], ["sponges", /sponge/i], ["turners", /turner/i], ["dishers", /^disher/i], ["squeeze bottles", /^squeeze bottle/i], ["thermometers", /thermometer/i], ["tongs", /\btongs?\b/i], ["cutting boards", /^cutting board(?! rack)/i], ["frying pans", /^frying pan/i],
  ["aprons", /apron/i], ["hair nets", /^hair net/i], ["chef hats", /\bhat\b/i], ["tumblers", /^tumbler/i], ["pitchers", /^pitcher/i], ["paper towels", /^(?!dispenser).*paper towel/i], ["towelettes", /towelette/i], ["skimmers", /skimmer/i], ["strainers", /strainer/i], ["shakers", /shaker/i], ["can openers", /can opener(?! blade)(?<!for #1 can opener)/i], ["shot glasses", /shot|tequila/i], ["wine glasses", /\bwine\b/i], ["mugs", /\bmug\b/i], ["bento boxes", /^bento/i], ["parasols", /parasol/i],
];
const COLORS = ["black", "white", "clear", "red", "blue", "green", "brown", "yellow"];
const MADE = ["plastic", "paper", "wood", "metal", "stainless steel", "aluminum", "bamboo", "rubber", "bagasse"];
const FACTS = [
  ...COLORS.map((fact) => ["Color", fact]), ...MADE.map((fact) => ["Material", fact]),
  ...["round", "square", "oval"].map((fact) => ["Shape", fact]), ...["made in china", "made in japan"].map((fact) => ["Origin", fact]),
  ...["small", "medium", "large", "9 inch", "12 oz", "33 gallon"].map((fact) => ["Size", fact]),
];
const said_ = (one) => `${one.title}. ${one.detail ?? ""}`.replace(/\b(?:paper|poly|cello|plastic)[- ]wrap(?:ped)?\b/gi, "");
const SAYS = {
  Color(one, fact) {
    const all = `${said_(one)} ${(one.codes ?? []).map(([label, code]) => `${label} ${/\((black|white|red|clear)\)/i.exec(code)?.[1] ?? ""}`).join(" ")}`;
    if (new RegExp(`\\b${fact}\\b`, "i").test(all)) return true;
    // Nobody makes a clear one of these.
    if (fact === "clear" && /\b(?:foam|styrofoam|paper|bagasse|steel|stainless|aluminum|wood|wooden)\b(?! wrapped)/i.test(one.title)) return false;
    return /\b(?:black|white|clear|red|blue|green|brown|yellow|tan|beige|natural|kraft|amber|cream|gray|purple|smoke|colors?)\b/i.test(all) ? false : undefined;
  },
  Material(one, fact, only) {
    // A steel knife with a plastic handle isn't a plastic knife.
    const text = (each) => (only ? said_(each).replace(/[^,.;]*handle[^,.;]*/gi, (bit) => (each.title.includes(bit) ? bit : " ")) : said_(each));
    const has = { plastic: /plastic|foam|vinyl|poly|abs\b|ldpe|pvc/i, paper: /\bpaper\b/i, wood: /wood/i, metal: /steel|alumin|metal|\btin\b|wire/i, "stainless steel": /stainless/i, aluminum: /alumin/i, bamboo: /bamboo/i, rubber: /rubber/i, bagasse: /bagasse/i }[fact];
    if (fact === "paper" && /napkin|tissue|towelette/i.test(one.title)) return undefined;
    if (only && fact === "plastic" && !/plastic/i.test(text(one)) && ((one.tags ?? []).includes("plastic") || (/poly|ldpe|pvc/i.test(text(one)) && !/foam|vinyl/i.test(text(one))))) return undefined;
    if (only && fact === "plastic") return /plastic/i.test(text(one)) ? true : /foam|vinyl|paper|steel|wood|bamboo|latex|nitrile|cotton|alumin|glass|bagasse|coconut|napkin|tissue|towelette|\btin\b|wire/i.test(text(one)) || /^(?:glass|flatware)$/.test(one.group) ? false : undefined;
    if (has.test(text(one)) || (one.group === "flatware" && /metal|steel/.test(fact)) || (fact !== "paper" && (one.tags ?? []).includes(fact))) return true;
    return /foam|plastic|paper|wood|bamboo|coconut|steel|alumin|\btin\b|wire|glass|vinyl|nitrile|latex|poly|bagasse|cotton|rayon|rubber|ldpe|\babs\b|napkin|tissue/i.test(text(one)) || /^(?:glass|flatware)$/.test(one.group) || (one.tags ?? []).some((tag) => /foam|plastic/.test(tag)) ? false : undefined;
  },
  Shape(one, fact) {
    const said = /\b(round|square|oval|rectang)/i.exec(one.title)?.[1].toLowerCase();
    if (said) return said === fact;
    if ((one.group === "glass" || /^(?!knives|gloves|napkins|paper$)/.test(one.group)) && (one.group === "glass" || /\b(?:bowl|cup|tumbler|glass)\b/i.test(one.title.replace(/\bfor\b.*/i, "")) || /mm rim/.test(one.detail ?? ""))) return fact === "round";
    if (one.group === "gloves" || (one.group === "knives" && !/^cutting board/i.test(one.title))) return undefined;
    const sides = /^([\d.]+)[″]? × ([\d.]+)/.exec(one.size ?? "");
    return sides ? fact === "square" && sides[1] === sides[2] : /\bbox\b/i.test(one.title.split(",")[0]) && fact !== "square" ? false : undefined;
  },
  Origin(one, fact) {
    const from = /\((China|Japan|Taiwan)\)/.exec(one.title)?.[1];
    return from ? fact.endsWith(from.toLowerCase()) : /U\.S\. made/.test(one.detail ?? "") ? false : undefined;
  },
  Size(one, fact) {
    // "Medium" can be how heavy a fork is, or how dense a board.
    const all = `${fact === "medium" ? one.title : one.title.replace(/medium density/i, "")} ${one.size ?? ""} ; ${fact === "medium" ? (one.detail ?? "") : ""} ; ${(one.codes ?? []).map(([label]) => label).join(" ; ")}`;
    if (/^[sml]/.test(fact)) {
      const letters = (one.size ?? "").split(", ").some((size) => /^(?:S|M|L|XL|XXL)$/.test(size)) || /\b(?:small|medium|large)\b/i.test(all);
      const sized = /[″×#]|\boz\b|\bgal\b|\bmm\b|\bft\b/.test(`${one.title} ${one.size ?? ""}`);
      return letters ? new RegExp(`(?<!x-)\\b${fact}\\b`, "i").test(all) || (one.size ?? "").split(", ").includes(fact[0].toUpperCase()) : (sized ? "other" : undefined);
    }
    const [n, unit] = [parseInt(fact), { i: "″", o: " oz", g: " gal" }[fact.split(" ")[1][0]]];
    if (new RegExp(`(?<![\\d.–])${n}(?:, [\\d.]+)*${unit}(?!\\d)${unit === "″" ? `|(?<![\\d.])${n} ×` : ""}`).test(all)) return true;
    return /[″×#]|\boz\b|\bgal\b|\bmm\b|\bft\b|\b[SMLX]+\b|, medium|, small/.test(`${one.title} ${one.size ?? ""} ${(one.codes ?? []).map(([label]) => label).join(" ")}`) ? "other" : undefined;
  },
};
const [slice, pattern] = [process.argv[2] === undefined ? undefined : Number(process.argv[2]), new RegExp(process.argv[3] ?? ".")];
const wrong = [];
let count = 0;
const NONE = /couldn.t match|can.t tell from here|read that wrong|Nothing listed matches/i;
const each = (answer) => (answer.parts ? answer.parts.flatMap((part) => each(part.answer)) : [answer]);
const chart = (one) => (one.chart ? [...one.chart.sold, ...one.chart.cups.flatMap((cup) => cup.ids).map((id) => byId.get(id))] : []);
const open = (title) => / not listed/i.test(title ?? "");
const asks = (answer) => each(answer).flatMap((one) => [...(open(one.nearTitle) ? one.near : []), ...one.more.filter((part) => open(part.title)).flatMap((part) => part.items)]);
const plain = (answer) => each(answer).flatMap((one) => [...one.found, ...(open(one.nearTitle) ? [] : one.near), ...one.more.filter((part) => !open(part.title)).flatMap((part) => part.items), ...chart(one)]);
const said = (rows) => rows.slice(0, 3).map((one) => one.title).join("; ");
function check(query, mine, says, only) {
  if (!pattern.test(query)) return;
  const at = count++;
  if (slice !== undefined && at % 8 !== slice) return;
  const answer = search(query);
  const head = heading(answer, "");
  const [shown, ask] = [plain(answer), asks(answer)];
  const fail = (what, rows = []) => wrong.push(`${query}: ${what} ${said(rows)} | "${head}"`);
  if (NONE.test(head)) return fail("no answer");
  const yes = mine.filter((one) => says(one) === "yes");
  const unsaid = mine.filter((one) => says(one) === "ask");
  const no = mine.filter((one) => says(one) === "no");
  const has = (rows, one) => rows.some((each) => each.id === one.id);
  const out = no.filter((one) => has(shown, one) || (!only && has(ask, one)));
  if (out.length) fail("shows one that says otherwise:", out);
  const guess = unsaid.filter((one) => has(shown, one));
  if (guess.length) fail("shows as a match what isn't said:", guess);
  const lost = unsaid.filter((one) => !has(ask, one) && !has(shown, one));
  if (lost.length) fail("leaves out one to ask about:", lost);
  const gone = yes.filter((one) => !has(shown, one));
  if (gone.length) fail("leaves out one that fits:", gone);
  if (only && !yes.length && !unsaid.length && !ask.length) fail("shows nothing to ask about", no);
}
/** A row with several colors, sizes or lids stays with the codes that are left. */
const many = (one, of) => /wrapped|^Tumbler|^T-shirt|^Housekeeping/.test(one.title) || (/Color|Size/.test(of) ? (one.codes ?? []).length > 1 || /assorted|seven colors|mixed|, .* or |[\d″], \d|\b[SML], /i.test(`${one.title} ${one.detail ?? ""} ${one.size ?? ""}`) : false);
const limit = (of, fact) => (one) => ({ true: "yes", false: "no", undefined: "ask", other: "either" })[String(SAYS[of](one, fact, true))];
const refuse = (...all) => (one) => {
  // Shoppers call these plastic cups, plastic bags and rubber gloves, so they may be left out or asked about.
  if (all.some(([, fact]) => (fact === "plastic" && /^(?:Tumbler|T-shirt)/.test(one.title)) || (fact === "rubber" && /^Housekeeping/.test(one.title)))) return "either";
  const each = all.map(([of, fact]) => [SAYS[of](one, fact), many(one, of)]);
  if (each.some(([says, some]) => says === true && !some)) return "no";
  if (each.some(([says, some]) => says === true && some)) return "either";
  return each.some(([says], i) => says === undefined && all[i][0] !== "Size") ? "ask" : each.some(([says], i) => says === undefined) ? "either" : "yes";
};
for (const [k, [kind, of, or]] of KINDS.entries()) {
  const mine = items.filter((one) => of.test(one.title) && !(or && new RegExp(or, "i").test(one.title)));
  const [other, next] = KINDS[(k + 7) % KINDS.length];
  const both = [...mine, ...items.filter((one) => next.test(one.title))];
  for (const [f, [what, fact]] of FACTS.entries()) {
    if (kind.includes(fact)) continue;
    const [second, less] = FACTS[(f + 9) % FACTS.length];
    check(`${kind} ${fact} only`, mine, limit(what, fact), true);
    check(`only ${fact} ${kind}`, mine, limit(what, fact), true);
    check(`${kind} not ${fact}`, mine, refuse([what, fact]));
    check(`${kind}, none ${fact}`, mine, refuse([what, fact]));
    if (!other.includes(fact)) check(`${kind} and ${other}, neither ${fact}`, both, refuse([what, fact]));
    if (!kind.includes(less)) check(`${kind}, no ${fact} no ${less}`, mine, refuse([what, fact], [second, less]));
  }
}
const ran = slice === undefined ? count : Math.ceil(count / 8);
console.log(wrong.length ? `${wrong.join("\n")}\n\n${wrong.length} wrong of ${ran}.` : `${ran} searches, all right.`);
process.exit(wrong.length ? 1 : 0);
