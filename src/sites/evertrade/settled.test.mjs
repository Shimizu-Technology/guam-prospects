/**
 * What's turned down stays out of every line, chart, close match and list of codes, whichever way it's said, and a word
 * finds and refuses the same rows. What's asked for beside it is still there.
 * Run: node src/sites/evertrade/settled.test.mjs
 */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const { outputFiles } = await build({ stdin: { contents: 'export { search, heading, choose, choiceSaid, codesLeft, sizeLeft, askAnyway, askFor, turnsDown, sameSearch } from "./search"', resolveDir: here, loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node", external: ["react"] });
const { search, heading, choose, choiceSaid, codesLeft, sizeLeft, askAnyway, askFor, turnsDown, sameSearch } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text.replace(/^import .* from "react";$/m, "const createContext = () => ({}), useContext = () => null;")).toString("base64")}`);
const { items } = JSON.parse(readFileSync(`${here}data/items.json`, "utf8"));
const byId = new Map(items.map((one) => [one.id, one]));
const say = (one, answer) => `${one.title} | ${sizeLeft(one, answer) ?? ""} | ${codesLeft(one, answer).map(([, code]) => code).join(" ")}`;
/** Every row a search puts on the page, with the codes in it. */
const shown = (answer) => answer.parts ? answer.parts.flatMap((part) => shown(part.answer)) : [
  ...[...answer.found, ...answer.near, ...answer.more.flatMap((part) => part.items)].map((one) => say(one, answer)),
  ...(answer.chart ? [...answer.chart.sold, ...answer.chart.lids, ...answer.chart.cups.flatMap((cup) => [...cup.ids, ...cup.lids.flat(), ...(cup.ask ?? []).flat()].map((id) => byId.get(id)))].map((one) => say(one, answer)) : []),
];
const wrong = [];
let count = 0;
/** Each `must` is on some row, and nothing in `not` is on any. */
function check(query, must, not) {
  count += 1;
  const answer = search(query);
  const rows = shown(answer);
  for (const each of must) if (!rows.some((row) => each.test(row))) wrong.push(`${query}: nothing for ${each} (${heading(answer, "")})`);
  for (const each of not) { const bad = rows.find((row) => each.test(row)); if (bad) wrong.push(`${query}: shows ${bad}`); }
  if (askAnyway(answer).question !== query) wrong.push(`${query}: not sent as typed`);
  return answer;
}

const FOAM = /foam/i;
const CUP = /(?:cup|tumbler).* \| [\d–, .]* ?oz \| (?!.*(?:SL|JL|KDL))/i;
const SIPPER = /straw-less/i;
const HOLED = /straw hole/i;

/* A no over the whole order. */
for (const tail of [" all non foam", ", all non foam", " everything non styrofoam", ", everything no foam please", " (no styrofoam)", " all without foam", ", all foam free", " none of it styrofoam"]) {
  check(`12 oz cups, 9 inch plates, 9x9 boxes${tail}`, [/^Paper cup.*12/, /^Round plate, bagasse/, /^Hinged container, bagasse/], [FOAM]);
  check(`12 oz cups 9 inch plates${tail}`, [/^Paper cup.*12/, /^Round plate, bagasse/], [FOAM]);
  check(`2 cs napkins, 16 oz cups, 9 inch plates${tail}`, [/napkin/i, /^Paper cup.*16/, /^Paper plate/], [FOAM]);
}
for (const tail of [" all non plastic", ", all non plastic", " everything non plastic", " (no plastic)"]) check(`forks, spoons, straws${tail}`, [/^Wooden fork/, /^Wooden spoon/, /^Paper stir straw/], [/^Plastic/]);
check("12 oz cups, 9 inch plates both without foam", [/^Paper cup/, /^Paper plate/], [FOAM]);
check("no foam: 12 oz cups, 9 inch plates", [/^Paper cup/, /^Paper plate/], [FOAM]);
check("half pans, foil, film wrap, no cotton", [/^Aluminum pan, half/, /^Aluminum foil/, /film wrap/], []);
/* Only about one of them. */
check("beer mugs, glass not plastic", [/^Mug/], [/^Beverage glass/]);

/* Lids, and no cups. */
for (const [query, extra] of [["98mm lids only no cups"], ["98mm lids no cups"], ["98mm lids only"], ["2 cs forks, 98mm lids only no cups", /fork/i], ["98mm lids, no cups, 2 cs napkins", /napkin/i], ["98 mm lids without cups"], ["98mm lids but no cups please"], ["98mm lids (no cups)"], ["9x9 bagasse boxes, 98mm lids no cups", /bagasse/i]]) {
  const answer = check(query, [/^Flat lid \| 98/, /^Dome lid, no hole \| 98/, SIPPER, ...(extra ? [extra] : [])], [CUP]);
  const lids = shown(answer).filter((row) => /lid/i.test(row));
  if (lids.length !== 5 || new Set(lids).size !== 5) wrong.push(`${query}: ${lids.length} lids`);
}
check("12 oz lids, not paper cups", [/^Flat lid/], [/KDL516/, /^Paper cup/]);
check("12 oz lids no foam cups", [/^Flat lid/], [FOAM]);

/* A word means the same wanted and turned down. */
for (const word of ["strawless", "straw-less", "straw less"]) {
  check(`16 oz clear cups and lids except ${word}`, [/^Clear plastic cup \| 16/, /^Flat lid/], [SIPPER]);
  check(`16 oz clear cups, lids no ${word}`, [/^Flat lid/], [SIPPER]);
  check(`2 cs napkins, 98mm lids not ${word}`, [/napkin/i, /^Dome lid/], [SIPPER]);
  check(`${word} lids`, [SIPPER], [/^Flat lid/]);
}
check("sipper lid no straw", [SIPPER], [HOLED]);
check("lids no holeless", [HOLED], [/no hole/]);
check("holeless lids", [/no hole/], [HOLED]);
check("16 oz clear plastic cups, lids but no holes", [/^Clear plastic cup \| 16/, /^Flat lid, no hole/], [HOLED, /^Dome lid \|/]);
check("glasses no hiball", [/^Beverage glass/], [/hi-ball/i]);
check("pads no heavy", [/^Scouring pad/], [/heavy duty/]);
check("forks no medium", [/^Wooden fork/], [/^Plastic fork/]);

/* The wrap isn't the straw. */
for (const query of ["no paper wrapped straws", "straws no paper wrapped", "straws, no paper wrappers", "2 cs spoons, straws no paper wrapped", "straws not paper wrapped, napkins", "straws without paper wrap, 2 cs forks", "9x9 boxes, straws no paper wrap"]) check(query, [/straw.*(?:unwrapped|wrapped, white|poly wrapped)/i], [/paper wrapped/i]);
if (!/paper wrapped/.test(heading(check("jumbo straws no paper wrapped", [], [/./]), ""))) wrong.push("jumbo straws no paper wrapped: doesn't say the one listed is");
check("straws no poly wrapped", [/paper wrapped/], [/poly wrapped/]);
check("paper wrapped straws", [/paper wrapped/], [/poly wrapped/, /unwrapped/]);
check("straws no wrapped", [/unwrapped/], [/paper wrapped/, /poly wrapped/]);

/* Sizes and codes. */
const FULL = /8800[246]|8004P/;
const HALF = /8812[26]|Aluminum pan, half/;
for (const query of ["hotel pans no full size or half", "hotel pans no full or half size", "hotel pans, no half nor full", "hotel pans without full or half", "hotel pans no full size or half, gloves", "2 cs napkins, hotel pans no half or full", "hotel pans no full size no half size", "hotel pans no 1/2 or full"]) check(query, [/88134/], [FULL, HALF, /Full to/]);
for (const query of ['no 88122, half pan 6"', 'half pan 6" not 88122', "2 cs forks, no 88122, steam table pans", "steam table pans but not 88122", "steam table pans, skip 88122", "steam table pans no 88122, napkins", "hotel pans without 88122", "hotel pans minus 88122"]) check(query, [/88126/], [/88122/]);
for (const query of ["no SJ93, SJ91", "SJ91 but not SJ93", "SJ91 not SJ93", "9 inch foam boxes, no SJ93", "spoons, no SJ93, 9 inch foam boxes", "swap SJ93 for SJ91"]) check(query, [/SJ91/], [/SJ93/]);
check("item no 5112", [/5112/], []);
check("no U2005W, forks", [/U2040W/], [/U2005W/]);

/* Sizes that share a unit. */
for (const [query, ...must] of [
  ["8 12 and 16 oz paper cups", /Paper cup.*\| 8 oz/, /Paper cup.*\| 12 oz/, /Paper cup.*\| 16 oz/],
  ["2 cs forks, 8 12 and 16 oz paper cups, 1 cs napkins", /fork/i, /Paper cup.*\| 8 oz/, /Paper cup.*\| 16 oz/, /napkin/i],
  ["trash bags 33 45 and 55 gal", /\| 33 gal/, /\| 45 gal/, /\| 55 gal/],
  ["clear cups 12 16 20 24 oz", /\| 12/, /\| 16/, /\| 20/, /\| 24/],
  ["9x9 bagasse only", /KE-BHC99-1C/], ["alum foil 18", /221/], ["styrofome cups", /^Styrofoam cup/], ["styrophome cups", /^Styrofoam cup/],
  ["mop heads, dome lids", /mop head/i, /^Dome lid/], ["hotel pans, 2 cs flat lids", /Steam table/, /^Flat lid/],
]) check(query, must, []);
check("black garbage bags 45", [/45 gal/], [/33 gal/, /55 gal/, /clear/]);
check("16oz clear cups only", [/^Clear plastic cup \| 16/], [FOAM, /^Paper/]);
for (const query of ["plastic tumblers", "plastic only tumblers"]) {
  const answer = check(query, [/^Tumbler/], []);
  if (answer.found.length || !/^Material not listed/.test(answer.nearTitle)) wrong.push(`${query}: called a match`);
}

/* One thing for another, all ways round. */
const PAIRS = [["napkins", "gloves", /napkin/i, /glove/i], ["foam cups", "paper cups", FOAM, /^Paper cup/], ["latex gloves", "nitrile gloves", /latex/i, /nitrile/i], ["portion cups", "tumblers", /portion cup/i, /tumbler/i], ["88122", "88126", /88122/, /88126/], ["white paper bags", "brown paper bags", /^White/, /^Brown/]];
const SWAPS = ["swap B in for the A", "swap in 2 cs B for A please", "sub in B for A", "switch B in for A", "substitute A with B", "sub A with 2 cs B", "substitute B for A", "swap A for B", "replace A with B", "not A but B", "2 cs A, scratch the A, get B instead", "already have A. looking for B", "A is a no this week, 3 cs B", "returning 2 cs A, need B", "A not today, 2 cs B", "last time A, this time B"];
for (const [a, b, isA, isB] of PAIRS) {
  const put = (text) => text.replace(/\bA\b/g, a).replace(/\bB\b/g, b);
  for (const swap of SWAPS) check(put(swap), [isB], [isA]);
  for (const swap of ["swap in B for A, 2 cs mop heads", "2 cs mop heads, substitute A with B please"]) check(put(swap), [isB, /mop head/i], [isA]);
  for (const asked of ["why is there no B", "how come no B", "you have no B?", "you don't have any B?"]) check(put(asked), [isB], []);
  for (const off of ["86 list: A, B", "86 list: pizza boxes, B", "banned items: A", "not this week: B"]) check(put(off), [], [/./]);
  for (const aside of ["A, skip the fries", "A, no milk this week", "A please, don't be late", "2 cs A, no chicken"]) check(put(aside), [isA], []);
}
for (const [a, b, isA, isB] of PAIRS) for (const said of ["B but please do not include A", "B, please don't include A", "B please exclude A", "B but hold the A", "we don't have any more B can we get 3 cases", "we're out of B, please send 2 cs"]) if (!/^\d/.test(b) || !/^we/.test(said)) check(said.replace(/\bA\b/g, a).replace(/\bB\b/g, b), [isB], [isA]);
for (const [a, b, isA, isB] of PAIRS) if (!/^\d/.test(a)) for (const said of ["out of space for A, need B", "B, we have no room for A", "my other guy brings the A, need B", "B, our supplier already has A", "B (x A)"]) check(said.replace(/\bA\b/g, a).replace(/\bB\b/g, b), [isB], [isA]);
check("napkins, no gloves or any forks", [/napkin/i], [/glove/i, /fork/i]);
check("paper cups, no foam or any plastic", [/^Paper cup/], [FOAM, /plastic/i]);
check("forks, no plastic or anything with wood", [/^Fork/], [/plastic/i, /wood/i]);
check("napkins or any paper towels", [/napkin/i, /paper towel/i], []);
check("my other guy has cheaper napkins, can you match", [/napkin/i], []);
check("paper cups no 12 oz and foam cups no 16 oz", [/^Paper cup.*\| 16/, /^Styrofoam cup.*\| 12/], [/^Paper cup.*\| 12/, /^Styrofoam cup.*\| 16/]);
check("trash bags no black and gloves no latex", [/^Trash bag, clear/, /vinyl/i], [/^Trash bag, black/, /latex/i]);
for (const same of ["no scoops, just dishers", "no trash bags, just garbage bags", "no foam cups, just styrofoam cups", "no hotel pans, just steam table pans"]) check(same, [], [/./]);
check("no cups, just foam cups", [/^Styrofoam cup/], [/^Paper cup/]);
check("no knives, just steak knives", [/steak knife/i], [/^Bread knife/]);
check("last time we got black trash bags, this time clear", [/^Trash bag, clear/], [/black/, /natural/]);
check("need sum napkins n forks 4 da weekend", [/napkin/i, /fork/i], []);

/* Headings in words somebody typed or the list prints. */
for (const query of ["no paper wrapped straws", "9x9 bagasse only no foam", "9 inch styrofoam 1 compartment not 3", "hotel pans no full size or half", "lids no strawless", "8 12 and 16 oz paper cups", "bagasse boxes no foam"]) {
  count += 1;
  const said = heading(search(query), "");
  if (/wrappeds|styrofoams|box box|\b(\w+?)s? \1s?\b/i.test(said) || (/no 3″/.test(said) && !/3 ?(?:in|″|")/.test(query))) wrong.push(`${query}: headed ${said}`);
}

check("cutting boards red and green no blue", [/^Cutting board/], []);
if (!search("cutting boards red and green no blue").found.length) wrong.push("cutting boards red and green no blue: only close");
check("can opener blade only not the whole opener", [/^Can opener blade/], [/^Can opener(?! blade)/]);
if (!/“short”/.test(check("need tongs for the buffet, not the short ones", [/^Tong/], []).say ?? "")) wrong.push("tongs, not the short ones: doesn't say short isn't listed");

/* A no goes on through every "or", "nor", "and" and comma, whichever is said first, until something is wanted. */
const REFUSED = [
  ["cups", ["foam cups", /^Styrofoam cup/], ["paper cups", /^Paper cup/], ["clear cups", /^Clear plastic cup/]],
  ["gloves", ["vinyl gloves", /vinyl/i], ["latex gloves", /latex/i], ["nitrile gloves", /nitrile/i]],
  ["forks", ["plastic forks", /^Plastic fork/], ["wooden forks", /^Wooden fork/], ["salad forks", /^Salad fork/]],
  ["cups", ["8 oz cups", /cup\b.*\| 8 oz/i], ["12 oz cups", /cup\b.*\| 12(?: oz|–)/i], ["16 oz cups", /cup\b.*\| 16 oz/i]],
  ["trash bags", ["33 gal trash bags", /\| 33 gal/], ["45 gal trash bags", /\| 45 gal/], ["55 gal trash bags", /\| 55 gal/]],
  ["plates", ["6 inch plates", /plate.*\| 6″/i], ["9 inch plates", /plate.*\| 9″/i], ["7 inch plates", /plate.*\| 7″/i]],
  ["straws", ["black straws", /straw.*black/i], ["white straws", /straw.*white/i], ["red straws", /straw.*\bred\b/i]],
  ["trash bags", ["black trash bags", /^Trash bag.*black/], ["clear trash bags", /^Trash bag, clear/], ["natural trash bags", /^Trash bag.*natural/]],
  ["knives", ["steak knives", /steak knife/i], ["bread knives", /^Bread knife/], ["paring knives", /^Paring knife/]],
  ["glasses", ["wine glasses", /wine/i], ["shot glasses", /^Shot glass/], ["juice glasses", /^Juice glass/]],
  ["lids", ["dome lids", /^Dome lid/], ["flat lids", /^Flat lid/], ["sipper lids", /sipper/i]],
  ["mop heads", ["forks", /\bfork\b/i], ["spoons", /\bspoon\b/i], ["trash bags", /^Trash bag/]],
];
const NOS = ["no", "dont need", "without", "except", "skip", "we dont want", "not", "don't need any"];
const JOINED = [" or ", " and ", " nor ", ", "];
let at = 0;
for (const [kind, one, two, three] of REFUSED)
  for (const list of [[one, two], [two, one], [one, two, three], [three, one, two]])
    for (const join of JOINED) {
      const no = NOS[(at += 1) % NOS.length];
      const said = list.length === 2 || at % 2 ? list.map(([name]) => name).join(join) : `${list[0][0]}, ${list[1][0]}${join === ", " ? " or " : join}${list[2][0]}`;
      const off = list.map(([, row]) => row);
      const napkins = [/napkin/i];
      check(`${no} ${said}`, [], off);
      const [query, must] = [
        [`napkins, ${no} ${said}`, napkins], [`${no} ${said}, need napkins`, napkins], [`${kind}, ${no} ${said}`, []], [`${no} ${said}, 2 cs napkins`, napkins],
        [`${no} ${said} but i want napkins`, napkins], [`${no} ${said}, just napkins`, napkins], [`${no} ${said} also napkins`, napkins], [`${no} ${said} plus napkins`, napkins],
      ][(at * 3) % 8];
      // "Napkins, no paper cups, foam cups": one thing after the no is wanted.
      if (query === `napkins, ${no} ${one[0]}, ${two[0]}` || query === `napkins, ${no} ${two[0]}, ${one[0]}`) check(query, [...must, off[1]], [off[0]]);
      else check(query, must, off);
    }
for (const [query, must, not] of [
  ["no foam cups or paper cups", [/^Clear plastic cup/], [/^Styrofoam cup/, /^Paper cup/]], ["no paper cups or foam cups", [/^Clear plastic cup/], [/^Styrofoam cup/, /^Paper cup/]],
  ["cups but no foam cups or paper cups", [/^Clear plastic cup/], [/^Styrofoam cup/, /^Paper cup/]], ["napkins, no foam cups or paper cups", [/napkin/i], [/^Styrofoam cup/, /^Paper cup/]],
  ["no foam cups and paper cups", [/^Clear plastic cup/], [/^Styrofoam cup/, /^Paper cup/]], ["no vinyl gloves or latex gloves", [/nitrile/i], [/vinyl/i, /latex/i]],
  ["no 8 oz cups or 12 oz cups", [/\| 16 oz/], [/\| 8 oz/, /\| 12/]], ["no foam cups or paper cups, just clear cups", [/^Clear plastic cup/], [/^Styrofoam cup/, /^Paper cup/]],
  ["we dont want vinyl gloves or latex gloves, only nitrile", [/nitrile/i], [/vinyl/i, /latex/i]], ["no forks, tongs instead", [/^Tong/], [/fork/i]], ["12 oz cups no lids, napkins", [/^Paper cup/, /napkin/i], [/^Dome lid/]],
]) check(query, must, not);
for (const [query, must, not] of [
  ["we dont need any foam plates or paper plates, send bagasse", [/plate, bagasse/], [/foam/i, /^Paper plate/]], ["no small gloves or large gloves", [/GN103-BM/], [/GN103-BL/, /Vinyl-L/, /77872/]],
  ["gloves, no small gloves or xl gloves, 4 boxes", [/Vinyl-L/], [/GL1019/, /GV1006/]], ["skip the straw-less lids and dome lids for the 16 oz clear cups", [/^Clear plastic cup.*16/, /^Flat lid/], [SIPPER, /^Dome lid/]],
  ["trash bags 33 gal, except black bags or clear bags", [/natural.*33 gal/], [/black/, /clear/, /45 gal/]], ["no toilet paper or paper towels or napkins, just gloves", [/gloves/i], [/toilet/i, /towel/i, /napkin/i]],
  ["cutting boards without blue boards, red boards or green boards", [/^Cutting board/], [/PER1218M[GBR]/]], ["i dont want steak knives nor paring knives nor bread knives, need chef knives", [/^Chef/], [/steak/i, /paring/i, /bread/i]],
  ["no hinged foam containers or hinged plastic containers, only bagasse", [/bagasse/], [/foam/i, /plastic/i]], ["3 cs napkins, skip beverage napkins and dinner napkins", [/^Dispenser napkin/], [/^Beverage/, /^Dinner/]],
  ["no wooden spoons and plastic spoons thanks", [/^Spoon, Regal/], [/wooden/i, /plastic/i]], ["no poly gloves or latex gloves for us, nitrile gloves please", [/nitrile/i], [/^Poly/, /latex/i]],
  ["hi balls and pint glasses, no wine glasses or shot glasses", [/^Hi-Ball/, /^Pint/], [/wine/i, /^Shot/]], ["no 2 oz portion cups or 4 oz portion cups, 1 oz only", [/^Portion cup.*\| 1 oz/], [/\| 2 oz/, /\| 4 oz/]],
  ["no black straws, white straws or red straws", [/^Flexible straw/], [/black/i, /white/i, /\bred\b/i]], ["drop the cotton mop heads and rayon mop heads, plus 2 mop handles", [/mop handle/i], [/mop head/i]],
  ["no full size pans or half pans, need 1/3 pans", [/^Steam table pan/], [/88002|88122/]], ["no white paper bags & brown paper bags, 1 cs t-shirt bags", [/^T-shirt bag/], [/paper bag/i]],
  ["paper cups without 8 oz cups or 12 oz cups or 16 oz cups", [/\| 20 oz/], [/\| (?:8|12|16) oz/]], ["dont send dome lids or flat lids. need 98mm sipper lids", [SIPPER], [/^Dome lid/, /^Flat lid/]],
  ["no forks or knives but i do want spoons", [/spoon/i], [/fork/i, /knife/i]], ["no wine glasses or shot glasses, 1 dz mugs", [/mug/i], [/wine/i, /^Shot/]],
]) check(query, must, not);
for (const query of ["no forks or spoons", "no forks, spoons and knives", "skip the gloves or napkins", "no foam cups or paper cups, napkins"]) check(query, [], [/./]);
for (const [query, title] of [["napkins, no foam cups or paper cups", "Napkins, no foam cups or paper cups"], ["no foam cups or paper cups", "Cups, no foam or paper"]]) if (heading(search(query), "").replace(/: \d+ items?$/, "") !== title) wrong.push(`${query}: headed "${heading(search(query), "")}"`);

/* The last check: nothing that prints a refused thing is left, however the no was put. */
for (const [query, must, not] of [
  ["burger boxes, no 3 compartment or 6 inch ones", [/^Hinged container/], [/3 compartments/, /\| 6″/]], ["i need trash bags but not 33 gallon and not 55 gallon", [/45 gal/], [/33 gal/, /55 gal/]],
  ["forks, spoons, no knives or sporks", [/fork/i, /spoon/i], [/knife/i, /spork/i]], ["cold cups 16 oz without lids or straws", [/^Clear plastic cup.*16/], [/\blid/i, /straw/i]],
  ["hi good morning, looking for hotel pans, no full size, no half size, thanks", [/^Steam table pan/], [/88002|88122/]], ["nothing foam please. soup containers and to go boxes", [/^Fold-To-Go/, /^Gourmet/], [/foam/i]],
  ["wine glasses no 8 oz nor 10 oz", [/^Wine/], [/\| (?:8|10) oz/]], ["straws except jumbo and paper wrapped", [], [/jumbo/i, /paper wrapped/i]], ["napkins no cocktail or dinner napkins", [/^Dispenser/], [/^Beverage/, /^Dinner/]],
  ["don't send me black lids or white lids, 12 oz cups with clear lids", [/^Clear plastic cup.*12/], [/black/i, /white/i]], ["aluminum pans, avoid the deep ones and the round ones", [/^Aluminum/], [/deep/i, /round/i]],
  ["no wooden stirrers or wooden chopsticks, need bamboo skewers", [], [/./]], ["cups no 12oz no 16oz no 20oz", [/^Clear plastic cup/], [/\| (?:12|16|20)/]], ["portion cups not foam or paper and not 2 oz", [/^Portion cup/], [/foam/i, /paper/i, /\| 2 oz/]],
  ["anything but styrofoam for takeout containers", [/bagasse/], [/foam/i]], ["9x9 boxes no foam or plastic or black", [/bagasse/], [/foam/i, /plastic/i, /black/i]], ["sheet pans, not half and not quarter", [], [/half/i, /quarter/i]],
  ["we ran out of forks and spoons, no knives needed or napkins", [/fork/i, /spoon/i], [/knife/i, /napkin/i]], ["no foam plates or bowls, 12 oz cups", [/^Paper cup/], [/plate/i, /bowl/i]], ["no black lids, 12 oz cups", [/^Clear plastic cup/], [/\blid/i]],
  ["no glass, 9x9 boxes, 16 oz cups", [/^Hinged/, /cup/i], [/^Pint|^Mug|^Wine/]], ["gloves if no napkins", [/gloves/i], []], ["no 12 inch wrap, 18 inch", [], [/\| 12(?:,|″)/]],
]) check(query, must, not);
/* What they tap goes to Ask without the codes they turned down. */
for (const [query, off] of [["hotel pans no full size", "88002"], ["steam table pans, no full size pans or half pans", "88122"], ["cutting boards without blue boards, red boards or green boards", "PER1218MB"], ["no small gloves or large gloves", "GN103-BL"]]) {
  count += 1;
  const answer = search(query);
  const codes = answer.found.flatMap((one) => JSON.stringify(askFor(one, answer)).match(/"code":"[^"]+"/g) ?? []);
  if (!answer.found.length || codes.includes(`"code":"${off}"`)) wrong.push(`${query}: ${off} goes to Ask`);
}

/* Only nos, to two kinds of thing: nothing is listed. */
for (const query of ["no black lids and dinner napkins", "no black lids or 16 oz cups", "no paper towels or trash bags"]) {
  const answer = check(query, [], [/./]);
  if (answer.chart || answer.parts || !/Ask Evertrade/.test(answer.head ?? "")) wrong.push(`${query}: doesn't offer Ask`);
}
/* A no said another way, or after the thing. */
const [CUPS, BLACK_LID] = [[/^Clear plastic cup \| 16/, /^Paper cup, white \| 16/], [/\blid.*black|C-KDL516/i]];
for (const query of ["black lids can wait, 16 oz cups 5 cs friday", "we ordered black lids by mistake, wanted 16 oz cups", "16 oz cups for the wedding, none of that black lids", "last guy sent black lids, we need 16 oz cups not that", "send 16 oz cups, NOT the black lids ones, those are too big", "i dont want black lids, what about 16 oz cups", "black lids no, 16 oz cups"]) check(query, CUPS, BLACK_LID);
check("vinyl gloves and 16 oz cups please, black lids we still got tons", [...CUPS, /vinyl gloves/i], BLACK_LID);
check("black lids - 2, 16 oz cups - 0, vinyl gloves - 3", [/C-KDL516/, /^Vinyl gloves/], [/\bcup \|/, /^Paper cup|^Clear plastic cup|^Styrofoam cup|^Tumbler/]);
check("Need: napkins. Don't need: forks", [/napkin/i], [/fork/i]);
check("forks no, spoons", [/spoon/i], [/fork/i]);
check("napkins only, straws can wait", [/napkin/i], [/straw/i]);
check("napkins and forks can wait, need 2 cs trash bags", [/^Trash bag/], [/napkin/i, /fork/i]);
check("i cannot use bagasse, 9x9 boxes", [/^Hinged/], [/bagasse/i]);
for (const query of ["napkins, forks and straws can wait", "napkins, straws can wait", "tongs, forks, spoons no"]) check(query, [], [/./]);
check("spoons can wait, forks 2 cs", [/fork/i], [/spoon/i]);
check("latex gloves not needed, nitrile gloves", [/nitrile/i], [/latex/i]);
check("straws - 0, lids - 4", [/\blid/i], [/straw \|/i]);
{
  const ids = (query) => search(query).found.map((one) => one.id).sort().join();
  for (const query of ["is 16 oz cups on the shelf today", "16 oz cups, no fewer than six per pack"]) {
    count += 1;
    if (ids(query) !== ids("16 oz cups")) wrong.push(`${query}: not the same rows as "16 oz cups"`);
  }
  if (!/^These come closest/.test(heading(search("16 oz cups, no fewer than six per pack"), ""))) wrong.push("no fewer than six per pack: not shown as closest");
}

