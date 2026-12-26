// Run: node --test src/sites/crown-bakery/search.test.mjs
// Every search the graders and we have typed, what it lists, and the message it would send.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { createServer } from "vite";

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true, include: [] } });
after(() => vite.close());
const load = (file) => vite.ssrLoadModule(`/src/sites/crown-bakery/${file}`);
const { find, CANT_TELL, CLOSEST, NO_MATCH, NOT_GIVEN } = await load("search.ts");
const { question, message, cautions, withoutItem } = await load("question.ts");
const { SIZES, aboutSize } = await load("sizes.ts");
const { orderClock } = await load("order-clock.ts");
const { pages, custom } = await load("menu.ts");

const now = orderClock(new Date("2027-01-12T11:00:00+10:00")); // A Tuesday, before 2.
const guam = (text) => orderClock(new Date(`${text}+10:00`));
const plain = (text) => text.replace(/\u00a0/g, " ").replace(/\u2060/g, "");
const everyItem = Object.entries(pages).flatMap(([page, { items }]) => items.map((item) => [page, item]));
const item = (name) => everyItem.find(([, { full }]) => plain(full) === name)[1];

/** The sheet for one of the ways in, and the message Preview would show if nothing on it was touched. */
function open(about, at = now) {
  const asked = question(about, at);
  return { asked, preview: plain(message(asked, { question: asked.text, name: "Ana", reply: "671-555-0100" })), warned: cautions(about, at, { question: asked.text }).map(plain) };
}
const picked = (page, typed, it, at = now) => open({ kind: "item", item: it, typed }, at);
const general = (page, typed, at = now) => open({ kind: "search", words: typed, page }, at);
/** The first way in a buyer would take. */
function sent(page, typed, at = now) {
  const [first] = find(page, typed, at).rows;
  return first ? picked(page, typed, first, at) : general(page, typed, at);
}

