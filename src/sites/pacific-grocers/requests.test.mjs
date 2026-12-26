// Run: node --test src/sites/pacific-grocers/requests.test.mjs
// requests.json holds what a buyer types and what should answer it. No message is written down there:
// the rules below decide what each one must hold, so a wrong message can't be saved as the right one.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { answerTo, askLabel, requestIn, sameAnswer, sentence, spokenFor, wordsFor } from "./answer.ts";
import { askAsWritten, askFor, askForAnother, LABEL, messageFor } from "./ask.ts";
import { PUBLISHED_ITEMS } from "./data.ts";
import { FILLER, FILLER_PHRASES } from "./words.ts";

const ID = { treet: "armour-treet", premium: "armour-premium-luncheon", potted: "armour-potted-meat", vienna: "armour-vienna-original", chicken: "armour-vienna-chicken", stew: "armour-beef-stew", punch: "arizona-fruit-punch", watermelon: "arizona-watermelon", mango: "arizona-mucho-mango", lemonade: "arizona-golden-bear", clorox: "clorox-toilet-bowl-bleach" };
const item = (name) => PUBLISHED_ITEMS.find((each) => each.id === ID[name]);
const groups = JSON.parse(fs.readFileSync(new URL("./requests.json", import.meta.url), "utf8"));
const written = Object.values(groups).flat().map(([typed]) => typed);