/* A no to one thing never drops another they want. */
const LID = [/C-KDL516/];
for (const [query, must, not] of [
  ["black lids and dinner napkins, no soup containers", [...LID, /^Dinner napkin/], [/container/i]], ["black lids, no soup containers", LID, [/container/i]], ["white lids and beverage napkins, no foil pans", [...LID, /^Beverage/], [/\bpan\b/i]],
  ["black lids and wooden forks, no takeout containers", [...LID, /^Wooden fork/], [/container|box/i]], ["white lids and nitrile gloves, no microwavable containers", [...LID, /^Nitrile/], [/container/i]], ["black lids and steak knives, no portion cups", [...LID, /steak knife/i], [/portion/i]],
  // What takes the place of something else.
  ["instead of black lids what dinner napkins do you recommend", [/^Dinner napkin/], [/\blid/i]], ["what dinner napkins do you recommend instead of black lids", [/^Dinner napkin/], [/\blid/i]], ["instead of foam cups what paper cups do you recommend", [/^Paper cup/], [/foam/i]],
  ["instead of latex gloves what nitrile gloves do you have", [/^Nitrile/], [/latex/i]], ["instead of forks what spoons do you recommend", [/spoon/i], [/fork/i]], ["instead of trash bags what gloves would you suggest", [/glove/i], [/\bbag/i]],
  ["nitrile gloves but latex gloves not needed", [/^Nitrile/], [/latex/i]], ["paper cups but foam cups not needed", [/^Paper cup/], [/foam/i]], ["forks but spoons not needed", [/fork/i], [/spoon/i]], ["black lids but clear lids not needed", LID, [/clear/i]],
  ["napkins, we have dinner napkins, need other options", [/^Dispenser/, /^Beverage/], [/^Dinner/]], ["gloves, we have latex gloves, need other options", [/^Nitrile/], [/latex/i]], ["cups, we have foam cups, need other options", [/^Paper cup/], [/foam/i]],
  ["knives, we have steak knives, need other options", [/^Chef/], [/steak/i]], ["glasses, we have wine glasses, need other options", [/^Pint/], [/^(?:tall )?wine/i]],
  ["toothpicks, no regular toothpicks", [/^Frill/], [/regular/i]], ["forks, no regular gloves", [/fork/i], [/glove/i]],
]) check(query, must, not);
for (const query of ["clear lids but black lids not needed", "clear lids, no black lids"]) {
  const lids = check(query, [], []).chart?.cups.flatMap((cup) => cup.lids.flat()) ?? [];
  if (!lids.length || lids.some((id) => /black|white/i.test(items.find((one) => one.id === id).title))) wrong.push(`${query}: ${lids.length} lids`);
}
/* No listing says it's the regular one, so nobody can tell what that leaves. */
for (const query of ["trash bags, no regular trash bags", "trash bags, not the regular ones", "gloves, no regular gloves", "paper cups, no regular paper cups", "black straws, no normal black straws", "napkins, no standard napkins"]) {
  if (!/Ask Evertrade/.test(check(query, [], [/./]).head ?? "")) wrong.push(`${query}: doesn't offer Ask`);
}