/** [search, first row, how many are counted]. 0 is a near match, listed or a request with more in it than the menu can answer, and never counted. */
const FOUND = {
  breads: [
    ["pan de sal","Pan de Sal",2], ["pandesal","Pan de Sal",2], ["2 dozen pan de sal","Pan de Sal",2], ["pan de sal for saturday","Pan de Sal",2], ["do you have rye today","Rye",2],
    ["rye bread","Rye",2], ["sourdough","Sourdough",3], ["sour doe","Sourdough",3], ["sour doh","Sourdough",3], ["french bread","French Bread 12\"",4], ["12 inch bread","French Bread 12\"",1],
    ["6\" rolls","French Rolls 6\"",1], ["4 in","French Rolls 4\"",1], ["6 rolls","Pan de Sal",15], ["50 dinner rolls","Dinner Rolls (Plain)",2], ["dinner role","Dinner Rolls (Plain)",0],
    ["wheat dinner rolls","Dinner Rolls (Whole Wheat)",1], ["20 dozen buns","Hamburger Buns",5], ["100 hamburger buns for friday","Hamburger Buns",2], ["wholesale rolls","Pan de Sal",0],
    ["burger buns","Hamburger Buns",3], ["hotdog buns","Hot Dog Buns",2], ["9 grain","9-Grain",1], ["whole wheat","Whole Wheat",6], ["white bread","Pullman White",1], ["bagels","Bagels (Plain)",1],
    ["half dozen bagels","Bagels (Plain)",1], ["ciabata","Ciabatta",1], ["baguettes","French Baguette",1], ["cinnamon roll","Cinnamon Raisin Rolls",3], ["cinnabon","Cinnabun w/Cream Cheese Icing",1],
    ["ensaimada","Ensaymada (Plain/Blueberry)",1], ["siopao","Siopao (Chicken - mild and spicy)",1], ["pig in a blanket","Pig in a Blanket",1], ["challa","Challah (Jewish braided bread)",1],
    ["vegan","Whole Wheat",13], ["vegan friendly bread","Whole Wheat",13], ["plant based bread","Whole Wheat",13], ["which bread is vegan","Whole Wheat",13],
    ["what breads are vegan","Whole Wheat",13], ["what breads do you have","Pullman White",41], ["what kind of rolls do you have","Pan de Sal",15], ["what bread is artisan","French Baguette",4],
    ["do you have pan de sal","Pan de Sal",2], ["five dozen hamburger buns","Hamburger Buns",2], ["six dozen hamburger buns","Hamburger Buns",2], ["twenty five dozen hot dog buns","Hot Dog Buns",0],
    ["baget","French Baguette",1], ["hoagies","Hoagies",1], ["pan-de-sal","Pan de Sal",2], ["sourdogh","Sourdough",3], ["12 buns","Hamburger Buns",5], ["12 pack hamburger buns","Hamburger Buns",0],
    ["24 rolls","Pan de Sal",15], ["2 loaves of rye","Rye",2], ["how much is pan de sal","Pan de Sal",0], ["pan de sal, rye and ciabatta","Pan de Sal",5],
    ["bread for french toast","French Bread 12\"",0], ["need dinner rolls by Friday","Dinner Rolls (Plain)",2], ["french rolls 6","French Rolls 6\"",1], ["4\"","French Rolls 4\"",1],
    ["vegan bagel","Bagels (Plain)",1], ["texas toast","Texas Toast",1], ["hoagie rolls for 40 sandwiches","Hoagies",0], ["dinner rolls for 40 people","Dinner Rolls (Plain)",0],
    ["a loaf of rye","Rye",2], ["got any siopao left","Siopao (Chicken - mild and spicy)",0], ["pumpernickel loaf","Pumpernickel",1], ["bread pudding","Bread Pudding w/ Custard",1],
    ["does the rye have wheat in it","Rye",0], ["is the ensaymada made with lard","Ensaymada (Plain/Blueberry)",0], ["vegan dinner rolls","Dinner Rolls (Whole Wheat)",1],
    ["ciabatta by thursday","Ciabatta",1], ["rye for this afternoon","Rye",2], ["can i pick up sourdough at 7 tonight","Sourdough",3], ["bagels for jan 13","Bagels (Plain)",1],
    ["pan de sal every sunday","Pan de Sal",2], ["do u have pan tosta","Pan Tosta",0], ["3 bags of hotdog buns","Hot Dog Buns",0],
    ["coconut bread","Milkbread with Custard (Plain, Coconut, Strawberry, or Blueberry)",1], ["can you deliver 20 dozen rolls to our restaurant","Pan de Sal",0], ["sour dough bowl","Sourdough",0],
    ["sandwich rolls","Pan de Sal",0], ["can u save me 2 loafs of sourdough for wed","Sourdough",0], ["is there any challah on fridays","Challah (Jewish braided bread)",1],
    ["need 8 dozen dinner rolls for a rosary on saturday","Dinner Rolls (Plain)",0], ["ciabatta and baguettes for thursday dinner party","Ciabatta",0],
    ["my grandma wants pan de leche","Pan de Leche",0], ["hawaiian rolls","Pan de Sal",0], ["is the 9 grain vegan friendly","9-Grain",1], ["pumpernickle for reuben sandwiches","Pumpernickel",0],
    ["small buns for sliders 6 dozen","Slider Buns",0], ["spanish roll and turtle roll","Spanish Rolls",2], ["ensaymada blueberry only, 10 pcs, tomorrow morning","Ensaymada (Plain/Blueberry)",0],
    ["baguette in the morning tomorrow","French Baguette",1], ["rolls w/ raisins","Cinnamon Raisin Rolls",3], ["how long will pan de sal stay good","Pan de Sal",0],
    ["we run a food truck and need hoagies weekly","Hoagies",0], ["any siopao for lunch today","Siopao (Chicken - mild and spicy)",0], ["rye, 2 loaves, slice thin please","Rye",0],
    ["buns for 100 hotdogs saturday baseball game","Hot Dog Buns",0], ["sourdough w/out rosemary","Sourdough",0], ["how much notice for bagels","Bagels (Plain)",0],
    ["cinnamon raisin rolls whole wheat","Cinnamon Raisin Rolls (Whole Wheat)",1], ["order 20 french baguettes for a wedding","French Baguette",0], ["ang pandesal ninyo mainit pa","Pan de Sal",0],
    ["rye tomorrow","Rye",2], ["ciabatta tomorrow","Ciabatta",1], ["Do you sell rye?","Rye",2], ["Do you have pan de sal?","Pan de Sal",2], ["pån tosta","Pan Tosta",1],
    ["siopow","Siopao (Chicken - mild and spicy)",1], ["2 dozen pan de sal for tomorrow","Pan de Sal",2], ["vegan rolls","Dinner Rolls (Whole Wheat)",4],
    ["How much deposit for a loaf of rye?","Rye",0], ["how much deposit do i put down for 4 loaves of rye","Rye",0], ["pandesal for tomorrow","Pan de Sal",2],
    ["dinner rolls for 40 people on sunday","Dinner Rolls (Plain)",0], ["ensamada","Ensaymada (Plain/Blueberry)",1], ["pan tosta","Pan Tosta",1], ["hotdog bun","Hot Dog Buns",2],
    ["does pan de sal contain milk or eggs?","Pan de Sal",0], ["pullman-white","Pullman White",1], ["baguet","French Baguette",1], ["pumpernikel","Pumpernickel",1],
    ["cinabun","Cinnabun w/Cream Cheese Icing",1], ["brioche","Challah (Jewish braided bread)",0], ["5 dozen hamburger buns","Hamburger Buns",2],
    ["which breads have milk?","Milkbread with Custard (Plain, Coconut, Strawberry, or Blueberry)",1], ["sliced bread","Pullman White",0], ["rye wenesday","Rye",2],
    ["vegan hamburger bun","Hamburger Buns (Whole Wheat)",1], ["ciabatta deposit","Ciabatta",0], ["bagel deposit","Bagels (Plain)",0], ["What is the deposit for a baguette?","French Baguette",0],
    ["I'd like baguette Friday","French Baguette",1], ["pullman white tomorrow","Pullman White",1], ["pan de sal Friday","Pan de Sal",2], ["baguette tomorrow","French Baguette",1],
    ["12 in","French Bread 12\"",1], ["8 in","French Rolls 4\"",0], ["sourdoh","Sourdough",3], ["rye ciabatta bagels","Rye",0], ["5 inch rolls","French Rolls 4\"",0], ["hot dogs","Hot Dog Buns",0],
    ["everything bagel","Bagels (Plain)",0], ["siopao pork","Siopao (Chicken - mild and spicy)",0], ["chocolate pan de sal","Pan de Sal",0],
    ["do you have milk bread","Milkbread with Custard (Plain, Coconut, Strawberry, or Blueberry)",2], ["butter rolls","Butter Rolls (Plain or Whole Wheat)",2],
    ["birthday buns for friday","Hamburger Buns",0], ["every monday 6 dozen buns","Hamburger Buns",5], ["any pandesal left","Pan de Sal",0], ["burger buns for 40 people","Hamburger Buns",0],
    ["whats the price of pumpernickel","Pumpernickel",0], ["bagles","Bagels (Plain)",1], ["cinammon roll","Cinnamon Raisin Rolls",3], ["is your sourdough real sourdough","Sourdough",0],
    ["something for hot dogs","Hot Dog Buns",0], ["dark bread","Pumpernickel",1], ["ensaimada blueberry","Ensaymada (Plain/Blueberry)",1], ["spanish bread","Spanish Rolls",1],
    ["2 loaves of texas toast for sunday","Texas Toast",1], ["hoagie rolls 6 dozen friday","Hoagies",1], ["can i get baguettes tomorrow","French Baguette",1], ["bread for toast","Texas Toast",2],
    ["bread pudding for thanksgiving","Bread Pudding w/ Custard",1], ["do you slice the bread","Pullman White",0], ["raisin bread","Raisin Rolls",3],
    ["is there egg wash on the challah","Challah (Jewish braided bread)",0], ["whole grain bread","9-Grain",0], ["fresh bread right now","Pullman White",0],
    ["texas toast by 5pm today","Texas Toast",1], ["is the bread baked daily","Pullman White",0], ["ordering for a funeral 200 rolls saturday","Pan de Sal",0],
    ["baguette for next week","French Baguette",1], ["do you have bread on new years","Pullman White",41], ["hot pandesal","Pan de Sal",0], ["garlic rolls","Pan de Sal",0],
    ["order 10 pullman loaves","Pullman White",1], ["what breads can i get today","Pullman White",37], ["are the bagels boiled","Bagels (Plain)",0], ["pulman","Pullman White",1],
    ["brown bread for tues","Whole Wheat",1], ["is your bread sliced","Pullman White",0], ["50 whole wheat hot-dog buns for Friday","Hot Dog Buns (Whole Wheat)",1],
    ["Sourdough boule for Sunday","Sourdough Boule",1], ["sourdough boule for monday","Sourdough Boule",1], ["pork siopao","Siopao (Chicken - mild and spicy)",0],
    ["what breads do you have today","Pullman White",37], ["how much is a loaf of rye","Rye",0], ["rye and croissant","Rye",0], ["sliced sourdough","Sourdough",0], ["warm pan de sal","Pan de Sal",0],
    ["fresh bread","Pullman White",0], ["hamburger bun","Hamburger Buns",2], ["french bread 12\"","French Bread 12\"",1], ["french toast","French Bread 12\"",0],
    ["bread for sandwiches","Pullman White",2], ["sandwich bread","Pullman White",2], ["does the sourdough have milk","Sourdough",0], ["100 pan de sal for tomorrow","Pan de Sal",2],
    ["pan de sal tomorrow","Pan de Sal",2], ["rye today","Rye",2], ["pan de sal every morning","Pan de Sal",2], ["10 dozen pan de sal every monday and thursday","Pan de Sal",2],
    ["i need 20 dozen hamburger buns for my restaurant","Hamburger Buns",0], ["artisan bread","French Baguette",4], ["whole grain","9-Grain",0], ["multigrain","9-Grain",1],
    ["whole wheat bread","Whole Wheat",6], ["bread","Pullman White",41], ["hafa adai do you have ensaymada","Ensaymada (Plain/Blueberry)",1],
    ["ensaymada for new years","Ensaymada (Plain/Blueberry)",1], ["4 inch rolls","French Rolls 4\"",1], ["bagels for sunday morning at 8am","Bagels (Plain)",0],
    ["which breads have raisins","Cinnamon Raisin Rolls",3], ["what bread has cheese","Cinnabun w/Cream Cheese Icing",1], ["which rolls have butter","Butter Rolls (Plain or Whole Wheat)",2],
    ["what breads contain wheat","Whole Wheat",6],
  ],
  donuts: [
    ["glazed","Glazed",9], ["dozen glazed","Glazed",9], ["half dozen glazed","Glazed",9], ["what donuts do you have today","Ube (with Ube Cream or Toasted Coconut)",20],
    ["what donuts do you have","Maple Bacon",21], ["half dozen","Half-Half dozen (half glazed, half chocolate)",1], ["dozen","Half-Half dozen (half glazed, half chocolate)",1],
    ["mapel bacon","Maple Bacon",1], ["2 dozen assorted donuts","Maple Bacon",0], ["donuts for a hotel","Maple Bacon",0], ["what donuts have nuts","Chocolate (with Nuts or Coconut)",3],
    ["half-half dozen","Half-Half dozen (half glazed, half chocolate)",1], ["chocolate donut","Chocolate",6], ["chocolate sprinkles","Chocolate (with rainbow sprinkles)",1],
    ["ube","Ube (with Ube Cream or Toasted Coconut)",1], ["maple bacon","Maple Bacon",1], ["sunday donuts","Maple Bacon",20], ["a box of donuts","Maple Bacon",21],
    ["apple fritter","Apple Fritter",1], ["fruity pebbles","Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)",1], ["ube on wednesday","Ube (with Ube Cream or Toasted Coconut)",1],
    ["maple bacon tomorrow morning","Maple Bacon",1], ["donuts thursday","Ube (with Ube Cream or Toasted Coconut)",20], ["is maple bacon only on weekends","Maple Bacon",0],
    ["sugar donuts for the 14th","Sugar",3], ["chocolate w/ sprinkles","Chocolate (with rainbow sprinkles)",1],
    ["kids like the cereal ones","Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)",0], ["cinnamon twist","Twist Donuts (Glazed, Sugar, or Cinnamon Sugar)",1],
    ["2 dozen ube for a baptism on sunday","Ube (with Ube Cream or Toasted Coconut)",0], ["strawberry with sprinkles pls","Strawberry Glazed (Plain, Sprinkles, or Coconut)",1],
    ["choclate donuts with nuts","Chocolate (with Nuts or Coconut)",1], ["which day do you make maple bacon","Maple Bacon",0],
    ["fruity pebbel donut","Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)",1], ["plain glazed 3 dozen friday 7am","Glazed",3],
    ["do the ube ones have dairy","Ube (with Ube Cream or Toasted Coconut)",0], ["how much for a half-half dozen","Half-Half dozen (half glazed, half chocolate)",0],
    ["apple fritters and twists for 15 coworkers","Apple Fritter",0], ["maple bacon wed","Maple Bacon",1], ["are the donuts fresh in the morning","Maple Bacon",0],
    ["chocolate sprinkle donut","Chocolate (with rainbow sprinkles)",1], ["blueberry donut filled","Blueberry",0], ["ube with coconut thurs","Ube (with Ube Cream or Toasted Coconut)",1],
    ["Do you make ube?","Ube (with Ube Cream or Toasted Coconut)",1], ["ube tomorrow","Ube (with Ube Cream or Toasted Coconut)",1], ["Do you have maple bacon?","Maple Bacon",1],
    ["mapel bakon","Maple Bacon",1], ["maple bakon","Maple Bacon",1], ["half half dozen","Half-Half dozen (half glazed, half chocolate)",1],
    ["which donuts have nuts?","Chocolate (with Nuts or Coconut)",3], ["apple friter","Apple Fritter",1], ["boston cream donut","Custard-topped Chocolate",0],
    ["donuts for new year's eve","Glazed",19], ["ube and maple bacon","Ube (with Ube Cream or Toasted Coconut)",2], ["nuts","Chocolate (with Nuts or Coconut)",3],
    ["maple bacon Monday","Maple Bacon",1], ["2 dozen glazed for Saturday","Glazed",9], ["glazd","Glazed",9], ["cruller","Twist Donuts (Glazed, Sugar, or Cinnamon Sugar)",0],
    ["churro","Twist Donuts (Glazed, Sugar, or Cinnamon Sugar)",0], ["boston cream","Custard-topped Chocolate",0], ["ube friday","Ube (with Ube Cream or Toasted Coconut)",1],
    ["do you have ube donuts on friday","Ube (with Ube Cream or Toasted Coconut)",1], ["bacon maple","Maple Bacon",1], ["2 dozen glazed for monday morning","Glazed",9],
    ["donut with nuts on top","Chocolate (with Nuts or Coconut)",3], ["sprinkle donuts","Vanilla Glazed (plain or with rainbow sprinkles)",4], ["bavarian creme donut","Custard-topped Chocolate",0],
    ["cereal donut","Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)",2], ["when is ube","Ube (with Ube Cream or Toasted Coconut)",0],
    ["a dozen assorted for the office","Half-Half dozen (half glazed, half chocolate)",0], ["which donuts are made today","Ube (with Ube Cream or Toasted Coconut)",0],
    ["plain cake donut","Glazed",0], ["ube dozen thursday","Ube (with Ube Cream or Toasted Coconut)",1], ["can i get maple bacon on a tuesday","Maple Bacon",1],
    ["strawberry frosted","Strawberry Glazed (Plain, Sprinkles, or Coconut)",0], ["blueberry donut","Blueberry",2], ["glazed donuts 6 am","Glazed",0],
    ["2 boxes of assorted for monday","Half-Half dozen (half glazed, half chocolate)",0], ["maple bars","Maple (Plain or with Nuts, Sprinkles, or Coconut)",0],
    ["custard","Custard-topped Chocolate",1], ["ube for Thursday","Ube (with Ube Cream or Toasted Coconut)",1], ["ube on friday","Ube (with Ube Cream or Toasted Coconut)",1],
    ["A dozen maple bacon for Wednesday","Maple Bacon",1], ["i want a dozen glazed donuts for tomorrow","Glazed",9], ["maple bacon monday","Maple Bacon",1],
    ["2 dozen assorted donuts for saturday","Glazed",0], ["a dozen glazed","Glazed",9], ["do you have maple bacon today","Maple Bacon",1],
    ["is ube available tomorrow","Ube (with Ube Cream or Toasted Coconut)",0], ["ube today","Ube (with Ube Cream or Toasted Coconut)",1], ["how much is a dozen donuts","Maple Bacon",0],
    ["half glazed half chocolate","Half-Half dozen (half glazed, half chocolate)",2], ["mixed dozen","Half-Half dozen (half glazed, half chocolate)",0], ["donuts for 20 people","Maple Bacon",0],
    ["whats the donut today","Ube (with Ube Cream or Toasted Coconut)",0], ["bacon","Maple Bacon",1], ["blueberry","Blueberry",2], ["cinnamon","Cinnamon Sugar",3], ["fritters","Apple Fritter",1],
    ["apple fritter for thursday","Apple Fritter",1], ["which donuts have coconut","Ube (with Ube Cream or Toasted Coconut)",5],
    ["what donuts have sprinkles","Vanilla Glazed (plain or with rainbow sprinkles)",4], ["which donuts have bacon","Maple Bacon",1],
    ["what donuts have nuts for sunday","Chocolate (with Nuts or Coconut)",3], ["which ones have ube","Ube (with Ube Cream or Toasted Coconut)",1],
  ],
  cakes: [
    ["birthday","Custom and photo cakes",1], ["birthday cake for 30 people","Custom and photo cakes",1], ["cake for 30","Custom and photo cakes",30], ["carrot cake for 30","Carrot Cake",1],
    ["half sheet","Custom and photo cakes",0], ["half sheet cake","Custom and photo cakes",0], ["sheetcake","Custom and photo cakes",0], ["half sheet carrot cake","Carrot Cake",1],
    ["with ganache","Ultimate Chocolate Cake with Ganache",8], ["ganache","Ultimate Chocolate Cake with Ganache",8], ["no ganache","Ultimate Chocolate Cake (No Ganache)",1],
    ["can you put a photo on a carrot cake","Custom and photo cakes",0], ["photo cake","Custom and photo cakes",1], ["cookies for a hotel","Chocolate Sugar Cookies",0],
    ["carot cake","Carrot Cake",1], ["does the carrot cake have walnuts","Carrot Cake",1], ["wedding","Custom and photo cakes",1], ["baptism","Custom and photo cakes",1],
    ["debut","Custom and photo cakes",1], ["quinceanera","Custom and photo cakes",1], ["quinceañera","Custom and photo cakes",1], ["tiered cake","Custom and photo cakes",9],
    ["spiderman","Custom and photo cakes",1], ["foto cake","Custom and photo cakes",1], ["unicorn cake","Custom and photo cakes",1], ["paw patrol birthday cake","Custom and photo cakes",0],
    ["number 7 cake","Custom and photo cakes",1], ["carrot cake","Carrot Cake",1], ["carrot birthday cake","Carrot Cake",2], ["carrot cake 8x12","Carrot Cake",1], ["18 x 24 carrot","Carrot Cake",1],
    ["9 inch ube cheesecake","Ube Cheesecake",1], ["12 by 8 chocolate cake","Chocolate Chiffon Cake",15], ["red velvet","Velvet Cake",3], ["red velvit","Velvet Cake",3],
    ["strawberry cake","Strawberry Mousse Cake",6], ["chocolate no ganache","Ultimate Chocolate Cake (No Ganache)",1], ["haupia","Haupia Cake",3], ["cheesecake","Cheesecake",3],
    ["coffee cake","Tiramisu (Coffee Cake)",1], ["cupcakes","Cupcakes",3], ["2 dozen cupcakes","Cupcakes",3], ["birthday cupcakes","Cupcakes",4], ["custom cupcakes","Cupcakes",4],
    ["cupcakes for my son","Cupcakes",0], ["jelly roll","Jelly Rolls",1], ["cookies","Chocolate Sugar Cookies",9], ["ube crinkles","Crinkles (Chocolate, Red Velvet, Blue Velvet, Strawberry, Ube)",1],
    ["apple pie","Apple Pie",2], ["pecan","Pecan Pie",1], ["cream puffs","Cream Puffs",1], ["scones","Blueberry Scone",4], ["is there alcohol in the tiramisu","Tiramisu (Coffee Cake)",0],
    ["does the pistachio cake have real pistachios","Pistachio Cake",1], ["almond cake","Custom and photo cakes",0], ["ube cheesecake by saturday","Ube Cheesecake",1],
    ["german chocolate for thursday","German Chocolate Cake",1], ["carrot cake 12x16 tomorrow","Carrot Cake",1], ["chiffon cake today 5pm","Chiffon Cake",16],
    ["wedding cake june 19","Custom and photo cakes",1], ["photo cake for tomorrow","Custom and photo cakes",1], ["guava","Guava Cake",3], ["1/2 sheet cake with mango filling","Chiffon Cake",0],
    ["cake for a party of 25","Custom and photo cakes",30], ["12 cupcakes with paw patrol","Cupcakes",0], ["how much is an 18x24","Custom and photo cakes",0], ["lemon pie","Lemon Meringue Pie",1],
    ["tiramisu for my husband's 50th this friday","Tiramisu (Coffee Cake)",0], ["12x16 german chocolate, happy retirement joe, thursday 10am","German Chocolate Cake",0],
    ["do you have a cake for 6 people","Custom and photo cakes",30], ["graduation cake for 60 with school logo","Custom and photo cakes",0],
    ["can i pick the filling for the chiffon cake","Chiffon Cake",0], ["rose garden for mother's day","Rose Garden Cake",0], ["latiya 9 inch for tonight","Latiya",1],
    ["sponge cake 8x12 friday","Sponge Cake",3], ["pumpkin pie x2 for thanksgiving","Pumpkin Pie",0], ["mini cakes or cake pops for 30 kids","Mini cakes",2],
    ["black forrest cake","Black Forest Cake",1], ["oreo cake with no cookies on top","Oreo Cake",0], ["can you ship a cake to saipan for my moms birthday","Custom and photo cakes",0],
    ["mango cheesecake 12 by 16","Cheesecake",1], ["blue velvet crinkles 4 dozen","Crinkles (Chocolate, Red Velvet, Blue Velvet, Strawberry, Ube)",1],
    ["cake for 18 people and 5 kids","Custom and photo cakes",30], ["cake for 3 adults and 4 kids","Custom and photo cakes",30], ["custom cake shaped like a truck","Custom and photo cakes",0],
    ["strawberry shortcake for my nana's 80th on the 30th","Strawberry Shortcake",0], ["do i need to order cream puffs ahead","Cream Puffs",0],
    ["photo cake 12x16 for wednesday","Custom and photo cakes",1], ["guam flag cake","Custom and photo cakes",0], ["2 tier chiffon cake for 80 guests, sept 12","Custom and photo cakes",17],
    ["velvet cake for my grandpa's 90th tomorrow delivered to Yigo","Velvet Cake",0], ["ultimate chocolate no ganache 8x12","Ultimate Chocolate Cake (No Ganache)",1],
    ["cupcakes with frozen theme for 25 kids","Cupcakes",0], ["mocha mousse for 30","Mocha Mousse Cake",1], ["pecan pie and pumpkin pie for thursday","Pecan Pie",3],
    ["cheap birthday cake","Custom and photo cakes",0], ["is the cheesecake baked or no bake","Cheesecake",0], ["cake for 50 or 60 pax","Custom and photo cakes",30],
    ["what cake is best for a wedding","Custom and photo cakes",0], ["shortbread cookies 5 dozen","Shortbread Cookies",1], ["deposit for an eclair tray","Eclairs",0],
    ["sheet cake 40 people blue frosting graduation saturday","Custom and photo cakes",0], ["German chocolate cake tomorrow for 30","German Chocolate Cake",1],
    ["Oreo cake for 12 kids and 12 parents tomorrow","Oreo Cake",1], ["carrot cake monday","Carrot Cake",1], ["Can you do a photo cake by tomorrow morning?","Custom and photo cakes",1],
    ["Do I need a deposit for cupcakes?","Cupcakes",0], ["Do you make carrot cake?","Carrot Cake",1], ["latija","Latiya",2], ["latiya","Latiya",2], ["latiya kafe","Latiya Kafe",1],
    ["haupia sunrize","Haupia Sunrise Cake",1], ["haupia sunrise","Haupia Sunrise Cake",1], ["8 x 12 cheesecake for Tuesday","Cheesecake",2],
    ["cake for 12 kids and 15 adults","Custom and photo cakes",30], ["cake for 95 people","Custom and photo cakes",0], ["tree nuts","Rocky Road Cake",9], ["cheescake","Cheesecake",3],
    ["germen choclate","German Chocolate Cake",1], ["cake for 20 adults and 15 kids","Custom and photo cakes",30], ["chocolate cake with guava filling for 10","Chocolate Chiffon Cake",0],
    ["cake for 20 adults and 15 kids, chocolate and guava, jan 9 pickup 3pm","Chocolate Chiffon Cake",0], ["red velvet 8x12 for my mom's 70th on monday says Happy Birthday Nana","Velvet Cake",0],
    ["velvet cake 8x12 for my mom's 70th on monday","Velvet Cake",0], ["guava cake for my sister's 40th tomorrow","Guava Cake",0],
    ["quinceanera cake with purple flowers march 6","Custom and photo cakes",0], ["wedding cake with sugar flowers","Custom and photo cakes",0], ["cupcakes 3 dozen baby shower pink","Cupcakes",0],
    ["chocolate cake for 45 people this saturday, deliver to Dededo","Chocolate Chiffon Cake",0], ["ube cheescake for tomorrow","Ube Cheesecake",1], ["cheesecake 8x12 for Thursday","Cheesecake",2],
    ["carrot cake 8x12 for Saturday, 3 layers please, how much?","Carrot Cake",0], ["cheesecake for Sunday with mango topping","Cheesecake",0],
    ["german chocolate cake for Friday with happy birthday Mom in gold","German Chocolate Cake",0], ["german chocolate cake for tomorrow","German Chocolate Cake",1],
    ["german chocolate cake for tomorrow with happy birthday Mom","German Chocolate Cake",0], ["chessecake","Cheesecake",3], ["does tiramisu have alcohol?","Tiramisu (Coffee Cake)",0],
    ["which cakes contain nuts","Rocky Road Cake",9], ["tiramizu","Tiramisu (Coffee Cake)",1], ["haupia cake for 25 people on Saturday delivered to Tumon","Haupia Cake",0],
    ["cake for 10 or 20 people","Custom and photo cakes",30], ["2 cakes for 15 people","Custom and photo cakes",30], ["chocolate cake","Chocolate Chiffon Cake",15],
    ["cake for 24 people","Custom and photo cakes",30], ["cake for 40 for my dad's 60th","Custom and photo cakes",0], ["cakes with nuts","Rocky Road Cake",9],
    ["which pies have nuts","Oreo Peanut Butter Pie",9], ["cake for 30 kids and 20 adults","Custom and photo cakes",30], ["cake for 50 adults and 30 kids","Custom and photo cakes",30],
    ["2 tier","Custom and photo cakes",9], ["lemon filling","Chiffon Cake",0], ["chocolate cake no writing","Chocolate Chiffon Cake",0], ["carrot cake for 35 Friday at 3 pm","Carrot Cake",1],
    ["quarter sheet","Custom and photo cakes",0], ["full sheet","Custom and photo cakes",0], ["feeding 35 people","Custom and photo cakes",30],
    ["Can you print a photo on a 12x16 carrot cake for Friday?","Custom and photo cakes",2], ["8x12 carrot cake tomorrow","Carrot Cake",1], ["photo cake today","Custom and photo cakes",1],
    ["coffee","Tiramisu (Coffee Cake)",2], ["cake for 100","Custom and photo cakes",0], ["same day cake","Custom and photo cakes",0], ["german chocolate cake today","German Chocolate Cake",1],
    ["9 inch ube cheesecake today","Ube Cheesecake",1], ["cake for 30 today","Custom and photo cakes",18], ["8x12 cake today","Custom and photo cakes",18],
    ["cheesecake for 40 tomorrow","Cheesecake",2], ["does the haupia cake have nuts","Haupia Cake",0], ["paw patrol cake","Custom and photo cakes",0], ["ube cake","Ube Cheesecake",0],
    ["10 inch cake","Custom and photo cakes",0], ["walnut","Rocky Road Cake",9], ["what cakes have coconut","Chocolate Haupia Cake",6], ["rum cake","Tiramisu (Coffee Cake)",1],
    ["strawberry cheesecake","Cheesecake",1], ["mocha frosting","Chiffon Cake",0], ["can you write happy birthday","Custom and photo cakes",0],
    ["how far ahead should I order a carrot cake","Carrot Cake",0], ["how much is a carrot cake","Carrot Cake",0],
    ["chocolate chip cookies with nuts","Chocolate Chip Cookies (Plain or with nuts)",1], ["peanut butter cookies","Peanut Butter Cookies",1], ["pumpkin pies for thanksgiving","Pumpkin Pie",2],
    ["cake for easter","Custom and photo cakes",38], ["same day carrot cake","Carrot Cake",0], ["2 tier carrot cake","Carrot Cake",1], ["7th birthday cake","Custom and photo cakes",0],
    ["first birthday cake","Custom and photo cakes",0], ["cake for 150 guests","Custom and photo cakes",0], ["blue velvet","Crinkles (Chocolate, Red Velvet, Blue Velvet, Strawberry, Ube)",1],
    ["strawberry shortcake for 15","Strawberry Shortcake",2], ["mango pie","Cheese Pies (Mango, Pumpkin, Strawberry, Blueberry)",1], ["what size for 50 people","Custom and photo cakes",0],
    ["bento cake","Custom and photo cakes",0], ["pecan pie for thanksgiving","Pecan Pie",1], ["pumpkin pie nov 25","Pumpkin Pie",2], ["cake with my dogs picture","Custom and photo cakes",0],
    ["write happy birthday on it","Custom and photo cakes",0], ["oatmeal cookies","Oatmeal Raisin Cookies",1], ["half sheet chocolate mousse","Chocolate Mousse Cake",8],
    ["cream puff tray","Cream Puffs",0], ["black forrest","Black Forest Cake",1], ["graduation cake for june 5","Custom and photo cakes",1], ["cupcakes 3 dozen saturday","Cupcakes",3],
    ["baby shower cake saturday","Custom and photo cakes",1], ["sweet potato pie","Apple Pie",0], ["12 inch round cake","Custom and photo cakes",0], ["3 layer cake","Custom and photo cakes",0],
    ["cake for 15 people tomorrow","Custom and photo cakes",18], ["fresh fruit cake for sunday","Fresh Fruit Cake",1], ["pistachio cake for 60 on jan 20","Pistachio Cake",2],
    ["gender reveal cake","Gender reveal cakes",1], ["can i order a cake today for friday","Custom and photo cakes",38], ["ube cake 9 inch","Ube Cheesecake",0],
    ["mocha cake with strawberry filling","Mocha Mousse Cake",0], ["birthday cake with name","Custom and photo cakes",0], ["cream cheese frosting","Chiffon Cake",0],
    ["chocolate mousse","Chocolate Mousse Cake",8], ["red velvet cupcakes","Velvet Cake",0], ["pie for 8","Apple Pie",16], ["buttercream only","Chiffon Cake",0],
    ["same day photo cake","Custom and photo cakes",0], ["mini cakes","Mini cakes",1], ["sheet cake for 100","Custom and photo cakes",0], ["custard pie sat","Custard Pie",1],
    ["boston cream pie nuts?","Oreo Peanut Butter Pie",9], ["ready made cake","Custom and photo cakes",0], ["do you have a cake I can pick up today","Custom and photo cakes",26],
    ["cake I can pick up today","Custom and photo cakes",26], ["i need a birthday cake for 30 people","Custom and photo cakes",1], ["12x16 carrot cake","Carrot Cake",1],
    ["birthday cake for saturday","Custom and photo cakes",1], ["birthday cake for my mom's 60th","Custom and photo cakes",0], ["9x13 cake","Custom and photo cakes",0],
    ["cake with raspberry filling","Chiffon Cake",0], ["red velvet cake for 50 people on sunday","Velvet Cake",2], ["cake for 20-25 people","Custom and photo cakes",30],
    ["party of 15","Custom and photo cakes",30], ["do you do wedding cakes","Custom and photo cakes",1], ["can you make a cake for tomorrow","Custom and photo cakes",26],
    ["does the rocky road have nuts","Rocky Road Cake",1], ["pie for thanksgiving","Apple Pie",16], ["pumpkin pie","Pumpkin Pie",2], ["pumpkin pies for christmas","Pumpkin Pie",2],
    ["how much is a 12x16 cake","Custom and photo cakes",0], ["can you write happy birthday on a cake","Custom and photo cakes",0],
    ["how many days ahead for a wedding cake","Custom and photo cakes",0], ["cake slices","Custom and photo cakes",0], ["cupcakes for 30","Cupcakes",3],
    ["2 dozen cupcakes for saturday","Cupcakes",3], ["chocolate chip cookies","Chocolate Chip Cookies (Plain or with nuts)",1],
    ["3 dozen crinkles","Crinkles (Chocolate, Red Velvet, Blue Velvet, Strawberry, Ube)",1], ["costco cake","Custom and photo cakes",0], ["baby shower cake","Custom and photo cakes",1],
    ["gender reveal","Gender reveal cakes",1], ["cake pops","Cake pops",1], ["number cake","Custom and photo cakes",1], ["edible image","Custom and photo cakes",1],
    ["can you print a photo","Custom and photo cakes",1], ["chocolate cake for today","Chocolate Chiffon Cake",15], ["ube cheesecake today","Ube Cheesecake",1],
    ["mango cake","Haupia Sunrise Cake",2], ["cake for christmas","Custom and photo cakes",38], ["my daughter is turning 7 can you make a mermaid cake","Custom and photo cakes",0],
    ["hello kitty cake","Custom and photo cakes",0], ["what pies do you have","Apple Pie",16], ["what flavors of cake do you have","Custom and photo cakes",0],
    ["do you have cheesecake","Cheesecake",3], ["blueberry cheesecake","Cheesecake",1], ["small cake","Custom and photo cakes",0], ["big cake","Custom and photo cakes",0],
    ["chocolate cake and vanilla cake","Black Forest Cake",5], ["frosting","Chiffon Cake",0], ["fondant cake","Custom and photo cakes",0], ["three tier wedding cake","Custom and photo cakes",1],
    ["latiya for 20","Latiya",1], ["eclairs","Eclairs",1], ["18x24 chocolate chiffon","Chocolate Chiffon Cake",10], ["cake for 200","Custom and photo cakes",0], ["what is haupia","Haupia Cake",3],
    ["cake that feeds 12","Custom and photo cakes",0], ["big chocolate cake","Chocolate Chiffon Cake",0], ["carrot cake and cupcakes","Carrot Cake",4], ["9x13 carrot cake","Carrot Cake",1],
    ["mini cake","Mini cakes",1], ["round cake","Black Forest Cake",29], ["what is in the rocky road cake","Rocky Road Cake",1], ["which cakes have coconut?","Chocolate Haupia Cake",6],
    ["do any cakes have mango","Haupia Sunrise Cake",3], ["which cakes contain cherries","Black Forest Cake",2], ["what has guava","Guava Cake",3], ["which cakes have cream cheese","Carrot Cake",4],
    ["what cakes have chocolate","Black Forest Cake",20], ["which cakes have ganache","Black Forest Cake",8], ["what cookies have peanut butter","Peanut Butter Cookies",2],
    ["which cakes have butter","Chiffon Cake",4], ["which cakes have coconut or walnuts","Chocolate Haupia Cake",13], ["which cakes have almonds","Rocky Road Cake",9],
    ["any nuts?","Rocky Road Cake",9], ["is there coconut in the haupia cake","Haupia Cake",1], ["does the haupia cake have coconut","Haupia Cake",1],
    ["does anything contain coconut","Chocolate Haupia Cake",6], ["what cakes have coconut for saturday","Chocolate Haupia Cake",6],
    ["what cakes have coconut for 30 people tomorrow","Chocolate Haupia Cake",6], ["cakes with coconut","Chocolate Haupia Cake",5], ["coconut","Coconut Cream Pie",6],
    ["what cakes have guava filling","Chiffon Cake",0], ["what do you have for a birthday","Custom and photo cakes",1], ["what cakes have you got today","Custom and photo cakes",26],
    ["which cakes have 3 layers","Custom and photo cakes",0], ["cheese","Carrot Cake",8], ["which pies have pumpkin","Pumpkin Pie",3], ["what has coffee in it","Tiramisu (Coffee Cake)",1],
    ["which cakes are made with carrots","Carrot Cake",1],
  ],
};

