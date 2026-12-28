// Run: node --test src/sites/pacific-grocers/requests.test.mjs
// requests.json holds what a buyer types and what should answer it. No message is written down there:
// the rules below decide what each one must hold, so a wrong message can't be saved as the right one.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { answerTo, askLabel, isAside, movedOn, refuses, requestIn, sameAnswer, sentence, rulesOut, spokenFor, stillTrue, wordsFor } from "./answer.ts";
import { asOne, holds } from "./inside.ts";
import { askAsWritten, askFor, askForAnother, follow, LABEL, makeBrandAsk, messageFor, withoutItem, withoutOurs } from "./ask.ts";
import { nameOf, PUBLISHED_ITEMS } from "./data.ts";
import { getWarehouseStatus, rightNow } from "./hours.ts";
import { callsSaipan } from "./places.ts";
import { guarded, loadReading } from "./reading.ts";
import { FILLER, FILLER_PHRASES } from "./words.ts";

await loadReading();

const ID = { treet: "armour-treet", premium: "armour-premium-luncheon", potted: "armour-potted-meat", vienna: "armour-vienna-original", chicken: "armour-vienna-chicken", stew: "armour-beef-stew", punch: "arizona-fruit-punch", watermelon: "arizona-watermelon", mango: "arizona-mucho-mango", lemonade: "arizona-golden-bear", clorox: "clorox-toilet-bowl-bleach" };
/**
 * Mango is on the label of two more drinks, so a no to mango may take those with it, or leave the whole of it to a person.
 * It takes nothing else, and it never adds anything. Which wordings do is pinned in "a no to a flavor leaves out every drink".
 */
const MANGO_TOO = [ID.punch, ID.watermelon];
const asWanted = (typed, got, wanted) => {
  const gone = wanted.filter((id) => !got.includes(id));
  return got.every((id) => wanted.includes(id)) && (gone.length === 0 || (/\bmango/i.test(typed) && !wanted.includes(ID.mango) && (gone.every((id) => MANGO_TOO.includes(id)) || (got.length === 0 && /\b(?:do not include|never use) (?:the )?mango/i.test(typed)))));
};
/** What every row must say, written here by hand: the brand, the item, and all that's printed under it on the list. */
const FULL = { treet: "Armour Treet Luncheon Meat", premium: "Armour Premium Luncheon Meat, pork", potted: "Armour Potted Meat", vienna: "Armour Vienna Sausage Original, 6-pack", chicken: "Armour Chicken Vienna Sausage, 6-pack", stew: "Armour Beef Stew", punch: "AriZona Fruit Punch, fruit juice cocktail, Tall Boy, 20 fl oz", watermelon: "AriZona Watermelon, fruit juice cocktail, Tall Boy, 20 fl oz", mango: "AriZona Mucho Mango, fruit juice cocktail, Tall Boy, 20 fl oz", lemonade: "AriZona Lite Lemonade Strawberry, Jack Nicklaus Golden Bear, 22 fl oz", clorox: "Clorox Toilet Bowl Cleaner, with bleach, Rain Clean, 24 fl oz" };
const item = (name) => PUBLISHED_ITEMS.find((each) => each.id === ID[name]);
const groups = JSON.parse(fs.readFileSync(new URL("./requests.json", import.meta.url), "utf8"));
const written = Object.values(groups).flat().map(([typed]) => typed);