/* One no in an order of several, and every line answers to it. */
for (const [query, must, not] of [
  ["cups, forget foam", [/^Paper cup/], [/foam/i]], ["98 mm flat lid no hole + 2 cases PC1298", [/no hole/, /PC1298/], []], ["Forks x knives", [/fork/i], [/knife/i]], ["forks y knives n", [/fork/i], [/knife/i]], ["gloves y straws n lids y", [/glove/i, /\blid/i], [/straw \||^Straw/]], ["gloves without powder and a case of forks", [/powder free/, /^Plastic fork/], [/^Latex/, /^Poly/]],
  ["lids, no black, plus straws", [/\blid/i, /straw/i], [/\bblack/i, /C9091\(black\)/]], ["12B12, forks, no 12B12", [/fork/i], [/12B12/]], ["5112 and gloves, not 5112", [/glove/i], [/5112/]], ["SJ91, forks, scratch the SJ91", [/fork/i], [/\| SJ91/]],
  ["cups, no foam, and gloves", [/^Clear plastic cup/, /glove/i], [/foam/i]], ["forks and gloves, no latex, and straws", [/fork/i, /^Nitrile/], [/latex/i]], ["2 cs napkins, latex gloves no, 1 cs trash bags", [/napkin/i, /^Trash bag/], [/glove/i]],
  ["2 cs paper plates scratch that 3 cs forks", [/fork/i], [/plate/i]], ["paper plates no good last time, need foam cups", [/^Styrofoam cup/], [/plate/i]], ["5 forks 3 lids 0 straws", [/fork/i, /\blid/i], [/straw \||^Straw/]],
  ["paper plates no cutting boards 6 pack", [/^Paper plate/], [/board/i]], ["all out of space for cutting boards so only paper plates", [/^Paper plate/], [/board/i]], ["2 cs forks, paper plates no good last time, lids", [/fork/i, /\blid/i], [/plate/i]],
]) check(query, must, not);

