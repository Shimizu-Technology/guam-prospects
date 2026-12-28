/**
 * A "no" that comes after several names, short words, places off Guam, and talk that names nothing to buy. Run: node src/sites/evertrade/heard.test.mjs
 * The kinds are told apart by the item text itself, not by the search.
 */
import { build } from "esbuild";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const { outputFiles } = await build({ stdin: { contents: 'export { search, heading, askAnyway } from "./search"', resolveDir: here, loader: "ts" }, bundle: true, write: false, format: "esm", platform: "node", external: ["react"] });
const { search, heading, askAnyway } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text.replace(/^import .* from "react";$/m, "const createContext = () => ({}), useContext = () => null;")).toString("base64")}`);
const { items } = JSON.parse(readFileSync(`${here}data/items.json`, "utf8"));
const byId = new Map(items.map((one) => [one.id, one]));

const ALL = process.argv[2] === "every";
const PAIRS_ONLY = process.argv[2] === "pairs";
const wrong = [];
let count = 0;
const fail = (query, what) => wrong.push(`${JSON.stringify(query)}: ${what}`);
const each = (answer) => (answer.parts ? answer.parts.map((part) => part.answer) : [answer]);
const shown = (answer) => each(answer).flatMap((one) => [...one.found, ...one.near, ...one.more.flatMap((part) => part.items), ...(one.chart ? [...one.chart.sold, ...one.chart.lids, ...one.chart.cups.flatMap((cup) => [...cup.ids, ...cup.lids.flat()].map((id) => byId.get(id)))] : [])]);
const found = (answer) => each(answer).flatMap((one) => [...one.found, ...(one.chart ? one.chart.cups.flatMap((cup) => cup.ids.map((id) => byId.get(id))) : [])]);
const names = (all) => all.map((one) => one.title).join("; ").slice(0, 200);

/* ---------- 1. A no after the names covers every one of them ---------- */
const KINDS = { gloves: /\bgloves?\b/i, napkins: /\bnapkins?\b/i, forks: /\bfork\b/i, straws: /\bstraws?\b(?! (?:hole|slot))/i, bowls: /\bbowl\b/i, "paper cups": /^Paper cup/i, "hair nets": /hair ?net/i, tongs: /\btongs?\b/i };
const isOf = (kind) => (one) => KINDS[kind].test(`${one.title} ${/kit/i.test(one.title) ? (one.detail ?? "") : ""}`) && !/^Lid|dispenser for/i.test(one.title);
const alone = Object.fromEntries(Object.keys(KINDS).map((kind) => [kind, found(search(kind))]));
const PHRASES = [" are off the list", " are a no go", " are out", " didn't sell", " are the ones we don't want", " are the ones i dont want", " are not needed this time", " r a no-go"];
const JOINERS = [" and ", " or ", " & ", "/", ", "];
const groups = [];
const kinds = Object.keys(KINDS);
for (const a of kinds) for (const b of kinds) if (a !== b) groups.push([a, b]);
for (const a of kinds.slice(0, 6)) for (const b of kinds.slice(0, 6)) for (const c of kinds.slice(0, 6)) if (a !== b && b !== c && a !== c) groups.push([a, b, c]);
const ORDERS = [
  (no) => no,
  (no, want) => `${no}, send 2 cs ${want}`,
  (no, want) => `${no}. ${want} please`,
  (no, want) => `${no}\n${want}`,
  (no, want) => `2 cs ${want}, ${no}`,
  (no, want) => `need ${want}. ${no}`,
  (no, want) => `${no} so just send 3 cases ${want} thanks`,
];
const spans = (all, joiner) => (all.length === 3 && joiner !== "/" && joiner !== ", " ? [`${all[0]}, ${all[1]}${joiner}${all[2]}`, all.join(joiner)] : [all.join(joiner)]);
function refuses(query, refused, want) {
  count += 1;
  const answer = search(query);
  const seen = [...shown(answer), ...(answer.held ? shown(answer.held) : [])];
  const bad = seen.filter((one) => refused.some((kind) => isOf(kind)(one)));
  if (bad.length) return fail(query, `shows ${names(bad)}`);
  if (!want) return seen.length ? fail(query, `asks for nothing and shows ${names(seen)}`) : undefined;
  const right = alone[want].filter((one) => !refused.some((kind) => isOf(kind)(one)));
  const got = found(answer);
  if (right.some((one) => !got.includes(one)) || got.some((one) => !right.includes(one))) fail(query, `shows ${got.length} of ${right.length} ${want}: "${heading(answer, "")}"`);
}
let turn = 0;
for (const all of PAIRS_ONLY ? [] : groups)
  for (const joiner of JOINERS)
    for (const list of spans(all, joiner))
      for (const phrase of PHRASES) {
        turn += 1;
        const others = kinds.filter((kind) => !all.includes(kind));
        // Every pair with every joiner and phrase, and the orders in turn. A quarter of the threes. `every` as an argument runs them all.
        if (!ALL && all.length === 3 && turn % 4) continue;
        const orders = ALL ? ORDERS : [ORDERS[(turn + (turn >> 3)) % ORDERS.length]];
        for (const order of orders) {
          const want = others[turn % others.length];
          // A list of commas before it could be the order: "2 cs forks, gloves, napkins are out". That one is asked about.
          if (joiner === ", " && order === ORDERS[4]) continue;
          refuses(order(list + phrase, want), all, order === ORDERS[0] ? undefined : want);
        }
      }
for (const no of ["skip", "no", "none", "cancel", "not needed", "skip it"]) {
  for (const [a, b, c] of groups.filter((all) => all.length === 3)) {
    turn += 1;
    if (turn % 5) continue;
    const two = search(`${a} (${no}), ${b}, ${c}`);
    const mid = search(`${b}, ${a} (${no}), ${c}`);
    for (const [query, answer] of [[`${a} (${no}), ${b}, ${c}`, two], [`${b}, ${a} (${no}), ${c}`, mid]]) {
      count += 1;
      const bad = shown(answer).filter((one) => isOf(a)(one));
      if (bad.length) fail(query, `shows ${names(bad)}`);
      if (answer.parts?.length !== 2 || answer.also) fail(query, `${heading(answer, "")}, ${answer.parts?.length} lines, also ${answer.also}`);
    }
    refuses(`${a}, ${b} (skip both), ${c}`, [a, b], c);
    refuses(`${a} & ${b} (${no}), ${c}`, [a, b], c);
  }
}
/** Out of them, so they need them. */
for (const [a, b] of groups.filter((all) => all.length === 2))
  for (const out of ["sold out here", "all sold out", "running low", "out of stock"]) {
    const query = `${a} and ${b} are ${out}, send 2 cases`;
    count += 1;
    const answer = search(query);
    if (answer.parts?.length !== 2 || each(answer).some((one) => !one.found.length && !one.chart) || answer.also || answer.unclear) fail(query, `${heading(answer, "")}, ${answer.parts?.length} lines, also ${answer.also}`);
  }

/* ---------- 2. Read by hand ---------- */
const titles = (answer) => found(answer).map((one) => one.title);
const every = (test) => (answer) => found(answer).length > 0 && shown(answer).every((one) => test.test(one.title));
const exact = (answer) => each(answer).every((one) => (one.found.length || one.chart) && !one.near.length && !one.left) && !answer.also;
const noNoon = (answer) => !/noon|12 PM|same-day/i.test(JSON.stringify([answer.head, answer.say]));
for (const [query, ...tests] of [
  ["dome lids are a no go, send 16 oz cups and lids", (answer) => shown(answer).length > 3 && !shown(answer).some((one) => /dome/i.test(one.title))],
  ["paper cups are out, send 16 oz cups", (answer) => found(answer).length > 1 && !shown(answer).some((one) => /^paper cup/i.test(one.title))],
  ["foam and plastic are a no go, need 12 oz cups", (answer) => shown(answer).length > 0 && !shown(answer).some((one) => /foam|plastic/i.test(one.title))],
  ["2 cs forks and gloves are out", (answer) => !shown(answer).length], ["are the gloves and napkins out?", (answer) => !answer.held || !answer.held.unclear],
  ["if gloves are out, send napkins", (answer) => !shown(answer).some((one) => /glove/i.test(one.title)) || answer.parts?.length === 2],
  ["gloves are out, send 2 cases", (answer) => !shown(answer).length], ["those are out, send forks", (answer) => !answer.found.length || every(/fork|kit/i)(answer)],
  ...["Saipan", "Rota", "Tinian", "Palau", "Chuuk", "Pohnpei"].flatMap((place) => [
    [`do u deliver to ${place.toLowerCase()}`, noNoon, (answer) => answer.head === `Ask Evertrade about ${place}`, (answer) => !shown(answer).length],
    [`can you ship 2 cs napkins to ${place}?`, noNoon, every(/napkin|kit/i), (answer) => answer.head === `Ask Evertrade about ${place}`, (answer) => askAnyway(answer).question.includes(place)],
    [`we're in ${place}, need gloves`, noNoon, every(/glove/i)],
  ]),
  ["do you deliver to Saipan and Rota", (answer) => answer.head === "Ask Evertrade about Saipan and Rota"],
  ["do you deliver to Tumon", (answer) => !noNoon(answer)], ["do u deliver", (answer) => !noNoon(answer)], ["do yall deliver to dededo", (answer) => !noNoon(answer)],
  ["2 cs forks, 1 cs napkins for our new place in Tumon. Opening Jan 15. Thanks! - Ben", (answer) => answer.parts.length === 2 && !answer.also],
  ["2 cs forks. We don't have a wholesale account yet", exact], ["2 cs forks. Thanks - Ben", exact], ["2 cs forks, 1 cs napkins. Thank you, Maria", exact], ["forks\nnapkins\nour grand opening is in March", exact],
  ["gloves. We're a new customer", exact], ["2 cs forks - napkins", (answer) => answer.parts?.length === 2],
  ["something to scoop rice, like a #8 or #10", (answer) => titles(answer).length === 2, every(/^Disher #(?:8|10),/)], ["something to scoop rice", every(/disher|scoop/i)],
  ["napkin holder refill napkins", every(/^Dispenser napkin/)], ["refills for the napkin holder", every(/^Dispenser napkin/)], ["napkin dispenser", (answer) => shown(answer).some((one) => /^Dispenser for/.test(one.title))],
  ["stuff to clean the grill", every(/grill|griddle/i), (answer) => !shown(answer).some((one) => /mitt/i.test(one.title))], ["something to clean the oven with", every(/oven/i)],
  ["are the bagasse ones ok for hot soup", every(/bagasse/i), (answer) => answer.head === "Ask Evertrade about hot soup"],
  ["gloves are out. napkins too", (answer) => !shown(answer).length && !answer.held], ["gloves are a no go, same with napkins. 2 cs forks", (answer) => !shown(answer).length && !answer.held],
  ["C-KC16 is off the list, send C-KC12", (answer) => titles(answer).length === 1 && /^Clear plastic cup$/.test(titles(answer)[0])],
  ["the 16 oz and 20 oz cups are out, send 12 oz cups", (answer) => titles(answer).length > 2 && found(answer).every((one) => /12/.test(one.size))],
  ["cups are out, send lids", (answer) => titles(answer).length > 20 && !shown(answer).some((one) => /cup/i.test(one.title) && !/lid/i.test(one.title))],
  ["2 cs gloves, make that 3", (answer) => !answer.parts && every(/glove/i)(answer)], ["2 cs gloves and 1 cs forks, make that 2 cs napkins", (answer) => !shown(answer).length],
  ["2 cs plastic forks, make that wooden forks", (answer) => titles(answer).join() === "Wooden fork"], ["2 cs forks, make it quick please", exact],
  ["forks, gloves I don't need", (answer) => !shown(answer).length], ["paper or plastic cups", (answer) => !answer.parts && shown(answer).every((one) => /cup|tumbler/i.test(one.title))], ["cups or bowls but not foam", (answer) => answer.parts.length === 2 && !shown(answer).some((one) => /foam/i.test(one.title))],
  ...["gloves and napkins got cut from the menu, 2 cs forks please", "napkins? we have tons. send forks", "gloves, napkins: hard no. forks please", "gloves nah, forks", "napkins, we still have plenty, send forks", "gloves and napkins are dead to us, send forks", "gloves aren't happening, forks please"].map((query) => [query, every(/fork|cutlery kit/i), (answer) => titles(answer).length > 9]),
  ["we have tons of guests, send napkins", every(/napkin|kit/i)], ["tons", (answer) => shown(answer).length > 0],
  ["skip the plastic forks, wooden ones please", (answer) => titles(answer).join() === "Wooden fork"], ["paper cups are out, plastic ones please", (answer) => !shown(answer).some((one) => /^paper/i.test(one.title)), (answer) => titles(answer).length > 9],
  ["gloves, napkins and forks, just the second one", (answer) => !shown(answer).length], ["2 cs forks, please don't skip the napkins", exact, (answer) => answer.parts.length === 2],
  ["napkins, scratch the gloves and 2 cs forks please", (answer) => answer.parts.length === 2 && answer.out.join() === "gloves"], ["drop 2 cs napkins from my order, add forks", every(/fork/i)],
  ["u got forks, napkins", (answer) => answer.parts.map((part) => part.title).join() === "forks,napkins"], ["Napkins - 2 cs", exact], ["scratch pads", (answer) => !answer.out],
  ["foam plates we're drowning in, need 3 cases napkins", every(/napkin|cutlery kit/i)], ["take out box", (answer) => answer.found.length > 9 && !answer.out], ["take out the gloves, send forks", every(/fork|cutlery kit/i)],
  ["2 cs 8 oz Hi-Ball + 2 cs non-stick frying pan", (answer) => answer.parts?.length === 2 && !answer.out], ["trash bags, black is out", (answer) => shown(answer).length > 0 && !shown(answer).some((one) => /black/i.test(one.title))],
  ["2 cs paper cups and 2 cs foam cups, drop the foam ones", every(/^paper cup/i), (answer) => answer.out.join() === "foam cups"], ["napkins not karat, straws not karat", (answer) => answer.parts?.length === 2],
  ["forks, knives, spoons. actually no knives", (answer) => answer.parts.map((part) => part.title).join() === "forks,spoons" && answer.out.join() === "knives"], ["gloves, napkins. forks are out", (answer) => answer.parts.map((part) => part.title).join() === "gloves,napkins"],
  ["scoop 8 or 10 cases", (answer) => !answer.parts],
]) {
  const answer = search(query);
  tests.forEach((test, i) => {
    count += 1;
    if (!test(answer)) fail(query, `check ${i + 1}: "${heading(answer, "")}" ${answer.head ?? ""} | ${answer.say ?? ""} | ${names(shown(answer))} also ${answer.also}`);
  });
}