/** The only words a message may leave out. Written here by hand, apart from the site's own list. */
const MAY_DROP = new Set(
  ("do does you u yall guys i im ive we weve were me us have has got get carry sell stock need needs want wants order buy the a an some any more r please pls plz thanks thank thx tnx ty tysm salamat hi hello hey yo hafa adai in of to is are there " +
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

test(`whatever they type goes exactly as typed, whichever way they ask (${generated.length} made from the catalogue)`, () => {
  const wrong = [];
  for (const { typed, id } of generated) {
    for (const [way, draft] of drafts(typed, [id])) {
      if (draft.question !== typed) wrong.push(`${way}: ${typed} → ${draft.question}`);
      for (const [office, message] of sent(draft)) if (office === "Guam" ? !message.endsWith(`\n\n${LABEL}\n${typed}`) : !message.startsWith(typed)) wrong.push(`${way}, ${office}: ${typed} → ${message}`);
    }
    const tapped = askFor(typed, item(id));
    if (tapped.subject !== item(id).short || tapped.about.length !== 1 || !["Item", "Closest item shown"].includes(tapped.about[0][0]) || tapped.about[0][1] !== FULL[id]) wrong.push(`row: ${typed}`);
  }
  assert.deepEqual(wrong.slice(0, 20), []);
});

const standard = ({ brand, short, unitShown }) => `Do you have ${brand} ${short} in stock? ${unitShown ? "How much is a case, and how many come in it?" : "What size is the can, and how much is a case?"}`;

test("what they typed is the question, a bare name too, and our plain question is only offered", () => {
  for (const [typed, id] of [["treet", "treet"], ["Armour Treet Luncheon Meat", "treet"], ["armour tret", "treet"], ["beefstew", "stew"], ["mucho mango", "mango"], ["clorox", "clorox"], ["fruit punch", "punch"], ["3 cases treet", "treet"], ["treet?", "treet"]]) {
    for (const draft of [askFor(typed), askFor(typed, item(id))]) {
      assert.deepEqual([draft.question, draft.suggest, draft.subject, draft.about.length, draft.about[0][0]], [typed, standard(item(id)), item(id).short, 1, "Item"], typed);
    }
  }
  for (const typed of everything.filter((each) => requestIn(each).says)) for (const [way, draft] of drafts(typed, ["treet"])) {
    assert.equal(draft.question, typed.trim(), way);
    // Offered wherever a price is the next thing to ask, and never beside hours, delivery or an address.
    if (way === "ask" || way === "tap") assert.equal(/^(?:What does this cost|Do you have )/.test(draft.suggest), !isAside(answerTo(typed, true)), typed);
    else assert.equal(draft.suggest, undefined, typed);
  }
  // Nothing typed: the box opens empty, with the plain question for the item they pressed one tap away.
  for (const each of PUBLISHED_ITEMS) assert.deepEqual([askFor("", each).question, askFor("", each).suggest], [undefined, standard(each)]);
  assert.deepEqual([askFor("").question, askFor("").suggest, askForAnother(" ").suggest], [undefined, undefined, undefined]);
});

test("a row shows only the one item they picked, and nothing read out of their words", () => {
  for (const typed of everything) {
    const { about } = askFor(typed);
    assert.ok(about.length === 0 || (about.length === 1 && about[0][0] === "Item" && Object.values(FULL).includes(about[0][1])), `${typed}: ${about}`);
  }
  for (const typed of ["treet and vienna sausage", "2 cases vienna 1 case mucho mango", "vienna", "arizona", "beef stew, mucho mango", "treet for 300 people"]) assert.deepEqual(askFor(typed).about, [], typed);
  assert.deepEqual(askFor("3 cases of treet"), { subject: "Treet Luncheon Meat", item: ID.treet, about: [["Item", FULL.treet]], question: "3 cases of treet", suggest: standard(item("treet")), office: undefined });
});

test("tapping a product keeps the whole line, and says which one", () => {
  for (const [typed, id] of [["3 cases of Mucho Mango at $22 by Fri 1/8, no peanuts, plus Beef Stew", "mango"], ["Clorox Toilet Bowl Cleaner 32 oz", "clorox"], ["2 cases vienna 1 case mucho mango", "mango"], ["vienna sausage, arizona, clorox", "clorox"], ["is treet halal", "treet"]]) {
    const draft = askFor(typed, item(id));
    assert.equal(draft.question, typed);
    assert.equal(draft.subject, item(id).short);
  }
  assert.equal(askFor("3 cases vienna", item("chicken")).question, "3 cases vienna");
  assert.equal(askFor("", item("stew")).suggest, "Do you have Armour Beef Stew in stock? What size is the can, and how much is a case?");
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
    assert.match(askLabel(answer, typed), /^Ask (?:us|my question|about shipping|about all of this|about [A-Z][A-Za-z ]+)$/, typed);
    // The only numbers on the tag are ours, and a whole size or pack of theirs that we haven't shown.
    for (const number of sentence(wordsFor(answer)).replace(/Ask us about an? [\d.]+(?:-pack| [a-z ]+)\./, "").match(/\d[\d,.]*/g) ?? []) assert.ok(/^(?:6|8|20|22|24|5,000|5|196|96913|96950|717|10000)\.?,?$/.test(number), `${typed}: ${number}`);
  }
  assert.equal(askLabel(answerTo("mucho mango", true), "mucho mango"), "Ask about Mucho Mango");
  for (const typed of ["bleach", "calrose rice", "SPAM", "oxtail"]) assert.equal(askLabel(answerTo(typed, true), typed), `Ask about ${typed}`);
  for (const typed of ["fruit punch, no Arizona", "treet and vienna", "treet for 300 people"]) assert.equal(askLabel(answerTo(typed, true), typed), "Ask about all of this");
  for (const typed of ["do you deliver to Okinawa", "ship to Chuuk"]) assert.equal(askLabel(answerTo(typed, true), typed), "Ask about shipping");
  // "Ask us" is said once: in the answer or on the button.
  for (const typed of everything) assert.ok((`${sentence(wordsFor(answerTo(typed, true)))} ${askLabel(answerTo(typed, true), typed)}`.match(/ask us/gi)?.length ?? 0) < 2, typed);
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

test("a size or a pack they turn down is never shown, whichever side of the brand it's on", () => {
  const SIZES = [["6-pack", "6-pack", "6 pack", "six pack", "6pk", "6-packs"], ["20 fl oz bottle", "20 fl oz", "20-oz", "20oz", "20 fl oz bottles", "20 ounce", "591 ml"], ["22 fl oz can", "22 fl oz", "22-oz", "22oz", "22 oz cans"], ["24 fl oz bottle", "24 fl oz", "24-oz", "24oz bottles"]];
  const BRANDS = ["Armour", "AriZona", "Clorox"];
  const shown = (typed) => { const answer = answerTo(typed, true); return "items" in answer ? answer.items : []; };
  const wrong = [];
  let tried = 0;
  const check = (typed, brands, units) => {
    tried++;
    const left = PUBLISHED_ITEMS.filter((each) => brands.includes(each.brand) && !units.includes(each.unitShown)).map((each) => each.id);
    const got = shown(typed).map((each) => each.id);
    // Showing nothing and asking is always safe. Showing one they turned down never is.
    if (got.some((id) => !left.includes(id)) || (got.length > 0 && got.length !== left.length)) wrong.push(`${typed}: ${got}`);
    // Beside a brand that comes in it, the rest of the brand has to be there.
    if (units.some((unit) => PUBLISHED_ITEMS.some((each) => brands.includes(each.brand) && each.unitShown === unit)) && got.length !== left.length) wrong.push(`${typed}: ${got.length} of ${left.length}`);
  };
  for (const [unit, ...ways] of SIZES) for (const way of ways) for (const brand of BRANDS) {
    for (const typed of [`${brand} no ${way}`, `no ${way} ${brand}`, `${brand}, not the ${way}`, `${brand} without ${way}`, `${brand.toLowerCase()} except ${way}`, `do you have ${brand}, no ${way} please`, `${brand} hold the ${way}`]) check(typed, [brand], [unit]);
    for (const [second, other] of SIZES) if (second !== unit) for (const typed of [`${brand} no ${way} or ${other}`, `${brand}, no ${other} and no ${way}`]) check(typed, [brand], [unit, second]);
  }
  for (const [unit, way] of SIZES) for (const [second, other] of SIZES) check(`Armour and AriZona, no ${way} or ${other}`, ["Armour", "AriZona"], [unit, second]);
  assert.ok(tried > 600, String(tried));
  assert.deepEqual(wrong.slice(0, 30), []);
  // A size they do want still finds it, and a hold on cases is still a request.
  assert.deepEqual(shown("arizona 20 oz no 22 oz").length, 3);
  assert.equal(askFor("arizona no 20 oz", item("lemonade")).about.length, 1);
});

test("a village or an island names the office", () => {
  for (const [typed, office] of [["ketchup for Garapan", "saipan"], ["rice, San Roque", "saipan"], ["treet to Dededo", "guam"], ["rice", undefined], ["from Guam to Saipan", "saipan"], ["rice for Chuuk", undefined]]) for (const [, draft] of drafts(typed, ["treet"])) assert.equal(draft.office, office, typed);
});

test("a place they said no to never picks its office", () => {
  const no = [
    "Please do not send this to Saipan", "don't send to Saipan", "not Saipan", "never ship this to Garapan", "rice for Guam, not Saipan", "Send it to Guam instead of Saipan", "treet, but not for our Saipan store", "This is not for Barrigada", "Saipan? No.", "dont deliver to Dededo",
    "We don’t want this going to Saipan", "no Saipan delivery please", "Everywhere except Saipan", "not Saipan but Guam", "2 cases treet. Do not ship to San Roque.", "Do NOT send to the Guam office", "vienna for Tumon rather than Garapan", "this never goes to Saipan", "Anywhere but Saipan", "Ship to Guam, never Saipan",
    "It isn't for Saipan", "Saipan, no thanks",
  ];
  for (const typed of no) for (const [, draft] of drafts(typed, ["treet"])) assert.equal(draft.office, undefined, typed);
  for (const [typed, office] of [["no rush, send to Saipan", "saipan"], ["We don't have an account. This is for Saipan.", "saipan"], ["treet for Barrigada, no peanuts", "guam"], ["no treet, just rice for Garapan", "saipan"]]) assert.equal(askFor(typed).office, office, typed);
});

test("something else", () => {
  assert.equal(askForAnother("vienna").question, "vienna");
  for (const typed of everything) {
    const { title, about } = askForAnother(typed);
    assert.deepEqual([title, about], ["Ask in your own words", []], typed);
  }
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
    // "Menu" asks for the whole list.
    if (["menu", "everything", "catalog"].includes(word)) continue;
    const answer = answerTo(word, true);
    assert.ok(!("items" in answer), word);
  }
});

test("the tag claims nothing about what we don't carry", () => {
  for (const typed of everything) {
    const said = sentence(wordsFor(answerTo(typed, true))).replace("We don’t have that answer here.", "");
    assert.ok(!/haven’t featured|isn’t one of|don’t (?:carry|have|sell|show)/i.test(said), typed);
    assert.ok(!/match/i.test(said) && !/match/i.test(spokenFor(answerTo(typed, true), "it")), typed);
    assert.ok(!/^(?:yes|no)\b/i.test(said), typed);
  }
});

test("while they're still writing, the shelf waits", () => {
  for (const typed of ["", "t", "tr", "do you have", "need", "toile", "fruit", "wat", "water", "pot", "vienna sausages 24", "vienna sausages 24 pa", "treet 5", "treet $3", "case of", "beef st", "deliv"]) assert.equal(answerTo(typed).kind, "writing", typed);
  // One thing here is for it, so there's no need to wait for the rest.
  assert.deepEqual(answerTo("toilet").items?.map(({ id }) => id), [ID.clorox]);
  assert.ok(sameAnswer(answerTo("beef stew"), answerTo("beef stew ")));
  assert.deepEqual(askFor("  ").about, []);
});

test("the item they picked goes by its brand, name and size, and says when it only comes close", () => {
  for (const [typed, id, close] of [["fruit punch 24 oz", "punch", true], ["AriZona fruit punch 20 oz", "punch", false], ["", "punch", false], ["vienna 12 pack", "chicken", true], ["rice 50 lb, vienna", "vienna", false], ["clorox toilet cleaner 32 oz, mucho mango 20 oz", "clorox", true], ["bleach", "clorox", true], ["watermelon", "watermelon", false],
    // We couldn't read a weight on the potted meat in the ad, so none is given.
    ["potted meat 5 oz", "potted", false]]) assert.deepEqual(askFor(typed, item(id)).about, [[close ? "Closest item shown" : "Item", FULL[id]]], typed);
  // Every way in: a bare name and Enter, a tap with nothing typed, and a tap after any words.
  for (const [id, names] of Object.entries(NAMES)) {
    for (const draft of [askFor("", item(id)), ...names.flatMap((name) => [askFor(name), askFor(name, item(id)), askFor(`${name} please`, item(id))]), askFor("something for the cafe", item(id))]) assert.deepEqual(draft.about, [["Item", FULL[id]]], `${id}: ${draft.question}`);
    for (const office of ["Guam", "Saipan"]) assert.ok(messageFor(office, askFor(names[0]).about, names[0], "").includes(`\nItem: ${FULL[id]}\n`));
  }
});

test("the item can come off the message, and nothing of it stays", () => {
  const tapped = askFor("treet", item("treet"));
  const words = "no treet, just rice";
  const message = messageFor("Guam", withoutItem(tapped).about, words, "Store · 671-555-0100");
  assert.equal(message, `Office: Guam\n\n${LABEL}\n${words}\n\nStore · 671-555-0100`);
  assert.equal(withoutItem(tapped).subject, undefined);
  assert.deepEqual(makeBrandAsk("Armour"), { subject: "Armour", about: [["Brand", "Armour"]], suggest: "Do you carry other Armour products?" });
  assert.deepEqual([withoutItem(tapped).suggest, withoutItem(tapped).item], [undefined, undefined]);
});

test("a long order arrives whole, its lines as they were pasted", () => {
  const lines = Array.from({ length: 34 }, (_, i) => `${i + 1} cases item number ${i + 1} for the store, treet`);
  const order = `${lines.join("\n")}\nNo substitutions and no peanuts`;
  assert.ok(order.length > 1200);
  for (const [, draft] of drafts(order, ["treet"])) for (const [, message] of sent(draft)) assert.ok(message.includes(order));
  assert.equal(sentence(wordsFor(answerTo(order, true))), "We can’t tell from here. Ask us.");
});

test("no search can stop the page", () => {
  for (const typed of ["mango is the one ".repeat(180), `${"please ".repeat(280)}no`, "no mango, ".repeat(199), "mango no ".repeat(330), "mango - ".repeat(370), "i don't want ".repeat(230), "treet, mango i don't need ".repeat(110), "besides ".repeat(370), "treet other than ".repeat(170), "forget the ".repeat(270), `treet${" ".repeat(2900)}no`, "🍜", "udon 🍜", "🙏🏽", "👨‍👩‍👧", "🇬🇺", "𩸽", "𠮷 treet", "%", "(((", "\\", "[", "constructor", "__proto__ treet", "toString", "hasOwnProperty", "valueOf", "a".repeat(3000), "beef".repeat(750), "treet ".repeat(500), "1".repeat(3000), "\n\n\n", "treet\n\n", "treet, ".repeat(400), "3 cases of treet, ".repeat(150), "we have treet ".repeat(200), "no treet and ".repeat(200)]) {
    const from = process.cpuUsage();
    for (const rested of [false, true]) sentence(wordsFor(answerTo(typed, rested)));
    for (const [, draft] of drafts(typed, ["treet"])) if (typed.trim()) assert.equal(draft.question, typed.trim());
    // Its own time, not the clock's: this Mac is often busy with something else.
    const { user } = process.cpuUsage(from);
    assert.ok(user < 1_000_000, `${typed.slice(0, 20)}: ${user / 1000} ms`);
  }
});

test("a result goes the moment the words no longer mean it", () => {
  const stew = answerTo("beef stew");
  for (const typed of ["n beef stew", "no beef stew", "beef stew mix", "beef ste", "beef", "", "leave out beef stew"]) assert.equal(stillTrue(stew, typed), null, typed);
  for (const typed of ["beef stew ", "2 cases beef stew", "beef stew for 30", "beef stew and rice"]) assert.deepEqual(stillTrue(stew, typed)?.items.map((each) => each.id), [ID.stew], typed);
});

test("every part of an order is on the shelf or named", () => {
  assert.equal(sentence(wordsFor(answerTo("5 cases vienna 2 cases romaine", true))).includes("romaine"), true);
  assert.deepEqual(answerTo("treet, eggs, mac and cheese and 16/20 shrimp", true).also, ["eggs", "mac and cheese", "shrimp"]);
  assert.deepEqual(answerTo("treet & vienna", true).also, []);
});

test("the clock crosses noon, closing and midnight", () => {
  const at = (weekday, minutes) => { const { open, detail } = getWarehouseStatus({ weekday, minutes }); return `${open} ${detail.replace(/\u00a0/g, " ")}`; };
  assert.deepEqual([at(6, 719), at(6, 720)], ["true Closes at 12:00 pm", "false Opens Monday at 8:00 am"]);
  assert.deepEqual([at(1, 479), at(1, 480), at(1, 1019), at(1, 1020)], ["false Opens today at 8:00 am", "true Closes at 5:00 pm", "true Closes at 5:00 pm", "false Opens tomorrow at 8:00 am"]);
  assert.deepEqual([at(5, 1439), at(6, 0), at(0, 700), at(1, 0)], ["false Opens Saturday at 8:00 am", "false Opens today at 8:00 am", "false Opens Monday at 8:00 am", "false Opens today at 8:00 am"]);
});

/** Three rounds of 25, each written before it was tried, and the ones that got through the first time are why the check reads the way it does. */
const TURNED_AWAY = [
  "treet but hold off on the vienna",
  "armour stuff, beef stew makes me sick",
  "arizona drinks, my kids hate mango",
  "vienna sausage, chicken upsets my stomach so not that",
  "canned meat, never again the potted kind",
  "all your arizona aside from watermelon",
  "arizona rather than the lemonade ones",
  "vienna, chicken's off the table",
  "nix the mango, arizona only",
  "armour cans sans potted meat",
  "luncheon meat, treet is banned at our school",
  "arizona, we ditch the fruit punch",
  "armour, can do without the stew",
  "canned meats, steer clear of vienna",
  "arizona flavors, watermelon isn't for us",
  "armour, everything except the potted",
  "2 cases arizona, neither mango nor punch",
  "vienna sausage instead of the chicken kind",
  "armour, pass on the beef stew",
  "arizona, I'm over watermelon",
  "canned meat, anything besides treet",
  "arizona, none of that mango",
  "vienna, bawal chicken",
  "armour items, scratch the stew",
  "arizona, watermelon is a no-go",
  "arizona, count out the mango",
  "armour, we've had it with potted meat",
  "canned meats, forget the treet",
  "arizona, hard pass, watermelon",
  "vienna, chicken gives me hives",
  "armour, zero interest in stew",
  "treet, vienna is off limits",
  "arizona, less the punch",
  "armour, leaving stew aside",
  "arizona sans punch pls",
  "armour cans, stew excluded",
  "arizona, watermelon not needed",
  "canned meat, but the potted one is a hard no",
  "vienna 6 pack, not chicken kind",
  "armour, wife can't stand potted meat",
  "arizona (mango = no)",
  "armour, potted meat never",
  "arizona, skip watermelon and mango",
  "armour, w/o treet",
  "arizona, any flavor but mango",
  "armour, don't send stew",
  "all arizona flavors, watermelon out",
  "armour, quit sending treet",
  "arizona drinks, please no punch or lemonade",
  "vienna, ✗ chicken",
  "arizona, we're off mango now",
  "armour, boss said the stew has to go",
  "arizona, watermelon gets left behind",
  "vienna sausage, chicken tastes bad to us",
  "armour, potted meat sits on our shelf forever",
  "canned meats please, treet doesn't sell",
  "arizona, customers complain about the punch",
  "armour, we already have plenty of stew",
  "arizona drinks, kids spit out mango",
  "treet and vienna, but chicken vienna won't move",
  "armour everything, subtract potted",
  "vienna (hold chicken)",
  "armour, delete stew from the order",
  "arizona, mango's a pass",
  "clorox and armour, minus treet",
  "arizona, I'd rather not have punch",
  "armour, treet can wait",
  "arizona, mango? nope",
  "armour, give the stew a miss",
  "beverages, watermelon allergy here",
  "arizona, watermelon ew",
  "armour: stew = 0",
  "arizona all but the punch",
  "vienna sausage w/out chicken"
];
/** What each one names after its "no", read by hand: every one of our words in the line but the group it's from. */
const GROUPS = /\b(?:armour|arizona|canned meats?|luncheon meat|clorox|beverages)\b|^(?:treet\b.*?(?=vienna)|vienna(?: sausage)?)\b/gi;

test(`a "no" in any words never shows what they turned away (${TURNED_AWAY.length} wordings)`, () => {
  for (const typed of TURNED_AWAY) for (const each of [typed, typed.toUpperCase(), `${typed} please`]) {
    const answer = answerTo(each, true);
    const turned = ["stew", "mango", "watermelon", "potted", "treet", "punch", "chicken", "lemonade", "vienna"].filter((word) => new RegExp(`\\b${word}`, "i").test(each.replace(GROUPS, " ")));
    assert.ok(turned.length > 0, each);
    const shown = "items" in answer ? answer.items.map((one) => one.name.toLowerCase()) : [];
    assert.deepEqual(shown.filter((name) => turned.some((word) => name.includes(word))), [], each);
    if (shown.length === 0) assert.match(sentence(wordsFor(answer)), /^(?:We can’t tell from here\. Ask us|Ask the office with your exact wording|We haven’t shown another pack size\. Ask us about yours|Only eleven of our 5,000\+ products are shown here\. Ask us about it|We may have read that wrong, so we haven’t guessed\. Ask us as written, or try a brand and pack size|We can’t tell from here\. Ask us\. We’ve featured [^.]+)\.$/, each);
    assert.ok(rulesOut(each), each);
    assert.equal(askFor(each).question, each);
  }
});

/** Forty more, written before the check for them was: none uses a phrase the site knows. */
const NOT_A_SEARCH = [
  "the treet keeps coming back dented", "nobody here eats vienna sausage anymore", "arizona collects dust on our shelf", "clorox gave my cleaner a rash", "beef stew sits there for months", "we switched from armour to spam", "I regret the last fruit punch order", "please lay off the mucho mango",
  "watermelon went bad last time", "the owner hates arizona", "potted meat is the one we can't move", "treet got us complaints", "time to retire the beef stew", "our customers turned on vienna sausage", "the lemonade one is a flop", "armour lost our business",
  "kids threw the fruit punch away", "arizona is dead to us", "swap out the treet", "let the clorox go", "toilet bowl cleaner isn't our thing", "we've moved past vienna sausage", "beef stew was a mistake", "mucho mango never sold",
  "the boss vetoed arizona", "return the potted meat", "send the treet back", "ease up on the watermelon", "fruit punch gathers cobwebs", "cross clorox off", "vienna sausage gives me heartburn", "the doctor told me to quit beef stew",
  "arizona tasted off", "armour is on our blacklist", "treet can wait", "hide the lemonade from the kids", "remove fruit punch please", "clorox smell makes us sick", "phase out the potted meat", "who even likes beef stew",
];
const [, notPlain = ""] = /NOT_PLAIN\s*=\s*\[([\s\S]*?)\n\];/.exec(fs.readFileSync(new URL("../../../scripts/plain-check.mjs", import.meta.url), "utf8")) ?? [];

test("a sentence that isn't a plain search brings out nothing, and names nothing", () => {
  const kit = [...notPlain.matchAll(/"((?:[^"\\]|\\.)+)"/g)].map(([, line]) => line);
  assert.ok(kit.length > 50, `${kit.length} lines read from the kit`);
  const all = [...NOT_A_SEARCH, ...kit.flatMap((line) => ["treet", "vienna sausage", "beef stew", "mucho mango", "arizona", "toilet bowl cleaner"].map((name) => line.replaceAll("X", name)))];
  const wrong = [];
  for (const typed of all) {
    const answer = answerTo(typed, true);
    // "Everything but the treet" is plain enough: the other ten, and the one that's left out is said.
    if (/^(?:order |get me )?(?:every|any)thing\b/.test(typed) && "items" in answer) {
      if (answer.items.length + answer.out.length !== PUBLISHED_ITEMS.length || answer.out.some(({ id }) => !movedOn(typed, id))) wrong.push(typed);
      continue;
    }
    if ("items" in answer) wrong.push(typed);
    if (!answer.guess) continue;
    assert.equal(sentence(wordsFor(answer)), "We may have read that wrong, so we haven’t guessed. Ask us as written, or try a brand and pack size.", typed);
    const said = `${spokenFor(answer, "it")} ${askLabel(answer, typed)}`;
    assert.ok(!PUBLISHED_ITEMS.some((one) => said.includes(one.short) || said.includes(one.brand)), typed);
    assert.deepEqual([askFor(typed).about, askFor(typed).question, askFor(typed).suggest], [[], typed, undefined], typed);
    assert.ok(rulesOut(typed), typed);
  }
  assert.deepEqual(wrong, []);
});

/** Four rounds of ordinary searches, each written before it was tried. The first of them tripped on 15 in 50, and the last on 8 in 40. */
const ORDINARY = [
  "2 cases treet for the canteen",
  "quote on arizona for our gas station",
  "beef stew by the pallet to Yigo",
  "vienna sausage for the school lunch program",
  "do you deliver arizona to Merizo on Saturdays",
  "need treet and vienna before Thursday",
  "cheapest luncheon meat you have",
  "price per case mucho mango",
  "clorox cleaner for hotel bathrooms",
  "how long do you keep beef stew in stock",
  "arizona watermelon for a beach party",
  "5 cs potted meat, 2 cs beef stew, thanks",
  "is the fruit punch cold",
  "looking for treet for typhoon supplies",
  "stocking up for typhoon season, 10 cases vienna",
  "who do I call about arizona",
  "can my driver pick up 4 cases treet",
  "treet for our church fiesta next month",
  "do you have vienna for resale",
  "new store opening, need armour items",
  "hi po, may treet ba kayo",
  "sari sari store needs vienna sausage",
  "hello from Tinian, need beef stew",
  "how many cans in a case of beef stew",
  "same order as last month, 3 cases mango",
  "wholesale price arizona 20 oz",
  "toilet bowl cleaner for apartments",
  "my store in Dededo ran out of treet",
  "do you carry armour potted meat",
  "arizona for vending machines",
  "mucho mango pallet price delivered",
  "vienna sausage chicken flavor",
  "beef stew emergency run tonight",
  "can I get an invoice for 6 cases treet",
  "arizona fruit punch for football tournament",
  "any discount on 20 cases beef stew",
  "treet, vienna, stew for hurricane kits",
  "need clorox today for our housekeeping crew",
  "what flavors of arizona do you have",
  "ship 10 cases vienna to Chuuk",
  "fiesta on Sunday, need 8 cases arizona",
  "when is the next shipment of treet",
  "lemonade for the golf course",
  "armour vienna 6 packs for camping",
  "does arizona come in smaller bottles",
  "restaurant opening in Tumon needs clorox",
  "good morning! 3 cases of potted meat pls",
  "looking to buy beef stew for my food truck",
  "treet expiration date",
  "let me know when mucho mango is available",
  "arizona for the snack bar at the pool",
  "send me the price of potted meat",
  "4 cases vienna sausage, charge to our account",
  "is there a minimum for beef stew",
  "clorox for our laundromat",
  "treet for a hundred people",
  "planning a baptism, need mucho mango x 5",
  "how fast can you get treet to Agat",
  "beef stew for my crew on the boat",
  "do the armour cans have pull tops",
  "we go through 3 cases of vienna a week",
  "arizona watermelon in time for Liberation Day",
  "can you match a price on treet",
  "bulk rate for vienna sausage",
  "new customer here, want arizona",
  "what does a case of potted meat weigh",
  "armour for the commissary",
  "is beef stew sold by the case",
  "I run a food truck and want lemonade",
  "treet to stock our dive shop",
  "delivery fee for 1 case arizona",
  "hey, got any mucho mango today?",
  "send 2 cases beef stew to Hagatna by noon",
  "where can I find armour treet on island",
  "we need more toilet bowl cleaner",
  "could someone call me about vienna sausage",
  "first time ordering, 1 case treet",
  "is mucho mango popular",
  "put me down for 6 cases of fruit punch",
  "treet x 3, vienna x 2, stew x 1",
  "how big is the clorox bottle",
  "do you have watermelon in stock this week",
  "arizona drinks for karaoke bar",
  "manager wants 10 cases arizona Friday",
  "send rep to talk about armour products",
  "our tenants ask for clorox",
  "do you restock arizona weekly",
  "50 cases beef stew for relief boxes",
  "which arizona sells the most",
  "treet and eggs for breakfast plates",
  "vienna sausage pack of 6 price",
  "need a receipt with my potted meat order",
  "arizona fruit punch, ice cold for beach day",
  "standing order: 5 cases vienna every Monday",
  "treet for my mom's store in Umatac",
  "add 2 more cases of mango to my order",
  "picking up 3 cases beef stew tomorrow at 9",
  "does treet need refrigeration",
  "restocking arizona for summer",
  "hoping to get vienna sausage before the holiday",
  "treet for the night shift at the hospital",
  "I'd like a standing delivery of vienna sausage",
  "how do I order beef stew from you",
  "arizona six cases, invoice to Pacific Cafe",
  "is there tax on clorox",
  "got a wedding coming up and need lots of mucho mango",
  "do you have beef stew by the dozen",
  "2 pallets arizona, forklift on site",
  "my cousin wants vienna sausage for his boat trip",
  "which size of arizona is cheapest",
  "cleaning company looking for clorox in bulk",
  "treet musubi plates for lunch, need 3 cases",
  "are you open Saturday to pick up vienna",
  "how much would 15 cases of potted meat run me",
  "beef stew and white rice for a school field trip",
  "arizona watermelon for the tennis club",
  "send treet with the next truck to Yona",
  "I heard you carry armour",
  "can I mix arizona flavors in one case",
  "vienna sausage for soldiers on training",
  "want a sample of mucho mango",
  "clorox toilet cleaner for a nail salon",
  "do you sell treet to the public",
  "we serve beef stew every Tuesday",
  "potted meat for hiking snacks",
  "please confirm price for arizona fruit punch",
  "looking at treet for our breakfast menu",
  "order for pickup: treet 2, stew 3",
  "need arizona ASAP, freezer truck ok",
  "email me a quote for toilet bowl cleaner",
  "what is the shelf life of vienna sausage",
  "Guam Island Fiesta needs 30 cases arizona",
  "new restaurant, small order of treet to start",
  "fruit punch for kids party of 40",
  "armour price sheet please",
  "one of each arizona flavor",
  "do you accept checks for a beef stew order",
  "vienna sausage in a big can",
  "arizona for our tour bus guests",
  "can treet be delivered to Andersen gate",
  "restaurant week special, need beef stew",
  "hello, checking on price of clorox",
  "the store needs mango and watermelon by Monday morning",
  "is potted meat halal",
  "need a case of vienna sausage for my nephew",
  "treet, 12 cans, today if possible",
  "wondering about cost of arizona for a carwash fundraiser",
  "4 more cases of beef stew like last time",
  "do you guys supply arizona to schools",
  "fruit punch and lemonade for bingo night",
  "treet and stew for our hardware store break table",
  "arizona fruit punch, 2 cases, net 30",
  "vienna sausage to go with our sari-sari orders",
  "could you quote beef stew for a youth group",
  "clorox toilet cleaner, how strong is it",
  "bring 5 cases mucho mango on your Monday route",
  "interested in armour for my mini mart",
  "arizona for the chapel bake sale",
  "do you have a flyer with treet on it",
  "treet by the case, cash on delivery",
  "vienna sausage for bento boxes",
  "beef stew, how many servings per can",
  "hotel buffet needs 6 cases watermelon arizona",
  "any chance of getting treet this afternoon",
  "lemonade strawberry for the marathon volunteers",
  "can I return empty pallets when I get arizona",
  "looking to resell mucho mango at the flea market",
  "potted meat sandwiches for a wake",
  "what else comes with vienna sausage",
  "clorox for the gym showers",
  "is the armour vienna the same as in the States",
  "arizona cans or bottles",
  "treet for my grandmother's store",
  "10 cases vienna, deliver to loading area behind Payless",
  "beef stew for a fishing derby",
  "how many arizona fit on a pallet",
  "fruit punch refill for our cooler",
  "place an order for treet",
  "monthly delivery of clorox to our office",
  "beef stew available at Kmart?",
  "do you sell arizona in Rota",
  "want to try armour potted meat",
  "half pallet of vienna sausage, half pallet of treet",
  "treet fried rice special, 4 cases a week",
  "mucho mango for the car show",
  "my boss asked for armour prices",
  "toilet bowl cleaner for the airport restrooms",
  "vienna sausage in stock now?",
  "reserve 3 cases treet for Friday",
  "who is the sales rep for arizona",
];

/** Written after the kit began reading a plain ask by its shape. */
const DONE_WITH_IT = [
  "the arizona went straight to the pigs",
  "beef stew was a flop with our crowd",
  "i'd rather starve than order treet",
  "customers hand back the vienna",
  "treet gives me the creeps",
  "my chef banned arizona",
  "vienna sausage is on my naughty list",
  "we ditched clorox last spring",
  "beef stew? ha, good one",
  "please yank the treet",
  "pull arizona from our standing order",
  "clorox stinks up the place",
  "the watermelon one tasted funny",
  "i swore off treet",
  "arizona doesn't move here",
  "we phased out potted meat",
  "kill the vienna order",
  "treet isn't our thing",
  "quit sending me fruit punch",
  "nobody here touches beef stew",
  "arizona is off my list",
  "bye bye treet",
  "i'm over vienna sausage",
  "mango? hard no",
  "beef stew makes me gag",
  "we got burned on the arizona deal",
  "treet can wait",
  "scrap the clorox",
  "zero love for potted meat",
  "our kids can't stand fruit punch",
  "vienna is collecting dust in back",
  "let's retire the beef stew",
  "arizona is dead stock for us",
  "i have treet coming out my ears",
  "someone else brings us clorox",
  "drop the mucho mango from the order",
  "stop with the vienna already",
  "treet, ugh",
  "we're drowning in arizona",
  "the wife vetoed beef stew",
];
test(`${DONE_WITH_IT.length} ways to be done with an item bring out nothing`, () => {
  const shown = DONE_WITH_IT.filter((typed) => "items" in answerTo(typed, true));
  assert.deepEqual(shown, []);
});

/** The tag says it may have read the sentence wrong. */
function closed(typed) {
  return answerTo(typed, true).said?.lead.startsWith("We may have read that wrong") ?? false;
}
/** Orders the way people text them, written before the word lists were looked at. */
const CHATTY = [
  "hey its Rose from the corner store, 3 cs treet pls",
  "u guys got vienna sausage today? lmk",
  "morning! can u drop off 2 cases beef stew b4 lunch",
  "my nino is turning 1, need lots of mucho mango lol",
  "hi good am, how much na ang treet",
  "running to the store in a bit, any arizona ready for pickup?",
  "ok so we need 4 cases vienna and 2 fruit punch for sat",
  "yo whats the ticket on a case of arizona",
  "hi auntie, 1 case beef stew for the rosary tonight pls",
  "sorry to bug you, just checking if u have clorox toilet cleaner",
  "its me again from the gas station, same thing, 5 cs arizona",
  "can I swing by at 4 for 2 cases treet",
  "treet x2, stew x2, thats it thanks",
  "hubby wants vienna sausage for his fishing trip haha",
  "do u take gcash for 3 cases beef stew",
  "need arizona for my daughters quinceanera, like 10 cases",
  "prom committee here, looking for watermelon arizona",
  "hi! PTA bake sale on friday, need fruit punch x 6",
  "do you still have potted meat?",
  "just moved here, where do i buy armour treet",
  "could you squeeze in a delivery of vienna sausage today",
  "heads up im coming for 3 cs treet around 10",
  "big party this weekend so 12 cases mango pls",
  "hello po, order ko 2 case beef stew",
  "bro u got lemonade golden bear?",
  "for the troops at the base, 20 cases vienna",
  "hi miss, how much for one bottle clorox toilet bowl cleaner",
  "im cooking for 80 ppl, how many cases beef stew",
  "can i pay when i pick up the arizona",
  "morning, whats good price for treet per case",
  "thx for yesterday! this time 2 cs potted meat",
  "low on vienna, 3 cs when you can",
  "tita needs treet for her lunch plates",
  "our little shop in Malojloj wants arizona",
  "do yall deliver on sundays? need beef stew",
  "ill take whatever arizona you have, 5 cases",
  "send me pics of the vienna sausage packs",
  "nangga, 2 cases treet and 1 case stew",
  "my kids love mucho mango, 2 cases please!!",
  "gonna need more clorox next week, 2 bottles",
  "hii this is Jun from the car wash, wanna get 2 cs arizona",
  "hey did my treet order ship yet",
  "gm! 5 cases vienna for thursday, same address",
  "omg we sold out of mucho mango already, send 6 more cases",
  "quick question whats the case price on beef stew",
  "wife says get treet, how many in a case",
  "is somebody there? need clorox like now",
  "u open? coming for beef stew",
  "bday party for my lil one, 3 cs fruit punch and cups",
  "do you guys do layaway on 30 cases arizona",
  "hey boss, hook me up with a deal on treet",
  "if u have potted meat pls text me",
  "ordering for my moms funeral, 8 cs vienna sausage",
  "4 treet 2 stew 1 clorox, name is Tina",
  "hello?? anyone get my order for arizona watermelon",
  "can I venmo you for the beef stew",
  "the boys on site want lemonade arizona",
  "just need one lil case of potted meat",
  "trynna find armour vienna sausage chicken kind",
  "whats up, any specials on arizona this month",
  "pls add 1 cs treet to tomorrows drop",
  "hafa! 2 cases mango for the softball girls",
  "my mom wants to know if u sell beef stew by the can",
  "we feeding 200 at the parish hall, need treet",
  "got a big order: 10 vienna, 10 treet, 5 stew",
  "hey is arizona still 20 oz",
  "Good afternoon ma'am, may I have a price list for Armour",
  "need fruit punch asap pretty please",
  "lemme get 3 cases of vienna",
  "be there in 20 for the arizona",
  "treet for spam musubi night at school, 2 cs",
  "u have the big clorox?",
  "could u text me when beef stew comes in",
  "its for a school project, need 1 case potted meat",
  "im at the airport, can someone drop 2 cs arizona at cargo",
  "hey hun, usual order plus 1 case treet",
  "doing inventory, how many cases of vienna did we get last month",
  "want to surprise my dad with a case of beef stew",
  "driver can come at 3 for mucho mango",
  "hi its the hotel, clorox for housekeeping, 4 cs",
  "whats good, 2 cs arizona for the barbershop",
  "hey can i add on to my order, 1 more treet",
  "good evening po, 5 cases vienna for our canteen in Finegayan",
  "aloha! visiting from Hawaii, where can i get armour treet",
  "my freezer died so just canned stuff, 3 cs beef stew",
  "hi, is this the right number for ordering arizona",
  "u deliver to Mangilao rite? 2 cs treet",
  "gotta stock up before the storm, 6 cs vienna and 4 stew",
  "do u think 4 cases of beef stew feeds 100",
  "lookin for mucho mango, the tall ones",
  "one case fruit punch for my coach",
  "hi friend, price for potted meat bulk",
  "can someone help me with a clorox order",
  "saw your ad for armour, how much is treet",
  "i saw arizona at your booth, how do i get some",
  "tell Jun i need 3 cs beef stew",
  "hey happy new year! 2 cs vienna sausage pls",
  "thank u sm, and 1 case mango too",
  "is it ok to order just 1 case of treet",
  "we r a small bakery, need clorox for the restroom",
  "arizona for poker night, 1 case lol",
  "do you ship treet to my son in Yap",
  "can i come see the beef stew cans first",
  "urgent!!! need 8 cases vienna by 5pm",
  "mom said grab 2 potted meats",
  "r u guys the ones that sell arizona wholesale",
  "how late can i grab my treet order",
  "treet pls and thank you",
  "looking for a treet supplier for my new spot",
  "need a quote emailed for vienna, 25 cs",
  "hey its Tony, my regular 6 cs arizona",
  "hi can u bill us for the beef stew",
  "need more of that watermelon arizona, its so good",
  "church youth camp needs vienna 12 cs",
  "hi! do you have a treet display we can use",
  "got room for 2 pallets of arizona tomorrow",
  "cs of mango pls, pickup 2pm",
  "vienna sausage n eggs special this week, need 5 cs",
  "sup, 3 fruit punch 3 watermelon",
  "hello maam pabili ng 2 cases beef stew",
  "yo its Ben from the food truck, running out of vienna, 3 cs",
  "good am! do you deliver treet to Yigo on saturdays",
  "hey sis can you check if arizona watermelon came in",
  "12 beef stew for the wake pls, need by thurs",
  "hi im new here, where do i start if i want armour",
  "what day does the truck come up north, need 4 cs arizona",
  "hi, my boss wants 10 cases of vienna sausage",
  "can u hold on let me count.. ok 7 cs treet",
  "kids are crazy about mucho mango so 5 cases",
  "picking up clorox around noon, is that cool",
  "Hafa adai! our co-op needs arizona fruit punch x 20",
  "how do i open an account, buying treet mostly",
  "hi there, need canned meat for a fishing trip, vienna maybe",
  "u got clorox in the big jugs or just the toilet one",
  "2 cases beef stew plus 2 potted meat, cash",
  "my aunty said u have cheap treet",
  "need arizona for a wedding of 300 ppl",
  "hello, still waiting on my 3 cs of vienna",
  "do i need a business license to buy arizona",
  "just 1 can treet to try first",
  "hi, can you text me when mango arizona is here",
  "need stew and vienna for boat crew, leaving friday",
  "pls send invoice for the 6 cs arizona",
  "hello! want to restock arizona and treet at our store in Merizo",
  "whats ur best price if i take 30 cs vienna",
  "can we split a pallet of arizona between two stores",
  "thx for last time, same again, 4 cs treet",
  "for our vending machine, arizona cans pls",
  "looking to buy 5 cs treet n 5 cs vienna today",
  "hi maam/sir, magkano po ang vienna sausage",
  "could you set aside 2 cs watermelon till 6",
  "delivery to the high school cafeteria, 8 cs fruit punch",
  "our delivery was short 1 cs treet",
  "wrong item came, i ordered beef stew",
  "morning! need about 3 or 4 cases of armour stew",
  "any chance u have treet today",
  "we do bbq plates on weekends, need arizona 6 cs",
  "grandma loves potted meat lol 1 case",
  "whats the smallest order for vienna",
  "arizona watermelon 10cs, bill to our account",
  "hello its the school again, 15 cs fruit punch for field day",
  "hi just wanna know if treet comes in cases of 24",
  "yo can i get 2 arizona n 2 vienna delivered to Harmon",
  "good pm, may i ask the price of beef stew per case",
  "hey hey! party of 80 on sat, need 4 cs mucho mango",
  "we open at 6, can you bring the vienna before then",
  "ok lets do 5 cs treet and 3 cs potted meat",
  "hi! my store in Talofofo sells a lot of treet",
  "im making breakfast plates, need vienna by the case",
  "could i get a sample of the watermelon arizona",
  "do u guys carry clorox for toilets",
  "4 cs stew this time, 2 cs next time",
  "hi there!! first time buyer, 3 cases of arizona pls",
  "is there a discount if i buy 20 cs of treet",
  "need canned goods for our food drive, beef stew n vienna",
  "hey can my driver pick up 6 cs arizona at 3",
  "we ran thru all the fruit punch, 5 more cs",
  "hey man u got any more of them mucho mangos",
  "please add treet to our weekly order",
  "its for a funeral, need 10 cs arizona asap",
  "hi, email me the price list for armour pls",
  "boss said get 3 cs clorox for the hotel",
  "do u take credit card, i need 2 cs vienna",
  "kids want arizona for lunch, how much a case",
  "Good morning po! order ko 3 cs beef stew",
  "got any deals on treet this month",
  "im in Saipan, how do i get arizona sent here",
  "quick question, how many vienna in one case",
  "yes hi, 1 cs treet 1 cs stew 1 cs vienna",
  "can we do net 30 on 40 cs arizona",
  "hey its me from Dededo mart, usual vienna order",
  "new restaurant opening in Tamuning, need clorox and beef stew",
  "hi i need 2 arizona watermelon, 2 mango, 2 fruit punch",
  "thanks again for the help! 6 cs treet when u can",
  "do the beef stew cans have a pull tab",
  "my wife likes the chicken vienna, 1 cs",
  "hello, is anyone there? need 3 cs arizona today",
  "r u open sat? need to grab treet",
  "whats the shelf life on armour vienna",
  "super busy week, send double arizona pls",
  "hey its Lani, can we get 3 cs vienna for the regatta",
  "my uncle is roasting a pig sat, need 5 arizona and 2 stew",
  "hi do u sell treet by the half case",
  "need 2 cs clorox before the health inspector comes",
  "how heavy is a case of beef stew",
  "can I swap pickup to friday, 4 cs arizona",
  "yo we got 200 ppl coming, whats a good price on fruit punch",
  "would mucho mango go good with ribs",
  "hi, wholesale price on vienna for a vape shop?",
  "2 treet, 2 vienna, 1 clorox, name is Marlon",
  "my dad has a snack stand in Tumon and wants arizona",
  "pls hurry with the 6 cs beef stew haha",
  "whats the barcode on the treet can",
  "im a chef at a resort, need canned beef stew samples",
  "arizona watermelon for quinceanera, 12 cs",
  "can yall match a price on vienna sausage",
  "is potted meat popular w the filipino crowd",
  "hey dude, 2 cs fruit punch charge my acct",
  "need clorox 4 cs, our janitor is begging",
  "whens the next container w arizona",
  "baby shower tmrw need 2 cs mango",
  "morning boss, 7 cs treet for Hagatna, thanks a million",
  "do you guys wrap the pallet, ordering 40 cs vienna",
  "our regulars drink so much arizona, send 10 cs",
  "i got a PO for 15 cs beef stew, where do i send it",
  "hi! allergic customer asking whats in the vienna",
  "curious how many cs treet fit on one pallet",
  "softball tourney, 6 cs watermelon and 6 cs mango",
  "first order was great, now 4 more cs of stew",
  "need armour potted meat for camping w scouts",
  "u have a lady named Rosa? she does my arizona orders",
  "can i preorder treet for typhoon season",
  "how fast can u get me 3 cs clorox",
  "we are a daycare, is vienna ok to order by the case",
  "tell me about the beef stew",
  "1 case treet and whatever arizona is cheapest",
  "hey, invoice says 5 cs vienna, can u make it 8",
  "grand opening giveaway, thinking 20 cs arizona",
  "is there a limit on fruit punch",
  "good eve sir, 3 treet for the barangay fiesta",
  "hey, 4 cs arizona for the pickleball club",
  "hi do you guys have beef stew ready today",
  "my son is graduating, need 6 cs mucho mango",
  "what time can i get the vienna, truck is on the road",
  "2 cs treet for the fishermens co-op pls",
  "im opening a noodle place, want clorox and canned stuff",
  "yo is the watermelon arizona back in",
  "hello po how much for 1 case potted meat",
  "need treet for musubi, like 200 pcs a day",
  "can you write up a quote, 30 cs beef stew",
  "bus tour coming at 3, 5 cs arizona cans",
  "the night crew wants vienna and fruit punch",
  "hi its Ray, usual 2 cs clorox",
  "how many ounces is the treet can",
  "send 3 cs stew to our Dededo kitchen",
  "bday party this wknd, mango arizona 2 cs",
  "do you sell arizona to families or just stores",
  "price on one pallet of vienna, shipped to Saipan",
  "need canned meat that keeps, treet or stew",
  "hey quick one, is clorox by the case or each",
  "my lola wants potted meat for merienda",
  "looking at arizona for our new cooler",
  "is beef stew good for a food pantry",
  "5 cs vienna, park by the red gate",
  "thank you for yesterday! now 2 cs treet more",
  "i manage a dorm, whats cheapest, vienna or treet",
  "can u send someone with arizona samples",
  "hey boss 6 cs fruit punch before the game",
  "whats the difference between treet and premium luncheon",
  "need arizona and treet, invoice to the church",
  "ok so 3 cs treet, 1 cs vienna and thats it",
  "we got a shift at midnight, can i pick up stew by 5",
  "1 cs clorox for the dialysis clinic",
  "is the chicken vienna spicy",
  "hi! cruise ship in port, 20 cs arizona asap",
  "do you restock arizona on mondays",
  "my kid spilled everything lol need 2 cs punch",
  "u guys got treet for the food stamps folks",
  "morning maam, reorder 8 cs beef stew",
  "pls quote vienna for a jail contract",
];
test(`and on ${CHATTY.length} texted orders, more than 9 in 10 bring out their item`, () => {
  const nothing = CHATTY.filter((typed) => !("items" in answerTo(typed, true)));
  assert.ok(nothing.length * 10 < CHATTY.length, `${nothing.length}: ${nothing.join(" | ")}`);
});

test(`and on ${ORDINARY.length} more it stays quiet for 19 in 20`, () => {
  const tripped = ORDINARY.filter(closed);
  assert.ok(tripped.length * 20 <= ORDINARY.length, tripped.join(" | "));
});

test("and it stays quiet on ordinary searches", () => {
  const [, plain = ""] = /const PLAIN\s*=\s*\[([\s\S]*?)\n\];/.exec(fs.readFileSync(new URL("../../../scripts/plain-check.mjs", import.meta.url), "utf8")) ?? [];
  const kit = [...plain.matchAll(/"((?:[^"\\]|\\.)+)"/g)].flatMap(([, line]) => ["treet", "vienna sausage", "mucho mango"].map((name) => line.replaceAll("X", name)));
  assert.ok(kit.length > 60);
  const plainly = [...Object.values(groups).flat().filter(([, , items]) => items).map(([typed]) => typed), ...kit];
  const tripped = plainly.filter(closed);
  assert.ok(tripped.length * 100 < plainly.length * 2, `${tripped.length} of ${plainly.length}: ${tripped.join(" | ")}`);
});