/* Words in the question form that turn down the item it's about, and words that don't. */
for (const [title, code, words, off] of [
  ["Styrofoam cup", "12B12", "no foam please", true], ["Styrofoam cup", "12B12", "do you have this in paper? no foam cups or plastic cups", true], ["Styrofoam cup", "12B12", "max 8 oz", true], ["Styrofoam cup", "12B12", "no lids needed, 2 cases", false],
  ["Styrofoam cup", "12B12", "what does this cost, and do you have it now?", false], ["Styrofoam cup", "12B12", "no 16 oz, just 12 oz", false], ["Blue vinyl gloves, powder free", "GN103-BL", "no large, medium only", true], ["Blue vinyl gloves, powder free", "GN103-BM", "no large, medium only", false],
  ["Vinyl gloves, powder free", undefined, "no latex", false], ["Vinyl gloves, powder free", undefined, "not vinyl", true],
]) {
  count += 1;
  if (turnsDown(words, [["Item", title], ...(code ? [["Code", code]] : [])]) !== off) wrong.push(`${title} ${code ?? ""}, "${words}": ${off ? "isn't" : "is"} asked about again`);
}
for (const [title, code, asks, stays] of [
  ["Styrofoam cup", "12B12", ["actually I want the paper ones instead", "not this one", "I changed my mind", "never mind, need gloves", "4 cases of forks by Friday", "the 16 oz please", "no 12 oz please", "paper cups please", "5112"],
    ["can I get the 12 oz", "2 cases please", "how many in a box?", "do you have lids for this?", "is it microwave safe", "foam cups 2 cs and 1 cs forks", "do these fit the 98 mm lids", "no rush, by Friday"]],
  ["Plastic fork, white", "U2005W_UPC", ["actually I want the wooden ones instead", "spoons"], ["white plastic forks", "forks"]], ["Blue vinyl gloves, powder free", "GN103-BL", ["medium please", "no large"], ["large please", "2 boxes"]],
]) for (const [list, want] of [[asks, true], [stays, false]]) for (const words of list) {
  count += 1;
  if (turnsDown(words, [["Item", title], ["Code", code]]) !== want) wrong.push(`${title} ${code}, "${words}": ${want ? "isn't" : "is"} asked about again`);
}
count += 1;
if (!turnsDown("no paper", [["Item", "Paper cup, white or generic"], ["Codes", "White: C-K512W, generic: C-K512"]])) wrong.push("a cup in two versions isn't asked about again");

