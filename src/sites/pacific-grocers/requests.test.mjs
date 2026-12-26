// Run: node --test src/sites/pacific-grocers/requests.test.mjs
// requests.json holds what a buyer types and what should answer it. No message is written down there:
// the rules below decide what each one must hold, so a wrong message can't be saved as the right one.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { answerTo, askLabel, requestIn, sameAnswer, sentence, wordsFor } from "./answer.ts";
import { askAsWritten, askFor, askForAnother, asTyped, HELP, makeBrandAsk, messageFor, spokenLine } from "./ask.ts";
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

/** Everything both offices would get for this line, from every button that sends it. */
function messages(typed) {
  const draft = askFor(typed);
  const list = [["Guam", messageFor("Guam", draft.about, draft.question ?? "", "")], ["Saipan", [spokenLine(draft.question ?? ""), ...draft.about.map(([, value]) => value)].join(" ")]];
  const boxed = askAsWritten(typed);
  list.push(["written in the sheet", messageFor("Guam", boxed.about, boxed.question ?? "", "")]);
  return list;
}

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

const NAMES = ["treet", "Armour Treet", "potted meat", "vienna sausage", "original vienna", "chicken vienna sausage", "premium luncheon meat", "beef stew", "fruit punch", "AriZona watermelon", "mucho mango", "golden bear lemonade", "Clorox toilet bowl cleaner"];
const AFTER = [
  "for 300 people", "without shells", "every week", "by Friday", "and rice", "contain peanuts", "halal", "no salt added", "for my store in Saipan", "to Merizo tomorrow", "price", "delivery to Yigo", "minimum order", "on credit terms", "with wheat",
  "50 lb and eggs", "for a party of 80 on Saturday, thanks", "but not frozen", "at 2:30 pm", "if it's under $40", "expiring after March", "or something like it", "instead of Spam", "and 3 bags of ice", "please call 671-555-0100", "10% discount", "Jan 15", "by the 5th", "on 12/31", "since 2024",
];
const BEFORE = ["how much is", "whats the price of", "2 cases", "do you deliver", "is there still", "my rep forgot the", "we don't want", "Hafa Adai, can I get", "ran out of", "6/#10", "I need 48/5.5 oz", "two dozen", "12 oz", "Who makes the", "cheapest"];
const joined = [...NAMES.flatMap((name) => AFTER.map((after) => `${name} ${after}`)), ...NAMES.flatMap((name) => BEFORE.map((before) => `${before} ${name}`)), ...NAMES.flatMap((name, i) => NAMES.slice(i + 1).map((other) => `2 cases ${name} 1 case ${other}`))];
export const everything = [...new Set([...written, ...joined])];

test(`no word is lost (${everything.length} requests)`, () => {
  const failures = [];
  for (const typed of everything) {
    if (!requestIn(typed).core) continue;
    for (const [office, message] of messages(typed)) {
      const missing = lost(typed, message);
      if (missing.length > 0) failures.push(`${office}: ${typed} → ${missing.join(", ")}`);
    }
    // Nor from "Something else", or from the one item they named.
    const another = askForAnother(typed);
    const missing = lost(typed, messageFor("Guam", another.about, another.question ?? "", ""));
    if (missing.length > 0) failures.push(`something else: ${typed} → ${missing.join(", ")}`);
    const answer = answerTo(typed, true);
    if (answer.kind === "found" || (answer.kind === "partly" && requestIn(typed).named.length === 1)) {
      for (const each of answer.items) {
        const picked = askFor(typed, each);
        if (picked.question === asTyped(typed) || answer.kind === "found") continue;
        failures.push(`picked: ${typed}`);
      }
    }
  }
  assert.deepEqual(failures, []);
});

test("anything left over goes exactly as typed, with nothing wrapped around it", () => {
  for (const typed of everything) {
    const { whole, core } = requestIn(typed);
    const draft = askFor(typed);
    if (!core) continue;
    if (!whole) {
      const [said, help, ...more] = draft.question.split("\n");
      assert.equal(said, typed.trim());
      assert.ok(more.length === 0 && (help === undefined || help === HELP), typed);
      if (/\?|\b(?:need|want|please|how|what|when|where)\b/i.test(typed)) assert.equal(help, undefined, typed);
      assert.equal(draft.subject, undefined);
      assert.equal(spokenLine(said).replace(/^Hi, /, "").toLowerCase().replace(/^hi, /, ""), typed.trim().toLowerCase().replace(/^hi, /, ""));
      assert.ok(draft.about.every(([label]) => label === "Seen on the site"), typed);
    } else assert.match(draft.question, /^(?:Do you have .+ in stock\? |Which \w+ products)/, typed);
    assert.ok(!/do you carry|looking for:/i.test(messageFor("Guam", draft.about, draft.question.replace(typed.trim(), ""), "")), typed);
  }
});

test("words left over never come from the item's own list by mistake", () => {
  for (const typed of joined) if (AFTER.some((after) => typed.endsWith(after))) assert.equal(requestIn(typed).whole, false, typed);
  for (const word of FILLER) assert.ok(MAY_DROP.has(word), word);
  for (const phrase of FILLER_PHRASES) for (const word of phrase) assert.ok(MAY_DROP.has(word), word);
  for (const word of ["no", "not", "without", "for", "every", "price", "wheat", "halal", "friday", "saipan", "people"]) assert.ok(!FILLER.has(word), word);
});