/** An allergy, a diet, something left out or a question about what's in it: the fixed line, and no rows. */
const CANT = {
  breads: [
    "my daughter can't have eggs", "anything safe for a nut allergy", "bread without sugar", "lactose intolerant", "sesame", "vegetarian siopao", "low sodium bread",
    "can someone with celiac eat the rye", "gluten-free sourdough", "no sesame on challah", "gluten free", "dairy free", "egg free", "any nuts?", "do breads contain eggs?", "vegan pan de sal",
    "are butter rolls vegan", "gluten free vegan", "vegan and gluten free", "no whole wheat", "wheat free", "peanut allergy", "celiac", "no pork", "kosher challah", "halal", "egg",
    "bread with no dairy", "gluten-free sandwich bread", "any bread thats not made with milk", "my kid is celiac which bread is ok", "yeast free", "bread w/o eggs", "nut-free bakery", "low gluten",
    "halal bread", "gluten free bread", "gluten-free", "dairy free rolls", "eggless bread", "keto bread", "is the challah kosher", "im allergic to nuts what bread is safe", "does anything have eggs",
    "which breads have milk or eggs",
  ],
  donuts: [
    "are the donuts fried in lard", "egg and dairy free", "maple without the bacon", "diabetic friendly donuts", "allergic to coconut", "no sprinkles please",
    "donuts no nuts please, my son is allergic", "something without coconut", "vegan doughnuts", "vegan donuts", "peanut allergy", "do any donuts have pork", "halal maple bacon",
    "nut free chocolate donut", "vegan donut", "donuts without nuts", "eggless donuts", "peanut free donuts", "a dozen donuts w/ no nuts", "any vegan or eggless", "are the sprinkles halal",
    "peanuts on donuts?", "no chocolate", "nut free donuts", "chocolate donut no sprinkles", "gluten free", "what donuts have dairy",
  ],
  cakes: [
    "my mom is allergic to walnuts", "eggless birthday cake for 20", "chocolate cake with no nuts", "sugarless pie", "cake that is not vegan", "carrot cake but hold the walnuts",
    "coconut allergy wedding cake", "halal birthday cake friday", "egg-free birthday cake", "black forest without cherries", "egg allergy", "nut free", "sugar free", "vegan cake",
    "carrot cake without walnuts", "which cakes have alcohol", "tiramisu without rum", "not too sweet cake", "gf cake", "non dairy cake", "nut free wedding cake", "Allergic to tree nuts",
    "Carrot cake no tree nuts", "No tree nuts chocolate", "No added sugar", "no animal products", "peanut allergy", "no whole wheat", "dairy free pumpkin pie", "keto brownies",
    "something without coconut", "do you have dairy free or vegan cake", "cake without egg for my son", "is the frosting made with butter", "walnut-free carrot cake", "cake that is less sweet",
    "rum free tiramisu", "cake with no fondant", "halal cake", "vegan wedding cake", "nut free carrot cake", "gluten free birthday cake", "sugar free cheesecake", "carrot cake no nuts", "vegan",
    "what cakes are nut free", "do you have any cakes without coconut", "what cakes have pineapple", "which cakes have no coconut", "what cakes don't have coconut",
    "coconut allergy, what cakes have coconut", "allergic to coconut", "no coconut", "cakes without coconut",
  ],
};

