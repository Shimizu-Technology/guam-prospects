/**
 * Checks what the food list answers. Run it from anywhere:
 *   node src/sites/pacific-produce/tools/find.test.mjs
 *
 * find.cases.txt: search = lines that match ~ close ones ^ flavor only. "-" means nothing at all.
 * hear.cases.txt: search = kind | lines that match ~ close ones.
 * no.cases.txt: ways to rule a food out.
 * orders.cases.txt: order = lines shown | what's named as not found.
 * unsure.cases.txt: sentences that turn X down without a "no". plain.cases.txt: orders that must never be taken for one.
 *   kind is foods, list, need, question or none.
 * The first match has to come first. An id can be cut short as long as it's still one item.
 */
import fs from "node:fs";
import { splitOrder } from "../../../kit/order.ts";
import { alsoAsked, missed, SEAFOOD_LINE } from "../say.ts";
import { makeFinder } from "../find.ts";

const items = JSON.parse(fs.readFileSync(new URL("../items.json", import.meta.url), "utf8"));
const read = (name) => fs.readFileSync(new URL(name, import.meta.url), "utf8").split("\n").filter((line) => line.trim() && !line.startsWith("//"));
const { find, hear, hearTyping, namesAnother } = makeFinder(items);
let count = 0;
const failed = [];
const check = (ok, text) => {
  count += 1;
  if (!ok) failed.push(text);
};
const ids = (list) => list.map((it) => it.id);
const idFor = (short) => {
  const exact = items.find((it) => it.id === short);
  const starts = items.filter((it) => it.id.startsWith(short));
  if (!exact && starts.length !== 1) throw new Error(`"${short}" is ${starts.length} items`);
  return (exact ?? starts[0]).id;
};
const PLAIN = new Set("broccoli-florets-frozen carrots-frozen cut-green-beans-frozen peas-frozen whole-kernel-corn-frozen mini-corn-on-the-cob brown-rice-enriched".split(" "));
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
const rows = (heard) => [...heard.matches, ...heard.near];
const reach = (text) => ids(rows(hear(text)));
const drawn = (heard) => [...rows(heard), ...(heard.exact ?? [])];
const rowText = (it) => `${it.name} ${it.says ?? ""} ${it.pack ?? ""}`;
const plainName = (it) => it.name.toLowerCase().replace(/ \(.*\)/, "").replace(/,.*| or .*/, "").replace("purée", "puree");
const sameFood = (it, x) => x.toLowerCase().split(/[^a-zé]+/).every((w) => new RegExp(`\\b${w.replace(/(?<=o|ch)es$|s$/, "")}(?:e?s)?\\b`).test(rowText(it).toLowerCase().replace("purée", "puree")));
/** Everything the buyer sees printed about one line. */

/* 2. Fresh, frozen and canned go by what each line really is. */
const STATES = ["fresh", "frozen", "canned"];
for (const it of items) {
  const plain = it.name.replace(/, frozen/, "").replace(/\(.*\)/, "");
  for (const state of STATES) {
    const got = ids(find(`${state} ${plain}`).matches);
    const really = it.state === state || (it.more ?? []).includes(state);
    check(got.includes(it.id) === really, `${state} ${plain}: ${really ? "missing" : "claimed"}`);
  }
}

/* 3. Every published size finds its own line, alone and with the name. */
for (const it of items.filter((i) => i.pack)) {
  const sizes = [...it.pack.matchAll(/\d+(?:\.\d+)? (?:lb|oz|gal|ct|slices|birds|per case|each)/g)].map((m) => m[0]);
  if (/size can/.test(it.pack)) sizes.push("#10 can", "6/#10", "no. 10");
  check(sizes.length > 0, `no size read from ${it.pack}`);
  for (const size of sizes) {
    check(ids(find(size).matches).includes(it.id), `${size} alone: ${it.name}`);
    check(find(`${it.name} ${size}`).matches.some((m) => m.id === it.id), `${it.name} ${size}`);
  }
}