test("a misspelled item they turned away stays out, with \"for us\", a second one, or inside an order", () => {
  for (const [typed, ids] of [
    ["arizona, no watermellon for us", ["punch", "mango", "lemonade"]], ["arizona without mangoe for me", ["lemonade"]], ["vienna no chikcen for me", []], ["arizona no mango or watermellon for us", ["lemonade"]], ["arizona no guava", []], ["arizona without kiwi or mango", []],
    ["armour without stew or viena for us", ["treet", "potted", "premium"]], ["armour no potted meet", ["vienna", "chicken", "stew"]], ["treet, no viena, 3 cases potted meat", ["treet", "potted"]],
    ["2 cases treet (no beef stew), 3 cases potted meat", ["treet", "potted"]], ["2 cases arizona (no mango), 3 cases vienna sausage", ["lemonade", "vienna", "chicken"]],
  ]) {
    const answer = answerTo(typed, true);
    const shown = "items" in answer ? answer.items.map((one) => one.id) : [];
    if (ids.length === 0) assert.deepEqual(shown, [], typed);
    else for (const [key, id] of Object.entries(ID)) if (/stew|vienna|potted|arizona/.test(id)) assert.equal(shown.includes(id), ids.includes(key), `${typed}: ${id}`);
  }
});

test("words that only sound like a no still find the item", () => {
  for (const [typed, id] of [["no rush, 3 cases treet", "treet"], ["do you not have treet", "treet"], ["treet, not today, tomorrow", "treet"], ["we don't have any treet left", "treet"], ["no treet left", "treet"], ["treet is out, need 3 cases", "treet"], ["we're out of treet", "treet"], ["treet ran out", "treet"], ["i need treet asap no later than friday", "treet"], ["is delivery free for 5 cases of treet", "treet"], ["armour treet for our store in Yigo", "treet"]]) {
    assert.deepEqual(answerTo(typed, true).items?.map((one) => one.id), [ID[id]], typed);
  }
  assert.match(sentence(wordsFor(answerTo("is delivery free", true))), /^Local delivery is free/);
  for (const typed of ["treet", "just checking if you have arizona", "do you have armour products like beef stew", "rice", "is delivery free"]) assert.ok(!rulesOut(typed), typed);
});

/** "Fruit punch, no Arizona": nothing of a brand they refuse may be drawn, named or offered. */
const BRAND_NAMES = { Armour: ["Armour", "armor", "armuor", "armour's"], AriZona: ["AriZona", "arizona", "arizna", "Arizonna"], Clorox: ["Clorox", "clorx", "chlorox"] };
const FLAVORS = { treet: ["treet", "tret", "luncheon meat"], premium: ["premium luncheon meat", "luncheon meat"], potted: ["potted meat", "poted meat"], vienna: ["vienna sausage", "viena sausge", "vienna"], chicken: ["chicken vienna"], stew: ["beef stew", "beaf stew", "beef stu"], punch: ["fruit punch", "fruit pnch"], watermelon: ["watermelon", "watermellon juice"], mango: ["mango", "mucho mangoe", "mango juce"], lemonade: ["golden bear", "strawberry lemonade", "lemonaid"], clorox: ["toilet bowl cleaner", "toilet clener", "bleach"] };
const waysToRefuse = (thing, brand) => [`${thing}, no ${brand}`, `no ${brand} ${thing}`, `${thing} but not ${brand}`, `${thing} without ${brand} please`, `2 cases ${thing}, no ${brand} for us`, `${thing}, x ${brand}`, `other brands of ${thing}, no ${brand} or spam`, `hold the ${brand}, ${thing}`, `86 ${brand}, need ${thing}`];
test("a refused brand is nowhere: not on the shelf, not in the answer, not on a button", () => {
  let tried = 0;
  for (const [id, things] of Object.entries(FLAVORS)) for (const thing of things) for (const brand of BRAND_NAMES[item(id).brand]) for (const typed of waysToRefuse(thing, brand)) for (const rested of [true, false]) {
    tried++;
    const answer = answerTo(typed, rested);
    const shown = [...("items" in answer ? answer.items : []), ...("likely" in answer ? answer.likely : [])].filter((each) => each.brand === item(id).brand);
    // "no Armour potted meat" turns down that one, not the brand.
    assert.deepEqual(shown.map(nameOf), [], typed);
    const said = `${sentence(wordsFor(answer))} ${askLabel(answer, typed)} ${askFor(typed).suggest ?? ""} ${askFor(typed).subject ?? ""} ${askFor(typed).about.join()}`;
    assert.ok(!new RegExp(item(id).brand, "i").test(said) && !said.includes(item(id).short), `${typed}: ${said}`);
    assert.equal(askFor(typed).question, typed);
  }
  assert.ok(tried > 1000, String(tried));
});
test("three things turned down together all stay out", () => {
  const names = ["treet", "potted meat", "vienna", "beef stew", "clorox", "arizona"];
  const of = { treet: ["treet"], "potted meat": ["potted"], vienna: ["vienna", "chicken"], "beef stew": ["stew"], clorox: ["clorox"], arizona: ["punch", "watermelon", "mango", "lemonade"] };
  for (const a of names) for (const b of names) for (const c of names) if (new Set([a, b, c]).size === 3) for (const typed of [`no ${a}, ${b} or ${c}`, `everything but ${a}, ${b} and ${c}`, `armour and arizona, no ${a}, ${b} or ${c}`]) {
    const answer = answerTo(typed, true);
    const shown = "items" in answer ? answer.items.map((each) => each.id) : [];
    for (const each of [a, b, c].flatMap((name) => of[name])) assert.ok(!shown.includes(ID[each]), `${typed}: ${each}`);
  }
});
test("an item's name takes out that item and no other, and nothing we show is listed as missing", () => {
  const ALL = { treet: "treet", "premium luncheon meat": "premium", "potted meat": "potted", "chicken vienna": "chicken", "vienna sausage original": "vienna" };
  for (const [name, id] of Object.entries(ALL)) {
    const answer = answerTo(`everything armour except ${name}`, true);
    if ("items" in answer) assert.deepEqual(answer.items.map((each) => each.id).sort(), PUBLISHED_ITEMS.filter((each) => each.brand === "Armour" && each.id !== ID[id]).map((each) => each.id).sort(), name);
    else assert.match(name, /chicken/);
  }
  for (const typed of everything) {
    const answer = answerTo(typed, true);
    for (const part of answer.also ?? []) {
      const alone = answerTo(part, true);
      assert.ok(!("items" in alone) || alone.kind === "closest" || rulesOut(typed), `${typed}: ${part}`);
    }
  }
});

test("our question leaves from anywhere in the box, and every word of theirs stays", () => {
  const ours = askFor("", item("chicken")).suggest;
  const words = (text) => text.split(/\s+/).filter(Boolean);
  for (const [text, left] of [[ours, ""], [`${ours} Need 4 cases Tuesday.`, "Need 4 cases Tuesday."], [`${ours}\nNeed 4 cases Tuesday.`, "Need 4 cases Tuesday."], [`Hi,\n${ours}`, "Hi,"], [`Hi, ${ours} Thanks`, "Hi, Thanks"], [`Hi,\n${ours}\nThanks`, "Hi,\nThanks"], ["no question of ours", "no question of ours"]]) {
    const at = text.indexOf(ours);
    assert.equal(withoutOurs(text, at, ours.length), left);
    assert.deepEqual(words(withoutOurs(text, at, ours.length)), words(text.replace(ours, " ")));
  }
  // Typed letter by letter before and after it, our question is followed by place, for every item.
  for (const each of PUBLISHED_ITEMS) {
    const plain = askFor("", each).suggest;
    let [text, at] = [plain, 0];
    const type = (where, more) => { for (const [i, letter] of [...more].entries()) { const next = text.slice(0, where + i) + letter + text.slice(where + i); at = follow(text, next, at, plain); text = next; } };
    type(0, "Hi, for our store. ");
    type(text.length, " Please call Monday.");
    assert.equal(text.slice(at, at + plain.length), plain);
    assert.equal(withoutOurs(text, at, plain.length), "Hi, for our store. Please call Monday.");
    // Pasted over with both sides changed at once, ours is still found. With two copies, neither is taken.
    const pasted = `Hello! ${plain} Call Tuesday.`;
    assert.equal(withoutOurs(pasted, follow(text, pasted, at, plain), plain.length), "Hello! Call Tuesday.");
    assert.equal(follow(`A ${plain} b ${plain} c`, `D ${plain} e ${plain} f`, 2, plain), -1);
    // The same sentence typed again, on either side, is theirs.
    type(0, `${plain} `);
    type(text.length, ` ${plain}`);
    assert.equal(withoutOurs(text, at, plain.length), `${plain} Hi, for our store. Please call Monday. ${plain}`);
    // A letter changed inside it, and all of it is theirs.
    type(at + 5, "z");
    assert.equal(at, -1);
    assert.equal(withoutOurs(text, at, plain.length), text);
  }
});

test("what they write next to a picked item: is it still about that item?", () => {
  for (const [text, id, moved] of [["No bleach, just paper towels please", "clorox", true], ["no treet, just rice", "treet", true], ["paper towels instead", "clorox", true], ["send vienna", "treet", true], ["Need 4 cases Tuesday.", "chicken", false], ["Send to Saipan next week, 6 cases please.", "clorox", false], ["2 cases treet and rice", "treet", false], ["", "treet", false], ["bleach cleaner, 3 cases", "clorox", false], ["how much is a case", "stew", false],
    // Preview waits for an answer, so a name, a place or a question about the item mustn't raise it.
    ["Actually, just Treet. No beef stew please.", "stew", true], ["cancel the stew", "stew", true], ["actually chopsticks", "stew", true], ["change that to treet", "stew", true], ["2 cases for Marisol's store", "stew", false], ["call Rosa when it's here", "stew", false], ["does it have a pull tab", "stew", false], ["can you drop it at the back door", "stew", false], ["10 cases for Harmon loop hotel, attn Kevin", "stew", false], ["only 2 cases", "stew", false], ["treet, nut free please", "treet", false], ["no rush", "treet", false], ["3 cases, no invoice needed", "treet", false], ["no substitutions", "treet", false], ["never mind", "treet", true], ["6 cases please, gate code 4411", "stew", false]]) assert.equal(movedOn(text, ID[id]), moved, text);
});

/** Another 25, written before they were tried. */
const TURNED_AWAY_AGAIN = [
  "vienna sausage, leave the armour brand off",
  "we dropped arizona, need lemonade",
  "clorox is a no from us, treet yes",
  "treet plus vienna less the potted meat",
  "mango drink but the boss won't take arizona",
  "any toilet cleaner that isn't clorox",
  "send everything except stew and treet",
  "armour order: treet 2, stew 0, potted 3",
  "lose the watermelon, keep the mango",
  "fruit punch by anyone other than arizona",
  "no more clorox please, 3 cases treet",
  "armour minus vienna, both kinds",
  "don't put potted meat on this order, only stew",
  "beef stew (armour not ok)",
  "arizona all flavors, hold watermelon",
  "we're good on treet, need vienna",
  "nobody buys the lemonade, send punch",
  "luncheon meat but never treet",
  "stop the clorox and send beef stew",
  "toilet cleaner, clorox excluded",
  "canned meats, no vienna, potted or stew",
  "quit the potted meat, double the vienna",
  "arizona or anything, just not watermelon",
  "no to armour, yes to arizona",
  "2 cases stew, zero treet, 1 case mango"
];
const REFUSED_IN_THEM = ["armour", "arizona", "clorox", "potted", "arizona", "clorox", "stew treet", "stew", "watermelon", "arizona", "clorox", "vienna", "potted", "armour", "watermelon", "treet", "lemonade", "treet", "clorox", "clorox", "vienna potted stew", "potted", "watermelon", "armour", "treet"];
test("25 more ways to say no", () => {
  const of = { armour: ["treet", "premium", "potted", "vienna", "chicken", "stew"], arizona: ["punch", "watermelon", "mango", "lemonade"], vienna: ["vienna", "chicken"] };
  TURNED_AWAY_AGAIN.forEach((typed, i) => {
    const answer = answerTo(typed, true);
    const shown = "items" in answer ? answer.items.map((each) => each.id) : [];
    for (const id of REFUSED_IN_THEM[i].split(" ").flatMap((each) => of[each] ?? [each])) assert.ok(!shown.includes(ID[id]), `${typed}: ${id}`);
    assert.equal(askFor(typed).question, typed);
  });
});


// ---------- "only", "just" and "strictly" ----------

/** What a buyer calls each one beside its brand or kind. */
const CALLED = { treet: ["treet"], premium: ["premium luncheon meat"], potted: ["potted meat"], vienna: ["vienna original", "regular vienna", "original"], chicken: ["chicken vienna", "chicken"], stew: ["beef stew", "canned stew"], punch: ["fruit punch", "punch"], watermelon: ["watermelon"], mango: ["mango", "mucho mango"], lemonade: ["golden bear", "strawberry lemonade", "lite lemonade"], clorox: ["toilet bowl cleaner"] };
const ARMOUR = ["treet", "premium", "potted", "vienna", "chicken", "stew"];
const ARIZONA = ["punch", "watermelon", "mango", "lemonade"];
const KINDS = { armour: ARMOUR, "canned meat": ARMOUR, "luncheon meat": ["treet", "premium"], vienna: ["vienna", "chicken"], "vienna sausage": ["vienna", "chicken"], arizona: ARIZONA, "arizona drinks": ARIZONA, "tall boys": ["punch", "watermelon", "mango"], clorox: ["clorox"] };
const shownFor = (typed, rested = true) => { const answer = answerTo(typed, rested); return [...("items" in answer ? answer.items : [...(answer.likely ?? []), ...(answer.guess?.items ?? [])])].map((each) => each.id); };
test('"only", "just" and "strictly" cover the whole request, wherever they stand', () => {
  const leaked = [];
  let [tried, found] = [0, 0];
  for (const [kind, ids] of Object.entries(KINDS)) for (const id of ids) for (const name of CALLED[id]) for (const only of ["only", "just", "strictly"]) {
    for (const typed of [`${kind} ${only} ${name}`, `${kind}, ${only} ${name}`, `${kind}, ${name} ${only}`, `${kind} ${name} ${only}`, `${only} ${name}, ${kind}`, `${name} ${only}, ${kind}`, `${kind}, ${name} ${only} please`, `${kind}, ${only} the ${name} please`, `2 cases of ${kind}, ${name} ${only}`, `do you have ${kind}? ${only} ${name}`, `Can I get 3 cases ${kind}, ${only} ${name} for friday`, `${kind}\n${name} ${only}`, `need ${kind} but ${only} ${name}`]) {
      tried++;
      // While they write, once they rest, and behind the button: nothing but the one they asked for.
      for (const rested of [false, true]) if (shownFor(typed, rested).some((each) => each !== ID[id])) leaked.push(`${typed}: ${shownFor(typed, rested)}`);
      if (shownFor(typed).length === 1) found++;
      if (askFor(typed).question !== typed) leaked.push(`message: ${typed}`);
    }
  }
  assert.deepEqual(leaked.slice(0, 20), []);
  assert.ok(found / tried > 0.93, `${found} of ${tried}`);
});