/** Nothing on the menu, so nothing listed. */
const NONE = {
  breads: [
    "do you guys take card", "oatmeal bread", "truffle focaccia", "titiyas", "naan", "halo halo", "wonder bread", "croissant", "garlic bread", "coffee", "spam", "birthday cake", "are you hiring",
    "monkey bread", "how many slices in a loaf", "cheese bread", "half sheet", "jobs", "kelaguen", "Kings hawaiian", "bake sale",
  ],
  donuts: [
    "bear claw", "do you sell coffee", "old fashioned", "can I return them", "bibingka", "buñelos", "jelly donut", "donut holes", "donut wall for a wedding", "long john",
    "dozens for a school of 300", "cheapest donut", "halo halo", "jelly filled", "half and half", "what is the special today", "coffee", "custom donuts", "birthday donuts",
  ],
  cakes: [
    "snickerdoodles", "ice cream cake", "tres leches cake", "macarons", "not sure yet", "lumpia", "flan", "candles", "birthday balloons", "wedding dress", "buko pie", "bread", "price list",
    "cassata", "do you take credit cards", "halo halo", "tres leches", "leche flan", "what sizes do you have",
  ],
};

/** The bakery's own published rule, alone. */
const SAID = {
  breads: [
    ["no preservatives","Crown Bakery says its bread has no added preservatives."], ["preservative free","Crown Bakery says its bread has no added preservatives."],
    ["is there any preservatives in the bread","Crown Bakery says its bread has no added preservatives."], ["open on sundays?","The shop is open 6 am to 8 pm daily, including most holidays."],
    ["what time do you open on easter","Sunday, March 28 is Easter Sunday. The shop is open most holidays, so call first."],
    ["bread without preservatives","Crown Bakery says its bread has no added preservatives."],
    ["are you closed on liberation day","Wednesday, July 21 is Liberation Day. The shop is open most holidays, so call first."],
    ["do u deliver to andersen","The cake menu offers delivery. The bread menu doesn’t mention it."],
    ["bread that lasts longer than 3 days","Use the bread within 2 to 3 days. Keep it cool and dry, or refrigerate or freeze it to keep it longer."],
    ["do you deliver bread","The cake menu offers delivery. The bread menu doesn’t mention it."], ["wholesale account for hotel kitchen","Regular and wholesale orders. Ask about days and terms."],
    ["restaurant","Regular and wholesale orders. Ask about days and terms."], ["do you ship to saipan?","The cake menu offers delivery. The bread menu doesn’t mention it."],
    ["Do you deliver bread to Tumon hotels?","The cake menu offers delivery. The bread menu doesn’t mention it."], ["wholesale","Regular and wholesale orders. Ask about days and terms."],
    ["five dozen","Regular and wholesale orders. Ask about days and terms."],
    ["how long does the bread last","Use the bread within 2 to 3 days. Keep it cool and dry, or refrigerate or freeze it to keep it longer."],
    ["what time do you close","Open now, until 8 pm. The shop is open 6 am to 8 pm daily, including most holidays."],
    ["where are you","121 Route 10, at the Barrigada Tri-Intersection. Next to Shell/Foody’s, across from 76 Circle K."],
    ["can i freeze the bread","Use the bread within 2 to 3 days. Keep it cool and dry, or refrigerate or freeze it to keep it longer."],
    ["what time do you open","Open now, until 8 pm. The shop is open 6 am to 8 pm daily, including most holidays."],
    ["where are you located","121 Route 10, at the Barrigada Tri-Intersection. Next to Shell/Foody’s, across from 76 Circle K."],
    ["how far ahead do i need to order bread","Order by 2 pm, with a deposit, for the next day. The four artisan breads take two days."],
    ["deposit","Order by 2 pm, with a deposit, for the next day. The four artisan breads take two days."],
  ],
  donuts: [
    ["do i have to pay a deposit on 5 dozen donuts","The menu doesn’t give this. Ask us."], ["donut delivery","The cake menu offers delivery. The donut menu doesn’t mention it."],
    ["do you ship to saipan?","The cake menu offers delivery. The donut menu doesn’t mention it."], ["wholesale","Regular and wholesale orders. Ask about days and terms."],
  ],
  cakes: [
    ["is delivery free","Cakes can be delivered for a fee based on distance, with advance notice."], ["if i cancel do i get my deposit back","The menu doesn’t give this. Ask us."],
    ["cake delivery","Cakes can be delivered for a fee based on distance, with advance notice."], ["is the deposit refundable","The menu doesn’t give this. Ask us."],
    ["can I pay deposit online?","Cakes take a 50% deposit when you order, in the shop or online."], ["refund","The menu doesn’t give this. Ask us."],
    ["cancel my order","The menu doesn’t give this. Ask us."], ["do you ship to saipan?","Cakes can be delivered for a fee based on distance, with advance notice."],
    ["Do you deliver cakes to Tamuning?","Cakes can be delivered for a fee based on distance, with advance notice."],
    ["how long before do i order","Some cakes need 3 or 4 days. Each one says how many. Custom designs, large cakes and photos need notice too."],
    ["do you deliver cakes","Cakes can be delivered for a fee based on distance, with advance notice."],
    ["how much deposit for a cake","Cakes take a 50% deposit when you order, in the shop or online."], ["can i pay online","Cakes take a 50% deposit when you order, in the shop or online."],
  ],
};

