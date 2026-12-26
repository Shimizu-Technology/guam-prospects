// Run with Node 24: node --test src/sites/carson-guam/question.test.mjs
// Synthetic buyer inputs only. Nothing here describes Carson's inventory.
import { test } from "node:test";
import assert from "node:assert/strict";
import { question, problem, validReply, delivery, hasWords } from "./question.ts";

const cases = [
  ["bok choy", "Do you sell bok choy?"],
  [" rice ", "Do you sell rice?"],
  ["kåtne", "Do you sell kåtne?"],
  ["cabbage, carrots", "Do you sell cabbage, carrots?"],
  ["paper towels", "Do you sell paper towels?"],
  ["M&M’s", "Do you sell M&M’s?"],
  ["TREET", "Do you sell TREET?"],
  ["7UP", "Do you sell 7UP?"],
  ["SPAM Lite", "Do you sell SPAM Lite?"],
  ["ES-2000", "Do you sell ES-2000?"],
  ["#10 can", "Do you sell #10 can?"],
  ["454g oats", "Do you sell 454g oats?"],
  ["454 g oats", "Do you sell 454 g oats?"],
  ["24 bottles", "Do you sell 24 bottles?"],
  ["6 cans", "Do you sell 6 cans?"],
  ["frozen chicken thighs - 40lb", "Do you sell frozen chicken thighs - 40lb?"],
  ["12 oz coffee", "Do you sell 12 oz coffee?"],
  ["3 gallon jug", "Do you sell 3 gallon jug?"],
  ["shrimp 30/40", "Do you sell shrimp 30/40?"],
  ["gluten free bread", "Do you sell gluten free bread?"],
  ["low-sodium soy sauce", "Do you sell low-sodium soy sauce?"],
  ["chikcen", "Do you sell chikcen?"],
  ["vanila", "Do you sell vanila?"],
  ["bok choi", "Do you sell bok choi?"],
  ["Do you have rice?", "Do you have rice?"],
  ["what do you have", "what do you have"],
  ["  Cancel my order  ", "Cancel my order"],
  ["need rice by Friday", "need rice by Friday"],
  ["how much is taro", "how much is taro"],
  ["do you have treet?", "do you have treet?"],
  ["I need ice", "I need ice"],
  ["Is milk available?", "Is milk available?"],
  ["Please call back", "Please call back"],
  [delivery, "Do you deliver to us?"],
  ["do you deliver to Dededo", "do you deliver to Dededo"],
  ["Delivery to my kitchen?", "Delivery to my kitchen?"],
  ["Can I pick up on Guam?", "Can I pick up on Guam?"],
  ["when do you open", "when do you open"],
  ["What are your hours?", "What are your hours?"],
  ["are you open", "are you open"],
  ["My order is late", "My order is late"],
  ["The carton arrived damaged", "The carton arrived damaged"],
  ["I want a refund.", "I want a refund."],
  ["Wrong item!", "Wrong item!"],
  ["Do you repair coolers?", "Do you repair coolers?"],
  ["are you hiring", "are you hiring"],
  ["", ""],
  ["   ", ""],
  ["\t\n", ""],
  ["?!", ""],
  ["nope", ""],
  ["🥬", ""],
  ["rice 🍚", "Do you sell rice 🍚?"],
  ["a".repeat(100), "Do you sell " + "a".repeat(100) + "?"],
  ["a".repeat(101), ""],
  ["rice ".repeat(120), ""],
  ["bok choy", "Do you sell bok choy by the case? We need three cases on Friday.", "three cases", "Friday"],
  ["juice", "Do you sell juice? We need 6 bottles tomorrow.", "6 bottles", "tomorrow"],
  ["paper rolls", "Do you sell paper rolls? We need this on Monday.", "", "Monday"],
  ["Do you sell milk?", "Do you sell milk? We need two cases.", "two cases"],
];

test("60 exact call scripts or blocked inputs", () => {
  assert.equal(cases.length, 60);
  for (const [text, expected, amount, when] of cases) {
    assert.equal(question(text, amount, when), expected, text);
    assert.equal(Boolean(problem(text)), !expected, text);
  }
});

const items = [
  "12 buns",
  "12 oz buns",
  "1 case of water",
  "2 cases of water",
  "12 pack",
  "potted meat 5 oz",
  "5 gallon jug",
  "50 lb rice",
  "500 g rice",
  "1 pound butter",
  "100 ct napkins",
  "24 pcs",
  "a dozen eggs",
  "ice tea",
  "iced tea",
  "apple sauce",
  "applesauce",
  "tallboy",
  "tall boy",
  "sugar free soda",
  "halal chicken",
  "vegan spread",
  "nut-free snacks",
  "tractor tires",
  "dragon fruit",
  "silver plate",
  "french toast",
  "kelaguen",
  "replacement parts",
  "honey",
];
const requests = [
  "Can you quote me for oil",
  "Where is your office",
  "How do I apply",
  "We need napkins",
  "When can you deliver",
  "Rice available?",
  "Any cold drinks",
  "The package came open",
  "Do you have a dairy-free option",
  "Please check my order",
];
test("40 additional wording checks preserve units, intent and spelling", () => {
  for (const item of items) assert.equal(question(item), "Do you sell " + item + "?");
  for (const request of requests) assert.equal(question(request), request);
});

test("trim and validate contact details", () => {
  for (const bad of ["", "  ", "?!", "nope", "123", "1111111111", "test@", "a@b", "a..b@example.com"])
    assert.equal(validReply(bad), false, bad);
  for (const good of [
    " demo@example.com ",
    "test+buyer@example.org",
    "(671) 555-0142",
    "+1 671 555 0142",
    "+81 90 1234 5678",
  ])
    assert.ok(validReply(good), good);
  for (const bad of [" ", "?!", "nope", "🍜"]) assert.equal(hasWords(bad), false);
});

test("preserve delivery complaints and on-hand questions", () => {
  assert.equal(question("The delivery never showed up"), "The delivery never showed up");
  assert.equal(question("Mangoes on hand"), "Mangoes on hand");
});