/* 4. Searches with a known answer. */
for (const line of read("./find.cases.txt")) {
  const [query, want] = line.split(" = ");
  const part = (mark) => (want.match(new RegExp(`${mark}\\s([^~^]*)`))?.[1] ?? "").trim().split(/\s+/).filter(Boolean).map(idFor);
  const matches = want.trim() === "-" ? [] : want.split(/[~^]/)[0].trim().split(/\s+/).filter(Boolean).map(idFor);
  const got = find(query);
  const show = `${ids(got.matches).join(" ")} ~ ${ids(got.near).join(" ")} ^ ${ids(got.flavor).join(" ")}`;
  check(same(ids(got.matches), matches) && (matches.length === 0 || got.matches[0].id === matches[0]), `${query}: matches ${show}`);
  check(same(ids(got.near), part("~")), `${query}: close ${show}`);
  check(same(ids(got.flavor), part("\\^")), `${query}: flavor ${show}`);
}

/* 5. Everything printed on a row, and everything a kitchen calls it, finds that row from the page's own search box. */
/** A word that means a whole group first. */
const BROAD = new Set(["vegetable", "fruit", "orange"]);
const SMALL = new Set("packed a an and or of to in per with for case cases size sized each lb oz ct gal inch count can box sack package pack packs up on the free less".split(" "));
for (const it of items) {
  for (const name of [it.name, ...it.names]) {
    for (const text of [name, /[a-z]{3}$/i.test(name) ? `${name}s` : name, `do you have ${name}?`, `how much is a case of ${name}`, `need 5 cases of ${name} by Friday`, `${name} please`, `cost of ${name}`, `${name} price per lb`, `$20 ${name}`, `${name} by 12/31`, `${name} for Jan 15`]) {
      const got = hear(text);
      check(got.kind === "foods" && ids(got.matches).includes(it.id), `"${text}" doesn't find ${it.name}`);
      if (name === it.name) check(got.matches[0]?.id === it.id, `"${text}" doesn't put ${it.name} first`);
    }
  }
  // Only words in its name: "water" and "syrup" are from a pack note, and they mean other things on their own.
  const printed = it.name.toLowerCase().replace(/[^a-zé% -]/g, " ").split(/[\s-]+/).filter((w) => w.length > 2 && !SMALL.has(w));
  for (const word of printed) if (!["salt", "water", "eat"].includes(word) && !(BROAD.has(word) && it.kinds?.[0] !== word)) check(ids(rows(hear(word))).includes(it.id), `the printed word "${word}" doesn't find ${it.name}`);
  for (const text of [it.pack, it.says, ...(it.says?.split(", ") ?? [])].filter(Boolean)) {
    check(ids(hear(text).matches).includes(it.id), `the printed "${text}" doesn't find ${it.name}`);
    check(hear(`${it.name} ${text}`).matches[0]?.id === it.id, `"${it.name} ${text}" isn't first`);
  }
}

/* 26. Where a food comes from is on no row, so a place never lists one as a match. */
for (const it of items) for (const text of [`${plainName(it)} from asia`, `asian ${plainName(it)}`, `US ${plainName(it)}`, `${plainName(it)} from the USA`, `imported ${plainName(it)}`, `american ${plainName(it)}`, `${plainName(it)} from Japan or Korea`, `do you have ${plainName(it)} from the Philippines?`]) check(hear(text).matches.length === 0 && !hear(text).exact?.length, `"${text}" lists ${ids(hear(text).matches).join(" ")}`);
for (const [text, line] of Object.entries({ "seafood from asia": "seafood", "asian seafood": "seafood", "fish sticks from asia": "seafood", "canned goods from asia": "canned", "US beef": "meat", "american chicken": "meat", "pork from the United States": "meat", "beef, chicken and pork from the US": "meat", "imported seafood": "seafood", "bananas from the Philippines": "any", "US fish sticks": "any", "american shrimp": "any", "Asian beef": "any", "where is your seafood from?": "seafood" })) check(hear(text).kind === "none" && hear(text).origin === line && drawn(hear(text)).length === 0, `"${text}" is ${hear(text).kind} ${hear(text).origin}`);
{
  const got = hear("5 cs bacon, 2 cs fish sticks from asia, 3 cs brown rice");
  check(ids(got.matches).join(" ") === "bacon-pre-cooked brown-rice-enriched" && got.placed?.join() === "fish sticks from asia", `the mixed order shows ${ids(rows(got)).join(" ")} and names ${got.placed}`);
}
// "Us" is us, and a guest from Japan isn't a food from Japan.
for (const text of ["send us beef patties", "can you get us bacon", "bacon for guests from Japan", "Hi this is the Japanese restaurant in Tumon, need bacon", "bacon delivered in Guam", "do you deliver bacon to Saipan"]) check(hear(text).matches.length > 0, `"${text}" lists nothing`);