/* Leaving something out of a heading says the thing once. */
for (const [query, title] of [
  ["plates without dividers", "Plates, no dividers"], ["vinyl gloves no small", "Vinyl gloves, no small"], ["paper cups no 24 oz", "Paper cups, no 24 oz"], ["clear cups no 12 oz", "Clear cups, no 12 oz"],
  ["hotel pans no half size", "Hotel pans, no 1/2 size"], ["trash bags no 33 gal", "Trash bags, no 33 gal"], ["portion cups no 2 oz", "Portion cups, no 2 oz"], ["knives no steak knives", "Knives, no steak knives"],
]) {
  count += 1;
  const said = heading(search(query), "").replace(/: \d+ items?$/, "");
  if (said !== title) wrong.push(`${query}: headed "${said}"`);
}

/* What a listing prints: a roll's feet, the wrapper apart from the straw, each size of several, and packs. */
const KARAT = [/^Stirrer straw, Karat/];
for (const [query, must, not] of [
  ["foil roll 12 inch not 200 ft", [/\b221\b/], [/\b216\b/]], ["film wrap 18 not 1000 ft", [/MWL18/], [/^PVC film wrap.*181F/]], ["film wrap 18 not 3000 feet", [/181F/, /MWL18/], [/123F|183F/]], ["foil 12 not 200'", [/\b221\b/], [/\b216\b/]],
  ["napkins, foil 12 not 200 ft, forks", [/napkin/i, /\b221\b/, /fork/i], [/^Aluminum foil.*\b216\b/]], ["cleaver not 6 inch", [/^Cleaver \| 9″/], [/6″/]], ["bread knife 10 not 12", [/^Bread knife \| 10″/], [/12″/]],
  ["slicer knife not 12 inch", [/10, 14″|10″, 14″/], [/\b12″|10, 12/]], ["oven mitts not 17", [/\| 13″ \|/], [/″″|17/]], ["foil sheets not rolls", [/632SG/, /\b635\b/], [/\b216\b/]],
  ["foil pans full deep, lids for them, no half pans", [/5130AP/], [/5112|5122/]], ["gloves 100 per box not 500", [/^Vinyl gloves/], []],
]) check(query, must, not);
for (const query of ["no paper wrapped straws", "straws no paper wrappers please", "straws no paper wrapped thanks"]) {
  const answer = check(query, [/unwrapped/], [/paper wrapped/i]);
  if (answer.found.some((one) => KARAT[0].test(one.title)) || !answer.more.some((part) => /^Wrapping not listed/.test(part.title) && part.items.length === 2)) wrong.push(`${query}: the two that don't say how they're wrapped aren't kept apart`);
}
for (const [query, said] of [["98mm lids no 1000 per case", /^All five 98 mm lids list 1,000\. Ask about smaller packs\./], ["foil roll 12 inch not 200 ft", /no 200 ft/], ["steels not 12 inch", /^(?!.*every)/i]]) {
  count += 1;
  if (!said.test(heading(search(query), ""))) wrong.push(`${query}: headed ${heading(search(query), "")}`);
}

