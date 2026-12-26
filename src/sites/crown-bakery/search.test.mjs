// Run: node --test src/sites/crown-bakery/search.test.mjs
// Each line is a search, what it should answer first, and what the message to the bakery should carry.
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true, include: [] } });
after(() => vite.close());
const load = (file) => vite.ssrLoadModule(`/src/sites/crown-bakery/${file}`);
const { find, reading } = await load("find.ts");
const { question, message } = await load("question.ts");
const { aboutSize } = await load("sizes.ts");
const { orderClock } = await load("order-clock.ts");
const { pages } = await load("menu.ts");

const now = orderClock(new Date("2027-01-12T11:00:00+10:00")); // A Tuesday, before 2.
const plain = (text) => text.replace(/[\u00a0\u2060]/g, (c) => (c === "\u00a0" ? " " : ""));
const names = (list) => list.map((item) => plain(item.full));

/** What the bakery would read if the buyer opened the first answer and sent it as it stands. */
function sent(page, query) {
  const { found, made, close } = find(page, query);
  const { kitchen, serves } = reading(page, query);
  const item = found[0] ?? made[0] ?? close[0];
  const about = serves
    ? { ...aboutSize(serves), typed: query }
    : item && (found.length || made.length)
      ? { kind: "item", item, bulk: kitchen && page === "breads", typed: query }
      : { kind: "search", words: query, page };
  const asked = question(about, now);
  return { to: asked.to ?? "info@crownbakeryguam.com", text: plain(message(asked, { question: asked.text ?? "", size: asked.size, name: "Ana", reply: "671-555-0100" })) };
}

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
    ["100 hamburger buns for friday", "Hamburger Buns", 2, "100 hamburger buns for friday"],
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
    ["vegan", "Whole Wheat", 13, "“vegan”"],
    ["vegan bagel", "Bagels (Plain)", 1, "“vegan bagel”"],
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
    ["half-half dozen", "Half-Half dozen (half glazed, half chocolate)", 1],
    ["chocolate donut", "Chocolate", 6, "About chocolate donuts"],
    ["chocolate sprinkles", "Chocolate (with rainbow sprinkles)", 1, "with rainbow sprinkles"],
    ["ube", "Ube (with Ube Cream or Toasted Coconut)", 1, "today"],
    ["maple bacon", "Maple Bacon", 1, "on Wednesday"],
    ["sunday donuts", "Maple Bacon", 1],
    ["a box of donuts", "Maple Bacon", 21, "a box of donuts"],
    ["apple fritter", "Apple Fritter", 1],
    ["fruity pebbles", "Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)", 1],
  ],
  cakes: [
    ["birthday", "Custom and photo cakes", 1, "birthday"],
    ["birthday cake for 30 people", "Custom and photo cakes", 1, "birthday cake for 30 people"],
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
    ["5 inch rolls"], ["croissant"], ["muffins"], ["banana bread"], ["focaccia"], ["pretzels"], ["naan"], ["pita"], ["tortillas"], ["garlic bread"], ["cheese bread"], ["coffee"], ["spam"], ["egg"],
    ["gluten free bread"], ["no sugar bread"], ["low carb bread"], ["organic bread"], ["seeded bread"], ["sourdough pizza"], ["birthday cake"], ["wholesale"], ["restaurant"], ["bulk"],
    ["sliced sourdough", "Sourdough"], ["hot dogs", "Hot Dog Buns"], ["hamburgers", "Hamburger Buns"], ["brioche", "Challah (Jewish braided bread)"], ["everything bagel", "Bagels (Plain)"], ["siopao pork", "Siopao (Chicken - mild and spicy)"], ["chocolate pan de sal", "Pan de Sal"],
  ],
  donuts: [["churro", "Twist Donuts (Glazed, Sugar, or Cinnamon Sugar)"], ["vegan donut"], ["jelly donut"], ["cronut"], ["donut holes"], ["cake donut"], ["boston cream", "Custard-topped Chocolate"], ["ube friday", "Ube (with Ube Cream or Toasted Coconut)"]],
  cakes: [
    ["lumpia"], ["flan"], ["leche flan"], ["macarons"], ["cannoli"], ["muffin"], ["10 inch cake"], ["16 inch cake"], ["cake for 100 people"], ["nut free cake"], ["eggless cake"], ["sugar free cookies"], ["vegan cake"], ["candles"], ["birthday balloons"], ["wedding dress"],
    ["buko pie"], ["bread"], ["ube cake", "Ube Cheesecake"], ["coffee", "Tiramisu (Coffee Cake)"], ["carrot cake no nuts", "Carrot Cake"], ["paw patrol cake", "Custom and photo cakes"],
  ],
};

/** The word is in the recipe, not the name, so it gets its own heading. */
const MADE = [["walnut", "Carrot Cake"], ["cherry", "Black Forest Cake"], ["mango cake", "Haupia Sunrise Cake"], ["brownies", "Rocky Road Cake"], ["rum cake", "Tiramisu (Coffee Cake)"], ["strawberry cheesecake", "Cheesecake"]];

const POLICY = /deposit,? (?:and|at)|50%|24 hours|rush fee|days ahead|by 2 pm|In the shop:|Goes to/i;

for (const page of ["breads", "donuts", "cakes"]) {
  for (const [query, first, count, carries] of FOUND[page]) {
    test(`${page}: ${query}`, () => {
      const { found } = find(page, query);
      assert.equal(names(found)[0], first);
      assert.equal(found.length, count, names(found).join("; "));
      const { text } = sent(page, query);
      if (carries) assert.ok(text.includes(carries), text);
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
      assert.ok(text.includes(`“${query}”`), text);
      assert.equal(to, /cake|birthday|wedding/.test(query) ? "cakeorders@crownbakeryguam.com" : "info@crownbakeryguam.com");
    });
  }
}
for (const [query, first] of MADE) {
  test(`cakes, made with it: ${query}`, () => {
    const { found, made } = find("cakes", query);
    assert.deepEqual([found.length, names(made)[0]], [0, first]);
    assert.ok(sent("cakes", query).text.includes(query));
  });
}

test("a count of people opens the size that serves them", () => {
  const size = (query) => plain(reading("cakes", query).serves?.name ?? "none");
  assert.deepEqual(["cake for 8", "cake for 25", "feeds 40", "birthday cake for 60 people", "cake for 100 people"].map(size), ["9 in round", "12 × 16 in", "12 × 16 in", "18 × 24 in", "none"]);
});

test("a kitchen's order is read from a trade word or 5 dozen up", () => {
  const kitchen = (query) => reading("breads", query).kitchen;
  assert.deepEqual(["wholesale", "restaurant", "bulk buns", "20 dozen buns", "60 rolls"].map(kitchen), [true, true, true, true, true]);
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