test("an item they refuse is never shown, alone or with another, in either order", () => {
  const leaked = [];
  const kindsOf = (id) => Object.entries(KINDS).filter(([, ids]) => ids.includes(id)).map(([kind]) => kind);
  const check = (typed, refused) => { for (const rested of [false, true]) { const got = shownFor(typed, rested); if (refused.some((id) => got.includes(ID[id]))) leaked.push(`${typed}: ${got}`); } };
  for (const [x, names] of Object.entries(CALLED)) for (const name of names) {
    for (const kind of kindsOf(x)) for (const typed of [`${kind}, no ${name}`, `${kind} no ${name}`, `no ${name}, ${kind}`, `${kind} not ${name}`, `${kind} without ${name}`]) check(typed, [x]);
    for (const [y, [other]] of Object.entries(CALLED)) if (y !== x) for (const kind of new Set([...kindsOf(x), ...kindsOf(y)])) for (const typed of [`${kind}, no ${name} or ${other}`, `${kind}, no ${other} or ${name}`, `no ${name} or ${other}, ${kind}`, `${kind} no ${name} no ${other}`]) check(typed, [x, y]);
  }
  assert.deepEqual(leaked.slice(0, 20), []);
});

test("a refused word takes every item it could find, by any word we search by", () => {
  const words = [...new Set(PUBLISHED_ITEMS.flatMap((each) => `${each.name} ${each.short} ${each.rest} ${each.unitShown}`.toLowerCase().match(/[a-z]{3,}/g)).concat("regular", "original", "light", "lunch", "gel", "canned", "iced", "spread"))].filter((word) => !["with", "and"].includes(word));
  // "Armour, no bottles" is true of all of Armour. "Clorox, no original" may mean ours.
  const DESCRIBING = new Set(["original", "regular", "premium", "light", "lite", "gel", "canned", "iced", "lunch", "rain", "clean", "spread"]);
  const leaked = [];
  for (const word of words) {
    const finds = shownFor(word);
    for (const kind of Object.keys(KINDS)) for (const typed of [`${kind} no ${word}`, `${kind}, not ${word}`]) {
      const got = shownFor(typed);
      // Asking is always safe. Listing something the word finds isn't, and neither is listing all of it as if nothing was said.
      if (got.some((id) => finds.includes(id) && finds.length < 6) || (DESCRIBING.has(word) && got.length > 0 && got.length === shownFor(kind).length)) leaked.push(`${typed}: ${got}`);
    }
  }
  assert.deepEqual(leaked.slice(0, 20), []);
});

test("“Show what we matched” brings out nothing they turned down, and is left out when there's nothing sure", () => {
  assert.deepEqual(shownFor("last time you sent chicken vienna, wrong. need regular vienna"), []);
  assert.equal(answerTo("last time you sent chicken vienna, wrong. need regular vienna", true).guess, undefined);
  assert.deepEqual(shownFor("we ditched clorox, need 3 cs treet"), [ID.treet]);
});

/** Round 10's own, written before they were tried. The first part finds its items, and the second never shows what it turns away. */
const FINDS = [
  ["armour potted meat 3oz", "potted"],
  ["az watermelon 20 fl oz x 24", "watermelon"],
  ["clorox rain clean", "clorox"],
  ["bowl cleaner with bleach", "clorox"],
  ["vienna sausages 6 pk original", "vienna"],
  ["chix vienna", "chicken"],
  ["treat luncheon meat", "treet"],
  ["golden bear strawberry lite", "lemonade"],
  ["mucho mango tallboy", "mango"],
  ["armour stew beef can", "stew"],
  ["fruit punch tall boys 2 cs", "punch"],
  ["premium lunchen meat", "premium"],
  ["corned beef hash", ""],
  ["bounty paper towels", ""],
  ["50 lb calrose rice", ""],
  ["lysol spray", ""],
  ["pork luncheon meat", "premium"],
  ["potted meat spread", "potted"],
  ["24oz clorox toilet", "clorox"],
  ["vienna 6pk 4 cases", "vienna chicken"],
  ["canned chicken vienna sausage", "chicken"],
  ["beef stew 3 cs / treet 2 cs", "stew treet"],
  ["strawberry lemonade arizona", "lemonade"],
  ["watermelon drink", "watermelon"],
  ["armour lunch meat", "treet premium"],
  ["#10 can tomatoes", ""],
  ["soy sauce gallon", ""],
  ["hafa adai! this is Tess at the mini mart in Yona, can u send 3 cs treet w the next truck", "treet"],
  ["Hey bro running low on arizona watermelon again, 5 cs for friday thx", "watermelon"],
  ["Hi! How much for a case of the Armour beef stew? We go through about 4 a month", "stew"],
  ["Can you check if the clorox toilet bowl cleaner comes 12 to a case? we need it for the hotel", "clorox"],
  ["Our church is having a fiesta on the 14th, looking for 10 cs arizona fruit punch and 6 cs mucho mango", "punch mango"],
  ["Do you guys have a minimum order? Need only 1 case of potted meat", "potted"],
  ["morning! same as last month pls, 2 treet 2 stew 1 vienna original", "treet stew vienna"],
  ["Hi this is Ben from the gas station in Agat, my cooler is empty, need all 3 arizona tall boys, 2 cs each", "punch watermelon mango"],
  ["could i swing by around 3 to pick up 2 cases of chicken vienna", "chicken"],
  ["who's the rep for Dededo? need to restock treet and premium luncheon meat", "treet premium"],
  ["My cook wants the armour beef stew but i need to know the can size first", "stew"],
  ["hello, pricing on arizona golden bear lemonade for a golf tournament, maybe 8 cases", "lemonade"],
  ["We're opening a small store in Merizo next month and want vienna, treet and potted meat to start", "vienna chicken treet potted"],
  ["do you deliver on saturdays? 3 cs mango arizona", "mango"],
  ["Pls add 1 more case of toilet bowl cleaner to our order from yesterday", "clorox"],
  ["if I order before noon can you bring 4 cs fruit punch today", "punch"],
  ["Kids at the school store love the watermelon arizona, how many bottles in a case?", "watermelon"],
  ["hi im new here, how do i order? just want 2 cs beef stew", "stew"],
  ["Need a quote for our barracks store: 20 cs treet, 20 cs vienna original, 10 cs fruit punch", "treet vienna punch"],
  ["Saipan shop here, can we get 6 cases of armour vienna, both kinds", "vienna chicken"],
  ["Any chance the potted meat is cheaper by the pallet", "potted"],
  ["Looking for sizzling plates and also 2 cases armour stew", "stew"],
  ["Boss said get clorox bowl cleaner, bleach and trash bags", "clorox"],
  ["Tita needs 1 case of premium luncheon meat for Sunday lunch, cash ok?", "premium"],
];
const TURNS_AWAY = [
  ["arizona for the kids, mango gives them a bellyache", "mango"],
  ["the treet can go back on the truck, bring vienna", "treet"],
  ["Armour: everything on your sheet bar the stew", "stew"],
  ["vienna 6pk, the chicken kind flopped here", "chicken"],
  ["could you leave potted meat for another day, just stew", "potted"],
  ["mango's fine, melon's not", "watermelon"],
  ["luncheon meat, premium one is overpriced", "premium"],
  ["arizona x4, swap out the lemonade", "lemonade"],
  ["treet: skip this week. vienna: 2", "treet"],
  ["customers complained about the beef stew so 3 cs treet", "stew"],
  ["we don't do clorox here, any other toilet cleaner", "clorox"],
  ["arizona sin sandia", "watermelon"],
  ["armour hindi kasama ang potted", "potted"],
  ["fruit punch and watermelon, scratch that last one", "watermelon"],
  ["Nix the mango pls, arizona punch is good", "mango"],
  ["arizona flavors besides mango and punch", "mango punch"],
  ["beef stew yes, treet nah", "treet"],
  ["we got burned with the golden bear cans, only bottles", "lemonade"],
  ["armour stuff that's not luncheon meat", "treet premium"],
  ["drop vienna to zero, add 2 treet", "vienna chicken"],
  ["not a fan of chicken vienna, regular?", "chicken"],
  ["hold back on the potted meat till january, treet 4 cs", "potted"],
  ["arizona but my wife says enough watermelon already", "watermelon"],
];
test("sixty more searches and 25 more ways to say no", () => {
  for (const [typed, ids] of FINDS) assert.deepEqual(shownFor(typed).sort(), ids.split(" ").filter(Boolean).map((id) => ID[id]).sort(), typed);
  for (const [typed, ids] of TURNS_AWAY) for (const rested of [false, true]) for (const id of ids.split(" ")) assert.ok(!shownFor(typed, rested).includes(ID[id]), `${typed}: ${id}`);
});

// ---------- round 11 ----------

/** After tapping an item: what turns it down has to be settled, and what only adds to it, or asks about it, goes straight on. */
const TAPPED = [
  ["ask", "never mind"],
  ["ask", "nvm"],
  ["ask", "wrong item"],
  ["ask", "wrong item sorry"],
  ["ask", "oops wrong one"],
  ["ask", "not this one"],
  ["ask", "i don't want this anymore"],
  ["ask", "we don't need this"],
  ["ask", "cancel this one"],
  ["ask", "scratch that"],
  ["ask", "forget it"],
  ["ask", "changed my mind"],
  ["ask", "no {item}"],
  ["ask", "no {item} please"],
  ["ask", "please don't deliver any {item}"],
  ["ask", "don't send {item}"],
  ["ask", "{other} instead"],
  ["ask", "actually {other}"],
  ["ask", "instead send {other}"],
  ["ask", "change it to {other}"],
  ["ask", "switch this to {other}"],
  ["ask", "{other}, not {item}"],
  ["ask", "anything but {item}"],
  ["ask", "hold the {item}, send {other}"],
  ["ask", "we already have {item}, need {other}"],
  ["ask", "{item} was a mistake, i need {other}"],
  ["ask", "rather have {other}"],
  ["ask", "take this off, just {other}"],
  ["ask", "not {item}, i meant {other}"],
  ["ask", "just {other} please"],
  ["go", "also need 2 cases of rice"],
  ["go", "3 cases, plus 2 cases {other}"],
  ["go", "is it pork? my customers ask"],
  ["go", "do you also have green tea"],
  ["go", "20 cs, dont substitute"],
  ["go", "and {other} too"],
  ["go", "with 1 case of {other}"],
  ["go", "4 cases by Friday"],
  ["go", "for our store in Dededo"],
  ["go", "please don't deliver before 9"],
  ["go", "no rush"],
  ["go", "how many in a case?"],
  ["go", "is this the big can"],
  ["go", "does it come in other sizes?"],
  ["go", "3 cases, no invoice needed"],
  ["go", "also {other}"],
  ["go", "2 cases, and paper towels if you have"],
  ["go", "what's the price if I also get {other}?"],
  ["go", "do you have {other} too"],
  ["go", "no substitutions please"],
  ["go", "don't call, just text me"],
  ["go", "nut free please"],
  ["go", "can I get this and {other} on one invoice"],
  ["go", "same as last time, thanks"],
  ["go", "i need 5 cases, i also need eggs and bacon"],
  ["go", "we ran out yesterday"],
  ["go", "5 cases {item}, 2 cases {other}"],
  ["go", "is it cheaper than {other}?"],
  ["go", "can you send it with my {other} order"],
  ["go", "need it before the long weekend, not Monday"],
  // 25 more, written once the first sixty passed.
  ["ask", "sorry tapped the wrong thing"],
  ["ask", "not what i wanted, need {other}"],
  ["ask", "we don't carry {item} anymore, send {other}"],
  ["ask", "please remove {item}"],
  ["ask", "skip the {item}"],
  ["ask", "on second thought no"],
  ["ask", "let's do {other} instead of {item}"],
  ["ask", "make that {other}"],
  ["ask", "leave {item} out this time"],
  ["ask", "i thought this was {other}"],
  ["go", "and could you throw in a case of {other}"],
  ["go", "3 cases please and 2 of {other}"],
  ["go", "what about {other}?"],
  ["go", "{other} as well, 2 cs each"],
  ["go", "does {other} come in the same size"],
  ["go", "2 cases for the store and 1 for the church"],
  ["go", "don't forget the invoice"],
  ["go", "not urgent"],
  ["go", "do you have a bigger one"],
  ["go", "can this ship with {other} to Saipan"],
  ["go", "need 4 cases + 1 case {other}"],
  ["go", "no need to call back"],
  ["go", "what else do you have like this"],
  ["go", "we sell a lot of {other} too, any deals?"],
  ["go", "not sure how many yet, maybe 5"],
];
test(`Keep or Remove is asked only when they turn the item down (${TAPPED.length} wordings, five items, both offices)`, () => {
  assert.deepEqual(["ask", "go"].map((kind) => TAPPED.filter(([each]) => each === kind).length), [40, 45]);
  const pairs = [["treet", "treet", "beef stew"], ["mango", "mango", "watermelon"], ["vienna", "vienna original", "treet"], ["clorox", "clorox", "fruit punch"], ["stew", "beef stew", "mucho mango"]];
  const wrong = [];
  for (const [kind, wording] of TAPPED) for (const [id, name, other] of pairs) {
    const typed = wording.replaceAll("{item}", name).replaceAll("{other}", other);
    const asks = movedOn(typed, ID[id]);
    if (asks !== (kind === "ask")) wrong.push(`${kind}: ${typed}`);
    // While it's open the item is in nobody's message. Kept or never in doubt, it's beside their words.
    const { about } = askFor("", item(id));
    for (const [office, message] of sent({ about: asks ? [] : about, question: typed })) if (message.includes(FULL[id]) === asks || lost(typed, message).length > 0) wrong.push(`${office}: ${typed}`);
  }
  assert.deepEqual(wrong, []);
  for (const [typed, id, asks] of [["please don't deliver any mango", "mango", true], ["also need 2 cases of rice", "treet", false], ["3 cases, plus 2 cases watermelon", "treet", false], ["is it pork? my customers ask", "treet", false], ["do you also have green tea", "mango", false], ["20 cs, dont substitute chicken", "vienna", false], ["please don't substitute", "treet", false], ["Fruit punch", "stew", true]]) assert.equal(movedOn(typed, ID[id]), asks, typed);
});

test("every item with its own package is that item, and with the other kind it's only the closest, and says why", () => {
  const HOLDER = { treet: "can", premium: "can", potted: "can", vienna: "can", chicken: "can", stew: "can", punch: "bottle", watermelon: "bottle", mango: "bottle", lemonade: "can", clorox: "bottle" };
  for (const [id, names] of Object.entries(NAMES)) for (const name of names) for (const [one, many] of [["can", "cans"], ["bottle", "bottles"]]) for (const typed of [`${name} ${one}`, `${name} ${many}`, `${many} of ${name}`, `2 ${many} ${name}`, `${name} in ${many}`, `${name}, ${many} please`]) {
    const answer = answerTo(typed, true);
    assert.deepEqual(answer.items?.map((each) => each.id), [ID[id]], typed);
    const own = one === HOLDER[id];
    assert.equal(answer.kind, own ? "found" : "closest", typed);
    if (own) continue;
    assert.equal(answer.exact, false, typed);
    assert.match(sentence(wordsFor(answer)), new RegExp(`${HOLDER[id]}s?, not (?:a )?${one}`), typed);
    assert.equal(askFor(typed, item(id)).about[0][0], "Closest item shown", typed);
  }
  for (const typed of ["arizona cans", "arizona drinks in cans", "cans of arizona", "arizona, cans only"]) assert.deepEqual(shownFor(typed), [ID.lemonade], typed);
  for (const typed of ["arizona bottles", "arizona drinks in bottles", "bottles of arizona", "arizona, bottles only"]) assert.deepEqual(shownFor(typed).length, 3, typed);
});

test("either of two is both, whatever words follow", () => {
  const AFTER = ["", " whichever", " whichever is cheaper", " whatever you have", " either is fine", " depends on price", " by friday", " pls", " for the store", " asap", ", which is cheaper?", " 3 cases", " idc which", " doesnt matter", " what ever is in stock", " your pick", " up to you"];
  const wrong = [];
  for (const [a, x, b, y] of [["mango", "mango", "punch", "punch"], ["treet", "treet", "premium", "premium"], ["beef stew", "stew", "potted meat", "potted"], ["watermelon", "watermelon", "treet", "treet"]]) for (const [first, second] of [[a, b], [b, a]]) for (const after of AFTER) {
    const got = shownFor(`${first} or ${second}${after}`).sort();
    if (got.join() !== [ID[x], ID[y]].sort().join()) wrong.push(`${first} or ${second}${after}: ${got}`);
  }
  assert.deepEqual(wrong, []);
});

test("“closest” is only for another size, package or product", () => {
  for (const typed of ["Need 3 cases treet by friday", "beef stew price", "treet for our store in Yigo", "need treet and beef stew by friday", "Hi, how much is a case of mucho mango?"]) assert.equal(answerTo(typed, true).exact, true, typed);
  for (const typed of ["fruit punch 24 oz", "vienna 12 pack", "arizona fruit punch can", "bleach", "treet in a jar", "jumbo potted meat"]) assert.equal(answerTo(typed, true).exact, false, typed);
});

/** Every request in the file that turns something down. */
const REFUSALS = [...new Set([...written.filter((typed) => requestIn(typed).tokens.some((token) => token.refused)), ...TURNED_AWAY, ...TURNED_AWAY_AGAIN, ...TURNS_AWAY.map(([typed]) => typed)])];
test(`"please", "thanks" and "hi" never change what a refusal shows (${REFUSALS.length} of them)`, () => {
  const wrong = [];
  for (const typed of REFUSALS) for (const each of [`${typed} please`, `${typed} thanks`, `${typed} tnx`, `hi ${typed}`, `please ${typed}`, `thanks, ${typed}`, `tnx, ${typed}`]) {
    const [a, b] = [typed, each].map((one) => { const answer = answerTo(one, true); return ("items" in answer ? answer.items : []).map(({ id }) => id).join(); });
    if (a !== b) wrong.push(`${each}: ${b} (${a})`);
  }
  assert.deepEqual(wrong, []);
});

test("“X except Y and Z” leaves both out, for every pair", () => {
  const leaked = [];
  for (const [kind, ids] of Object.entries(KINDS)) for (const x of ids) for (const y of ids) if (x !== y) for (const a of CALLED[x]) for (const b of CALLED[y]) for (const typed of [`${kind} except ${a} and ${b}`, `${kind} except ${b} and ${a} please`, `everything ${kind} except ${a} and ${b}`, `${kind}, no ${a}`, `${kind}, no ${a} or ${b}`, `${kind}, no ${b} or ${a}`]) {
    const got = shownFor(typed);
    if (got.includes(ID[x]) || (/ and | or /.test(typed) && got.includes(ID[y]))) leaked.push(`${typed}: ${got}`);
  }
  assert.deepEqual(leaked.slice(0, 20), []);
});

test("behind “Show what we matched”: nothing any refusal turned away", () => {
  const kit = [...notPlain.matchAll(/"((?:[^"\\]|\\.)+)"/g)].map(([, line]) => line);
  const all = [...NOT_A_SEARCH, ...kit.flatMap((line) => Object.entries(NAMES).map(([, [name]]) => line.replaceAll("X", name)))];
  // Nothing in these is wanted, so whatever comes out behind the button is a leak. The same line inside an order brings out only the order.
  const leaked = [];
  let shown = 0;
  for (const typed of all) {
    if (answerTo(typed, true).guess) leaked.push(typed);
    const order = `3 cases clorox toilet bowl cleaner, ${typed}`;
    if (/clorox|toilet/i.test(typed)) continue;
    const got = shownFor(order);
    if (got.length > 0) shown++;
    // "Everything but the treet" does ask for the rest.
    if (/^(?:order |get me )?(?:every|any)thing\b/.test(typed) ? answerTo(typed, true).out?.some(({ id }) => got.includes(id)) : got.some((id) => id !== ID.clorox)) leaked.push(`${order}: ${got}`);
  }
  assert.deepEqual(leaked.slice(0, 20), [], `${leaked.length} of ${all.length}`);
  assert.ok(shown > 0);
});