/* 27. Every brand we know, right or one letter wrong, keeps its note. */
const { SPELLINGS, OWN_WORDS } = await import("../brands.ts");
/** One letter away from these is another word. */
const REAL = /^(?:a and|b and|bar|br s|ba s|baes|bays?|days|tree|treat|cisco|c {1,2}h|c &.*|c && h|jennie|u foods|us food|best food|skip+y?|me ling|ba+r+ s|bird eye|l choy|swansea|stage|.{1,3})\s*$/;
for (const name of SPELLINGS) {
  if (name === "quaker" || name === "miller") continue; // "Quaker oats" and "Miller hot dogs" are read. "Quaker" in front of anything else may be a church, and a miller is a person.
  check(hear(`${name} pork and beans`).brand, `"${name}" isn't taken for a brand`);
  for (const at of [1, Math.floor(name.length / 2), name.length - 1]) {
    if (name[at] === " " || name.length < 4) continue;
    for (const slip of [name.slice(0, at) + name[at] + name.slice(at), name.slice(0, at) + name.slice(at + 1), `${name.slice(0, at)}${name[at] === "e" ? "i" : "e"}${name.slice(at + 1)}`]) {
      if (REAL.test(slip) || OWN_WORDS.has(slip.trim()) || slip === name) continue;
      const got = hear(`${slip} pork and beans`);
      check(got.brand, `"${slip}" loses the note for ${name}: ${ids(rows(got)).join(" ")}`);
    }
  }
}
for (const [text, id] of Object.entries({ spamm: "luncheon-meat", Spam: "luncheon-meat", "S&W pork and beans": "pork-and-beans", "S & W tomatoes": "whole-peeled-tomatoes", "B&M pork and beans": "pork-and-beans", "2 cs spamm, 1 cs bacon": "luncheon-meat", "a case of crisco and some bacon": "shortening" })) check(hear(text).brand && ids(rows(hear(text))).some((x) => x.startsWith(id)), `"${text}" shows ${ids(rows(hear(text))).join(" ")}${hear(text).brand ? "" : ", no brand note"}`);

/* 30. A greeting or a "please", before or after, never changes what's left out. */
{
  const noes = [...read("./no.cases.txt").map((wording) => wording.replace("X", "bananas")), "2 cs celery, no carrots", "peppers, no red or green", "lettuce, no iceberg", "cup noodles, no shrimp", "2 cases of chicken wings, no drumsticks", "oil, not the big one", "tuna in water not oil", "no bacon, ham only", "carrots and broccoli, not frozen", "cabbage, no red. lettuce, no iceberg. peppers, no green."];
  const seen = (heard) => `${heard.kind} ${ids(rows(heard)).sort().join()}`;
  for (const no of noes) {
    const plain = seen(hear(no));
    for (const text of ["please", "thanks", "tnx", "hi"].flatMap((w) => [`${w} ${no}`, `${w}, ${no}`, `${no} ${w}`, `${no}, ${w}`])) check(seen(hear(text)) === plain, `"${text}" shows ${seen(hear(text))}, not ${plain}`);
  }
}

