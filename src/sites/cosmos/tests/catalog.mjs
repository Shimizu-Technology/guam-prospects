/*
 *   node src/sites/cosmos/tests/catalog.mjs              the rule on every search, then a fortieth of them through the real search
 *   node src/sites/cosmos/tests/catalog.mjs --part 2/8   the rule, then that eighth of them through the real search
 *
 * The rule: a pack's photo stands only when every describing word in the search is on that pack.
 * The searches are made from the catalog: every brand with each of its products, scents and sizes, and each name it had in the
 * older catalog, alone and beside every other brand, both ways round, with "and", a comma or nothing between them,
 * and with "&", "+" or a new line.
 * A brand with a part of the line to itself, "Best Foods mayo squeeze and Skittles", is drawn as its name alone is, and has to be.
 * Not when there's a "no", or words that name no brand and could be about it: "Trix, family size".
 * For every photo that stands, each word is looked up on that pack's own printed list. No expected answers are kept here.
 * `--lost` lists each exact product that got a tag where its photo would have been right.
 * The words are read here in their own way, so a slip in the site's reading shows.
 */
import { site } from "./load.mjs";

const { find, only, drawingOf, BRANDS, OLDER, LABELS, SIGN, START } = site;
const [part, parts] = (process.argv[process.argv.indexOf("--part") + 1] ?? "").match(/^(\d+)\/(\d+)$/)?.slice(1).map(Number) ?? [1, 40];

const wordsIn = (text) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’.](?!\d)/g, "")
    .toLowerCase()
    .replace(/m&ms/g, "mms")
    .replace(/\bmayo\b/g, "mayonnaise")
    .replace(/\bchoco?\b/g, "chocolate")
    .replace(/\bdeo\b/g, "deodorant")
    .replace(/\bpb\b/g, "peanut butter")
    .replace(/(\d) ?(oz|ml|g|l)\b/g, "$1$2")
    .replace(/(?<!\d)(\d{1,3}) ?(bag|pack|bar|stick|piece)s?\b/g, "$1$2")
    .split(/[^a-z0-9.]+/)
    .filter(Boolean)
    .map((word) => (word.length > 3 && !word.endsWith("ss") ? word.replace(/s$/, "") : word));
/** What each photo's pack says, and the plain words for what it is. */
const lists = new Map(
  BRANDS.flatMap((brand) =>
    LABELS[brand.id].map(({ photo, label, shows }) => {
      const items = brand.posted.filter((item) => shows.test(item.name));
      return [photo, new Set(wordsIn([label, brand.name, brand.also, brand.is, ...items.flatMap((item) => [item.name, item.is])].join(" , ")))];
    }),
  ),
);
/** What a brand is called, and "Milky Way", which goes by its own name. That one isn't Mars's name, so a Mars bar isn't it. */
const names = new Map(BRANDS.map((brand) => [brand.id, new Set(wordsIn(`${brand.name} , ${brand.also}`))]));
const own = new Map(BRANDS.map((brand) => [brand.id, new Set(wordsIn(brand.posted.filter((item) => item.own).map((item) => item.name).join(" , ")))]));

