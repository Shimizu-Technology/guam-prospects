// Run: node --test src/sites/crown-bakery/search.test.mjs
// Each line is a search, what it should answer first, and what the message to the bakery should carry.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true, include: [] } });
after(() => vite.close());
const load = (file) => vite.ssrLoadModule(`/src/sites/crown-bakery/${file}`);
const { find } = await load("find.ts");
const { question, message } = await load("question.ts");
const { aboutSize } = await load("sizes.ts");
const { orderClock, weekdayIndex } = await load("order-clock.ts");
const { pages, custom } = await load("menu.ts");

const now = orderClock(new Date("2027-01-12T11:00:00+10:00")); // A Tuesday, before 2.
const plain = (text) => text.replace(/[\u00a0\u2060]/g, (c) => (c === "\u00a0" ? " " : ""));
const names = (list) => list.map((item) => plain(item.full));

/** What the bakery would read if the buyer opened this answer and sent it as it stands. */
function message_(about, at = now) {
  const asked = question(about, at);
  return { asked, to: asked.to ?? "info@crownbakeryguam.com", text: plain(message(asked, { question: asked.text ?? "", day: asked.day, size: asked.size, flavor: asked.flavor, name: "Ana", reply: "671-555-0100" })) };
}
const picked = (page, query, item, at = now) => message_({ kind: "item", item, bulk: page === "breads" && find(page, query).kitchen, typed: query }, at);
/** The first answer, or the question about what wasn't found. */
function sent(page, query, at = now) {
  const { found, made, serves } = find(page, query, weekdayIndex(at.today));
  const item = found[0] ?? made[0];
  if (serves) return message_({ ...aboutSize(serves), typed: query }, at);
  return item ? picked(page, query, item, at) : message_({ kind: "search", words: query, page }, at);
}
const body = (text) => text.replace(/\n*Ana · 671-555-0100$/, "").split("\n").filter(Boolean);

