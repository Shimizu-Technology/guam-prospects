// Run: node --test src/sites/crown-bakery/search.test.mjs
// Every search the graders and we have typed, what it lists, and the message it would send.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { createServer } from "vite";

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true, include: [] } });
after(() => vite.close());
const load = (file) => vite.ssrLoadModule(`/src/sites/crown-bakery/${file}`);
const { find, CANT_TELL } = await load("search.ts");
const { question, message } = await load("question.ts");
const { aboutSize } = await load("sizes.ts");
const { orderClock } = await load("order-clock.ts");
const { conflictLine } = await load("rules.ts");
const { dayIn } = await load("days.ts");
const { pages, custom } = await load("menu.ts");

const now = orderClock(new Date("2027-01-12T11:00:00+10:00")); // A Tuesday, before 2.
const guam = (text) => orderClock(new Date(`${text}+10:00`));
const plain = (text) => text.replace(/\u00a0/g, " ").replace(/\u2060/g, "");
const everyItem = Object.entries(pages).flatMap(([page, { items }]) => items.map((item) => [page, item]));
const item = (name) => everyItem.find(([, { full }]) => plain(full) === name)[1];

/** The sheet for one of the ways in, and the message Preview would show if nothing on it was touched. */
function open(about, at = now) {
  const asked = question(about, at);
  const preview = plain(message(asked, { question: asked.text, day: asked.day, size: asked.size, flavor: asked.flavor, photo: asked.photo, name: "Ana", reply: "671-555-0100" }));
  return { asked, preview, warned: plain(conflictLine({ item: asked.item, size: asked.size, photo: asked.photo, day: asked.when ? dayIn(asked.day ?? "", at)?.day : asked.asked, at }) ?? "") };
}
const picked = (page, typed, it, at = now) => open({ kind: "item", item: it, typed }, at);
const general = (page, typed, at = now) => open({ kind: "search", words: typed, page }, at);
/** The first way in a buyer would take. */
function sent(page, typed, at = now) {
  const [first] = find(page, typed, at).rows;
  return first ? picked(page, typed, first, at) : general(page, typed, at);
}