/* 50. Yes and no after each food, notes about the delivery, how to pack it, "no substitutes", and one food over another. */
{
  const NAMES = "bacon,romaine,celery,bananas,macaroni,popcorn,broccoli,carrots,potatoes,kiwi,watermelon,oranges,pears,cauliflower,green cabbage,chicken thighs,chicken wings,pullman ham,cornstarch,grapes,rigatoni,orange juice,tomato puree,peanut butter,raisins".split(",");
  const own = new Map(NAMES.map((name) => [name, ids(rows(hear(name)))]));
  const apart = (a, b) => !own.get(a).some((id) => own.get(b).includes(id)) && !a.split(" ").some((w) => b.split(" ").includes(w));
  // Each form, what has to show and what mustn't.
  const FORMS = [
    ...["A(no) B(yes)", "A (no), B (yes)", "A: no B: yes", "A: no\nB: yes", "A=no B=yes", "A no B yes", "B yes A no", "B(yes) A(no)", "minus A: 2 cs B", "w/o A: 2 cs B", "no A, B instead", "A is too expensive, B instead", "get rid of the A, add B", "get rid of A and add 2 cs B", "A next week, B now", "we never use A. what B do you have"].map((form) => [form, "B", "A"]),
    ...["2 cs A before Friday", "2 cs A, call before delivery - ask for Joe", "5 cs A. Invoice to Joe's Diner", "im a private chef need 2 A", "3 cs A for Friday. Call Mike.", "3 cs A. Call Mike.", "circle k tamuning A 2 cs", "A deliver to Pay-Less Maite", "2 cs A, no substitutes", "2 cs A, no substitutions", "2 cs A, no alternatives"].map((form) => [form, "A", ""]),
    ...["bags", "lids", "straws", "napkins", "labels", "ice", "plastic bags"].flatMap((packing) => [`A and B, no ${packing}`, `2 cs A, 1 cs B, no ${packing} please`, `no ${packing} just A and B`]).map((form) => [form, "AB", ""]),
    ...["no lobsters just A and B", "need drinks for fiesta this weekend: A, B", "need food for the party: A, B"].map((form) => [form, "AB", ""]),
    ...["don't swap A for B", "you sent B instead of A"].map((form) => [form, "", "AB"]),
  ];
  for (const [form, wanted, refused] of FORMS)
    for (const [i, A] of NAMES.entries())
      for (const step of [1, 8, 13]) {
        const B = NAMES[(i + step) % NAMES.length];
        if (!apart(A, B)) continue;
        const food = { A, B };
        const text = form.replace(/\b[AB]\b/g, (letter) => food[letter]);
        const got = hear(text);
        const seen = ids(rows(got));
        for (const letter of wanted) check(got.kind === "foods" && !got.unsure && own.get(food[letter]).some((id) => seen.includes(id)), `${JSON.stringify(text)} loses ${food[letter]}: ${got.kind}`);
        for (const letter of refused) check(!own.get(food[letter]).some((id) => seen.includes(id)), `${JSON.stringify(text)} shows ${food[letter]}`);
        // Nobody's name, no place and nothing about packing is a food we don't have.
        check(!got.unlisted?.some((name) => !/lobster/.test(name)), `${JSON.stringify(text)} says ${got.unlisted} isn't on the list`);
      }
  for (const [text, name] of [["canned corn, no substitutes", "canned corn"], ["tomato paste, no substitutions", "tomato paste"], ["bacon and tomato paste, no alternatives", "tomato paste"]]) {
    const got = hear(text);
    check(got.near.length === 0 && got.unlisted?.includes(name), `${text} still suggests ${ids(got.near)}`);
  }
}

/* 55. A misspelled no holds back and names the same rows as the right spelling, "only" never brings a close row, and a row that prints two versions is said in full. */
{
  const foods = "broccoli cabbage carrots cauliflower celery cucumbers lettuce peppers potatoes tomatoes apples bananas grapes oranges peaches pineapple turkey bacon chicken sausage bologna salami shrimp mushrooms macaroni cheese".split(" ");
  const key = (heard) => [heard.kind, ...ids(rows(heard)).sort(), "held", ...ids(heard.held ?? []).sort()].join(" ");
  for (const food of foods) {
    const i = Math.ceil(food.length / 2);
    const slips = [food.slice(0, i) + food.slice(i + 1), food.slice(0, i) + food.slice(i - 1), food.slice(0, i) + food[i + 1] + food[i] + food.slice(i + 2)].filter((slip) => slip !== food);
    for (const text of ["vegetables no X", "fruit but no X", "meats no X", "canned goods, no X", "everything except X"]) {
      const right = key(hear(text.replace("X", food)));
      for (const slip of slips) check(key(hear(text.replace("X", slip))) === right, `"${text.replace("X", slip)}" isn't read like "${food}"`);
    }
  }
  for (const it of items) {
    const name = it.names[0];
    const near = hear(`imported ${name}`);
    if (near.kind === "foods" && near.matches.length === 0) check(rows(hear(`imported ${name} only`)).length === 0, `"imported ${name} only" shows a close row`);
  }
  for (const text of ["spam not lite", "luncheon meat no lite", "spam less salt, no lite", "popcorn natural only", "ham no logs", "soup bowls no 8 pack"]) {
    const heard = hear(text);
    check(heard.kind === "need" && !heard.only && / or /.test(heard.either ?? ""), `"${text}" doesn't say the whole record`);
  }
}