/** The only words a message may leave out. Written here by hand, apart from the site's own list. */
const MAY_DROP = new Set(
  ("do does you u yall guys i im ive we weve were me us have has got get carry sell stock need needs want wants order buy the a an some any more please pls thanks thank hi hello hey yo hafa adai in of to is are there " +
    "looking for ran run running out low on good morning afternoon evening can could may would like id wed").split(" "),
);
const plain = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’]/g, "");
const wordsOf = (text) => plain(text).match(/[\p{L}\p{N}#%$.]*[\p{L}\p{N}%#]/gu) ?? [];
const lost = (typed, message) => {
  const said = new Set(wordsOf(message));
  // "treets" is there when "Treet" is.
  return wordsOf(typed).filter((word) => !MAY_DROP.has(word) && ![word, word.replace(/s$/, ""), word.replace(/es$/, "")].some((each) => said.has(each)));
};

// ---------- answers ----------

for (const [name, requests] of Object.entries(groups)) {
  test(`${name} (${requests.length})`, () => {
    const wrong = [];
    for (const [typed, kind, items, says = "", office] of requests) {
      const answer = answerTo(typed, true);
      const got = ("items" in answer ? answer.items.map((each) => each.id) : []).sort().join(" ");
      const want = items.split(" ").filter(Boolean).map((each) => ID[each]).sort().join(" ");
      const said = sentence(wordsFor(answer));
      if (answer.kind !== kind || got !== want || !said.includes(says) || (office && askFor(typed).office !== office)) wrong.push(`${typed}: ${answer.kind} [${got}] ${said} ${askFor(typed).office ?? ""}`);
    }
    assert.deepEqual(wrong, []);
  });
}

// ---------- messages ----------

// Two each: what a buyer calls it, and words that are all printed on it.
const NAMES = {
  treet: ["treet", "Armour Treet Luncheon Meat"], premium: ["premium luncheon meat", "Armour Premium Luncheon Meat"], potted: ["potted meat", "Armour Potted Meat"], vienna: ["Vienna Sausage Original", "Armour Original Vienna Sausage"],
  chicken: ["chicken vienna sausage", "Armour Chicken Vienna"], stew: ["beef stew", "Armour Beef Stew"], punch: ["fruit punch", "AriZona Fruit Punch"], watermelon: ["AriZona watermelon", "arizona watermelon juice"], mango: ["mucho mango", "AriZona Mucho Mango"],
  lemonade: ["golden bear lemonade", "AriZona Lite Lemonade Strawberry"], clorox: ["Clorox toilet bowl cleaner", "toilet bowl cleaner"],
};
/** The underscore stands where the item's name goes. */
const PLAIN = ["2 cases _", "12 cases of _", "1 case _", "_ 3 cases", "_, 4 cases", "2 pallets of _"];
const UNBROKEN = [
  "5-6 cases", "5 - 6 cases", "5–6 cases", "5 or 6 cases", "5 to 6 cases", "two or three cases", "2-3 cases", "1/2 case", "2 1/2 cases", "2½ cases", "half a case", "2 and a half cases", "2.5 cases", "12.50", "$20", "$36.50", "@ $36.50", "@36.50", "$22/case", "$20-25 a case", "40 dollars",
  "2 cases 24 cans", "1,000 cans", "2 dozen", "48/5.5 oz", "6/#10", "32 oz or 1 gallon", "32 oz", "12-pack", "case of 24", "two cases",
];
const AROUND = [
  "_ for 300 people", "_ without shells", "_ every week", "_ by Friday", "_ and rice", "_ to Merizo tomorrow", "_ price", "_ on credit terms", "_ at 2:30 pm", "_ if it's under $40", "_ or something like it", "_ instead of Spam", "_ and 3 bags of ice", "_ 10% discount", "please call 671-555-0100 about _",
  "_ Jan 15", "_ by the 5th", "_ on 12/31", "_ needed by 12/30 at 2:00 pm", "2 cases _ by Fri 1/8", "how much is _", "we have 5 cases _, need 10 more", "Order 5 cases _ please", "i want to sell you _", "Does _ come in cases of 24?", "my rep forgot the _", "Hafa Adai, can I get _", "do you have _", "ran out of _",
];
const SECOND = ["_ and vienna sausage", "2 cases _ 1 case beef stew", "_ or mucho mango", "treet / _", "3 cases _ plus Clorox", "5 cases _ and 3 cases AriZona Watermelon please"];
const AVOID = ["_, no peanuts", "_ no pork", "allergic to shellfish, _", "is _ halal", "gluten free _", "2 cases _ by friday, nut free", "walang baboy _"];
const fill = (forms, name) => forms.map((form) => form.replace("_", name));
const amounts = (name) => UNBROKEN.flatMap((amount) => [`${amount} ${name}`, `${name} ${amount}`, `need ${amount} of ${name} by Friday`]);
const generated = Object.entries(NAMES).flatMap(([id, names]) => names.flatMap((name) => [...fill(PLAIN, name), ...fill(AROUND, name), ...fill(SECOND, name), ...fill(AVOID, name), ...amounts(name)].map((typed) => ({ typed, id }))));
export const everything = [...new Set([...written, ...generated.map(({ typed }) => typed)])];

/** Every way into Ask: Enter and the general button, a tap on the product, "Something else", and the box in the sheet. */
function drafts(typed, ids) {
  return [["ask", askFor(typed)], ...ids.map((id) => ["tap", askFor(typed, item(id))]), ["something else", askForAnother(typed)], ["the sheet's box", askAsWritten(typed)]];
}
/** What each office gets from a draft: Guam's Preview, and what to say to Saipan. */
const sent = (draft) => [["Guam", messageFor("Guam", draft.about, draft.question ?? "", "")], ["Saipan", [draft.question ?? "", ...draft.about.map(([, value]) => value)].join(" ")]];

test(`anything more than an item's own name goes exactly as typed, whichever way they ask (${generated.length} made from the catalogue)`, () => {
  const wrong = [];
  for (const { typed, id } of generated) {
    for (const [way, draft] of drafts(typed, [id])) {
      if (draft.question !== typed) wrong.push(`${way}: ${typed} → ${draft.question}`);
      for (const [office, message] of sent(draft)) if (office === "Guam" ? !message.endsWith(`\n\n${LABEL}\n${typed}`) : !message.startsWith(typed)) wrong.push(`${way}, ${office}: ${typed} → ${message}`);
    }
    const tapped = askFor(typed, item(id));
    if (tapped.subject !== item(id).short || tapped.about.length !== 1 || tapped.about[0][0] !== "Item" || !tapped.about[0][1].includes(item(id).name)) wrong.push(`row: ${typed}`);
  }
  assert.deepEqual(wrong.slice(0, 20), []);
});

const standard = ({ brand, short, unitShown }) => `Do you have ${brand} ${short} in stock? ${unitShown ? "How much is a case, and how many come in it?" : "What size is the can, and how much is a case?"}`;

test("only an item's own name, slips forgiven, starts with the plain question", () => {
  for (const [typed, id] of [["treet", "treet"], ["Armour Treet Luncheon Meat", "treet"], ["armour tret", "treet"], ["potted meat", "potted"], ["beefstew", "stew"], ["Beef Stew", "stew"], ["mucho mango", "mango"], ["arizona mucho mango", "mango"], ["watermellon", "watermelon"], ["chicken vienna sausage", "chicken"], ["clorx", "clorox"], ["fruit punch", "punch"]]) {
    for (const draft of [askFor(typed), askFor(typed, item(id))]) {
      assert.equal(draft.question, standard(item(id)), typed);
      assert.deepEqual([draft.subject, draft.about.length, draft.about[0][0]], [item(id).short, 1, "Item"], typed);
    }
  }
  // The brand alone, with one of its items tapped.
  assert.equal(askFor("arizona", item("mango")).question, standard(item("mango")));
  // One word more, a count, a question mark, or a name that isn't on the item they tapped: theirs, exactly.
  for (const [typed, id] of [["3 cases treet", "treet"], ["treet?", "treet"], ["do you have treet", "treet"], ["need treet", "treet"], ["24 cans of treet", "treet"], ["treet 12 oz", "treet"], ["treets please", "treet"], ["canned beef stew", "stew"], ["treet", "clorox"], ["chicken", "chicken"], ["mangoes", "mango"], ["mango", "mango"], ["watermelons", "watermelon"], ["stew", "stew"], ["strawberry lemonade", "lemonade"], ["treet treet", "treet"], ["vienna and treet", "treet"], ["treet, vienna", "vienna"]]) {
    assert.equal(askFor(typed, item(id)).question, typed);
    assert.equal(askFor(typed).question, typed === "treet" ? standard(item("treet")) : typed);
  }
});

test("a row shows only the one item they picked, and nothing read out of their words", () => {
  for (const typed of everything) {
    const { about } = askFor(typed);
    assert.ok(about.length === 0 || (about.length === 1 && about[0][0] === "Item" && !about[0][1].includes(";")), `${typed}: ${about}`);
  }
  for (const typed of ["treet and vienna sausage", "2 cases vienna 1 case mucho mango", "vienna", "arizona", "beef stew, mucho mango", "treet for 300 people"]) assert.deepEqual(askFor(typed).about, [], typed);
  assert.deepEqual(askFor("3 cases of treet"), { subject: "Treet Luncheon Meat", about: [["Item", "Armour Treet Luncheon Meat"]], question: "3 cases of treet", office: undefined });
});

test("tapping a product keeps the whole line, and says which one", () => {
  for (const [typed, id] of [["3 cases of Mucho Mango at $22 by Fri 1/8, no peanuts, plus Beef Stew", "mango"], ["Clorox Toilet Bowl Cleaner 32 oz", "clorox"], ["2 cases vienna 1 case mucho mango", "mango"], ["vienna sausage, arizona, clorox", "clorox"], ["is treet halal", "treet"]]) {
    const draft = askFor(typed, item(id));
    assert.equal(draft.question, typed);
    assert.equal(draft.subject, item(id).short);
  }
  assert.equal(askFor("3 cases vienna", item("chicken")).question, "3 cases vienna");
  assert.equal(askFor("", item("stew")).question, "Do you have Armour Beef Stew in stock? What size is the can, and how much is a case?");
});

/** Read apart from the site: run the letters together, and what they typed is within two slips, or one in five letters, of some of the item's words. */
function onlyNames(typed, { brand, name }) {
  const words = plain(`${brand} ${name}`).match(/[a-z]+/g);
  const letters = plain(typed).replace(/[^a-z0-9]/g, "");
  if (/[\d?!]/.test(typed)) return false;
  const near = (a, b) => {
    let row = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) row = row.reduce((next, up, j) => [...next, j === 0 ? i : Math.min(up + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))], []);
    return row[b.length];
  };
  const orders = (left) => [""].concat(...left.map((word, i) => orders(left.filter((_, j) => j !== i)).map((rest) => word + rest)));
  return orders(words).some((run) => run && Math.abs(run.length - letters.length) <= 3 && near(letters, run) <= Math.max(2, letters.length / 5));
}