/** [search, first answer, how many are counted, words the message has to carry]. */
const FOUND = {
  breads: [
    ["pan de sal", "Pan de Sal", 2, "About Pan de Sal"],
    ["pandesal", "Pan de Sal", 2],
    ["2 dozen pan de sal", "Pan de Sal", 2, "2 dozen pan de sal"],
    ["pan de sal for saturday", "Pan de Sal", 2, "for saturday"],
    ["do you have rye today", "Rye", 2, "About Rye"],
    ["rye bread", "Rye", 2],
    ["sourdough", "Sourdough", 3],
    ["sour doe", "Sourdough", 3],
    ["sour doh", "Sourdough", 3],
    ["french bread", 'French Bread 12"', 4],
    ["12 inch bread", 'French Bread 12"', 1],
    ['6" rolls', 'French Rolls 6"', 1],
    ["4 in", 'French Rolls 4"', 1],
    ["6 rolls", "Pan de Sal", 15, "6 rolls"],
    ["50 dinner rolls", "Dinner Rolls (Plain)", 2, "50 dinner rolls"],
    ["dinner role", "Dinner Rolls (Plain)", 2],
    ["wheat dinner rolls", "Dinner Rolls (Whole Wheat)", 1, "(Whole Wheat)"],
    ["20 dozen buns", "Hamburger Buns", 5, "20 dozen buns"],
    ["100 hamburger buns for friday", "Hamburger Buns", 2, "100 hamburger buns for Friday"],
    ["wholesale rolls", "Pan de Sal", 15, "wholesale rolls"],
    ["burger buns", "Hamburger Buns", 3],
    ["hotdog buns", "Hot Dog Buns", 2],
    ["9 grain", "9-Grain", 1],
    ["whole wheat", "Whole Wheat", 6],
    ["white bread", "Pullman White", 1],
    ["bagels", "Bagels (Plain)", 1],
    ["half dozen bagels", "Bagels (Plain)", 1, "half dozen bagels"],
    ["ciabata", "Ciabatta", 1],
    ["baguettes", "French Baguette", 1],
    ["cinnamon roll", "Cinnamon Raisin Rolls", 3],
    ["cinnabon", "Cinnabun w/Cream Cheese Icing", 1],
    ["ensaimada", "Ensaymada (Plain/Blueberry)", 1],
    ["siopao", "Siopao (Chicken - mild and spicy)", 1],
    ["pig in a blanket", "Pig in a Blanket", 1],
    ["challa", "Challah (Jewish braided bread)", 1],
    ["vegan", "Whole Wheat", 13],
    ["vegan friendly bread", "Whole Wheat", 13],
    ["plant based bread", "Whole Wheat", 13],
    ["which bread is vegan", "Whole Wheat", 13],
    ["what breads are vegan", "Whole Wheat", 13],
    ["what breads do you have", "Pullman White", 41],
    ["what kind of rolls do you have", "Pan de Sal", 15],
    ["what bread is artisan", "French Baguette", 4],
    ["no preservatives", "Pullman White", 36],
    ["preservative free", "Pullman White", 36],
    ["is there any preservatives in the bread", "Pullman White", 36],
    ["do you have pan de sal", "Pan de Sal", 2, "do you have pan de sal"],
    ["five dozen hamburger buns", "Hamburger Buns", 2, "five dozen hamburger buns"],
    ["six dozen hamburger buns", "Hamburger Buns", 2, "six dozen hamburger buns"],
    ["twenty five dozen hot dog buns", "Hot Dog Buns", 2, "twenty five dozen"],
    ["baget", "French Baguette", 1],
    ["hoagies", "Hoagies", 1],
    ["pan-de-sal", "Pan de Sal", 2],
    ["sourdogh", "Sourdough", 3],
    ["12 buns", "Hamburger Buns", 5, "12 buns"],
    ["12 pack hamburger buns", "Hamburger Buns", 2, "12 pack hamburger buns"],
    ["24 rolls", "Pan de Sal", 15, "24 rolls"],
    ["2 loaves of rye", "Rye", 2, "2 loaves of rye"],
    ["how much is pan de sal", "Pan de Sal", 2, "how much is pan de sal"],
    ["pan de sal, rye and ciabatta", "Pan de Sal", 5, "pan de sal, rye and ciabatta"],
    ["bread for french toast", "Pullman White", 41, "bread for french toast"],
    ["need dinner rolls by Friday", "Dinner Rolls (Plain)", 2, "dinner rolls by Friday"],
    ["french rolls 6", 'French Rolls 6"', 1],
    ["4\"", 'French Rolls 4"', 1],
    ["vegan bagel", "Bagels (Plain)", 1],
    ["texas toast", "Texas Toast", 1],
    ["hoagie rolls for 40 sandwiches", "Hoagies", 1, "for 40 sandwiches"],
    ["dinner rolls for 40 people", "Dinner Rolls (Plain)", 2, "for 40 people"],
    ["a loaf of rye", "Rye", 2],
    ["got any siopao left", "Siopao (Chicken - mild and spicy)", 1],
    ["pumpernickel loaf", "Pumpernickel", 1],
    ["bread pudding", "Bread Pudding w/ Custard", 1],
  ],
  donuts: [
    ["glazed", "Glazed", 9],
    ["dozen glazed", "Glazed", 9, "dozen glazed"],
    ["half dozen glazed", "Glazed", 9, "half dozen glazed"],
    ["what donuts do you have today", "Glazed", 19],
    ["what donuts do you have", "Maple Bacon", 21],
    ["half dozen", "Half-Half dozen (half glazed, half chocolate)", 1, "a half dozen"],
    ["dozen", "Half-Half dozen (half glazed, half chocolate)", 1, "a dozen"],
    ["mapel bacon", "Maple Bacon", 1],
    ["2 dozen assorted donuts", "Maple Bacon", 21, "2 dozen assorted donuts"],
    ["donuts for a hotel", "Maple Bacon", 21, "donuts for a hotel"],
    ["what donuts have nuts", "Chocolate (with Nuts or Coconut)", 3],
    ["half-half dozen", "Half-Half dozen (half glazed, half chocolate)", 1],
    ["chocolate donut", "Chocolate", 6, "About chocolate donuts"],
    ["chocolate sprinkles", "Chocolate (with rainbow sprinkles)", 1, "with rainbow sprinkles"],
    ["ube", "Ube (with Ube Cream or Toasted Coconut)", 1, "today"],
    ["maple bacon", "Maple Bacon", 1, "on Wednesday"],
    ["sunday donuts", "Maple Bacon", 20],
    ["a box of donuts", "Maple Bacon", 21],
    ["apple fritter", "Apple Fritter", 1],
    ["fruity pebbles", "Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)", 1],
  ],
  cakes: [
    ["birthday", "Custom and photo cakes", 1, "birthday"],
    ["birthday cake for 30 people", "Custom and photo cakes", 1, "birthday cake for 30 people"],
    ["cake for 30", "Custom and photo cakes", 30, "For 30 people"],
    ["carrot cake for 30", "Carrot Cake", 1, "For 30 people"],
    ["half sheet", "Custom and photo cakes", 30, "half sheet"],
    ["half sheet cake", "Custom and photo cakes", 30],
    ["sheetcake", "Custom and photo cakes", 30],
    ["half sheet carrot cake", "Carrot Cake", 1, "half sheet carrot cake"],
    ["with ganache", "Ultimate Chocolate Cake with Ganache", 1],
    ["ganache", "Ultimate Chocolate Cake with Ganache", 1],
    ["no ganache", "Ultimate Chocolate Cake (No Ganache)", 1],
    ["can you put a photo on a carrot cake", "Carrot Cake", 2, "can you put a photo on a carrot cake"],
    ["photo cake", "Custom and photo cakes", 1],
    ["cookies for a hotel", "Chocolate Sugar Cookies", 9, "cookies for a hotel"],
    ["carot cake", "Carrot Cake", 1],
    ["does the carrot cake have walnuts", "Carrot Cake", 1, "does the carrot cake have walnuts"],
    ["wedding", "Custom and photo cakes", 1],
    ["baptism", "Custom and photo cakes", 1],
    ["debut", "Custom and photo cakes", 1],
    ["quinceanera", "Custom and photo cakes", 1],
    ["quinceañera", "Custom and photo cakes", 1],
    ["tiered cake", "Custom and photo cakes", 1],
    ["spiderman", "Custom and photo cakes", 1, "spiderman"],
    ["foto cake", "Custom and photo cakes", 1],
    ["unicorn cake", "Custom and photo cakes", 1, "unicorn cake"],
    ["paw patrol birthday cake", "Custom and photo cakes", 1, "paw patrol birthday cake"],
    ["number 7 cake", "Custom and photo cakes", 1, "number 7 cake"],
    ["carrot cake", "Carrot Cake", 1],
    ["carrot birthday cake", "Carrot Cake", 1, "carrot birthday cake"],
    ["carrot cake 8x12", "Carrot Cake", 1, "Size: 8 × 12 in"],
    ["18 x 24 carrot", "Carrot Cake", 1, "Size: 18 × 24 in"],
    ["9 inch ube cheesecake", "Ube Cheesecake", 1, "Size: 9 in round"],
    ["12 by 8 chocolate cake", "Chocolate Chiffon Cake", 7, "Size: 8 × 12 in"],
    ["red velvet", "Velvet Cake", 2],
    ["red velvit", "Velvet Cake", 2],
    ["strawberry cake", "Strawberry Mousse Cake", 3],
    ["chocolate no ganache", "Ultimate Chocolate Cake (No Ganache)", 1, "(No Ganache)"],
    ["haupia", "Haupia Cake", 3],
    ["cheesecake", "Cheesecake", 3, "Menu: Cakes"],
    ["coffee cake", "Tiramisu (Coffee Cake)", 1],
    ["cupcakes", "Cupcakes", 3],
    ["2 dozen cupcakes", "Cupcakes", 3, "2 dozen cupcakes"],
    ["birthday cupcakes", "Cupcakes", 3, "birthday cupcakes"],
    ["custom cupcakes", "Cupcakes", 3, "custom cupcakes"],
    ["cupcakes for my son", "Cupcakes", 3, "for my son"],
    ["jelly roll", "Jelly Rolls", 1],
    ["cookies", "Chocolate Sugar Cookies", 9],
    ["ube crinkles", "Crinkles (Chocolate, Red Velvet, Blue Velvet, Strawberry, Ube)", 1, "ube crinkles"],
    ["apple pie", "Apple Pie", 2],
    ["pecan", "Pecan Pie", 1],
    ["cream puffs", "Cream Puffs", 1],
    ["scones", "Blueberry Scone", 4],
  ],
};