/* ---------- 3. Short words read the same as the long ones ---------- */
const rows = (answer) => JSON.stringify([heading(answer, ""), answer.head, answer.say, each(answer).map((one) => [one.found.map((it) => it.id), one.near.map((it) => it.id), one.chart])]);
for (const thing of ["napkins", "16 oz cups", "16 oz clear cups with dome lids", "forks and spoons", "9x9 boxes", "hair nets", "C-KC16", "large gloves, no latex", "gluten"])
  for (const [short, long] of [["do u have", "do you have"], ["u got", "do you have"], ["do yall have", "do you have"], ["do y'all carry", "do you carry"], ["yall got any", "do you have any"], ["can u send", "can you send"], ["how much r ur", "how much are your"], ["r ur", "are your"], ["what r the", "what are the"], ["can i get ur", "can i get your"], ["hi do u guys sell", "hi do you guys sell"]]) {
    count += 1;
    const [a, b] = [search(`${short} ${thing}`), search(`${long} ${thing}`)];
    if (rows(a) !== rows(b)) fail(`${short} ${thing}`, `"${heading(a, "")}" and not "${heading(b, "")}"`);
    if (a.raw !== `${short} ${thing}`) fail(`${short} ${thing}`, `goes as "${a.raw}"`);
  }

/* ---------- 4. Every pair, one line at a time ---------- */
const before = [count, wrong.length];
/** Shows both, each on its own line or all together, with nothing said to be missing. */
function wants(query, wanted, refused = []) {
  count += 1;
  const answer = search(query);
  const bad = shown(answer).filter((one) => refused.some((kind) => isOf(kind)(one)));
  if (bad.length) return fail(query, `shows ${names(bad)}`);
  const got = found(answer);
  const short = wanted.filter((kind) => alone[kind].some((one) => !refused.some((no) => isOf(no)(one)) && !got.includes(one)));
  if (short.length || answer.also || each(answer).some((one) => one.near.length)) return fail(query, `misses ${short}: "${heading(answer, "")}" also ${answer.also}`);
  for (const part of answer.parts ?? []) if (/[.,;?!&+(-]$|^[.,;?!&+)-]|[?!.,]{2}/.test(part.title.trim())) return fail(query, `names a line "${part.title}"`);
}
for (const [i, [a, b]] of groups.filter((all) => all.length === 2).entries()) {
  const rest = kinds.filter((kind) => kind !== a && kind !== b);
  const c = rest[i % rest.length];
  for (const no of [`${a} is the one I don't want. ${b} please.`, `${a} are the ones i dont want, ${b} please`, `${a} I don't need. ${b} please`, `${a} i dont want, ${b} please`, `${a} isn't what I want. ${b} please`, `${a} aren't what we need. ${b} please`]) refuses(no, [a], b);
  refuses(`${a} and ${b} are off the list. What else do you have?`, [a, b]);
  refuses(`${a} and ${b} are a no go, send 2 cs ${c}`, [a, b], c);
  refuses(`${a} & ${b} didn't sell, ${c} please`, [a, b], c);
  refuses(`${a}, ${b} and ${c} are out`, [a, b, c]);
  wants(`${a} and ${b} are sold out here, send 2 cs`, [a, b]);
  wants(`${a} (skip), ${b}, ${c}`, [b, c], [a]);
  wants(`${b}, ${a} (skip), ${c}`, [b, c], [a]);
  wants(`${a} or ${b}`, [a, b]);
  wants(`${a} or ${b} but not ${c}`, [a, b], [c]);
  wants(`2 cs ${a}, 1 cs ${b} for our new place in Tumon. Opening Jan 15. Thanks! - Ben`, [a, b]);
  if (i % 7 === 0) for (const said of ["We don't have a wholesale account yet, need 5 cs", "u got", "do yall have", "can u send"]) wants(`${said} ${a}`, [a]);
  for (const list of [`${a} + ${b} - ${c}`, `${a} + ${b} – ${c}`, `2 cs ${a}, make that 2 cs ${b} only`]) {
    count += 1;
    const bad = shown(search(list)).filter((one) => isOf(/make that/.test(list) ? a : c)(one));
    if (bad.length) fail(list, `shows ${names(bad)}`);
  }
}
for (const [kind, no, test] of [["gloves", "latex", /latex/i], ["gloves", "vinyl", /vinyl/i], ["cups", "foam", /foam/i], ["cups", "paper", /^paper cup/i], ["straws", "paper", /^paper straw/i], ["forks", "wooden", /wood/i], ["napkins", "beverage", /beverage/i], ["cutlery", "forks", /\bfork/i], ["boxes", "bagasse", /bagasse/i], ["lids", "dome", /dome/i]])
  for (const list of [`${kind} other than ${no}`, `${kind} besides ${no}`, `any ${kind} but ${no}`, `any ${kind} but the ${no} ones`, `${kind}, anything but ${no}`]) {
    count += 1;
    const answer = search(list);
    const bad = shown(answer).filter((one) => test.test(one.title));
    if (bad.length || !shown(answer).length) fail(list, bad.length ? `shows ${names(bad)}` : `shows nothing: "${heading(answer, "")}"`);
  }
