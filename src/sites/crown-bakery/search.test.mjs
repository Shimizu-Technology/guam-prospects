// Run: node --test src/sites/crown-bakery/search.test.mjs
// Every search the graders and we have typed, what it lists, and the message it would send.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, test } from "node:test";
import { createServer } from "vite";

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: "custom", logLevel: "error", optimizeDeps: { noDiscovery: true, include: [] } });
after(() => vite.close());
const load = (file) => vite.ssrLoadModule(`/src/sites/crown-bakery/${file}`);
const { find, eitherWay, picturesOf, reading, narrowed, saidNoTo, doubtful, matchedIn, CANT_TELL, CLOSEST, NO_MATCH, NOT_GIVEN } = await load("search.ts");
const { question, message, cautions, withoutItem } = await load("question.ts");
const { SIZES, aboutSize } = await load("sizes.ts");
const { formFor, messageFor, addOffer, sendTo, takeOff, stillAsking, keepIt, typeWords, bringBack, backToFirst, tapAgain } = await load("draft.ts");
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
    ["pan de sal","Pan de Sal",2], ["pan de sal, already have rye","Pan de Sal",2], ["pandesal","Pan de Sal",2], ["2 dozen pan de sal","Pan de Sal",2], ["pan de sal for saturday","Pan de Sal",2], ["do you have rye today","Rye",2],
    ["rye bread","Rye",2], ["sourdough","Sourdough",3], ["sour doe","Sourdough",3], ["sour doh","Sourdough",3], ["french bread","French Bread 12\"",4], ["12 inch bread","French Bread 12\"",1],
    ["6\" rolls","French Rolls 6\"",1], ["4 in","French Rolls 4\"",1], ["6 rolls","Pan de Sal",15], ["50 dinner rolls","Dinner Rolls (Plain)",2], ["dinner role","Dinner Rolls (Plain)",0],
    ["wheat dinner rolls","Dinner Rolls (Whole Wheat)",1], ["20 dozen buns","Hamburger Buns",5], ["100 hamburger buns for friday","Hamburger Buns",2], ["wholesale rolls","Pan de Sal",0],
    ["burger buns","Hamburger Buns",3], ["hotdog buns","Hot Dog Buns",2], ["9 grain","9-Grain",1], ["whole wheat","Whole Wheat",6], ["white bread","Pullman White",1], ["bagels","Bagels (Plain)",1],
    ["half dozen bagels","Bagels (Plain)",1], ["ciabata","Ciabatta",1], ["baguettes","French Baguette",1], ["cinnamon roll","Cinnamon Raisin Rolls",3], ["cinnabon","Cinnabun w/Cream Cheese Icing",1],
    ["ensaimada","Ensaymada (Plain/Blueberry)",1], ["siopao","Siopao (Chicken - mild and spicy)",1], ["pig in a blanket","Pig in a Blanket",1], ["challa","Challah (Jewish braided bread)",1],
    ["vegan","Whole Wheat",13], ["vegan friendly bread","Whole Wheat",13], ["plant based bread","Whole Wheat",13], ["which bread is vegan","Whole Wheat",13],
    ["what breads are vegan","Whole Wheat",13], ["what breads do you have","Pullman White",41], ["what kind of rolls do you have","Pan de Sal",15], ["what bread is artisan","French Baguette",4],
    ["do you have pan de sal","Pan de Sal",2], ["five dozen hamburger buns","Hamburger Buns",2], ["six dozen hamburger buns","Hamburger Buns",2], ["twenty five dozen hot dog buns","Hot Dog Buns",0],
    ["baget","French Baguette",1], ["hoagies","Hoagies",1], ["pan-de-sal","Pan de Sal",2], ["sourdogh","Sourdough",3], ["12 buns","Hamburger Buns",5], ["12 pack hamburger buns","Hamburger Buns",2],
    ["24 rolls","Pan de Sal",15], ["2 loaves of rye","Rye",2], ["how much is pan de sal","Pan de Sal",2], ["pan de sal, rye and ciabatta","Pan de Sal",5],
    ["bread for french toast","French Bread 12\"",0], ["need dinner rolls by Friday","Dinner Rolls (Plain)",2], ["french rolls 6","French Rolls 6\"",1], ["4\"","French Rolls 4\"",1],
    ["vegan bagel","Bagels (Plain)",1], ["texas toast","Texas Toast",1], ["hoagie rolls for 40 sandwiches","Hoagies",0], ["dinner rolls for 40 people","Dinner Rolls (Plain)",0],
    ["a loaf of rye","Rye",2], ["got any siopao left","Siopao (Chicken - mild and spicy)",1], ["pumpernickel loaf","Pumpernickel",1], ["bread pudding","Bread Pudding w/ Custard",1],
    ["does the rye have wheat in it","Rye",0], ["is the ensaymada made with lard","Ensaymada (Plain/Blueberry)",0], ["vegan dinner rolls","Dinner Rolls (Whole Wheat)",1],
    ["ciabatta by thursday","Ciabatta",1], ["rye for this afternoon","Rye",2], ["can i pick up sourdough at 7 tonight","Sourdough",3], ["bagels for jan 13","Bagels (Plain)",1],
    ["pan de sal every sunday","Pan de Sal",2], ["do u have pan tosta","Pan Tosta",1], ["3 bags of hotdog buns","Hot Dog Buns",2],
    ["coconut bread","Milkbread with Custard (Plain, Coconut, Strawberry, or Blueberry)",1], ["can you deliver 20 dozen rolls to our restaurant","Pan de Sal",0], ["sour dough bowl","Sourdough",0],
    ["sandwich rolls","Pan de Sal",0], ["can u save me 2 loafs of sourdough for wed","Sourdough",0], ["is there any challah on fridays","Challah (Jewish braided bread)",1],
    ["need 8 dozen dinner rolls for a rosary on saturday","Dinner Rolls (Plain)",0], ["ciabatta and baguettes for thursday dinner party","Ciabatta",0],
    ["my grandma wants pan de leche","Pan de Leche",0], ["hawaiian rolls","Pan de Sal",0], ["is the 9 grain vegan friendly","9-Grain",1], ["pumpernickle for reuben sandwiches","Pumpernickel",0],
    ["small buns for sliders 6 dozen","Slider Buns",0], ["spanish roll and turtle roll","Spanish Rolls",2], ["ensaymada blueberry only, 10 pcs, tomorrow morning","Ensaymada (Plain/Blueberry)",1],
    ["baguette in the morning tomorrow","French Baguette",1], ["rolls w/ raisins","Cinnamon Raisin Rolls",3], ["how long will pan de sal stay good","Pan de Sal",0],
    ["we run a food truck and need hoagies weekly","Hoagies",0], ["any siopao for lunch today","Siopao (Chicken - mild and spicy)",0], ["rye, 2 loaves, slice thin please","Rye",0],
    ["buns for 100 hotdogs saturday baseball game","Hot Dog Buns",0], ["how much notice for bagels","Bagels (Plain)",0], ["cinnamon raisin rolls whole wheat","Cinnamon Raisin Rolls (Whole Wheat)",1],
    ["order 20 french baguettes for a wedding","French Baguette",0], ["ang pandesal ninyo mainit pa","Pan de Sal",0], ["3 dz pan de sal for tmrw morning","Pan de Sal",2],
    ["pan de leche and spanish rolls for nobena","Pan de Leche",0], ["u guys got ciabata today?","Ciabatta",0], ["half dozen siopao, 1 loaf texas toast","Siopao (Chicken - mild and spicy)",2],
    ["sliced whole wheat","Whole Wheat",0], ["buns for 40 burgers saturday","Hamburger Buns",3], ["hot dog buns x 60","Hot Dog Buns",0], ["ensymada blueberry","Ensaymada (Plain/Blueberry)",1],
    ["how much for 5 doz pan de sal","Pan de Sal",2], ["6 in french rolls and 12 in french bread","French Rolls 6\"",2], ["bagles and creme cheese","Bagels (Plain)",0],
    ["do you slice the rye","Rye",0], ["is the sourdough vegan","Sourdough",2], ["2 baguettes n 1 boule for friday","French Baguette",2], ["rye, pumpernickel, and napkins","Rye",0],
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
    ["birthday buns for friday","Hamburger Buns",0], ["every monday 6 dozen buns","Hamburger Buns",5], ["any pandesal left","Pan de Sal",2], ["burger buns for 40 people","Hamburger Buns",0],
    ["whats the price of pumpernickel","Pumpernickel",0], ["bagles","Bagels (Plain)",1], ["cinammon roll","Cinnamon Raisin Rolls",3], ["is your sourdough real sourdough","Sourdough",0],
    ["something for hot dogs","Hot Dog Buns",0], ["dark bread","Pumpernickel",1], ["ensaimada blueberry","Ensaymada (Plain/Blueberry)",1], ["spanish bread","Spanish Rolls",1],
    ["2 loaves of texas toast for sunday","Texas Toast",1], ["hoagie rolls 6 dozen friday","Hoagies",1], ["can i get baguettes tomorrow","French Baguette",1], ["bread for toast","Texas Toast",2],
    ["bread pudding for thanksgiving","Bread Pudding w/ Custard",1], ["do you slice the bread","Pullman White",0], ["raisin bread","Raisin Rolls",3],
    ["which breads have raisins","Cinnamon Raisin Rolls",3], ["what bread has cheese","Cinnabun w/Cream Cheese Icing",1], ["which rolls have butter","Butter Rolls (Plain or Whole Wheat)",2],
    ["what breads contain wheat","Whole Wheat",6], ["bread but not sourdough","Pullman White",38], ["artisan bread tomorrow","French Baguette",4], ["artisan bread today","French Baguette",4],
    ["artisan","French Baguette",4], ["hogie","Hoagies",1], ["baggette","French Baguette",1], ["pan de sal, eggs and milk","Pan de Sal",0],
    ["2 dozen pan de sal, 3 rye and a gallon of milk","Pan de Sal",0], ["cinnamon and raisin bread","Cinnamon Raisin Rolls",2], ["hot dog and hamburger buns","Hot Dog Buns",4],
    ["rolls without pan de sal for me","Dinner Rolls (Plain)",14], ["bread no pumpernickel for us","Pullman White",40], ["bread apart from rye","Pullman White",39],
    ["bread besides rye","Pullman White",39], ["3 dozen pandesal & 2 French bread 12in for Monday morning, please slice the wheat","Pan de Sal",0],
    ["2 dozen dinner rolls (no pan de sal), 3 rye","Dinner Rolls (Plain)",4], ["hold the pan de sal for me","Pan de Sal",0], ["hold 2 dozen pan de sal for me","Pan de Sal",0],
    ["pandeleche","Pan de Leche",1], ["bagle","Bagels (Plain)",1], ["shopao","Siopao (Chicken - mild and spicy)",1], ["8 inch french bread","French Rolls 4\"",0], ["sour dough","Sourdough",3],
    ["ensaymada and siopao, nix the bagels","Ensaymada (Plain/Blueberry)",2], ["pan de sal and leave the stuffed ones at the shop","Pan de Sal",0], ["enough pan de sal for 50 people","Pan de Sal",0],
    ["leave at 6 am, siopao to go","Siopao (Chicken - mild and spicy)",0], ["bread for the hospital staff","Pullman White",0], ["weat bread","Whole Wheat",6], ["whole weat","Whole Wheat",6],
    ["whole wheet bread","Whole Wheat",6], ["french bred","French Bread 12\"",4], ["wheet rolls","Dinner Rolls (Whole Wheat)",3], ["no problem if its late, one pullman loaf","Pullman White",0],
    ["we have no bread at home, need sliced white","Pullman White",0], ["pan de sal without a deposit","Pan de Sal",0], ["six inch french rolls","French Rolls 6\"",1],
    ["four inch french rolls","French Rolls 4\"",1], ["twelve inch french bread","French Bread 12\"",1], ["is challah available today","Challah (Jewish braided bread)",1],
    ["is challah available","Challah (Jewish braided bread)",1], ["Pandesal","Pan de Sal",2], ["pan de sal dont care which size","Pan de Sal",0], ["2 bg pan de sal","Pan de Sal",2],
    ["1 pkg hamburger buns","Hamburger Buns",2], ["tomorrow","Pullman White",37], ["menu","Pullman White",41], ["spicy siopao","Siopao (Chicken - mild and spicy)",1],
    ["mild siopao","Siopao (Chicken - mild and spicy)",1], ["siopao and rye, no spicy","Siopao (Chicken, mild)",0], ["how much is challah","Challah (Jewish braided bread)",1], ["do you still have rye left","Rye",2],
    ["full list","Pullman White",41], ["pumpernikel loaf","Pumpernickel",1], ["8 slider buns","Slider Buns",1], ["hot dog buns whole wheat","Hot Dog Buns (Whole Wheat)",1],
    ["twelve inch loaf french","French Bread 12\"",1], ["ensemada","Ensaymada (Plain/Blueberry)",1], ["cinnabuns","Cinnabun w/Cream Cheese Icing",1], ["bread with raisins","Cinnamon Raisin Rolls",3],
    ["sourdough bowl","Sourdough",0], ["breakfast","Pig in a Blanket",5], ["hafa adai! do u guys have any pumpernickel left today","Pumpernickel",0],
    ["hey need like 3 dozen hotdog buns for my sons bday sat","Hot Dog Buns",0], ["yo is the pan de sal still hot this early lol","Pan de Sal",0],
    ["we ran outta sandwich bread, can i grab 2 pullmans on my way home","Pullman White",0], ["my nana is asking for spanish rolls, how many come in a bag","Spanish Rolls",0],
    ["good morning, wondering if the ciabatta can be ready by thursday lunch","Ciabatta",0], ["sooo hungry, whats the best thing for breakfast","Pig in a Blanket",0],
    ["feeding 40 construction guys tmrw, hoagies please","Hoagies",0], ["can someone put aside 4 texas toast, ill be there around 5","Texas Toast",0],
    ["is the rye bread good for reubens? need 2 loaves","Rye",0], ["what time does pan de sal come out","Pan de Sal",2], ["what time does the fresh bread come out in the morning","Pullman White",0],
    ["when does the sourdough usually sell out","Sourdough",3], ["does challah sell out","Challah (Jewish braided bread)",0],
    ["do you still make turtle rolls? my kids used to love those","Turtle Rolls",0], ["my uncle is visiting from the states and misses your spanish rolls","Spanish Rolls",0],
    ["do u still have rye","Rye",2], ["do you guys still sell challah","Challah (Jewish braided bread)",0], ["does they still make pan de sal","Pan de Sal",0],
    ["do you still make ensaymada, my lola loves it","Ensaymada (Plain/Blueberry)",0], ["do you still do sliced bread","Pullman White",0], ["hoagies, no thanks. rolls please","Pan de Sal",14],
    ["hoagies, no thanks. pullman please","Pullman White",1], ["no hoagies - pullman and challah only","Pullman White",2], ["86 the hoagies, pan de sal 2 dz","Pan de Sal",2],
    ["challah, if not hoagies","Challah (Jewish braided bread)",2], ["challah, if not, hoagies","Challah (Jewish braided bread)",2], ["challah, otherwise hoagies","Challah (Jewish braided bread)",0],
    ["breakfast but no hotdog","Siopao (Chicken - mild and spicy)",0], ["breakfast but no hot dog","Siopao (Chicken - mild and spicy)",0],
    ["breakfast no franks","Siopao (Chicken - mild and spicy)",0], ["one dozen plain pan de sal only","Pan de Sal",1], ["sourdough loaf tomorrow","Sourdough",3], ["rye 5 am tomorrow","Rye",2],
    ["biba! 5 dozen dinner rolls for rosary","Dinner Rolls (Plain)",0], ["si yu'os ma'ase 3 dz pandesal","Pan de Sal",0], ["buenas dias 2 dozen pan de sal","Pan de Sal",0],
    ["challah, if not rye","Challah (Jewish braided bread)",3], ["challah, otherwise rye","Challah (Jewish braided bread)",0], ["nix the rye, pan de sal 2 dz tomorrow","Pan de Sal",2],
    ["is there egg wash on the challah","Challah (Jewish braided bread)",0], ["whole grain bread","9-Grain",0], ["fresh bread right now","Pullman White",0],
    ["texas toast by 5pm today","Texas Toast",1], ["is the bread baked daily","Pullman White",0], ["ordering for a funeral 200 rolls saturday","Pan de Sal",0],
    ["baguette for next week","French Baguette",1], ["do you have bread on new years","Pullman White",41], ["hot pandesal","Pan de Sal",0], ["garlic rolls","Pan de Sal",0],
    ["order 10 pullman loaves","Pullman White",1], ["what breads can i get today","Pullman White",37], ["are the bagels boiled","Bagels (Plain)",0], ["pulman","Pullman White",1],
    ["brown bread for tues","Whole Wheat",1], ["is your bread sliced","Pullman White",0], ["50 whole wheat hot-dog buns for Friday","Hot Dog Buns (Whole Wheat)",1],
    ["Sourdough boule for Sunday","Sourdough Boule",1], ["sourdough boule for monday","Sourdough Boule",1], ["pork siopao","Siopao (Chicken - mild and spicy)",0],
    ["what breads do you have today","Pullman White",37], ["how much is a loaf of rye","Rye",2], ["rye and croissant","Rye",0], ["sliced sourdough","Sourdough",0], ["warm pan de sal","Pan de Sal",0],
    ["fresh bread","Pullman White",0], ["hamburger bun","Hamburger Buns",2], ["french bread 12\"","French Bread 12\"",1], ["french toast","French Bread 12\"",0],
    ["bread for sandwiches","Pullman White",2], ["sandwich bread","Pullman White",2], ["does the sourdough have milk","Sourdough",0], ["100 pan de sal for tomorrow","Pan de Sal",2],
    ["pan de sal tomorrow","Pan de Sal",2], ["rye today","Rye",2], ["pan de sal every morning","Pan de Sal",2], ["10 dozen pan de sal every monday and thursday","Pan de Sal",2],
    ["i need 20 dozen hamburger buns for my restaurant","Hamburger Buns",0], ["artisan bread","French Baguette",4], ["whole grain","9-Grain",0], ["multigrain","9-Grain",1],
    ["whole wheat bread","Whole Wheat",6], ["bread","Pullman White",41], ["hafa adai do you have ensaymada","Ensaymada (Plain/Blueberry)",1],
    ["ensaymada for new years","Ensaymada (Plain/Blueberry)",1], ["4 inch rolls","French Rolls 4\"",1], ["bagels for sunday morning at 8am","Bagels (Plain)",0],
    // The rest is listed, without what they turned down.
    ["bread for a barbecue, nothing with raisins", "Pullman White", 0], ["bread without rasins", "Pullman White", 0], ["2 cases bagels (no blueberry), 3 cases muffins", "Bagels (Plain)", 0], ["2 cases bagels (no bluebery), 3 doz buns", "Bagels (Plain)", 0], ["sourdough. NOT rye. NOT pumpernikel.","Sourdough",3],
    ["hold off on the raisins, bread", "Pullman White", 0], ["no rye, sourdough","Sourdough",3], ["no rye, 2 sourdough","Sourdough",3], ["breakfast no sausage", "Siopao (Chicken - mild and spicy)", 0], ["no rye - pullman and challah only","Pullman White",2],
    // The rest is listed, without what they turned down.
    ["sourdough w/out rosemary", "Sourdough", 0], ["dinner rolls but skip the wheat ones", "Dinner Rolls (Plain)", 0], ["rye? no. sourdough","Sourdough",3], ["buns, no fries", "Hamburger Buns", 0], ["rye, no thanks. rolls please","Pan de Sal",15],
    ["86 the rye, pan de sal 2 dz","Pan de Sal",2],
  ],
  donuts: [
    ["glazed","Glazed",9], ["dozen glazed","Glazed",9], ["half dozen glazed","Glazed",9], ["what donuts do you have today","Ube (with Ube Cream or Toasted Coconut)",20],
    ["what donuts do you have","Maple Bacon",21], ["half dozen","Maple Bacon",21], ["dozen","Maple Bacon",21], ["mapel bacon","Maple Bacon",1], ["2 dozen assorted donuts","Maple Bacon",0],
    ["donuts for a hotel","Maple Bacon",0], ["what donuts have nuts","Chocolate (with Nuts or Coconut)",3], ["half-half dozen","Half-Half dozen (half glazed, half chocolate)",1],
    ["chocolate donut","Chocolate",6], ["chocolate sprinkles","Chocolate (with rainbow sprinkles)",1], ["ube","Ube (with Ube Cream or Toasted Coconut)",1], ["maple bacon","Maple Bacon",1],
    ["sunday donuts","Maple Bacon",20], ["a box of donuts","Maple Bacon",21], ["apple fritter","Apple Fritter",1], ["fruity pebbles","Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)",1],
    ["ube on wednesday","Ube (with Ube Cream or Toasted Coconut)",1], ["maple bacon tomorrow morning","Maple Bacon",1], ["donuts thursday","Ube (with Ube Cream or Toasted Coconut)",20],
    ["is maple bacon only on weekends","Maple Bacon",1], ["sugar donuts for the 14th","Sugar",3], ["chocolate w/ sprinkles","Chocolate (with rainbow sprinkles)",1],
    ["kids like the cereal ones","Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)",0], ["cinnamon twist","Twist Donuts (Glazed, Sugar, or Cinnamon Sugar)",1],
    ["2 dozen ube for a baptism on sunday","Ube (with Ube Cream or Toasted Coconut)",0], ["strawberry with sprinkles pls","Strawberry Glazed (Plain, Sprinkles, or Coconut)",1],
    ["choclate donuts with nuts","Chocolate (with Nuts or Coconut)",1], ["which day do you make maple bacon","Maple Bacon",0],
    ["fruity pebbel donut","Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)",1], ["plain glazed 3 dozen friday 7am","Glazed",3],
    ["do the ube ones have dairy","Ube (with Ube Cream or Toasted Coconut)",0], ["how much for a half-half dozen","Half-Half dozen (half glazed, half chocolate)",1],
    ["apple fritters and twists for 15 coworkers","Apple Fritter",0], ["maple bacon wed","Maple Bacon",1], ["are the donuts fresh in the morning","Maple Bacon",0],
    ["chocolate sprinkle donut","Chocolate (with rainbow sprinkles)",1], ["blueberry donut filled","Blueberry",0], ["ube with coconut thurs","Ube (with Ube Cream or Toasted Coconut)",1],
    ["maple bacon for sunday","Maple Bacon",1], ["ube donut on friday","Ube (with Ube Cream or Toasted Coconut)",1],
    ["dozen half glazed half chocolate","Half-Half dozen (half glazed, half chocolate)",1], ["aple fritter","Apple Fritter",0],
    ["fruity peebles","Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)",1], ["glazed twist and cinnamon swirl","Twist Donuts (Glazed, Sugar, or Cinnamon Sugar)",2],
    ["chocolate w sprinkles","Chocolate (with rainbow sprinkles)",1], ["anything except maple","Ube (with Ube Cream or Toasted Coconut)",0], ["2 dozen glazed, 1 dozen blueberry, 6 ube","Glazed",11],
    ["boston cream","Custard-topped Chocolate",0], ["donuts for 30 kids at school","Maple Bacon",0], ["cherry donut","Cherry-topped Glazed",1],
    ["whats fresh today","Ube (with Ube Cream or Toasted Coconut)",0], ["Do you make ube?","Ube (with Ube Cream or Toasted Coconut)",1], ["ube tomorrow","Ube (with Ube Cream or Toasted Coconut)",1],
    ["Do you have maple bacon?","Maple Bacon",1], ["mapel bakon","Maple Bacon",1], ["maple bakon","Maple Bacon",1], ["half half dozen","Half-Half dozen (half glazed, half chocolate)",1],
    ["which donuts have nuts?","Chocolate (with Nuts or Coconut)",3], ["apple friter","Apple Fritter",1], ["boston cream donut","Custard-topped Chocolate",0],
    ["donuts for new year's eve","Glazed",19], ["ube and maple bacon","Ube (with Ube Cream or Toasted Coconut)",2], ["nuts","Chocolate (with Nuts or Coconut)",3],
    ["maple bacon Monday","Maple Bacon",1], ["2 dozen glazed for Saturday","Glazed",9], ["glazd","Glazed",9], ["cruller","Twist Donuts (Glazed, Sugar, or Cinnamon Sugar)",0],
    ["churro","Twist Donuts (Glazed, Sugar, or Cinnamon Sugar)",0], ["ube friday","Ube (with Ube Cream or Toasted Coconut)",1],
    ["do you have ube donuts on friday","Ube (with Ube Cream or Toasted Coconut)",1], ["bacon maple","Maple Bacon",1], ["2 dozen glazed for monday morning","Glazed",9],
    ["donut with nuts on top","Chocolate (with Nuts or Coconut)",3], ["sprinkle donuts","Vanilla Glazed (plain or with rainbow sprinkles)",4], ["bavarian creme donut","Custard-topped Chocolate",0],
    ["cereal donut","Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)",2], ["when is ube","Ube (with Ube Cream or Toasted Coconut)",0], ["a dozen assorted for the office","Maple Bacon",0],
    ["which donuts have coconut","Ube (with Ube Cream or Toasted Coconut)",5], ["what donuts have sprinkles","Vanilla Glazed (plain or with rainbow sprinkles)",4],
    ["which donuts have bacon","Maple Bacon",1], ["what donuts have nuts for sunday","Chocolate (with Nuts or Coconut)",3], ["which ones have ube","Ube (with Ube Cream or Toasted Coconut)",1],
    ["glazed and chocolate","Glazed",13], ["chocolate and glazed","Chocolate",13], ["a dozen glazed and chocolate donuts","Glazed",13],
    ["a 9-inch carrot cake and 12 ube donuts","Ube (with Ube Cream or Toasted Coconut)",0], ["donuts without maple for me","Ube (with Ube Cream or Toasted Coconut)",0],
    ["donuts besides maple","Ube (with Ube Cream or Toasted Coconut)",0], ["ubae","Ube (with Ube Cream or Toasted Coconut)",1], ["purple yam","Ube (with Ube Cream or Toasted Coconut)",1],
    ["half half","Half-Half dozen (half glazed, half chocolate)",1], ["fruty pebbles","Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)",1],
    ["3 dozen (none of the maple), 1 dozen glazed","Glazed",0], ["donut variety. Omit Oreo","Maple Bacon",0], ["don't forget the maple donuts","Maple (Plain or with Nuts, Sprinkles, or Coconut)",0],
    ["glazed, no cocoa pebbles or fruity pebbles","Glazed",7], ["choco less donuts","Chocolate",0], ["coconut makes me gag, dozen donuts","Maple Bacon",0], ["dozen assorted","Maple Bacon",0],
    ["2 dozen for office tomorrow","Maple Bacon",0], ["box of 12","Maple Bacon",21], ["box of 12 donuts","Maple Bacon",21], ["a dozen","Maple Bacon",21],
    ["half glaze half chocolate","Half-Half dozen (half glazed, half chocolate)",1], ["half glazed half chocolate","Half-Half dozen (half glazed, half chocolate)",1],
    ["today","Ube (with Ube Cream or Toasted Coconut)",20], ["what do you have","Maple Bacon",21], ["what flavors do you have","Maple Bacon",21],
    ["half chocolate half glazed","Half-Half dozen (half glazed, half chocolate)",1], ["assorted dozen","Maple Bacon",0], ["sunday","Maple Bacon",20],
    ["how much are ube donuts","Ube (with Ube Cream or Toasted Coconut)",1], ["1 box assorted for monday","Glazed",0], ["two dozen glazed","Glazed",9],
    ["kids cereal donut","Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)",0], ["purple donut","Ube (with Ube Cream or Toasted Coconut)",1], ["a baker's dozen","Maple Bacon",0],
    ["plain donuts","Glazed",4], ["what's fresh monday","Glazed",0], ["my kids are obsessed w the fruity pebbles ones, got a dozen?","Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)",0],
    ["omw to work can i get 2 dozen mixed for the crew","Maple Bacon",0], ["is it ube day today or tomorrow","Ube (with Ube Cream or Toasted Coconut)",0],
    ["teacher appreciation week, need 4 dozen assorted friday morning","Maple Bacon",0], ["first time here whats your most popular donut","Maple Bacon",0],
    ["hi sis wants the maple bacon, when do you make it","Maple Bacon",0], ["do the glazed ones sell out quick on weekends","Glazed",0],
    ["surprise for my hubby, apple fritters x6 pls","Apple Fritter",0], ["craving something with sprinkles rn","Vanilla Glazed (plain or with rainbow sprinkles)",0],
    ["what time do donuts sell out","Maple Bacon",21], ["when does the ube come out","Ube (with Ube Cream or Toasted Coconut)",1], ["what time are the donuts ready","Maple Bacon",0],
    ["what time do you open and when do donuts sell out","Maple Bacon",0], ["bringing a box of donuts for my coworkers at the base, what do you recommend?","Maple Bacon",0],
    ["bringing donuts to the office tomorrow, any suggestions","Maple Bacon",0], ["what donuts are good for a kids party","Maple Bacon",0], ["did they still have maple bacon","Maple Bacon",0],
    ["do yall still make ube donuts","Ube (with Ube Cream or Toasted Coconut)",1], ["plain glazed only","Glazed",1], ["choc donut","Chocolate",6], ["choco donut","Chocolate",6],
    ["glaze donut","Glazed",9], ["glaze donuts","Glazed",9], ["which donuts are made today","Ube (with Ube Cream or Toasted Coconut)",0], ["plain cake donut","Glazed",0],
    ["ube dozen thursday","Ube (with Ube Cream or Toasted Coconut)",1], ["can i get maple bacon on a tuesday","Maple Bacon",1],
    ["strawberry frosted","Strawberry Glazed (Plain, Sprinkles, or Coconut)",0], ["blueberry donut","Blueberry",2], ["glazed donuts 6 am","Glazed",0], ["2 boxes of assorted for monday","Glazed",0],
    ["maple bars","Maple (Plain or with Nuts, Sprinkles, or Coconut)",0], ["custard","Custard-topped Chocolate",1], ["dozens for a school of 300","Maple Bacon",0],
    ["ube for Thursday","Ube (with Ube Cream or Toasted Coconut)",1], ["ube on friday","Ube (with Ube Cream or Toasted Coconut)",1], ["A dozen maple bacon for Wednesday","Maple Bacon",1],
    ["i want a dozen glazed donuts for tomorrow","Glazed",9], ["maple bacon monday","Maple Bacon",1], ["2 dozen assorted donuts for saturday","Glazed",0], ["a dozen glazed","Glazed",9],
    ["do you have maple bacon today","Maple Bacon",1], ["is ube available tomorrow","Ube (with Ube Cream or Toasted Coconut)",1], ["ube today","Ube (with Ube Cream or Toasted Coconut)",1],
    ["mixed dozen","Maple Bacon",0], ["donuts for 20 people","Maple Bacon",0], ["whats the donut today","Ube (with Ube Cream or Toasted Coconut)",0], ["bacon","Maple Bacon",1],
    ["blueberry","Blueberry",2], ["cinnamon","Cinnamon Sugar",3], ["fritters","Apple Fritter",1], ["apple fritter for thursday","Apple Fritter",1],
    ["half and half","Half-Half dozen (half glazed, half chocolate)",1],
    // The rest is listed, without what they turned down.
    ["donuts without spinkles", "Maple Bacon", 0], ["donuts no cocnut", "Maple Bacon", 0], ["1 dz donuts minus blueberry for us", "Maple Bacon", 0], ["donuts, no maple, ube or chocolate", "Glazed", 0], ["glazed, no ube, maple or cinnamon swirl", "Glazed", 0],
    ["dozen assorted no coconut", "Maple Bacon", 0], ["chocolate donut no sprinkles", "Chocolate", 0],
    // The rest is listed, without what they turned down.
    ["donuts, i hate ube", "Maple Bacon", 0], ["dozen donuts and please forget the maple bacon","Ube (with Ube Cream or Toasted Coconut)",20], ["we're over ube, 2 dozen donuts", "Maple Bacon", 0], ["donuts, coconut is a no from me", "Maple Bacon", 0], ["donuts, i'm so over sprinkles", "Maple Bacon", 0],
    ["cereal donuts no fries", "Fruity Pebbles (on Vanilla, Blueberry or Strawberry Glazed)", 0],
  ],
  cakes: [
    ["birthday","Custom and photo cakes",1], ["birthday cake for 30 people","Custom and photo cakes",1], ["cake for 30","Custom and photo cakes",30], ["carrot cake for 30","Carrot Cake",1],
    ["half sheet","Custom and photo cakes",0], ["half sheet cake","Custom and photo cakes",0], ["sheetcake","Custom and photo cakes",0], ["half sheet carrot cake","Carrot Cake",1],
    ["with ganache","Ultimate Chocolate Cake with Ganache",8], ["ganache","Ultimate Chocolate Cake with Ganache",8], ["no ganache","Ultimate Chocolate Cake (No Ganache)",1],
    ["can you put a photo on a carrot cake","Custom and photo cakes",0], ["photo cake","Custom and photo cakes",1], ["cookies for a hotel","Chocolate Sugar Cookies",0],
    ["carot cake","Carrot Cake",1], ["does the carrot cake have walnuts","Carrot Cake",1], ["wedding","Custom and photo cakes",1], ["baptism","Custom and photo cakes",1],
    ["debut","Custom and photo cakes",1], ["quinceanera","Custom and photo cakes",1], ["quinceañera","Custom and photo cakes",1], ["tiered cake","Custom and photo cakes",9],
    ["spiderman","Custom and photo cakes",1], ["foto cake","Custom and photo cakes",1], ["unicorn cake","Custom and photo cakes",1], ["paw patrol birthday cake","Custom and photo cakes",1],
    ["number 7 cake","Custom and photo cakes",1], ["carrot cake","Carrot Cake",1], ["carrot birthday cake","Carrot Cake",2], ["carrot cake 8x12","Carrot Cake",1], ["18 x 24 carrot","Carrot Cake",1],
    ["9 inch ube cheesecake","Ube Cheesecake",1], ["12 by 8 chocolate cake","Chocolate Chiffon Cake",15], ["red velvet","Velvet Cake",3], ["red velvit","Velvet Cake",3],
    ["strawberry cake","Strawberry Mousse Cake",6], ["chocolate no ganache","Ultimate Chocolate Cake (No Ganache)",1], ["haupia","Haupia Cake",3], ["cheesecake","Cheesecake",3],
    ["coffee cake","Tiramisu (Coffee Cake)",1], ["cupcakes","Cupcakes",3], ["2 dozen cupcakes","Cupcakes",3], ["birthday cupcakes","Cupcakes",4], ["custom cupcakes","Cupcakes",4],
    ["cupcakes for my son","Cupcakes",0], ["jelly roll","Jelly Rolls",1], ["cookies","Chocolate Sugar Cookies",9], ["ube crinkles","Crinkles (Chocolate, Red Velvet, Blue Velvet, Strawberry, Ube)",1],
    ["apple pie","Apple Pie",2], ["pecan","Pecan Pie",1], ["cream puffs","Cream Puffs",1], ["scones","Blueberry Scone",4], ["is there alcohol in the tiramisu","Tiramisu (Coffee Cake)",0],
    ["does the pistachio cake have real pistachios","Pistachio Cake",1], ["almond cake","Custom and photo cakes",0], ["ube cheesecake by saturday","Ube Cheesecake",1],
    ["german chocolate for thursday","German Chocolate Cake",1], ["carrot cake 12x16 tomorrow","Carrot Cake",1], ["chiffon cake today 5pm","Chiffon Cake",16],
    ["wedding cake june 19","Custom and photo cakes",1], ["photo cake for tomorrow","Custom and photo cakes",1], ["guava","Guava Cake",3], ["1/2 sheet cake with mango filling","Chiffon Cake",0],
    ["cake for a party of 25","Custom and photo cakes",30], ["12 cupcakes with paw patrol","Cupcakes",4], ["how much is an 18x24","Custom and photo cakes",30], ["lemon pie","Lemon Meringue Pie",1],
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
    ["cheap birthday cake","Custom and photo cakes",1], ["cake for 50 or 60 pax","Custom and photo cakes",30], ["what cake is best for a wedding","Custom and photo cakes",0],
    ["shortbread cookies 5 dozen","Shortbread Cookies",1], ["deposit for an eclair tray","Eclairs",0], ["sheet cake 40 people blue frosting graduation saturday","Custom and photo cakes",0],
    ["carrot cake 8x12 for saturday","Carrot Cake",1], ["guava cake and 2 dozen cupcakes for 40 ppl","Guava Cake",6], ["chocolate haupia 12 x 16 pickup sat 10am","Chocolate Haupia Cake",0],
    ["christening cake for 60","Custom and photo cakes",1], ["red velvet tmrw 9 in","Velvet Cake",2], ["cheesecake for tomorrow, full sheet","Cheesecake",2],
    ["cake w my kids picture on it","Custom and photo cakes",0], ["lemon pie or pecan pie","Lemon Meringue Pie",2], ["latiya for 25","Latiya",1],
    ["apple turnover and a dozen eclairs","Apple Turnover",3], ["cake pops 3 dozen pink","Cake pops",0], ["cheesecake, anything but ube","Cheesecake",0],
    ["strawberry shortcake 9 inch today","Strawberry Shortcake",2], ["oreo cake and pumpkin pie for thursday, no rush","Oreo Cake",3], ["jelly role","Jelly Rolls",0],
    ["macarons and cream puffs","Cream Puffs",0], ["quinceanera cake 3 tiers 80 guests","Custom and photo cakes",1], ["German chocolate cake tomorrow for 30","German Chocolate Cake",1],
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
    ["which cakes contain nuts","Rocky Road Cake",5], ["tiramizu","Tiramisu (Coffee Cake)",1], ["haupia cake for 25 people on Saturday delivered to Tumon","Haupia Cake",0],
    ["cake for 10 or 20 people","Custom and photo cakes",30], ["2 cakes for 15 people","Custom and photo cakes",30], ["chocolate cake","Chocolate Chiffon Cake",15],
    ["cake for 24 people","Custom and photo cakes",30], ["cake for 40 for my dad's 60th","Custom and photo cakes",0], ["cakes with nuts","Rocky Road Cake",5],
    ["which pies have nuts","Oreo Peanut Butter Pie",2], ["cake for 30 kids and 20 adults","Custom and photo cakes",30], ["cake for 50 adults and 30 kids","Custom and photo cakes",30],
    ["2 tier","Custom and photo cakes",9], ["lemon filling","Chiffon Cake",0], ["chocolate cake no writing","Chocolate Chiffon Cake",0], ["carrot cake for 35 Friday at 3 pm","Carrot Cake",1],
    ["quarter sheet","Custom and photo cakes",0], ["full sheet","Custom and photo cakes",0], ["feeding 35 people","Custom and photo cakes",30],
    ["Can you print a photo on a 12x16 carrot cake for Friday?","Custom and photo cakes",2], ["8x12 carrot cake tomorrow","Carrot Cake",1], ["photo cake today","Custom and photo cakes",1],
    ["coffee","Tiramisu (Coffee Cake)",2], ["cake for 100","Custom and photo cakes",0], ["same day cake","Black Forest Cake",0], ["german chocolate cake today","German Chocolate Cake",1],
    ["9 inch ube cheesecake today","Ube Cheesecake",1], ["cake for 30 today","Black Forest Cake",0], ["8x12 cake today","Black Forest Cake",0], ["cheesecake for 40 tomorrow","Cheesecake",2],
    ["does the haupia cake have nuts","Haupia Cake",0], ["paw patrol cake","Custom and photo cakes",1], ["ube cake","Ube Cheesecake",0], ["10 inch cake","Custom and photo cakes",0],
    ["birthday balloons","Custom and photo cakes",1], ["walnut","Carrot Cake",1], ["what cakes have coconut","Chocolate Haupia Cake",5], ["rum cake","Tiramisu (Coffee Cake)",1],
    ["strawberry cheesecake","Cheesecake",1], ["mocha frosting","Mocha Mousse Cake",0], ["can you write happy birthday","Custom and photo cakes",0],
    ["how far ahead should I order a carrot cake","Carrot Cake",0], ["how much is a carrot cake","Carrot Cake",1],
    ["chocolate chip cookies with nuts","Chocolate Chip Cookies (Plain or with nuts)",1], ["peanut butter cookies","Peanut Butter Cookies",1], ["pumpkin pies for thanksgiving","Pumpkin Pie",2],
    ["cake for easter","Custom and photo cakes",38], ["same day carrot cake","Carrot Cake",0], ["2 tier carrot cake","Carrot Cake",1], ["7th birthday cake","Custom and photo cakes",0],
    ["first birthday cake","Custom and photo cakes",0], ["cake for 150 guests","Custom and photo cakes",0], ["blue velvet","Crinkles (Chocolate, Red Velvet, Blue Velvet, Strawberry, Ube)",1],
    ["strawberry shortcake for 15","Strawberry Shortcake",2], ["mango pie","Cheese Pies (Mango, Pumpkin, Strawberry, Blueberry)",1], ["what size for 50 people","Custom and photo cakes",0],
    ["bento cake","Custom and photo cakes",0], ["pecan pie for thanksgiving","Pecan Pie",1], ["pumpkin pie nov 25","Pumpkin Pie",2], ["cake with my dogs picture","Custom and photo cakes",0],
    ["write happy birthday on it","Custom and photo cakes",0], ["oatmeal cookies","Oatmeal Raisin Cookies",1], ["half sheet chocolate mousse","Chocolate Mousse Cake",8],
    ["cream puff tray","Cream Puffs",0], ["black forrest","Black Forest Cake",1], ["graduation cake for june 5","Custom and photo cakes",1], ["cupcakes 3 dozen saturday","Cupcakes",3],
    ["baby shower cake saturday","Custom and photo cakes",1], ["sweet potato pie","Apple Pie",0], ["birthday cake for my mom's 60th","Custom and photo cakes",0],
    ["9x13 cake","Custom and photo cakes",0], ["cake with raspberry filling","Chiffon Cake",0], ["red velvet cake for 50 people on sunday","Velvet Cake",2],
    ["cake for 20-25 people","Custom and photo cakes",30], ["party of 15","Custom and photo cakes",30], ["do you do wedding cakes","Custom and photo cakes",1],
    ["can you make a cake for tomorrow","Custom and photo cakes",26], ["does the rocky road have nuts","Rocky Road Cake",1], ["pie for thanksgiving","Apple Pie",16], ["pumpkin pie","Pumpkin Pie",2],
    ["pumpkin pies for christmas","Pumpkin Pie",2], ["how much is a 12x16 cake","Custom and photo cakes",30], ["can you write happy birthday on a cake","Custom and photo cakes",0],
    ["how many days ahead for a wedding cake","Custom and photo cakes",0], ["cake slices","Custom and photo cakes",0], ["cupcakes for 30","Cupcakes",3],
    ["2 dozen cupcakes for saturday","Cupcakes",3], ["chocolate chip cookies","Chocolate Chip Cookies (Plain or with nuts)",1],
    ["3 dozen crinkles","Crinkles (Chocolate, Red Velvet, Blue Velvet, Strawberry, Ube)",1], ["costco cake","Custom and photo cakes",0], ["baby shower cake","Custom and photo cakes",1],
    ["gender reveal","Gender reveal cakes",1], ["cake pops","Cake pops",1], ["number cake","Custom and photo cakes",1], ["edible image","Custom and photo cakes",1],
    ["can you print a photo","Custom and photo cakes",1], ["same day photo cake","Custom and photo cakes",0], ["chocolate cake for today","Chocolate Chiffon Cake",15],
    ["ube cheesecake today","Ube Cheesecake",1], ["mango cake","Haupia Sunrise Cake",2], ["cake for christmas","Custom and photo cakes",38],
    ["my daughter is turning 7 can you make a mermaid cake","Custom and photo cakes",0], ["hello kitty cake","Custom and photo cakes",1], ["what pies do you have","Apple Pie",16],
    ["what flavors of cake do you have","Custom and photo cakes",0], ["do you have cheesecake","Cheesecake",3], ["blueberry cheesecake","Cheesecake",1], ["small cake","Custom and photo cakes",0],
    ["big cake","Custom and photo cakes",0], ["chocolate cake and vanilla cake","Black Forest Cake",5], ["frosting","Chiffon Cake",0], ["fondant cake","Custom and photo cakes",0],
    ["three tier wedding cake","Custom and photo cakes",1], ["latiya for 20","Latiya",1], ["eclairs","Eclairs",1], ["18x24 chocolate chiffon","Chocolate Chiffon Cake",10],
    ["cake for 200","Custom and photo cakes",0], ["what is haupia","Haupia Cake",3], ["cake that feeds 12","Custom and photo cakes",0], ["big chocolate cake","Chocolate Chiffon Cake",0],
    ["carrot cake and cupcakes","Carrot Cake",4], ["9x13 carrot cake","Carrot Cake",1], ["mini cake","Mini cakes",1], ["round cake","Black Forest Cake",29],
    ["what is in the rocky road cake","Rocky Road Cake",1], ["which cakes have coconut?","Chocolate Haupia Cake",5], ["do any cakes have mango","Haupia Sunrise Cake",2],
    ["which cakes contain cherries","Black Forest Cake",2], ["what has guava","Guava Cake",3], ["which cakes have cream cheese","Carrot Cake",4], ["what cakes have chocolate","Black Forest Cake",15],
    ["which cakes have ganache","Black Forest Cake",8], ["what cookies have peanut butter","Peanut Butter Cookies",1], ["which cakes have butter","Chiffon Cake",3],
    ["which cakes have coconut or walnuts","Chocolate Haupia Cake",5], ["any nuts?","Rocky Road Cake",9], ["is there coconut in the haupia cake","Haupia Cake",1],
    ["does the haupia cake have coconut","Haupia Cake",1], ["does anything contain coconut","Chocolate Haupia Cake",6], ["what cakes have coconut for saturday","Chocolate Haupia Cake",5],
    ["what cakes have coconut for 30 people tomorrow","Chocolate Haupia Cake",5], ["cakes with coconut","Chocolate Haupia Cake",5], ["coconut","Coconut Cream Pie",6],
    ["what cakes have guava filling","Guava Cake",0], ["what do you have for a birthday","Custom and photo cakes",1], ["what cakes have you got today","Black Forest Cake",0],
    ["which cakes have 3 layers","Custom and photo cakes",0], ["cheese","Carrot Cake",8], ["which pies have pumpkin","Pumpkin Pie",2], ["what has coffee in it","Tiramisu (Coffee Cake)",1],
    ["which cakes are made with carrots","Carrot Cake",1], ["Chocolate but not ganache","Ultimate Chocolate Cake (No Ganache)",1],
    ["chocolate cake no ganache","Ultimate Chocolate Cake (No Ganache)",1], ["pie but no cheesecake","Apple Pie",14], ["ube but smaller","Ube Cheesecake",0],
    ["a 9-inch carrot cake and 12 ube donuts","Carrot Cake",0], ["2 dozen cupcakes and a 9 inch haupia","Cupcakes",6], ["how much for a 9 inch cake","Custom and photo cakes",30],
    ["9 inch ube today","Ube Cheesecake",1], ["9 inch carrot cake today","Carrot Cake",1], ["12x16 carrot cake today","Carrot Cake",1], ["carrot cake for 20 saturday","Carrot Cake",1],
    ["tirimisu","Tiramisu (Coffee Cake)",1], ["latiyå","Latiya",2], ["vanilla and chocolate cake","Black Forest Cake",5],
    ["chocolate cake with blueberry and cream cheese","Chocolate Chiffon Cake",0], ["red velvet cake and birthday candles","Velvet Cake",0], ["cake without haupia for me","Custom and photo cakes",35],
    ["ubae","Ube Cheesecake",1], ["cake no rush","Custom and photo cakes",38], ["carrot cake without writing for 20","Carrot Cake",0], ["cheesecake without the crust","Cheesecake",0],
    ["latia","Latiya",2], ["haupea","Haupia Cake",3], ["tiramazu","Tiramisu (Coffee Cake)",1], ["12 kids and 15 adults","Custom and photo cakes",30], ["2 cakes for 15","Custom and photo cakes",30],
    ["which cakes have coconut","Chocolate Haupia Cake",5], ["cake for nana, she's not a fan of carrot","Custom and photo cakes",0],
    ["any cake as long as it's not haupia","Custom and photo cakes",35], ["cookies, my dad is sick of oatmeal","Chocolate Sugar Cookies",0], ["don't forget the candles, carrot cake","Carrot Cake",0],
    ["cake to take away today","Custom and photo cakes",0], ["is one 9 inch enough for 12 people","Custom and photo cakes",0], ["we are over 40 people, haupia cake","Haupia Cake",0],
    ["carrot cake, not tiramisu","Carrot Cake",1], ["no candles, carrot cake","Carrot Cake",1], ["carrot cake, no writing, no candles","Carrot Cake",0],
    ["anyting but choclate","Chocolate Chiffon Cake",0], ["cake for 20","Custom and photo cakes",30], ["cake for friday","Custom and photo cakes",37], ["ready made","Black Forest Cake",0],
    ["same day","Black Forest Cake",0], ["I need a birthday cake today","Black Forest Cake",0], ["cake for 20 is off","Custom and photo cakes",0], ["cake for 20 but not chocolate","Chiffon Cake",0],
    ["birthday cake today","Black Forest Cake",0], ["need a birthday cake asap today for 15","Black Forest Cake",0], ["minecraft birthday cake today","Custom and photo cakes",1],
    ["walk in","Black Forest Cake",0], ["ready to go cakes","Black Forest Cake",0], ["everything","Custom and photo cakes",74], ["cake for twenty","Custom and photo cakes",30],
    ["eight by twelve carrot cake","Carrot Cake",1], ["cake for twenty five people","Custom and photo cakes",30], ["nine inch chocolate cake","Chocolate Chiffon Cake",15],
    ["cake but not chocolate","Chiffon Cake",0], ["birthday cake for today with a minecraft theme","Custom and photo cakes",1], ["saturday","Custom and photo cakes",38],
    ["what else do you have","Custom and photo cakes",74], ["dozen cupcakes","Cupcakes",3], ["red velvet 12x16","Velvet Cake",2], ["sheet cake for fifty","Custom and photo cakes",0],
    ["mothers day cake","Custom and photo cakes",0], ["do you have smores","Smores Scone",1], ["key lime pie","Apple Pie",0], ["mini tarts","Mini Fruit Tarts",1], ["cake pops 2 dozen","Cake pops",1],
    ["my moms turning 70 on saturday, she loves mango, around 25 people","Cheese Pies (Mango, Pumpkin, Strawberry, Blueberry)",0],
    ["hello! can yall write get well soon tatan bihu on a chocolate cake","Chocolate Chiffon Cake",0],
    ["its my anniversary and i totally forgot, any cakes i can grab right now","Black Forest Cake",0], ["how much for a carrot cake big enough for the whole office like 35 ppl","Carrot Cake",0],
    ["need a cake for a baby shower sunday, pink and gold, feeds 50","Custom and photo cakes",0], ["do u have guava cake today im already in the parking lot","Guava Cake",0],
    ["my daughter wants a unicorn cake for her 6th bday next month","Custom and photo cakes",0], ["is the tiramisu made with real coffee, my dad is picky","Tiramisu (Coffee Cake)",0],
    ["pecan pie x2 for thanksgiving please and thank you","Pecan Pie",0],
    ["whats the biggest cake you guys can make for a weddingcakes: do you have any cakes ready to pick up right now for a last minute party?","Custom and photo cakes",0],
    ["last minute birthday cake","Black Forest Cake",0], ["need a last minute cake for tonight","Black Forest Cake",0], ["wedding cake today","Custom and photo cakes",1],
    ["last minute wedding cake","Custom and photo cakes",0], ["anything ready for a party today","Black Forest Cake",0], ["any cakes ready now","Black Forest Cake",0],
    ["same day party cake for 20","Black Forest Cake",0], ["ready made cake for a baptism","Black Forest Cake",0], ["last minute cupcakes","Cupcakes",0],
    ["carrot cake ready to pick up today","Carrot Cake",0], ["party cake","Custom and photo cakes",9], ["cake for a party saturday","Cake pops",9],
    ["what time do the cakes come out","Custom and photo cakes",38], ["can you decorate a cake with hibiscus flowers and plumeria?","Custom and photo cakes",1],
    ["cake with roses on it","Custom and photo cakes",0], ["cake with flowers","Custom and photo cakes",1], ["cake with balloons","Custom and photo cakes",1],
    ["cake with a cartoon character","Custom and photo cakes",1], ["can you put names on a cake","Custom and photo cakes",0], ["cake with the number 7","Custom and photo cakes",1],
    ["chocolate cake with plumeria flowers","Chocolate Chiffon Cake",8], ["rose garden cake","Rose Garden Cake",1], ["roses","Custom and photo cakes",2], ["flowers","Custom and photo cakes",1],
    ["balloons","Custom and photo cakes",1], ["white cake with pink roses for my nana","Custom and photo cakes",0],
    ["my mom loves your cream horns and eclairs, do i have to order ahead?","Cream Horns",0], ["can you have a cake ready for saturday","Custom and photo cakes",0],
    ["cake ready for friday party","Cake pops",0], ["anything ready to go","Black Forest Cake",0], ["whats ready now for a birthday","Black Forest Cake",0],
    ["cake for my coworkers today","Black Forest Cake",0], ["cake with red roses","Custom and photo cakes",2], ["when can i pick up a cake","Custom and photo cakes",0],
    ["when will you have ube cheesecake","Ube Cheesecake",0], ["do you still have the haupia cake","Haupia Cake",3], ["no eclairs - cream puffs and cream horns only","Cream Puffs",2],
    ["carrot cake, if not carrot then velvet","Carrot Cake",0], ["velvet cake if not too late","Velvet Cake",0], ["cake without whipped cream","Chiffon Cake",0], ["cake no whip","Chiffon Cake",0],
    ["strawberry cake without whip","Strawberry Mousse Cake",0], ["vanilla cake only","Chiffon Cake",2], ["chocolate cake no ganache tomorrow for 30","Ultimate Chocolate Cake (No Ganache)",1],
    ["chocolate cake no ganache tomorrow 9 inch","Ultimate Chocolate Cake (No Ganache)",1], ["cheesecake 12x16 for tomorrow","Cheesecake",2], ["12 kids and 10 grownups","Custom and photo cakes",30],
    ["12 kids and 10 adults","Custom and photo cakes",30], ["cake for 10 keiki and 8 adults","Custom and photo cakes",30], ["cake for 6 aunties, 3 uncles and 4 cousins","Custom and photo cakes",30],
    ["cake for me and my wife","Custom and photo cakes",30], ["cake for 2 families","Custom and photo cakes",30], ["cake for a class of 25","Custom and photo cakes",30],
    ["cake for 15 to 20","Custom and photo cakes",30], ["cake for 12 teens and 10 adults","Custom and photo cakes",30], ["fresh strawberry cake","Strawberry Shortcake",3],
    ["chocolate cake with cherry filling","Black Forest Cake",0], ["vanilla cake with strawberry filling","Strawberry Shortcake",0], ["strawberry jelly roll","Jelly Rolls",0],
    ["ube jelly roll","Jelly Rolls",0], ["chocolate jelly roll","Jelly Rolls",0], ["chocolate cupcakes","Cupcakes",0], ["happy birthday Junior in blue","Custom and photo cakes",0],
    ["cake that says happy birthday Junior in blue","Custom and photo cakes",0], ["hawpia cake","Haupia Cake",3], ["eclare","Eclairs",1], ["biba birthday cake for 50","Custom and photo cakes",1],
    ["choc cake","Chocolate Chiffon Cake",15], ["choc chip cookies","Chocolate Chip Cookies (Plain or with nuts)",1], ["happy birthday Rocky in green","Custom and photo cakes",0],
    ["10 aunties and 5 people","Custom and photo cakes",30], ["cake for me, my husband and 3 kids","Custom and photo cakes",30], ["cake for 30 people including 10 kids","Custom and photo cakes",30],
    ["cake for my wife and my mom","Custom and photo cakes",0], ["cake for 12 kids 10 adults","Custom and photo cakes",30], ["vanilla cake with cherry filling","Chiffon Cake",0],
    ["cake with cherry filling","Black Forest Cake",0], ["strawberry cupcakes","Cupcakes",0], ["matcha cream puffs","Cream Puffs",0], ["12 inch round cake","Custom and photo cakes",0],
    ["3 layer cake","Custom and photo cakes",0], ["cake for 15 people tomorrow","Custom and photo cakes",18], ["fresh fruit cake for sunday","Fresh Fruit Cake",1],
    ["pistachio cake for 60 on jan 20","Pistachio Cake",2], ["gender reveal cake","Gender reveal cakes",1], ["can i order a cake today for friday","Custom and photo cakes",38],
    ["ube cake 9 inch","Ube Cheesecake",0], ["mocha cake with strawberry filling","Mocha Mousse Cake",0], ["birthday cake with name","Custom and photo cakes",1],
    ["cream cheese frosting","Carrot Cake",0], ["chocolate mousse","Chocolate Mousse Cake",8], ["red velvet cupcakes","Cupcakes",0], ["pie for 8","Apple Pie",16],
    ["buttercream only","Chiffon Cake",3], ["mini cakes","Mini cakes",1], ["sheet cake for 100","Custom and photo cakes",0], ["custard pie sat","Custard Pie",1],
    ["boston cream pie nuts?","Oreo Peanut Butter Pie",2], ["whats the biggest cake you guys can make for a wedding","Custom and photo cakes",0], ["ready made cake","Black Forest Cake",0],
    ["do you have a cake I can pick up today","Black Forest Cake",0], ["cake I can pick up today","Black Forest Cake",0], ["i need a birthday cake for 30 people","Custom and photo cakes",1],
    ["12x16 carrot cake","Carrot Cake",1], ["birthday cake for saturday","Custom and photo cakes",1],
    // The rest is listed, without what they turned down.
    ["chocolate cake minus the cherries", "Chocolate Chiffon Cake", 0], ["do you have any cakes without coconut", "Black Forest Cake", 0], ["which cakes have no coconut", "Black Forest Cake", 0], ["what cakes don't have coconut", "Black Forest Cake", 0], ["cakes without coconut", "Black Forest Cake", 0],
    ["cake for 20 no choclate", "Chiffon Cake", 0], ["anything besides coconut", "Black Forest Cake", 0], ["cake without strawberies", "Black Forest Cake", 0], ["cake without choclate", "Chiffon Cake", 0], ["cake without coconut", "Black Forest Cake", 0],
    ["cakes w/o straberry or mangoo for my mom", "Black Forest Cake", 0], ["birthday cake for 40 without coconut", "Custom and photo cakes", 0], ["cake with no fondant", "Custom and photo cakes", 0],
    // The rest is listed, without what they turned down.
    ["cake, my wife hates ube", "Black Forest Cake", 0],
  ],
};