/** [search, first row, how many are counted]. 0 is a near match, listed under "Closest matches" and never counted. */
const FOUND = {
  breads: [
    ["pan de sal","Pan de Sal",2], ["pandesal","Pan de Sal",2], ["2 dozen pan de sal","Pan de Sal",2], ["pan de sal for saturday","Pan de Sal",2], ["do you have rye today","Rye",2],
    ["rye bread","Rye",2], ["sourdough","Sourdough",3], ["sour doe","Sourdough",3], ["sour doh","Sourdough",3], ["french bread","French Bread 12\"",4], ["12 inch bread","French Bread 12\"",1],
    ["6\" rolls","French Rolls 6\"",1], ["4 in","French Rolls 4\"",1], ["6 rolls","Pan de Sal",15], ["50 dinner rolls","Dinner Rolls (Plain)",2], ["dinner role","Dinner Rolls (Plain)",0],
    ["wheat dinner rolls","Dinner Rolls (Whole Wheat)",1], ["20 dozen buns","Hamburger Buns",5], ["100 hamburger buns for friday","Hamburger Buns",2], ["wholesale rolls","Pan de Sal",15],
    ["burger buns","Hamburger Buns",3], ["hotdog buns","Hot Dog Buns",2], ["9 grain","9-Grain",1], ["whole wheat","Whole Wheat",6], ["white bread","Pullman White",1], ["bagels","Bagels (Plain)",1],
    ["half dozen bagels","Bagels (Plain)",1], ["ciabata","Ciabatta",1], ["baguettes","French Baguette",1], ["cinnamon roll","Cinnamon Raisin Rolls",3], ["cinnabon","Cinnabun w/Cream Cheese Icing",1],
    ["ensaimada","Ensaymada (Plain/Blueberry)",1], ["siopao","Siopao (Chicken - mild and spicy)",1], ["pig in a blanket","Pig in a Blanket",1], ["challa","Challah (Jewish braided bread)",1],
    ["vegan","Whole Wheat",13], ["vegan friendly bread","Whole Wheat",13], ["plant based bread","Whole Wheat",13], ["which bread is vegan","Whole Wheat",13],
    ["what breads are vegan","Whole Wheat",13], ["what breads do you have","Pullman White",41], ["what kind of rolls do you have","Pan de Sal",15], ["what bread is artisan","French Baguette",4],
    ["do you have pan de sal","Pan de Sal",2], ["five dozen hamburger buns","Hamburger Buns",2], ["six dozen hamburger buns","Hamburger Buns",2], ["twenty five dozen hot dog buns","Hot Dog Buns",2],
    ["baget","French Baguette",1], ["hoagies","Hoagies",1], ["pan-de-sal","Pan de Sal",2], ["sourdogh","Sourdough",3], ["12 buns","Hamburger Buns",5], ["12 pack hamburger buns","Hamburger Buns",2],
    ["24 rolls","Pan de Sal",15], ["2 loaves of rye","Rye",2], ["how much is pan de sal","Pan de Sal",2], ["pan de sal, rye and ciabatta","Pan de Sal",5],
    ["bread for french toast","French Bread 12\"",0], ["need dinner rolls by Friday","Dinner Rolls (Plain)",2], ["french rolls 6","French Rolls 6\"",1], ["4\"","French Rolls 4\"",1],
    ["vegan bagel","Bagels (Plain)",1], ["texas toast","Texas Toast",1], ["hoagie rolls for 40 sandwiches","Hoagies",0], ["dinner rolls for 40 people","Dinner Rolls (Plain)",2],
    ["a loaf of rye","Rye",2], ["got any siopao left","Siopao (Chicken - mild and spicy)",1], ["pumpernickel loaf","Pumpernickel",1], ["bread pudding","Bread Pudding w/ Custard",1],
    ["does the rye have wheat in it","Rye",0], ["is the ensaymada made with lard","Ensaymada (Plain/Blueberry)",0], ["vegan dinner rolls","Dinner Rolls (Whole Wheat)",1],
    ["ciabatta by thursday","Ciabatta",1], ["rye for this afternoon","Rye",2], ["can i pick up sourdough at 7 tonight","Sourdough",3], ["bagels for jan 13","Bagels (Plain)",0],
    ["pan de sal every sunday","Pan de Sal",2], ["do u have pan tosta","Pan Tosta",1], ["3 bags of hotdog buns","Hot Dog Buns",2],
    ["coconut bread","Milkbread with Custard (Plain, Coconut, Strawberry, or Blueberry)",1], ["sour dough bowl","Sourdough",0], ["sandwich rolls","Pan de Sal",0], ["sliced bread","Pullman White",0],
    ["siopow","Siopao (Chicken - mild and spicy)",1], ["rye wenesday","Rye",2], ["vegan hamburger bun","Hamburger Buns (Whole Wheat)",1], ["I'd like baguette Friday","French Baguette",1],
    ["pullman white tomorrow","Pullman White",1], ["pan de sal Friday","Pan de Sal",2], ["baguette tomorrow","French Baguette",0], ["5 dozen hamburger buns","Hamburger Buns",2],
    ["12 in","French Bread 12\"",1], ["8 in","French Rolls 4\"",0], ["baguet","French Baguette",1], ["sourdoh","Sourdough",3], ["rye ciabatta bagels","Rye",0], ["5 inch rolls","French Rolls 4\"",0],
    ["hot dogs","Hot Dog Buns",0], ["brioche","Challah (Jewish braided bread)",0], ["everything bagel","Bagels (Plain)",0], ["siopao pork","Siopao (Chicken - mild and spicy)",0],
    ["chocolate pan de sal","Pan de Sal",0], ["do you have milk bread","Milkbread with Custard (Plain, Coconut, Strawberry, or Blueberry)",2],
    ["butter rolls","Butter Rolls (Plain or Whole Wheat)",2], ["birthday buns for friday","Hamburger Buns",0], ["every monday 6 dozen buns","Hamburger Buns",5], ["any pandesal left","Pan de Sal",2],
    ["burger buns for 40 people","Hamburger Buns",3], ["whats the price of pumpernickel","Pumpernickel",1], ["bagles","Bagels (Plain)",1], ["cinammon roll","Cinnamon Raisin Rolls",3],
    ["is your sourdough real sourdough","Sourdough",0], ["something for hot dogs","Hot Dog Buns",0], ["dark bread","Pumpernickel",1], ["ensaimada blueberry","Ensaymada (Plain/Blueberry)",1],
    ["spanish bread","Spanish Rolls",1], ["2 loaves of texas toast for sunday","Texas Toast",1], ["hoagie rolls 6 dozen friday","Hoagies",1], ["can i get baguettes tomorrow","French Baguette",0],
    ["bread for toast","Texas Toast",2], ["bread pudding for thanksgiving","Bread Pudding w/ Custard",1], ["do you slice the bread","Pullman White",41], ["raisin bread","Raisin Rolls",3],
    ["is there egg wash on the challah","Challah (Jewish braided bread)",0], ["whole grain bread","9-Grain",1], ["fresh bread right now","Pullman White",41],
    ["texas toast by 5pm today","Texas Toast",1], ["is the bread baked daily","Pullman White",41], ["ordering for a funeral 200 rolls saturday","Pan de Sal",0],
    ["baguette for next week","French Baguette",1], ["do you have bread on new years","Pullman White",41], ["hot pandesal","Pan de Sal",0], ["garlic rolls","Pan de Sal",0],
    ["order 10 pullman loaves","Pullman White",1], ["what breads can i get today","Pullman White",37], ["are the bagels boiled","Bagels (Plain)",0], ["pulman","Pullman White",1],
    ["brown bread for tues","Whole Wheat",1],
  ],
  donuts: [
    ["glazed","Glazed",9], ["dozen glazed","Glazed",9], ["half dozen glazed","Glazed",9], ["what donuts do you have today","Ube (with Ube Cream or Toasted Coconut)",20],
    ["what donuts do you have","Maple Bacon",21], ["half dozen","Half-Half dozen (half glazed, half chocolate)",1], ["dozen","Half-Half dozen (half glazed, half chocolate)",1],
    ["mapel bacon","Maple Bacon",1], ["2 dozen assorted donuts","Maple Bacon",21], ["donuts for a hotel","Maple Bacon",21], ["what donuts have nuts","Chocolate (with Nuts or Coconut)",3],
    ["half-half dozen","Half-Half dozen (half glazed, half chocolate)",1], ["chocolate donut","Chocolate",6], ["chocolate sprinkles","Chocolate (with rainbow sprinkles)",1],
    ["ube","Ube (with Ube Cream or Toasted Coconut)",1], ["maple bacon","Maple Bacon",1], ["sunday donuts","Maple Bacon",20], ["a box of donuts","Maple Bacon",21],
    ["apple fritter","Apple Fritter",1], ["fruity pebbles","Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)",1], ["ube on wednesday","Ube (with Ube Cream or Toasted Coconut)",0],
    ["maple bacon tomorrow morning","Maple Bacon",1], ["donuts thursday","Ube (with Ube Cream or Toasted Coconut)",20], ["is maple bacon only on weekends","Maple Bacon",1],
    ["sugar donuts for the 14th","Sugar",3], ["chocolate w/ sprinkles","Chocolate (with rainbow sprinkles)",1],
    ["kids like the cereal ones","Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)",0], ["cinnamon twist","Twist Donuts (Glazed, Sugar, or Cinnamon Sugar)",1],
    ["donuts for new year's eve","Glazed",19], ["ube and maple bacon","Ube (with Ube Cream or Toasted Coconut)",2], ["nuts","Chocolate (with Nuts or Coconut)",3],
    ["maple bacon Monday","Maple Bacon",0], ["2 dozen glazed for Saturday","Glazed",9], ["glazd","Glazed",9], ["cruller","Twist Donuts (Glazed, Sugar, or Cinnamon Sugar)",0],
    ["churro","Twist Donuts (Glazed, Sugar, or Cinnamon Sugar)",0], ["boston cream","Custard-topped Chocolate",0], ["ube friday","Ube (with Ube Cream or Toasted Coconut)",0],
    ["do you have ube donuts on friday","Ube (with Ube Cream or Toasted Coconut)",0], ["bacon maple","Maple Bacon",1], ["2 dozen glazed for monday morning","Glazed",9],
    ["donut with nuts on top","Chocolate (with Nuts or Coconut)",3], ["boston cream donut","Custard-topped Chocolate",0], ["sprinkle donuts","Vanilla Glazed (plain or with rainbow sprinkles)",4],
    ["bavarian creme donut","Custard-topped Chocolate",0], ["cereal donut","Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)",2],
    ["when is ube","Ube (with Ube Cream or Toasted Coconut)",1], ["apple friter","Apple Fritter",1], ["a dozen assorted for the office","Half-Half dozen (half glazed, half chocolate)",1],
    ["which donuts are made today","Ube (with Ube Cream or Toasted Coconut)",20], ["ube dozen thursday","Ube (with Ube Cream or Toasted Coconut)",1],
    ["can i get maple bacon on a tuesday","Maple Bacon",0], ["strawberry frosted","Strawberry Glazed (Plain, Sprinkles, or Coconut)",0], ["blueberry donut","Blueberry",2],
    ["glazed donuts 6 am","Glazed",9], ["2 boxes of assorted for monday","Half-Half dozen (half glazed, half chocolate)",1], ["maple bars","Maple (Plain or with Nuts, Sprinkles, or Coconut)",0],
    ["custard","Custard-topped Chocolate",1],
  ],
  cakes: [
    ["birthday","Custom and photo cakes",1], ["birthday cake for 30 people","Custom and photo cakes",1], ["cake for 30","Custom and photo cakes",30], ["carrot cake for 30","Carrot Cake",1],
    ["half sheet","Custom and photo cakes",0], ["half sheet cake","Custom and photo cakes",0], ["sheetcake","Custom and photo cakes",0], ["half sheet carrot cake","Carrot Cake",1],
    ["with ganache","Ultimate Chocolate Cake with Ganache",8], ["ganache","Ultimate Chocolate Cake with Ganache",8], ["no ganache","Ultimate Chocolate Cake (No Ganache)",1],
    ["can you put a photo on a carrot cake","Custom and photo cakes",2], ["photo cake","Custom and photo cakes",1], ["cookies for a hotel","Chocolate Sugar Cookies",9],
    ["carot cake","Carrot Cake",1], ["does the carrot cake have walnuts","Carrot Cake",1], ["wedding","Custom and photo cakes",1], ["baptism","Custom and photo cakes",1],
    ["debut","Custom and photo cakes",1], ["quinceanera","Custom and photo cakes",1], ["quinceañera","Custom and photo cakes",1], ["tiered cake","Custom and photo cakes",9],
    ["spiderman","Custom and photo cakes",1], ["foto cake","Custom and photo cakes",1], ["unicorn cake","Custom and photo cakes",1], ["paw patrol birthday cake","Custom and photo cakes",1],
    ["number 7 cake","Custom and photo cakes",1], ["carrot cake","Carrot Cake",1], ["carrot birthday cake","Carrot Cake",2], ["carrot cake 8x12","Carrot Cake",1], ["18 x 24 carrot","Carrot Cake",1],
    ["9 inch ube cheesecake","Ube Cheesecake",1], ["12 by 8 chocolate cake","Chocolate Chiffon Cake",15], ["red velvet","Velvet Cake",3], ["red velvit","Velvet Cake",3],
    ["strawberry cake","Strawberry Mousse Cake",6], ["chocolate no ganache","Ultimate Chocolate Cake (No Ganache)",1], ["haupia","Haupia Cake",3], ["cheesecake","Cheesecake",3],
    ["coffee cake","Tiramisu (Coffee Cake)",1], ["cupcakes","Cupcakes",3], ["2 dozen cupcakes","Cupcakes",3], ["birthday cupcakes","Cupcakes",4], ["custom cupcakes","Cupcakes",4],
    ["cupcakes for my son","Cupcakes",3], ["jelly roll","Jelly Rolls",1], ["cookies","Chocolate Sugar Cookies",9], ["ube crinkles","Crinkles (Chocolate, Red Velvet, Blue Velvet, Strawberry, Ube)",1],
    ["apple pie","Apple Pie",2], ["pecan","Pecan Pie",1], ["cream puffs","Cream Puffs",1], ["scones","Blueberry Scone",4], ["is there alcohol in the tiramisu","Tiramisu (Coffee Cake)",0],
    ["does the pistachio cake have real pistachios","Pistachio Cake",0], ["almond cake","Custom and photo cakes",0], ["ube cheesecake by saturday","Ube Cheesecake",1],
    ["german chocolate for thursday","German Chocolate Cake",0], ["carrot cake 12x16 tomorrow","Carrot Cake",0], ["chiffon cake today 5pm","Chiffon Cake",16],
    ["wedding cake june 19","Custom and photo cakes",1], ["photo cake for tomorrow","Custom and photo cakes",1], ["guava","Guava Cake",3], ["1/2 sheet cake with mango filling","Chiffon Cake",0],
    ["cake for a party of 25","Custom and photo cakes",30], ["12 cupcakes with paw patrol","Cupcakes",0], ["how much is an 18x24","Custom and photo cakes",30], ["lemon pie","Lemon Meringue Pie",1],
    ["which cakes contain nuts","Rocky Road Cake",9], ["cakes with nuts","Rocky Road Cake",9], ["which pies have nuts","Oreo Peanut Butter Pie",9],
    ["cake for 30 kids and 20 adults","Custom and photo cakes",30], ["cake for 50 adults and 30 kids","Custom and photo cakes",30], ["2 tier","Custom and photo cakes",9],
    ["lemon filling","Chiffon Cake",0], ["chocolate cake no writing","Chocolate Chiffon Cake",15], ["carrot cake for 35 Friday at 3 pm","Carrot Cake",1], ["quarter sheet","Custom and photo cakes",0],
    ["full sheet","Custom and photo cakes",0], ["feeding 35 people","Custom and photo cakes",30], ["Can you print a photo on a 12x16 carrot cake for Friday?","Custom and photo cakes",2],
    ["8x12 carrot cake tomorrow","Carrot Cake",0], ["photo cake today","Custom and photo cakes",1], ["coffee","Tiramisu (Coffee Cake)",2], ["cake for 100","Custom and photo cakes",0],
    ["same day cake","Custom and photo cakes",28], ["german chocolate cake today","German Chocolate Cake",0], ["9 inch ube cheesecake today","Ube Cheesecake",0],
    ["cake for 30 today","Custom and photo cakes",18], ["8x12 cake today","Custom and photo cakes",18], ["cheesecake for 40 tomorrow","Cheesecake",0],
    ["does the haupia cake have nuts","Haupia Cake",0], ["paw patrol cake","Custom and photo cakes",0], ["ube cake","Ube Cheesecake",0], ["10 inch cake","Custom and photo cakes",0],
    ["walnut","Rocky Road Cake",9], ["what cakes have coconut","Chocolate Haupia Cake",5], ["rum cake","Tiramisu (Coffee Cake)",1], ["strawberry cheesecake","Cheesecake",1],
    ["mocha frosting","Chiffon Cake",0], ["can you write happy birthday","Custom and photo cakes",1], ["how far ahead should I order a carrot cake","Carrot Cake",1],
    ["how much is a carrot cake","Carrot Cake",1], ["chocolate chip cookies with nuts","Chocolate Chip Cookies (Plain or with nuts)",1], ["peanut butter cookies","Peanut Butter Cookies",1],
    ["pumpkin pies for thanksgiving","Pumpkin Pie",2], ["cake for easter","Custom and photo cakes",38], ["same day carrot cake","Carrot Cake",1], ["2 tier carrot cake","Carrot Cake",1],
    ["7th birthday cake","Custom and photo cakes",1], ["first birthday cake","Custom and photo cakes",1], ["cake for 150 guests","Custom and photo cakes",0],
    ["blue velvet","Crinkles (Chocolate, Red Velvet, Blue Velvet, Strawberry, Ube)",1], ["strawberry shortcake for 15","Strawberry Shortcake",2],
    ["mango pie","Cheese Pies (Mango, Pumpkin, Strawberry, Blueberry)",1], ["what size for 50 people","Custom and photo cakes",30], ["bento cake","Custom and photo cakes",0],
    ["pecan pie for thanksgiving","Pecan Pie",1], ["pumpkin pie nov 25","Pumpkin Pie",2], ["cake with my dogs picture","Custom and photo cakes",1],
    ["write happy birthday on it","Custom and photo cakes",1], ["oatmeal cookies","Oatmeal Raisin Cookies",1], ["half sheet chocolate mousse","Chocolate Mousse Cake",8],
    ["cream puff tray","Cream Puffs",1], ["black forrest","Black Forest Cake",1], ["graduation cake for june 5","Custom and photo cakes",1], ["cupcakes 3 dozen saturday","Cupcakes",3],
    ["baby shower cake saturday","Custom and photo cakes",1], ["sweet potato pie","Apple Pie",0], ["12 inch round cake","Custom and photo cakes",0], ["3 layer cake","Custom and photo cakes",0],
    ["cake for 15 people tomorrow","Custom and photo cakes",18], ["fresh fruit cake for sunday","Fresh Fruit Cake",1], ["pistachio cake for 60 on jan 20","Pistachio Cake",2],
    ["gender reveal cake","Gender reveal cakes",1], ["can i order a cake today for friday","Custom and photo cakes",38], ["ube cake 9 inch","Ube Cheesecake",0],
    ["mocha cake with strawberry filling","Chiffon Cake",0], ["birthday cake with name","Custom and photo cakes",1], ["cream cheese frosting","Chiffon Cake",0],
    ["chocolate mousse","Chocolate Mousse Cake",8], ["red velvet cupcakes","Velvet Cake",0], ["pie for 8","Apple Pie",16], ["buttercream only","Chiffon Cake",3],
    ["same day photo cake","Custom and photo cakes",1], ["mini cakes","Mini cakes",1], ["sheet cake for 100","Custom and photo cakes",0], ["custard pie sat","Custard Pie",1], ["latiya","Latiya",2],
    ["boston cream pie nuts?","Oreo Peanut Butter Pie",9],
  ],
};