/* 56. What a row prints is what a no is about, one food after a no is wanted, a list after it is asked about once, and a reason is no part of the order. */
{
  const says = (text, fact) => new RegExp(`(?<![\\p{L}\\d.])${fact.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\d]|\\.\\d)`, "iu").test(text);
  for (const it of items) {
    const kind = it.names[0];
    const facts = new Set([...(it.pack ?? "").matchAll(/\d+(?:\.\d+)? ?(?:lb|oz|gal|ct)/gi)].map(([fact]) => fact).concat(it.name.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3 && !kind.includes(w.replace(/s$/, "")))));
    for (const fact of facts) {
      const heard = hear(`${kind} no ${fact}`);
      if (heard.kind === "foods" && !heard.unsure) check(!rows(heard).some((row) => says(`${row.name} ${row.pack ?? ""}`, fact)), `"${kind} no ${fact}" shows one`);
    }
  }
  const shows = (text, want) => check(ids(rows(hear(text))).sort().join(" ") === want, `"${text}" shows ${ids(rows(hear(text))).join(" ")}`);
  shows("apples, no pears, oranges", "oranges red-apples");
  shows("apples, no pears, oranges and grapes", "red-apples");
  check(hear("apples, no pears, oranges and grapes").choose?.what === "oranges and grapes", "a list after a no isn't asked about");
  shows(hear("apples, no pears, oranges and grapes").choose.yes, "oranges red-apples red-seedless-grapes");
  shows(hear("apples, no pears, oranges and grapes").choose.no, "red-apples");
  check(hear("apples, no green, red").choose?.what === "red", "a lone color after a no isn't asked about");
  shows("apples, no pears, oranges or grapes", "red-apples");
  for (const why of ["our customers hate it", "we have plenty already", "they go bad too fast", "the kids won’t eat them"]) shows(`apples, no pears, ${why}`, "red-apples");
  shows("lettuce, no iceberg, romaine only", "romaine-lettuce");
  shows("chicken without breading and a case of oranges", "chicken-thighs-frozen chicken-wings-frozen oranges");
  shows("no need bananas, pears lang", "pear-halves pears");
  shows("rice, no hoagie rolls", "brown-rice-enriched");
  // "Regular X" after a no is the plain X on the list, and it never comes back as a close match, not even before the pause.
  for (const how of ["regular", "normal", "plain"]) {
    shows(`sweet potato not ${how} potato`, "");
    shows(`sweet corn not ${how} corn`, "mini-corn-on-the-cob");
    shows(`red onion not ${how} onion`, "");
    shows(`red cabbage not ${how} cabbage`, "red-cabbage");
  }
  check(rows(hearTyping("sweet potato not regular potato")).length === 0, "the potatoes show before the pause");
  // No record says the patties, the links or the corned beef are whole cuts.
  for (const text of ["beef not ground", "beef, no ground beef", "beef no ground cuts", "beef, nothing ground"]) shows(text, "beef-stew-meat-2-inch-cubes beef-top-round");
  shows("beef patties, no ground beef", "beef-patties");
  check(["beef-stew-meat-2-inch-cubes", "beef-top-round"].every((id) => ids(rows(hear("everything except ground beef"))).includes(id)), "no ground beef takes the whole cuts off");
  check(rows(hear("all fruit no citrus")).length === 0, `"no citrus" shows the oranges`);
  for (const text of ["constructor", "__proto__", "no constructor", "tostring, rice"]) check(Boolean(hear(text).kind), `"${text}" stops the search`);
  // Every key on the way to a misspelled no: a row can be tapped between two of them.
  for (const [text, out] of [["meats, no porck", /pork|ham|bacon|portug/], ["peppers, only yelow", /(?:red|green)-bell/], ["fruits, no bananna", /banana/]]) check(!hearTyping(text).matches.concat(hearTyping(text).near).some((it) => out.test(it.id)), `"${text}" shows one before the pause`);
}