/** Things that aren't sold, or that only the bakery can promise. Nothing is counted; the last column is what may be shown under its own heading. */
const NOT_FOUND = {
  breads: [
    ["5 inch rolls", "French Rolls 4\""], ["halal"], ["halal bread"], ["halaal bread"], ["kosher"], ["kosher bread"], ["keto bread"], ["dairy free rolls"], ["nut free bread"], ["eggless bread"], ["halo halo"], ["five dozen"], ["5 dozen"], ["wonder bread"], ["bake sale"], ["croissant"], ["muffins"], ["banana bread"], ["focaccia"], ["pretzels"], ["naan"], ["pita"], ["tortillas"], ["garlic bread"], ["cheese bread"], ["coffee"], ["spam"], ["egg"],
    ["gluten free bread"], ["no sugar bread"], ["low carb bread"], ["organic bread"], ["seeded bread"], ["sourdough pizza"], ["birthday cake"], ["wholesale"], ["restaurant"], ["bulk"],
    ["sliced sourdough", "Sourdough"], ["hot dogs", "Hot Dog Buns"], ["hamburgers", "Hamburger Buns"], ["brioche", "Challah (Jewish braided bread)"], ["everything bagel", "Bagels (Plain)"], ["siopao pork", "Siopao (Chicken - mild and spicy)"], ["chocolate pan de sal", "Pan de Sal"],
  ],
  donuts: [["halal"], ["halo halo"], ["nut free donuts"], ["donuts without nuts"], ["wholesale"], ["churro", "Twist Donuts (Glazed, Sugar, or Cinnamon Sugar)"], ["vegan donut"], ["sprinkle free chocolate donut", "Chocolate"], ["jelly donut"], ["cronut"], ["donut holes"], ["cake donut"], ["boston cream", "Custard-topped Chocolate"], ["ube friday", "Ube (with Ube Cream or Toasted Coconut)"]],
  cakes: [
    ["lumpia"], ["flan"], ["leche flan"], ["macarons"], ["cannoli"], ["muffin"], ["10 inch cake"], ["16 inch cake"], ["cake for 100 people"], ["nut free cake"], ["nut free carrot cake"], ["carrot cake without nuts"], ["halal cake"], ["kosher cake"], ["halo halo"], ["tres leches"], ["vegan wedding cake", "Custom and photo cakes"], ["halal birthday cake", "Custom and photo cakes"], ["same day cake", "Black Forest Cake"], ["ready made cake", "Black Forest Cake"], ["do you have a cake I can pick up today", "Black Forest Cake"], ["cake I can pick up today", "Black Forest Cake"], ["do you deliver cakes"], ["eggless cake"], ["sugar free cookies"], ["vegan cake"], ["candles"], ["birthday balloons"], ["wedding dress"],
    ["buko pie"], ["bread"], ["ube cake", "Ube Cheesecake"], ["coffee", "Tiramisu (Coffee Cake)"], ["carrot cake no nuts"], ["paw patrol cake", "Custom and photo cakes"],
  ],
};