const queries = [
  ...Object.entries(FOUND).flatMap(([page, list]) => list.map(([typed]) => [page, typed])),
  ...[CANT, NONE].flatMap((table) => Object.entries(table).flatMap(([page, list]) => list.map((typed) => [page, typed]))),
  ...Object.entries(SAID).flatMap(([page, list]) => list.map(([typed]) => [page, typed])),
];

test("each search lists what it should, and counts only when every word was understood", () => {
  for (const [page, list] of Object.entries(FOUND)) {
    for (const [typed, first, count] of list) {
      const { rows, count: counted, heading } = find(page, typed, now);
      assert.deepEqual([plain(rows[0]?.full ?? ""), counted], [first, count], `${page}: ${typed}`);
      if (count === 0) assert.ok(rows.length > 0 && (heading === CLOSEST || heading === CANT_TELL), `${typed}: ${heading}`);
      else assert.ok(heading === `${count} item${count === 1 ? "" : "s"}` || /^(?:These name|This one names) .+ on the menu\. Ask us about the others\.$/.test(heading) || /^The menu names .+ in this one\. Ask us about anything else\.$/.test(heading) || heading === "Marked vegan-friendly on the menu" || heading === CLOSEST, `${typed}: ${heading}`);
    }
  }
});

test("an allergy, a diet or a question about what's in it gets one line and nothing else", () => {
  for (const [page, list] of Object.entries(CANT)) for (const typed of list) {
    const { heading, rows, notes, dates, count } = find(page, typed, now);
    assert.deepEqual([heading, rows, notes, dates, count], [CANT_TELL, [], [], [], 0], typed);
  }
});