test(`no word is lost (${everything.length} requests, the draft and both offices)`, () => {
  const failures = [];
  for (const typed of everything) {
    if (!requestIn(typed).says) continue;
    const answer = answerTo(typed, true);
    const ids = Object.keys(ID).filter((id) => "items" in answer && answer.items.some((each) => each.id === ID[id]));
    for (const [way, draft] of drafts(typed, ids)) {
      // The one time it isn't their text: nothing but a name, and then the message has that item's full name.
      if (draft.question !== typed) {
        const named = PUBLISHED_ITEMS.find((each) => draft.question === standard(each) && draft.about[0]?.[1].includes(each.name));
        if (!named || !onlyNames(typed, named)) failures.push(`${way}: ${typed} → ${draft.question}`);
        continue;
      }
      for (const [where, message] of [["draft", [draft.question, ...draft.about.map(([, value]) => value)].join(" ")], ...sent(draft)]) {
        const missing = lost(typed, message);
        if (missing.length > 0) failures.push(`${way}, ${where}: ${typed} → ${missing.join(", ")}`);
      }
    }
  }
  assert.deepEqual(failures.slice(0, 20), []);
});

test("no button or answer repeats a piece of an amount", () => {
  for (const { typed } of generated) {
    const answer = answerTo(typed, true);
    assert.match(askLabel(answer), /^Ask (?:us|about my whole request|about [A-Z][A-Za-z ]+)$/, typed);
    // The only numbers on the tag are ours.
    for (const number of sentence(wordsFor(answer)).match(/\d[\d,.]*/g) ?? []) assert.ok(/^(?:3|6|8|20|22|24|5,000|5|196|96913|96950|717|10000)\.?,?$/.test(number), `${typed}: ${number}`);
  }
  assert.equal(askLabel(answerTo("mucho mango", true)), "Ask about Mucho Mango");
});