/** An allergy, a diet, something left out or a question about what's in it: the fixed line, and no rows. */
const CANT = {
  breads: [
    "my daughter can't have eggs", "anything safe for a nut allergy", "bread without sugar", "lactose intolerant", "sesame", "vegetarian siopao", "low sodium bread", "which breads have milk?",
    "any nuts?", "do breads contain eggs?", "vegan pan de sal", "are butter rolls vegan", "gluten free vegan", "vegan and gluten free", "no whole wheat", "wheat free", "peanut allergy", "celiac",
    "no pork", "kosher challah", "halal", "egg", "bread with no dairy", "gluten-free sandwich bread", "any bread thats not made with milk", "my kid is celiac which bread is ok", "yeast free",
    "bread w/o eggs", "nut-free bakery", "low gluten",
  ],
  donuts: [
    "are the donuts fried in lard", "egg and dairy free", "maple without the bacon", "diabetic friendly donuts", "allergic to coconut", "no sprinkles please", "do any donuts have pork",
    "halal maple bacon", "nut free chocolate donut", "vegan donut", "donuts without nuts", "eggless donuts", "peanut free donuts", "a dozen donuts w/ no nuts", "any vegan or eggless",
    "are the sprinkles halal", "peanuts on donuts?", "no chocolate",
  ],
  cakes: [
    "my mom is allergic to walnuts", "eggless birthday cake for 20", "chocolate cake with no nuts", "sugarless pie", "cake that is not vegan", "carrot cake but hold the walnuts",
    "coconut allergy wedding cake", "halal birthday cake friday", "which cakes have alcohol", "tiramisu without rum", "not too sweet cake", "egg allergy", "gf cake", "non dairy cake",
    "nut free wedding cake", "Allergic to tree nuts", "Carrot cake no tree nuts", "No tree nuts chocolate", "No added sugar", "no animal products", "peanut allergy", "no whole wheat",
    "dairy free pumpkin pie", "keto brownies", "something without coconut", "do you have dairy free or vegan cake", "cake without egg for my son", "is the frosting made with butter",
    "walnut-free carrot cake", "cake that is less sweet", "rum free tiramisu", "cake with no fondant",
  ],
};