/** The word is in the recipe, not the name, so it gets its own heading. */
const MADE = [["walnut", "Carrot Cake"], ["what cakes have coconut", "Chocolate Haupia Cake"], ["coconut cake", "Chocolate Haupia Cake"], ["cherry", "Black Forest Cake"], ["mango cake", "Haupia Sunrise Cake"], ["brownies", "Rocky Road Cake"], ["rum cake", "Tiramisu (Coffee Cake)"], ["strawberry cheesecake", "Cheesecake"]];

const POLICY = /deposit,? (?:and|at)|50%|24 hours|rush fee|days ahead|by 2 pm|In the shop:|Goes to/i;

for (const page of ["breads", "donuts", "cakes"]) {
  for (const [query, first, count, carries] of FOUND[page]) {
    test(`${page}: ${query}`, () => {
      const { found } = find(page, query, page === "donuts" ? 6 : undefined);
      assert.equal(names(found)[0], first);
      assert.equal(found.length, count, names(found).join("; "));
      const { text } = sent(page, query);
      if (carries) assert.ok(text.toLowerCase().includes(carries.toLowerCase()), text);
      assert.doesNotMatch(text, POLICY);
      assert.doesNotMatch(text, /kitchen/i);
    });
  }
  for (const [query, close] of NOT_FOUND[page]) {
    test(`${page}, not sold: ${query}`, () => {
      const answer = find(page, query);
      assert.deepEqual([names(answer.found), names(answer.made)], [[], []]);
      assert.equal(names(answer.close)[0], close);
      const { text, to } = sent(page, query);
      assert.ok(text.toLowerCase().includes(query.toLowerCase()), text);
      assert.equal(text.toLowerCase().split(query.toLowerCase()).length, 2, `said twice: ${text}`);
      assert.equal(to, /cake|birthday|wedding|leches/.test(query) ? "cakeorders@crownbakeryguam.com" : "info@crownbakeryguam.com");
    });
  }
}
for (const [query, first] of MADE) {
  test(`cakes, made with it: ${query}`, () => {
    const { found, made } = find("cakes", query);
    assert.deepEqual([found.length, names(made)[0]], [0, first]);
    if (!query.startsWith("what")) assert.ok(sent("cakes", query).text.includes(query));
  });
}

