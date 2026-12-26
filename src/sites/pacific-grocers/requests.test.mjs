// Run: node --test src/sites/pacific-grocers/requests.test.mjs
// requests.json holds what a buyer types and what should answer it. No message is written down there:
// the rules below decide what each one must hold, so a wrong message can't be saved as the right one.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { answerTo, askLabel, requestIn, sameAnswer, sentence, wordsFor } from "./answer.ts";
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
/** Two spaces, or a comma, stand where the item's name goes. */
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
const generated = Object.entries(NAMES).flatMap(([id, names]) => names.flatMap((name) => [...fill(AROUND, name), ...fill(SECOND, name), ...fill(AVOID, name), ...amounts(name)].map((typed) => ({ typed, id }))));
export const everything = [...new Set([...written, ...generated.map(({ typed }) => typed)])];

/** Every way into Ask: Enter and the general button, a tap on the product, "Something else", and the box in the sheet. */
function drafts(typed, ids) {
  return [["ask", askFor(typed)], ...ids.map((id) => ["tap", askFor(typed, item(id))]), ["something else", askForAnother(typed)], ["the sheet's box", askAsWritten(typed)]];
}
/** What each office gets from a draft: Guam's Preview, and what to say to Saipan. */
const sent = (draft) => [["Guam", messageFor("Guam", draft.about, draft.question ?? "", "")], ["Saipan", [draft.question ?? "", ...draft.about.map(([, value]) => value)].join(" ")]];

test(`anything more than an item and a plain count goes exactly as typed, whichever way they ask (${generated.length} made from the catalogue)`, () => {
  const wrong = [];
  for (const { typed, id } of generated) {
    for (const [way, draft] of drafts(typed, [id])) {
      if (draft.question !== typed) wrong.push(`${way}: ${typed} → ${draft.question}`);
      for (const [office, message] of sent(draft)) if (office === "Guam" ? !message.endsWith(`\n\n${LABEL}\n${typed}`) : !message.startsWith(typed)) wrong.push(`${way}, ${office}: ${typed} → ${message}`);
    }
    const tapped = askFor(typed, item(id));
    if (tapped.subject !== item(id).short || tapped.about.length !== 1 || !tapped.about[0][1].includes(item(id).name)) wrong.push(`row: ${typed}`);
  }
  assert.deepEqual(wrong.slice(0, 20), []);
});

test("an item alone, or with one plain whole number and its unit, gets one short question", () => {
  for (const [id, names] of Object.entries(NAMES)) {
    const { brand, short, unitShown } = item(id);
    const price = unitShown ? "How much is a case, and how many come in it?" : "What size is the can, and how much is a case?";
    for (const name of names) {
      assert.equal(askFor(name, item(id)).question, `Do you have ${brand} ${short} in stock? ${price}`);
      assert.equal(askFor(name).question, askFor(name, item(id)).question);
      for (const typed of fill(PLAIN, name)) {
        const [amount] = /\d+ (?:case|pallet)s?/.exec(typed);
        for (const draft of [askFor(typed), askFor(typed, item(id))]) assert.equal(draft.question, `Do you have ${amount} of ${brand} ${short} in stock? ${price}`);
      }
    }
  }
  assert.match(askFor("24 cans of treet").question, /^Do you have 24 cans of Armour Treet/);
  // Not the bottle we've shown, a slip in the spelling, a word that isn't printed on it: theirs to say.
  for (const typed of ["24 cans of fruit punch", "tret", "3 cases tret", "canned beef stew", "beefstew", "0 cases treet", "treet treet", "1 cases treet"]) assert.equal(askFor(typed, askFor(typed).subject && item("treet")).question, typed);
});

test("tapping a product keeps the whole line, and says which one", () => {
  for (const [typed, id] of [["3 cases of Mucho Mango at $22 by Fri 1/8, no peanuts, plus Beef Stew", "mango"], ["Clorox Toilet Bowl Cleaner 32 oz", "clorox"], ["2 cases vienna 1 case mucho mango", "mango"], ["vienna sausage, arizona, clorox", "clorox"], ["is treet halal", "treet"]]) {
    const draft = askFor(typed, item(id));
    assert.equal(draft.question, typed);
    assert.equal(draft.subject, item(id).short);
  }
  assert.equal(askFor("3 cases vienna", item("chicken")).question, "Do you have 3 cases of Armour Chicken Vienna Sausage in stock? How much is a case, and how many come in it?");
  assert.equal(askFor("", item("stew")).question, "Do you have Armour Beef Stew in stock? What size is the can, and how much is a case?");
});

test(`no word is lost (${everything.length} requests, the draft and both offices)`, () => {
  const failures = [];
  for (const typed of everything) {
    if (!requestIn(typed).says) continue;
    const answer = answerTo(typed, true);
    const ids = Object.keys(ID).filter((id) => "items" in answer && answer.items.some((each) => each.id === ID[id]));
    for (const [way, draft] of drafts(typed, ids))
      for (const [where, message] of [["draft", [draft.question, ...draft.about.map(([, value]) => value)].join(" ")], ...sent(draft)]) {
        const missing = lost(typed, message);
        if (missing.length > 0) failures.push(`${way}, ${where}: ${typed} → ${missing.join(", ")}`);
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
    for (const typed of [...["5-6 cases", "1/2 case", "2.5 cases", "$20", "@ $36.50", "$22/case"].flatMap((amount) => [`${amount} ${name}`, `${name} ${amount}`]), `${name} needed by 12/30`, `${name} Jan 15`, `${name} by the 5th`, `${name} 2:30 pm`]) {
      const answer = answerTo(typed, true);
      assert.deepEqual([answer.kind, answer.items?.map((each) => each.id)], ["partly", [ID[id]]], typed);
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
    assert.ok(!/The one we’ve featured/.test(sentence(wordsFor(answer))), word);
  }
});

test("the tag claims nothing about what we don't carry", () => {
  for (const typed of everything) {
    const said = sentence(wordsFor(answerTo(typed, true)));
    assert.ok(!/haven’t featured|isn’t one of|don’t (?:carry|have|sell)|couldn’t match/i.test(said), typed);
    if (/show that one/.test(said)) assert.ok(!/treet|vienna|arizona|clorox|accept/i.test(typed), typed);
  }
});

test("while they're still writing, the shelf waits", () => {
  for (const typed of ["", "t", "tr", "do you have", "need", "toilet", "fruit", "wat", "water", "pot", "vienna sausages 24", "vienna sausages 24 pa", "treet 5", "treet $3", "case of", "beef st", "deliv"]) assert.equal(answerTo(typed).kind, "writing", typed);
  assert.ok(sameAnswer(answerTo("beef stew"), answerTo("beef stew ")));
  assert.deepEqual(askFor("  ").about, []);
});