console.log(`Before a no beats a yes: ${wrong.length - before[1]} wrong of ${count - before[0]}.`);
before[0] = count;
before[1] = wrong.length;
/** A or a way to ask, and never what was turned down. Whatever is left out is named on the page. */
function beats(query, wanted, refused, mayAsk = false) {
  count += 1;
  const answer = search(query);
  const seen = [...shown(answer), ...(answer.held ? shown(answer.held) : [])];
  const bad = seen.filter((one) => refused.some((kind) => isOf(kind)(one)));
  if (bad.length) return fail(query, `shows ${names(bad)}`);
  if (mayAsk && !shown(answer).length) return;
  const got = found(answer);
  if (wanted.some((kind) => alone[kind].some((one) => !refused.some((no) => isOf(no)(one)) && !got.includes(one)))) return fail(query, `misses ${wanted}: "${heading(answer, "")}"`);
  const said = `${answer.title ?? ""} ${heading(answer, "")} ${(answer.out ?? []).join()} ${(answer.also ?? []).join()}`.toLowerCase();
  if (refused.some((kind) => !said.includes(kind))) fail(query, `leaves out ${refused} without a word`);
}
for (const [i, [a, b]] of groups.filter((all) => all.length === 2).entries()) {
  for (const no of [`${a} or ${b} but no ${b}`, `${a} and ${b}, scratch ${b}`, `${a} and ${b}, drop the ${b}`, `${a} and ${b}, no ${b}`, `${a}, ${b}, skip the ${b}`, `${a} and ${b}. cancel the ${b}`, `${a} and ${b} - forget the ${b}`]) beats(no, [a], [b]);
  for (const no of [`no thanks on ${a}, ${b} please`, `not a fan of ${a}. ${b} 5 cases`, `we're good on ${a}, just send ${b}`, `I'd pass on ${a}. ${b} 2 cs`]) beats(no, [b], [a]);
  beats(`we're loaded with ${a} so just the ${b}`, [b], [a], true);
  beats(`don't bother with the ${a}, need ${b}`, [b], [a], true);
  for (const no of [`${a} next month, ${b} now`, `${a} next week, ${b} now`, `${b} now, ${a} later`, `${b} now, ${a} next month`, `${b}, ${a} next month`, `${a} later, ${b}`, `2 cs ${a} can wait till next month, 3 cs ${b} today`]) beats(no, [b], [a]);
  for (const no of [`cancel the ${a} keep the ${b}`, `nix the ${a}, double the ${b}`, `5 cs ${b}; hold the ${a}`, `5 cs ${b}, hold the ${a}`]) beats(no, [b], [a]);
  for (const order of [`4 cs ${a}, 2 cs ${b} -Joe`, `4 cs ${a}, 2 cs ${b} - Joe`, `4 cs ${a}, 2 cs ${b} (Joe @ Proa)`, `4 cs ${a}, 2 cs ${b}. Thanks! -Joe at Proa`, `2 cs ${a}, 1 cs ${b}, deliver to 123 Marine Corps Dr`, `${a} 3 ${b} 2`, `${a} x3 ${b} x2`, `Hi, this is Maria from Hyatt, 4 cs ${a}, 2 cs ${b}`, `Maria from Hyatt here, need 4 cs ${a}, 2 cs ${b}`]) wants(order, [a, b]);
  count += 1;
  if (shown(search(`${a} and ${b}, just the second one`)).some(isOf(a))) fail(`${a} and ${b}, just the second one`, "shows both");
  if (i % 2) continue;
  for (const order of [`Mosa's - 4 cs ${a}, 2 cs ${b}`, `P.O. 4471 - 12 bx ${a}, 6 bx ${b}`, `PO# 88213: 12 bx ${a}, 6 bx ${b}`]) {
    wants(order, [a, b]);
    if (search(order).missing) fail(order, `can't find ${search(order).missing}`);
  }
  for (const order of [`can you drop 5 cases ${a} tomorrow`, `no ${a} left, send 4`, `no ${a} on the shelf, need 3 cases`]) wants(order, [a]);
}
for (const [a, b, no, test] of [["paper cups", "foam cups", "foam", /foam/i], ["nitrile gloves", "latex gloves", "latex", /latex/i], ["wooden forks", "plastic forks", "plastic", /plastic/i], ["flat lids", "dome lids", "dome", /dome/i], ["paper straws", "plastic straws", "plastic straws", /^(?:flexible|giant) straw/i], ["dinner napkins", "beverage napkins", "beverage", /beverage/i]])
  for (const list of [`${a} and ${b}, no ${no}`, `${a} or ${b} but no ${no}`, `${a}, ${b}, scratch the ${no}`]) {
    count += 1;
    const answer = search(list);
    if (shown(answer).some((one) => test.test(one.title)) || !shown(answer).length) fail(list, `shows ${names(shown(answer).filter((one) => test.test(one.title))) || "nothing"}`);
  }
console.log(`A no beats a yes: ${wrong.length - before[1]} wrong of ${count - before[0]}.`);

/* ---------- 5. Nothing typed over and over stops the page ---------- */
for (const bit of ["we have ", "we have we got ", "gloves are out ", "gloves or ", "in Saipan, ", "stuff to clean ", "make that ", "account ", "(skip "]) {
  count += 1;
  const start = process.cpuUsage();
  search(bit.repeat(Math.ceil(800 / bit.length)));
  const took = process.cpuUsage(start).user / 1000;
  if (took > 2000) fail(bit.repeat(3), `takes ${Math.round(took)} ms`);
}

console.log(wrong.length ? `${wrong.slice(0, 400).join("\n")}\n\n${wrong.length} wrong of ${count}` : `${count} checks, all right.`);
process.exit(wrong.length ? 1 : 0);