/* 57. Every sentence a two-part no builds: a record is only quoted the way a row prints it, and any other word is a real one, off a row or as the buyer typed it. */
{
  const wordsIn = (text) => text.toLowerCase().replace(/[’']/g, "'").match(/\p{L}[\p{L}'-]*/gu) ?? [];
  const ours = new Set(wordsIn(`the records list say don't what's in it and or ask pacific produce about other versions to confirm the version the brand not on this list it them you also asked for either way that we left out off be safe rest couldn't match whole request can still can't tell from here these come closest one's is one doesn't show where a food comes so do want no ${SEAFOOD_LINE}`));
  const onRows = new Set(items.flatMap((it) => wordsIn(`${it.name} ${it.says ?? ""} ${it.pack ?? ""} ${it.state ?? ""}`)));
  const bare = (text) => text.toLowerCase().replace(/[^a-z0-9%./]+/g, " ").trim();
  const records = new Set(items.flatMap((it) => {
    const parts = [it.name, it.says, it.pack].filter(Boolean);
    return [[it.name, it.pack], parts, [it.name, it.says, it.state, it.pack], [it.name, it.state, it.pack], [it.name]].flatMap((row) => [bare(row.filter(Boolean).join(" ")), bare(row.filter(Boolean).join(" ").replace("Luncheon meat", "Spam"))]);
  }).map((text) => text.replace(/\.$/, "")));
  const KINDS = "white,jasmine,green,red,fresh,frozen,canned,raw,precooked,smoked,sliced,whole,low salt,less salt,25% less salt,reduced sodium,low fat,lowfat,fat free,96% fat-free,no added sugar,in water,in oil,light syrup,in juice,lite,natural,extra lean,ready to eat,value pack,organic,large,mini,boneless".split(",");
  const SHAPES = ["X no A or B", "X, not A or B", "X no A and no B", "X, no A, no B"];
  const OTHERS = ["A X", "X, A only", "X, 2 cs A lobster", "X, no A lobster", "everything except A X", "A X but no B", "lobster not A or B, X"];
  let at = 0;
  for (const it of items) for (const food of [it.names[0], /luncheon/.test(it.id) ? "spam" : it.names.at(-1)]) for (let i = 0; i < 3; i += 1) {
    const [a, b] = [KINDS[at % KINDS.length], KINDS[(at * 7 + 5) % KINDS.length]];
    const text = (i < 2 ? SHAPES[at % SHAPES.length] : OTHERS[at % OTHERS.length]).replace("X", food).replace("A", a).replace("B", b);
    at += 1;
    if (a === b) continue;
    const heard = hear(text);
    const said = [...(heard.kind === "foods" ? [] : [missed(heard)]), ...alsoAsked(heard)];
    for (const line of said) {
      if (/^The records (?:say|list) “/.test(line)) for (const [, quoted] of line.matchAll(/“([^”]+)”/g)) check(records.has(bare(quoted).replace(/\.$/, "")), `"${text}" quotes a record nobody has: ${line}`);
      const theirs = new Set(wordsIn(text));
      const odd = wordsIn(line).filter((word) => !ours.has(word) && !onRows.has(word) && !theirs.has(word));
      check(odd.length === 0, `"${text}" is answered with ${odd.join(", ")}: ${line}`);
    }
  }
  for (const text of ["spam no lite or low fat", "spam not low sodium", "spam no 25% less salt or lite", "luncheon meat no low salt or low fat"]) check(/ lite or 25% less salt, 24 per case\.”/.test(missed(hear(text))), `"${text}" says ${missed(hear(text))}`);
  check(missed(hear("US fish sticks")) === "Ask Pacific Produce to confirm the origin.", "US fish sticks isn't one to confirm");
}

for (const text of failed.slice(0, 600)) console.log(`✗ ${text}`);
console.log(`${count - failed.length} of ${count} right`);
process.exit(failed.length > 0 ? 1 : 0);