/** Round 11's own, written before anything was changed: 25 more ways to say no, and 60 searches, 30 of them the way people text. */
const TURNS_AWAY_11 = [
  ["treet and stew, the vienna can sit this one out", "vienna chicken"],
  ["not a fan of the watermelon, 3 cs punch", "watermelon"],
  ["arizona minus the lemonade one please", "lemonade"],
  ["our store won't touch potted meat, send treet", "potted"],
  ["no takers for mango last month, just fruit punch", "mango"],
  ["nobody here eats beef stew. vienna 4 cases", "stew"],
  ["please leave treet off this order, premium only", "treet"],
  ["we're all set with clorox, need arizona", "clorox"],
  ["vienna sausage but the chicken one is a no", "chicken"],
  ["swap out the mango for watermelon", "mango"],
  ["beef stew didn't sell, bring treet instead", "stew"],
  ["i said no watermelon last time! 2 cs mango", "watermelon"],
  ["armour stuff, just nothing potted", "potted"],
  ["fruit punch yes, mango nah", "mango"],
  ["drop treet from the usual, keep the vienna", "treet"],
  ["we got burned on the clorox, only want arizona", "clorox"],
  ["returning the golden bear cans, need more punch", "lemonade"],
  ["treet x, vienna ✓", "treet"],
  ["save the stew for someone else, i'll take potted meat", "stew"],
  ["too much mango in the back, 2 cs watermelon", "mango"],
  ["any arizona so long as it isn't mango", "mango"],
  ["kids hate fruit punch, get watermelon", "punch"],
  ["premium luncheon meat please. treet is a pass", "treet"],
  ["cross clorox off my list, add beef stew", "clorox"],
  ["vienna original, zero chicken ones", "chicken"],
];
const FINDS_11 = [
  ["armour vienna original 6pk 10 cases", "vienna"],
  ["arizona mucho mango bottle", "mango"],
  ["golden bear can", "lemonade"],
  ["armour canned stew", "stew"],
  ["clorox bowl cleaner bottle", "clorox"],
  ["treet 12 oz", "treet"],
  ["potted meat small can", "potted"],
  ["20 oz arizona watermelon", "watermelon"],
  ["premium pork luncheon", "premium"],
  ["vienna or potted meat", "vienna chicken potted"],
  ["fruit punch / watermelon 5 cs each", "punch watermelon"],
  ["half mango half watermelon pallet", "mango watermelon"],
  ["armour vienna chicken 6-pack price", "chicken"],
  ["toilet cleaner clorox rain clean 24 oz", "clorox"],
  ["arizona drinks 20 oz", "punch watermelon mango"],
  ["jack nicklaus lemonade", "lemonade"],
  ["beef stew or treet, whatever's in", "stew treet"],
  ["canned luncheon meat armour", "treet premium"],
  ["tallboy watermelon", "watermelon"],
  ["vienna chiken", "chicken"],
  ["arizona punch 2 cases, treet 1", "punch treet"],
  ["laundry detergent", ""],
  ["spam 12 oz", ""],
  ["paper plates 9 inch", ""],
  ["sriracha 28 oz", ""],
  ["jasmine rice 50 lb", ""],
  ["frozen lumpia", ""],
  ["ketchup packets", ""],
  ["gatorade blue", ""],
  ["bath tissue 2 ply", ""],
  ["Hello po, this is Marivic of Sunrise Mart, pls send 4 cs treet and 2 cs potted meat tomorrow morning", "treet potted"],
  ["Good day! We'd like to reorder the AriZona mucho mango, 6 cases if you have it", "mango"],
  ["hey its Junior from the ballpark snack bar, almost out of arizona, can i get 3 cs punch n 3 watermelon", "punch watermelon"],
  ["Can someone call me about pricing for armour beef stew by the pallet? Thanks, Doris", "stew"],
  ["yo we doing a school lunch thing, need like 12 cases vienna sausage original by next Wed", "vienna"],
  ["Hafa adai, do u guys still carry the clorox toilet bowl cleaner? our janitor is asking for it", "clorox"],
  ["Hi, I run a food truck in Hagatna and want to try the premium luncheon meat for musubi", "premium"],
  ["sir can you add 2 more cases of treet on todays delivery, invoice under Island Mart", "treet"],
  ["My auntie's store in Malesso needs beef stew and vienna chicken, how fast can you get it there", "stew chicken"],
  ["is the lemonade strawberry arizona in yet? the golfers keep asking", "lemonade"],
  ["Just moved here and opening a sari-sari store, want to start with canned meats", "treet premium potted vienna chicken stew"],
  ["We have a baby shower on saturday so maybe 2 cases of fruit punch and 1 mango, can i pick up friday", "punch mango"],
  ["hey do u sell the big armour stew cans or just the regular", "stew"],
  ["For our hotel housekeeping dept: 10 cases Clorox toilet bowl cleaner, monthly", "clorox"],
  ["Boss wants arizona watermelon in the cooler before the long weekend, 8 cs", "watermelon"],
  ["Typhoon coming so please rush 10 cases vienna and 5 cases beef stew to our Yigo store", "vienna chicken stew"],
  ["can i mix flavors in one case? want punch, mango and watermelon arizona", "punch mango watermelon"],
  ["who do i talk to about getting treet at the wholesale price for my cafe", "treet"],
  ["we ran thru all the potted meat this week lol, same order again please", "potted"],
  ["Hey team, PO 4471: treet x10, premium x4, stew x6", "treet premium stew"],
  ["Do you guys do samples of the mucho mango for a store opening", "mango"],
  ["Looking to stock our barracks vending machine with arizona, which ones u got", "punch watermelon mango lemonade"],
  ["hi good evening, inquiring if available ang armour vienna sausage at magkano per case", "vienna chicken"],
  ["can my driver swing by at 11 for the 3 cases of golden bear lemonade i ordered", "lemonade"],
  ["need stuff to clean the restrooms, clorox bowl cleaner maybe 4 cases", "clorox"],
  ["if the beef stew is under 60 a case put me down for 5", "stew"],
];
test("another sixty searches and 25 ways to say no", () => {
  for (const [typed, ids] of FINDS_11) { const answer = answerTo(typed, true); assert.deepEqual(("items" in answer ? answer.items : []).map(({ id }) => id).sort(), ids.split(" ").filter(Boolean).map((id) => ID[id]).sort(), typed); }
  for (const [typed, ids] of TURNS_AWAY_11) for (const rested of [false, true]) for (const id of ids.split(" ")) assert.ok(!shownFor(typed, rested).includes(ID[id]), `${typed}: ${id}`);
});