test("nothing on the menu, nothing listed", () => {
  for (const [page, list] of Object.entries(NONE)) for (const typed of list) assert.deepEqual([find(page, typed, now).heading, find(page, typed, now).rows], [NO_MATCH, []], typed);
});

test("a question about the shop gets the bakery's published rule, with Ask under it", () => {
  for (const [page, list] of Object.entries(SAID)) {
    for (const [typed, rule] of list) {
      assert.deepEqual([plain(find(page, typed, now).heading), find(page, typed, now).rows], [plain(rule), []], typed);
      assert.ok(general(page, typed).preview.includes(`\n${typed}\n`) || general(page, typed).preview.startsWith(`Question from the website:\n${typed}\n`), typed);
    }
  }
});

test("delivery, deposit and price words never hide the item, and a policy the menu doesn't give is said so", () => {
  const seen = (page, typed) => { const { rows, notes, sizes } = find(page, typed, now); return [plain(rows[0]?.name ?? ""), notes[0], sizes.map(({ name }) => plain(name)).join()]; };
  const DELIVERY = "Cakes can be delivered for a fee based on distance, with advance notice.";
  const HALF = "Cakes take a 50% deposit when you order, in the shop or online.";
  assert.deepEqual(seen("cakes", "haupia cake for 25 people on Saturday delivered to Tumon"), ["Haupia Cake", DELIVERY, "12 × 16 in"]);
  assert.deepEqual(seen("cakes", "chocolate cake for 45 people this saturday, deliver to Dededo"), ["Chocolate Chiffon Cake", DELIVERY, "18 × 24 in"]);
  assert.deepEqual(seen("breads", "how much deposit do i put down for 4 loaves of rye"), ["Rye", NOT_GIVEN, ""]);
  assert.deepEqual(seen("cakes", "how much deposit for a carrot cake"), ["Carrot Cake", HALF, ""]);
  for (const typed of ["Do I need a deposit for cupcakes?", "deposit for an apple pie"]) assert.equal(seen("cakes", typed)[1], NOT_GIVEN, typed);
  for (const page of Object.keys(pages)) assert.equal(find(page, "refund", now).heading, NOT_GIVEN);
  for (const { items } of Object.values(pages)) for (const it of items) for (const tail of ["delivered to Tumon", "deposit", "how much"]) {
    assert.ok(find(it.page, `${it.name} ${tail}`, now).rows.some(({ name }) => name === it.name), `${it.name} ${tail}`);
  }
});