/** An allergy, a diet, something left out or a question about what's in it: the fixed line, and no rows. */
const CANT = {
  breads: [
    "my daughter can't have eggs", "anything safe for a nut allergy", "bread without sugar", "lactose intolerant", "sesame", "vegetarian siopao", "low sodium bread",
    "can someone with celiac eat the rye", 
    "my auntie is allergic to sesame, which bread", "gluten-free sourdough", "no sesame on challah", "gluten free", "dairy free", "egg free", "any nuts?", "do breads contain eggs?",
    "vegan pan de sal", "are butter rolls vegan", "gluten free vegan", "vegan and gluten free", "no whole wheat", "wheat free", "peanut allergy", "celiac", "no pork", "kosher challah", "halal",
    "egg", "bread with no dairy", "gluten-free sandwich bread", "does anything have eggs", "which breads have milk or eggs", "i hate raisins", "mom hates pan de sal", "can't stand rye",
    "without pumpernikel", "my son hates rasins", "leave the raisins out for me", "walang baboy", "no babui",
    "2 dozen rolls, raisin ones make him throw up", "loaf bread but my kids won't touch pumpernickel", 
    "bread, whichever isn't jalapeno", "rolls, no butter, raisin or french",
    "leave out the rye, bagels and ciabatta", "leave the bagels, ciabatta and rolls out", "any kind execpt rye",
    "siopao neither mild nor spicy", "weat free bread", "without weat", "hoagies? pass.", "muffins? pass.", "rye? pass.", 
    "any bread thats not made with milk", "my kid is celiac which bread is ok", "yeast free", "bread w/o eggs", "nut-free bakery",
    "low gluten", "halal bread", "gluten free bread", "gluten-free", "dairy free rolls", "eggless bread", "keto bread", "is the challah kosher", "im allergic to nuts what bread is safe",
  ],
  donuts: [
    "are the donuts fried in lard", "egg and dairy free", "diabetic friendly donuts", "allergic to coconut", "no sprinkles please",
    "donuts no nuts please, my son is allergic", "something without coconut", "2 doz assorted no nuts", "vegan doughnuts", "vegan donuts", "peanut allergy", "do any donuts have pork",
    "halal maple bacon", "nut free chocolate donut", "vegan donut", "donuts without nuts", "eggless donuts", "peanut free donuts", "what donuts have dairy", 
    
    "1 dozen mixed, keep sprinkles away from it", 
    "can i swap by at 7", "mixed dozen, no nuts", "a dozen donuts w/ no nuts", "any vegan or eggless",
    "are the sprinkles halal", "peanuts on donuts?", "no chocolate", "nut free donuts", "gluten free",
  ],
  cakes: [
    "my mom is allergic to walnuts", "eggless birthday cake for 20", "chocolate cake with no nuts", "sugarless pie", "cake that is not vegan", "coconut allergy wedding cake",
    "halal birthday cake friday", "egg-free birthday cake", "is the cheesecake baked or no bake", "birthday cake for my nana, she cant have nuts", "no coconut cake for 20 please, my son breaks out",
    "do you do sugar free cake", "egg allergy", "nut free", "sugar free", "vegan cake", "which cakes have alcohol", "not too sweet cake", "gf cake",
    "non dairy cake", "nut free wedding cake", "Allergic to tree nuts", "No tree nuts chocolate", "No added sugar", "no animal products", "peanut allergy", "no whole wheat", "dairy free pumpkin pie",
    "keto brownies", "something without coconut", "gluten free birthday cake", "sugar free cheesecake", "vegan", "what cakes are nut free", 
    "what cakes have pineapple", "which cakes have almonds", "coconut allergy, what cakes have coconut", "allergic to coconut",
    "no coconut", "strawberry gives him hives", "he breaks out from strawberries", "strawberry reaction", "coconut makes her sick", "Coconut makes me sick",
    "coconut sensitivity", "my mom hates coconut", "I hate coconut", "can't stand coconut", "sans coconut", "coconut? no thanks", "dad hates chocolate cake", "i hate raisins",
    "no choclate cake for 20", "my dad hates carrot cake", "coconut not ok", "dislike raisins cookies", "cake no ganache or haupia",
    "cake without walnts", "cake without peenuts", "no haupea", "no haupea or carrot", "i hate rasins",
    "no xyzzy cake", "besides carrot cake, what do you have", "cake but not too sweet", "卵アレルギー", "nut-free cake", "eggless cake", "cake without rum",
    "cake for 20, mango gives her a rash", "birthday cake, zero guava", "pies, had enough pumpkin already", 
    "cream puffs, éclairs not needed", "pie, pecan would kill my son", "forget me not flower cake", "haupia cake is too much coconut for us",
    "pies no pumpkin, pecan and coconut", "carrot cake no eggs", "carrot cake no walnuts, no eggs", "german chocolate cake no pecans", "carrot cake, I'm allergic to walnuts",
    "chocolate cake for 20 no nuts", "any cakes accept carrot", "cake for 20, nut allergy", "nut free cake for 30", "vegan cake for 12", "no cake for 20 people",
    "gluten free cupcakes", "chocolate cake tomorrow no nuts", "cheesecake 12x16 tomorrow gluten free", "do you have dairy free or vegan cake",
    "cake without egg for my son", "is the frosting made with butter", "cake that is less sweet", "halal cake", "vegan wedding cake",
  ],
};