/* Two listings give two lengths. Each stays in the question, before and after a color is picked. */
for (const [query, title, sizes, ask] of [["stirrer straws", /^Stirrer straw/, ["7.5″", "7.75″"], "Is C9100 7.5″ or 7.75″ long?"], ["steak knife", /hardwood/, ["4″", "4¾″"], "Is the SK16 blade 4″ or 4¾″ long?"]]) {
  const answer = search(query);
  const one = answer.found.find((row) => title.test(row.title) && (row.id === 217 || row.id === 82));
  for (const about of [askFor(one, answer), ...(askFor(one, answer).pick?.of.map((each) => each.subject) ?? [])]) {
    count += 1;
    const size = about.rows.find(([label]) => label === "Size")[1];
    if (!sizes.every((each) => size.includes(each)) || !about.rows.some(([label, text]) => label === "Listed note" && /Confirm length/.test(text)) || !about.suggest.startsWith(ask)) wrong.push(`${query}: ${JSON.stringify(about)}`);
  }
}

/* A reason after a no isn't part of it, and it goes to Ask with the rest. */
for (const [query, must, not] of [
  ["9x9 boxes no foam, our customers hate styrofoam", [/bagasse/], [FOAM]], ["gloves but not latex cuz im allergic", [/^Vinyl/, /^Nitrile/], [/latex/i]],
  ["straws, no plastic because of the ban", [/^Paper stir straw/], [/plastic/i]], ["no foam plates pls, we switched", [/bagasse/], [FOAM]],
  ["takeout boxes but plastic is out of the question", [/bagasse/], [/plastic|foam/i]], ["2 cases lids for C-KC16, dome wont work for us", [/^Flat lid/], [/^Dome lid/]], ["takeout boxes, no foam, plastic or bagasse", [/^Fold-To-Go/], [/plastic|foam|bagasse/i]],
  ["trash bags, no clear trash bags", [/^Trash bag.*black/], [/clear/]], ["mop heads, no cotton mop heads", [/^Rayon/], [/^Cotton/]], ["no thanks on gloves, napkins please", [/napkin/i], [/glove/i]], ["paper cups and hair nets are not needed this time, send 2 cs tongs", [/^Tong/], [/^Paper cup|^Hair net/]], ["no dome lids and 16 oz clear cups with lids and napkins", [/^Clear plastic cup.*16/, /^Flat lid/, /napkin/i], [/^Dome lid/]], ["disher no 4.67 oz", [/^Disher #8/], [/^Disher #6/]],
]) check(query, must, not);

/* "No 55 gal" inside a kind is about that kind. */
for (const [group, query, must, not] of [["bags", "no 55 gal", /33 gal/, /55 gal/], ["cups", "no foam", /^Paper cup/, FOAM], ["gloves", "not latex", /^Vinyl/, /latex/i], ["straws", "no paper wrapped", /unwrapped/, /paper wrapped/i], ["wraps", "no 200 ft", /\b221\b/, /\b216\b/], ["glass", "no 12 oz", /oz/, /\| 12 oz/]]) {
  count += 1;
  const rows = shown(search(query, group));
  if (!rows.some((row) => must.test(row)) || rows.some((row) => not.test(row))) wrong.push(`${query} in ${group}: ${rows.length} rows`);
}

/* Every line an order's no covers says so, and an empty one says what isn't there. */
{
  count += 2;
  const none = search("hairnets, chef hats, aprons no black").parts.find((part) => /hairnet/.test(part.title));
  if (none?.none !== "None listed that aren't black.") wrong.push(`hairnets no black: says ${none?.none}`);
  const titles = search("forks knifes spoons not plastic").parts.map((part) => part.title);
  if (titles.length !== 3 || titles.some((title) => !/no plastic$/.test(title))) wrong.push(`forks knifes spoons not plastic: ${titles.join("|")}`);
}

/* One thing after a no is wanted. A joined list, or only a color, a size or a material, is asked about. */
for (const [query, must, not] of [["forks, no knives, straws", [/fork/i, /straw/i], [/knife/i]], ["napkins, no forks, 2 cs straws and gloves", [/napkin/i, /straw/i, /gloves/i], [/fork/i]], ["napkins, no forks, also straws", [/napkin/i, /straw/i], [/fork/i]]]) if (check(query, must, not).choose) wrong.push(`${query}: asks`);
if (!search("forks, no knives, straws").out?.includes("knives")) wrong.push("forks, no knives, straws: doesn't say knives are left out");
for (const [query, said, wanted, first, off] of [
  ["cups, no straws, napkins and gloves", "napkins and gloves", [/napkin/i, /gloves/i], /^Paper cup/, /straw \|/i], ["forks, not spoons, napkins, and 16 oz cups", "napkins and 16 oz cups", [/napkin/i, /^Paper cup.*16 oz/], /fork/i, /spoon/i],
  ["cups, no foam, plastic", "plastic", [/plastic cup/i], /^Paper cup/, FOAM], ["gloves, no latex, vinyl", "vinyl", [/^Vinyl/], /^Poly/, /latex/i], ["cups, no 12 oz, 16 oz", "16 oz", [/\| 16 oz/], /\| 20 oz/, /\| 12 oz/],
]) {
  const like = !/ and /.test(said);
  const open = check(query, [first], [off, ...wanted]);
  if (open.choose?.said !== said || open.choose.picked) wrong.push(`${query}: asks about "${open.choose?.said}"`);
  for (const picked of ["yes", "no"]) {
    count += 1;
    const answer = choose(open, picked);
    const rows = shown(answer);
    if (rows.some((row) => off.test(row)) || wanted.some((each) => rows.some((row) => each.test(row)) !== (picked === "yes")) || (!like || picked === "no" ? !rows.some((row) => first.test(row)) : false)) wrong.push(`${query}, ${choiceSaid(picked, said)}: ${heading(answer, "")}, ${rows.length} rows`);
    if (answer.choose?.picked !== picked || !askAnyway(answer).question.endsWith(`(${choiceSaid(picked, said)})`)) wrong.push(`${query}, ${picked}: asks "${askAnyway(answer).question}"`);
  }
}

/* The list doesn't record stems, or the size of every glove. */
for (const query of ["glasses with stems", "stemmed glasses", "stemware", "long stem wine glasses", "stemmed wine glass", "wine glasses with stems", "glasses without stems"]) {
  const answer = check(query, /without/.test(query) ? [] : [/^Wine/], [/^Hi-Ball/, /^Mug/]);
  if (!/The list doesn't say which glasses have stems\. Ask Evertrade\./.test(`${answer.say ?? ""} ${answer.head ?? ""}`) || answer.found.length) wrong.push(`${query}: doesn't say stems aren't listed`);
}
for (const query of ["large nitrile gloves", "nitrile gloves, small", "large hair net"]) if (!/^Size not listed/.test(check(query, [/nitrile|hair net/i], []).nearTitle ?? "")) wrong.push(`${query}: doesn't say the size isn't listed`);
if (/^Size not listed/.test(check("xl vinyl gloves", [/vinyl/i], []).nearTitle ?? "")) wrong.push("xl vinyl gloves: their sizes are listed");

/* "All 7 for this" brings back the same rows. */
for (const query of ["12 oz cups, 9 inch plates all non foam", "forks, spoons, no plastic", "2 cs forks, steam table pans, 9x9 boxes no foam", "trash bags, gloves", "paper cups no 8 or 12 oz, forks", "no U2005W, forks, napkins"]) for (const part of search(query).parts ?? []) {
  if (part.answer.found.length <= 5) continue;
  count += 1;
  const text = sameSearch(part.title, part.answer);
  if (text && search(text).found.map((one) => one.id).sort().join() !== part.answer.found.map((one) => one.id).sort().join()) wrong.push(`${query}: "${text}" isn't the same rows`);
}

/* Words printed on the list, one in twelve: whatever a word finds, turning it down takes away. */
const SKIP = /^(?:and|the|for|with|its|listing|gives|both|per|each|from|not|only|size|assorted|sold|separately|one|two|three|four|five|six|seven|mic|mil|ply|lids?|compartments?|holes?|black|white|blue|red|green|yellow|tan|brown|purple|ice|half|full|cups?|powder|pallet|china|japan)$/;
const names = ["bags", "cups", "lids", "knives", "forks", "spoons", "straws", "gloves", "napkins", "plates", "boxes", "tongs", "pans", "pads", "glasses", "tumblers", "bowls", "aprons", "brooms", "turners"];
let turn = 0;
for (const name of names) {
  const words = new Set(items.filter((one) => new RegExp(`\\b${name.replace(/ves$/, "f?e?").replace(/es$|s$/, "")}`, "i").test(one.title)).flatMap((one) => one.title.toLowerCase().match(/[a-z][a-z-]{3,}/g) ?? []));
  for (const word of words) {
    if (SKIP.test(word) || name.startsWith(word.slice(0, 3)) || (turn += 1) % 12) continue;
    count += 1;
    const [yes, no] = [search(`${word} ${name}`), search(`${name} no ${word}`)];
    const back = shown(no).filter((row) => yes.found.some((one) => row.startsWith(`${one.title} |`)) && new RegExp(`\\b${word}\\b`, "i").test(row));
    if (yes.found.length && back.length) wrong.push(`${name} no ${word}: shows ${back[0]}`);
  }
}

/* Asked again about what they tapped, only when their words turn it down. */
const row = (title, code, size) => [["Item", title], ["Size", size], ["Code", code]];
const [SJ91, PAN] = [row("Hinged container, styrofoam, 1 compartment", "SJ91", "9″"), row("Steam table pan", "88122", "½, 2½″ deep")];
for (const [query, rows, want] of [
  ["no foam actually", SJ91, true], ["actually no foam", SJ91, true], ["no foam actually", row("Hinged container, bagasse, 1 compartment", "KE-BHC99-1C", "9″ × 9″"), false], ["sorry, i meant 6 inch deep", PAN, true], ["i meant 6 inch deep", PAN, true],
  ["2 1/2 inch deep please", PAN, false], ["i meant to ask if it's in stock", PAN, false], ["is it 6 inch deep?", PAN, false], ["bread knife 10 not 12", row("Bread knife", "PCB15510/12", "10″"), false],
  ["cups, no straws, napkins and gloves (I want napkins and gloves)", row("Dinner napkin, white, 2-ply", "KN-D1517-2W", "15″ × 17″"), false], ["cups, no straws, napkins and gloves (no napkins and gloves)", row("Dinner napkin, white, 2-ply", "KN-D1517-2W", "15″ × 17″"), true],
  ["foil roll 12 inch not 200 ft", row("Aluminum foil", "216", "12 × 200, 12 per case"), true], ["gloves but not latex cuz im allergic", row("Blue vinyl gloves, powder free", "GN103-BL", "M, L"), false],
]) {
  count += 1;
  if (turnsDown(query, rows) !== want) wrong.push(`${query} on ${rows[0][1]}: ${want ? "doesn't ask" : "asks"}`);
}

console.log(wrong.length ? `${wrong.join("\n")}\n\n${wrong.length} wrong of ${count}` : `${count} searches, all right.`);
process.exitCode = wrong.length ? 1 : 0;