/** Every way the catalog names something of a brand's, with the photo that shows exactly it, if there is one. `any`: a size two packs share. */
const things = BRANDS.map((brand) => {
  const { id, name, posted } = brand;
  const shown = (item) => LABELS[id].find(({ shows }) => shows.test(item.name));
  const bare = (text) => (text.startsWith(`${name} `) ? text.slice(name.length + 1) : text);
  const said = [
    ...posted.flatMap((item) => {
      const photo = shown(item);
      const has = (size) => photo && wordsIn(size).every((word) => lists.get(photo.photo).has(word));
      return [
        { say: item.name, right: photo?.photo },
        ...(item.size ? [{ say: item.size, right: has(item.size) ? photo.photo : undefined }, { say: `${item.name} ${item.size}`, right: has(item.size) ? photo.photo : undefined }] : []),
        ...(item.kinds?.split(", ").map((kind) => ({ say: kind, right: photo?.kind === kind ? photo.photo : undefined })) ?? []),
      ];
    }),
    ...LABELS[id].flatMap(({ photo, label }) => (label.match(/\b[\d.]+(?:oz|ml|g|l|bags|sticks|pieces)\b/g) ?? []).map((size) => ({ say: size.replace(/([a-z]+)$/, " $1"), right: photo, any: true }))),
    ...OLDER.filter(({ under }) => under === id).map((one) => ({ say: bare(one.name) })),
    // Sizes no pack here comes in.
    { say: "99 oz" },
    { say: "Family Size" },
  ];
  return { brand, said: [...new Map(said.map((one) => [one.say, one])).values()] };
});

/** The order words put into the searches below. They're how many, never which. */
const ORDERED = /^2 cases of |(?<=\n)3 cases of |^need 5 | please$/g;
/** What a brand's name alone is drawn as. */
const alone = new Map(BRANDS.map((brand) => [brand.id, drawingOf(brand, find(brand.name))]));
const spelled = (brand) => [brand.name, ...brand.also.split(",")].filter(Boolean).map((name) => wordsIn(name).join(" "));
const called = new Map(BRANDS.map((brand) => [brand.id, new Set(spelled(brand))]));
const HOW_MANY = /^(?:(?:\d+|cases?|of|need|please|and) )+| (?:please)$/g;
/** Whether the brand has a part to itself, isn't named again, and nothing without a name of its own comes after it or first. */
function itself(typed, brand, named) {
  if (/\b(?:no|not|without|except)\b/i.test(typed)) return false;
  const parts = typed.replace(/m&m/gi, "mm").split(/\band\b|[,&+\n]/i).map((part) => wordsIn(part).join(" ").replace(HOW_MANY, "")).filter(Boolean);
  const has = (part, one) => [...called.get(one.id)].some((name) => ` ${part} `.includes(` ${name} `)) || one.posted.some((item) => item.own && ` ${part} `.includes(` ${wordsIn(item.name).join(" ")} `));
  const at = parts.findIndex((part) => called.get(brand.id).has(part));
  if (at < 0 || parts.some((part, i) => i !== at && has(part, brand))) return false;
  const nameless = (part) => part !== undefined && !named.some((one) => has(part, one));
  return !nameless(parts[0]) && !nameless(parts[at + 1]);
}