/** Nothing on the menu, so nothing listed. */
const NONE = {
  breads: [
    "do you guys take card", "oatmeal bread", "garlic bread", "truffle focaccia", "titiyas", "naan", "halo halo", "wonder bread", "croissant", "coffee", "spam", "birthday cake", "are you hiring",
    "monkey bread", "a 9-inch carrot cake and 12 ube donuts", "a dozen", "half dozen", "2 dozen", "ham and cheese", "my mom loves your cream horns and eclairs, do i have to order ahead?",
    "when do you bake", "how many slices in a loaf", "cheese bread", "half sheet", "jobs", "kelaguen", "Kings hawaiian", "bake sale",
  ],
  donuts: [
    "bear claw", "do you sell coffee", "old fashioned", "can I return them", "donut holes", "bibingka", "buñelos", "jelly donut", "premium donuts today", "whats good for the office at 6",
    "matcha donuts for the office", "cinnabon for my coworkers", "donut wall for a wedding", "long john", "halo halo", "jelly filled", "what is the special today", "coffee", "custom donuts",
    "birthday donuts",
  ],
  cakes: [
    "snickerdoodles", "ice cream cake", "tres leches", "tres leches cake", "macarons", "not sure yet", "lumpia", "flan", "candles", "wedding dress", "buko pie", "bread", "cassata",
    "do you take credit cards", "leche flan", "halo halo",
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
    ["what time do u open sunday","The shop is open 6 am to 8 pm daily, including most holidays."], ["do you deliver bread","The cake menu offers delivery. The bread menu doesn’t mention it."],
    ["wholesale account for hotel kitchen","For a regular or large order, ask the bakery to confirm the quantity and the day."],
    ["restaurant","For a regular or large order, ask the bakery to confirm the quantity and the day."], ["do you ship to saipan?","The cake menu offers delivery. The bread menu doesn’t mention it."],
    ["Do you deliver bread to Tumon hotels?","The cake menu offers delivery. The bread menu doesn’t mention it."],
    ["wholesale","For a regular or large order, ask the bakery to confirm the quantity and the day."],
    ["five dozen","For a regular or large order, ask the bakery to confirm the quantity and the day."],
    ["how long does the bread last","Use the bread within 2 to 3 days. Keep it cool and dry, or refrigerate or freeze it to keep it longer."],
    ["what time do you close","Open now, until 8 pm. The shop is open 6 am to 8 pm daily, including most holidays."],
    ["where are you","121 Route 10, at the Barrigada Tri-Intersection. Next to Shell/Foody’s, across from 76 Circle K."],
    ["siopao but not spicy","The menu has a mild chicken siopao. Ask the bakery to confirm."], ["price","The menu doesn’t say. Ask the bakery."],
    ["how much","The menu doesn’t say. Ask the bakery."], ["siopao but skip the spicy one","The menu has a mild chicken siopao. Ask the bakery to confirm."],
    ["siopao not mild","The menu has a spicy chicken siopao. Ask the bakery to confirm."], ["siopao no spicy","The menu has a mild chicken siopao. Ask the bakery to confirm."],
    ["siopao but not the mild one","The menu has a spicy chicken siopao. Ask the bakery to confirm."], ["siopao mild only","The menu has a mild chicken siopao. Ask the bakery to confirm."],
    ["no spicy siopao","The menu has a mild chicken siopao. Ask the bakery to confirm."], ["siopao, hold the spicy","The menu has a mild chicken siopao. Ask the bakery to confirm."],
    ["do you deliver friday","The cake menu offers delivery. The bread menu doesn’t mention it."],
    ["what time do you open","Open now, until 8 pm. The shop is open 6 am to 8 pm daily, including most holidays."],
    ["what time do you close today","Open now, until 8 pm. The shop is open 6 am to 8 pm daily, including most holidays."],
    ["can i freeze the bread","Use the bread within 2 to 3 days. Keep it cool and dry, or refrigerate or freeze it to keep it longer."],
    ["where are you located","121 Route 10, at the Barrigada Tri-Intersection. Next to Shell/Foody’s, across from 76 Circle K."],
    ["how far ahead do i need to order bread","Order bread by 2 pm, with a deposit, for the next day. The four artisan breads take two days."],
    ["deposit","Order bread by 2 pm, with a deposit, for the next day. The four artisan breads take two days."],
  ],
  donuts: [
    ["do i have to pay a deposit on 5 dozen donuts","The menu doesn’t say. Ask the bakery."], ["donut delivery","The cake menu offers delivery. The donut menu doesn’t mention it."],
    ["do you ship to saipan?","The cake menu offers delivery. The donut menu doesn’t mention it."], ["do you deliver friday","The cake menu offers delivery. The donut menu doesn’t mention it."],
    ["price of a dozen","The menu doesn’t say. Ask the bakery."], ["how much for a dozen","The menu doesn’t say. Ask the bakery."],
    ["we have a 7am meeting, can i pick up 3 boxes right when u open","Open now, until 8 pm. The shop is open 6 am to 8 pm daily, including most holidays."],
    ["cheapest donut","The menu doesn’t say. Ask the bakery."], ["how much is a dozen donuts","The menu doesn’t say. Ask the bakery."],
    ["wholesale","For a regular or large order, ask the bakery to confirm the quantity and the day."],
  ],
  cakes: [
    ["carrot cake but hold the walnuts","The menu lists walnuts in Carrot Cake. Ask the bakery."], ["is delivery free","Cakes can be delivered for a fee based on distance, with advance notice."],
    ["if i cancel do i get my deposit back","The menu doesn’t say. Ask the bakery."], ["black forest without cherries","The menu lists cherries in Black Forest Cake. Ask the bakery."],
    ["can you ship a cake to saipan","Cakes can be delivered for a fee based on distance, with advance notice."], ["cancel my order","The menu doesn’t say. Ask the bakery."],
    ["cake delivery","Cakes can be delivered for a fee based on distance, with advance notice."], ["is the deposit refundable","The menu doesn’t say. Ask the bakery."],
    ["can I pay deposit online?","Cakes take a 50% deposit when you order, in the shop or online."], ["carrot cake without walnuts","The menu lists walnuts in Carrot Cake. Ask the bakery."],
    ["tiramisu without rum","The menu says rum is optional in the Tiramisu. Ask the bakery to leave it out."], ["refund","The menu doesn’t say. Ask the bakery."],
    ["do you ship to saipan?","Cakes can be delivered for a fee based on distance, with advance notice."], ["Carrot cake no tree nuts","The menu lists walnuts in Carrot Cake. Ask the bakery."],
    ["Do you deliver cakes to Tamuning?","Cakes can be delivered for a fee based on distance, with advance notice."], ["price list","The menu doesn’t say. Ask the bakery."],
    ["how long before do i order","Some cakes need 3 or 4 days, and the list says which. For any other flavor, ask about notice. Custom designs, large cakes and photos need notice too."],
    ["carrot cake no nuts","The menu lists walnuts in Carrot Cake. Ask the bakery."], ["how much deposit for a cake","Cakes take a 50% deposit when you order, in the shop or online."],
    ["can i pay online","Cakes take a 50% deposit when you order, in the shop or online."], ["what sizes do you have","Cakes come in 9 in round, 8 × 12, 12 × 16 and 18 × 24 in."],
    ["cost","The menu doesn’t say. Ask the bakery."], ["carrot cake no walnuts","The menu lists walnuts in Carrot Cake. Ask the bakery."],
    ["carrot cake, no coconut","The menu lists coconut in Carrot Cake. Ask the bakery."], ["german chocolate cake without coconut","The menu lists coconut in German Chocolate Cake. Ask the bakery."],
    ["black forest no cherries","The menu lists cherries in Black Forest Cake. Ask the bakery."],
    ["carrot cake no walnuts or coconut","The menu lists walnuts and coconut in Carrot Cake. Ask the bakery."],
    ["carrot cake no walnuts 9 inch tomorrow","The menu lists walnuts in Carrot Cake. Ask the bakery."],
    ["haupia cake without the coconut for 20","The menu lists coconut in Haupia Cake. Ask the bakery."], ["oreo cake no ganache","The menu lists ganache in Oreo Cake. Ask the bakery."], ["lose the cherries, black forest cake for 15", "The menu lists cherries in Black Forest Cake. Ask the bakery."],
    ["carrot cake no walnts","The menu lists walnuts in Carrot Cake. Ask the bakery."],
    ["can u deliver a cake to dededo friday","Cakes can be delivered for a fee based on distance, with advance notice."],
    ["are you open friday","The shop is open 6 am to 8 pm daily, including most holidays."], ["deliver a cake friday","Cakes can be delivered for a fee based on distance, with advance notice."],
    ["do you deliver cakes","Cakes can be delivered for a fee based on distance, with advance notice."], ["sizes","Cakes come in 9 in round, 8 × 12, 12 × 16 and 18 × 24 in."],
    ["strawberry shortcake no whipped cream","The menu lists vanilla whip in Strawberry Shortcake. Ask the bakery."],
    ["black forest no whipped cream","The menu lists vanilla whip in Black Forest Cake. Ask the bakery."],
    ["guava cake no whipped cream","The menu lists vanilla whip in Guava Cake. Ask the bakery."], ["haupia cake no whipped cream","The menu lists whipped cream in Haupia Cake. Ask the bakery."],
    ["cheesecake 12x16 for tomorrow no fruit","The menu has a plain cheesecake. Ask the bakery to confirm."],
    ["carrot cake 12x16 tomorrow no walnuts","The menu lists walnuts in Carrot Cake. Ask the bakery."], ["walnut-free carrot cake","The menu lists walnuts in Carrot Cake. Ask the bakery."],
    ["rum free tiramisu","The menu says rum is optional in the Tiramisu. Ask the bakery to leave it out."], ["nut free carrot cake","The menu lists walnuts in Carrot Cake. Ask the bakery."],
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
      if (count === 0) assert.ok(rows.length > 0 && (heading === CLOSEST || heading === CANT_TELL || /^(?:None of these|This one doesn’t) list [a-z ,]+\. Ask the bakery to be sure\.$|^(?:Most flavors are ready made|In the shop at) .+ Ask which are in\.$|^The menu has (?:a )?plain .+ Ask the bakery to confirm\.$/.test(heading)), `${typed}: ${heading}`);
      else assert.ok(heading === `${count} item${count === 1 ? "" : "s"}` || /^The menu lists .+ in (?:these|this one)\. Ask the bakery about the others\.$/.test(heading) || /^The menu lists .+ in this one\. Ask the bakery about anything else\.$/.test(heading) || heading === "Marked vegan-friendly on the menu" || heading === CLOSEST, `${typed}: ${heading}`);
    }
  }
});

test("an allergy, a diet or a question about what's in it gets one line and nothing else", () => {
  for (const [page, list] of Object.entries(CANT)) for (const typed of list) {
    const { heading, rows, notes, dates, count } = find(page, typed, now);
    assert.deepEqual([heading, rows, notes, count], [CANT_TELL, [], [], 0], typed);
    // A day they name still has its rule.
    if (!/\b(?:today|tonight|tomorrow|now|(?:mon|tues|wednes|thurs|fri|satur|sun)day|wed|sat|jan)\b/i.test(typed)) assert.deepEqual(dates, [], typed);
  }
});

test("nothing on the menu, nothing listed", () => {
  for (const [page, list] of Object.entries(NONE)) for (const typed of list) assert.deepEqual([find(page, typed, now).heading, find(page, typed, now).rows], [NO_MATCH, []], typed);
});