test("a count of people opens the size that serves them", () => {
  const size = (query) => plain(find("cakes", query).serves?.name ?? "none");
  assert.deepEqual(["cake for 8", "cake for 25", "feeds 40", "birthday cake for 60 people", "cake for 100 people"].map(size), ["9 in round", "12 × 16 in", "12 × 16 in", "18 × 24 in", "none"]);
});

test("a kitchen's order is read from a trade word or 5 dozen up", () => {
  const kitchen = (query) => find("breads", query).kitchen;
  assert.deepEqual(["wholesale", "restaurant", "bulk buns", "20 dozen buns", "60 rolls", "five dozen", "5 dozen", "six dozen buns", "a hundred rolls"].map(kitchen), Array(9).fill(true));
  assert.deepEqual(["buns", "2 dozen buns", "50 dinner rolls", "9 grain"].map(kitchen), [false, false, false, false]);
});

test("every item's own name finds it, and its sheet says which one it is", () => {
  const titles = new Map();
  for (const [page, { items }] of Object.entries(pages)) {
    for (const item of items) {
      const { found, close } = find(page, item.full);
      assert.ok([...found, ...close].includes(item), `${page}: ${item.full}`);
      const asked = question({ kind: "item", item }, now);
      const key = message(asked, { question: "", name: "", reply: "" });
      assert.ok(!titles.has(key), `${item.full} and ${titles.get(key)} send the same message`);
      titles.set(key, item.full);
    }
  }
});

const everyItem = Object.entries(pages).flatMap(([page, { items }]) => items.map((item) => [page, item]));