test("a party shows custom cakes and whatever they named, and an age isn't a date", () => {
  const names = (typed) => find("cakes", typed, now).rows.map(({ name }) => name);
  assert.deepEqual(names("red velvet 8x12 for my mom's 70th on monday says Happy Birthday Nana"), ["Velvet Cake", "Custom and photo cakes"]);
  for (const typed of ["quinceanera cake with purple flowers march 6", "wedding cake with sugar flowers"]) assert.deepEqual(names(typed), ["Custom and photo cakes"], typed);
  assert.deepEqual([names("cupcakes 3 dozen baby shower pink")[0], names("cupcakes 3 dozen baby shower pink").at(-1)], ["Cupcakes", "Custom and photo cakes"]);
  assert.match(find("cakes", "velvet cake 8x12 for my mom's 70th on thursday", now).dates[0], /^This size needs 3 days/);
  const theirs = pages.cakes.items.filter(({ about }) => about);
  for (const it of theirs) assert.ok(names(`${it.name} for my sister's birthday`).includes(it.name) && names(`${it.name} for my sister's birthday`).includes("Custom and photo cakes"), it.name);
});

test("regular orders get their own line", () => {
  for (const typed of ["wholesale account for hotel kitchen", "restaurant", "wholesale"]) assert.deepEqual([find("breads", typed, now).heading, find("breads", typed, now).regular], ["Regular and wholesale orders. Ask about days and terms.", true], typed);
});

test("a day's rule is there when the rows have different ones, and names its item", () => {
  const dates = (page, typed, at) => find(page, typed, guam(at)).dates.map(plain);
  assert.deepEqual(dates("breads", "pandesal for tomorrow", "2026-12-26T17:30:00"), ["Pan de Sal: the cutoff for Sunday was 2 pm today. Order by 2 pm tomorrow, with a deposit, and it’s guaranteed for Monday, December 28."]);
  assert.deepEqual(dates("cakes", "cheesecake 8x12 for Thursday", "2027-01-12T10:30:00"), ["Cheesecake: this size needs 4 days, so Saturday, January 16 at the earliest.", "Ube Cheesecake: any size needs 3 days, so Friday, January 15 at the earliest."]);
});