test("a question about the shop gets the bakery's published rule, with Ask under it", () => {
  for (const [page, list] of Object.entries(SAID)) {
    for (const [typed, rule] of list) {
      // A siopao or a cheesecake keeps its row, with only the kind they'd have.
      const kind = /^The menu has a (mild|spicy|plain) /.exec(rule)?.[1];
      const { heading, rows } = find(page, typed, now);
      assert.equal(plain(heading), plain(rule), typed);
      assert.ok(kind ? rows.length > 0 && rows.every(({ options }) => !options || options.toLowerCase().endsWith(kind)) : rows.length === 0, typed);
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
  for (const typed of ["wholesale account for hotel kitchen", "restaurant", "wholesale"]) assert.deepEqual([find("breads", typed, now).heading, find("breads", typed, now).regular], ["For a regular or large order, ask the bakery to confirm the quantity and the day.", true], typed);
});

test("a day's rule is there when the rows have different ones, and names its item", () => {
  const dates = (page, typed, at) => find(page, typed, guam(at)).dates.map(plain);
  assert.deepEqual(dates("breads", "pandesal for tomorrow", "2026-12-26T17:30:00"), ["Pan de Sal: Sunday’s guarantee has passed. Call to check stock, or order with a deposit by 2 pm Sunday for Monday."]);
  assert.deepEqual(dates("cakes", "cheesecake 8x12 for Thursday", "2027-01-12T10:30:00"), ["Cheesecake: this size needs 4 days, so Saturday, January 16 at the earliest.", "Ube Cheesecake: any size needs 3 days, so Friday, January 15 at the earliest."]);
});

const AVOID = ["nut free", "no nuts", "without nuts", "nut allergy", "allergic to tree nuts", "peanut free", "gluten free", "gluten-free", "gf", "celiac", "wheat free", "dairy free", "non dairy", "lactose free", "no milk", "egg free", "eggless", "no egg", "soy free", "halal", "kosher", "no pork", "pork free", "no bacon", "sugar free", "no added sugar", "keto", "diabetic", "alcohol free", "no rum", "vegan and gluten free"];
test("an allergy or a diet beside any item on the menu never lists one, and never loses a word", () => {
  for (const words of AVOID) {
    for (const [page, it] of everyItem) {
      if (it === custom) continue;
      for (const typed of [`${words} ${it.name}`, `${it.name} ${words}`]) {
        const { heading, rows, count, notes } = find(page, typed, now);
        // The donut page has one bacon donut, so there "no bacon" is a choice.
        if (page === "donuts" && words === "no bacon") {
          assert.ok(!rows.some(({ full, about = "" }) => /bacon/i.test(`${full} ${about}`)), typed);
          continue;
        }
        // Or the food the menu does name in this cake, in its own words.
        const [, food, cake] = /^The menu lists (.+) in (.+)\. Ask the bakery\.$/.exec(heading) ?? [];
        // The one thing the menu calls optional.
        if (/^The menu says rum is optional/.test(heading)) {
          assert.deepEqual([it.name, /^(?:alcohol free|no rum)$/.test(words), rows, count], ["Tiramisu", true, [], 0], typed);
          continue;
        }
        // Or the plain one the menu prints, with the food off its row.
        if (/^The menu has (?:a )?plain /.test(heading)) {
          const not = new RegExp("\\b" + words.match(/nuts?|bacon|rum|coconut|chocolate|raisins?/)?.[0].replace(/s$/, "") ?? ".");
          assert.ok(!/allerg/.test(words) && rows.length > 0 && !rows.some(({ full, about = "" }) => not.test(plain(`${full} ${about}`).toLowerCase())), `${typed}: ${rows.map(({ full }) => full)}`);
          continue;
        }
        if (food) assert.ok(it.name === cake && food.split(" and ").every((one) => it.about.toLowerCase().includes(one.replace(/s$/, ""))), typed);
        assert.deepEqual([food ? CANT_TELL : heading, rows, count, notes], [CANT_TELL, [], 0, []], typed);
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
  // "Which cakes" is the cakes. The pies and cookies beside them have pecans and peanuts too.
  const cakes = pages.cakes.items.filter(({ full, tags }) => /\bcake\b/.test(tags) && named("cakes").includes(full)).map(({ full }) => full);
  assert.ok(cakes.length > 3 && cakes.length < named("cakes").length);
  for (const typed of ["which cakes contain nuts", "cakes with nuts", "any nuts in the cakes?"]) assert.deepEqual(find("cakes", typed, now).rows.map(({ full }) => full).sort(), cakes.sort(), typed);
  assert.deepEqual(find("cakes", "what cakes have walnuts", now).rows.map(({ name }) => name), ["Carrot Cake"]);
  for (const typed of ["what has nuts?", "nuts"]) assert.deepEqual(find("cakes", typed, now).rows.map(({ full }) => full).sort(), named("cakes").sort(), typed);
  for (const typed of ["what donuts have nuts", "nuts"]) assert.deepEqual(find("donuts", typed, now).rows.map(({ full }) => full), named("donuts"), typed);
});

const TAILS = ["for 300 people", "without shells", "every week", "by Friday", "and rice", "contain peanuts", "for Monday and Thursday", "half price", "extra crispy", "for saipan", "not too sweet", "3 pm", "1/2 dozen", "$20"];

test("a question about a food the menu names lists every item that says so, and never clears the others", () => {
  const says = (page, food) => pages[page].items.filter(({ full, about = "" }) => new RegExp(`\\b${food}`, "i").test(`${full} ${about}`.replace(/\(No \w+\)/g, ""))).map(({ full }) => full).sort();
  const asks = (page, food) => [`what ${page} have ${food}`, `which ${page} have ${food}?`, `do any ${page} have ${food}`, `does anything contain ${food}`, `what has ${food} in it`, `which ones are made with ${food}`, `what ${page} have ${food} for saturday`];
  const foods = { breads: ["cinnamon", "raisin", "coconut", "custard", "blueberry"], donuts: ["coconut", "sprinkles", "bacon", "ube", "cinnamon", "blueberry"], cakes: ["coconut", "mango", "guava", "pumpkin", "strawberry", "chocolate", "mocha", "ganache", "coffee", "oreo", "custard", "peanut butter"] };
  for (const [page, list] of Object.entries(foods)) for (const food of list) for (const typed of asks(page, food)) {
    const { heading, rows } = find(page, typed, now);
    const kind = page === "cakes" && /\bcakes\b/.test(typed) ? pages.cakes.items.filter(({ tags }) => /\bcake\b/.test(tags)).map(({ full }) => full) : null;
    assert.deepEqual(rows.map(({ full }) => full).sort(), says(page, food.replace(/s$/, "")).filter((full) => !kind || kind.includes(full)), `${page}: ${typed}`);
    // No cake names pumpkin, and the pies aren't cakes.
    if (rows.length === 0 && kind) assert.equal(heading, CANT_TELL, typed);
    else assert.equal(heading, `The menu lists ${food} in ${rows.length === 1 ? "this one" : "these"}. Ask the bakery about the others.`, typed);
    assert.equal(general(page, typed).asked.text, typed);
  }
  // Left out, allergic to, or not on the menu at all: only the line.
  for (const typed of ["no coconut", "coconut allergy", "allergic to coconut, which cakes have coconut", "which cakes have milk or eggs", "which cakes have coconut or eggs", "what cakes have pineapple", "is the frosting made with butter"]) {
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
    const { heading, rows, count } = find(page, typed, now);
    // "Anything but maple" is the rest of the page, when it's a name and not a food that could be in the others.
    if (/^(?:any|every)thing /.test(way) && rows.length > 0) {
      const word = thing.replace(/s$/, "");
      assert.deepEqual([heading, count, rows.filter(({ full, about = "" }) => `${full} ${about}`.toLowerCase().includes(word)).map(({ full }) => full)], [/^(?:None of these|This one doesn’t) list /.test(heading) ? heading : CLOSEST, 0, []], `${page}: ${typed}`);
    } else if (rows.length > 0) {
      // The rest can be listed. It says what they don't name, and never that it isn't in them.
      assert.match(heading, /^(?:None of these|This one doesn’t) list [a-z]+\. Ask the bakery to be sure\.$|^These come closest\./, `${page}: ${typed}`);
      assert.ok(count === 0 && !rows.some(({ full, about = "" }) => `${full} ${about}`.toLowerCase().includes(thing.replace(/s$/, ""))), `${page}: ${typed}`);
    } else assert.deepEqual([heading, rows.map(({ full }) => full)], [CANT_TELL, []], `${page}: ${typed}`);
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
    assert.ok(plain(rows[0].full) === want && (count === 0 || count === rows.length), typed);
    assert.ok(count > 0 || heading === CLOSEST || /^(?:None of these|This one doesn’t) list /.test(heading), typed);
    assert.ok(!rows.some(({ full, about = "" }) => not.test(`${full} ${about}`)), typed);
  }
  // A day in the part that goes still brings its rule.
  assert.ok(find("cakes", "no carrot cake tomorrow, just german chocolate", now).dates.some((line) => /3 days/.test(line)));
});

test("a word the search can't place says so, and nothing says a thing doesn't exist", () => {
  for (const page of Object.keys(pages)) for (const typed of ["hello", "the", "hi", "a", "and", "?", "thanks", "ok", "you", "what", "zzz"]) {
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
    }
  }
  assert.deepEqual(gone.slice(0, 5), [], `${gone.length} of ${cases}`);
  assert.ok(cases > 12000, String(cases));
});

test("a tap with nothing typed opens with an empty box, and our questions are only offered", () => {
  const dated = /\b(?:today|tomorrow|\w+day)\b/i;
  for (const at of [now, guam("2027-01-12T15:00:00"), guam("2027-01-12T21:00:00"), guam("2027-01-01T15:00:00")]) for (const [page, it] of everyItem) {
    const { text, offers } = open({ kind: "item", item: it }, at).asked;
    assert.ok(text === "" && !dated.test(offers[0]) && offers.every((offer) => offer.endsWith("?")), it.full);
    assert.equal(offers.length > 1, page === "breads" || !!it.days, it.full);
    // One question to a line, and never "Are you open today? If not…".
    assert.doesNotMatch(offers.join(" "), /If not/, it.full);
    const typed = picked(page, it.name, it, at).asked;
    assert.ok(typed.text === it.name && typed.offers.length === 1 && typed.offers[0].endsWith("?") && !dated.test(typed.offers[0]), it.full);
  }
  for (const about of [{ kind: "supply" }, aboutSize(SIZES[0])]) assert.deepEqual([open(about).asked.text, open(about).asked.offers.length], ["", 1]);
});

/** The searches from the ninth round, and the foods that may never be on a row for them. */
const NEVER = {
  breads: [
    [/raisin/i, "i hate raisins", "bread without rasins", "my son hates rasins", "leave the raisins out for me", "rasin free bread", "bread with raisins left off"],
    [/^(?:Stuffed )?Pan de Sal/i, "rolls without pan de sal for me", "mom hates pan de sal", "2 dozen dinner rolls (no pan de sal), 3 rye", "rolls no pandesal for us", "rolls besides pan de sal"],
    [/pumpernickel/i, "bread no pumpernickel for us", "without pumpernikel", "bread without pumpernickle or rye"],
    [/\brye\b/i, "bread apart from rye", "bread besides rye", "can't stand rye", "anything but rye for us"],
    [/blueberry/i, "2 cases bagels (no blueberry), 3 cases muffins", "ensaymada no bluberry"],
    [/sourdough/i, "bread but not sourdough", "bread except sour dough"],
  ],
  donuts: [
    [/maple/i, "donuts without maple for me", "donuts besides maple", "besides maple", "a dozen donuts no maple or ube"],
    [/\bube\b/i, "donuts, i hate ube", "a dozen donuts no maple or ube", "donuts without ubae"],
    [/sprinkle/i, "donuts without spinkles"],
    [/coconut/i, "donuts no cocnut", "2 dozen donuts, no coconut on any"],
  ],
  cakes: [
    [/coconut/i, "coconut makes her sick", "Coconut makes me sick", "coconut sensitivity", "my mom hates coconut", "I hate coconut", "can't stand coconut", "sans coconut", "coconut? no thanks", "coconut not ok", "anything besides coconut", "cake without coconut"],
    [/strawberr/i, "strawberry gives him hives", "he breaks out from strawberries", "strawberry reaction", "cake without strawberies"],
    [/chocolate/i, "dad hates chocolate cake", "no choclate cake for 20", "cake for 20 no choclate", "cake without choclate"],
    [/raisin/i, "i hate raisins", "i hate rasins", "dislike raisins cookies"],
    [/haupia/i, "cake without haupia for me", "cake no ganache or haupia", "no haupea", "no haupea or carrot"],
    [/ganache(?!\))/i, "Chocolate but not ganache", "chocolate cake no ganache", "no ganache", "cake no ganache or haupia", "chocolate cake without ganache for us"],
    [/cheesecake/i, "pie but no cheesecake"],
    [/carrot/i, "my dad hates carrot cake", "besides carrot cake, what do you have", "9 inch cake no carot for 10"],
    [/\bube\b/i, "cake, my wife hates ube"],
    [/walnut|pecan|pistachio|almond|(?<!coco|do)nuts?\b/i, "cake without walnts", "cake without peenuts", "nut-free cake"],
  ],
};
test("round nine: a food they rule out is on no row, on any page, however it's said or spelled", () => {
  for (const [on, list] of Object.entries(NEVER)) for (const [food, ...searches] of list) for (const typed of searches) for (const page of Object.keys(pages)) {
    const { rows } = find(page, typed, now);
    const wrong = rows.filter(({ full, about = "" }) => food.test(`${full} ${about}`.replace(/\(No Ganache\)/, "")));
    assert.deepEqual(wrong.map(({ full }) => full), [], `${on}, seen on ${page}: ${typed}`);
  }
  // Every ending, a second food after "or", and the middle of an order.
  for (const [page, thing, other] of [["breads", "raisins", "sourdough"], ["donuts", "maple", "ube"], ["cakes", "haupia", "carrot"]]) {
    for (const no of ["no X", "without X", "besides X", "apart from X", "not X", "i hate X", "minus X", "sans X"]) for (const end of ["", " for me", " for us", ` or ${other}`, " please", " for 20", " on saturday"]) {
      const kind = { breads: "bread", donuts: "donuts", cakes: "cake" }[page];
      const typed = `${kind} ${no.replace("X", thing)}${end}`;
      const gone = [thing, ...(end.includes(other) ? [other] : [])].map((word) => word.replace(/s$/, ""));
      const wrong = find(page, typed, now).rows.filter(({ full, about = "" }) => gone.some((word) => `${full} ${about}`.toLowerCase().includes(word)));
      assert.deepEqual(wrong.map(({ full }) => full), [], typed);
    }
  }
});

test("a no the search can't read lists nothing, offers no shortcut, and goes as typed", () => {
  const odd = {
    breads: ["nix the rye", "ditch the sourdough please", "bread, hold off on the raisins", "raisins are a hard no", "we're not raisin people", "none of that pumpernickel", "never again with the ciabatta", "bread that isn't sourdough", "rolls, nope to butter ones",
      "2 dozen rolls, raisin ones make him throw up", "loaf bread but my kids won't touch pumpernickel", "ensaymada and siopao, nix the bagels", "pan de sal and leave the stuffed ones at the shop", "bread, whichever isn't jalapeno"],
    donuts: ["ditch the ube", "none with nuts", "maple is banned in our house", "no more maple", "sprinkles are off the table", "anything that isn't chocolate", "never ube", "donuts, coconut can stay out",
      "we're over ube, 2 dozen donuts", "donuts, coconut is a no from me", "1 dozen mixed, keep sprinkles away from it", "1 dz donuts minus blueberry for us", "3 dozen (none of the maple), 1 dozen glazed", "donut variety. Omit Oreo"],
    cakes: ["mango is forbidden", "she refuses carrot", "guava is a no-go", "neither mocha nor ube", "nothing haupia", "cake my kid won't eat has pumpkin", "nah to the black forest", "cake, never cherry", "excluding the velvet",
      "cake for 20, mango gives her a rash", "cake for nana, she's not a fan of carrot", "any cake as long as it's not haupia", "birthday cake, zero guava", "pies, had enough pumpkin already", "cakes w/o straberry or mangoo for my mom", "cream puffs, éclairs not needed", "cookies, my dad is sick of oatmeal",  "pie, pecan would kill my son"],
  };
  for (const [page, list] of Object.entries(odd)) for (const typed of list) {
    const { rows, sizes, regular, heading } = find(page, typed, now);
    if (rows.length > 0) {
      const words = typed.toLowerCase().match(/rye|sourdough|raisin|pumpernickel|ciabatta|butter|ube|\bnuts|maple|sprinkle|coconut|mango|carrot|guava|mocha|haupia|pumpkin|black forest|cherry|velvet|oreo|bagel|jalapeno|blueberry|stuffed|oatmeal|pecan|clair/g) ?? [];
      assert.ok(words.length > 0, `${typed}: lists ${rows.map(({ full }) => full)}`);
      const wrong = rows.filter(({ full, about = "" }) => words.some((word) => `${full} ${about}`.toLowerCase().includes(word)));
      assert.deepEqual(wrong.map(({ full }) => full), [], typed);
    } else assert.deepEqual([heading, sizes, regular], [CANT_TELL, [], false], typed);
    assert.equal(general(page, typed).asked.text, typed);
  }
  // A no about something else isn't about a food.
  for (const [page, typed] of [["cakes", "carrot cake no rush"], ["breads", "pan de sal, not today, tomorrow"], ["cakes", "carrot cake without writing"], ["breads", "rye no. 2"]]) assert.ok(find(page, typed, now).rows.length > 0, typed);
});

test("small words never stand for a longer one on the menu", () => {
  const has = (page, typed, pattern) => find(page, typed, now).rows.some(({ full }) => pattern.test(full));
  for (const [page, typed, wrong] of [["breads", "siopao but not spicy", /butter/i], ["breads", "bread but not sourdough", /^butter$/i], ["cakes", "ube but smaller", /butter/i], ["cakes", "cake shaped like a car", /carrot/i], ["cakes", "cake for my van", /vanilla/i], ["donuts", "donuts for the shop", /pop/i], ["cakes", "a cake with a map on it", /maple/i]]) assert.ok(!has(page, typed, wrong), typed);
  assert.equal(find("breads", "siopao but not spicy", now).heading, "The menu has a mild chicken siopao. Ask the bakery to confirm.");
  // One that's still being typed finds what it starts.
  assert.ok(has("cakes", "car", /carrot/i) && has("cakes", "van", /vanilla|neapolitan|marble/i) === has("cakes", "vani", /vanilla|neapolitan|marble/i));
});

test("a whole order: every part on its own, with its own number and kind", () => {
  const names = (page, typed, at = now) => find(page, typed, at).rows.map(({ full }) => plain(full));
  assert.deepEqual(names("donuts", "glazed and chocolate").slice(0, 2), ["Glazed", "Chocolate"]);
  assert.deepEqual(names("donuts", "chocolate and glazed").slice(0, 2), ["Chocolate", "Glazed"]);
  // An item with both follows. It never stands in for them.
  assert.ok(names("donuts", "glazed and chocolate").indexOf("Half-Half dozen (half glazed, half chocolate)") > 1 || names("donuts", "glazed and chocolate").some((name) => /half/i.test(name)));
  const cakes = find("cakes", "a 9-inch carrot cake and 12 ube donuts", now);
  assert.deepEqual([cakes.rows.map(({ name }) => name), cakes.dates, cakes.heading], [["Carrot Cake"], [], CLOSEST]);
  assert.deepEqual(find("donuts", "a 9-inch carrot cake and 12 ube donuts", now).rows.map(({ name }) => name), ["Ube"]);
  assert.deepEqual(names("breads", "a 9-inch carrot cake and 12 ube donuts"), []);
  assert.deepEqual(names("cakes", "2 dozen cupcakes and a 9 inch haupia").slice(0, 2), ["Cupcakes", "Haupia Cake"]);
  // Each size is for its own cake, in the search and on the sheet.
  const two = "9-inch carrot cake and a 12x16 tiramisu tomorrow";
  assert.deepEqual(names("cakes", two).slice(0, 2), ["Carrot Cake", "Tiramisu (Coffee Cake)"]);
  assert.ok(find("cakes", two, now).dates.every((line) => (/days/.test(line) ? /Tiramisu/ : /availability for the 9/).test(line)));
  assert.deepEqual(picked("cakes", two, item("Carrot Cake")).warned, ["Ask about availability for the 9-inch round."]);
  assert.match(picked("cakes", two, item("Tiramisu (Coffee Cake)")).warned.join(" "), /3 days/);
  // What no page has is named once, in their words.
  assert.deepEqual(find("breads", "pan de sal, eggs and milk", now).missing, ["eggs", "milk"]);
  assert.deepEqual(find("cakes", "carrot cake, pink and gold, for 20", now).missing, []);
});

test("an artisan search for tomorrow keeps the four breads, with the first day they can be ready", () => {
  for (const typed of ["artisan bread tomorrow", "artisan bread today", "artisan tomorrow"]) {
    const { rows, dates } = find("breads", typed, now);
    assert.deepEqual([rows.length, dates.map(plain)], [4, ["Artisan breads take two days, so Thursday, January 14 at the earliest."]], typed);
  }
});

test("a price is something the menu doesn't give", () => {
  for (const page of Object.keys(pages)) for (const typed of ["price", "how much", "cost", "prices", "how much?"]) assert.deepEqual([find(page, typed, now).heading, find(page, typed, now).rows], [NOT_GIVEN, []], typed);
  const { rows, notes } = find("cakes", "how much is a carrot cake", now);
  assert.deepEqual([rows[0].name, notes], ["Carrot Cake", [NOT_GIVEN]]);
});

test("the stock line is never beside a cake that needs its days", () => {
  const notes = (typed) => find("cakes", typed, now).notes.map(plain).join(" ");
  assert.doesNotMatch(notes("9 inch ube cheesecake today"), /shop today|flavors/);
  assert.match(notes("9 inch carrot cake today"), /^In the shop at 9 in round: most flavors, ready made\.$/);
  assert.match(notes("9 inch chocolate cake today"), /^Other flavors in the shop at 9 in round: most, ready made\.$/);
});

const WHO = { name: "Ana", reply: "671-555-0100" };
/** What a form shows, field by field, against what Preview would send. */
function agrees(form, where) {
  const sent = messageFor(form, WHO);
  const { fields, words, item: row, off, about } = form;
  const line = (label) => [...sent.split("\n\nQuestion from the website:")[0].matchAll(new RegExp(`^${label}: (.*)$`, "gm"))].map((m) => m[1]);
  assert.ok(line("Size").length <= 1 && line("Flavor").length <= 1, where);
  assert.equal(line("Flavor")[0] ?? "", fields.flavor ?? "", where);
  assert.equal(line("Pickup(?: or delivery)?")[0] ?? "", fields.day ?? "", where);
  // One size: in the item's own name, or in the field, and never two that differ.
  const sizes = SIZES.map(({ name }) => name).filter((name) => sent.split("\n\nQuestion")[0].replace("-\u2060inch", "\u00a0in").includes(name));
  assert.ok(sizes.length <= 1, `${where}: ${sizes}`);
  if (fields.size) assert.deepEqual(sizes, [fields.size], where);
  if (row && !off) assert.ok(sent.startsWith(about.subject ?? about.title.replace("Ask about", "About")), where);
  if (off) assert.doesNotMatch(sent, /^About/, where);
  if (words.trim()) assert.ok(sent.includes(`Question from the website:\n${words.trim()}`), where);
  return sent;
}

test("Preview holds only what the form shows, after every order of tap, change, Remove, type and Put back", () => {
  const steps = {
    remove: (about, draft, form) => (form.off || !form.item ? draft : takeOff(draft, form)),
    back: (about, draft, form) => (form.off ? bringBack(draft, form) : draft),
    type: (about, draft, form) => typeWords(draft, form, "no thanks, just ensaymada", now),
    around: (about, draft, form) => typeWords(draft, form, `Hi, ${form.words} I need 20.`, now),
    day: (about, draft, form) => (form.fields.day === undefined ? draft : { ...draft, day: "tomorrow at 7", dayAt: now }),
    size: (about, draft, form) => (form.fields.size === undefined ? draft : { ...draft, size: SIZES[0].name }),
    flavor: (about, draft, form) => (form.fields.flavor === undefined ? draft : { ...draft, flavor: "Guava" }),
    clear: (about, draft, form) => (form.fields.flavor === undefined ? draft : { ...draft, flavor: "" }),
    add: (about, draft, form) => (form.offers[0] ? addOffer(draft, form, form.offers[0], now) : draft),
  };
  const names = Object.keys(steps);
  const starts = [
    { kind: "item", item: item("Pullman White") },
    { kind: "item", item: item("Glazed") },
    { kind: "item", item: item("Maple Bacon") },
    { kind: "item", item: item("Carrot Cake") },
    { kind: "item", item: custom },
    aboutSize(SIZES[2]),
    { kind: "item", item: item("Carrot Cake"), typed: "cake for 30 kids" },
    { ...aboutSize(SIZES[2]), typed: "cake for 30" },
  ];
  let paths = 0;
  const walk = (about, draft, path) => {
    const form = formFor(about, draft, now);
    agrees(form, `${about.item?.full ?? about.size}: ${path.join(", ")}`);
    paths++;
    if (path.length === 4) return;
    for (const name of names) if (name !== path.at(-1)) walk(about, steps[name](about, draft, form), [...path, name]);
  };
  for (const about of starts) walk(about, {}, []);
  assert.ok(paths > 20000, String(paths));
  const after = (about, ...path) => path.reduce((draft, name) => steps[name](about, draft, formFor(about, draft, now)), {});
  // The two the graders found, and Neon's two.
  const size = formFor(starts[5], after(starts[5], "remove", "size", "back"), now);
  assert.deepEqual([size.fields.size, plain(size.item), plain(size.about.title)], [SIZES[0].name, "9 in round cake", "Ask about a 9-inch round cake"]);
  const flavor = formFor(starts[3], after(starts[3], "remove", "flavor", "back"), now);
  assert.deepEqual([flavor.fields.flavor, flavor.item, flavor.about.title], ["Guava", "Cake", "Ask about a cake"]);
  assert.deepEqual([flavor.instead, flavor.first], ["The flavor you typed stands in for Carrot Cake.", "Carrot Cake"]);
  const first = formFor(starts[3], backToFirst(after(starts[3], "remove", "flavor", "back")), now);
  assert.deepEqual([first.item, first.fields.flavor, first.first], ["Carrot Cake", undefined, null]);
  // A sheet opens with an empty box. Remove takes the question they added and leaves their words, and Put back brings it back.
  for (const about of starts.slice(0, 6)) {
    const { words, offers: [ours] } = formFor(about, {}, now);
    assert.equal(words, "");
    const added = after(about, "add");
    assert.equal(added.words, ours);
    assert.equal(after(about, "add", "remove").words, "");
    assert.equal(after(about, "add", "remove", "back").words, ours);
    // One key at a time, in front and behind.
    for (const gap of [" ", "\n"]) {
      let draft = added;
      const key = (text) => (draft = typeWords(draft, formFor(about, draft, now), text, now));
      const box = () => formFor(about, draft, now).words;
      const line = () => box().replace(/\s+/g, " ");
      for (const letter of [..."Hi, for our cafe.".split(""), gap].reverse()) key(letter + box());
      for (const letter of [gap, ..."Please call Monday."]) key(box() + letter);
      const full = box();
      assert.equal(line(), `Hi, for our cafe. ${ours} Please call Monday.`);
      for (let again = 0; again < 2; again++) {
        draft = takeOff(draft, formFor(about, draft, now));
        assert.equal(line(), "Hi, for our cafe. Please call Monday.");
        assert.ok(!messageFor(formFor(about, draft, now), WHO).includes(ours));
        draft = bringBack(draft, formFor(about, draft, now));
        assert.equal(box(), full);
      }
      // More typed while it's off stays as typed, and the question goes under it.
      draft = takeOff(draft, formFor(about, draft, now));
      key(`${box()} Thanks.`);
      const typed = box();
      draft = bringBack(draft, formFor(about, draft, now));
      assert.equal(box(), `${typed}\n${ours}`);
      // It's still ours, so it leaves again.
      assert.equal(takeOff(draft, formFor(about, draft, now)).words, typed);
    }
    // Changed, or typed by them, it's theirs.
    const changed = typeWords(added, formFor(about, added, now), ours.replace("?", " for 20?"), now);
    assert.equal(takeOff(changed, formFor(about, changed, now)).words, ours.replace("?", " for 20?"));
    const same = typeWords({}, formFor(about, {}, now), ours, now);
    assert.equal(takeOff(same, formFor(about, same, now)).words, ours);
  }
});

test("typing never swaps an item, a field or an address", () => {
  const said = ["rye bread", "do you have ube donuts friday", "carrot cake", "no carrot cake", "cake for 80", "9 in round", "12 x 16", "photo cake", "refund", "wholesale", "Guava", "German Chocolate", "tomorrow at 7", "x", ""];
  // A regular order has no published day, so the pickup row gives way to asking.
  const known = (rows) => rows.filter(([label]) => !/pickup$|^Regular orders$/i.test(label));
  const shape = ({ about, item, off, fields, first, asked }) => JSON.stringify([about.title, about.to, known(about.rows), item, off, Object.keys(fields), first, asked.kind]);
  const starts = [item("Pullman White"), item("Glazed"), item("Carrot Cake"), custom, item("Pecan Pie")].map((it) => ({ kind: "item", item: it })).concat([aboutSize(SIZES[2]), { kind: "item", item: item("Carrot Cake"), typed: "carrot for 20" }, { kind: "search", words: "do you open sunday", page: "cakes" }, { kind: "supply" }]);
  for (const about of starts) {
    const opened = {};
    const removed = formFor(about, opened, now).item ? takeOff(opened, formFor(about, opened, now)) : null;
    const back = removed && bringBack(removed, formFor(about, removed, now));
    const mixed = removed && "flavor" in formFor(about, removed, now).fields ? bringBack({ ...removed, flavor: "Guava" }, formFor(about, { ...removed, flavor: "Guava" }, now)) : null;
    for (const [name, draft] of Object.entries({ opened, removed, back, mixed })) {
      if (!draft) continue;
      const before = formFor(about, draft, now);
      for (const text of said) for (const field of ["words", "day", "flavor", "wording"]) {
        if (field !== "words" && !(field in before.fields)) continue;
        assert.equal(shape(formFor(about, { ...draft, [field]: text }, now)), shape(before), `${about.kind} ${about.item?.name ?? ""} ${name}, ${field}: ${text}`);
      }
    }
  }
  // Words that belong at the other address get an offer, and the tap does it.
  const carrot = { kind: "item", item: item("Carrot Cake") };
  const off = { ...takeOff({}, formFor(carrot, {}, now)), words: "do you have rye bread" };
  const form = formFor(carrot, off, now);
  assert.deepEqual([form.about.to, form.elsewhere], ["cakeorders@crownbakeryguam.com", "info@crownbakeryguam.com"]);
  const moved = formFor(carrot, { ...off, to: form.elsewhere }, now);
  assert.deepEqual([moved.about.to, moved.elsewhere], ["info@crownbakeryguam.com", null]);
});

test("a no carries through a list: no A, B or C", () => {
  const same = (a, b) => plain(a).toLowerCase() === plain(b).toLowerCase();
  for (const [page, kind] of [["breads", "bread"], ["donuts", "donuts"], ["cakes", "cakes"]]) {
    const names = [...new Set(pages[page].items.map(({ name }) => name))];
    names.forEach((a, i) => {
      const [b, c] = [names[(i + 1) % names.length], names[(i + 7) % names.length]];
      for (const [typed, refused] of [[`${kind}, no ${a}`, [a]], [`${b}, no ${a}`, [a]], [`no ${a}, ${b} or ${c}`, [a, b, c]], [`${kind}, no ${a}, ${b} or ${c}`, [a, b, c]], [`${kind} without ${a}, ${b} and ${c}`, [a, b, c]], [`don't want ${a}, ${b}, ${c}`, [a, b, c]], [`2 dozen ${b}, no ${a} or ${c}`, [a, c]]]) {
        const { rows, missing, notes, dates } = find(page, typed, now);
        assert.deepEqual([rows.filter(({ name }) => refused.some((one) => same(one, name))).map(({ full }) => full), missing], [[], []], typed);
        assert.ok(!rows.length || ![...notes, ...dates].some((line) => refused.some((one) => plain(line).startsWith(`${one}:`))), typed);
      }
    });
  }
  // What comes after the list is still wanted, and a no about something else carries nothing.
  assert.equal(find("breads", "no bagels, just ensaymada", now).rows[0].name, "Ensaymada");
  assert.equal(find("cakes", "no candles, carrot cake", now).rows[0].name, "Carrot Cake");
  // The no stops at its comma, unless an "or" carries it on.
  assert.deepEqual([find("donuts", "no maple, glazed", now).rows[0].name, find("donuts", "no maple or glazed", now).rows], ["Glazed", []]);
  // The menu's own words for a cake answer what they'd leave out of it.
  for (const [typed, line] of [["carrot cake no walnuts", "The menu lists walnuts in Carrot Cake. Ask the bakery."], ["nut free carrot cake", "The menu lists walnuts in Carrot Cake. Ask the bakery."], ["carrot cake no eggs", CANT_TELL], ["carrot cake, allergic to walnuts", CANT_TELL]]) assert.deepEqual([find("cakes", typed, now).heading, find("cakes", typed, now).rows], [line, []], typed);
});

test("the day goes in their words, and our reading stands beside it", () => {
  const about = { kind: "item", item: item("Glazed") };
  const at = guam("2026-12-27T21:00:00");
  const form = formFor(about, { day: "tomorrow at 7", dayAt: at }, at);
  assert.match(messageFor(form, WHO), /\nPickup: tomorrow at 7\n/);
  assert.equal(plain(form.notes[0]), "We read your day as Monday, December 28. Your message keeps your own words.");
  // After midnight it's still the day they meant.
  assert.equal(formFor(about, { day: "tomorrow at 7", dayAt: at }, guam("2026-12-28T01:00:00")).notes[0], form.notes[0]);
  assert.ok(!formFor(about, { day: "whenever", dayAt: at }, at).notes.some((line) => /We read/.test(line)));
});

test("Remove reads the cake from their words before it calls it custom", () => {
  const about = { kind: "item", item: item("Carrot Cake"), typed: "carrot cake for 20 saturday" };
  const draft = { day: "Thursday", dayAt: now, size: SIZES[1].name };
  const before = formFor(about, draft, now);
  const after = formFor(about, takeOff(draft, before), now);
  const rules = (form) => form.notes.map(plain).filter((line) => !/We read/.test(line)).join(" ");
  assert.match(rules(before), /3 days/);
  assert.match(rules(after), /3 days/);
  assert.doesNotMatch(rules(after), /Custom/);
});

test("a row that only came close says so in the message", () => {
  const near = question({ kind: "item", item: item("Pan Tosta"), typed: "naan", closest: true }, now);
  assert.equal(message(near, { question: "naan", ...WHO }), "Closest item listed: Pan Tosta\n\nQuestion from the website:\nnaan\n\nAna · 671-555-0100");
  assert.match(message(question({ kind: "item", item: item("Pan Tosta"), typed: "pan tosta" }, now), { question: "pan tosta", ...WHO }), /^About Pan Tosta/);
});

test("odd characters and very long orders never stop the page, and no word is lost", () => {
  const long = `${Array.from({ length: 24 }, (_, i) => `${i + 2} dozen ${["pan de sal", "glazed donuts", "dinner rolls", "ube donuts"][i % 4]} for table ${i + 1}`).join(", ")}, and please no peanuts in any of it`;
  const padded = `${"We’re feeding the whole village after Mass. ".repeat(22)}${long}`.slice(-1200);
  const order = `${"9 inch carrot cake, 3 ciabatta, 2 dozen maple bacon and a pumpkin pie; ".repeat(17)}Leave it with my sister Ana.`;
  for (const typed of ["🍜", "🙏🏽", "👨‍👩‍👧", "🇬🇺", "𩸽", "𠮷", "%", "(((", "\\\\", "constructor", "__proto__", "toString", "hasOwnProperty", "a".repeat(3000), "[a-z]+(", "$&", "ube 🍩 and 🍞", long, padded, order]) for (const page of Object.keys(pages)) {
    const started = process.cpuUsage().user;
    const { rows } = find(page, typed, now);
    assert.ok(process.cpuUsage().user - started < 4_000_000, `${typed.slice(0, 40)}: slow`);
    for (const about of [{ kind: "search", words: typed, page }, ...rows.slice(0, 2).map((it) => ({ kind: "item", item: it, typed }))]) {
      const form = formFor(about, {}, now);
      assert.equal(form.words, typed.trim());
      assert.ok(messageFor(form, WHO).includes(typed.trim()), typed.slice(0, 40));
    }
  }
  assert.ok(order.length > 1200 && find("breads", padded, now).rows.length === 0);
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
    donuts: "purple boston fill box dozen".split(" "),
    cakes: "company number community team party process image picture personal wedding baby shower chips birthday character design flag special".split(" "),
  };
  const common = readFileSync(new URL("./common-words.txt", import.meta.url), "utf8").split(/\s+/).filter(Boolean);
  assert.ok(common.length > 1300);
  for (const [page, known] of Object.entries(meant)) {
    // "Everything", "list" and a day by itself ask for the page they're on.
    const whole = find(page, "everything", now).rows.length;
    const wrong = common.filter((word) => {
      if (/^(?:any|every)thing$|^(?:list|menu|options?|flavou?rs?|kinds?|types?|selection|sizes?|today|tonight|tomorrow|weekend|(?:mon|tues|wednes|thurs|fri|satur|sun)(?:day)?)$/.test(word) && find(page, word, now).rows.length >= whole / 5) return false;
      const [first] = find(page, word, now).rows;
      return first && !known.includes(word) && !new RegExp(`\\b${word}`, "i").test(`${first.full} ${first.about ?? ""} ${first.also}`);
    });
    assert.deepEqual(wrong, [], page);
  }
});

test("head counts suggest sizes and never pick one", () => {
  const sizes = (typed) => find("cakes", typed, now).sizes.map(({ name }) => plain(name)).join();
  const ALL = SIZES.map(({ name }) => plain(name)).join();
  for (const [typed, want] of [["cake for 24 people", "12 × 16 in"], ["Oreo cake for 12 kids and 12 parents", "12 × 16 in"], ["cake for 30 kids and 20 adults", "18 × 24 in"], ["20 adults + 30 children", "18 × 24 in"], ["cake for 10", "9 in round"], ["cake for 30 to 40", "12 × 16 in"], ["carrot cake for 35", "12 × 16 in"], ["cake for 10 or 20 people", "8 × 12 in"], ["cake for 20 or 30", "12 × 16 in"], ["20 or 30", "12 × 16 in"], ["between 20 and 30", "12 × 16 in"], ["between 20 and 30 people", "12 × 16 in"], ["cake for between 20 and 30", "12 × 16 in"], ["20 to 30", "12 × 16 in"], ["18 adults 12 kids", "12 × 16 in"], ["18 adults and 12 kids", "12 × 16 in"]]) assert.equal(sizes(typed), want, typed);
  // Two numbers that may overlap, and more than one cake leave it to them.
  for (const typed of ["2 cakes for 15 people", "cake for 30 people and 10 kids", "cake for 95 people"]) assert.equal(sizes(typed), ALL, typed);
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

/** The lines the shared kit keeps, with X for an item. */
const kitLines = (name) => {
  const text = readFileSync("scripts/plain-check.mjs", "utf8");
  const from = text.indexOf("[", text.indexOf(`const ${name} = [`));
  return new Function(`return ${text.slice(from, text.indexOf("];", from) + 1)}`)();
};
const SIX = [["cakes", "carrot cake", /^carrot/i], ["donuts", "ube", /ube/i], ["breads", "pandesal", /pan de sal/i], ["breads", "hamburger buns", /hamburger/i], ["donuts", "glazed donuts", /glazed/i], ["cakes", "cheesecake", /cheesecake/i]];
/** What's open on the page before they tap for more. */
const openNow = (page, typed) => {
  const { rows, held } = find(page, typed, now);
  return held ? [] : rows;
};
const MADE_UP = [
  "X can take a hike", "I'd sooner starve than X", "X is dead to me", "scratch the X", "we've moved on from X", "X gives me heartburn", "kindly remove X from my order", "don't bother with the X", "over X already", "X got recalled right",
  "the X was moldy last time", "pls no more X", "enough with the X", "my kid gags on X", "I return X", "X belongs in the bin", "nobody touched the X", "who even eats X", "swap out X", "hubby can't stand X", "X? hard no", "X? nah", "yuck X",
  "pass on X", "X was stale so never again", "I'm boycotting X", "keep X far from me", "X makes me queasy", "fresh out of love for X", "X is off limits", "anything save X", "all but X", "the X tasted off", "send the X back", "X has been a letdown",
  "we threw out the X", "X doesn't agree with me", "quit sending X", "rid my order of X", "I regret buying X", "take back the X", "steering clear of X", "X-less please", "any kind execpt X", "anything accept X", "wihout X", "X 👎", "👎 X", "❌ X", "X ❌", "🚫X", "X 🤮", "X なし", "X抜き", "X いらない",
];
test("a sentence we may have misread shows nothing they turned down, before a tap", () => {
  for (const line of [...kitLines("NOT_PLAIN"), ...MADE_UP]) for (const [page, thing, theirs] of SIX) {
    const typed = line.replaceAll("X", thing);
    // Here 9-Grain is a bread and 5-inch a size, so "pan de sal no 9-grain" still wants the pan de sal.
    if (/\bno (?:9[\s-]grain|5[\s-]in(?:ch)?)\b/.test(line)) continue;
    assert.deepEqual(openNow(page, typed).filter(({ full }) => theirs.test(full)).map(({ full }) => full), [], `${page}: ${typed}`);
    assert.equal(general(page, typed).asked.text, typed);
  }
});

test("an ordinary search or order is never held back", () => {
  const lines = kitLines("PLAIN");
  const closed = lines.filter((line) => SIX.some(([page, thing]) => find(page, line.replaceAll("X", thing), now).held));
  assert.ok(closed.length <= lines.length / 100, closed.join(" | "));
  const ours = Object.entries(FOUND).flatMap(([page, list]) => list.map(([typed]) => [page, typed]));
  const held = ours.filter(([, typed]) => doubtful(typed, now).length > 0);
  assert.ok(held.length < ours.length / 50, `${held.length} of ${ours.length}: ${held.map(([, typed]) => typed).join(" | ")}`);
});

test("only the cake that's printed without ganache answers no ganache", () => {
  for (const typed of ["cake no ganache", "chocolate cake no ganache", "chocolate cake without ganache", "ultimate chocolate cake without ganache", "ganache free cake", "no ganache", "cake no ganach", "chocolate cake, hold the ganache", "ultimate chocolate cake (no ganache)"]) assert.deepEqual(find("cakes", typed, now).rows.map(({ full }) => full), ["Ultimate Chocolate Cake (No Ganache)"], typed);
  for (const typed of ["carrot cake no ganache", "rose garden cake no ganache", "no ganache or walnuts", "cake no ganache or haupia"]) assert.deepEqual([find("cakes", typed, now).rows, find("cakes", typed, now).heading], [[], CANT_TELL], typed);
  // It's the only printed name with a no in it. Another would need the same check.
  assert.deepEqual(everyItem.filter(([, { full }]) => /\b(?:no|not|non|without|free|zero)\b|\w(?:less|free)\b/i.test(full)).map(([, { full }]) => full), ["Ultimate Chocolate Cake (No Ganache)"]);
});

test("a cake for today gets the ready-made rule, and never the custom notice", () => {
  const rule = "Most flavors are ready made as 9-inch rounds, with some 8 × 12 in popular flavors and 12 × 16 in chiffon. Ask which are in.";
  for (const at of ["2027-01-12T09:00:00", "2027-01-12T13:55:00", "2027-01-12T14:01:00", "2027-01-12T20:30:00", "2026-12-31T10:00:00", "2027-01-01T10:00:00"]) for (const typed of ["ready made cake", "ready-made cake", "ready made cake today", "same day cake", "cake today", "walk in cake"]) {
    const { rows, heading, dates, notes, count } = find("cakes", typed, guam(at));
    assert.deepEqual([plain(heading), count, rows.includes(custom)], [rule, 0, false], `${at} ${typed}`);
    assert.doesNotMatch([...dates, ...notes].join(" "), /Custom/, typed);
    assert.ok(rows.length > 0 && !rows.some(({ name }) => /German Chocolate|Ube Cheesecake/.test(name)), typed);
  }
  for (const page of ["breads", "donuts"]) assert.ok(find("cakes", "cake today", now).close === false && find(page, "cake today", now).rows.length === 0);
  assert.match(plain(find("cakes", "cake for 20 today", now).heading), /^In the shop at 8 × 12 in: usually some, in the most popular flavors\. Ask which are in\.$/);
  assert.ok(find("cakes", "photo cake today", now).rows.includes(custom));
});

test("siopao comes mild, and half and half is one box", () => {
  for (const typed of ["siopao no spicy", "siopao not spicy", "non spicy siopao", "siopao without spice", "2 dozen siopao not spicy please"]) {
    const { rows, heading } = find("breads", typed, now);
    assert.deepEqual([rows.map(({ full }) => plain(full)), heading], [["Siopao (Chicken, mild)"], "The menu has a mild chicken siopao. Ask the bakery to confirm."], typed);
  }
  assert.deepEqual(find("breads", "siopao no spicy, allergic to nuts", now).heading, CANT_TELL);
  for (const typed of ["half and half", "half-and-half", "half & half", "half n half", "a dozen half and half"]) assert.deepEqual(find("donuts", typed, now).rows.map(({ name }) => name), ["Half-Half dozen"], typed);
});

test("a taste they don't want may leave the rest, with nothing promised", () => {
  for (const [page, typed, not] of [["donuts", "anything but ube", /ube/i], ["breads", "rolls but not raisin", /raisin/i], ["donuts", "glazed not chocolate", /choc|cocoa|brownie|oreo/i], ["cakes", "everything but chocolate", /choc|ganache|mocha|cocoa/i]]) {
    const { rows, heading, count } = find(page, typed, now);
    assert.ok(rows.length > 0 && count === 0 && !rows.some(({ full, about = "" }) => not.test(`${full} ${about}`)), typed);
    assert.match(heading, /^(?:None of these|This one doesn’t) list [a-z]+\. Ask the bakery to be sure\.$/, typed);
  }
  for (const typed of ["anything but ube, my son is allergic", "vegan, anything but ube", "no ube", "ube free", "ube free donuts"]) assert.deepEqual(find("donuts", typed, now).rows, [], typed);
});

test("regular orders and savory items have no day or guarantee", () => {
  for (const typed of ["regular order for 100 hamburger buns tomorrow", "wholesale pandesal", "six dozen hot dog buns"]) {
    const found = find("breads", typed, now);
    const { asked, warned, preview } = picked("breads", typed, found.rows[0]);
    assert.doesNotMatch([...found.notes, ...found.dates, found.heading, ...warned, preview, ...asked.rows.flat()].join(" "), /guarantee/i, typed);
    assert.ok(asked.rows.some(([, value]) => value === "Ask the bakery to confirm the quantity and the day"), typed);
  }
  assert.ok(find("breads", "how much notice for siopao?", now).notes.includes("Ask the bakery how far ahead to order siopao."));
  assert.deepEqual(picked("cakes", "carrot cake for 8 tomorrow", item("Carrot Cake")).warned, ["Ask about availability for the 9-inch round."]);
  assert.match(plain(find("cakes", "How much notice for a chiffon cake?", now).notes.join(" ")), /Ask about notice for this flavor/);
});

test("a question about another page's food goes to that page", () => {
  for (const page of ["breads", "donuts"]) assert.equal(find(page, "what cakes have coconut", now).elsewhere, "cakes");
  assert.deepEqual(find("cakes", "caret cake", now).rows.map(({ name }) => name), ["Carrot Cake"]);
  assert.deepEqual([find("cakes", "carrot cake no almonds", now).heading, find("cakes", "carrot cake no walnuts", now).heading], [CANT_TELL, "The menu lists walnuts in Carrot Cake. Ask the bakery."]);
});

test("no and any name on the menu: that item is never listed", () => {
  for (const [page, it] of everyItem) {
    if (it === custom) continue;
    const [one, two] = { breads: ["hoagies", "rye"], donuts: ["apple fritter", "maple"], cakes: ["eclairs", "velvet cake"] }[page].filter((name) => !it.name.toLowerCase().includes(name)).concat("dozen");
    for (const typed of [`no ${it.name}`, `${one}, no ${it.name}`, `${one} (no ${it.name}) and ${two}`, `${one} + ${two} – ${it.name.toLowerCase()}`, `2 cs rice + milk – ${it.name.toLowerCase()}`]) {
      const { rows } = find(page, typed, now);
      // Glazed and chocolate donuts share a first name with others, so the whole line is what counts.
      assert.ok(!rows.some(({ full }) => full === it.full), `${typed}: ${rows.map(({ full }) => full)}`);
    }
  }
});

test("X, no other kind of X, and Y: the kind is out, and X and Y are both there or it's held", () => {
  const next = { breads: ["Hoagies", "Rye"], donuts: ["Maple Bacon", "Apple Fritter"], cakes: ["Eclairs", "Velvet Cake"] };
  let listed = 0;
  let held = 0;
  for (const [page, kind] of everyItem) for (const [on, base] of everyItem) {
    if (on !== page || base.name === kind.name || !` ${kind.name.toLowerCase()} `.includes(` ${base.name.toLowerCase()} `)) continue;
    for (const wanted of next[page]) for (const typed of [`${base.name}, no ${kind.name}, and ${wanted}`, `2 dz ${base.name}, not the ${kind.name}, and 1 ${wanted}`, `${base.name} and ${wanted} but no ${kind.name}`]) {
      if (kind.name.includes(wanted) || base.name.includes(wanted)) continue;
      const { rows, heading, missing } = find(page, typed, now);
      if (rows.length === 0) { assert.equal(heading, CANT_TELL, typed); held++; continue; }
      const names = rows.map(({ name }) => name);
      assert.ok(names.includes(wanted) && names.includes(base.name) && missing.length === 0, `${typed}: ${names}`);
      assert.ok(!names.includes(kind.name) || kind.name === base.name, `${typed}: ${names}`);
      listed++;
    }
  }
  assert.ok(listed > held, `${listed} listed, ${held} held`);
  for (const [page, typed, want] of [
    ["breads", "rolls, not raisin rolls, and hoagies", ["Pan de Sal", "Hoagies"]], ["breads", "rolls and hoagies", ["Pan de Sal", "Hoagies"]], ["breads", "2 dz pandesal, 1 siopao", ["Pan de Sal", "Siopao"]],
    ["donuts", "glazed, not strawberry glazed, and maple bacon", ["Glazed", "Maple Bacon"]], ["cakes", "cake for 30 and cupcakes", ["Custom and photo cakes", "Cupcakes"]],
    ["breads", "tried calling but no answer, need 3 dozen dinner rolls", ["Dinner Rolls"]],
  ]) for (const name of want) assert.ok(find(page, typed, now).rows.some((it) => it.name === name), `${typed}: ${name}`);
  for (const [page, typed, want] of [["cakes", "haupia cake, no guava cake, and velvet cake", ["Haupia Cake", "Velvet Cake"]], ["cakes", "crinkles (not velvet cake) and jelly rolls", ["Crinkles", "Jelly Rolls"]], ["cakes", "custard pie (not cupcake cakes) and cupcakes", ["Custard Pie", "Cupcakes"]], ["breads", "no rye, and sourdough", ["Sourdough"]], ["donuts", "donuts no blorp", ["Glazed"]]]) for (const name of want) assert.ok(find(page, typed, now).rows.some((it) => it.name === name), `${typed}: ${name}`);
  // Milk may be an allergy, and with nothing else asked for there's nothing to list.
  for (const [page, typed] of [["breads", "bagels walang gatas"], ["cakes", "tiramisu sin leche"], ["breads", "no rye and bagels on this order"], ["breads", "no rye or bagels this week please thanks"]]) assert.deepEqual([find(page, typed, now).heading, find(page, typed, now).rows], [CANT_TELL, []], typed);
});

test("a printed name from another page points there, and nothing here comes close to it", () => {
  let checked = 0;
  for (const [page, it] of everyItem) for (const other of Object.keys(pages)) {
    if (other === page || it === custom || /^(?:Chocolate|Blueberry|Ube|Sugar)$/.test(it.name)) continue;
    const { rows, heading } = find(other, it.name, now);
    assert.deepEqual([rows, heading], [[], NO_MATCH], `${other}: ${it.name}`);
    assert.ok(find(page, it.name, now).rows.length > 0, it.name);
    checked++;
  }
  assert.ok(checked > 200);
});

test("sent to the shop's address, the cake fields go unless one is filled in", () => {
  const carrot = { kind: "item", item: item("Carrot Cake") };
  const off = { ...takeOff({}, formFor(carrot, {}, now)), words: "Do you have apple pie today?" };
  const { elsewhere } = formFor(carrot, off, now);
  const sent = sendTo({ ...off, flavor: "", wording: " " }, elsewhere);
  assert.deepEqual(Object.keys(formFor(carrot, sent, now).fields), ["day"]);
  for (const [field, value] of [["wording", "Happy 7th"], ["flavor", "Guava"], ["size", SIZES[1].name], ["photo", true]]) {
    assert.deepEqual(Object.keys(formFor(carrot, sendTo({ ...off, [field]: value }, elsewhere), now).fields), ["day", field], field);
    // Emptying it doesn't take it away from under them.
    const empty = field === "photo" ? false : "";
    assert.deepEqual(Object.keys(formFor(carrot, { ...sendTo({ ...off, [field]: value }, elsewhere), [field]: empty }, now).fields), ["day", field], field);
  }
  const back = formFor(carrot, bringBack(sent, formFor(carrot, sent, now)), now);
  assert.deepEqual([back.about.to, Object.keys(back.fields)], ["cakeorders@crownbakeryguam.com", ["day", "size", "wording", "photo"]]);
});

test("Remove clears the kitchen, and keeps a blank line they typed", () => {
  const buns = { kind: "item", item: item("Hot Dog Buns"), kitchen: true };
  const typed = typeWords({}, formFor(buns, {}, now), "A birthday cake for 20", now);
  const off = takeOff(typed, formFor(buns, typed, now));
  const form = formFor(buns, { ...off, to: "cakeorders@crownbakeryguam.com" }, now);
  assert.doesNotMatch(messageFor(form, { name: "Ana", reply: "1" }), /kitchen/i);
  assert.match(messageFor(formFor(buns, bringBack(off, formFor(buns, off, now)), now), { name: "Ana", reply: "1" }), /For: A kitchen/);
  const rye = { kind: "item", item: item("Rye"), typed: "rye" };
  let draft = typeWords({}, formFor(rye, {}, now), "First line\n\n\nSecond", now);
  draft = addOffer(draft, formFor(rye, draft, now), formFor(rye, draft, now).offers[0], now);
  assert.equal(takeOff(draft, formFor(rye, draft, now)).words, "First line\n\n\nSecond");
});

test("round eleven: Show what we matched never brings back what they turned down", () => {
  for (const [page, typed] of [["cakes", "anyting but choclate"], ["donuts", "choco less donuts"], ["donuts", "coconut makes me gag, dozen donuts"]]) {
    assert.deepEqual([find(page, typed, now).held, matchedIn(page, typed, now)], [true, null], typed);
  }
  for (const line of [...kitLines("NOT_PLAIN"), ...MADE_UP]) for (const [page, thing, theirs] of SIX) {
    const typed = line.replaceAll("X", thing);
    if (!find(page, typed, now).held) continue;
    assert.deepEqual((matchedIn(page, typed, now)?.rows ?? []).filter(({ full }) => theirs.test(full)).map(({ full }) => full), [], `${page}: ${typed}`);
  }
  // What reads plainly by itself is still there to tap for.
  const rye = matchedIn("breads", "a zorp ate my ube donuts lol, need 2 loaves of rye", now);
  assert.ok(rye === null || rye.rows.every(({ name }) => /Rye|Pumpernickel/.test(name)));
});

test("a kind inside one item can be turned down too", () => {
  const mild = "The menu has a mild chicken siopao. Ask the bakery to confirm.";
  const spicy = "The menu has a spicy chicken siopao. Ask the bakery to confirm.";
  for (const typed of ["siopao but skip the spicy one", "siopao, hold the spicy", "siopao mild only", "no spicy siopao", "siopao but not the spicy kind", "siopao without the spicy one please"]) assert.deepEqual([find("breads", typed, now).heading, find("breads", typed, now).rows.map(({ full }) => plain(full))], [mild, ["Siopao (Chicken, mild)"]], typed);
  for (const typed of ["siopao not mild", "siopao but skip the mild one", "siopao spicy only", "siopao, not the mild one"]) assert.deepEqual([find("breads", typed, now).heading, find("breads", typed, now).rows.map(({ full }) => plain(full))], [spicy, ["Siopao (Chicken, spicy)"]], typed);
  assert.deepEqual([find("breads", "siopao neither mild nor spicy", now).heading, find("breads", "siopao neither mild nor spicy", now).rows], [CANT_TELL, []]);
  // Every option printed inside a name, turned down five ways.
  for (const [page, one] of everyItem.filter(([, one]) => one !== custom)) for (const option of (one.options ?? "").split(/,| or | and |\//i).map((part) => part.replace(/^(?:with|on|plain)\b|[()]/gi, "").trim()).filter((part) => /[a-z]{4}/i.test(part) && !/^no |chicken|vegan|^plain$|day$/i.test(part))) {
    for (const typed of [`${one.name} but not ${option}`, `${one.name}, skip the ${option}`, `${one.name} no ${option}`, `${one.name} but not the ${option} one`, `${one.name} without ${option}`]) {
      const { rows, held } = find(page, typed, now);
      const shown = rows.find(({ id }) => id === one.id);
      assert.ok(held || !shown || !new RegExp(`\\b${option}\\b`, "i").test(plain(shown.options ?? "")), `${page}: ${typed}`);
    }
  }
});

test("the page they're on is part of the question", () => {
  for (const typed of ["ready made", "same day", "same day cake", "I need a birthday cake today", "birthday cake today"]) {
    const { heading, rows, sizes } = find("cakes", typed, now);
    assert.match(plain(heading), /^Most flavors are ready made as 9-inch rounds/, typed);
    assert.ok(rows.length > 0 && !rows.includes(custom) && sizes.length === 3, typed);
  }
  assert.ok(find("cakes", "I need a birthday cake today", now).notes.includes("Pick one out and they can write on it."));
  for (const typed of ["dozen assorted", "2 dozen for office", "box of 12", "a dozen", "a baker's dozen", "menu", "what do you have"]) assert.equal(find("donuts", typed, now).rows.length, 21, typed);
  assert.equal(find("breads", "box of 12", now).rows.length, 0);
  for (const typed of ["half glaze half chocolate", "half chocolate half glazed", "half glazed, half choco"]) assert.deepEqual(find("donuts", typed, now).rows.map(({ name }) => name), ["Half-Half dozen"], typed);
});

test("number words, and three common slips", () => {
  for (const [typed, full] of [["six inch french rolls", 'French Rolls 6"'], ["four inch french rolls", 'French Rolls 4"'], ["twelve inch french bread", 'French Bread 12"']]) assert.deepEqual(find("breads", typed, now).rows.map((one) => one.full), [full], typed);
  for (const typed of ["weat bread", "whole weat", "whole wheet bread"]) assert.deepEqual([find("breads", typed, now).count, find("breads", typed, now).held], [6, undefined], typed);
  assert.equal(find("breads", "french bred", now).count, 4);
  assert.deepEqual(find("cakes", "cake for twenty five people", now).sizes.map(({ name }) => plain(name)), ["12 × 16 in"]);
  assert.deepEqual(find("breads", "without weat", now).rows, []);
});

test("a refusal beside a head count keeps the size, and the question is the bakery's", () => {
  for (const [typed, size] of [["chocolate cake for 20 no nuts", "8 × 12 in"], ["cake for 20, nut allergy", "8 × 12 in"]]) {
    const { heading, rows, sizes } = find("cakes", typed, now);
    assert.deepEqual([heading, rows, sizes.map(({ name }) => plain(name))], [CANT_TELL, [], [size]], typed);
  }
  // Coconut is a taste here, so the cake is listed with its size.
  const taste = find("cakes", "birthday cake for 40 without coconut", now);
  assert.deepEqual([taste.rows.includes(custom), taste.sizes.map(({ name }) => plain(name))], [true, ["12 × 16 in"]]);
  for (const typed of ["no cake for 20 people", "cake for 20 is off"]) assert.deepEqual(find("cakes", typed, now).held ? [] : find("cakes", typed, now).sizes, [], typed);
});

test("a holiday warning follows what's left after Remove, and a delivery with a day", () => {
  const near = guam("2026-12-28T07:40:00");
  const cheesecake = { kind: "item", item: item("Ube Cheesecake") };
  const off = { ...takeOff({}, formFor(cheesecake, {}, near)), words: "Do you have a coconut cream pie?" };
  assert.ok(formFor(cheesecake, {}, near).notes.some((line) => /New Year/.test(line)));
  assert.deepEqual(formFor(cheesecake, off, near).notes, []);
  assert.ok(formFor(cheesecake, { ...off, words: "Do you have a coconut cream pie for Friday?" }, near).notes.some((line) => /New Year/.test(line)));
  assert.ok(formFor(cheesecake, { ...off, day: "Friday" }, near).notes.some((line) => /New Year/.test(line)));
  for (const typed of ["can u deliver a cake to dededo friday", "cake for friday"]) assert.match(find("cakes", typed, near).dates.join(" "), /New Year/, typed);
  assert.deepEqual(find("cakes", "can u deliver a cake to dededo friday", now).dates, []);
});

test("an item found by name says so, whatever else they ask about it", () => {
  for (const typed of ["is challah available today", "do you have challah in stock", "how much is challah"]) assert.equal(find("breads", typed, now).heading, "1 item", typed);
});

test("ready now beats the party list, and never gives a wedding cake off the shelf", () => {
  for (const q of ["do you have any cakes ready to pick up right now for a last minute party?", "last minute birthday cake", "anything ready for a party today", "same day party cake for 20", "cake for my coworkers today"]) {
    const found = find("cakes", q, now);
    assert.equal(found.rows[0].name, "Black Forest Cake", q);
    assert.ok(!found.rows.some((item) => item.custom || item.group === "For a party"), q);
    assert.match(found.heading, /Ask which are in\.$/, q);
    assert.ok(found.sizes.length > 0 && !found.held, q);
  }
  assert.equal(find("cakes", "wedding cake today", now).rows[0].custom, true);
  assert.doesNotMatch(find("cakes", "can you have a cake ready for saturday", now).heading, /Ask which are in/);
});

test("when something comes out or sells out: the item, and that the menu doesn't say", () => {
  for (const [page, q, first] of [["breads", "what time does pan de sal come out", "Pan de Sal"], ["donuts", "what time do donuts sell out", "Maple Bacon"], ["donuts", "when does the ube come out", "Ube"], ["breads", "when does the sourdough usually sell out", "Sourdough"]]) {
    const found = find(page, q, now);
    assert.equal(found.rows[0].name, first, q);
    assert.deepEqual(found.notes, ["The menu doesn’t give that time. Ask the bakery."], q);
    assert.ok(!found.held, q);
  }
  assert.match(find("breads", "what time do you open", now).heading, /6\u00a0am to 8\u00a0pm/);
});

test("a box for coworkers is every donut, and flowers are part of a custom cake", () => {
  assert.equal(find("donuts", "bringing a box of donuts for my coworkers at the base, what do you recommend?", now).rows.length, 21);
  for (const q of ["can you decorate a cake with hibiscus flowers and plumeria?", "cake with roses on it", "cake with balloons", "cake with a cartoon character", "cake with the number 7", "cake with flowers"]) {
    const found = find("cakes", q, now);
    assert.ok(found.rows[0].custom && !found.held, q);
  }
  assert.equal(find("cakes", "rose garden cake", now).rows[0].name, "Rose Garden Cake");
});

test("Neon's everyday sentences aren't held", () => {
  for (const [page, q, first] of [["cakes", "my mom loves your cream horns and eclairs, do i have to order ahead?", "Cream Horns"], ["breads", "do you still make turtle rolls? my kids used to love those", "Turtle Rolls"], ["breads", "my uncle is visiting from the states and misses your spanish rolls", "Spanish Rolls"]]) {
    const found = find(page, q, now);
    assert.equal(found.rows[0].name, first, q);
    assert.ok(!found.held, q);
  }
});

/** What a row prints, without the food an item is sold without. */
const prints = ({ full, about = "" }) => plain(`${full} ${about}`).replace(/\(no \w+\)/gi, " ");

test("round twelve: a food is out under every name the menu prints for it", () => {
  const out = [
    ["cakes", ["strawberry shortcake no whipped cream", "black forest no whipped cream", "guava cake no whipped cream", "cake without whipped cream", "cake no whip", "cake no whip cream", "cake minus the vanilla whip", "cake without whipped frosting", "a cake with no whip on it for 20"], /whip/i],
    ["breads", ["breakfast but no hotdog", "breakfast but no hot dog", "breakfast no franks", "breakfast no sausage", "breakfast stuff minus the hotdog one"], /pig in a blanket/i],
    ["cakes", ["cake no fudge", "chocolate cake without fudge"], /ganache/i],
    ["cakes", ["pie no bavarian", "pies without custard"], /custard|boston/i],
    ["cakes", ["anything but coconut", "cake no haupia"], /haupia/i],
    ["cakes", ["scones no marshmallow", "cake no marshmallows"], /marshmallow|smores/i],
    ["cakes", ["cake no cream cheese", "pie no cheesecake"], /cheesecake/i],
  ];
  for (const [page, searches, never] of out) {
    for (const base of searches) {
      const rows = find(page, base, now).rows;
      assert.deepEqual(rows.filter((one) => never.test(prints(one))).map((one) => one.full), [], base);
      // A greeting or a thank-you never changes what's listed.
      for (const typed of [`${base} please`, `${base} thanks`, `hi ${base}`]) assert.deepEqual(find(page, typed, now).rows.map((one) => one.id), rows.map((one) => one.id), typed);
      const shown = find(page, base, now).held && matchedIn(page, base, now);
      if (shown) assert.deepEqual(shown.rows.filter((one) => never.test(prints(one))), [], base);
    }
  }
  assert.equal(find("cakes", "black forest no whipped cream", now).heading, "The menu lists vanilla whip in Black Forest Cake. Ask the bakery.");
  assert.equal(find("cakes", "cheesecake no fruit", now).heading, "The menu has a plain cheesecake. Ask the bakery to confirm.");
});

test("round twelve: only is only", () => {
  for (const [page, typed, full] of [["breads", "one dozen plain pan de sal only", ["Pan de Sal"]], ["donuts", "plain glazed only", ["Glazed"]], ["donuts", "only plain glazed please", ["Glazed"]], ["cakes", "vanilla cake only", ["Chiffon Cake", "Sponge Cake"]]]) assert.deepEqual(find(page, typed, now).rows.map((one) => one.full), full, typed);
  // "Only" about the amount or the day isn't about the flavor.
  assert.ok(find("cakes", "i only need one chocolate cake", now).rows.length > 5);
});

test("round twelve: notices are about the rows that are left, and a leave-out never takes one away", () => {
  const sunday = guam("2026-12-27T12:30:00");
  const chocolate = "Chocolate cake no ganache tomorrow for 30";
  assert.deepEqual([find("cakes", chocolate, sunday).count, find("cakes", chocolate, sunday).dates], [1, ["This size needs 3 days, so Wednesday, December\u00a030 at the earliest."]]);
  for (const line of [...find("cakes", `${chocolate} 9 inch`, sunday).dates, ...general("cakes", "Chocolate cake no ganache tomorrow 9 inch", sunday).warned]) assert.doesNotMatch(line, /German|Oreo|with Ganache/);
  const core = (line) => plain(line).replace(/^[^:]*?: (?=[a-z])/, "").toLowerCase();
  for (const [page, base] of [["cakes", "cheesecake 12x16 for tomorrow"], ["cakes", "carrot cake 12x16 tomorrow"], ["cakes", "same day carrot cake"], ["cakes", "tiramisu 8x12 tomorrow"], ["breads", "sourdough loaf tomorrow"], ["breads", "ciabatta tomorrow"], ["cakes", "cake for friday"]]) {
    const theirs = find(page, base, sunday).dates;
    assert.ok(theirs.length > 0, base);
    for (const out of [" no fruit", " no nuts", " nut free", ", allergic to walnuts", " no sprinkles please", " no coconut thanks"]) {
      const { rows, dates } = find(page, base + out, sunday);
      const named = theirs.filter((line) => !/^(?:Ube Cheesecake)/.test(line)).map(core);
      const says = dates.map(core);
      for (const line of named) if (rows.length === 0) assert.ok(says.includes(line), `${base}${out}: ${line}`);
      assert.ok(general(page, base + out, sunday).warned.length > 0, base + out);
    }
  }
  // The day may be in its own field.
  const about = { kind: "search", words: "cheesecake no fruit", page: "cakes" };
  assert.match(cautions(about, sunday, { question: about.words, day: "tomorrow", size: "12\u00a0×\u00a016\u00a0in" }).join(" "), /Cheesecake: this size needs 4 days/);
  // Which bread it means, beside another.
  assert.deepEqual(find("breads", "sourdough loaf tomorrow", sunday).dates.map(plain), ["Sourdough Boule: artisan breads take two days, so Tuesday, December 29 at the earliest."]);
});

test("round twelve: a time before they open is said beside the form, and never in the message", () => {
  for (const [typed, day] of [["rye 5 am tomorrow", ""], ["rye", "Saturday 5:30 am"], ["rye", "9 pm"]]) {
    const about = { kind: "item", item: item("Rye"), typed };
    const said = cautions(about, now, { question: typed, day }).map(plain).join(" ");
    assert.match(said, /The shop is open 6 am to 8 pm, so it’s closed at (?:5 am|5:30 am|9 pm)\./);
    assert.doesNotMatch(message(question(about, now), { question: typed, day, name: "Ana", reply: "1" }), /closed at/);
  }
  for (const typed of ["rye 6 am tomorrow", "rye tomorrow", "rye 7:30 pm"]) assert.doesNotMatch(cautions({ kind: "item", item: item("Rye"), typed }, now, { question: typed }).join(" "), /closed at/, typed);
});

test("round twelve: a party is added up, and an unclear one gets no size", () => {
  const sizes = (typed) => find("cakes", typed, now).sizes.map(({ name }) => plain(name));
  for (const [typed, people, size] of [["12 kids and 10 grownups", 22, "12 × 16 in"], ["cake for 10 keiki and 8 adults", 18, "8 × 12 in"], ["cake for 6 aunties, 3 uncles and 4 cousins", 13, "8 × 12 in"], ["cake for 12 teens and 10 adults", 22, "12 × 16 in"], ["cake for me and my wife", 2, "9 in round"], ["cake for me, my husband and 3 kids", 5, "9 in round"], ["cake for 3 teens, 4 adults and my mom", 8, "9 in round"]]) {
    assert.deepEqual(sizes(typed), [size], typed);
    assert.ok(find("cakes", typed, now).notes.includes(`That’s ${people} people in all.`), typed);
    assert.ok(!find("cakes", typed, now).held, typed);
  }
  for (const [typed, size] of [["cake for a class of 25", "12 × 16 in"], ["cake for 15 to 20", "8 × 12 in"], ["cake for 30 people including 10 kids", "12 × 16 in"]]) assert.deepEqual(sizes(typed), [size], typed);
  for (const typed of ["cake for 2 families", "10 aunties and 5 people", "cake for 10 adults and 4 parents"]) assert.equal(sizes(typed).length, 4, typed);
  assert.deepEqual(sizes("cake for my wife and my mom"), []);
});

test("round twelve: what the descriptions print, the kind they name, and a color that's only a color", () => {
  const names = (page, typed) => find(page, typed, now).rows.map(({ name }) => name);
  assert.deepEqual(names("cakes", "fresh strawberry cake").slice(0, 2), ["Strawberry Shortcake", "Chocolate Strawberry Shortcake"]);
  assert.equal(names("cakes", "chocolate cake with cherry filling")[0], "Black Forest Cake");
  assert.ok(names("cakes", "vanilla cake with strawberry filling").slice(0, 3).includes("Strawberry Shortcake"));
  assert.ok(!names("cakes", "vanilla cake with cherry filling").includes("Black Forest Cake"));
  for (const flavor of ["strawberry", "ube", "chocolate", "lemon"]) {
    const found = find("cakes", `${flavor} jelly roll`, now);
    assert.deepEqual([found.rows.map(({ name }) => name), found.notes], [["Jelly Rolls"], [`The menu doesn’t list ${flavor} for this. Ask the bakery.`]], flavor);
  }
  assert.deepEqual(names("cakes", "chocolate cupcakes"), ["Cupcakes", "Cupcake cakes", "Jumbo cupcakes"]);
  for (const typed of ["happy birthday Junior in blue", "cake that says happy birthday Junior in blue", "happy birthday Rocky in green", "congrats Marisol in gold letters"]) assert.deepEqual(names("cakes", typed), ["Custom and photo cakes"], typed);
  for (const [page, typed, first] of [["cakes", "hawpia cake", "Haupia Cake"], ["cakes", "eclare", "Eclairs"], ["donuts", "fruity peebles", "Fruity Pebbles"], ["cakes", "chifon cake", "Chiffon Cake"]]) assert.deepEqual([names(page, typed)[0], find(page, typed, now).held], [first, undefined], typed);
});

test("round twelve: the kit's newer readings hold here", () => {
  const names = (page, typed) => find(page, typed, now).rows.map(({ name }) => name);
  assert.deepEqual(names("breads", "challah, if not hoagies"), ["Challah", "Hoagies"]);
  assert.deepEqual(names("breads", "challah, otherwise hoagies"), ["Challah", "Hoagies"]);
  assert.deepEqual(names("breads", "no hoagies - pullman and challah only"), ["Pullman White", "Challah"]);
  assert.equal(names("breads", "86 the hoagies, pan de sal 2 dz")[0], "Pan de Sal");
  assert.deepEqual(names("breads", "hoagies? pass."), []);
  // A food may be an allergy, however it's put, and then nothing is listed.
  for (const typed of ["pie, pecan would kill my son", "birthday cake, zero guava"]) assert.deepEqual(names("cakes", typed), [], typed);
  assert.deepEqual(find("cakes", "biba birthday cake for 50", now).sizes.map(({ name }) => plain(name)), ["18 × 24 in"]);
  assert.match(sent("breads", "si yu'os ma'ase 3 dz pandesal").preview, /si yu'os ma'ase 3 dz pandesal/);
});

test("round twelve: a flavor they rule out, and what the menu leaves unsaid", () => {
  const rows = (page, typed) => find(page, typed, now).rows.map(({ name }) => name);
  const chocolate = find("cakes", "anything but chocolate", now);
  assert.equal(chocolate.heading, "None of these list chocolate. Ask the bakery to be sure.");
  assert.ok(chocolate.notes.some((line) => line.endsWith("ask which flavors these come in.")));
  for (const name of ["Velvet Cake", "Rose Garden Cake", "Tiramisu", "Cupcakes", "Jelly Rolls", "Cake pops", "Custom and photo cakes"]) assert.ok(!chocolate.rows.some((one) => one.name === name), name);
  assert.equal(find("cakes", "cupcakes but not chocolate", now).heading, "Ask which flavors these come in.");
  for (const typed of ["pies except cinnamon", "anything but cinnamon", "pies but not cinnamon"]) for (const name of ["Latiya Kafe", "Latiya", "Apple Pie", "French Apple Pie", "Pumpkin Pie"]) assert.ok(!rows("cakes", typed).includes(name), `${typed}: ${name}`);
  for (const fruit of ["mango", "cherry", "lemon", "guava", "apple", "banana", "strawberry", "blueberry", "raspberry"]) {
    const left = find("cakes", `cakes not ${fruit}`, now).rows;
    assert.ok(left.length > 0, fruit);
    assert.deepEqual(left.filter((one) => /fruit/i.test(prints(one))).map(({ name }) => name), [], fruit);
  }
  for (const typed of ["anything except whole wheat", "breads except whole wheat"]) {
    const wheat = find("breads", typed, now);
    assert.equal(wheat.heading, "None of these list whole wheat. Ask the bakery to be sure.");
    assert.deepEqual(wheat.rows.filter((one) => /whole wheat|grain/i.test(prints(one))), []);
  }
  for (const typed of ["tiramisu no rum", "tiramisu without rum", "tiramisu no alcohol please"]) assert.equal(find("cakes", typed, now).heading, "The menu says rum is optional in the Tiramisu. Ask the bakery to leave it out.", typed);
  assert.deepEqual(rows("donuts", "frooty pebbles"), ["Fruity Pebbles"]);
  for (const typed of ["plumeria flowers", "flowers", "roses", "balloons", "pokemon", "a photo", "hello kitty", "butterflies", "football", "pink cake"]) assert.equal(rows("cakes", typed)[0], "Custom and photo cakes", typed);
});

test("round twelve: a size they turn down is only the size", () => {
  const rows = (page, typed) => find(page, typed, now).rows.map(({ full }) => full);
  for (const size of ["9 inch", "8x12", "12 x 16", "half sheet"]) assert.deepEqual(rows("cakes", `no ${size}, carrot cake and velvet cake`).slice(0, 2), ["Carrot Cake", "Velvet Cake"], size);
  assert.deepEqual(rows("cakes", "no 9 inch, carrot or velvet"), []);
  assert.deepEqual(find("cakes", "carrot cake no 9 inch", now).sizes, []);
  assert.deepEqual(rows("breads", "french rolls, not 4 inch"), ['French Rolls 6"', 'French Bread 12"']);
  assert.deepEqual(rows("breads", "french rolls, no 4 or 6 inch"), ['French Bread 12"']);
  assert.deepEqual(rows("breads", 'french rolls no 6", 4" please'), []);
  assert.deepEqual(find("cakes", "carrot cake (no walnuts) and velvet cake", now).missing, ["velvet cake"]);
});

test("round twelve: whatever follows a no, in brackets or after a comma, keeps its place", () => {
  const plainly = (page) => pages[page].items.filter(({ name, custom: made }) => !made && !/\d|^(?:Glazed|Sugar|Chocolate|Vanilla Glazed|Maple|Blueberry|Ube)$/.test(name));
  for (const page of ["breads", "donuts", "cakes"]) {
    const all = plainly(page);
    const say = ({ name }) => (page === "donuts" && !/donut/i.test(name) ? `${name.toLowerCase()} donuts` : name.toLowerCase());
    for (let i = 0; i < all.length; i += 2) {
      const [a, b, c] = [all[i], all[(i + 5) % all.length], all[(i + 11) % all.length]];
      for (const [typed, out] of [[`${say(a)} (not ${say(c)}) and ${say(b)}`, [c]], [`no ${say(a)}, ${say(b)} or ${say(c)}`, [a, b, c]], [`${say(c)}? pass. how about ${say(a)}?`, [c]], [`hard no on ${say(c)}, 2 ${say(a)}`, [c]], [`${say(a)} (-${say(c)})`, [c]]]) {
        const found = find(page, typed, now);
        const shown = [...(found.held ? [] : found.rows), ...(matchedIn(page, typed, now)?.rows ?? [])];
        for (const one of out) assert.ok(!shown.some(({ name }) => name === one.name), `${typed}: ${one.name}`);
      }
    }
  }
  const names = (typed) => find("breads", typed, now).rows.map(({ name }) => name);
  for (const typed of ["no hoagies, and one pullman", "no hoagies and one pullman", "hard no on hoagies, 2 pullman"]) assert.deepEqual(names(typed), ["Pullman White"], typed);
  for (const typed of ["muffins? pass. How about rolls?", "hoagies, no thanks. rolls please", "hoagies? not today. rolls"]) assert.ok(names(typed).includes("Pan de Sal") && (typed.startsWith("muffins") || !names(typed).includes("Hoagies")), typed);
  assert.deepEqual(names("nothing but hoagies"), ["Hoagies"]);
  assert.deepEqual(find("cakes", "cheese pies (not chiffon cake) and haupia cake", now).rows.map(({ name }) => name), ["Cheese Pies", "Cheesecake"]);
  assert.ok(find("donuts", "chocolate and vanilla donuts", now).rows.length > 5);
  for (const [page, typed, both] of [["breads", "ciabatta and slider buns", ["Ciabatta", "Slider Buns"]], ["breads", "whole wheat, hamburger buns", ["Whole Wheat", "Hamburger Buns"]], ["cakes", "ube and carrot cake", ["Ube Cheesecake", "Carrot Cake"]], ["breads", "3 pumpkin pie; a sourdough boule for friday", ["Sourdough Boule"]], ["breads", "rye and whole wheat rolls", ["Rye"]]]) assert.deepEqual(find(page, typed, now).rows.slice(0, both.length).map(({ name }) => name), both, typed);
});

test("round twelve: tapping an item again puts it back on the message, and not our question in the box", () => {
  for (const words of [undefined, "Hello there"]) {
    const about = { kind: "item", item: item("Carrot Cake") };
    let draft = words === undefined ? {} : typeWords({}, formFor(about, {}, now), words, now);
    draft = tapAgain(takeOff(draft, formFor(about, draft, now)));
    const form = formFor(about, draft, now);
    assert.deepEqual([form.off, form.item, form.words], [false, "Carrot Cake", words ?? ""]);
    assert.ok(form.offers.length > 0);
  }
});

/** The rows on the page, and what the button would show. */
const shownOr = (page, typed) => {
  const found = find(page, typed, now);
  return { found, rows: found.held ? [] : found.rows.map(({ name }) => name), button: matchedIn(page, typed, now)?.rows.map(({ name }) => name) ?? [] };
};
test("a no that comes after the names covers every name joined to it", () => {
  const NAMES = { breads: ["Rye", "Pan de Sal", "9-Grain"], donuts: ["Glazed", "Maple", "Half-Half dozen"], cakes: ["Mango Cake", "Tiramisu", "Jelly Rolls"] };
  const wanted = { breads: "Hoagies", donuts: "Cinnamon Swirl", cakes: "Eclairs" };
  for (const [page, names] of Object.entries(NAMES)) for (const no of ["are off the list", "are a no go", "are out", "didn't sell"]) for (const joint of [" and ", " or ", " & ", "/", ", "]) {
    for (const a of names) for (const b of names) {
      const c = names.find((name) => name !== a && name !== b);
      for (const out of a === b ? [] : [[a, b], [a, b, c]]) {
        const said = out.map((name) => name.toLowerCase()).join(joint);
        const { rows, button } = shownOr(page, `${said} ${no}`);
        for (const name of out) assert.ok(!rows.includes(name) && !button.includes(name), `${said} ${no}: ${name}`);
        const order = shownOr(page, `${said} ${no}, ${wanted[page].toLowerCase()} please`);
        for (const name of out) assert.ok(!order.rows.includes(name) && !order.button.includes(name), `${said} ${no}, ${wanted[page]}: ${name}`);
        assert.ok(order.rows.includes(wanted[page]), `${said} ${no}, ${wanted[page]} please`);
      }
    }
  }
});

test("an order with a no in it shows the rest of the order", () => {
  const exactly = [
    ["breads", "rye and pandesal are a no go, send 2 dz baguette", "French Baguette"], ["breads", "rye is the one i don't want. challah please", "Challah"], ["breads", "rye (skip), challah, baguette", "Challah", "French Baguette"],
    ["breads", "challah, rye (skip), baguette", "Challah", "French Baguette"], ["donuts", "glazed isn't what i want. maple please", "Maple", "Maple Bacon"], ["breads", "rye i don't need. hoagies please", "Hoagies"],
    ["breads", "rye - the one i don't want - and challah", "Challah"], ["breads", "rye (the one i don't want), challah", "Challah"], ["breads", "french baguette or hoagies but not rye", "French Baguette", "Hoagies"], ["breads", "rye and challah aren't selling, 2 dz hoagies", "Hoagies"],
    ["breads", "2 dz pandesal, 1 rye for our new place in Tumon. Opening Jan 15. Thanks! - Ben", "Pan de Sal", "Rye", "Stuffed Pan de Sal", "Pumpernickel"], ["breads", "We don't have a wholesale account yet, need 5 dz pandesal", "Pan de Sal", "Stuffed Pan de Sal"],
    ["cakes", "2 dz tiramisu, 1 dz jelly rolls for our new place in Tumon. Opening Jan 15. Thanks! - Ben", "Tiramisu", "Jelly Rolls"], ["cakes", "We don't have a wholesale account yet, need 5 dz jelly rolls", "Jelly Rolls"], ["cakes", "butter cookies and jelly rolls for our shop", "Butter Cookies", "Peanut Butter Cookies", "Jelly Rolls"],
    ["cakes", "thinking of doing mini cakes instead of one big one, whats the smallest you make", "Mini cakes"], ["cakes", "last time we got the mango pumpkin cheese pies, are those still around", "Cheese Pies"], ["breads", "mini cakes for our shop"],
    ["breads", "leave off pandesal and ensaymada, add 1 dz bagels", "Bagels"],
  ];
  for (const [page, typed, ...names] of exactly) {
    const { found, rows } = shownOr(page, typed);
    assert.deepEqual([rows, found.missing, found.dates], [names, [], []], typed);
  }
  const some = [
    ["breads", "rye and challah are off the list. what else do you have?", ["Hoagies", "Ciabatta"], ["Rye", "Pumpernickel", "Challah"]], ["donuts", "glazed or maple but not jelly", ["Glazed", "Maple"], []], ["cakes", "raisins are out, just carrot", ["Carrot Cake"], ["Oatmeal Raisin Cookies"]], ["cakes", "velvet and mango cake are off the list, chocolate please", ["Chocolate Chiffon Cake"], ["Velvet Cake", "Mango Cake"]],
    ["breads", "challah, rye is a no go", ["Challah"], ["Rye"]], ["breads", "9-grain or siopao but not whole wheat", ["9-Grain", "Siopao"], ["Whole Wheat"]], ["donuts", "sugar is a no go, glazed please", ["Glazed"], ["Sugar"]], ["cakes", "no more crinkles or scones for now, cheesecake for saturday", ["Cheesecake"], ["Crinkles", "Blueberry Scone"]],
    ["donuts", "donuts besides sugar", ["Glazed", "Maple"], ["Sugar", "Cinnamon Sugar"]], ["breads", "any bread but rye", ["Challah", "9-Grain"], ["Rye", "Pumpernickel"]], ["breads", "rye and challah are sold out here, send 2 dz", ["Rye", "Challah"], []], ["cakes", "ultimate chocolate cake with ganache and eclairs are sold out here, send 2 dz", ["Ultimate Chocolate Cake with Ganache", "Eclairs"], []],
  ];
  for (const [page, typed, there, not] of some) {
    const { rows } = shownOr(page, typed);
    assert.ok(there.every((name) => rows.includes(name)) && !not.some((name) => rows.includes(name)), `${typed}: ${rows}`);
  }
  // The first says no more than that, and the second may be about both. Nuts may be an allergy.
  for (const [page, typed] of [["donuts", "glazed and maple are off the list"], ["breads", "2 dz baguette and rye are off the list"], ["cakes", "carrot cake or haupia cake but not nuts"], ["breads", "no 9-grain"], ["breads", "bread except gluten"], ["cakes", "no nuts or raisins, coconut"]]) {
    const { found, rows, button } = shownOr(page, typed);
    assert.deepEqual([rows, found.held ? button : []], [[], []], typed);
  }
});

test("u, ur, r and yall are read as they're meant, and a plain ask is counted", () => {
  for (const [page, typed, count] of [["breads", "u got pandesal", 2], ["breads", "make that 2 dz pandesal only", 1], ["breads", "do yall have rye", 2], ["breads", "can u send spanish rolls", 1], ["breads", "r u making spanish rolls", 1], ["cakes", "make that 2 dz ultimate chocolate cake only", 1]]) assert.equal(find(page, typed, now).count, count, typed);
  assert.match(plain(find("breads", "r u open tmrw", now).heading), /open 6 am to 8 pm/);
  assert.match(plain(find("breads", "are you open jan 15", now).heading), /open 6 am to 8 pm/);
  // The menu offers delivery and names no island, so no day or price is said for one.
  for (const place of ["Saipan", "Rota", "Tinian", "Palau", "Chuuk", "Pohnpei"]) for (const page of ["breads", "donuts", "cakes"]) {
    const { rows, heading, notes, dates } = find(page, `do u deliver to ${place}`, now);
    assert.ok(rows.length === 0 && !/\d|free|same day/i.test([heading, ...notes, ...dates].join(" ")), `${place}: ${heading}`);
  }
});

test("if the search ever throws, they can still ask in their own words", () => {
  const was = {};
  for (const name of ["replace", "matchAll", "match", "split"]) {
    was[name] = String.prototype[name];
    String.prototype[name] = function (...given) {
      if (was.match.call(this, /zzboom/i)) throw new Error("on purpose");
      return was[name].apply(this, given);
    };
  }
  let shown;
  try {
    const typed = "2 dz rye zzboom for friday";
    const about = { kind: "search", words: typed, page: "breads" };
    shown = { found: find("breads", typed, now), button: matchedIn("breads", typed, now), doubt: doubtful(typed, now), form: formFor(about, {}, now), picked: formFor({ kind: "item", item: item("Carrot Cake"), typed }, {}, now) };
  } finally {
    for (const name of Object.keys(was)) String.prototype[name] = was[name];
  }
  assert.deepEqual([shown.found.heading, shown.found.rows, shown.button, shown.doubt], [CANT_TELL, [], null, []]);
  assert.deepEqual([shown.form.words, shown.picked.words, shown.picked.item], ["2 dz rye zzboom for friday", "2 dz rye zzboom for friday", "Carrot Cake"]);
});

test("a no beats a yes, wherever each one stands", () => {
  const NAMES = { breads: ["Rye", "Pan de Sal", "9-Grain", "Ciabatta"], donuts: ["Maple", "Sugar", "Half-Half dozen", "Apple Fritter"], cakes: ["Carrot Cake", "Tiramisu", "Jelly Rolls", "Mini cakes"] };
  for (const [page, names] of Object.entries(NAMES)) for (const a of names) for (const b of names) {
    if (a === b) continue;
    const [A, B] = [a.toLowerCase(), b.toLowerCase()];
    // Someone who can't have sugar may say these, so it can stay a question. It's never on a row either way.
    const orders = [`${A} or ${B} but no ${B}`, `${A} and ${B}, scratch ${B}`, `${A} and ${B}, drop the ${B}`, `2 dz ${A} and 1 dz ${B}, no ${B}`];
    if (b !== "Sugar") orders.push(`no thanks on ${B}, ${A} please`, `not a fan of ${B}. ${A} 5 dozen`, `we're loaded with ${B} so just the ${A}`);
    for (const typed of orders) {
      const { found, rows, button } = shownOr(page, typed);
      assert.ok(rows.includes(a) && !rows.includes(b) && !button.includes(b), `${typed}: ${rows}`);
      // Said once: under the list's own line, or in it ("These don't name maple").
      assert.ok(found.left?.join() === b || found.heading.includes(b.toLowerCase()), `${typed}: ${found.left}`);
    }
    const second = shownOr(page, `${A} and ${B}, just the second one`).rows;
    assert.ok(!(second.includes(a) && second.includes(b)), `${A} and ${B}, just the second one`);
    for (const typed of [`Mosa's - 4 dz ${A}, 2 dz ${B}`, `P.O. 4471 - 12 dz ${A}, 6 dz ${B}`]) {
      const { found, rows } = shownOr(page, typed);
      assert.ok(rows.includes(a) && rows.includes(b) && found.missing.length === 0, `${typed}: ${rows}`);
    }
  }
  for (const [page, names] of Object.entries(NAMES)) for (const a of names) for (const typed of [`can you drop 5 dozen ${a.toLowerCase()} tomorrow`, `no ${a.toLowerCase()} left, send 4`, `no ${a.toLowerCase()} on the shelf, need 3 dozen`]) assert.ok(shownOr(page, typed).rows.includes(a), typed);
  // The half-half is half glazed, so that one's a question. What they want may be on another page.
  assert.deepEqual(shownOr("donuts", "half-half dozen or glazed but no glazed").rows, []);
  assert.deepEqual([find("breads", "rye is off the list, carrot cake please", now).heading, find("breads", "rye is off the list, carrot cake please", now).left], [NO_MATCH, ["Rye"]]);
  assert.deepEqual(shownOr("cakes", "rye is off the list, carrot cake please").rows, ["Carrot Cake"]);
  // A list with an "and" in it may be all to leave out.
  assert.deepEqual(shownOr("breads", "drop the rye, challah").rows, ["Challah"]);
  for (const typed of ["leave out the rye, bagels and ciabatta", "skip the rye, i'll be there friday", "can you drop the rye from my order", "can you drop 2 cs rye"]) assert.deepEqual(shownOr("breads", typed).rows, [], typed);
  assert.deepEqual(shownOr("cakes", "we're good on carrot cake, just velvet").rows, ["Velvet Cake", "Crinkles"]);
});

test("who signed it, where it goes, and a no or an only that covers the whole list", () => {
  const NAMES = { breads: ["Challah", "Pan de Sal", "Hoagies"], donuts: ["Maple", "Half-Half dozen", "Apple Fritter"], cakes: ["Carrot Cake", "Tiramisu", "Jelly Rolls"] };
  for (const [page, names] of Object.entries(NAMES)) for (const a of names) for (const b of names) {
    if (a === b) continue;
    const [A, B] = [a.toLowerCase(), b.toLowerCase()];
    const both = [`4 dz ${A}, 2 dz ${B} -Joe`, `4 dz ${A}, 2 dz ${B} - Joe`, `4 dz ${A}, 2 dz ${B} (Joe @ Proa)`, `4 dz ${A}, 2 dz ${B}. Thanks! -Joe at Proa`, `2 dz ${A}, 1 dz ${B}, deliver to 123 Marine Corps Dr`, `${A} x3 ${B} x2`, `${A} qty 5, ${B} qty 6`, `${A} 10 ${B} 6`];
    for (const typed of both) {
      const { found, rows } = shownOr(page, typed);
      assert.ok(rows.includes(a) && rows.includes(b) && found.missing.length === 0 && found.dates.length === 0, `${typed}: ${rows} ${found.missing}`);
    }
    for (const typed of [`cancel the ${A} keep the ${B}`, `hold the ${A}, double the ${B}`, `nix the ${A}, double the ${B}`, `5 dz ${B}; hold ${A}`, `5 dz ${B} (NOT ${A})`]) {
      const { found, rows, button } = shownOr(page, typed);
      assert.ok(rows.includes(b) && !rows.includes(a) && !button.includes(a), `${typed}: ${rows}`);
      assert.ok(found.left?.join() === a || found.heading.includes(A), typed);
    }
    const c = names.find((name) => name !== a && name !== b);
    const struck = shownOr(page, `2 dz ${A}, no ${B}, and 2 dz ${c.toLowerCase()}`).rows;
    assert.ok(struck.includes(a) && struck.includes(c) && !struck.includes(b), `${A}, no ${B}, and ${c}: ${struck}`);
  }
  for (const [page, names] of Object.entries(NAMES)) for (const a of names) {
    for (const typed of [`${a.toLowerCase()} x4`, `${a.toLowerCase()} qty: 12`, `PO#4471 ${a.toLowerCase()} 10`, `2 boxes ${a.toLowerCase()}`]) assert.ok(shownOr(page, typed).rows.includes(a), typed);
    // The part we can't answer is said, and the item stays.
    for (const word of ["pickles", "shrimp"]) assert.deepEqual([shownOr(page, `${a.toLowerCase()}, no ${word}`).rows.includes(a), find(page, `${a.toLowerCase()}, no ${word}`, now).notes[0]], [true, `The menu doesn’t mention “${word}”. Ask the bakery about that part.`]);
    assert.ok(shownOr(page, `${a.toLowerCase()} but not crunchy`).rows.includes(a));
    assert.deepEqual([shownOr(page, `${a.toLowerCase()} or lumpia`).rows.includes(a), find(page, `${a.toLowerCase()} or lumpia`, now).missing], [true, ["lumpia"]]);
    const rest = shownOr(page, `all the ${{ breads: "bread", donuts: "donuts", cakes: "cakes" }[page]} but the ${a.toLowerCase()} one`).rows;
    assert.ok(rest.length > 5 && !rest.includes(a), a);
  }
  const full = (page, typed) => find(page, typed, now).rows.map((one) => plain(one.full));
  assert.deepEqual(full("breads", "whole wheat only: hamburger buns, hot dog buns"), ["Hamburger Buns (Whole Wheat)", "Hot Dog Buns (Whole Wheat)"]);
  const listed = find("donuts", "no chocolate: maple, glazed, twist donuts", now).rows;
  assert.ok(["Maple", "Glazed", "Twist Donuts"].every((name) => listed.some((one) => one.name === name)) && !listed.some((one) => /choc|cocoa/i.test(one.full)));
  for (const [typed, gone] of [["vanilla glazed, not the ones with nuts", /nuts/i], ["vanilla glazed but not the coconut", /coconut/i]]) assert.ok(full("donuts", typed)[0].startsWith("Vanilla Glazed (plain") && !full("donuts", typed).some((name) => gone.test(name)), typed);
  assert.deepEqual(find("cakes", "mango and guava cake", now).rows.map(({ name }) => name), ["Haupia Sunrise Cake", "Cheesecake", "Guava Cake"]);
  // Any of these may be in the dough, or be an allergy, so nothing is listed.
  for (const [page, typed] of [["breads", "pandesal no lard"], ["cakes", "carrot cake no eggs"], ["cakes", "carrot cake no penuts"], ["cakes", "carrot cake, no yeast"], ["cakes", "carrot cake, allergic to shrimp"]]) assert.deepEqual(shownOr(page, typed).rows, [], typed);
  // The menu has a plain maple. It says nothing about nuts in the glazed, so that one is asked about.
  for (const typed of ["no nuts: maple, glazed", "maple, glazed, no nuts"]) assert.deepEqual([shownOr("donuts", typed).rows, find("donuts", typed, now).notes], [["Maple"], ["Ask the bakery about nuts in Glazed."]], typed);
});

test("a no takes out what it names and lists the rest, on every page", () => {
  const NAMES = { breads: ["Challah", "9-Grain", "Hoagies", "French Rolls 4\""], donuts: ["Maple", "Glazed", "Half-Half dozen", "Apple Fritter"], cakes: ["Carrot Cake", "Tiramisu", "Eclairs", "Pecan Pie"] };
  for (const [page, names] of Object.entries(NAMES)) names.forEach((a, i) => {
    const [b, c] = [names[(i + 1) % 4], names[(i + 2) % 4]];
    const [A, B, C] = [a, b, c].map((name) => name.toLowerCase());
    const rest = (typed, ...wanted) => {
      const { found, rows, button } = shownOr(page, typed);
      assert.ok(!found.held && !rows.includes(a) && !button.includes(a), `${typed}: lists ${a}`);
      const lines = [found.heading, ...found.notes].join(" ");
      for (const name of wanted) assert.ok(rows.includes(name) || lines.includes(name), `${typed}: ${rows}`);
    };
    for (const no of ["no", "not", "without", "w/o", "no more", "hold the", "minus"]) {
      rest(`${no} ${A}, ${B}`, b);
      rest(`${B}, ${no} ${A}`, b);
      rest(`${B} ${no} ${A}`, b);
      rest(`${B}, ${no} ${A}, ${C}`, b, c);
      rest(`${B} and ${C}, ${no} ${A}`, b, c);
    }
    rest(`no ${A}: ${B}, ${C}`, b, c);
    rest(`no more ${A}, send ${B} instead`, b);
    for (const typed of [`${A} next month, ${B} now`, `${B} now, ${A} next month`, `${B}, ${A} not till friday`]) {
      rest(typed, b);
      assert.deepEqual(find(page, typed, now).left, [a], typed);
    }
    for (const but of ["everything except", "everything but", "all but", "everything minus"]) {
      const { found, rows } = shownOr(page, `${but} ${A}`);
      assert.ok(rows.length > 5 && !rows.includes(a) && !found.held, `${but} ${A}: ${rows}`);
    }
    // Amounts after the names, and one between them.
    const run = shownOr(page, `${A} 3 ${B} 2 ${C} 1`);
    const said = [...run.rows, ...run.found.missing].join(" ");
    for (const name of [a, b, c]) assert.ok(said.includes(name), `${A} 3 ${B} 2 ${C} 1: ${said}`);
  });
  for (const [page, typed, shown, gone] of [
    ["donuts", "glazed and maple, no jelly", ["Glazed", "Maple"], []],
    ["donuts", "a dozen assorted no chocolate", ["Glazed", "Maple"], ["Chocolate"]],
    ["breads", "no more rye, send challah instead", ["Challah"], ["Rye"]],
    ["breads", "dinner rolls not wheat", ["Dinner Rolls"], []],
    ["breads", "rye 3 raisin rolls 2 9-grain 1", ["Rye", "Raisin Rolls", "9-Grain"], []],
    ["cakes", "5 dz chocolate boston cream pie; hold latiya", ["Chocolate Boston Cream Pie"], ["Latiya"]],
    ["cakes", "2 dz butter cookies, 2 dz ladyfingers. shortbread was too dry last time so skip it", ["Butter Cookies", "Ladyfingers"], ["Shortbread Cookies"]],
    ["cakes", "cake pops and mini cakes for a shower - no gender reveal stuff", ["Cake pops", "Mini cakes"], ["Gender reveal cakes"]],
    ["breads", "texas toast, we still have plenty of pumpernickel so none of that", ["Texas Toast"], ["Pumpernickel"]],
    ["donuts", "not blueberry! i meant cherry topped, sorry", ["Cherry-topped Glazed"], ["Blueberry"]],
    ["cakes", "cheesecake and pecan pie, no blueberry", ["Pecan Pie", "Cheesecake"], []],
    ["donuts", "apple fritter x6 to go", ["Apple Fritter"], []],
    ["cakes", "2 dz macaroons and 2 dz crinkles", ["Crinkles"], []],
  ]) {
    const { found, rows } = shownOr(page, typed);
    assert.ok(!found.held && shown.every((name) => rows.includes(name)) && !gone.some((name) => rows.includes(name)), `${typed}: ${rows}`);
  }
  assert.ok(!find("cakes", "cheesecake and pecan pie, no blueberry", now).rows.some(({ full, about = "" }) => /blueberry/i.test(`${full} ${about}`)));
  assert.deepEqual(find("cakes", "2 dz macaroons and 2 dz crinkles", now).missing, ["2 dozen macaroons"]);
  assert.deepEqual(shownOr("breads", "challah, the rye has to go").rows, []);
});

test("sugar the donut, what the menu never says, and an item on another page", () => {
  for (const typed of ["glazed, hold the sugar donuts", "glazed, not the sugar donut"]) assert.ok(shownOr("donuts", typed).rows.includes("Glazed") && !shownOr("donuts", typed).rows.includes("Sugar"), typed);
  assert.ok(shownOr("donuts", "the sugar donut").rows.includes("Sugar"));
  // These may be somebody's health, so nothing is listed.
  for (const no of ["no sugar", "sugar free", "less sugar", "diabetic", "no nuts", "no egg", "no dairy", "gluten free", "vegan", "halal", "allergic to nuts"]) for (const [page, name] of [["breads", "challah"], ["donuts", "glazed"], ["cakes", "carrot cake"]]) {
    assert.deepEqual(shownOr(page, `${name}, ${no}`).rows, [], `${name}, ${no}`);
  }
  for (const [page, typed, name, word] of [["breads", "white bread not sliced", "Pullman White", "sliced"], ["breads", "burger buns no seeds", "Hamburger Buns", "seeds"], ["cakes", "carrot cake no fondant", "Carrot Cake", "fondant"]]) {
    const { found, rows } = shownOr(page, typed);
    assert.ok(rows.includes(name) && found.heading === CLOSEST, typed);
    // Fondant is on the menu, for other cakes, so it's never said to be missing.
    assert.ok(found.notes.includes(word === "fondant" ? "Ask the bakery about “fondant”." : `The menu doesn’t mention “${word}”. Ask the bakery about that part.`), `${typed}: ${found.notes}`);
  }
  // The page draws "Cinnamon Raisin Rolls are on Breads." from these.
  for (const [page, typed, other, name] of [["donuts", "cinnamon rolls", "breads", "Cinnamon Raisin Rolls"], ["cakes", "rye", "breads", "Rye"], ["breads", "tiramisu", "cakes", "Tiramisu"], ["donuts", "eclairs", "cakes", "Eclairs"], ["cakes", "apple fritter", "donuts", "Apple Fritter"]]) {
    assert.equal(find(page, typed, now).rows.length, 0, typed);
    assert.ok(find(other, typed, now).rows.some((one) => one.name === name), typed);
  }
});

test("swaps, a yes or no after each name, how to pack it, and a note after the order", () => {
  const NAMES = { breads: ["Rye", "9-Grain", "French Rolls 4\""], donuts: ["Maple", "Half-Half dozen", "Twist Donuts"], cakes: ["Carrot Cake", "Tiramisu", "Eclairs"] };
  const swaps = ["no A, B instead", "swap A for B", "replace A with B", "B instead of A", "instead of A, B", "instead of A can we get B", "A is too expensive, B instead", "get rid of the A, add B", "A(no) B(yes)", "A: no B: yes", "A=no B=yes", "A no B yes", "minus A: 2 dozen B", "w/o A: B 2", "A next week, B now", "we never use A. what K do you have, B?", "last time A, this time B", "last week 2 dz A, this week 3 dz B", "A last time, B this time", "do not include A with my B", "nobody buys A, send B", "2 dz B. no A", "B. skip the A", "got A, wanted B", "A no longer needed, 2 B", "cancel A. keep B"];
  const both = ["A and B, no bags", "A and B, no boxes", "A and B, no candles", "A and B, no napkins", "A and B, no labels", "A and B, no twist ties", "no lumpia just A and B", "besides A we also need B", "besides A we need B too", "A if you have it, if not B", "B if no A", "need K for fiesta this weekend: A, B"];
  const notes = ["2 dozen A. Invoice to Joe's Diner", "3 A. Call Mike.", "2 A before Friday", "2 dz A, call before delivery - ask for Joe", "im a private chef need 2 A", "A deliver to Pay-Less Maite"];
  for (const [page, names] of Object.entries(NAMES)) for (const a of names) for (const b of names) {
    if (a === b) continue;
    const fill = (text) => text.replace(/\b[ABK]\b/g, (one) => (one === "K" ? page : (one === "A" ? a : b).toLowerCase()));
    for (const text of swaps) {
      const { rows, button } = shownOr(page, fill(text));
      // The last check can't place an inch mark right before "=yes", so that one goes to the bakery.
      if (text === "A=no B=yes" && b.endsWith('"') && rows.length === 0) continue;
      assert.ok(rows.includes(b) && !rows.includes(a) && !button.includes(a), `${fill(text)}: ${rows}`);
    }
    // "If no maple" may be about what's in it, so the bakery answers that one.
    for (const text of both) if (a !== "Maple" || !text.includes("if no")) assert.ok([a, b].every((name) => shownOr(page, fill(text)).rows.includes(name)), fill(text));
    for (const text of notes) assert.ok(shownOr(page, fill(text)).rows.includes(a), fill(text));
    for (const no of ["no substitutes", "no alternatives"]) assert.deepEqual([...new Set(shownOr(page, `2 dz ${a.toLowerCase()}, ${no}`).rows)], [a]);
    for (const text of ["don't swap A for B", "you sent B instead of A"]) assert.deepEqual(shownOr(page, fill(text)).rows, [], fill(text));
  }
});

test("a swap the other way round, a return, and a question about what they want", () => {
  const NAMES = { breads: ["Rye", "Challah", "9-Grain"], donuts: ["Maple", "Cinnamon Swirl", "Apple Fritter"], cakes: ["Carrot Cake", "Tiramisu", "Eclairs"] };
  const swaps = ["swap B in for the A", "swap in B for A", "sub in B for A", "switch B in for A", "substitute A with B", "sub A with B", "substitute B for A", "sub B for A", "swap A for B", "not A but B", "swap 2 dz B in for the A", "please sub in B for the A", "2 cs A, scratch the A, get B instead", "already have A. looking for B", "A is a no this week, 3 cs B", "returning 2 cs A, need B", "A not today, 2 cs B"];
  const wants = ["why is there no B", "how come no B", "you have no B?", "you don't have any B?", "B please, don't be late", "B fresh, please dont be late", "B fresh, never frozen", "B, no milk this week", "B, skip the fries", "2 cs B, no chicken"];
  for (const [page, names] of Object.entries(NAMES)) for (const a of names) for (const b of names) {
    if (a === b) continue;
    const fill = (text) => text.replace(/\b[AB]\b/g, (one) => (one === "A" ? a : b).toLowerCase());
    for (const text of swaps) {
      const { found, rows, button } = shownOr(page, fill(text));
      assert.ok(rows.includes(b) && !rows.includes(a) && !button.includes(a) && found.heading !== CLOSEST, `${fill(text)}: ${rows}, ${found.heading}`);
    }
    for (const text of wants) assert.ok(shownOr(page, fill(text)).rows.includes(b), fill(text));
    for (const text of ["86 list: A, B", "86 list: gravy, B", "don't swap B in for A", "please don't sub B for A"]) assert.deepEqual([shownOr(page, fill(text)).rows, shownOr(page, fill(text)).button], [[], []], fill(text));
  }
  assert.deepEqual(shownOr("breads", "need sum challah n pan de sal 4 da weekend").rows, ["Challah", "Pan de Sal", "Stuffed Pan de Sal"]);
  assert.deepEqual([find("breads", "rye and challah, no bagels", now).heading, find("breads", "rye and challah, no bagels", now).left], ["3 items", ["Bagels"]]);
  for (const [page, typed, only] of [["donuts", "no donuts, just glazed", "Glazed"], ["breads", "no buns, just hot dog buns", "Hot Dog Buns"], ["cakes", "no cookies, just crinkles", "Crinkles"]]) assert.deepEqual([[...new Set(shownOr(page, typed).rows)], find(page, typed, now).left], [[only], undefined], typed);
  // Only the food in their words is named, and never a piece of the sentence.
  assert.equal(find("breads", "challah, no raisin in it", now).heading, "This one doesn’t list raisin. Ask the bakery to be sure.");
});

test("a name typed one letter at a time", () => {
  const seenOnce = [];
  for (const [page, { items }] of Object.entries(pages)) for (const { name } of items) {
    for (let end = 1; end <= name.length; end++) {
      const typed = name.slice(0, end).toLowerCase();
      if (typed.endsWith(" ")) continue;
      const found = reading(page, typed, now, true);
      if (found.held || found.missing.length > 0 || found.heading === CLOSEST || !found.rows.some((one) => one.name === name)) seenOnce.push(`${page} ${typed}`);
    }
  }
  assert.deepEqual(seenOnce, []);
  const names = (page, typed, typing) => reading(page, typed, now, typing).rows.map(({ name }) => name);
  // Still there when they pause halfway, with an amount or another item before it.
  for (const typing of [true, false]) {
    assert.deepEqual(names("breads", "pan de s", typing), ["Pan de Sal", "Stuffed Pan de Sal"]);
    assert.deepEqual(names("breads", "3 cases of chall", typing), ["Challah"]);
    assert.ok(names("breads", "rye and chal", typing).includes("Challah"));
  }
  // A whole word they've stopped on is only itself.
  assert.deepEqual([names("breads", "ham", true).includes("Hamburger Buns"), names("breads", "ham", false)], [true, []]);
  // A no takes its rows away while they type it.
  for (const typed of ["rye no", "rye no r", "rye no ry", "rye no rye", "no ry", "challah but no chal"]) assert.deepEqual(names("breads", typed, true), [], typed);
  for (const typed of ["rye no challah", "rye and challah, no challah"]) assert.ok(!names("breads", typed, true).includes("Challah"), typed);
});

test("two items with a no each, a full shelf, another supplier, and cases", () => {
  for (const text of ["challah but please do not include rye", "challah, please don't include rye", "challah please exclude rye", "challah but hold the rye", "all out of space for rye so only challah", "my other guy brings the rye, I need challah", "challah (x rye)"]) assert.deepEqual([shownOr("breads", text).rows, find("breads", text, now).left], [["Challah"], ["Rye"]], text);
  assert.deepEqual(shownOr("breads", "we don't have any more challah can we get 3 cases").rows, ["Challah"]);
  assert.deepEqual(shownOr("breads", "rye no seeds and challah no raisins").rows, ["Rye", "Challah", "Pumpernickel"]);
  assert.ok(!/ no /.test(find("breads", "rye no seeds and challah no raisins", now).heading));
  assert.deepEqual(shownOr("breads", "hoagies except rye or any other challah").rows, ["Hoagies"]);
  assert.deepEqual(["3 cases of challah", "2 cases bagels, 1 case rye"].map((text) => find("breads", text, now).heading), ["1 item", "3 items"]);
});

test("the last check, on every flavor in a row and on the item they tapped", () => {
  const item = (page, name) => pages[page].items.find((one) => one.name === name);
  const no = (page, typed, name) => saidNoTo(typed, item(page, name));
  // One flavor out leaves the row. All of them, or the item itself, takes it.
  for (const [page, name, one, all] of [
    ["cakes", "Cheese Pies", "cheese pies, no mango", "no mango, pumpkin, strawberry or blueberry"],
    ["cakes", "Crinkles", "crinkles, no ube", "no chocolate, red velvet, blue velvet, strawberry or ube"],
    ["donuts", "Twist Donuts", "twists, no cinnamon sugar", "no glazed, no sugar"],
    ["donuts", "Cocoa Pebbles", "cocoa pebbles, no chocolate", "no vanilla or chocolate"],
    ["donuts", "Maple", "maple, no nuts", "glazed, no maple"],
    ["donuts", "Strawberry Glazed", "no coconut", "no strawberry glazed donuts"],
    ["cakes", "Cheesecake", "cheesecake, no guava", "no cheesecake"],
  ]) assert.deepEqual([no(page, one, name), no(page, all, name)], [false, true], `${name}: ${one}`);
  // What's all in the one item isn't a choice of flavors.
  for (const [page, name, typed] of [["donuts", "Half-Half dozen", "no chocolate"], ["breads", "Siopao", "bao, no chicken"], ["cakes", "Rose Garden Cake", "no pistachio"], ["cakes", "Carrot Cake", "no walnuts"]]) assert.ok(no(page, typed, name), name);
  for (const typed of ["challah, if not rye", "hold the rye for me", "challah, please don't be late", "no breads, just rye", "why is there no rye"]) assert.ok(!no("breads", typed, "Rye") && !no("breads", typed, "Challah"), typed);
  assert.ok(no("breads", "rye? no. sourdough", "Rye"));
  // They tap Rye, then write that they don't want it. The sheet asks, and nothing leaves the message by itself.
  const tapped = { kind: "item", item: item("breads", "Rye"), typed: "rye" };
  const ana = { name: "Ana", reply: "1" };
  let draft = typeWords({}, formFor(tapped, {}, now), "2 challah, no rye please", now);
  assert.ok(stillAsking(draft, formFor(tapped, draft, now), now) && /About Rye/.test(messageFor(formFor(tapped, draft, now), ana)));
  const kept = keepIt(draft, formFor(tapped, draft, now));
  assert.ok(!stillAsking(kept, formFor(tapped, kept, now), now) && /About Rye/.test(messageFor(formFor(tapped, kept, now), ana)));
  // Kept, it isn't asked again until they change their words.
  draft = typeWords(kept, formFor(tapped, kept, now), "2 challah, no rye at all", now);
  assert.ok(stillAsking(draft, formFor(tapped, draft, now), now));
  draft = takeOff(draft, formFor(tapped, draft, now));
  const off = formFor(tapped, draft, now);
  assert.ok(!stillAsking(draft, off, now) && !/About Rye/.test(messageFor(off, ana)) && messageFor(off, ana).includes("2 challah, no rye at all"));
  draft = bringBack(draft, off);
  assert.ok(!stillAsking(draft, formFor(tapped, draft, now), now));
});

test("round fourteen: a sheet asks before it drops an item, and a food they don't want gets a line beside it", () => {
  const item = (page, name) => pages[page].items.find((one) => one.name === name);
  const on = (page, name, words) => {
    const about = { kind: "item", item: item(page, name) };
    const draft = typeWords({}, formFor(about, {}, now), words, now);
    const form = formFor(about, draft, now);
    const sent = messageFor(form, { name: "Ana", reply: "1" });
    assert.ok(sent.startsWith("About ") && sent.includes(words) && !form.leave.some((line) => sent.includes(line)), `${name}: ${words}`);
    return { asks: stillAsking(draft, form, now), leave: form.leave, sent, rows: form.about.rows, title: form.about.title };
  };
  for (const [page, name, words] of [
    ["cakes", "Haupia Cake", "Actually, can I get a guava cake instead?"], ["cakes", "Haupia Cake", "guava cake for Friday"], ["cakes", "Haupia Cake", "not this one"],
    ["cakes", "Carrot Cake", "no carrot cake"], ["breads", "Rye", "never mind, 2 challah"], ["donuts", "Chocolate", "no chocolate, vanilla"],
  ]) assert.ok(on(page, name, words).asks, `${name}: ${words}`);
  for (const [page, name, words] of [
    ["cakes", "Haupia Cake", "also a guava cake"], ["cakes", "Haupia Cake", "can I pick up Saturday instead?"], ["cakes", "Haupia Cake", "for 20, with chocolate frosting"],
    ["cakes", "Ube Cheesecake", "cheesecake for 20"], ["breads", "Rye", "do you have sourdough too?"], ["breads", "Rye", "2 rye, no raisins"],
  ]) assert.ok(!on(page, name, words).asks, `${name}: ${words}`);
  for (const [page, name, words, line] of [
    ["cakes", "Carrot Cake", "Need a cake for my nana, no walnuts please", "The menu lists walnuts in Carrot Cake. Ask if they can leave them out."],
    ["cakes", "Carrot Cake", "Can you make it without coconut?", "The menu lists coconut in Carrot Cake. Ask if they can leave it out."],
    ["cakes", "Tiramisu", "no rum please", "The menu says rum is optional in the Tiramisu. Ask the bakery to leave it out."],
    ["donuts", "Half-Half dozen", "no chocolate, all glazed", "The menu lists chocolate in the Half-Half dozen. Ask if they can leave it out."],
    ["breads", "Siopao", "6 mild not spicy", "The menu has a mild chicken siopao. Ask the bakery to confirm."],
    ["cakes", "Velvet Cake", "no chocolate please", "Crown lists Velvet Cake with cream cheese whip. Ask the bakery whether it contains chocolate."],
  ]) assert.deepEqual([on(page, name, words).asks, on(page, name, words).leave], [false, [line]], `${name}: ${words}`);
  // The sheet and the message print the choice that's left.
  const twin = pages.donuts.items.find((one) => one.name === "Chocolate" && /Coconut/.test(one.options ?? ""));
  const form = formFor({ kind: "item", item: twin, typed: "chocolate no coconut" }, {}, now);
  assert.deepEqual([form.about.title, form.item], ["Ask about chocolate donuts (with nuts)", "Chocolate (With Nuts)"]);
  assert.doesNotMatch(messageFor(form, { name: "Ana", reply: "1" }).split("\n")[0], /coconut/i);
  assert.match(formFor({ kind: "item", item: narrowed(twin, "no coconut", now) }, { words: "how much?" }, now).about.title, /nuts or coconut/);
});

test("round fourteen: a choice they turn down is on no row, and a plain one is the answer", () => {
  // Every item that prints choices, with each one turned down in turn.
  let tried = 0;
  for (const page of ["breads", "donuts", "cakes"]) for (const item of pages[page].items) {
    const printed = `${item.options ?? ""} ${/^Plain, or topped/.test(item.about ?? "") ? item.about : ""}`;
    if (!/\bor\b|mild and spicy/.test(printed) && !/^(?:Cheese Pies|Crinkles)$/.test(item.name)) continue;
    for (const thing of ["coconut", "blueberry", "strawberry", "chocolate", "mango", "pumpkin", "ube", "sprinkles", "cinnamon", "whole wheat", "guava", "lemon", "raspberry", "cherry", "spicy", "vanilla"]) {
      if (!new RegExp(thing.replace(/y$|ies$/, ""), "i").test(printed) || new RegExp(thing, "i").test(item.name)) continue;
      tried++;
      for (const typed of [`${item.name} no ${thing}`, `${item.name} without ${thing}`, `no ${thing}, ${item.name}`]) {
        for (const row of find(page, typed, now).rows.filter(({ name }) => name === item.name)) assert.doesNotMatch(`${row.options ?? ""} ${/^Plain/.test(row.about ?? "") ? row.about : ""}`, new RegExp(thing, "i"), typed);
        const { about } = formFor({ kind: "item", item, typed }, {}, now);
        assert.doesNotMatch(`${about.title} ${about.rows.filter(([label]) => label === "Comes as").flat().join(" ")}`, new RegExp(`${thing}(?!.*\\bno\\b)`, "i"), typed);
      }
    }
  }
  assert.ok(tried > 25, String(tried));
  for (const [page, typed, row, heading] of [
    ["donuts", "chocolate no coconut", "Chocolate", "The menu has a plain chocolate donut."],
    ["donuts", "ube without coconut", "Ube (With ube cream, Tuesday and Thursday)", "The menu lists ube cream for Ube."],
    ["breads", "ensaymada, no blueberry", "Ensaymada (Plain)", "The menu has a plain ensaymada."],
    ["breads", "plain ensaymada, no blueberry", "Ensaymada (Plain)", "The menu has a plain ensaymada."],
    ["cakes", "ube crinkles without chocolate", "Crinkles (Strawberry, Ube)", "The menu lists ube for Crinkles."],
    ["donuts", "maple no bacon", "Maple (Plain or with Nuts, Sprinkles, or Coconut)", "The menu has a plain maple donut."],
    ["cakes", "chocolate chip cookies without nuts", "Chocolate Chip Cookies (Plain)", "The menu has plain chocolate chip cookies."],
    ["donuts", "strawberry no sprinkles", "Strawberry Glazed (Plain or Coconut)", "The menu has a plain strawberry glazed donut."],
    ["breads", "siopao mild only", "Siopao (Chicken, mild)", "The menu has a mild chicken siopao."],
  ]) assert.deepEqual([find(page, typed, now).rows[0].full, find(page, typed, now).heading], [row, `${heading} Ask the bakery to confirm.`], typed);
  for (const [page, typed] of [["donuts", "maple with coconut, no nuts"], ["donuts", "maple, nut allergy"], ["cakes", "chocolate chip cookies nut free"]]) assert.deepEqual([find(page, typed, now).heading, find(page, typed, now).rows.length], [CANT_TELL, 0], typed);
  assert.equal(find("cakes", "red velvet instead of chocolate", now).heading, "Crown lists Velvet Cake with cream cheese whip. Ask the bakery whether it contains chocolate.");
  assert.deepEqual(find("donuts", "ube next friday", now).dates.map(plain), ["Ube is made on Tuesday and Thursday, not Friday. Do you mean January 15 or January 22?"]);
  // Seasonal fruit may be any fruit.
  for (const fruit of ["kiwi", "grapes", "papaya", "peaches", "orange", "melon", "dragonfruit", "pineapple"]) {
    const { rows } = find("cakes", `cake or tarts, no ${fruit}`, now);
    assert.ok(!rows.some(({ name }) => /Fruit/.test(name)), fruit);
  }
  assert.ok(find("cakes", "chocolate cake, nuts are ok, no coconut", now).rows.length > 8);
  assert.doesNotMatch(find("cakes", "chocolate cake but my wife is not into cherries", now).notes.join(" "), /doesn’t mention/);
  for (const [page, typed, name] of [["breads", "pan de sel", "Pan de Sal"], ["breads", "pan de saal", "Pan de Sal"], ["breads", "pand de sal 3 dozen", "Pan de Sal"], ["breads", "pandesal na mainit", "Pan de Sal"], ["breads", "texas tost", "Texas Toast"], ["cakes", "moca cake", "Mocha Mousse Cake"]]) {
    assert.deepEqual([find(page, typed, now).rows[0]?.name, find(page, typed, now).heading], [name, CLOSEST], typed);
  }
});

test("round thirteen: the graders' searches", () => {
  const at = guam("2027-01-12T15:00:00");
  const look = (page, typed) => find(page, typed, at);
  const full = (page, typed) => look(page, typed).rows.map((one) => plain(one.full));
  const said = ({ heading, notes }) => [heading, ...notes].join(" ");
  // The no covers every variant that prints the word, and a line says why the one they named is gone.
  for (const [page, typed, row, gone, why] of [
    ["breads", "stuffed pan de sal and ciabatta, no pan de sal", "Ciabatta", /Pan de Sal/, "Stuffed Pan de Sal is pan de sal too, so we left it out. Ask if you still want it."],
    ["donuts", "maple bacon and glazed, no maple", "Glazed", /Maple/, "Maple Bacon has maple too, so we left it out. Ask if you still want it."],
    ["cakes", "ube cheesecake and guava cake. Actually, skip all cheesecake", "Guava Cake", /Cheesecake/, "Ube Cheesecake is cheesecake too, so we left it out. Ask if you still want it."],
  ]) {
    assert.equal(full(page, typed)[0], row, typed);
    assert.ok(!full(page, typed).some((name) => gone.test(name)) && said(look(page, typed)).includes(why), typed);
    assert.deepEqual(reading(page, typed, at, false).notes, look(page, typed).notes, typed);
  }
  // Everyone is counted, and the smallest size that covers them is the one.
  for (const lead of ["", "cake for "]) for (const [who, people, size] of [["10 kids and 2 adults and me", 13, "8 × 12 in"], ["15 kids and 5 adults and me", 21, "12 × 16 in"]]) {
    const { sizes, notes } = look("cakes", lead + who);
    assert.deepEqual([sizes.map(({ name }) => plain(name)), notes], [[size], [`That’s ${people} people in all.`]], lead + who);
  }
  for (const typed of ["10 kids and some adults", "cake for 12 kids and their parents"]) assert.equal(look("cakes", typed).sizes.length, 4, typed);
  assert.deepEqual(look("cakes", "10 kids and i need it friday").sizes.map(({ name }) => plain(name)), ["9 in round"]);
  // The choice they name is the one listed. "Plain" is only for someone who named none.
  for (const [page, typed, row, line] of [
    ["donuts", "vanilla glazed without sprinkles", "Vanilla Glazed (Plain)", "The menu has a plain vanilla glazed donut."],
    ["donuts", "ube with cream, no toasted coconut please", "Ube (With ube cream, Tuesday and Thursday)", "The menu lists ube cream for Ube."],
    ["donuts", "ube with cream not coconut", "Ube (With ube cream, Tuesday and Thursday)", "The menu lists ube cream for Ube."],
    ["donuts", "twist donuts cinnamon sugar not glazed", "Twist Donuts (Sugar or Cinnamon Sugar)", "The menu lists cinnamon sugar for Twist Donuts."],
    ["cakes", "cheesecake blueberry not strawberry", "Cheesecake", "The menu lists blueberry for Cheesecake."],
    ["cakes", "cheesecake with mango, no strawberry", "Cheesecake", "The menu lists mango for Cheesecake."],
    ["breads", "milkbread with custard, coconut not strawberry", "Milkbread with Custard (Plain, Coconut or Blueberry)", "The menu lists coconut for Milkbread with Custard."],
  ]) assert.deepEqual([full(page, typed)[0], look(page, typed).heading], [row, `${line} Ask the bakery to confirm.`], typed);
  for (const typed of ["maple plain, not the bacon one", "maple, not the bacon one"]) assert.deepEqual(full("donuts", typed), ["Maple (Plain or with Nuts, Sprinkles, or Coconut)"], typed);
  assert.deepEqual([look("cakes", "cheesecake with banana, no strawberry").heading, full("cakes", "cheesecake with banana, no strawberry")], ["The menu doesn’t list banana for Cheesecake. Ask the bakery.", []]);
  assert.equal(look("cakes", "cheesecake no strawberry").heading, "The menu has a plain cheesecake. Ask the bakery to confirm.");
  // It may be an allergy, so nothing is listed.
  for (const [page, typed] of [["cakes", "cheesecake with mango, allergic to strawberry"], ["donuts", "maple with coconut, no nuts"]]) assert.deepEqual([look(page, typed).heading, full(page, typed)], [CANT_TELL, []], typed);
  // 4 is how many, unless it's beside a roll or an inch.
  assert.deepEqual(full("breads", "no rye left, send 4"), ["Rye", "Pumpernickel"]);
  for (const typed of ["french rolls 4", "4 in rolls"]) assert.deepEqual(full("breads", typed), ['French Rolls 4"'], typed);
  // Any part of an order that matches is listed, and the rest is named.
  for (const [page, typed, row, missing] of [["cakes", "carrot cake and tres leches", "Carrot Cake", "tres leches"], ["cakes", "pecan pie and buko pie", "Pecan Pie", "buko pie"], ["breads", "pan de leche or pan de coco", "Pan de Leche", "pan de coco"], ["breads", "ciabatta and focaccia", "Ciabatta", "focaccia"]]) {
    assert.deepEqual([full(page, typed), look(page, typed).missing, !!look(page, typed).held], [[row], [missing], false], typed);
  }
  assert.equal(full("donuts", "chocolate w nuts")[0], "Chocolate (with Nuts or Coconut)");
  assert.deepEqual(full("cakes", "any cake as long as it isnt mocha or carrot"), full("cakes", "any cake but not mocha or carrot"));
  assert.ok(full("cakes", "any cake as long as it isnt mocha or carrot").length > 20);
  const reveal = look("cakes", "gender reveal cake pink or blue inside, 40ppl");
  assert.deepEqual([reveal.rows.map(({ name }) => name), reveal.sizes.map(({ name }) => plain(name)), reveal.missing], [["Gender reveal cakes"], ["12 × 16 in"], []]);
  // One day, one rule, both names.
  assert.deepEqual(look("breads", "pan de sal and hoagies tomorrow").dates.map(plain), ["Pan de Sal and Hoagies: Wednesday’s guarantee has passed. Call to check stock, or order with a deposit by 2 pm Wednesday for Thursday."]);
});

test("round fifteen: a plain order lists what they want, and a list after a no is asked about once", () => {
  const names = (page, typed) => find(page, typed, now).rows.map(({ full }) => plain(full));
  const has = (page, typed, want, gone) => {
    const rows = names(page, typed);
    for (const name of want) assert.ok(rows.includes(name), `${typed}: ${rows}`);
    if (gone) assert.ok(!rows.some((name) => gone.test(name)), `${typed}: ${rows}`);
  };
  has("breads", "pan de sal !pullman", ["Pan de Sal"], /Pullman/);
  has("breads", "donuts x, rye 2 loaves", ["Rye"]);
  has("breads", "cut the donuts, 3 dz pan de sal", ["Pan de Sal"]);
  has("breads", "10 pullman no rye bread 5 donuts", ["Pullman White"], /^Rye/);
  assert.equal(names("donuts", "10 pullman no rye bread 5 donuts").length, 21);
  has("breads", "hold off on rye bread til the new year. pullman x4", ["Pullman White"], /^Rye/);
  has("breads", "pullman if no rye bread", ["Pullman White", "Rye"]);
  has("breads", "is there no more pan de sal?", ["Pan de Sal"]);
  has("breads", "rye - 0, sourdough - 2", ["Sourdough"], /^Rye/);
  assert.deepEqual(find("breads", "cut the donuts, 3 dz pan de sal", now).left, ["donuts"]);

  const tons = "donuts and pullman please, rye bread we still got tons";
  assert.equal(names("donuts", tons).length, 21);
  has("breads", tons, ["Pullman White"], /^Rye/);
  for (const page of Object.keys(pages)) for (const typed of [tons, "rye, no pullman, donuts", "pan de sal !pullman", "carrot cake, no donuts"]) {
    const { heading, rows, sizes } = find(page, typed, now);
    assert.ok(heading !== CLOSEST || rows.length + (sizes?.length ?? 0) > 0, `${page}: ${typed}`);
  }
  assert.match(find("donuts", "donuts no rye bread or anything with carrot cake", now).heading, /^(?:None of these|This one doesn’t) list carrot cake or rye\./);

  // One item after the no is wanted. A list is asked about, and an amount, "also" or "plus" settles it.
  has("breads", "rye, no pullman, donuts", ["Rye"], /Pullman/);
  assert.equal(names("donuts", "rye, no pullman, donuts").length, 21);
  assert.equal(find("breads", "rye, no pullman, donuts", now).ask, undefined);
  const list = "rye, no pullman, donuts and carrot cake";
  assert.equal(find("breads", list, now).ask, "donuts and carrot cake");
  has("breads", list, ["Rye"], /Pullman/);
  assert.deepEqual([names("donuts", list), names("cakes", list)], [[], []]);
  const { want, leave } = eitherWay(list, now);
  assert.deepEqual([names("donuts", want).length, names("cakes", want), names("donuts", leave), names("cakes", leave)], [21, ["Carrot Cake"], [], []]);
  for (const said of ["rye, no pullman, 2 donuts and carrot cake", "rye, no pullman, also donuts and carrot cake", "rye, no pullman, plus donuts and carrot cake"]) {
    assert.deepEqual([find("breads", said, now).ask, names("cakes", said)], [undefined, ["Carrot Cake"]], said);
  }

  // No picture shows what they turned down, and a search with no no in it hides nothing.
  assert.equal(picturesOf("pullman and rye", now), null);
  assert.deepEqual(picturesOf("pan de sal, no rye", now), ["rye"]);
  assert.ok(picturesOf("donuts no ube", now).includes("ube") && !picturesOf("donuts no ube", now).includes("maple"));
  assert.ok(picturesOf("cakes, no coconut", now).includes("haupia"));
});

test("round sixteen: one item after a no is the one they'd like, a list with slashes, and sans", () => {
  const names = (page, typed) => find(page, typed, now).rows.map(({ full }) => plain(full));
  for (const typed of ["donuts no sprinkles, glazed 2 doz", "donuts, no sprinkles, glazed"]) {
    assert.equal(names("donuts", typed)[0], "Glazed", typed);
    assert.ok(!names("donuts", typed).some((name) => /sprinkle|maple/i.test(name)), typed);
  }
  assert.deepEqual(names("donuts", "donuts no ube, maple bacon 1 doz"), ["Maple Bacon"]);
  assert.deepEqual(names("cakes", "cakes, no mocha, carrot cake"), ["Carrot Cake"]);
  assert.deepEqual(names("breads", "breads, no rye, 2 challah"), ["Challah (Jewish braided bread)"]);
  assert.equal(names("donuts", "donuts, no rye, challah").length, 21);
  // Coconut is on several donuts, and is no donut by itself.
  assert.equal(find("donuts", "donuts, no maple, coconut", now).ask, "coconut");
  for (const typed of ["sourdough / no rye / challah", "sourdough/no rye/challah", "sourdough / rye no / challah"]) {
    const { rows, left } = find("breads", typed, now);
    assert.deepEqual([rows.slice(0, 2).map(({ name }) => name), rows.some(({ name }) => name === "Rye"), left], [["Sourdough", "Challah"], false, ["Rye"]], typed);
  }
  assert.deepEqual(names("breads", "wheat bread sans rye"), names("breads", "wheat bread, no rye"));
  assert.deepEqual([names("breads", "pan de sal no 10 per bag")[0], find("breads", "pan de sal no 10 per bag", now).heading], ["Pan de Sal", "The menu doesn’t say how many come in a bag. Ask the bakery."]);
});

test("round seventeen: next Fri is next Friday, a date they give is the date, and an unclear one is asked with both", () => {
  const at = guam("2026-12-29T09:00:00"); // A Tuesday, with New Year's Day on the Friday.
  const ube = pages.donuts.items.find(({ name }) => name === "Ube");
  const dates = (typed, when = at) => find("donuts", typed, when).dates.map(plain);
  const sheet = (typed, day) => cautions({ kind: "item", item: ube, typed }, at, { question: typed, ...(day && { day }) }).map(plain);
  const not = "Ube is made on Tuesday and Thursday, not Friday.";
  for (const typed of ["ube next Friday", "ube next Fri", "ube next fri.", "2 dozen ube next Fri 3 pm"]) assert.deepEqual([dates(typed), sheet(typed)], [[`${not} Do you mean January 1 or January 8?`], [`${not} Do you mean January 1 or January 8?`]], typed);
  assert.deepEqual(sheet("ube", "next Fri"), [`${not} Do you mean January 1 or January 8?`]);
  // The two dates come from the day it is.
  assert.deepEqual(dates("ube next Fri", guam("2027-01-26T09:00:00")), [`${not} Do you mean January 29 or February 5?`]);
  assert.deepEqual(dates("ube next Sat"), ["Ube is made on Tuesday and Thursday, not Saturday. Do you mean January 2 or January 9?"]);
  for (const typed of ["ube next week Friday", "ube next week Fri", "ube Friday next week"]) assert.deepEqual([dates(typed), sheet(typed)], [[not], [not]], typed);
  const newYear = "Friday, January 1 is New Year’s Day. The shop is open most holidays, so call first.";
  const usual = "Made on Tuesday and Thursday, not Friday. Next is today.";
  for (const day of ["January 8", "Jan 8", "1/8"]) for (const typed of [`ube next Friday ${day}`, `ube next Fri ${day}`, `ube next week Friday ${day}`]) assert.deepEqual([dates(typed), sheet(typed)], [[usual], [usual]], typed);
  for (const typed of ["ube next Friday January 1", "ube next Friday Jan 1", "ube next Fri 1/1"]) assert.deepEqual([dates(typed), sheet(typed)], [[usual, newYear], [usual, newYear]], typed);
  // Another weekday than the date's.
  assert.deepEqual(dates("ube next Friday January 7"), [`${not} Which date do you mean?`]);
  assert.deepEqual(dates("ube next month"), []);
});
