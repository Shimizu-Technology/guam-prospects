/** Checks src/kit/order.ts: how a pasted order is cut into items. `node scripts/order-check.mjs` */
import { splitOrder, withoutHeading } from "../src/kit/order.ts";

const CASES = {
  "2 cs pita. no taro": ["2 cs pita", "no taro"], "I need pita. Please leave out taro and napkins": ["I need pita", "Please leave out taro", "napkins"], "P.O. No 4471 pita": ["P.O. No 4471 pita"], "2 cs pita. no rush": ["2 cs pita. no rush"],
  "last time taro this time pita": ["last time taro", "this time pita"], "do not include taro with my pita": ["do not include taro", "with my pita"], "taro with my pita": ["taro with my pita"], "this time pita": ["this time pita"],
  "swap pita in for the taro": ["swap pita in", "for the taro"], "swap in pita for taro": ["swap in pita", "for taro"], "substitute taro with pita": ["substitute taro", "with pita"], "not taro but pita": ["not taro", "but pita"], "don't swap pita in for taro": ["don't swap pita in for taro"],
  "pita but please do not include taro": ["pita", "but please do not include taro"], "pita but hold the taro": ["pita", "but hold the taro"], "pita please exclude taro": ["pita", "please exclude taro"], "pita but do not send until Friday": ["pita but do not send until Friday"],
  "pita instead of taro": ["pita", "instead of taro"], "instead of taro can we get pita": ["instead of taro", "can we get pita"], "swap taro for pita": ["swap taro", "for pita"], "don't swap taro for pita": ["don't swap taro for pita"], "you sent pita instead of taro": ["you sent pita instead of taro"],
  "taro(no) pita(yes)": ["taro(no)", "pita(yes)"], "taro: no pita: yes": ["taro: no", "pita: yes"], "taro=no pita=yes": ["taro=no", "pita=yes"], "taro no pita yes": ["taro no", "pita yes"], "pita yes taro no": ["pita yes", "taro no"],
  "minus taro: 2 cs pita, 2 cs ribs": ["minus taro", "2 cs pita", "2 cs ribs"], "w/o taro: pita 2, ribs 2": ["w/o taro", "pita 2", "ribs 2"], "no: taro, pita": ["no: taro, pita"], "no taro yes pita": ["no taro yes pita"],
  "2 baguettes n 1 boule": ["2 baguettes", "1 boule"], "2 cs taro n 3 cs pita": ["2 cs taro", "3 cs pita"], "grab n go containers 2 cs": ["grab n go containers 2 cs"], "mac n cheese": ["mac n cheese"],
  "honeydew x2 taro x3": ["honeydew x2", "taro x3"],
  "taro qty 2 pita qty 3 honeydew qty 1": ["taro qty 2", "pita qty 3", "honeydew qty 1"],
  "coke x 4 sprite zero x 2": ["coke x 4", "sprite zero x 2"],
  "black tiger 13/15 x4": ["black tiger 13/15 x4"],
  "muffins x4 blueberry": ["muffins x4 blueberry"],
  "rice 2x50lb for the Dededo store x2": ["rice 2x50lb for the Dededo store x2"],
  "cups x4 for the bar x2 stores": ["cups x4 for the bar x2 stores"],
  "500 plates 500 forks 500 cups": ["500 plates", "500 forks", "500 cups"],
  "need 2 brisket 1 taro 3 pita": ["need 2 brisket", "1 taro", "3 pita"],
  "2 brisket for 40 people": ["2 brisket for 40 people"],
  "3 compartment plates 9 inch": ["3 compartment plates 9 inch"],
  "2 cakes for 7 pm": ["2 cakes for 7 pm"],
  "2 cakes 12 inch round": ["2 cakes 12 inch round"],
  "plates 500 forks 500": ["plates 500", "forks 500"],
  "kale 2 taro 3 ginger 1": ["kale 2", "taro 3", "ginger 1"],
  "need romaine hearts 2 iceberg 3": ["need romaine hearts 2", "iceberg 3"],
  "party for 12 at table 4": ["party for 12 at table 4"],
  "open from 9 until 5": ["open from 9 until 5"],
  "cakes for 20 pickup dec 24": ["cakes for 20 pickup dec 24"],
  "2 mango 7 up": ["2 mango 7 up"],
  "1 taro 2 large trays": ["1 taro", "2 large trays"],
  "2 plt taro 3 cs pita": ["2 plt taro", "3 cs pita"],
  "2 ctns taro 3 bxs pita 4 sks rice": ["2 ctns taro", "3 bxs pita", "4 sks rice"],
  "cookies and white rice": ["cookies", "white rice"],
  "black and white cookies": ["black and white cookies"],
  "Need: chicken breast 4cs, bacon 2cs. Don't need: rice, eggs": ["Need: chicken breast 4cs", "bacon 2cs", "Don't need: rice, eggs"],
  "NO: celery, carrots / YES: rice": ["NO: celery, carrots", "YES: rice"],
  "2x50lb rice 3x40lb chicken thighs deliver to Dededo": ["2x50lb rice", "3x40lb chicken thighs deliver to Dededo"],
  "need 2 x 50 lb rice 3 x 40 lb thighs": ["need 2 x 50 lb rice", "3 x 40 lb thighs"],
  "rice 2x50lb for the Dededo store": ["rice 2x50lb for the Dededo store"],
  "cake for 12 kids and 10 grownups, 2 dz donuts": ["cake for 12 kids and 10 grownups", "2 dz donuts"],
  "cake for 6 aunties, 3 uncles and 4 cousins": ["cake for 6 aunties, 3 uncles and 4 cousins"],
  "12 kids sandwiches and 10 cakes": ["12 kids sandwiches", "10 cakes"],
  "12 kids menus and 10 kids cups": ["12 kids menus", "10 kids cups"],
  "shrimp no 16/20, 21/25 or 13/15": ["shrimp no 16/20, 21/25 or 13/15"],
  "no 16/20 or 21/25, 2 cs oxtail": ["no 16/20 or 21/25", "2 cs oxtail"],
  "shrimp 16/20, 21/25": ["shrimp 16/20, 21/25"],
  "S&W tomatoes 2 cs, B&M beans": ["S&W tomatoes 2 cs", "B&M beans"],
  "1 c/s treet 2 c/s mango": ["1 c/s treet", "2 c/s mango"],
  "No shrimp or\nlobster, just milk": ["No shrimp or\nlobster", "just milk"],
  "No shrimp. Rice please": ["No shrimp", "Rice please"],
  "2 taro / 3 honeydew / 1 red velvet": ["2 taro", "3 honeydew", "1 red velvet"],
  "cups 12 ct / 24 oz lids": ["cups 12 ct / 24 oz lids"],
  "shrimp 16 / 20": ["shrimp 16 / 20"],
  "boneless / skinless thighs": ["boneless / skinless thighs"],
  "9 cases shrimp 31/40 3 cases oxtail": ["9 cases shrimp 31/40", "3 cases oxtail"],
  "good afternoon po 5 cs shrimp 16/20 2 cs squid": ["good afternoon po 5 cs shrimp 16/20", "2 cs squid"],
  "1 1/2 cases shrimp 2 cases squid": ["1 1/2 cases shrimp", "2 cases squid"],
  "butter 5 lb cheese 10 lb": ["butter 5 lb", "cheese 10 lb"],
  "butter 5 lb cheese 10 lb ham 2 lb": ["butter 5 lb", "cheese 10 lb", "ham 2 lb"],
  "ribeye 12 oz steak 10 lb": ["ribeye 12 oz steak 10 lb"],
  "bacon 1 lb pack 10 lb": ["bacon 1 lb pack 10 lb"],
  "2 cases oxtail, 1 case 16/20 shrimp": ["2 cases oxtail", "1 case 16/20 shrimp"],
  "31/40 shrimp and jasmine rice": ["31/40 shrimp", "jasmine rice"],
  "oxtail, 21/25 shrimp, rice": ["oxtail", "21/25 shrimp", "rice"],
  "ground beef 80/20, burger buns": ["ground beef 80/20", "burger buns"],
  "fries 3/8, oxtail": ["fries 3/8", "oxtail"],
  "16/20 & 21/25 shrimp": ["16/20", "21/25 shrimp"],
  "3 cases oxtail, romaine lettuce, tide": ["3 cases oxtail", "romaine lettuce", "tide"],
  "Pork belly skin-on 3 cases + soy sauce 2 gal + rice vinegar": ["Pork belly skin-on 3 cases", "soy sauce 2 gal", "rice vinegar"],
  "4 gal bleach and 2 cs trash bags 55 gal": ["4 gal bleach", "2 cs trash bags 55 gal"],
  "5 cases bacon 2 cases romaine": ["5 cases bacon", "2 cases romaine"],
  "bacon 5 cases romaine 2 cases": ["bacon 5 cases", "romaine 2 cases"],
  "need 5 cs chicken leg qtr 2 cs pork butt 1 bag rice 50 lb": ["need 5 cs chicken leg qtr", "2 cs pork butt", "1 bag rice 50 lb"],
  "1,200 cups, 3 boxes lids": ["1,200 cups", "3 boxes lids"],
  "rice\neggs\r\n2 cs milk": ["rice", "eggs", "2 cs milk"],
  "milk/eggs": ["milk", "eggs"],
  "noodles w/o egg": ["noodles w/o egg"],
  "mac and cheese, salt & pepper": ["mac and cheese", "salt & pepper"],
  "hot and spicy sauce": ["hot and spicy sauce"],
  "peeled and deveined shrimp": ["peeled and deveined shrimp"],
  "1 1/2 dozen rolls and 2 dozen buns": ["1 1/2 dozen rolls", "2 dozen buns"],
  "米20kg、味噌5kg": ["米20kg", "味噌5kg"],
  "米20kg、冷凍うどん 40食": ["米20kg", "冷凍うどん 40食"],
  "8 x 12 cake": ["8 x 12 cake"],
  "2 cs 6/10 cans tomatoes": ["2 cs 6/10 cans tomatoes"],
  "rice 50 lb bag": ["rice 50 lb bag"],
  "10 lb flour 5 lb sugar 2 lb salt": ["10 lb flour", "5 lb sugar", "2 lb salt"],
  "10 lb bag rice 5 lb bag sugar": ["10 lb bag rice", "5 lb bag sugar"],
  "10 cases 5 lb cheese": ["10 cases 5 lb cheese"],
  "3 cases chicken 10 lb 2 cases beef": ["3 cases chicken 10 lb", "2 cases beef"],
  "rice, 20 bags, and oil": ["rice, 20 bags", "oil"],
  "black and white cookies, 2 dozen": ["black and white cookies, 2 dozen"],
  "oxtail, 10 lb, tripe": ["oxtail, 10 lb", "tripe"],
  "1. rice 2. eggs 3) milk": ["1. rice", "2. eggs", "3) milk"],
  "ribeye 12 oz 40 pcs, t-bone 20 pcs": ["ribeye 12 oz 40 pcs", "t-bone 20 pcs"],
  "50 cases sprite, 20 cases of dr pepper and also 3 bib of root beer": ["50 cases sprite", "20 cases of dr pepper", "3 bib of root beer"],
  "one case limes two cases lemons": ["one case limes", "two cases lemons"],
  "vanilla 2.5 gal": ["vanilla 2.5 gal"],
  "item 961620, 013500": ["item 961620", "013500"],
  "2 cs shrimp p&d, rice": ["2 cs shrimp p&d", "rice"],
  "shrimp peeled & deveined, rice": ["shrimp peeled & deveined", "rice"],
  "boneless/skinless chicken breast": ["boneless/skinless chicken breast"],
  "hot and sour soup and rice": ["hot and sour soup", "rice"],
  "cups, small and large": ["cups", "small and large"],
  "no mini, sleeves": ["no mini", "sleeves"],
  "oxtail, 3 cases": ["oxtail, 3 cases"],
  "bread": ["bread"],
  "shrimp, not head on": ["shrimp, not head on"],
  "ribeye\nnot bone in": ["ribeye, not bone in"],
  "shrimp, don't want head on": ["shrimp, don't want head on"],
  "shrimp, leave out shell on, rice": ["shrimp, leave out shell on", "rice"],
  "salmon, but no skin": ["salmon, but no skin"],
  "60 lb ground beef, fresh not frozen": ["60 lb ground beef, fresh not frozen"],
  "60 lb ground beef, 80/20, fresh, not frozen, 2 cs eggs": ["60 lb ground beef, 80/20, fresh, not frozen", "2 cs eggs"],
  "ribeye 1 inch steaks, no bone, eggs": ["ribeye 1 inch steaks, no bone", "eggs"],
  "Kikkoman soy sauce, regular only, not lite": ["Kikkoman soy sauce, regular only, not lite"],
  "chicken, no pork": ["chicken", "no pork"],
  "frozen, fresh": ["frozen", "fresh"],
  "chicken, fresh tuna": ["chicken", "fresh tuna"],
  "pork belly, skin on, 3 cases": ["pork belly, skin on, 3 cases"],
  "": [],
  " , , ": [],
  "🍜 udon + 𩸽": ["🍜 udon", "𩸽"],
  "candy": ["candy"],
  "brandy and handy wipes": ["brandy", "handy wipes"],
  "AT&T": ["AT", "T"],
};
let bad = 0;
const say = (line) => { bad++; console.log(line); };
for (const [text, want] of Object.entries(CASES)) {
  const got = splitOrder(text);
  if (JSON.stringify(got) !== JSON.stringify(want)) say(`${JSON.stringify(text)} gave ${JSON.stringify(got)}`);
}
if (splitOrder("2 cs Half & Half, AT&T", { names: ["AT&T", "Half & Half"] }).length !== 2) say("printed names were cut");
if (splitOrder("Arm & Hammer (2 lb) and rice", { names: ["Arm & Hammer (2 lb)"] })[0] !== "Arm & Hammer (2 lb)") say("a name with brackets was cut");
// Every word typed is in a part, whatever the order.
const HEADED = {
  // A list of what they don't want keeps its heading, or the refusal reads as an order.
  "86 list: taro": "86 list: taro", "banned list: taro": "banned list: taro", "banned items: taro, pita": "banned items: taro, pita", "cancelled items: taro": "cancelled items: taro", "86'd items: taro": "86'd items: taro", "discontinued items: taro": "discontinued items: taro", "rejected order: taro": "rejected order: taro", "recalled items: taro": "recalled items: taro", "return list: taro": "return list: taro", "returned items: taro": "returned items: taro", "blacklist items: taro": "blacklist items: taro", "excluded items: taro": "excluded items: taro", "overstocked items: taro": "overstocked items: taro", "paused items: taro": "paused items: taro", "shopping list: taro": "taro", "restock list: taro": "taro",
  "need drinks for fiesta this weekend: 5 cases taro, 3 cases pita": "5 cases taro, 3 cases pita", "supplies for the hotel banquet on Friday: taro": "taro", "drinks, no taro: pita": "drinks, no taro: pita", "drinks without taro: pita": "drinks without taro: pita",
  "hi good morning its Mika from Lotte, 3 taro": "3 taro", "Hi! Good morning, this is Kalani from Proa, 3 taro": "3 taro", "hello! Mika at Lotte here, 3 taro": "3 taro",
  "Hi this is Maria from Hyatt, 3 taro and 2 pita": "3 taro and 2 pita", "Hi, this is Maria from Hyatt. 3 taro": "3 taro", "its joe at proa, need 2 taro": "need 2 taro",
  "this is Joe from the Rice House we need 2 cs ribs": "we need 2 cs ribs", "Maria from Hyatt here, 3 taro": "3 taro", "Hafa adai! This is Kalani from Proa: ribs": "ribs", "hey its mike, order for Friday: spam": "spam",
  "this is Rice from Calrose": "this is Rice from Calrose", "it's for the hotel, 3 taro": "it's for the hotel, 3 taro", "this is what I need, 3 taro": "this is what I need, 3 taro",
  "I'm allergic to milk, 3 taro": "I'm allergic to milk, 3 taro", "im good on taro, just the pita": "im good on taro, just the pita", "this is Joe, no pork": "no pork", "this is Joe no pork, 3 taro": "this is Joe no pork, 3 taro",
  "Hi, this is for Saturday: 3 cs drumsticks": "3 cs drumsticks", "it's for the fiesta: ribs": "ribs",
  "Fruit platter: watermelon, honeydew": "watermelon, honeydew", "Looking for fruit platter items: melon": "melon", "Produce list: romaine, onions": "romaine, onions",
  "Seafood order: mahi, tilapia": "mahi, tilapia", "for chili: beans, tomato sauce": "beans, tomato sauce", "Order for Friday: 2 cs spam": "2 cs spam", "veggie tray: carrots": "carrots",
  "chicken: thighs, wings": "chicken: thighs, wings", "rice: 2 bags, spam: 3 cs": "rice: 2 bags, spam: 3 cs", "don't want list: spam": "don't want list: spam", "leave out of the order: spam": "leave out of the order: spam",
  "take off my list: spam": "take off my list: spam", "no items: spam": "no items: spam", "tray liners": "tray liners", "deliver by 10:30, 2 cs rice": "deliver by 10:30, 2 cs rice",
};
for (const [typed, want] of Object.entries(HEADED)) if (withoutHeading(typed) !== want) say(`heading: ${JSON.stringify(typed)} => ${JSON.stringify(withoutHeading(typed))}`);
const words = "oxtail|16/20 shrimp|2 cases|jasmine rice|, |\n| and | & | + |1,200 cups|w/o egg|mac and cheese|50 lb|5 cs| / |🍜|卵|constructor|%|(((".split("|");
let seed = 7;
const pick = () => words[(seed = (seed * 48271) % 2147483647) % words.length];
for (let i = 0; i < 4000; i++) {
  const text = Array.from({ length: 12 }, pick).join(" ");
  const kept = (all) => all.replace(/\b(?:and|plus|also)\b/g, "").replace(/[^\p{L}\p{N}]+/gu, "");
  if (kept(splitOrder(text).join(" ")) !== kept(text)) { say(`lost words: ${JSON.stringify(text)}`); break; }
}
// Processor time, so a busy Mac doesn't fail it.
const long = process.cpuUsage().user;
const spent = () => Math.round((process.cpuUsage().user - long) / 1000);
splitOrder("rice and ".repeat(700));
splitOrder("a".repeat(6000));
splitOrder("1 ".repeat(3000));
splitOrder("swap taro instead of ".repeat(300));
splitOrder("last time taro do not include taro ".repeat(200));
splitOrder("taro no pita yes ".repeat(300) + "ribs");
splitOrder("no " + "a".repeat(3000) + ": " + "b ".repeat(1500));
if (spent() > 1500) say(`slow on long text: ${spent()} ms`);
console.log(bad ? `${bad} problems` : `order: ${Object.keys(CASES).length} orders cut correctly, no word lost in 4,000 more`);
process.exit(bad ? 1 : 0);