test("nothing in the filler list matters to an office", () => {
  for (const word of FILLER) assert.ok(MAY_DROP.has(word), word);
  for (const phrase of FILLER_PHRASES) for (const word of phrase) assert.ok(MAY_DROP.has(word), word);
  for (const word of ["no", "not", "without", "for", "every", "price", "wheat", "halal", "friday", "saipan", "people"]) assert.ok(!FILLER.has(word), word);
});

test("a food to leave out, or an allergy, brings out nothing", () => {
  for (const [, names] of Object.entries(NAMES)) for (const name of names) for (const typed of fill(AVOID, name)) {
    const answer = answerTo(typed, true);
    assert.equal(answer.kind, "question", typed);
    assert.equal(sentence(wordsFor(answer)), "We can’t tell from here. Ask us.", typed);
    assert.deepEqual(askFor(typed).about, [], typed);
  }
});

test("a price, a range or a date beside an item still finds it", () => {
  for (const [id, names] of Object.entries(NAMES)) for (const name of names)
    for (const typed of [...["5-6 cases", "1/2 case", "$20", "@ $36.50", "$22/case"].flatMap((amount) => [`${amount} ${name}`, `${name} ${amount}`]), `${name} needed by 12/30`, `${name} Jan 15`, `${name} by the 5th`, `${name} 2:30 pm`]) {
      const answer = answerTo(typed, true);
      assert.deepEqual([answer.kind, answer.items?.map((each) => each.id)], ["closest", [ID[id]]], typed);
    }
});