/** Nothing on the menu, so nothing listed. */
const NONE = {
  breads: [
    "wholesale", "halo halo", "five dozen", "wonder bread", "croissant", "garlic bread", "coffee", "spam", "birthday cake", "are you hiring", "monkey bread", "how many slices in a loaf",
    "cheese bread",
  ],
  donuts: [
    "bear claw", "do you sell coffee", "jelly donut", "donut holes", "old fashioned", "plain cake donut", "donut wall for a wedding", "long john", "dozens for a school of 300", "cheapest donut",
  ],
  cakes: [
    "snickerdoodles", "not sure yet", "refund", "cancel my order", "ice cream cake", "lumpia", "flan", "macarons", "candles", "birthday balloons", "wedding dress", "buko pie", "bread", "price list",
    "cassata", "do you take credit cards",
  ],
};

/** The bakery's own published rule, alone. */
const SAID = {
  breads: [
    ["no preservatives","Crown Bakery says its bread has no added preservatives."], ["preservative free","Crown Bakery says its bread has no added preservatives."],
    ["is there any preservatives in the bread","Crown Bakery says its bread has no added preservatives."], ["open on sundays?","The shop is open 6 am to 8 pm daily, including most holidays."],
    ["what time do you open on easter","Sunday, March 28 is Easter Sunday. The shop is open most holidays, so call first."],
    ["can you deliver 20 dozen rolls to our restaurant","The cake menu offers delivery. The bread menu doesn’t mention it."],
    ["do you ship to saipan?","The cake menu offers delivery. The bread menu doesn’t mention it."],
    ["ciabatta deposit","Order by 2 pm, with a deposit, for the next day. The four artisan breads take two days."],
    ["bagel deposit","Order by 2 pm, with a deposit, for the next day. The four artisan breads take two days."],
    ["What is the deposit for a baguette?","Order by 2 pm, with a deposit, for the next day. The four artisan breads take two days."],
    ["Do you deliver bread to Tumon hotels?","The cake menu offers delivery. The bread menu doesn’t mention it."],
    ["how long does the bread last","Use the bread within 2 to 3 days. Keep it cool and dry, or refrigerate or freeze it to keep it longer."],
    ["what time do you close","Open now, until 8 pm. The shop is open 6 am to 8 pm daily, including most holidays."],
    ["where are you","121 Route 10, at the Barrigada Tri-Intersection. Next to Shell/Foody’s, across from 76 Circle K."],
    ["bread without preservatives","Crown Bakery says its bread has no added preservatives."],
  ],
  donuts: [
    ["do you ship to saipan?","The cake menu offers delivery. The donut menu doesn’t mention it."],
  ],
  cakes: [
    ["do you ship to saipan?","Cakes can be delivered for a fee based on distance, with advance notice."],
    ["Do you deliver cakes to Tamuning?","Cakes can be delivered for a fee based on distance, with advance notice."],
    ["cake delivery","Cakes can be delivered for a fee based on distance, with advance notice."],
    ["how long before do i order","Some cakes need 3 or 4 days. Each one says how many. Custom designs, large cakes and photos need notice too."],
  ],
};

