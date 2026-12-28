/**
 * How people write an order: one thing swapped for another, a note at the end, a story with the order inside it,
 * parts that belong to the item before them, and long pastes. What they ask for is shown and what they turn down never is.
 * Run: node src/sites/evertrade/notes.test.mjs
 */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const { outputFiles } = await build({ stdin: { contents: 'export { search, heading } from "./search"', resolveDir: here, loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node", external: ["react"] });
const { search, heading } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text.replace(/^import .* from "react";$/m, "const createContext = () => ({}), useContext = () => null;")).toString("base64")}`);
const { items } = JSON.parse(readFileSync(`${here}data/items.json`, "utf8"));
const byId = new Map(items.map((one) => [one.id, one]));

/** Two things on the list, and the words in a title that make a row one of them. */
const PAIRS = [["napkins","gloves","Napkin|napkin","Glove|glove"],["foam cups","bagasse plates","tyrofoam cup","late"],["forks","tongs","[Ff]ork","Tong"],["trash bags","aprons","Trash bag","pron"],["paper towels","mop heads","towel","[Mm]op"],["tongs","portion cups","Tong","ortion cup"],["straws","cutting boards","[Ss]traw","utting board"],["knives","squeeze bottles","[Kk]ni(fe|ves)","queeze"],["clear cups","paper bags","lear.*(cup|umbler)|umbler","aper bag"],["dome lids","foam cups","ome lid","tyrofoam cup"],["chopsticks","dinner napkins","hopstick","inner napkin"],["foil pans","nitrile gloves","luminum|Foil","itrile"]];
/** How it's said, and which of the two should show: "b" is only the second, "a!" is the first with nothing beside it, "0" is neither. */
const SAID = {
  "A(no) B(yes)":"b",
  "A: no B: yes":"b",
  "A=no B=yes":"b",
  "A no B yes":"b",
  "minus A: 2 cs B":"b",
  "w/o A: B 2":"b",
  "minus A, 2 cs B":"b",
"2 cs A before Friday":"a",
  "2 cs A, call before delivery - ask for Joe":"a",
  "5 cs A. Invoice to Joe's Diner":"a",
  "im a private chef need 2 A":"a",
  "B instead of A":"b",
  "instead of A, B":"b",
  "instead of A can we get B":"b",
  "swap A for B":"b",
  "replace A with B":"b",
  "no A, B instead":"b",
  "A is too expensive, B instead":"b",
  "don't swap A for B":"0",
  "you sent B instead of A":"0",
  "2 cs A, no substitutes":"a!",
  "2 cs A, no substitutions":"a!",
  "A, no alternatives":"a!",
  "get rid of the A, add B":"b",
  "circle k tamuning A 2 cs":"a",
  "A deliver to Pay-Less Maite":"a",
  "no pizza cutters just A and B":"ab",
  "3 cs A for Friday. Call Mike.":"a",
  "3 cs A. Call Mike.":"a",
  "A and B, no ice":"ab",
  "A and B, no labels":"ab",
  "A and B, no lids":"ab",
  "A and B, no stickers":"ab",
  "we never use A. what B do you have":"b",
  "A next week, B now":"b",
  "A next month, B now":"b",
  "need supplies for fiesta this weekend: A, B":"ab",
  "need supplies for a wedding saturday: A, B":"ab",
  "A(yes) B(no)":"a",
  "switch from A to B":"b",
  "no more A, B instead":"b",
  "A out, B in":"b",
  "trade A for B":"b",
  "2 cs A by Friday. Bill to Proa.":"a",
  "2 cs A after Monday":"a",
  "A and B, no bags":"ab",
  "A and B, no napkins":"ab",
  "A and B, no straws":"ab",
  "2 cs A 3 cs B, no receipts":"ab",
  "2 cs A. Attn: Maria":"a",
  "A, B. Text me when ready.":"ab",
  "last time A, this time B":"b", "last week 2 cs A, this week 3 cs B":"b", "A last time, B this time":"b", "last month we got A, this month B":"b", "last order was A, now B":"b",
  "besides A we also need B":"ab", "besides A we need B too":"ab", "A if you have it, if not B":"ab", "B if no A":"ab",
  "do not include A with my B":"b", "the customers dont like A, send B":"b", "nobody buys A, send B":"b", "B exclude A":"b", "B except A":"b",
  "2 cs B. no A":"b", "I need B. Please leave out A and candles":"b", "B. skip the A":"b", "no A or candles just B":"b",
  "got A, wanted B":"b",
  "you sent A, we ordered B":"b",
  "yes to B, no to A":"b",
  "send B. not the A one":"b",
  "B, not the A ones":"b",
  "dont want to run out of A this weekend":"a",
  "we dont have any A left for the weekend":"a",
  "not a huge order, just 2 cs A and 1 B":"ab",
  "4 cs A no subs for Tumon cafe Friday":"a",
  "no problem if out of A, 2 cs B is fine":"b",
  "we got A last week so this week only B":"b",
  "A, no longer needed. 5 cs B":"b",
  "A not needed. 5 cs B":"b",
  "5 cs B. A later":"b",
  "5 cs B, A next week":"b",
  "B, no A, plus forks and candles":"b",
  "looking for the A":"a",
  "looking for A in cases":"a",
  "we got A but wanted B":"b",
  "5 cs B, A later":"b",
  "5 cs A, B later":"a",
  "cancel A. keep B":"b",
  "keep B, cancel A":"b",
  "A no longer needed, just B":"b",
  "A no longer needed":"0",
  "don't want to run out of A":"a",
  "dont want to run out of A, send 2 cs":"a",
  "not a huge order, just A and B":"ab",
  "not a huge order: 2 cs A":"a",
  "B, no A, plus forks":"b",
  "B, no A, plus aprons":"b",
  "B other than A":"b",
};
const wrong = [];
let count = 0;
const rowsOf = (answer) => [...answer.found, ...answer.near, ...answer.more.flatMap((part) => part.items), ...(answer.chart ? [...answer.chart.sold, ...answer.chart.lids, ...answer.chart.cups.flatMap((cup) => cup.ids.map((id) => byId.get(id)))] : []), ...(answer.parts ?? []).flatMap((part) => rowsOf(part.answer))];

for (const [a, b, isA, isB] of PAIRS)
  for (const [said, want] of Object.entries(SAID)) {
    const left = / no (bags|napkins|straws|lids)$/.exec(said)?.[1].slice(0, -1);
    // "Napkins and gloves, no napkins" is a different question, asked in another file.
    if (left && (a + b).includes(left)) continue;
    count += 1;
    const query = said.replace(/\bA\b/g, "\u0001").replace(/\bB\b/g, b).replaceAll("\u0001", a);
    const answer = search(query);
    const rows = rowsOf(answer).map((one) => one.title);
    const [first, second] = [new RegExp(isA), new RegExp(isB)];
    const shown = [rows.some((one) => first.test(one)), rows.some((one) => second.test(one))];
    const alone = (one, other) => first.test(one) && !other.test(one);
    if (want === "0" ? rows.length : want === "ab" ? !shown[0] || !shown[1] : want === "b" ? !shown[1] || rows.some((one) => alone(one, second)) : !shown[0]) wrong.push(`${query}: shows ${[...new Set(rows)].slice(0, 4).join(", ") || "nothing"}`);
    if (want === "ab" && answer.out?.length) wrong.push(`${query}: says it left out ${answer.out.join(", ")}`);
    if (want === "a!" && (answer.near.length || answer.more.length)) wrong.push(`${query}: shows something close beside it`);
    if (left && rows.some((one) => new RegExp(`\\b${left}s?$|^${left}`, "i").test(one))) wrong.push(`${query}: shows ${left}s`);
  }

/** What's typed, what has to show, and what can't. */
const SHOWS = [
  ["our server broke 10 wine glasses, need more", /wine/i, /napkin|beer/i],
  ["portion cups 2 oz, lids too, for sauces to go", /portion cup/i, /^Fold/],
  ["can opener, one that sits on the counter not a handheld one", /^Countertop can opener/, /^Manual/],
  ["paper bags, dishers, #8 and #12", /^Disher/, /#1 |^Can|screw/i],
  ["paper straws, individually wrapped, not giant", /^Jumbo paper straw/, /giant/i],
  ["bowls, no foam, soup size 32 oz", /bowl|container/i, /styrofoam/i],
  ["cutting boards, one of every color you got", /^Cutting board/, /knife/i],
  ["we're low on dinner forks, the regal ones", /Regal/, /Pebbled|Dominion|knife/],
  ["aprons, black if possible", /apron/i, /disposable/i],
  ["squeeze bottles 12 oz clear, and ketchup ones 8 oz", /ketchup/, /portion/i],
  ["a few squeeze bottles", /^Squeeze bottle/, /^Tong/],
  ["aprons 2. No trash bags", /apron/i, /trash/i],
  ["swap the 12 oz cups for 16 oz", /cup/i, /^Lid/],
  ["dome lids, no foam cups", /dome lid/i, /^Styrofoam cup/],
  ["12 oz cups, spare me the foam", /cup/i, /styrofoam/i],
  ["clear cups no 12, 16 or 20 oz", /clear/i, /^Lid/],
  ["cookie sheets full size", /pan|sheet|liner/i, /^Fork/],
  ["last time we got napkins and forks, this time gloves", /glove/i, /napkin|fork/i],
  ["last time napkins, this time gloves and forks", /fork/i, /napkin/i],
  ["thermometer to check chicken", /^Pocket test/, /^Refrigerator/],
  ["replace 6 broken hi-ball glasses", /Hi-Ball/, /wine/i],
  ["clean up supplies: broom, dust pan, mop, bucket", /dust pan/i, /napkin|frying/i],
  ["serving trays, square not round", /tray/i, /round/i],
  ["black plastic cutlery", /^Plastic fork/, /^Dinner/],
  ["hairnets for 30 staff, brown or black", /^Hair net, black/, /glove/i],
  ["a red cutting board for raw meat and a green one for veggies", /^Cutting board/, /knife/i],
  ["wine glasses 16 oz or close to it", /^Wine/, /beer/i],
  ["beer mugs, glass not plastic", /mug/i, /^Beverage|^Wine/],
  ["salt and pepper shakers for 20 tables", /^Salt and pepper/, /cocktail/i],
  ["butter knives, stainless, nothing fancy", /^Dinner knife/, /^Carving|^Jumbo|^Chef/],
  ["tumblers, clear or blue, no red", /clear|blue/, /red/],
  ["skip the vinyl, need aprons", /apron/i, /vinyl/i],
  ["no clear and black trash bags", /^Trash bag/, /clear|black/],
  ["other tongs than plastic", /^Tong, stainless/, /plastic/i],
  ["anything but latex gloves", /^Vinyl/, /latex/i],
  ["clear cups or paper cups in 16oz", /^Clear plastic cup/, /^Lid/],
  ["other cups than foam ones", /^Paper cup/, /styrofoam|foam/i],
  ["paper bags too", /paper bag/i, /toothpick/i],
  ["toothpicks with the frills, no plain ones", /^Frill/, /^Toothpick, regular/],
];
for (const [query, has, never] of SHOWS) {
  count += 1;
  const rows = rowsOf(search(query)).map((one) => one.title);
  if (!rows.some((one) => has.test(one)) || rows.some((one) => never.test(one))) wrong.push(`${query}: shows ${[...new Set(rows)].slice(0, 5).join(", ") || "nothing"}`);
}

/** The words above the rows. */
const HEADED = [
  ["knives, no steak knives", "Knives, no steak knives"], ["glasses, no wine glasses", "Glasses, no wine glasses"], ["film wrap, not the meat one", "Film, no meat film"],
  ["foil pans half, not shallow", "1/2 foil pans, no shallow pans"], ["flatware forks, no dominion no regal", "Flatware forks, no Dominion or Regal forks"], ["chef knives white handle only", "Chef knives, white handles only"],
  ["forks but not salad forks, not plastic", "Forks, no plastic or salad forks"], ["togo boxes no bagasse", "To-go boxes, no bagasse"], ["takeout containers with 3 compartments, not foam", "3-compartment takeout containers, no foam"],
];
for (const [query, title] of HEADED) {
  count += 1;
  const said = heading(search(query), "").replace(/: \d+ items?$/, "");
  if (said !== title) wrong.push(`${query}: headed "${said}"`);
}
/** Each part of an order is headed with the name of a thing, never with the talk around it. */
const PARTS = [
  ["we go thru like 5 cases of paper towels a month and 2 cs napkins", "5 cases of paper towels|2 cs napkins"], ["2 cases gloves avoid latex, 3 cases plates omit foam", "Gloves, no latex|Plates, no foam"],
  ["our espresso machine finally came in, whats your price on 8oz paper cups", "8oz paper cups"], ["just checking if you have mop heads and handles", "Mop heads|mop handles"],
  ["i'm comparing suppliers, whats your price on trash bags 40x48 and gloves", "Trash bags 40x48|gloves"], ["forks: exclude plastic, 4 cases; spoons: 2 cases", "Forks, no plastic|spoons: 2 cases"],
];
for (const [query, titles] of PARTS) {
  count += 1;
  const said = (search(query).parts ?? []).map((part) => part.title).join("|");
  if (said !== titles) wrong.push(`${query}: headed ${said}`);
}

/** A 5,000-character paste of anything is read in under two seconds of processor time. */
const NAMES = ["paper cups", "foam plates", "trash bags 33 gal", "gloves large", "napkins", "forks", "knives", "tongs 12 inch", "mop heads", "cutting boards red", "aprons", "lids 98mm", "deli containers", "straws", "squeeze bottles", "portion cups 2 oz"];
const filled = (part) => {
  let text = "";
  for (let i = 0; text.length < 5000; i += 1) text += part(i);
  return text.slice(0, 5000);
};
const LONG = [
  (i) => `${NAMES[(i * 3) % 16]} not ${["red", "plastic", "china", "foam", "large"][i % 5]} `, (i) => `item${(i * 7919) % 977} word${i} thing `, (i) => `${(i % 9) + 1} cs KC${500 + i * 13}W, `,
  (i) => `${NAMES[i % 16]} ${["12 oz", "no lids", "black only", "not large", "x4", "(no)", "yes"][i % 7]}${[", ", " ", ". ", "; ", "\n"][i % 5]}`, (i) => `${NAMES[i % 16]} instead of ${NAMES[(i * 5) % 16]} `,
  (i) => `${"abcdefghijklmnopqrstuvwxyz"[i % 26]}${"aeiou"[i % 5]}${"bcdfghjklm"[(i * 3) % 10]}${"aeiou"[(i * 7) % 5]}${"npqrst"[i % 6]}, `, () => "no red no green ", () => "square box only ", () => "round plates only, ", () => "swap napkins for gloves, ", () => "napkins no gloves yes ",
];
for (const part of LONG) {
  count += 1;
  const before = process.cpuUsage();
  search(filled(part));
  const { user, system } = process.cpuUsage(before);
  if (user + system > 2e6) wrong.push(`${part(0)}… took ${((user + system) / 1e6).toFixed(1)} s`);
}

console.log(wrong.length ? `${wrong.join("\n")}\n\n${wrong.length} wrong of ${count}` : `${count} searches, all right.`);
process.exitCode = wrong.length ? 1 : 0;