test("every size on the cards finds its items, however it's written", () => {
  for (const each of PUBLISHED_ITEMS.filter((one) => one.unitShown)) {
    const same = PUBLISHED_ITEMS.filter((one) => one.unitShown === each.unitShown).map((one) => one.id);
    for (const typed of [each.unitShown, each.unitShown.replace(/ (?:can|bottle)$/, ""), each.unitShown.replace(/[ -]/g, " "), each.unitShown.replace(/ /g, "-"), each.unitShown.replace(/fl /, "").replace(/ oz/, "oz")]) {
      assert.deepEqual(answerTo(typed).items?.map((one) => one.id), same, typed);
    }
  }
});

test("a village or an island names the office", () => {
  for (const [typed, office] of [["ketchup for Garapan", "saipan"], ["rice, San Roque", "saipan"], ["treet to Dededo", "guam"], ["rice", undefined], ["from Guam to Saipan", undefined], ["rice for Chuuk", undefined]]) for (const [, draft] of drafts(typed, ["treet"])) assert.equal(draft.office, office, typed);
});

test("something else", () => {
  assert.equal(askForAnother("vienna").question, "vienna");
  assert.equal(askForAnother("vienna").about[0][0], "Not these");
  assert.equal(askForAnother("treet").about[0][0], "Not this one");
});

test("nothing is added to their words: the label stands over them", () => {
  for (const typed of ["rice", "oxtail", "gluten free snacks", "Clorox 1 gallon", "price list", "rice?", "need 5 cases by Friday", "please call me about rice"]) {
    for (const [, draft] of drafts(typed, ["treet"])) assert.equal(draft.question, typed);
    assert.equal(messageFor("Guam", [], askFor(typed).question, "Store · 671-555-0100"), `Office: Guam\n\nQuestion from the website:\n${typed}\n\nStore · 671-555-0100`);
  }
});

test("an everyday word is never taken for a misspelled item or brand", () => {
  // From the 3,000 commonest English words: every one that starts like one of our names and is close to it in length.
  const EVERYDAY = "site been click most best book many center must posted show black check much both three text children sites previous teen test create body star garden gold means beach front bill true meet clear step created storage stay mean seen stop menu clothing choice cancer brown chicago tree amazon metal trust boys stage born target steel chief square ball steve poster patch creating steps seem manage corner snow tried boat brief clearly changing bear blow beta math preview beat trees slow".split(" ");
  for (const word of EVERYDAY) {
    const answer = answerTo(word, true);
    assert.ok(!("items" in answer), word);
  }
});

test("the tag claims nothing about what we don't carry", () => {
  for (const typed of everything) {
    const said = sentence(wordsFor(answerTo(typed, true)));
    assert.ok(!/haven’t featured|isn’t one of|don’t (?:carry|have|sell|show)/i.test(said), typed);
    assert.ok(!/match/i.test(said.replace("We couldn’t match that wording. Ask us.", "")), typed);
    assert.ok(!/match/i.test(spokenFor(answerTo(typed, true), "it").replace("We couldn’t match that wording. Ask us.", "")), typed);
  }
});

test("while they're still writing, the shelf waits", () => {
  for (const typed of ["", "t", "tr", "do you have", "need", "toilet", "fruit", "wat", "water", "pot", "vienna sausages 24", "vienna sausages 24 pa", "treet 5", "treet $3", "case of", "beef st", "deliv"]) assert.equal(answerTo(typed).kind, "writing", typed);
  assert.ok(sameAnswer(answerTo("beef stew"), answerTo("beef stew ")));
  assert.deepEqual(askFor("  ").about, []);
});