const queries = [
  ...Object.entries(FOUND).flatMap(([page, list]) => list.map(([typed]) => [page, typed])),
  ...[CANT, NONE].flatMap((table) => Object.entries(table).flatMap(([page, list]) => list.map((typed) => [page, typed]))),
  ...Object.entries(SAID).flatMap(([page, list]) => list.map(([typed]) => [page, typed])),
];

test("each search lists what it should, and counts only real matches", () => {
  for (const [page, list] of Object.entries(FOUND)) {
    for (const [typed, first, count] of list) {
      const { rows, count: counted, heading } = find(page, typed, now);
      assert.deepEqual([plain(rows[0]?.full ?? ""), counted], [first, count], `${page}: ${typed}`);
      if (count === 0) assert.ok(rows.length > 0 && (heading === `Closest matches for “${typed}”` || heading === CANT_TELL), `${typed}: ${heading}`);
      else assert.ok(heading.startsWith(`${count} match`) || heading === "The menu mentions nuts in" || heading === "Marked vegan-friendly on the menu", `${typed}: ${heading}`);
    }
  }
});

test("an allergy, a diet or a question about what's in it gets one line and nothing else", () => {
  for (const [page, list] of Object.entries(CANT)) for (const typed of list) assert.deepEqual([find(page, typed, now).heading, find(page, typed, now).rows, find(page, typed, now).note, find(page, typed, now).count], [CANT_TELL, [], undefined, 0], typed);
});

