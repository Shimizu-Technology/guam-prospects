// The last check before a row is shown: src/kit/guard.ts
import { refusals, ruledOut } from "../src/kit/guard.ts";
/** search: [rows that must go, rows that must stay] */
const CASES = {
  "arizona, hold the mango and the 22oz cans": [["AriZona Golden Bear Lemonade 22 fl oz can", "AriZona Mucho Mango 20 fl oz"], ["AriZona Fruit Punch 20 fl oz bottle"]],
  "arizona, skip mango and the 22 oz can": [["Golden Bear Lite Lemonade 22 fl oz can"], ["Watermelon 20 fl oz bottle"]],
  "no foam cups or paper cups": [["Paper cup, white 8 oz", "Foam cup 12 oz"], []],
  "cups but no foam cups or paper cups": [["Paper cup, white 8 oz"], ["Clear plastic cup 9 oz"]],
  "no 8 oz cups or 12 oz cups": [["Paper cup 12 oz", "Paper cup 8 oz"], []],
  "no vinyl gloves or latex gloves": [["Latex exam gloves S, XL"], ["Nitrile gloves, powder free"]],
  "soap except dove or any other bar soap": [["Lever 2000 Bar soap", "Dove Beauty Bar"], ["Lysol Hand soap"]],
  "tea no tea bags": [["English Breakfast Tea Bags, box of 50 tea bags"], ["Tropical Green Iced Tea, box of 24 pouches"]],
  "powder no jars": [["PB2 Original Powdered Peanut Butter 16 oz, 6 jars per case"], ["Taro powder 3 lb bag"]],
  "beer except ipa or any wheat beer": [["Wheat beer", "IPA"], ["Lager", "Light beer"]],
  "beer (x lager)": [["Lager"], ["Stout"]],
  "no coke, just coke zero": [[], ["Coke Zero 12 oz cans"]],
  "sprite no sugar": [[], ["Sprite Zero Sugar 12 oz"]],
  "gloves without powder": [["Vinyl gloves, powdered"], ["Vinyl gloves, powder free"]],
  "2 cs shrimp no heads, 3 cs squid": [["Shrimp heads on"], ["Squid ring cleaned"]],
  "no fries, 20 burger buns": [["Fries 3/8"], ["Burger buns 8 ct"]],
  "no fries, burger buns and hot dog buns": [["Fries"], ["Burger buns", "Hot dog buns"]],
  "bagels, no blueberry, onion or plain": [["Onion bagel", "Plain bagel", "Blueberry bagel"], ["Everything bagel"]],
  "dont need any wheat or rye, just white": [["Wheat bread", "Rye bread"], ["White bread"]],
  "beer without ipa plus wine": [["IPA"], ["Red wine", "Lager"]],
  "beer no ipa, also wine": [["IPA"], ["Red wine"]],
  "ribeye instead of brisket": [["Brisket"], ["Ribeye"]],
  "everything but ketchup": [["Tomato ketchup"], ["Oats"]],
  "no rush, 2 cs ketchup": [[], ["Tomato ketchup"]],
  "not sure if you have ketchup or oats": [[], ["Tomato ketchup", "Oats"]],
  "no need to call, ketchup 3 cs": [[], ["Tomato ketchup"]],
  "why is there no ketchup": [[], ["Tomato ketchup"]],
  "we have no more ketchup, can we get 3 cases": [[], ["Tomato ketchup"]],
  "2 cs ketchup and oats": [[], ["Tomato ketchup", "Oats"]],
  "no caffeinated teas please": [["Organic Earl Grey tea, medium caffeine"], ["Chamomile Citrus tea, no caffeine", "Wild Berry Hibiscus tea, caffeine free"]],
  "coke no coke zero": [["Coke Zero Sugar 12 oz"], ["Coca-Cola coke cans"]],
  "no more ketchup please, 2 cs oats": [["Tomato ketchup"], ["Oats"]],
  "chips, all non spicy": [["Spicy chips"], ["Plain chips"]],
  "no bbq sauce and spaghetti sauce": [["BBQ sauce", "Spaghetti sauce"], ["Soy sauce"]],
  "syrup, no strawberry flavor": [["Strawberry syrup"], ["Vanilla syrup"]],
  "we dont want the 1 gal size, 5 gal only": [["Bleach 1 gal"], ["Bleach 5 gal"]],
  "shrimp no heads and squid no rings": [["Shrimp head on", "Squid ring cleaned"], ["Squid tube", "Shrimp peeled"]],
  "no taro, no pita and no brisket": [["Taro chips", "Pita bread", "Brisket"], ["Ribeye"]],
  "non dairy creamer": [[], ["Non-dairy creamer"]],
};
let bad = 0;
for (const [text, [go, stay]] of Object.entries(CASES)) {
  for (const row of go) if (!ruledOut(text, row)) { bad += 1; console.log(`still shown: ${text} => ${row}`, refusals(text)); }
  for (const row of stay) if (ruledOut(text, row)) { bad += 1; console.log(`wrongly hidden: ${text} => ${row}`, refusals(text)); }
}
console.log(bad ? `${bad} problems` : `guard: ${Object.keys(CASES).length} searches kept what they should`);
process.exit(bad ? 1 : 0);