const AVOID = ["nut free", "no nuts", "without nuts", "nut allergy", "allergic to tree nuts", "peanut free", "gluten free", "gluten-free", "gf", "celiac", "wheat free", "dairy free", "non dairy", "lactose free", "no milk", "egg free", "eggless", "no egg", "soy free", "halal", "kosher", "no pork", "pork free", "no bacon", "sugar free", "no added sugar", "keto", "diabetic", "alcohol free", "no rum", "vegan and gluten free"];
test("an allergy or a diet beside any item on the menu never lists one, and never loses a word", () => {
  for (const words of AVOID) {
    for (const [page, it] of everyItem) {
      if (it === custom) continue;
      for (const typed of [`${words} ${it.name}`, `${it.name} ${words}`]) {
        const { heading, rows, count, notes } = find(page, typed, now);
        assert.deepEqual([heading, rows, count, notes], [CANT_TELL, [], 0, []], typed);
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

const TAILS = ["for 300 people", "without shells", "every week", "by Friday", "and rice", "contain peanuts", "for Monday and Thursday", "half price", "extra crispy", "for saipan", "not too sweet", "3 pm", "1/2 dozen", "$20"];

test("a question about a food the menu names lists every item that says so, and never clears the others", () => {
  const says = (page, food) => pages[page].items.filter(({ full, about = "" }) => new RegExp(`\\b${food}`, "i").test(`${full} ${about}`.replace(/\(No \w+\)/g, ""))).map(({ full }) => full).sort();
  const asks = (page, food) => [`what ${page} have ${food}`, `which ${page} have ${food}?`, `do any ${page} have ${food}`, `does anything contain ${food}`, `what has ${food} in it`, `which ones are made with ${food}`, `what ${page} have ${food} for saturday`];
  const foods = { breads: ["cinnamon", "raisin", "coconut", "custard", "blueberry"], donuts: ["coconut", "sprinkles", "bacon", "ube", "cinnamon", "blueberry"], cakes: ["coconut", "mango", "guava", "pumpkin", "strawberry", "chocolate", "mocha", "ganache", "coffee", "oreo", "custard", "peanut butter"] };
  for (const [page, list] of Object.entries(foods)) for (const food of list) for (const typed of asks(page, food)) {
    const { heading, rows } = find(page, typed, now);
    assert.deepEqual(rows.map(({ full }) => full).sort(), says(page, food.replace(/s$/, "")), `${page}: ${typed}`);
    assert.equal(heading, `${rows.length === 1 ? "This one names" : "These name"} ${food} on the menu. Ask us about the others.`, typed);
    assert.equal(general(page, typed).asked.text, typed);
  }
  // Left out, allergic to, or not on the menu at all: only the line.
  for (const typed of ["no coconut", "cakes without coconut", "which cakes have no coconut", "what cakes don't have coconut", "coconut allergy", "allergic to coconut, which cakes have coconut", "which cakes have milk or eggs", "which cakes have coconut or eggs", "what cakes have pineapple", "is the frosting made with butter"]) {
    const { heading, rows } = find("cakes", typed, now);
    assert.deepEqual([heading, rows], [CANT_TELL, []], typed);
  }
  // A day in the question still brings its rule.
  assert.ok(find("cakes", "what cakes have coconut for tomorrow", now).dates.some((line) => /German Chocolate Cake/.test(line)));
});

test("a thing they rule out is never on a row, however they say it", () => {
  const ways = ["nothing with X", "omit X", "avoid X", "avoiding X", "leave out the X", "leave the X out", "keep the X out", "X-free", "X free", "skip the X", "hold the X", "no X", "without X", "anything but X", "not X", "don’t want X", "dont put X", "minus X", "except X", "everything except X", "exclude X", "take out the X", "other than X", "can’t have X"];
  const things = { breads: ["raisins", "rye", "pan de sal", "sourdough", "cinnamon", "ham", "coconut"], donuts: ["coconut", "nuts", "ube", "maple bacon", "sprinkles"], cakes: ["coconut", "nuts", "carrot cake", "cherries", "chocolate", "pumpkin pie", "fruit", "german chocolate cake"] };
  for (const [page, list] of Object.entries(things)) for (const thing of list) for (const way of ways) {
    const typed = way.replace("X", thing);
    const { heading, rows } = find(page, typed, now);
    assert.deepEqual([heading, rows.map(({ full }) => full)], [CANT_TELL, []], `${page}: ${typed}`);
    assert.equal(general(page, typed).asked.text, typed);
  }
  // What they do want is still found, and never counted as an answer.
  for (const [page, typed, want, not] of [
    ["breads", "no pan de sal, just ensaymada", "Ensaymada (Plain/Blueberry)", /pan de sal/i],
    ["breads", "ensaymada not pan de sal", "Ensaymada (Plain/Blueberry)", /pan de sal/i],
    ["breads", "rye instead of sourdough", "Rye", /sourdough/i],
    ["cakes", "instead of carrot cake do you have velvet cake", "Velvet Cake", /carrot/i],
    ["cakes", "skip the pumpkin pie, just pecan pie", "Pecan Pie", /pumpkin/i],
  ]) {
    const { heading, rows, count } = find(page, typed, now);
    assert.deepEqual([plain(rows[0].full), heading, count], [want, CLOSEST, 0], typed);
    assert.ok(!rows.some(({ full, about = "" }) => not.test(`${full} ${about}`)), typed);
  }
  // A day in the part that goes still brings its rule.
  assert.ok(find("cakes", "no carrot cake tomorrow, just german chocolate", now).dates.some((line) => /3 days/.test(line)));
});

test("a word the search can't place says so, and nothing says a thing doesn't exist", () => {
  for (const page of Object.keys(pages)) for (const typed of ["hello", "the", "hi", "a", "and", "?", "thanks", "ok", "you", "today", "tomorrow", "what", "zzz"]) {
    const { heading, rows } = find(page, typed, now);
    assert.deepEqual([heading, rows], [NO_MATCH, []], `${page}: ${typed}`);
  }
  for (const [page, typed] of queries) {
    const { heading, dates, notes } = find(page, typed, now);
    assert.doesNotMatch([heading, ...dates, ...notes].join(" "), /\b(?:isn.t|aren.t) (?:in|on|here)|don.t (?:have|sell|make|carry)|no such|doesn.t exist/i, typed);
  }
});

test("Remove takes the item off everything, and keeps their words and what they filled in", () => {
  for (const [page, it] of everyItem) for (const typed of [undefined, "no thanks, just ensaymada"]) {
    const words = "no thanks, just ensaymada";
    const { about, asking } = withoutItem({ kind: "item", item: it, typed }, now, { question: words });
    assert.deepEqual([about.title, about.rows, about.terms, about.text], ["Ask a question", [], undefined, typed ?? ""], it.full);
    assert.deepEqual(asking, { kind: "search", words, page });
    assert.equal(message(about, { question: words, name: "Ana", reply: "671-555-0100" }), `Question from the website:\n${words}\n\nAna · 671-555-0100`, it.full);
  }
  const carrot = pages.cakes.items.find(({ name }) => name === "Carrot Cake");
  const answers = { question: "no carrot cake", day: "Wednesday", flavor: "German Chocolate" };
  const { about, asking } = withoutItem({ kind: "item", item: carrot }, now, answers);
  assert.equal(message(about, { ...answers, name: "Ana", reply: "x" }), "Pickup or delivery: Wednesday\nFlavor: German Chocolate\n\nQuestion from the website:\nno carrot cake\n\nAna · x");
  const lines = cautions(asking, now, answers).map(plain).join(" ");
  assert.ok(/German Chocolate/.test(lines) && !/Carrot/.test(lines), lines);
});

test("whatever they typed is the question, exactly, on every way in, and nothing is filled in from it", () => {
  const gone = [];
  let cases = 0;
  const tried = [...queries, ...queries.flatMap(([page, typed], i) => [0, 5, 9].map((n) => [page, `${typed} ${TAILS[(i + n) % TAILS.length]}`])), ...everyItem.flatMap(([page, it]) => [[page, it.name], [page, it.full], ...TAILS.map((tail) => [page, `${it.name} ${tail}`])])];
  for (const [page, typed] of tried) {
    const found = find(page, typed, now);
    const ways = [
      ...found.rows.slice(0, 3).map((item) => ({ kind: "item", item, typed })),
      ...found.sizes.map((size) => ({ ...aboutSize(size), typed })),
      { kind: "search", words: typed, page },
      { kind: "supply", typed },
    ];
    for (const about of ways) {
      cases++;
      const { asked, preview } = open(about);
      // The whole message: the thing they tapped, their words, who they are. A name on two menus says which one.
      const [head, ...rest] = [asked.subject ?? asked.title.replace("Ask about", "About"), ...(about.item?.twin ? [`Menu: ${about.item.twin}`] : [])];
      const whole = `${plain([head, ...rest].join("\n"))}\n\nQuestion from the website:\n${plain(typed)}\n\nAna · 671-555-0100`.trimStart();
      if (asked.text !== typed || preview !== whole) gone.push(`${typed}: ${preview}`);
      if (asked.suggest && typed.includes(asked.suggest)) gone.push(`${typed}: suggested twice`);
    }
  }
  assert.deepEqual(gone.slice(0, 5), [], `${gone.length} of ${cases}`);
  assert.ok(cases > 12000, String(cases));
});

test("a tap with nothing typed opens with a plain question, and after a search it's only offered", () => {
  for (const [page, it] of everyItem) {
    const { text, suggest } = open({ kind: "item", item: it }).asked;
    assert.ok(text.endsWith("?") && suggest === undefined, it.full);
    const typed = picked(page, it.name, it).asked;
    assert.ok(typed.text === it.name && typed.suggest.endsWith("?") && !/\b(?:today|tomorrow|\w+day)\b/i.test(typed.suggest), it.full);
  }
  for (const about of [{ kind: "supply" }, aboutSize(SIZES[0])]) assert.ok(open(about).asked.text.endsWith("?"));
});

test("Preview has only what they filled in", () => {
  const asked = question({ kind: "item", item: custom, typed: "a unicorn" }, now);
  const sent = (more) => message(asked, { question: "a unicorn", name: "Ana", reply: "1", ...more });
  assert.doesNotMatch(sent({ day: "", size: "", flavor: " ", wording: "", photo: false }), /Size|Flavor|Pickup|Wording|Photo|sure/);
  assert.match(sent({ day: "Friday", size: "9 in round", photo: true }), /^About a custom or photo cake\nPickup or delivery: Friday\nSize: 9 in round\nPhoto: I’ll email it to cakeorders@/);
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
      return first && !known.includes(word) && !new RegExp(`\\b${word}`, "i").test(`${first.full} ${first.about ?? ""} ${first.also}`);
    });
    assert.deepEqual(wrong, [], page);
  }
});

test("head counts suggest sizes and never pick one", () => {
  const sizes = (typed) => find("cakes", typed, now).sizes.map(({ name }) => plain(name)).join();
  const ALL = SIZES.map(({ name }) => plain(name)).join();
  for (const [typed, want] of [["cake for 24 people", "12 × 16 in"], ["Oreo cake for 12 kids and 12 parents", "12 × 16 in"], ["cake for 30 kids and 20 adults", "18 × 24 in"], ["20 adults + 30 children", "18 × 24 in"], ["cake for 10", "9 in round"], ["cake for 30 to 40", "12 × 16 in"], ["carrot cake for 35", "12 × 16 in"]]) assert.equal(sizes(typed), want, typed);
  // Two numbers that may overlap, a choice of numbers, and more than one cake leave it to them.
  for (const typed of ["cake for 10 or 20 people", "2 cakes for 15 people", "cake for 30 people and 10 kids", "cake for 95 people"]) assert.equal(sizes(typed), ALL, typed);
  // A size they wrote is theirs already.
  for (const typed of ["12x8 carrot cake", "9 inch", '18" x 24" mocha']) assert.equal(sizes(typed), "", typed);
});

test("a cake question goes to the cake address, and so does a cake policy", () => {
  const to = (page, typed) => general(page, typed).asked.to.split("@")[0];
  for (const typed of ["half sheet", "2 tier", "tiered", "cake for 40", "nut free wedding cake", "feeding 35 people", "lemon filling", "gf cake", "carrot no nuts", "refund", "is the deposit refundable", "can I pay deposit online?", "do you deliver"]) assert.equal(to("cakes", typed), "cakeorders", typed);
  assert.deepEqual([to("breads", "birthday cake"), to("breads", "halal"), to("donuts", "nut free"), to("cakes", "apple pie"), to("cakes", "what are your hours")], ["cakeorders", "info", "info", "info", "info"]);
});

test("a kitchen's order is read from a trade word or 5 dozen up", () => {
  for (const typed of ["wholesale", "restaurant", "20 dozen buns", "five dozen hamburger buns", "bread for my cafe", "100 hamburger buns", "bulk rolls", "every monday 6 dozen buns"]) assert.ok(find("breads", typed, now).regular, typed);
  for (const typed of ["2 dozen buns", "rye", "12 rolls", "9 grain", "12 in", "Jan 15", "bread for 40 people"]) assert.ok(!find("breads", typed, now).regular, typed);
});