test("every printed name finds its own line first, however it's typed", () => {
  const ways = [(n) => n, (n) => n.toLowerCase(), (n) => n.toUpperCase(), (n) => n.replace(/[()/,"-]/g, " "), (n) => ` ${n} `];
  const missed = [];
  for (const [page, item] of everyItem) {
    for (const way of ways) {
      const { found } = find(page, way(item.full));
      if (found[0] !== item && found[0]?.full !== item.full) missed.push(`${page}: ${way(item.full)} -> ${found[0]?.full}`);
    }
    const { found } = find(page, item.name);
    if (found[0]?.name !== item.name) missed.push(`${page}: ${item.name} -> ${found[0]?.full}`);
  }
  assert.deepEqual(missed, []);
});

test("every name is still found inside a question or an order, and the message keeps the words", () => {
  const missed = [];
  for (const [page, item] of everyItem) {
    if (item === custom) continue;
    for (const query of [`do you have ${item.name}`, `i need ${item.name} please`, `how much is the ${item.name}?`, `${item.name} for my son`]) {
      const { found } = find(page, query);
      if (!found.some(({ name }) => name === item.name)) missed.push(`${page}: ${query} -> ${names(found).slice(0, 3)}`);
      const { text } = picked(page, query, item);
      if (/^(?:do|how)/.test(query)) assert.deepEqual(body(text).slice(-1), [query], text);
      assert.doesNotMatch(text, /[“”]/, text);
    }
  }
  assert.deepEqual(missed, []);
});

test("every cake at every size opens with that size", () => {
  const typed = [["9 inch", "9 in round"], ["8x12", "8 × 12 in"], ["12 by 16", "12 × 16 in"], ['18" x 24"', "18 × 24 in"]];
  for (const item of pages.cakes.items.filter(({ about }) => about)) {
    for (const [size, name] of typed) {
      const { found } = find("cakes", `${size} ${item.name}`);
      assert.ok(found.some((hit) => hit.name === item.name), `${size} ${item.name}`);
      const { asked } = picked("cakes", `${size} ${item.name}`, item);
      assert.deepEqual([plain(asked.size ?? ""), asked.text], [name, ""], `${size} ${item.name}`);
    }
  }
});

test("only the 13 marked breads are ever vegan", () => {
  for (const [page, item] of everyItem) {
    const { found, made, close } = find(page, `vegan ${item.name}`);
    for (const hit of [...found, ...made, ...close]) assert.ok(hit.vegan || hit === custom, `vegan ${item.name} -> ${hit.full}`);
    if (item.vegan) assert.ok(found.includes(item), item.full);
  }
  assert.equal(pages.breads.items.filter(({ vegan }) => vegan).length, 13);
});

test("no diet, religion or allergy word matches or suggests anything their menu doesn't mark", () => {
  const never = ["halal", "kosher", "gluten free", "gluten-free", "glutenfree", "dairy free", "egg free", "sugar free", "no sugar", "keto", "low carb", "diabetic", "organic", "lactose free", "wheat free"];
  for (const word of never) {
    for (const [page, item] of everyItem) {
      if (item === custom) continue;
      const { found, made, close } = find(page, `${word} ${item.name}`);
      assert.deepEqual([...found, ...made, ...close].filter((hit) => hit !== custom).map(({ full }) => full), [], `${word} ${item.name}`);
    }
    for (const page of Object.keys(pages)) {
      const { found, made, close, tell } = find(page, word);
      assert.deepEqual([found.length, made.length, close.length, tell], [0, 0, 0, undefined], `${page}: ${word}`);
      assert.match(message_({ kind: "search", words: word, page }).text, new RegExp(word));
    }
  }
});

test("a nut allergy never leads to anything with nuts in it", () => {
  for (const ask of ["nut free", "no nuts", "without nuts", "nut allergy", "allergic to nuts", "walnut free", "peanut free"]) {
    for (const [page, item] of everyItem) {
      const { found, made, close } = find(page, `${ask} ${item.name}`);
      assert.deepEqual([found, made], [[], []], `${ask} ${item.name}`);
      for (const hit of close) assert.doesNotMatch(`${hit.full} ${hit.about ?? ""}`, /nut|pecan|pistachio/i, `${ask} ${item.name}`);
    }
  }
});

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
test("the day they typed is the only day in the message, for every item and every weekday", () => {
  for (const at of [now, orderClock(new Date("2026-12-26T11:00:00+10:00")), orderClock(new Date("2027-01-12T15:00:00+10:00")), orderClock(new Date("2027-01-12T21:00:00+10:00"))]) {
    for (const [page, item] of everyItem) {
      for (const day of DAYS) {
        for (const query of [`${item.name} for ${day}`, `a dozen ${item.name.toLowerCase()} on ${day.toLowerCase()}`]) {
          const { text } = picked(page, query, item, at);
          const said = DAYS.filter((name) => new RegExp(name).test(text));
          assert.ok(said.includes(day) && said.length === 1, `${query}: ${text}`);
          assert.equal(text.split(day).length, 2, `${query}: ${text}`);
          assert.doesNotMatch(text, /tomorrow|January|December|a box of|I’m looking for/, `${query}: ${text}`);
          if (/dozen/.test(query)) assert.equal(text.match(/dozen/g).length, /dozen/i.test(item.name) ? text.match(/dozen/g).length : 1, text);
        }
      }
    }
  }
});

test("dates the graders typed", () => {
  const saturday = orderClock(new Date("2026-12-26T11:00:00+10:00"));
  const says = (page, query) => body(sent(page, query, saturday).text).at(-1);
  assert.equal(says("donuts", "ube for Thursday"), "I’d like ube for Thursday. Do I need to order ahead?");
  assert.equal(says("donuts", "A dozen maple bacon for Wednesday"), "I’d like a dozen maple bacon for Wednesday. Do I need to order ahead?");
  assert.equal(says("breads", "50 whole wheat hot-dog buns for Friday"), "I’d like 50 whole wheat hot-dog buns for Friday. Are you open on New Year’s Day, and can I order that?");
  assert.equal(says("breads", "Sourdough boule for Sunday"), "I’d like a sourdough boule for Sunday. Is that possible?");
  const sheet = sent("breads", "Sourdough boule for Sunday", saturday).asked;
  assert.ok(sheet.rows.some(([, value]) => plain(value) === "Earliest pickup Monday, December 28"));
  assert.equal(says("donuts", "i want a dozen glazed donuts for tomorrow"), "I’d like a dozen glazed donuts. Do I need to order ahead?");
  assert.equal(sent("donuts", "i want a dozen glazed donuts for tomorrow", saturday).asked.day, "Tomorrow");
});

test("a whole question is the message, once, with nothing added", () => {
  const asked = [
    ["breads", "is your bread sliced"], ["breads", "do you have pan de sal"], ["breads", "can i freeze the bread"], ["cakes", "do you deliver cakes"], ["cakes", "can you put a photo on a carrot cake"],
    ["breads", "is the challah halal?"], ["cakes", "how much is a carrot cake for 30 people"], ["donuts", "is ube available tomorrow"], ["cakes", "do you have a cake I can pick up today"], ["cakes", "what is your most popular cake"],
  ];
  for (const [page, query] of asked) assert.deepEqual(body(message_({ kind: "search", words: query, page }).text), [query]);
  assert.equal(body(sent("breads", "do you have pan de sal").text).at(-1), "do you have pan de sal");
});

test("a list they asked for is answered by the list, so the bread they pick gets its own question", () => {
  const bread = picked("breads", "which bread is vegan", find("breads", "which bread is vegan").found[0]).text;
  assert.deepEqual(body(bread), ["About Whole Wheat", "Do you have this in the shop today? If not, can I order it for pickup on Wednesday, January 13?"]);
});

test("published answers", () => {
  const title = (page, query) => find(page, query).tell?.title;
  assert.equal(title("breads", "no preservatives"), "No added preservatives.");
  assert.equal(title("cakes", "do you deliver cakes"), "Yes, cakes can be delivered.");
  assert.equal(title("breads", "do you deliver"), "Delivery is on their cake menu.");
  assert.equal(title("cakes", "photo cake"), "A photo can go on any cake size.");
  assert.equal(title("breads", "how long does the bread last"), "Use bread within 2 to 3 days.");
  assert.equal(title("breads", "what time do you close"), "Open 6 am to 8 pm, every day.");
  assert.equal(title("cakes", "how much are cupcakes"), "Prices aren’t listed here.");
  assert.deepEqual(["same day cake", "ready made cake", "cake I can pick up today", "carrot cake today"].map((query) => !!find("cakes", query).ready), [true, true, true, true]);
  assert.ok(!find("cakes", "ube cheesecake").ready);
});

test("sizes leave out what doesn't come in them", () => {
  for (const query of ["cake for 30", "12x16 cake", "half sheet", "9 inch cake", "cake for 12 people"]) {
    const { found } = find("cakes", query);
    assert.ok(found.length >= 29, query);
    assert.ok(found.every((item) => item === custom || item.about), `${query}: ${names(found)}`);
  }
  assert.equal(plain(picked("cakes", "carrot cake for 30", find("cakes", "carrot cake for 30").found[0]).asked.size), "12 × 16 in");
  assert.equal(find("cakes", "cupcakes for 30").serves, undefined);
});

const item = (name) => everyItem.find(([, { full }]) => full === name)[1];
const asks = (name, when) => {
  const { asked } = message_({ kind: "item", item: item(name) }, orderClock(new Date(`${when}+10:00`)));
  return { text: plain(asked.text ?? ""), rows: asked.rows.map((row) => plain(row.join(": "))) };
};

test("an open sheet's own question follows the clock across 2 pm and 8 pm", () => {
  assert.match(asks("Pullman White", "2026-12-27T13:59:00").text, /pickup on Monday, December 28\?$/);
  assert.match(asks("Pullman White", "2026-12-27T14:01:00").text, /pickup on Tuesday, December 29\?$/);
  assert.ok(asks("Pullman White", "2026-12-27T13:59:00").rows.includes("If you order now: With a deposit, it’s guaranteed for Monday, December 28"));
  assert.ok(asks("Pullman White", "2026-12-27T20:00:00").rows.includes("If you order tomorrow: By 2 pm with a deposit, it’s guaranteed for Tuesday, December 29"));
  assert.match(asks("French Baguette", "2026-12-27T19:59:00").text, /Tuesday, December 29/);
  assert.match(asks("French Baguette", "2026-12-27T20:00:00").text, /Wednesday, December 30/);
  assert.match(asks("Maple Bacon", "2026-12-27T19:59:00").text, /these today/);
  assert.match(asks("Maple Bacon", "2026-12-27T20:00:00").text, /these on Wednesday/);
});

test("around New Year's Day every cake sheet says to call first in time", () => {
  const warned = (name, day) => asks(name, `2026-12-${day}T11:00:00`).rows.some((row) => /^Call first: .*New Year’s Day/.test(row));
  assert.deepEqual([27, 28, 29, 30, 31].map((day) => warned("Custom and photo cakes", day)), [false, true, true, true, true]);
  assert.deepEqual([28, 29].map((day) => warned("German Chocolate Cake", day)), [false, true]);
  assert.ok(warned("Pullman White", 31));
});

test("a cake form offers delivery, and only cakes do", () => {
  const { asked, text } = picked("cakes", "carrot cake for saturday", item("Carrot Cake"));
  assert.ok(asked.rows.some(([label]) => label === "Delivery"));
  assert.match(text, /^Pickup or delivery: Saturday$/m);
  assert.ok(!asks("Pullman White", "2026-12-27T11:00:00").rows.some((row) => row.startsWith("Delivery")));
});

/** Typed once, cold, with the answer decided beforehand. A name is the first row; a number is how many are found. */
test("sixty more, the way people type them", () => {
  const first = {
    breads: {
      "any pandesal left": "Pan de Sal", "burger buns for 40 people": "Hamburger Buns", "whats the price of pumpernickel": "Pumpernickel", bagles: "Bagels", "cinammon roll": "Cinnamon Raisin Rolls", "is your sourdough real sourdough": "Sourdough",
      "something for hot dogs": "Hot Dog Buns", "dark bread": "Pumpernickel", "ensaimada blueberry": "Ensaymada", "spanish bread": "Spanish Rolls", "2 loaves of texas toast for sunday": "Texas Toast", "hoagie rolls 6 dozen friday": "Hoagies",
      "can i get baguettes tomorrow": "French Baguette", "bread for toast": "Texas Toast", "bread pudding for thanksgiving": "Bread Pudding", "raisin bread": "Raisin Rolls", "bread with no dairy": 0, "gluten-free sandwich bread": 0, "do you slice the bread": 0, "monkey bread": 0,
    },
    donuts: {
      "bacon maple": "Maple Bacon", "2 dozen glazed for monday morning": "Glazed", "donut with nuts on top": "Chocolate", "sprinkle donuts": "Vanilla Glazed", "cereal donut": "Fruity Pebbles", "when is ube": "Ube", "apple friter": "Apple Fritter", "a dozen assorted for the office": "Half-Half dozen",
      "do you have ube donuts on friday": 0, "eggless donuts": 0, "peanut free donuts": 0, "old fashioned": 0, "boston cream donut": 0, "bavarian creme donut": 0,
    },
    cakes: {
      "first birthday cake": "Custom and photo cakes", "strawberry shortcake for 15": "Strawberry Shortcake", "mango pie": "Cheese Pies", "blue velvet": "Crinkles", "what size for 50 people": 30, "pecan pie for thanksgiving": "Pecan Pie", "pumpkin pie nov 25": "Pumpkin Pie", "cake with my dogs picture": "Custom and photo cakes",
      "oatmeal cookies": "Oatmeal Raisin Cookies", "half sheet chocolate mousse": "Chocolate Mousse Cake", "cream puff tray": "Cream Puffs", "black forrest": "Black Forest Cake", "graduation cake for june 5": "Custom and photo cakes", "cupcakes 3 dozen saturday": "Cupcakes", "baby shower cake saturday": "Custom and photo cakes",
      "cake for 150 guests": 0, "dairy free pumpkin pie": 0, "bento cake": 0, flan: 0, "write happy birthday on it": 0, "how long before do i order": 0, "keto brownies": 0, "something without coconut": 0, cassata: 0, "do you take credit cards": 0, "sweet potato pie": 0,
    },
  };
  for (const [page, queries] of Object.entries(first)) {
    for (const [query, want] of Object.entries(queries)) {
      const { found } = find(page, query);
      assert.equal(typeof want === "number" ? found.length : found[0]?.name, want, `${page}: ${query}`);
    }
  }
  assert.deepEqual(["boston cream donut", "bavarian creme donut"].map((query) => names(find("donuts", query).close)), [["Custard-topped Chocolate"], ["Custard-topped Chocolate"]]);
  assert.equal(plain(find("cakes", "what size for 50 people").serves.name), "18 × 24 in");
  assert.equal(plain(find("cakes", "how many people does a 9 inch feed").tell.title), "9 in round serves about 8 to 12.");
  assert.equal(body(sent("donuts", "a dozen assorted for the office").text).at(-1), "I’d like a dozen assorted for the office. Do I need to order ahead?");
  assert.equal(body(sent("donuts", "a dozen for the office").text).at(-1), "I’d like a dozen of these for the office. Do I need to order ahead?");
  assert.match(sent("cakes", "cupcakes 3 dozen saturday").text, /I’d like cupcakes 3 dozen\./);
});