test("the size they wrote is in the question itself, so Saipan hears it", () => {
  for (const typed of ["potted meat 3oz", "fruit punch 20 oz", "vienna original 6-pack", "lemonade 22 oz", "2 cases of treet", "potted meat 5 oz", "beef stew #10 can", "vienna 24 pack"])
    for (const number of typed.match(/\d+/g)) assert.ok(spokenLine(askFor(typed).question).includes(number), typed);
  assert.equal(askFor("potted meat 5 oz").question, "Do you have Armour Potted Meat, 5 oz, in stock? How much is a case, and how many come in it? I saw the 3 oz can on your site.");
});

test("the tag, the button and the message are about the same things", () => {
  for (const [typed, asks] of [["Treet, Vienna, potted meat", 3], ["vienna sausage, arizona, clorox", 3], ["2 cases vienna 1 case mucho mango", 2]]) {
    const answer = answerTo(typed, true);
    assert.equal(askLabel(answer), asks === 2 ? "Ask about both" : `Ask about all ${asks}`);
    assert.ok(askFor(typed).question.startsWith(`Do you have ${typed} in stock?`));
  }
});

test("an item's own Ask is about that item, with the amount written for it", () => {
  assert.equal(askFor("vienna sausage, arizona, clorox", item("clorox")).question, "Do you have Clorox Toilet Bowl Cleaner in stock? How much is a case, and how many come in it?");
  assert.match(askFor("20 cases of vienna sausage", item("chicken")).question, /^Do you have Armour Chicken Vienna Sausage, 20 cases, in stock\?/);
  assert.match(askFor("2 cases vienna 1 case mucho mango", item("mango")).question, /^Do you have AriZona Mucho Mango, 1 case, in stock\?/);
  assert.doesNotMatch(askFor("potted meat 5 oz", item("potted")).question, /5 oz/);
  assert.deepEqual([askFor("is treet halal", item("treet")).question, askFor("is treet halal", item("treet")).subject], ["is treet halal", "Treet Luncheon Meat"]);
});

test("something else", () => {
  assert.equal(askForAnother("Armour").question, "Do you carry other Armour products?");
  assert.equal(askForAnother("Armour").question, makeBrandAsk("Armour").question);
  assert.equal(askForAnother("armour prices").question, `armour prices\n${HELP}`);
  assert.equal(askForAnother("vienna").question, "Do you have any other vienna? I saw the two on your site.");
  assert.equal(askForAnother("vienna 24 pack").question, `vienna 24 pack\n${HELP}`);
});

test("a few bare words get one fixed line, a question or a request gets nothing", () => {
  for (const typed of ["rice", "oxtail", "gluten free snacks", "halal chicken", "Clorox 1 gallon", "price list", "delivery to Saipan"]) assert.equal(askFor(typed).question, `${typed}\n${HELP}`);
  for (const typed of ["rice?", "need 5 cases by Friday", "is treet halal", "how much is treet", "please call me about rice", "Please deliver to Hagatna", "deliver 5 cases of treet to merizo", "We're out of rice", "beef stew and rice for a party of 300 people"]) assert.equal(askFor(typed).question, typed);
  assert.equal(spokenLine(askFor("Rice, 50 lb").question), "Hi, rice, 50 lb. Can you help with this?");
});

test("a date is never how much", () => {
  for (const when of ["Jan 15", "by the 5th", "12/31", "on 12/31/2026", "by January 3rd", "15 March", "2:30 pm", "by 5 pm", "for 2027"]) {
    const typed = `treet ${when}`;
    assert.equal(requestIn(typed).named[0].amounts.length, 0, typed);
    assert.equal(answerTo(typed, true).kind, "partly", typed);
    assert.ok(askFor(typed).question.startsWith(typed), typed);
  }
  for (const typed of ["treet 48/5.5 oz", "treet 12/12 oz", "treet 6/#10", "treet 24/12", "treet 1/2 gallon"]) assert.equal(requestIn(typed).named[0].amounts.length, 1, typed);
});

test("read out on the phone: one Hi, and a small letter unless it's a name", () => {
  for (const [typed, said] of [
    ["Need 10 cases of Treet by Friday morning", "Hi, need 10 cases of Treet by Friday morning"],
    ["Rice, 50 lb", "Hi, rice, 50 lb"],
    ["Saipan hours", "Hi, Saipan hours"],
    ["Kikkoman soy sauce", "Hi, Kikkoman soy sauce"],
    ["I need rice", "Hi, I need rice"],
    ["Hafa Adai, do you deliver?", "Hafa Adai, do you deliver?"],
    ["Friday delivery?", "Hi, Friday delivery?"],
  ]) assert.equal(spokenLine(typed), said);
});

test("the tag claims nothing about what we don't carry", () => {
  for (const typed of everything) {
    const said = sentence(wordsFor(answerTo(typed, true)));
    assert.ok(!/haven’t featured|isn’t one of|don’t (?:carry|have|sell)|couldn’t match/i.test(said), typed);
    if (/show that one/.test(said)) assert.ok(!/treet|vienna|arizona|clorox/i.test(typed), typed);
  }
});

test("while they're still writing, the shelf waits", () => {
  for (const typed of ["", "t", "tr", "do you have", "need", "toilet", "fruit", "wat", "water", "pot", "vienna sausages 24", "vienna sausages 24 pa", "treet 5", "case of", "beef st", "deliv"]) assert.equal(answerTo(typed).kind, "writing", typed);
  assert.ok(sameAnswer(answerTo("beef stew"), answerTo("beef stew ")));
  assert.deepEqual(askFor("  ").about, []);
});