const wrong = new Set();
const tally = { photos: 0, tags: 0, itself: 0, kept: new Set() };
/** Every brand that's shown, against its own pack's list. */
function check(typed, found, named, how) {
  const shown = found.guess ?? found;
  if (shown.kind === "all") return;
  for (const brand of shown.brands) {
    const drawing = drawingOf(brand, shown);
    if (itself(typed, brand, named)) {
      tally[drawing === SIGN ? "tags" : "photos"] += 1;
      tally.itself += 1;
      // The real search may have left a tag for a reason of its own. Any photo but its own is wrong.
      if (drawing !== alone.get(brand.id) && !(how && drawing === SIGN)) wrong.add(`${typed}${how}: ${brand.name} stands by itself and shows ${drawing}, not ${alone.get(brand.id)}`);
      else if (drawing === SIGN) tally.kept.add(`${typed}${how}: ${brand.name}`);
      continue;
    }
    if (drawing === SIGN) {
      tally.tags += 1;
      continue;
    }
    tally.photos += 1;
    const list = lists.get(drawing);
    const off = wordsIn(typed.replace(ORDERED, "")).filter((word) => !/^(?:and|flavor)$/.test(word) && !list.has(word) && !named.some(({ id }) => names.get(id).has(word) || (id !== brand.id && own.get(id).has(word))));
    if (off.length > 0) wrong.add(`${typed}${how}: ${brand.name} shows ${drawing}, which doesn't say ${off.join(", ")}`);
  }
}
/** A photo that would have been right: the pack named exactly, or a brand named alone. */
const lost = { alone: 0, beside: 0, bare: 0, searches: 0 };
const had = { alone: 0, beside: 0, bare: 0, searches: 0 };
let count = 0;
let through = 0;
/** What a search would bring at its most generous: both brands, with everything they have. The rule has to hold with no help. */
const brought = (typed, brands) => ({ ...START, kind: "match", brands, typed });
function run(typed, { brand, right, any }, other, counted = true) {
  count += 1;
  const named = other ? [brand, other] : [brand];
  const found = brought(typed, named);
  check(typed, found, named, "");
  const kept = [right && (any ? drawingOf(brand, found) !== SIGN : drawingOf(brand, found) === right), other && drawingOf(other, found) !== SIGN];
  if (counted) tallied();
  function tallied() {
  if (right) had[other ? "beside" : "alone"] += 1;
  if (right && !kept[0]) {
    lost[other ? "beside" : "alone"] += 1;
    if (process.argv.includes("--lost")) console.log(`lost: ${typed}: ${right}`);
  }
  if (other) had.bare += 1;
  if (other && !kept[1]) lost.bare += 1;
  if (right || other) had.searches += 1;
  if ((right && !kept[0]) || (other && !kept[1])) lost.searches += 1;
  }
  if (count % parts !== part - 1) return;
  through += 1;
  const real = find(typed);
  check(typed, real, named, ", searched");
  for (const { id } of named) check(typed, only(real, id), named, ", picked");
}

let turn = 0;
for (const { brand, said } of things)
  for (const { say, right, any } of said) {
    const own = say.includes(brand.name);
    const asked = own ? [say] : [`${brand.name} ${say}`, `${say} ${brand.name}`];
    for (const one of asked) run(one, { brand, right, any });
    for (const { brand: other } of things)
      if (other !== brand) for (const joiner of [" and ", ", ", " "]) for (const typed of [`${asked[0]}${joiner}${other.name}`, `${other.name}${joiner}${asked[0]}`]) run(typed, { brand, right, any }, other);
    // The other ways to split a line, taken in turn. They aren't in the count of photos lost, so it can be held against the last one.
    for (const [i, { brand: other }] of things.entries()) if (other !== brand) run([`${asked[0]} & ${other.name}`, `2 cases of ${other.name}\n3 cases of ${asked[0]}`, `${other.name} + ${asked[0]}`, `need 5 ${other.name}, ${asked[0]} please`][(i + turn) % 4], { brand, right, any }, other, false);
    turn += 1;
  }
/* Two names and nothing else: both photos stand. */
let both = 0;
for (const { brand } of things)
  for (const { brand: other } of things)
    if (other !== brand) {
      const typed = `${brand.name} and ${other.name}`;
      const found = brought(typed, [brand, other]);
      if ([brand, other].some((one) => drawingOf(one, found) === SIGN)) wrong.add(`${typed}: a tag, with nothing asked for but the names`);
      else both += 1;
    }

for (const line of [...wrong].slice(0, 60)) console.error(line);
console.log(`catalog: ${count} searches, ${through} of them through the real search (part ${part} of ${parts}), ${both} pairs of names alone. ${tally.photos} photos and ${tally.tags} tags. ${wrong.size} wrong.`);
console.log(`by themselves: ${tally.itself} brands drawn as their name alone is${tally.kept.size > 0 ? `, but for ${tally.kept.size} the real search kept a tag for` : ""}.`);
console.log(`photos lost: ${lost.searches} of ${had.searches} searches. The product named exactly, alone: ${lost.alone} of ${had.alone}. Beside another brand: ${lost.beside} of ${had.beside}. The brand beside it, named alone: ${lost.bare} of ${had.bare}.`);
if (wrong.size > 0) process.exitCode = 1;