test("a “no” in brackets ends with them: the rest is shown or we ask, and nothing they named is lost", () => {
  const wrong = [];
  const only = Object.entries(CALLED).filter(([, [a]]) => shownFor(a).length === 1);
  assert.ok(only.length > 6, `${only.length} names`);
  for (const [x, [a]] of only) for (const [y, [b]] of only) for (const [z, [c]] of only) {
    if (new Set([x, y, z]).size < 3) continue;
    for (const typed of [`${a} (no ${b}) and ${c}`, `${a} (not ${b}), ${c} please`, `2 cases ${a} (except ${b}) or ${c}`]) {
      const got = shownFor(typed);
      if (got.includes(ID[y]) || (got.length > 0 && !asWanted(typed, got, [ID[x], ID[z]]))) wrong.push(`${typed}: ${got}`);
    }
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
});

// ---------- round 12 ----------

const NAMED = Object.entries({ treet: "treet", premium: "premium luncheon meat", potted: "potted meat", vienna: "original vienna", chicken: "chicken vienna", stew: "beef stew", punch: "fruit punch", watermelon: "watermelon", mango: "mango", lemonade: "golden bear", clorox: "toilet bowl cleaner" });
const PAIRS = NAMED.flatMap((out) => NAMED.filter((wanted) => wanted !== out).map((wanted) => [out, wanted]));
/** OUT is what they're giving up, and IN is what they want for it. The first forty were written before the code, the rest after it. */
const SWAPPED = [
  "send IN in lieu of OUT",
  "IN in lieu of OUT",
  "in lieu of OUT, send IN",
  "in lieu of OUT send IN please",
  "IN in place of OUT",
  "in place of OUT, IN please",
  "IN rather than OUT",
  "rather than OUT, get us IN",
  "3 cases IN instead of OUT",
  "instead of OUT send IN",
  "switch OUT to IN",
  "switch the OUT to IN please",
  "switch from OUT to IN",
  "please switch us from OUT to IN",
  "switching from OUT to IN",
  "swap OUT for IN",
  "swap the OUT for IN",
  "swap out the OUT for IN",
  "swap in IN for OUT",
  "trade OUT for IN",
  "trade my OUT for IN",
  "can we trade the OUT for IN",
  "exchange OUT for IN",
  "exchange the OUT with IN",
  "change OUT to IN",
  "change the OUT to IN",
  "change my order from OUT to IN",
  "replace OUT with IN",
  "replace the OUT with IN pls",
  "IN to replace OUT",
  "OUT → IN",
  "OUT -> IN",
  "OUT => IN",
  "not OUT but IN",
  "IN not OUT",
  "OUT out, IN in",
  "out with the OUT, in with the IN",
  "IN as a replacement for OUT",
  "we want IN over OUT",
  "drop OUT and send IN",
  "give me IN where you'd normally send OUT",
  "sub IN for OUT",
  "substitute IN for the OUT",
  "IN as a sub for OUT",
  "change of plans, IN and not OUT",
  "make the OUT a IN",
  "can the OUT become IN",
  "flip OUT to IN",
  "IN this time, not the usual OUT",
  "we'd rather have IN than OUT",
  "going with IN over OUT this week",
  "no more OUT, moving to IN",
  "replacing our OUT with IN",
  "OUT is being replaced by IN, 3 cs",
  "convert our OUT order to IN",
  "put IN where the OUT was",
  "IN instead of the usual OUT",
  "swap 2 cs OUT for 2 cs IN",
  "used to get OUT, now want IN",
  "kill the OUT, IN instead",
  "IN, scratch the OUT",
  "IN in OUT's place",
  "let's go with IN in place of our usual OUT",
  "can I get IN where OUT is on my order",
  "OUT to IN please",
  "change OUT for IN on the standing order",
  "IN replaces OUT from now on",
  "I'd take IN before OUT",
  "OUT was a mistake, meant IN",
  "forget OUT, go IN",
  "trading in OUT for IN",
];
/** OUT is on their shelf already. */
const ON_HAND = [
  "I have OUT in stock. need IN.",
  "I have OUT, need IN",
  "we have OUT, need IN",
  "we have OUT already, send IN",
  "already have OUT, need IN",
  "we still have OUT, need IN",
  "still have OUT. 3 cases IN",
  "got OUT already, just IN",
  "we got plenty of OUT, need IN",
  "plenty of OUT here, need IN",
  "we have plenty OUT, send IN",
  "have enough OUT, need IN",
  "we have enough OUT but need IN",
  "we're stocked on OUT, need IN",
  "stocked up on OUT, send 2 cases IN",
  "OUT is stocked, need IN",
  "our OUT is fine, need IN",
  "our OUT is good, send IN",
  "OUT is still on the shelf, need IN",
  "OUT still on the shelf. IN please",
  "we have OUT on the shelf, bring IN",
  "OUT just came in, need IN",
  "OUT came in yesterday, now we need IN",
  "just got OUT in, need IN",
  "we just got OUT delivered, need IN",
  "OUT arrived, still need IN",
  "good on OUT, need IN",
  "we're good on OUT. IN 4 cases",
  "all set on OUT, need IN",
  "OUT is covered, order IN",
  "I have lots of OUT but no IN",
  "we have 5 cases OUT left, need IN",
  "there's plenty of OUT in the back, need IN",
  "OUT in stock here, need IN",
  "need IN, we have OUT",
  "need IN. OUT we have",
  "send IN, still got OUT",
  "2 cases IN, our OUT is ok",
  "got enough OUT in the back, just need IN",
  "we've got OUT covered, need IN",
  "OUT we're fine on, need IN",
  "we have a ton of OUT, need IN",
  "loaded up on OUT, send IN",
  "enough OUT for now, need IN",
  "OUT is in the freezer already, send IN",
  "shelf is full of OUT, need IN",
  "we bought OUT last week, need IN",
  "there's still OUT here, get us IN",
  "OUT: have. IN: need",
  "we're sitting on 10 cases of OUT, need IN",
  "don't worry about OUT, we have it. need IN",
  "OUT got delivered yesterday, IN next please",
  "OUT check. need IN",
  "we're heavy on OUT, send IN",
  "not short on OUT, short on IN",
  "I've already got OUT so just IN",
  "my OUT is still good, need IN",
  "OUT is on hand, IN is not",
  "received the OUT, still waiting on IN",
  "OUT hasn't run out yet, IN has",
  "OUT we got, IN we don't",
  "OUT is all stocked up, just IN",
  "plenty OUT on hand, 2 cs IN",
  "there is OUT on the shelf still, send IN",
  "our cooler still has OUT, need IN",
  "OUT is not needed since we have some, IN please",
  "we're swimming in OUT, send IN",
  "just got a delivery of OUT, need IN now",
  "OUT is ok for now. IN is out",
  "still got a case of OUT, bring 3 cs IN",
  "I have some OUT left, IN is what I need",
  "OUT good, IN empty",
];
test(`what they swap or have already is never shown, and a picked one has to be kept or removed (${SWAPPED.length} and ${ON_HAND.length} wordings, all ${PAIRS.length} pairs, both offices)`, () => {
  const wrong = [];
  let [shown, tried] = [0, 0];
  for (const wording of [...SWAPPED, ...ON_HAND]) for (const [[out, a], [wanted, b]] of PAIRS) {
    const typed = wording.replaceAll("OUT", a).replaceAll("IN", b);
    const got = shownFor(typed);
    tried++;
    if (got.includes(ID[wanted])) shown++;
    // Never the one they gave up, and never only half of what's left without a word.
    if (got.includes(ID[out]) || (got.length > 0 && !got.includes(ID[wanted]))) wrong.push(`${typed}: ${got}`);
    if (!movedOn(typed, ID[out])) wrong.push(`not asked: ${typed}`);
    // While it's asked, the item is in neither office's message, and their words are whole.
    for (const [office, message] of sent({ about: [], question: typed })) if (message.includes(FULL[out]) || lost(typed, message).length > 0) wrong.push(`${office}: ${typed}`);
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
  assert.ok(shown > tried * 0.7, `${shown} of ${tried}`);
});

test("“X, no [kind] and Y”: the kind goes, and Y is shown, or nothing is and they can ask", () => {
  const wrong = [];
  for (const [x, kind, , outs] of [["treet", "premium", "treet", ["premium"]], ["chicken vienna", "original", "chicken", ["vienna"]], ["vienna", "original", "chicken", ["vienna"]], ["premium luncheon meat", "original", "premium", []], ["vienna", "chicken", "vienna", ["chicken"]]]) for (const [y, name] of NAMED) for (const no of ["not", "no", ", no", "but not", "except"]) for (const and of ["and", "&", "and 2 cases"]) {
    if (x.includes(name) || outs.includes(y) || /vienna/.test(name)) continue;
    const typed = `${x} ${no} ${kind} ${and} ${name}`.replace(" ,", ",");
    const answer = answerTo(typed, true);
    const got = shownFor(typed);
    if (outs.some((id) => got.includes(ID[id]))) wrong.push(`${typed}: ${got}`);
    if (got.length > 0 && !got.includes(ID[y]) && !sentence(wordsFor(answer)).includes(item(y).short)) wrong.push(`${typed}: ${got}, and nothing said of ${name}`);
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
});

test("every way to leave one flavor or can out shows the others, and says what was left out", () => {
  const wrong = [];
  const GROUP = { arizona: ARIZONA, "all arizona": ARIZONA, "arizona, any flavor": ARIZONA, armour: ARMOUR, "armour cans": ARMOUR };
  for (const [kind, ids] of Object.entries(GROUP)) for (const id of ids) for (const no of [" no", ", no", " except", " but not", " minus", " but no", ", not"]) for (const after of ["", " please", " thanks", " tnx"]) for (const before of ["", "hi ", "2 cases "]) {
    const name = NAMED.find(([key]) => key === id)[1];
    const typed = `${before}${kind}${no} ${name}${after}`;
    const got = shownFor(typed);
    const left = ids.filter((each) => each !== id && !(kind === "armour cans" && item(each).brand !== "Armour")).map((each) => ID[each]);
    if (!asWanted(typed, got, left) || got.length === 0 || !sentence(wordsFor(answerTo(typed, true))).includes(`We left out ${item(id).short}${got.length < left.length ? "," : "."}`)) wrong.push(`${typed}: ${got} ${sentence(wordsFor(answerTo(typed, true)))}`);
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
});

test("a no to what could be inside brings out nothing, for all eleven", () => {
  const wrong = [];
  for (const word of ["chicken", "pork", "beef", "meat", "bleach", "sugar", "lemon"]) for (const [key, name] of NAMED) if (word !== "bleach" || key === "clorox") for (const typed of [`${name} no ${word}`, `${name}, no ${word} please`, `no ${word} ${name}`.replace(/^no (chicken|beef|pork|bleach|sugar|lemon|meat) /, "no $1, "), `${name} without ${word}`, `${name} w/o ${word}`, `${name}, skip ${word}`, `${name} minus ${word}`, `${word} free ${name}`, `${name}, ${word}-free`, `${name}, can't have ${word}`, `can't have ${word}, need ${name}`, `2 cases ${name} no ${word}, and rice`, `${name} but not ${word}`]) {
    const answer = answerTo(typed, true);
    const said = sentence(wordsFor(answer));
    if (answer.kind !== "question" || answer.guess || shownFor(typed).length > 0 || !said.startsWith("We can’t tell from here. Ask us.") || PUBLISHED_ITEMS.some((each) => said.includes(each.short))) wrong.push(`${typed}: ${answer.kind} ${shownFor(typed)} ${said}`);
  }
  assert.deepEqual(wrong.slice(0, 30), [], `${wrong.length} wrong`);
});

test("a kind turned down by the item's own name is only that item", () => {
  for (const typed of ["Vienna, not the Chicken Vienna", "vienna, no chicken vienna", "vienna original only", "vienna, original only", "vienna, not the chicken one", "vienna sausage, not the chicken kind"]) assert.deepEqual(shownFor(typed), [ID.vienna], typed);
});

test("an order is told what to confirm, and only a number or a day there's no mistaking", () => {
  for (const [typed, says] of [
    ["4 cases treet to Yigo Friday", "Ask Guam to confirm four cases for Friday."],
    ["2 cases beef stew to Dededo by Tuesday", "Ask Guam to confirm two cases by Tuesday."],
    ["treet to Yigo tomorrow", "Ask Guam to confirm it for tomorrow."],
    ["deliver 4-5 cases treet to Yigo Friday", "Ask"],
    ["4 cases treet and 2 cases stew to Yigo Friday or Saturday", "Ask Guam to confirm the details."],
  ]) {
    const said = sentence(wordsFor(answerTo(typed, true)));
    assert.ok(said.includes(says), `${typed}: ${said}`);
    assert.ok(!/Ask us the rest/.test(said), typed);
  }
});

test("a line of an order that stays behind the button is said in their words", () => {
  for (const typed of ["2cs treet / 4cs blorp vienna zonk / 1cs clorox toilet", "3 cases treet, snorf the mango, 2 cases beef stew"]) {
    const { guess } = answerTo(typed, true);
    if (!guess) continue;
    assert.match(sentence(wordsFor(guess)), /We couldn’t match: /, typed);
  }
});

test("no sentence ends with two stops", () => {
  for (const typed of everything) for (const each of [typed, `${typed}.`]) assert.doesNotMatch(sentence(wordsFor(answerTo(each, true))), /(?<!\.)\.\.(?!\.)|,\./, each);
});

/** Round 12's own, written before they were tried. */
const TURNS_AWAY_12 = [
  ["arizona for the cooler but the mango can stay home", "mango"],
  ["skip treet this round, 5 cs vienna", "treet"],
  ["the watermelon isn't selling, give me fruit punch", "watermelon"],
  ["vienna original yes, chicken vienna no", "chicken"],
  ["no to potted meat, yes to beef stew", "potted"],
  ["don't put any clorox on this one, just treet", "clorox"],
  ["we're not doing golden bear anymore, 3 cs mango", "lemonade"],
  ["arizona everything besides fruit punch", "punch"],
  ["armour cans, leave the stew off", "stew"],
  ["i don't need more treet, i need premium", "treet"],
  ["hold the mango on this order please, watermelon 2 cs", "mango"],
  ["2 cs punch. zero watermelon", "watermelon"],
  ["customers complained about the potted meat so only treet", "potted"],
  ["wala na the treet, just vienna", "treet"],
  ["arizona, all but the lemonade", "lemonade"],
  ["beef stew yes. treet? nope", "treet"],
  ["treet not the premium one", "premium"],
  ["last thing i want is more fruit punch. mango pls", "punch"],
  ["can you do arizona without the mango ones", "mango"],
  ["pull the clorox from my order and add 2 cs stew", "clorox"],
  ["no longer stocking vienna, need potted meat", "vienna chicken"],
  ["quit bringing us watermelon, bring punch", "watermelon"],
  ["armour except vienna and stew", "vienna chicken stew"],
  ["swap my usual treet with beef stew", "treet"],
  ["only the chicken vienna, the original just sits there", "vienna"],
  ["treet but not the vienna, and add stew","vienna chicken"],
  ["all armour minus potted meat and stew pls","potted stew"],
  ["arizona flavors other than mango","mango"],
  ["beef stew ok, treet no way","treet"],
  ["give the mango a rest, punch 3 cs","mango"],
  ["clorox can wait, send vienna","clorox"],
  ["the potted meat was bad last time, just stew","potted"],
  ["2 cs vienna, hold off on treet til march","treet"],
  ["anything arizona except the golden bear can","lemonade"],
  ["we dont want no watermelon, only punch","watermelon"],
];
const FINDS_12 = [
  ["armour treet 12 pack case", "treet"],
  ["vienna sausages 6 pk", "vienna chicken"],
  ["arizona golden bear strawberry", "lemonade"],
  ["4 ctns mucho mango", "mango"],
  ["clorox toilet cleaner", "clorox"],
  ["armour potted meat x3", "potted"],
  ["beef stew can", "stew"],
  ["punch 20oz arizona", "punch"],
  ["tall boy mango", "mango"],
  ["chicken vienna 6 pack", "chicken"],
  ["premium lunch meat", "premium"],
  ["treet and premium", "treet premium"],
  ["watermelon arizona by the case", "watermelon"],
  ["arizona strawberry lemonade 22 oz", "lemonade"],
  ["vienna regular", "vienna"],
  ["10 cs treet 10 cs stew", "treet stew"],
  ["rain clean toilet bowl", "clorox"],
  ["fruit punch + mango + watermelon", "punch mango watermelon"],
  ["armour cans", "treet premium potted vienna chicken stew"],
  ["1 plt vienna original", "vienna"],
  ["treet luncheon", "treet"],
  ["dish soap 5 gallon", ""],
  ["frozen chicken thighs", ""],
  ["coffee creamer", ""],
  ["pocari sweat", ""],
  ["napkins case", ""],
  ["soy sauce gallon", ""],
  ["tuna in oil", ""],
  ["trash bags 55 gal", ""],
  ["instant ramen", ""],
  ["Hi, this is Tess from Two Lovers Cafe. Could we get 3 cases of AriZona Fruit Punch by Thursday?", "punch"],
  ["morning! can u add beef stew x4 to our order pls", "stew"],
  ["Hafa adai, we're catering a rosary on Friday and need 2 cs vienna original and 2 cs treet", "vienna treet"],
  ["yo any deals on arizona rn", "punch watermelon mango lemonade"],
  ["Hello, I'm putting together a quote for our school canteen: potted meat, vienna sausage and fruit punch", "potted vienna chicken punch"],
  ["my supplier ran out, can you guys cover 10 cases armour treet this week", "treet"],
  ["hey is the golden bear one with jack nicklaus still around", "lemonade"],
  ["Boss says get clorox for the toilets, 2 cs, need it before inspection Monday", "clorox"],
  ["Do you deliver watermelon arizona to Mangilao? we need 5 cases", "watermelon"],
  ["Hi po magkano ang isang case ng treet?", "treet"],
  ["good pm, do you have stock of premium luncheon meat and beef stew", "premium stew"],
  ["we're a new minimart in Yona looking for canned goods like vienna and potted meat", "vienna chicken potted"],
  ["Can I swing by Saturday morning and grab 2 cases mucho mango", "mango"],
  ["weekly order: 5 treet, 3 vienna original, 2 beef stew", "treet vienna stew"],
  ["hey whats the diff between treet and premium", "treet premium"],
  ["the kids at the pool love the punch and watermelon, 4 cs each please", "punch watermelon"],
  ["sorry for the late msg, need 6 cs of chicken vienna for tmrw", "chicken"],
  ["Looking for toilet bowl cleaner for a 40 room motel, how many in a case", "clorox"],
  ["do u carry the lite lemonade strawberry in bottles", "lemonade"],
  ["Please quote 15 cases treet shipped to our store in Saipan", "treet"],
  ["is it ok to mix a pallet, half beef stew half potted meat", "stew potted"],
  ["ordering for the canoe club: 3 cs mango 3 cs punch", "mango punch"],
  ["Hi I left a voicemail about 8 cases of vienna sausage, any update", "vienna chicken"],
  ["can your sales rep come by, we want to add armour and arizona to our shelves", "treet premium potted vienna chicken stew punch watermelon mango lemonade"],
  ["need sumthin sweet n cold for the bbq, arizona watermelon 2 cs", "watermelon"],
  ["how long is the shelf life on the beef stew? we want 5 cases for typhoon season", "stew"],
  ["Greetings, kindly send price list for Armour Treet and Armour Potted Meat", "treet potted"],
  ["lunch wagon here, down to our last can of treet, send 3", "treet"],
  ["Ran short on toilet cleaner at the clinic, 1 case clorox asap", "clorox"],
  ["could you hold 4 cases of fruit punch for pickup tomorrow under Ben", "punch"],
  ["vienna 3 bx","vienna chicken"],
  ["treet - 2 plts","treet"],
  ["6 btls mucho mango","mango"],
  ["4 cs stew 4 cs potted","stew potted"],
  ["orig vienna","vienna"],
  ["qty 5 treet","treet"],
  ["Hi, Rita from the Tamuning daycare. 2 cases beef stew and 1 case fruit punch for Wed pls","stew punch"],
  ["morning, whats ur lead time on 20 cases vienna original?","vienna"],
  ["quarterly reorder for our dorm: arizona watermelon 10 cs, treet 6 cs","watermelon treet"],
  ["could u send someone to restock treet at our store","treet"],
  ["need 3 trays arizona punch, 2 trays mango","punch mango"],
  ["we're out of clorox bowl cleaner at the hotel again","clorox"],
  ["Is the potted meat good for spreads? want 2 cs","potted"],
  ["can you ship 4 cs golden bear to Tinian through Saipan","lemonade"],
];
test("round 12's sixty searches and 25 ways to say no", () => {
  for (const [typed, ids] of FINDS_12) assert.deepEqual(shownFor(typed).sort(), ids.split(" ").filter(Boolean).map((id) => ID[id]).sort(), typed);
  for (const [typed, ids] of TURNS_AWAY_12) for (const rested of [false, true]) for (const id of ids.split(" ")) assert.ok(!shownFor(typed, rested).includes(ID[id]), `${typed}: ${id}`);
});

test("a courtesy word before or behind never changes what a refusal, a swap or stock on hand shows", () => {
  const wrong = [];
  const lines = [...TURNS_AWAY_11, ...TURNS_AWAY_12].map(([typed]) => typed).concat([...SWAPPED, ...ON_HAND].map((wording) => wording.replaceAll("OUT", "mango").replaceAll("IN", "beef stew")));
  const rows = (typed) => { const answer = answerTo(typed, true); return ("items" in answer ? answer.items : []).map(({ id }) => id).join(); };
  for (const typed of lines) for (const each of [`${typed} please`, `${typed} thanks`, `${typed} tnx`, `hi ${typed}`, `please ${typed}`, `thanks, ${typed}`, `hi, ${typed}`]) if (rows(each) !== rows(typed)) wrong.push(`${each}: ${rows(each)} (${rows(typed)})`);
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
});

// ---------- round 13: a no in its own clause ----------

const NO_CLAUSES = [
  "OUT is the one I don't want",
  "OUT I don't need",
  "OUT we don't want",
  "OUT is not what I want",
  "OUT isn't needed",
  "OUT not needed",
  "OUT no thanks",
  "OUT is a no",
  "OUT we can skip",
  "OUT is off the list",
  "OUT, don't want it",
  "don't send OUT",
  "I don't want OUT",
  "I don't need OUT",
  "no OUT",
  "skip OUT",
  "the one I don't want is OUT",
  "not OUT",
];
/** Every wording, before and after what they want, joined five ways, for all 110 pairs: 39,600 lines. Each run takes every seventh, and `ALL=1` takes them all. */
const CLAUSES = NO_CLAUSES.flatMap((no) => [". ", ", ", " - ", " but ", " — "].flatMap((joint) => ["IN please", "2 cases of IN"].flatMap((want) => [no + joint + want, want + joint + no]))).flatMap((form) => PAIRS.map(([out, wanted]) => ({ typed: form.replaceAll("OUT", out[1]).replaceAll("IN", wanted[1]), out: out[0], wanted: wanted[0] }))).filter((_, i) => process.env.ALL || i % 7 === 3);
test(`a no belongs to the item in its own clause, whichever is said first (${CLAUSES.length} lines)`, () => {
  const wrong = [];
  let quiet = 0;
  for (const { typed, out, wanted } of CLAUSES) {
    const answer = answerTo(typed, true);
    // In the gap, in the rows, and behind "Show what we matched".
    if (shownFor(typed).includes(ID[out])) wrong.push(`shown: ${typed}`);
    if (!("items" in answer)) quiet++;
    else if (answer.items.map(({ id }) => id).join() !== ID[wanted]) wrong.push(`${typed}: ${answer.items.map(({ id }) => id)}`);
    else if (!sentence(wordsFor(answer)).includes(`We left out ${item(out).short}.`) || answer.out?.map(({ id }) => id).join() !== ID[out]) wrong.push(`left out: ${typed}: ${sentence(wordsFor(answer))}`);
    // With either of them tapped before they wrote it, and both offices: the one they turned down waits for Keep or Remove.
    if (!movedOn(typed, ID[out])) wrong.push(`not asked: ${typed}`);
    if ("items" in answer && movedOn(typed, ID[wanted])) wrong.push(`asked about what they want: ${typed}`);
    for (const [office, message] of sent({ about: [], question: typed })) if (message.includes(FULL[out]) || lost(typed, message).length > 0) wrong.push(`${office}: ${typed}`);
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
  assert.ok(quiet < CLAUSES.length / 100, `${quiet} left to a person`);
});

test("“We left out” is only ever said of something they named, and never of what we show", () => {
  const wrong = [];
  for (const typed of everything) {
    const answer = answerTo(typed, true);
    for (const each of [answer, answer.guess]) for (const { id } of each?.out ?? []) {
      const words = plain(PUBLISHED_ITEMS.find((one) => one.id === id).short).split(" ").concat(id.split("-"), "original", "regular", "can", ...(id.startsWith("arizona") ? ["drink", "juice", "tall", "bottle"] : id.startsWith("armour") ? ["canned"] : []));
      if (each.items.some((shown) => shown.id === id) || !movedOn(typed, id)) wrong.push(`${typed}: ${id}`);
      // "Prefer Treet over Premium" is the shared last check's to read, and it names both.
      else if (!/\bprefer\b.+\bover\b/i.test(typed) && !requestIn(typed).tokens.some((token) => token.refused && (token.amount || token.words.some((word) => holds(id, asOne(word))) || token.words.some((word) => words.includes(word) || words.includes(word.replace(/s$/, "")))))) wrong.push(`${typed}: ${id} isn't in it`);
    }
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
});

/** The wordings every search on these sites has to read, for all 110 pairs. C is a third item. */
const COMMON = [
  ["A is the one I don't want. B please.", "B", "A"], ["A I don't need. B please", "B", "A"], ["A isn't what I want. B please", "B", "A"],
  ["A and B are off the list. What else do you have?", "", "AB"], ["A and B are a no go, send 2 cs C", "C", "AB"], ["A & B didn't sell, C please", "C", "AB"], ["A, B and C are out", "", "ABC"],
  ["A (skip), B, C", "BC", "A"], ["B, A (skip), C", "BC", "A"], ["A or B but not C", "AB", "C"], ["make that 2 cs B only", "B", ""], ["A + B - C", "", "C"], ["A and B are sold out here, send 2 cs", "AB", ""],
  ["2 cs A, 1 cs B for our new place in Tumon. Opening Jan 15. Thanks! - Ben", "AB", ""], ["We don't have a wholesale account yet, need 5 cs A", "A", ""],
  ["u got A", "A", ""], ["do yall have A", "A", ""], ["can u send A", "A", ""], ["r u guys carrying A", "A", ""], ["can ya'll send A", "A", ""], ["is A on ur list", "A", ""],
];
test(`the searches every buyer tries, for all pairs (${COMMON.length} wordings)`, () => {
  const wrong = [];
  for (const [wording, wants, refuses] of COMMON) for (const [i, [a, b]] of PAIRS.entries()) {
    const others = NAMED.filter((each) => each !== a && each !== b);
    const by = { A: a, B: b, C: others[i % others.length] };
    const typed = wording.replace(/\b[ABC]\b/g, (letter) => by[letter][1]);
    const answer = answerTo(typed, true);
    const got = ("items" in answer ? answer.items : []).map(({ id }) => id);
    if ([...refuses].some((letter) => shownFor(typed).includes(ID[by[letter][0]]))) wrong.push(`shown: ${typed}`);
    if (wants && !asWanted(typed, got, [...wants].map((letter) => ID[by[letter][0]]))) wrong.push(`${typed}: ${got}`);
    if (wording.startsWith("make that") && !movedOn(typed, ID[a[0]])) wrong.push(`not asked: ${typed}`);
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
});

test("turning to another item asks to keep or remove the one they tapped, and adding to it doesn't", () => {
  const wrong = [];
  for (const [[tapped, a], [other, b]] of PAIRS) {
    for (const wording of ["Make that 2 cases of B only.", "make it B", "make that 4 cs B", "Actually, 2 cases of B please", "actually B", "change it to B", "change my order to B", "change to 2 cases of B", "just B", "just 3 cases of B", "just need the B", "B only", "A is the one I don't want. B please.", "No A. Just B."]) {
      const typed = wording.replace(/\bA\b/, a).replace(/\bB\b/, b);
      if (!movedOn(typed, ID[tapped])) wrong.push(`not asked: ${typed} (${a})`);
    }
    for (const wording of ["and 2 cases B", "plus B", "just add B too", `just ${a} and B`, `make that 2 cases of ${a} and 1 of B`]) if (movedOn(wording.replace(/\bB\b/, b), ID[tapped])) wrong.push(`asked: ${wording.replace(/\bB\b/, b)} (${tapped}, ${other})`);
  }
  for (const wording of ["make that 3 cases", "make it 4 cases by Friday", "actually 5 cases", "just 2 cases", "just checking the price", "only 2 cases please", "change the delivery to Friday", "actually, can you deliver by noon", "I just need it by Friday", "we just opened a store in Yigo"]) if (movedOn(wording, ID.mango)) wrong.push(`asked: ${wording}`);
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
});

test("“are you open now” is answered for the moment they ask", () => {
  const at = (day, hour, minute = 0) => { const { lead, more } = rightNow(Date.UTC(2027, 0, 3 + day, hour - 10, minute)); return `${lead} ${more}`.replace(/\u00a0/g, " "); };
  assert.deepEqual([at(0, 13), at(1, 7), at(1, 9), at(1, 18), at(5, 17), at(6, 11, 59), at(6, 12)], [
    "Usually closed now. Opens Monday at 8:00 am.", "Usually closed now. Opens today at 8:00 am.", "Usually open now. Closes at 5:00 pm.", "Usually closed now. Opens tomorrow at 8:00 am.",
    "Usually closed now. Opens Saturday at 8:00 am.", "Usually open now. Closes at 12:00 pm.", "Usually closed now. Opens Monday at 8:00 am.",
  ]);
  for (const typed of ["Are you open now", "open now?", "r u open rn", "are you guys open right now"]) assert.match(sentence(wordsFor(answerTo(typed, true))), /^Usually (?:open|closed) now\. (?:Opens|Closes) /, typed);
});

test("a search that breaks leaves their words and a way to ask", () => {
  const broken = guarded(new Proxy({}, { get: () => () => { throw new Error("broken on purpose"); } }));
  for (const typed of ["treet", "2 cases beef stew, no mango", "🍜"]) {
    const answer = broken.answerTo(typed, true);
    assert.equal(broken.sentence(broken.wordsFor(answer)), "We couldn’t search for that. Ask us as written.");
    assert.equal(broken.askLabel(answer, typed), "Ask my question");
    assert.equal(answer.items, undefined);
    assert.equal(broken.stillTrue(answer, typed), null);
    // An item they tapped waits for Keep or Remove, since nobody read what they wrote after it.
    assert.equal(broken.movedOn(typed, ID.treet), true);
    for (const [, message] of sent({ about: [], question: typed })) assert.deepEqual(lost(typed, message), [], typed);
  }
});

// ---------- round 14 ----------

/** What a buyer calls each one, by the name only it has. */
const SAID_AS = { treet: "treet", premium: "premium luncheon meat", potted: "potted meat", vienna: "vienna original", chicken: "chicken vienna", stew: "beef stew", punch: "fruit punch", watermelon: "arizona watermelon", mango: "mango", lemonade: "golden bear lemonade", clorox: "toilet bowl cleaner" };
const HOW_MANY = (() => {
  const all = new Set();
  for (const word of ["qty", "Qty", "quantity", "qnty"]) for (const mark of [" ", ": ", ":", " - ", ". ", "=", " x "]) {
    for (const each of [`_ ${word}${mark}5`, `${word}${mark}5 _`, `_, ${word}${mark}5`, `_ (${word}${mark}5)`]) all.add(each);
    for (const unit of ["cs", "cases", "ea"]) for (const each of [`_ ${word}${mark}5 ${unit}`, `${word}${mark}5 ${unit} _`]) all.add(each);
  }
  for (const unit of ["ea", "each", "cs", "cases", "units", "ctns", "boxes", "bx", "pcs"]) {
    for (const mark of [" ", ": ", "=", " x "]) all.add(`_ ${unit}${mark}5`);
    for (const each of [`_ 5 ${unit}`, `_ 5${unit}`, `5 ${unit} _`, `5 ${unit} of _`, `_ x 5 ${unit}`, `_: 5 ${unit}`, `_ (5 ${unit})`, `_ @ 5 ${unit}`]) all.add(each);
  }
  for (const mark of ["x5", "x 5", "5x", "×5", "#5", "# 5", "@5", "@ 5", "= 5", "*5", "(5)", "[5]", "- 5", ": 5", "5", "5#", "five"]) for (const each of [`_ ${mark}`, `${mark} _`]) all.add(each);
  for (const mark of ["5", ":5", "=5", "#5", "@5", "(5)"]) all.add(`_${mark}`);
  return [...all];
})();
test(`the amount on either side of the item, however it's written (${HOW_MANY.length} ways, all eleven)`, () => {
  const wrong = [];
  for (const [key, name] of Object.entries(SAID_AS)) for (const way of HOW_MANY) {
    const typed = way.replace("_", () => name);
    if (shownFor(typed).join() !== ID[key]) wrong.push(`${typed}: ${shownFor(typed)}`);
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
});

test("a PO, account or invoice number ahead of the order hides nothing in it", () => {
  const wrong = [];
  for (const [a, nameA] of Object.entries(SAID_AS)) for (const [b, nameB] of Object.entries(SAID_AS)) if (a !== b)
    for (const ref of ["PO#4471", "PO #4471", "PO# 4471", "PO 4471", "PO: 4471", "P.O. 4471 -", "po4471", "acct 88213", "account #88213:", "invoice# 5567,", "Inv 5567 -", "purchase order 4471"]) {
      const typed = `${ref} ${nameA} 10 ${nameB} 6`;
      if ([...shownFor(typed)].sort().join() !== [ID[a], ID[b]].sort().join()) wrong.push(`${typed}: ${shownFor(typed)}`);
    }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
  assert.deepEqual(shownFor("order 5 treet"), [ID.treet]);
  assert.deepEqual(shownFor("quarterly order: 50 cases beef stew"), [ID.stew]);
});

const NOT_OURS = ["spam", "rice", "eggs", "soy sauce", "paper towels", "trash bags", "garbage bags", "sugar", "toilet paper", "corned beef", "tuna", "hot dogs", "ice cream", "coke", "dish soap", "rice cooker", "bottled water", "chicken wings", "orange juice", "arizona green tea", "clorox wipes", "napkins"];
const BESIDE = [(a, b) => `${a} or ${b}`, (a, b) => `${a} and ${b}`, (a, b) => `${a}, ${b}`, (a, b) => `${a}/${b}`, (a, b) => `${a}\n${b}`, (a, b) => `${a} qty 2, ${b} qty 3`, (a, b) => `${a} 2 ${b} 3`, (a, b) => `do you have ${a} or ${b}?`, (a, b) => `${a} with ${b}`, (a, b) => `2 cs ${a} and 3 cs ${b}`];
test(`nothing they name goes without a word: all eleven beside ${NOT_OURS.length} things we don't show`, () => {
  const wrong = [];
  let shown = 0;
  let all = 0;
  let nth = 0;
  for (const [key, name] of Object.entries(SAID_AS)) for (const other of NOT_OURS) for (const typed of BESIDE.flatMap((join) => [join(name, other), join(other, name)])) {
    // Every pair, and over all the pairs every way of joining them many times.
    if (nth++ % 3) continue;
    // "Orange juice with mango" is one drink, and not one of ours.
    if (typed === "orange juice with mango") continue;
    const answer = answerTo(typed, true);
    const said = sentence(wordsFor(answer));
    all++;
    if (answer.kind !== "question") shown++;
    // Either it's on the shelf and the other is named, or nothing is claimed about either.
    if (answer.kind !== "question" ? shownFor(typed).join() !== ID[key] || !said.includes(other) : /Only eleven|featured/.test(said)) wrong.push(`${typed}: ${shownFor(typed)} ${said}`);
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
  assert.ok(shown > all * 0.98, `${shown} of ${all}`);
});

test("“Only eleven of our 5,000+ products” is never said of a line that names one of them", () => {
  const wrong = [];
  for (const name of Object.values(NAMES).flat()) for (const way of ["_ mix", "lysol _", "_ stuff thing blah", "whats up with _ lately", "zorp _ zorp", "_ zorp", "spam _", "_ spam"]) {
    const typed = way.replace("_", () => name);
    if (/watermelon|mango/i.test(name)) continue;
    if (/Only eleven/.test(sentence(wordsFor(answerTo(typed, true))))) wrong.push(typed);
  }
  assert.deepEqual(wrong, []);
});

test("“We can’t tell from here” is kept for food and what's inside", () => {
  // "No chicken Vienna", "no beef stew" and "no mango" could each be about the food.
  for (const name of Object.values(SAID_AS)) if (!/chicken|beef|^mango/.test(name)) for (const typed of [`no ${name}`, `skip the ${name}`, `leave out ${name}`]) assert.doesNotMatch(sentence(wordsFor(answerTo(typed, true))), /can’t tell/, typed);
});

test("no chicken isn't a pick between the Viennas: nothing is shown, unless it's the named Chicken Vienna they turn down", () => {
  for (const typed of [
    "vienna no chicken", "Vienna no chicken ingredients", "Vienna, no chicken at all", "vienna without chicken", "5 cs vienna original (NOT chicken)", "vienna x5, no chix", "3 cases vienna, no chicken", "vienna sausage, not chicken", "vienna original no chicken", "vienna 0 chicken",
    "need 10 cs vienna (not chicken), 2 cs treet", "vienna x5, allergic to chicken", "vienna x5, no chicken allergy", "2 cs vienna w/o chicken", "5 cs treet, no chicken", "no chicken: vienna, treet", "treet, no chicken", "treet x soy", "armour, not chicken", "beef stew not chicken", "vienna, no chicken no pork",
  ]) {
    assert.deepEqual(shownFor(typed), [], typed);
    assert.equal(answerTo(typed, true).guess, undefined, typed);
    assert.match(sentence(wordsFor(answerTo(typed, true))), /^(?:We can’t tell from here\. Ask us\.|Ask the office with your exact wording\.)$/, typed);
  }
  for (const typed of ["vienna original, not the chicken vienna", "vienna, not the chicken one", "vienna no chicken vienna"]) assert.deepEqual(shownFor(typed), [ID.vienna], typed);
});

test("an ingredient turned down in any words brings out none of the eleven", () => {
  const wrong = [];
  const WAYS = ["N no W ingredients", "N, no W at all", "N (not W)", "N with no W", "N without any W", "N W-free", "N, zero W", "N 0 W", "N not made with W", "N that has no W", "N can't have W", "N, i don't eat W", "no W please, N", "N no added W", "N no W of any kind", "N, no pork or W"];
  for (const [, name] of NAMED) for (const word of ["chicken", "meat", "pork", "beef", "soy", "sugar"]) for (const way of WAYS) {
    const typed = way.replace(/\bN\b/, name).replace(/\bW\b/, word);
    if (shownFor(typed).length > 0 || answerTo(typed, true).guess) wrong.push(`${typed}: ${shownFor(typed)}`);
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
});

test("what they took back goes, what they put in its place stays, and what can be heard two ways goes to Ask", () => {
  for (const back of [" scratch that ", " cancel that ", " never mind that ", ", scratch that, ", "\nscratch that\n", ". Cancel that. "]) for (const [typed, ids, out] of [
    [`2 cs treet${back}2 cs premium luncheon`, ["premium"], "Treet Luncheon Meat"], [`5 cs treet${back}5 cs beef stew`, ["stew"], "Treet Luncheon Meat"], [`3 cs mango${back}2 cs watermelon and 2 cs fruit punch`, ["watermelon", "punch"], "Mucho Mango"],
  ]) {
    assert.deepEqual([...shownFor(typed)].sort(), ids.map((id) => ID[id]).sort(), typed);
    assert.equal(answerTo(typed, true).out.map((one) => one.short).join(), out, typed);
  }
  for (const typed of ["treet forget it beef stew", "treet i mean beef stew", "treet, i mean beef stew", "2 cs treet I mean 3 cs beef stew", "treet, nvm, beef stew", "treet\nscratch that\nbeef stew", "treet, actually no, beef stew"]) assert.deepEqual(shownFor(typed), [ID.stew], typed);
  for (const typed of ["3 cs mango, 2 cs treet scratch that 2 cs premium", "treet actually no beef stew", "mango and treet i mean beef stew", "treet nvm beef stew", "treet never mind 2 cs beef stew"]) {
    assert.deepEqual(shownFor(typed), [], typed);
    assert.equal(sentence(wordsFor(answerTo(typed, true))), "Ask the office with your exact wording.", typed);
  }
  for (const typed of ["2 cs clorox, never mind the treet", "clorox nvm the treet"]) assert.ok(!shownFor(typed).includes(ID.treet), typed);
  for (const [typed, ids] of [["don't forget it, treet and beef stew", ["treet", "stew"]], ["treet i mean it", ["treet"]], ["vienna i mean chicken vienna", ["chicken"]], ["2 cs treet i mean 3 cs treet", ["treet"]], ["mango, treet, i mean beef stew", ["mango", "stew"]]]) assert.deepEqual([...shownFor(typed)].sort(), ids.map((id) => ID[id]).sort(), typed);
});

test("a sign or a shorthand for no is a no, and what they want is listed", () => {
  for (const [typed, ids, out] of [
    ["treet ≠ vienna", ["treet"], ["vienna", "chicken"]], ["treet != vienna", ["treet"], ["vienna", "chicken"]], ["treet <> vienna", ["treet"], ["vienna", "chicken"]], ["lemonade !watermelon", ["lemonade"], ["watermelon"]],
    ["mango x, watermelon 2 cs", ["watermelon"], ["mango"]], ["lemonade - 2, watermelon - 0, bleach - 3", ["lemonade", "clorox"], ["watermelon"]],
    ["treet, no vienna, our customers hate it", ["treet"], ["vienna", "chicken"]], ["arizona, no mango because it doesn't sell", ["lemonade"], ["mango", "punch", "watermelon"]],
    ["arizona without mango and a case of treet", ["lemonade", "treet"], ["mango", "punch", "watermelon"]],
  ]) {
    assert.deepEqual([...shownFor(typed)].sort(), ids.map((id) => ID[id]).sort(), typed);
    assert.deepEqual(answerTo(typed, true).out.map((one) => one.id).sort(), out.map((id) => ID[id]).sort(), typed);
  }
  for (const [typed, ids] of [["is there no more treet?", ["treet"]], ["2 cs treet, no hoagie rolls", ["treet"]], ["drinks, bottle only", ["punch", "watermelon", "mango"]], ["drinks, can only", ["lemonade"]], ["vienna, eight pack only", []], ["arizona, 12 oz only", []], ["treet, 3 cs vienna 8 pack only", ["treet"]]]) assert.deepEqual([...shownFor(typed)].sort(), ids.map((id) => ID[id]).sort(), typed);
});

test("after a no, one more item is wanted, and a joined list is asked about once before any of it is shown", () => {
  for (const [typed, ids] of [
    ["lemonade, no mango, vienna", ["lemonade", "vienna", "chicken"]], ["lemonade, no mango, 2 cs vienna", ["lemonade", "vienna", "chicken"]], ["lemonade, no mango, 2 cs bleach and treet", ["lemonade", "clorox", "treet"]], ["lemonade, no mango, plus bleach and treet", ["lemonade", "clorox", "treet"]],
    ["mango scratch that watermelon", ["watermelon"]], ["treet scratch that beef stew", ["stew"]], ["no treet, stew, mango", ["stew", "mango"]],
  ]) {
    assert.deepEqual([...shownFor(typed)].sort(), ids.map((id) => ID[id]).sort(), typed);
    assert.equal(answerTo(typed, true).which, undefined, typed);
    assert.match(sentence(wordsFor(answerTo(typed, true))), /We left out (?:Mucho Mango|Treet Luncheon Meat)\./, typed);
  }
  for (const [typed, first, yes, no, asks] of [
    ["lemonade, no mango, bleach and treet", ["lemonade"], ["lemonade", "clorox", "treet"], ["lemonade"], "Do you want bleach and Treet, or no bleach and Treet?"],
    ["mango scratch that watermelon and fruit punch", [], ["watermelon", "punch"], [], "Do you want watermelon and fruit punch, or no watermelon and fruit punch?"],
    ["arizona, no mango, watermelon", ["lemonade"], ["watermelon"], ["lemonade"], "Do you want watermelon, or no watermelon?"],
  ]) {
    const shown = (wants) => { const answer = answerTo(typed, true, wants); return ("items" in answer ? answer.items : []).map((one) => one.id).sort(); };
    for (const [wants, ids] of [[undefined, first], [true, yes], [false, no]]) assert.deepEqual(shown(wants), ids.map((id) => ID[id]).sort(), `${typed} ${wants}`);
    assert.ok(sentence(wordsFor(answerTo(typed, true))).endsWith(asks), typed);
    for (const wants of [true, false]) assert.equal(answerTo(typed, true, wants).which, undefined, typed);
    assert.equal(askFor(typed).question, typed);
    for (const id of yes) assert.ok(!refuses(typed, ID[id]), `tapped ${id}: ${typed}`);
    assert.ok(refuses(typed, ID.mango), typed);
  }
});

test("ticks, \"all except\", another brand and no substitutions are read as they're meant", () => {
  for (const [typed, ids] of [
    ["fruit punch y, watermelon n", ["punch"]], ["fruit punch y watermelon n", ["punch"]], ["watermelon n, fruit punch y", ["punch"]], ["fruit punch yes, watermelon no", ["punch"]], ["treet: y, stew: n", ["treet"]],
    ["armour, all except the viennas", ["treet", "potted", "premium", "stew"]], ["arizona, all except mango", ["lemonade"]],
    ["luncheon meat other brand", []], ["other brand luncheon meat", []], ["treet, no other brand", ["treet"]],
    ["2 cs treet, 3 cs beef stew, 4 cs fruit punch. No substitutions please", ["treet", "stew", "punch"]], ["2 cs treet, 3 cs beef stew, no subs", ["treet", "stew"]], ["treet, don't substitute, and beef stew", ["treet", "stew"]],
  ]) assert.deepEqual([...shownFor(typed)].sort(), ids.map((id) => ID[id]).sort(), typed);
});

test("delivery is answered for the island they name, and Saipan is never told it's free", () => {
  const said = (typed) => sentence(wordsFor(answerTo(typed, true)));
  for (const typed of ["Do you deliver from Guam to Saipan?", "do you ship to saipan", "can you send to saipan"]) {
    assert.match(said(typed), /Saipan/, typed);
    assert.doesNotMatch(said(typed), /free/i, typed);
    assert.ok(callsSaipan(typed), typed);
  }
  for (const island of ["Chuuk", "Kosrae", "Pohnpei"]) for (const way of ["do you deliver from guam to X", "ship to X", "can you send to X"]) {
    const typed = way.replace("X", island);
    assert.match(said(typed), new RegExp(island), typed);
    assert.doesNotMatch(said(typed), /free/i, typed);
  }
  assert.equal(said("do you deliver to guam and saipan"), "Local delivery is free anywhere on Guam. We export to Saipan by air cargo and by sea, so ask us for freight terms.");
  assert.match(said("do you deliver in guam"), /free/i);
});

test("in the question box, a change of mind in any words stops Preview, and more for the same order doesn't", () => {
  for (const text of ["we no longer need this", "actually I want the matcha instead", "never mind", "not this one", "make it 22 oz", "another size please", "I changed my mind", "scratch that", "i mean the watermelon", "no 20 oz", "something else"]) assert.ok(movedOn(text, ID.mango), text);
  for (const text of ["4 cases by friday", "2 cases and also treet", "no sugar please", "no substitutions please", "is it 20 oz", "20 oz bottles please", "2 cases, no lids"]) assert.ok(!movedOn(text, ID.mango), text);
  assert.ok(!movedOn("4 cases", ID.mango, "arizona 22 oz"));
});

test("a no beats a yes, for every two of the eleven", () => {
  const FIRST = ["A or B but no B", "A and B, scratch B", "A and B, drop the B", "5 cs A; hold B", "A but bin the B", "A, forgt the B", "keep the A, cancel the B"];
  const SECOND = ["no thanks on A, B please", "not a fan of A. B 5 cases", "we're loaded with A so just the B", "cancel the A keep the B", "cancel the A, keep the B", "nix the A, double the B", "hold the A, double the B"];
  const BOTH = ["4 cs A, 2 cs B -Joe", "4 cs A, 2 cs B - Joe", "4 cs A, 2 cs B (Joe @ Proa)", "4 cs A, 2 cs B. Thanks! -Joe at Proa", "4 cs A, 2 cs B, deliver to 123 Marine Corps Dr", "A x3 B x2", "A 3 B 2", "keep the A, double the B"];
  const wrong = [];
  for (const [a, A] of Object.entries(SAID_AS)) for (const [b, B] of Object.entries(SAID_AS)) if (a !== b)
    for (const [ways, wanted] of [[FIRST, [a]], [SECOND, [b]], [BOTH, [a, b]]]) for (const way of ways) {
      const typed = way.replace(/\b[AB]\b/g, (letter) => (letter === "A" ? A : B));
      if (!asWanted(typed, shownFor(typed), wanted.map((key) => ID[key]))) wrong.push(`${typed}: ${shownFor(typed)}`);
    }
  for (const [a, A] of Object.entries(SAID_AS)) for (const way of ["2 cs A, deliver to 123 Marine Corps Dr", "A, no spam", "A, no rice", "A x3, no paper towels", "A but not spicy", "A but not the big one", "keep the A"]) {
    const typed = way.replace(/\bA\b/, A);
    if (shownFor(typed).join() !== ID[a]) wrong.push(`${typed}: ${shownFor(typed)}`);
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
});

// ---------- round 15 ----------

/** Each item by its own name, and the names that mean more than one. */
const BY_NAME = { ...Object.fromEntries(Object.entries(SAID_AS).map(([key, name]) => [name, [ID[key]]])), vienna: [ID.vienna, ID.chicken], bleach: [ID.clorox], arizona: [ID.punch, ID.watermelon, ID.mango, ID.lemonade] };
const apartPairs = Object.entries(BY_NAME).flatMap(([a, ofA]) => Object.entries(BY_NAME).filter(([, ofB]) => !ofA.some((id) => ofB.includes(id))).map(([b, ofB]) => [a, b, ofB]));

test("hold, drop, lose, nix or scratch one, and keep, double, send, add or just the other", () => {
  const wrong = [];
  const ways = ["hold", "drop", "lose", "nix", "scratch", "cancel"].flatMap((no) => ["keep", "double", "send", "add", "just"].flatMap((yes) => [`${no} the A, ${yes} the B`, `${yes} the B, ${no} the A`, `${no} A ${yes} B`]));
  for (const [i, [a, b, wanted]] of apartPairs.entries()) for (const [j, way] of ways.entries()) {
    // Every pair, and over the pairs every way many times.
    if ((i + j) % 6) continue;
    const typed = way.replace(/\b[AB]\b/g, (letter) => (letter === "A" ? a : b));
    if (!asWanted(typed, shownFor(typed), wanted)) wrong.push(`${typed}: ${shownFor(typed)}`);
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
});

test("good on, set on or loaded with one is a no to that one and nothing else, ours or not", () => {
  const wrong = [];
  const ways = ["im good on", "I'm good on", "we're all good on", "we're set on", "loaded with", "we're loaded with"].flatMap((had) => [`${had} A just the B`, `${had} A, send B`, `just the B, ${had} A`]);
  const pairs = [...apartPairs, ...["tea", "rice", "paper towels", "eggs"].flatMap((a) => Object.entries(BY_NAME).map(([b, wanted]) => [a, b, wanted]))];
  for (const [i, [a, b, wanted]] of pairs.entries()) for (const [j, way] of ways.entries()) {
    if ((i + j) % 3) continue;
    const typed = way.replace(/\b[AB]\b/g, (letter) => (letter === "A" ? a : b));
    if (!asWanted(typed, shownFor(typed), wanted)) wrong.push(`${typed}: ${shownFor(typed)}`);
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
});

test("a brand or kind ruled out ahead of a list comes off every line of it, and the rest is shown", () => {
  const armour = [ID.treet, ID.premium, ID.potted, ID.vienna, ID.chicken, ID.stew];
  const KIND = { armour, arizona: BY_NAME.arizona, clorox: [ID.clorox], drinks: BY_NAME.arizona, juice: BY_NAME.arizona, "canned meat": armour, "canned goods": armour, cans: [...armour, ID.lemonade], bottles: [ID.punch, ID.watermelon, ID.mango, ID.clorox], vienna: BY_NAME.vienna };
  const wrong = [];
  for (const [kind, out] of Object.entries(KIND)) for (const [a, A] of Object.entries(SAID_AS)) for (const [b, B] of Object.entries(SAID_AS)) if (a !== b) {
    const typed = `no ${kind}: ${A}, ${B}`;
    const wanted = [ID[a], ID[b]].filter((id) => !out.includes(id));
    if ([...shownFor(typed)].sort().join() !== wanted.sort().join()) wrong.push(`${typed}: ${shownFor(typed)}`);
    if (wanted.length === 1 && !/We left out/.test(sentence(wordsFor(answerTo(typed, true))))) wrong.push(`${typed}: the other goes unsaid`);
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
  for (const typed of ["no pork: treet, vienna", "no soy: treet, stew", "no chicken: vienna, treet", "no nuts: treet, mango", "no sugar: mango, treet"]) assert.deepEqual(shownFor(typed), [], typed);
});

test("an order number at the end isn't something they're still typing", () => {
  for (const name of Object.values(SAID_AS)) for (const ref of ["po 5521", "PO#5521", "PO: 5521", "invoice 5521", "acct 5521", "inv# 5521"]) {
    const [plain, typed] = [answerTo(`${name} 5 cs`, false), answerTo(`${name} 5 cs ${ref}`, false)];
    assert.deepEqual([typed.kind, shownFor(`${name} 5 cs ${ref}`, false)], [plain.kind, shownFor(`${name} 5 cs`, false)], `${name} ${ref}`);
  }
});

test("a no to a kind of the cleaner we don't show changes nothing", () => {
  for (const base of ["clorox", "bleach 121 oz", "toilet bowl cleaner"]) for (const no of [", not splashless", " not the splashless", ", not the pine one"]) assert.deepEqual([answerTo(base + no, true).kind, shownFor(base + no)], [answerTo(base, true).kind, shownFor(base)], base + no);
  assert.equal(sentence(wordsFor(answerTo("bleach 121 oz not the small one", true))), sentence(wordsFor(answerTo("bleach 121 oz", true))));
  for (const typed of ["clorox, no bleach", "clorox, not scented", "clorox not working", "clorox, no lemon", "clorox, no peanuts", "treet, not the peanut one", "treet, not turkey", "treet, no pork"]) assert.deepEqual(shownFor(typed), [], typed);
});

/** A is the one they turn down, put off or swap, and B the one they want. Commas are left out every other time. */
const PLAIN_ORDERS = [
  "A next month, B now", "B now, A next month", "A later, B now", "B, A later", "B 5 cs, A not till friday", "2 cs B today, 2 cs A next week",
  "everything on the last order minus A, plus 2 cs B", "same as last time minus A, plus B", "swap A for B", "switch from A to B", "replace the A with 2 cs B", "B instead of A", "instead of A, B", "instead of A can we get B",
  "0 A, 2 cs B", "2 cs B, 0 A", "B 2, A 0", "zero A, 3 B", "the B can stay, cancel the A", "keep the B, the A can go", "the A can go, keep the B", "B stays, A goes", "the A can wait, send the B",
  "no A, B instead", "A is too expensive, B instead", "get rid of the A, add B", "A(no) B(yes)", "A: no B: yes", "A=no B=yes", "A no B yes", "B yes A no", "minus A: 2 cs B", "we never use A. what B do you have",
];
const armourCans = [ID.treet, ID.premium, ID.potted, ID.vienna, ID.chicken, ID.stew];
const EVERY_NAME = { ...BY_NAME, premium: [ID.premium], armour: armourCans, drinks: BY_NAME.arizona, "canned goods": armourCans };
delete EVERY_NAME.bleach;
const everyPair = Object.entries(EVERY_NAME).flatMap(([a, ofA]) => Object.entries(EVERY_NAME).filter(([, ofB]) => !ofA.some((id) => ofB.includes(id))).map(([b, ofB]) => [a, b, ofA, ofB]));

test("when every word is one we know, what the no is put to comes off, the rest is shown, and it says what was left out", () => {
  const wrong = [];
  for (const [i, [a, b, ofA, ofB]] of everyPair.entries()) for (const [j, way] of PLAIN_ORDERS.entries()) {
    if ((i + j) % 7) continue;
    const typed = (i % 2 || a === "premium" || b === "premium" ? way : way.replace(", ", " ")).replace(/\b[AB]\b/g, (letter) => (letter === "A" ? a : b));
    const answer = answerTo(typed, true);
    const shown = (answer.items ?? []).map(({ id }) => id);
    if (!asWanted(typed, shown, ofB)) wrong.push(`${typed}: ${shown}`);
    else if (shown.length > 0 && (!ofA.every((id) => answer.out?.some((one) => one.id === id)) || !/We left out/.test(sentence(wordsFor(answer))))) wrong.push(`${typed}: ${a} goes unsaid`);
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
});

test("everything but one, any of a brand but one, and what they'd like left off the order itself", () => {
  const wrong = [];
  const check = (typed, wanted) => { if (!asWanted(typed, shownFor(typed), wanted)) wrong.push(`${typed}: ${shownFor(typed)}`); };
  const all = PUBLISHED_ITEMS.map(({ id }) => id);
  for (const [name, of] of Object.entries(EVERY_NAME)) {
    for (const way of ["everything except A", "everything but the A", "all of it except A", "A can go, everything else stays"]) check(way.replace(/\bA\b/, name), all.filter((id) => !of.includes(id)));
    for (const group of ["arizona", "armour", "drinks", "vienna"]) if (of.length < EVERY_NAME[group].length && of.every((id) => EVERY_NAME[group].includes(id))) for (const way of ["G any flavor but A", "any G but the A", "every G except A"]) check(way.replace("G", group).replace(/\bA\b/, name), EVERY_NAME[group].filter((id) => !of.includes(id)));
  }
  // "Premium" by itself is a can only beside another from Armour, so it's left out of these.
  for (const [i, [a, b, ofA, ofB]] of everyPair.filter((pair) => !pair.includes("premium")).entries()) for (const [j, thing] of ["bags", "lids", "straws", "napkins", "labels"].entries()) if ((i + j) % 5 === 0) for (const way of ["A and B, no X", "no X, A and B", "2 cs A, 3 cs B without X"]) check(way.replace(/\b[ABX]\b/g, (letter) => ({ A: a, B: b, X: thing })[letter]), [...ofA, ...ofB]);
  for (const [name, of] of Object.entries(EVERY_NAME)) if (name !== "premium") for (const way of ["2 cs A. Invoice to Joe's Diner", "3 cs A. Call Mike.", "2 cs A before Friday", "need A for fiesta this weekend"]) check(way.replace(/\bA\b/, name), of);
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
});

test("a no that could be put to two things, or to what's in the can, is still left to a person", () => {
  for (const typed of ["no treet and stew", "no treet, stew or vienna", "treet, vienna and mango can go", "don't swap treet for stew", "you sent stew instead of treet", "treet, no chicken", "no mango:", "everything but pork", "no soy, everything but treet", "canned food for my dog", "juice for a baby", "drinks, no sugar", "clorox no bleach", "treet can go"]) assert.deepEqual(shownFor(typed), [], typed);
});

/** Either will do, so both are shown and nothing is left out. */
const EITHER_WAY = [
  "A if you have it, if not B", "A or if you're out, B", "B if no A", "if no A, B", "A, if not available then B", "A if u have it, otherwise B", "B if you're out of A", "if A is out, B", "B if A is not available", "5 cs A if you have it, if not 3 cs B",
  "A first choice, B second choice", "A, B as a backup", "no A? then B", "besides A we also need B", "besides A we need B too",
];
/** B is what they want. A is what doesn't sell, waits, has stopped, or came last time. */
const NOT_A = [
  "the customers dont like A, send B", "send B, the customers dont like A", "nobody buys the A, send B", "send B, nobody buys the A", "A doesnt sell, 3 cs B", "3 cs B, A doesnt sell", "2 cs B, hold off on the A til the 5th", "hold off on the A til the 5th, 2 cs B",
  "swap B in for the A", "please swap 2 cs B in for A", "swap in B for A", "sub in B for A", "switch B in for A", "substitute A with B", "sub the A with 2 cs B please", "swap A for B", "replace A with B", "not A but B, please", "returning 2 cs A, need B", "A is a no this week, 3 cs B", "yes to B, no to A",
  "stop sending A, B only", "zero A, B", "2 cs B, zero A", "last time A, this time B", "A last time, B this time", "last week 2 cs A, this week 3 cs B", "do not include A with my B", "2 cs B. no A", "I need B. Please leave out A", "B. skip the A",
];
const put = (way, names) => way.replace(/\b[ABCDG]\b/g, (letter) => names[letter]);

test("a second choice shows both and leaves nothing out, whichever comes first", () => {
  const wrong = [];
  for (const [i, [a, b, ofA, ofB]] of everyPair.entries()) for (const [j, way] of EITHER_WAY.entries()) {
    if ((i + j) % 6) continue;
    const typed = put(way, { A: a, B: b });
    const answer = answerTo(typed, true);
    const both = [...ofA, ...ofB];
    if ([...shownFor(typed)].sort().join() !== [...both].sort().join()) wrong.push(`${typed}: ${shownFor(typed)}`);
    else if (answer.out?.length || /left out/.test(sentence(wordsFor(answer)))) wrong.push(`${typed}: ${sentence(wordsFor(answer))}`);
    else if (both.some((id) => movedOn(typed, id))) wrong.push(`${typed}: asks if they still want it`);
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
});

test("what nobody buys, what waits and what came last time is left out, in either order", () => {
  const wrong = [];
  for (const [i, [a, b, ofA, ofB]] of everyPair.entries()) for (const [j, way] of NOT_A.entries()) {
    if ((i + j) % 6) continue;
    const typed = put(way, { A: a, B: b });
    const answer = answerTo(typed, true);
    const got = shownFor(typed);
    if (!asWanted(typed, got, ofB)) wrong.push(`${typed}: ${got}`);
    else if (got.length === 0) continue;
    else if (!ofA.every((id) => answer.out?.some((one) => one.id === id)) || answer.out.some(({ id }) => got.includes(id))) wrong.push(`${typed}: ${sentence(wordsFor(answer))}`);
    else if (got.some((id) => movedOn(typed, id)) || !ofA.every((id) => movedOn(typed, id))) wrong.push(`${typed}: asks about the wrong one`);
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
});

test("a brand or a kind, then a yes or a no to each of its own, and one kind of a group", () => {
  const wrong = [];
  const check = (typed, wanted, not) => {
    const out = answerTo(typed, true).out ?? [];
    const got = shownFor(typed);
    if (!asWanted(typed, got, wanted) || (got.length > 0 && !not.every((id) => out.some((one) => one.id === id))) || out.some(({ id }) => got.includes(id))) wrong.push(`${typed}: ${shownFor(typed)}`);
  };
  let nth = 0;
  for (const g of ["arizona", "drinks", "armour", "canned goods"]) {
    const inside = everyPair.filter(([a, b, ofA, ofB]) => [ofA, ofB].every((of) => of.length < EVERY_NAME[g].length && of.every((id) => EVERY_NAME[g].includes(id))) && a !== b);
    for (const [a, b, ofA, ofB] of inside) for (const [d, ofD] of Object.entries(EVERY_NAME)) {
      if (ofD.length >= EVERY_NAME[g].length || !ofD.every((id) => EVERY_NAME[g].includes(id) && !ofA.includes(id) && !ofB.includes(id)) || nth++ % 5) continue;
      for (const way of ["G: A yes, B yes, D no", "G: D no, A yes, B yes", "G: A yes B yes D no", "G: A, B, no D"]) check(put(way, { G: g, A: a, B: b, D: d }), [...ofA, ...ofB], ofD);
    }
  }
  for (const [g, ofG] of Object.entries(EVERY_NAME)) for (const [a, ofA] of Object.entries(EVERY_NAME)) if (ofA.length < ofG.length && ofA.every((id) => ofG.includes(id))) for (const way of ["G but the A kind only", "G but only the A", "G but A only"]) check(put(way, { G: g, A: a }), ofA, []);
  for (const [kind, other] of [["original", "chicken"], ["chicken", "original"]]) for (const way of [...(other === "chicken" ? [] : [`vienna ${kind}, zero ${other}`]), `stop sending ${other} vienna, ${kind} only`, `vienna sausage but the ${kind} kind only`]) check(way, [kind === "chicken" ? ID.chicken : ID.vienna], /only$/.test(way) && !/^stop/.test(way) ? [] : [kind === "chicken" ? ID.vienna : ID.chicken]);
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
});

test("the moment a no or another search is typed, the rows from before are gone", () => {
  for (const [name, of] of Object.entries(EVERY_NAME)) {
    const shown = answerTo(name, true);
    // "Vienna original, no vienna" says two things at once.
    for (const [other, ofOther] of Object.entries(EVERY_NAME)) for (const typed of [...(ofOther.length > of.length && of.every((id) => ofOther.includes(id)) ? [] : [`${name} no ${other}`, `${name}, skip the ${other}`]), `no ${other}`, other]) {
      const now = stillTrue(shown, typed);
      const rows = now && "items" in now ? now.items.map(({ id }) => id) : [];
      if (typed === other) assert.ok(rows.every((id) => ofOther.includes(id)), `${name} → ${typed}: ${rows}`);
      else assert.ok(!rows.some((id) => ofOther.includes(id)), `${name} → ${typed}: ${rows}`);
    }
  }
});

test("two names for one thing show nothing, one kind of a group shows that kind, and a question about something missing shows it", () => {
  const wrong = [];
  for (const [a, ofA] of Object.entries(EVERY_NAME)) {
    for (const way of ["why is there no A", "how come no A", "you have no A?", "A please, don't be late", "dont want to run out of A this weekend", "A, skip the fries", "A, no milk this week"]) if (a !== "premium" && [...shownFor(put(way, { A: a }))].sort().join() !== [...ofA].sort().join()) wrong.push(`${put(way, { A: a })}: ${shownFor(put(way, { A: a }))}`);
    for (const [b, ofB] of Object.entries(EVERY_NAME)) {
      const typed = `no ${a}, just ${b}`;
      const shown = shownFor(typed);
      const answer = answerTo(typed, true);
      if (ofB.every((id) => ofA.includes(id)) && ofB.length === ofA.length && (shown.length > 0 || answer.out?.length)) wrong.push(`${typed}: ${shown}`);
      else if (ofB.length < ofA.length && ofB.every((id) => ofA.includes(id)) && b !== "premium" && (shown.join() !== ofB.join() || answer.out?.length)) wrong.push(`${typed}: ${shown}`);
    }
  }
  assert.deepEqual(wrong.slice(0, 20), [], `${wrong.length} wrong`);
});

test("the last check keeps what they turned down off the page and out of the Ask sheet", () => {
  for (const [name, of] of Object.entries(EVERY_NAME)) for (const way of ["armour and arizona, hold the A", "everything minus the A", "drinks and canned goods, scratch the A"]) {
    const typed = way.replace(/\bA\b/, name);
    for (const id of of) {
      assert.ok(!shownFor(typed).includes(id), typed);
      assert.ok(refuses(typed, id), `tapped: ${typed}`);
    }
  }
  for (const [typed, not, kept] of [
    ["Arizona, hold the mango and the 22oz cans", ["mango", "lemonade", "punch", "watermelon"], []],
    ["Arizona, skip mango and the 22 oz can", ["mango", "lemonade", "punch", "watermelon"], []],
    ["Arizona 20oz no mango", ["mango", "lemonade", "punch", "watermelon"], []],
    ["arizona scratch the lemonade can and the watermelon", ["lemonade", "watermelon"], ["punch", "mango"]],
  ]) {
    assert.deepEqual([...shownFor(typed)].sort(), kept.map((key) => ID[key]).sort(), typed);
    for (const key of not) if (!(key === "lemonade" && /20oz/.test(typed))) assert.ok(refuses(typed, ID[key]), `tapped: ${typed}`);
    for (const key of kept) assert.ok(!refuses(typed, ID[key]), `kept: ${typed}`);
  }
  for (const typed of ["mango can go in the cooler, 3 cs", "can I get treet", "treet", "need 3 cs mango"]) for (const item of PUBLISHED_ITEMS) if (shownFor(typed).includes(item.id)) assert.ok(!refuses(typed, item.id), typed);
});

const ORDERS = {
  both: "On Guam, order by phone, or through your sales rep. Guam (671) 649-6978. To confirm for Saipan, call (670) 288-1231.",
  guam: "Order by phone, or through your sales rep. Guam (671) 649-6978.",
  saipan: "Call Saipan at (670) 288-1231 to confirm how to order.",
};
test("how to order is by phone or the sales rep on Guam, and Saipan's own office says how it's done there", () => {
  for (const [island, lines] of Object.entries({
    both: ["how do i order", "Where do I order?", "can i order online", "how to place an order", "how can we order from you", "do you take online orders", "how do I order in Guam and Saipan", "order by email", "orders by email", "can I order by email?"],
    guam: ["how do I order in Guam", "Order by email Guam", "Can I order by email in Guam?", "email order guam", "can I email my order in Guam?", "guam email for orders", "send order by email guam", "fax my order guam"],
    saipan: ["How do I order in Saipan?", "how to order from saipan", "how can we place an order in Saipan", "I'm in Saipan, how do I order", "ordering in saipan", "can I order by phone in Saipan", "email orders saipan", "where do i order on saipan"],
  })) for (const typed of lines) assert.equal(sentence(wordsFor(answerTo(typed, true))), ORDERS[island], typed);
  for (const typed of ["how do i order treet", "can i order treet online"]) assert.deepEqual(shownFor(typed), [ID.treet], typed);
  for (const typed of ["order", "how many cases can i order", "where is my order", "can i cancel my order", "how do i return an order"]) assert.doesNotMatch(sentence(wordsFor(answerTo(typed, true))), /order by phone/i, typed);
  for (const typed of ["guam email", "what is your guam email"]) assert.match(sentence(wordsFor(answerTo(typed, true))), /^service@pacificgrocers\.com/, typed);
});

test("pickup is welcome on Guam, and Saipan is for that office to confirm", () => {
  for (const typed of ["Can I pick up in Guam and Saipan?", "can we pick up at both Guam and Saipan", "is pickup available in Saipan and Guam", "pickup guam saipan", "walk-in customers welcome in guam and saipan?", "does saipan have pickup or just guam"])
    assert.equal(sentence(wordsFor(answerTo(typed, true))), "Walk-in and pickup customers are welcome on Guam. To confirm for Saipan, call (670) 288-1231.", typed);
  for (const typed of ["do you have pickup", "can I pick up in Guam"]) assert.match(sentence(wordsFor(answerTo(typed, true))), /^Walk-in and pickup customers are welcome on Guam\. Our Guam address is 196 Juan C\. Fejeran St\./, typed);
  assert.doesNotMatch(sentence(wordsFor(answerTo("can I pick up in Saipan", true))), /welcome/);
});

test("a no to what's inside offers nothing of any brand, on both pages, while typing and in the Ask sheet", () => {
  const ASKED = [
    "AriZona no mango ingredients", "AriZona no strawberry juice", "AriZona without fruit juice", "arizona no mango purée", "arizona, no mango at all", "arizona no mango in it", "arizona without any mango", "arizona no mango of any kind", "arizona no mango juice please",
    "arizona no strawberry or mango puree", "no mango ingredients arizona", "arizona no fruit ingredients", "drinks no fruit juice", "arizona no juice", "arizona no watermelon juice", "arizona no artificial sweeteners", "arizona no added sugar", "arizona no red dye", "arizona no caffeine",
    "arizona mango-free", "arizona that doesn't contain mango", "which arizona has no mango", "arizona, allergic to mango", "arizona, can't have strawberry", "arizona vegan", "arizona, nothing with mango in it", "arizona no pear", "arizona, no cherry",
    "fruit punch no mango", "watermelon, no mango", "fruit punch without strawberry", "treet no artificial color", "armour no meat by-products", "treet no mango ingredients", "stew with no onions in it", "clorox no dye", "vienna no chicken ingredients",
  ];
  for (const typed of ASKED) {
    const answer = answerTo(typed, true);
    assert.deepEqual([answer.kind, answer.guess, shownFor(typed)], ["question", undefined, []], typed);
    assert.equal(sentence(wordsFor(answer)), "We can’t tell from here. Ask us.", typed);
    assert.equal(rulesOut(typed), true, typed);
  }
  // Letter by letter, nothing with the fruit in it comes up once the fruit is there.
  for (const [typed, from, bad] of [["arizona no mango ingredients", "arizona no mango", ["punch", "watermelon", "mango"]], ["arizona no strawberry juice", "arizona no straw", ["punch", "lemonade"]], ["arizona without fruit juice", "arizona without f", ["punch", "watermelon", "mango", "lemonade"]]]) for (let n = from.length; n <= typed.length; n++) for (const rested of [false, true]) {
    if (rested && typed.slice(0, n) === "arizona no straw") continue;
    const answer = answerTo(typed.slice(0, n), rested);
    for (const item of answer.items ?? answer.likely ?? []) assert.ok(!bad.some((id) => ID[id] === item.id), `${typed.slice(0, n)}: ${item.short}`);
  }
  for (const id of [ID.punch, ID.watermelon, ID.mango]) {
    assert.equal(refuses("arizona no mango ingredients", id), true);
    assert.equal(movedOn("no mango ingredients", id, "arizona"), true, id);
  }
  // Out of it isn't against it.
  assert.deepEqual(shownFor("you don't have any mango?"), [ID.mango]);
});

test("a no to a flavor leaves out every drink with that fruit on its label, and never says why", () => {
  const MANGO = ["mango", "punch", "watermelon"];
  const BERRY = ["lemonade", "punch"];
  for (const [typed, out] of [
    ...["AriZona no mango", "arizona except mango", "arizona, hold the mango", "drinks, no mango", "arizona w/o mango", "arizona > mango", "all arizona flavors apart from mango"].map((line) => [line, MANGO]),
    ...["AriZona no strawberry", "arizona without strawberry", "arizona, not strawberry", "arizona minus the strawberry", "arizona avoiding strawberry", "arizona, leave out strawberry"].map((line) => [line, BERRY]),
  ]) {
    const left = ["punch", "watermelon", "mango", "lemonade"].filter((id) => !out.includes(id)).map((id) => ID[id]);
    assert.deepEqual([...shownFor(typed)].sort(), left.sort(), typed);
    for (const id of out) assert.equal(refuses(typed, ID[id]), true, `${typed}: ${id}`);
    assert.doesNotMatch(sentence(wordsFor(answerTo(typed, true))), /label|contain|ingredient|pur[eé]e|made with/i, typed);
  }
  // Which bottle, and not what's in it.
  for (const [typed, ids] of [["arizona no mucho mango", ["punch", "watermelon", "lemonade"]], ["no mango, 2 cs watermelon", ["watermelon"]], ["hold the mango, 2 cs watermelon", ["watermelon"]], ["fruit punch yes, mango no", ["punch"]], ["fruit punch in lieu of mango", ["punch"]], ["we don't need any mango, 2 cs watermelon", ["watermelon"]], ["mango, no strawberry", ["mango"]]])
    assert.deepEqual([...shownFor(typed)].sort(), ids.map((id) => ID[id]).sort(), typed);
});

test("a size belongs to its own item, Vienna is found however it's spelled, and an exact match says so beside a question", () => {
  for (const typed of ["Can you quote 6 cases AriZona fruit punch + 10 bags 50lb Calrose rice for Mangilao bakery", "6 cases AriZona fruit punch and 10 bags 50 lb Calrose rice"]) {
    assert.deepEqual(shownFor(typed), [ID.punch], typed);
    assert.match(sentence(wordsFor(answerTo(typed, true))), /Also in your question: Calrose rice\./, typed);
  }
  assert.equal(shownFor("arizona + 20 oz coke").length, 4);
  assert.equal(shownFor("arizona, 20 oz").length, 3);
  assert.deepEqual(shownFor("50 lb mango"), []);
  for (const typed of ["veina sausage", "viena sausage", "veina"]) assert.deepEqual([...shownFor(typed)].sort(), [ID.vienna, ID.chicken].sort(), typed);
  assert.equal(answerTo("Can we get 3 cases Treet? How much per case and when can you deliver to Saipan?", true).exact, true);
  assert.equal(answerTo("arizona 12 oz deliver to saipan", true).exact, false);
});

test("taking our question out leaves their own punctuation as it was", () => {
  const ours = "Is it in stock?";
  for (const [before, after, left] of [["Hey—", "—thanks!", "Hey——thanks!"], ["Hey ", ", thanks", "Hey, thanks"], ["Hi team! ", " Also rice.", "Hi team! Also rice."], ["One\n", "\nTwo", "One\nTwo"], ["Hi.", "Also rice.", "Hi. Also rice."], ["", " Thanks", "Thanks"], ["Hey — ", " — thanks", "Hey — — thanks"]]) assert.equal(withoutOurs(before + ours + after, before.length, ours.length), left);
});

test("a pack they won't take is not shown, whatever they call it, in a search, on a filter or on Home's shelves", () => {
  const VIENNAS = [ID.vienna, ID.chicken];
  for (const many of ["count", "ct", "cans", "pieces", "pcs", "pk", "bottles", "pack"]) {
    for (const typed of [`vienna 24 ${many} only`, `24 ${many} only, vienna`, `vienna 48 ${many} only`, `only 24 ${many} vienna`, `vienna no 6 ${many}`, `no 6 ${many}, vienna`]) {
      const said = sentence(wordsFor(answerTo(typed, true)));
      assert.deepEqual(shownFor(typed), [], typed);
      assert.match(said, /no 6/.test(typed) ? /^We haven’t shown another pack size\. Ask us about yours\.$/ : /^We featured Original and Chicken in 6-packs\. Ask us about a (?:24|48)-pack\.$/, typed);
      // Home's shelves and a tag both ask `refuses`, and a filter keeps the search that rules something out.
      for (const id of VIENNAS) assert.equal(refuses(typed, id), true, typed);
      assert.equal(rulesOut(typed), true, typed);
    }
    for (const typed of [`armour 24 ${many} only`, `canned goods 24 ${many} only`, `armour, no 6 ${many}`, `treet, vienna 24 ${many} only`]) for (const id of VIENNAS) assert.ok(!shownFor(typed).includes(id) && refuses(typed, id), typed);
    assert.deepEqual([...shownFor(`vienna 6 ${many} only`)].sort(), [...VIENNAS].sort(), many);
  }
  assert.equal(refuses("rice 24 pack only, vienna", ID.vienna), false);
});

test("a no to bleach leaves out the cleaner and lists what they want, and a no to what's inside still goes to Ask", () => {
  for (const [typed, ids] of [
    ["juice no bleach", ["punch", "watermelon", "mango"]], ["mango no bleach", ["mango"]], ["arizona no bleach", ["punch", "watermelon", "mango", "lemonade"]], ["vienna no bleach", ["vienna", "chicken"]],
    ["bleach is a no this week, 3 cs juice", ["punch", "watermelon", "mango"]], ["juice but please do not include bleach", ["punch", "watermelon", "mango"]],
    ["canned goods no bleach", ["treet", "premium", "potted", "vienna", "chicken", "stew"]], ["no bleach, treet", ["treet"]], ["stew and treet, minus the bleach", ["stew", "treet"]], ["mango > bleach", ["mango"]], ["juice instead of bleach", ["punch", "watermelon", "mango"]],
  ]) {
    assert.deepEqual([...shownFor(typed)].sort(), ids.map((id) => ID[id]).sort(), typed);
    assert.match(sentence(wordsFor(answerTo(typed, true))), /We left out Toilet Bowl Cleaner\./, typed);
    assert.equal(refuses(typed, ID.clorox), true, typed);
  }
  for (const [key, name] of NAMED) if (key !== "clorox") for (const typed of [`${name} no bleach`, `${name}, no bleach please`, `${name} without bleach`]) assert.ok(shownFor(typed).includes(ID[key]) && !shownFor(typed).includes(ID.clorox), typed);
  for (const typed of ["no bleach", "clorox no bleach", "cleaner no bleach", "vienna no bleach in it", "vienna bleach free", "vienna, can't have bleach", "vienna, no bleach or soy"]) assert.deepEqual(shownFor(typed), [], typed);
});

test("tall cans are the 22 oz can, and A > B turns B down", () => {
  for (const typed of ["arizona tall cans only, no bottles", "tall cans not bottles", "arizona tall cans only", "arizona no bottles tall cans", "tall cans"]) assert.deepEqual(shownFor(typed), [ID.lemonade], typed);
  for (const [typed, ids, out] of [["treet > vienna", ["treet"], ["vienna", "chicken"]], ["mango > punch", ["mango"], ["punch"]], ["stew > potted meat", ["stew"], ["potted"]], ["lemonade > mango > watermelon", ["lemonade"], ["mango", "watermelon"]], ["treet -> vienna", ["vienna", "chicken"], ["treet"]]]) {
    assert.deepEqual([...shownFor(typed)].sort(), ids.map((id) => ID[id]).sort(), typed);
    for (const id of out) assert.ok(answerTo(typed, true).out.some((item) => item.id === ID[id]), typed);
  }
});

test("so many to a box, and only that, is a pack like any other", () => {
  const VIENNAS = [ID.vienna, ID.chicken];
  const EACH = ["per box", "per case", "per carton", "per tray", "per pack", "to a box", "to a case", "/box", "/case", "a box", "cans per box", "in a case"];
  for (const each of EACH) for (const n of [12, 24]) for (const typed of [`vienna ${n} ${each} only`, `vienna ${n} ${each}, only`, `${n} ${each} only, vienna`, `vienna, only the ${n} ${each}`, `only ${n} ${each} vienna`, `vienna, only want the ${n} ${each}`].map((line) => line.replace(" /", "/"))) {
    assert.deepEqual(shownFor(typed), [], typed);
    assert.equal(sentence(wordsFor(answerTo(typed, true))), `We featured Original and Chicken in 6-packs. Ask us about a ${n}-pack.`, typed);
    for (const id of VIENNAS) assert.equal(refuses(typed, id), true, typed);
    assert.equal(rulesOut(typed), true, typed);
  }
  for (const typed of ["vienna cases of 24 only", "only boxes of 12 vienna", "vienna 24s only", "vienna must be 12 per box", "only the 12 per box", "treet, only the 12 per box"]) assert.deepEqual(shownFor(typed), [], typed);
  for (const each of EACH) for (const id of VIENNAS) for (const typed of [`armour 24 ${each} only`, `treet, vienna 24 ${each} only`]) assert.ok(!shownFor(typed).includes(id) && refuses(typed, id), typed);
  // Six is what we've shown, and with no "only" it's how they'd like it. "2 per store" isn't a pack.
  for (const typed of ["vienna 6 per box only", "vienna 6/box only", "vienna packs of 6 only", "2 cs vienna, 12 per box", "vienna 2 per store only", "vienna 12 per box, only 3 cs", "vienna 5 cases only"]) {
    assert.deepEqual([...shownFor(typed)].sort(), [...VIENNAS].sort(), typed);
    for (const id of VIENNAS) assert.equal(refuses(typed, id), false, typed);
  }
});

test("an item that's out and needed again is still wanted", () => {
  for (const typed of ["Treet is out, need 3 cases for the weekend", "treet is out, need 3 cases", "treet is out, need 3 cases by friday", "treet is out, send 2 cs this week"]) assert.deepEqual(shownFor(typed), [ID.treet], typed);
  for (const typed of ["treet is out, need vienna", "treet is out, send 3 cases of vienna"]) assert.ok(!shownFor(typed).includes(ID.treet), typed);
});

test("after a slash, the next item is wanted", () => {
  for (const [typed, ids, out] of [
    ["treet / no vienna / mango", ["treet", "mango"], ["vienna", "chicken"]], ["treet/no vienna/mango", ["treet", "mango"], ["vienna", "chicken"]], ["treet / not vienna / mango / stew", ["treet", "mango", "stew"], ["vienna", "chicken"]],
    ["lemonade / no mango / 2 cs watermelon", ["lemonade", "watermelon"], ["mango"]], ["treet / no vienna / no mango", ["treet"], ["vienna", "chicken", "mango"]], ["treet / no vienna/chicken vienna", ["treet"], ["vienna", "chicken"]], ["treet / no bleach / mango", ["treet", "mango"], ["clorox"]],
  ]) {
    assert.deepEqual([...shownFor(typed)].sort(), ids.map((id) => ID[id]).sort(), typed);
    assert.deepEqual(answerTo(typed, true).out.map((item) => item.id).sort(), out.map((id) => ID[id]).sort(), typed);
  }
  // Nothing says whether the no is about both.
  for (const typed of ["no vienna / mango", "no treet/vienna"]) assert.deepEqual(shownFor(typed), [], typed);
});