test("nothing on the menu, nothing listed", () => {
  for (const [page, list] of Object.entries(NONE)) for (const typed of list) assert.deepEqual([find(page, typed, now).heading, find(page, typed, now).rows], ["We couldn’t match that wording. Ask us.", []], typed);
});

test("a question about the shop gets the bakery's published rule, with Ask under it", () => {
  for (const [page, list] of Object.entries(SAID)) {
    for (const [typed, rule] of list) {
      assert.deepEqual([find(page, typed, now).heading, find(page, typed, now).rows, find(page, typed, now).note], [rule, [], undefined], typed);
      assert.ok(general(page, typed).preview.includes(`\n${typed}\n`), typed);
    }
  }
});

const AVOID = ["nut free", "no nuts", "without nuts", "nut allergy", "allergic to tree nuts", "peanut free", "gluten free", "gluten-free", "gf", "celiac", "wheat free", "dairy free", "non dairy", "lactose free", "no milk", "egg free", "eggless", "no egg", "soy free", "halal", "kosher", "no pork", "pork free", "no bacon", "sugar free", "no added sugar", "keto", "diabetic", "alcohol free", "no rum", "vegan and gluten free"];
test("an allergy or a diet beside any item on the menu never lists one, and never loses a word", () => {
  for (const words of AVOID) {
    for (const [page, it] of everyItem) {
      if (it === custom) continue;
      for (const typed of [`${words} ${it.name}`, `${it.name} ${words}`]) {
        const { heading, rows, count, note } = find(page, typed, now);
        assert.deepEqual([heading, rows, count, note], [CANT_TELL, [], 0, undefined], typed);
        assert.equal(general(page, typed).asked.text, typed);
        assert.ok(picked(page, typed, it).asked.text === typed, typed);
      }
    }
  }
});

test("what they leave out is never on a row they're shown", () => {
  const foods = { coconut: /coconut|haupia/i, pistachio: /pistachio/i, strawberry: /strawberry/i, chocolate: /chocolate/i, bacon: /bacon/i, ube: /\bube\b/i, custard: /custard/i, cinnamon: /cinnamon/i };
  for (const [food, printed] of Object.entries(foods)) for (const page of Object.keys(pages)) for (const typed of [`no ${food}`, `without ${food}`, `something without ${food}`, `${food} free`, `cake no ${food}`]) {
    assert.deepEqual(find(page, typed, now).rows.filter(({ full, about }) => printed.test(`${full} ${about}`)).map(({ full }) => full), [], `${page}: ${typed}`);
  }
});

test("only the 13 marked breads are ever vegan", () => {
  const marked = pages.breads.items.filter(({ vegan }) => vegan);
  assert.equal(marked.length, 13);
  for (const typed of ["vegan", "vegan bread", "Vegan?", "what's vegan", "plant-based", "do you have vegan bread"]) {
    const { heading, rows, count } = find("breads", typed, now);
    assert.deepEqual([heading, rows, count], ["Marked vegan-friendly on the menu", marked, 13], typed);
  }
  for (const [page, it] of everyItem) for (const hit of find(page, `vegan ${it.name}`, now).rows) assert.ok(hit.vegan, `vegan ${it.name}: ${hit.full}`);
  for (const page of ["donuts", "cakes"]) assert.equal(find(page, "vegan", now).heading, CANT_TELL);
});

test("nuts: every item whose printed words name them, or none", () => {
  const named = (page) => pages[page].items.filter(({ full, about = "" }) => /(?<!coco|do)nuts?\b|walnut|pecan|pistachio|almond/i.test(`${full} ${about}`)).map(({ full }) => full);
  assert.deepEqual(named("cakes").map((full) => full.split(" ")[0]).sort(), ["Carrot", "Chocolate", "German", "Oreo", "Peanut", "Pecan", "Pistachio", "Rocky", "Rose"]);
  for (const typed of ["which cakes contain nuts", "cakes with nuts", "what has nuts?", "nuts", "any nuts in the cakes?"]) assert.deepEqual(find("cakes", typed, now).rows.map(({ full }) => full).sort(), named("cakes").sort(), typed);
  for (const typed of ["what donuts have nuts", "nuts"]) assert.deepEqual(find("donuts", typed, now).rows.map(({ full }) => full), named("donuts"), typed);
});

/** Words that hold a sentence together. Nothing else may go missing. */
const SMALL = new Set("a an the some any i we you do does did have got sell carry make bake is are there please thanks hello hi want need like would im id looking order buy get of bread breads donut donuts cake cakes loaf loaves".split(" "));
const words = (text) => plain(text).toLowerCase().replace(/\bw\/\s*/g, "with ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "").replace(/(\d)\s*(?:x|×|by)\s*(\d)/g, "$1 x $2").split(/[^a-z0-9]+/).filter(Boolean).map((word) => word.replace(/s$/, ""));
/** What the message leaves out of what they typed. A misspelled name written right on the item's line counts as there. */
function lost(typed, { asked, preview }, name = "") {
  if (preview.includes(`\nQuestion from the website:\n${typed}\n`)) return [];
  // "9 inch" and "for tomorrow" are in the size and day fields.
  const moved = [...(asked.size ? ["inch"] : []), ...(asked.day && !asked.text ? ["for", "today", "tomorrow"] : [])];
  const there = new Set(words(preview));
  const joined = words(name).join("");
  return words(typed).filter((word) => !there.has(word) && !moved.includes(word) && !joined.includes(word) && !SMALL.has(word) && !SMALL.has(`${word}s`) && !(word.length > 3 && [...words(name), joined].some((part) => part.startsWith(word) || (part[0] === word[0] && Math.abs(part.length - word.length) <= 2 && [...word].filter((letter) => part.includes(letter)).length >= word.length - 1))));
}
const TAILS = ["for 300 people", "without shells", "every week", "by Friday", "and rice", "contain peanuts", "for Monday and Thursday", "half price", "extra crispy", "for saipan", "not too sweet", "3 pm", "1/2 dozen", "$20"];

test("no word they typed is ever lost, from the list or the general Ask, in the draft or in Preview", () => {
  const gone = [];
  let cases = 0;
  const tried = [...queries, ...queries.flatMap(([page, typed], i) => [0, 5, 9].map((n) => [page, `${typed} ${TAILS[(i + n) % TAILS.length]}`])), ...everyItem.flatMap(([page, it]) => TAILS.map((tail) => [page, `${it.name} ${tail}`]))];
  for (const [page, typed] of tried) {
    const found = find(page, typed, now);
    for (const way of [...found.rows.slice(0, 3).map((it) => [picked(page, typed, it), it.name]), [general(page, typed), ""], ...(found.serves ? [[open({ ...aboutSize(found.serves), typed }), ""]] : []), [open({ kind: "supply", typed }), ""]]) {
      cases++;
      const missing = lost(typed, way[0], way[1]);
      if (missing.length > 0) gone.push(`${page}: ${typed} -> ${way[0].preview.split("\n")[0]}: ${missing}`);
    }
  }
  assert.deepEqual(gone, [], `${gone.length} of ${cases}`);
  assert.ok(cases > 5000, String(cases));
});

/** The plain questions a sheet can open with when they only named an item. */
const OURS = /^(?:$|How far ahead should I order, and what would it cost\?$|(?:I’d like a box of these(?: today| on \w+)?\. )?Do I need to order ahead\?$|Can I pick these up (?:today|on \w+)\? Do I need to order ahead\?$|Do you have this in the shop today\? If not, can I order it for pickup on \w+, \w+ \d+\?$|Can I order this for pickup on \w+, \w+ \d+\?$|Do you have this in the shop today\? Or should I order ahead\?$)/;
test("the box holds their text exactly as typed, or a plain question that repeats none of it", () => {
  for (const [page, typed] of queries) {
    for (const it of find(page, typed, now).rows.slice(0, 4)) {
      const { text } = picked(page, typed, it).asked;
      assert.ok(text === typed || OURS.test(plain(text)), `${typed}: ${text}`);
    }
    assert.equal(general(page, typed).asked.text, typed);
    assert.equal(open({ kind: "supply", typed }).asked.text, typed);
  }
  assert.ok(![...queries].some(([page, typed]) => /Can you help with this|I’d like (?!a box)/.test(sent(page, typed).preview)));
});

test("every printed name finds its own line first, and its sheet says which one it is", () => {
  for (const [page, it] of everyItem) {
    for (const typed of [it.full, it.name, plain(it.full).toUpperCase(), `${it.name.toLowerCase()}?`]) {
      const [first] = find(page, typed, now).rows;
      assert.ok(first === it || first?.name === it.name, `${typed}: ${first?.full}`);
    }
    assert.equal(find(page, it.full, now).rows[0], it, it.full);
  }
  const lines = everyItem.map(([, it]) => open({ kind: "item", item: it }).preview.split("\nQuestion")[0]);
  assert.deepEqual(lines.filter((line, i) => lines.indexOf(line) !== i), []);
});

test("an everyday word is never read as a misspelled product", () => {
  // Words the menu does use, or a cake is made for.
  const meant = {
    breads: "dark sweet nine burger black brown roll corn thick".split(" "),
    donuts: "purple boston fill box".split(" "),
    cakes: "company number community team party process image picture personal wedding baby shower chips birthday character design flag special".split(" "),
  };
  const common = readFileSync(new URL("./common-words.txt", import.meta.url), "utf8").split(/\s+/).filter(Boolean);
  assert.ok(common.length > 1300);
  for (const [page, known] of Object.entries(meant)) {
    const wrong = common.filter((word) => {
      const [first] = find(page, word, now).rows;
      return first && !known.includes(word) && !new RegExp(`\\b${word}`, "i").test(`${first.full} ${first.about ?? ""}`);
    });
    assert.deepEqual(wrong, [], page);
  }
});

test("head counts and sizes", () => {
  const size = (typed) => plain(sent("cakes", typed).asked.size ?? "");
  assert.deepEqual(["cake for 30 kids and 20 adults", "30 kids and 20 adults", "20 adults + 30 children"].map(size), Array(3).fill("18 × 24 in"));
  // "30 people, 10 kids" may count the kids twice, so the size stays open.
  assert.deepEqual(["cake for 30 people and 10 kids", "cake for 30 to 40", "cake for 100", "half sheet", "carrot cake 2 tier", "10 inch cake"].map(size), ["", "12 × 16 in", "", "", "", ""]);
  assert.deepEqual(["cake for 10", "12x8 carrot cake", "carrot cake for 35", '18" x 24" mocha', "9 inch"].map(size), ["9 in round", "8 × 12 in", "12 × 16 in", "18 × 24 in", "9 in round"]);
  for (const it of pages.cakes.items.filter(({ about }) => about)) for (const [typed, name] of [["9 inch", "9 in round"], ["8x12", "8 × 12 in"], ["12 by 16", "12 × 16 in"], ['18" x 24"', "18 × 24 in"]]) {
    const { asked } = picked("cakes", `${typed} ${it.name}`, it);
    assert.deepEqual([plain(asked.size ?? ""), asked.text], [name, ""], `${typed} ${it.name}`);
  }
});

test("a photo ticks the photo box, and a cake request goes to the cake address", () => {
  for (const typed of ["photo cake", "Can you print a photo on a 12x16 carrot cake for Friday?", "cake with my dogs picture", "edible image"]) assert.equal(sent("cakes", typed).asked.photo, true, typed);
  const to = (page, typed) => general(page, typed).asked.to.split("@")[0];
  for (const typed of ["half sheet", "2 tier", "tiered", "cake for 40", "nut free wedding cake", "feeding 35 people", "lemon filling", "gf cake", "carrot no nuts"]) assert.equal(to("cakes", typed), "cakeorders", typed);
  assert.deepEqual([to("breads", "birthday cake"), to("breads", "halal"), to("donuts", "nut free"), to("cakes", "refund")], ["cakeorders", "info", "info", "info"]);
});

test("a day that can't work stays as they said it, with the bakery's rule beside it", () => {
  const say = (page, typed, at) => { const { warned, preview } = sent(page, typed, at); return { warned, preview }; };
  const eve = guam("2026-12-31T10:00:00");
  assert.equal(say("cakes", "cheesecake for 40 tomorrow", eve).warned, "Friday, January 1 is New Year’s Day. The shop is open most holidays, so call first.");
  assert.match(say("cakes", "cheesecake for 40 tomorrow", eve).preview, /^Pickup or delivery: Friday, January 1$/m);
  for (const typed of ["german chocolate cake today", "german chocolate tomorrow", "ube cheesecake today", "9 inch ube cheesecake tomorrow"]) assert.match(say("cakes", typed).warned, /needs 3 days, any size, so Friday, January 15 at the earliest\.$/, typed);
  assert.equal(say("donuts", "maple bacon today", guam("2026-12-16T20:01:00")).warned, "The shop has closed for today. The next day for maple bacon is Sunday, December 20.");
  assert.match(say("breads", "baguette tomorrow").warned, /^Artisan breads take two days, so Thursday, January 14 at the earliest\.$/);
  assert.match(say("breads", "pullman white tomorrow", guam("2027-01-12T15:00:00")).warned, /^The cutoff for Wednesday was 2 pm today\./);
  assert.equal(find("donuts", "ube and maple bacon", now).rows.length, 2);
  assert.doesNotMatch(sent("donuts", "ube and maple bacon").preview, /Pickup/);
});

test("a kitchen's order is read from a trade word or 5 dozen up", () => {
  for (const typed of ["wholesale", "restaurant", "20 dozen buns", "five dozen hamburger buns", "bread for my cafe", "100 hamburger buns", "bulk rolls", "every monday 6 dozen buns"]) assert.ok(find("breads", typed, now).regular, typed);
  for (const typed of ["2 dozen buns", "rye", "12 rolls", "9 grain", "12 in", "Jan 15", "bread for 40 people"]) assert.ok(!find("breads", typed, now).regular, typed);
});
