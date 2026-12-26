/** Checks src/kit/diet.ts: which searches ask to leave a food out. `node scripts/diet-check.mjs` */
import { dietRequest } from "../src/kit/diet.ts";

const YES = {
  "pork free": "pork", "pork-free sausage": "pork", "shrimp free noodles": "shrimp", "fish free": "fish", "no shellfish": "shellfish", "without shellfish": "shellfish",
  "avoid shellfish": "shellfish", "no fish": "fish", "no seafood": "seafood", "no meat": "meat", "avoid milk": "milk", "anything but shrimp": "shrimp",
  "shrimp alergy": "shrimp", "anaphylaxis to shrimp": "shrimp", "walang baboy": "baboy", "walang gatas": "gatas", "no peanuts in cookies": "peanut", "no eggs in the pasta": "egg",
  "halal pork": "", "kosher pork": "", "alergic to eggs": "egg", "allergic to eggs and milk": "egg milk", "halaal beef": "", "hallal chicken": "", "i dont eat pork": "pork",
  "I don’t eat pork or beef": "pork beef", "nut free wedding cake": "nut", "carrot cake no tree nuts": "nut", "peanut allergy": "peanut", "gluten intolerance": "", "lactose intolerant": "lactose",
  "vegan chili": "", "vegitarian": "", "gluten free pasta": "gluten", "glutenfree": "gluten", "w/o soy": "soy", "without soy": "soy", "free of nuts": "nut", "dairy and egg free": "dairy egg",
  "eggless mayo": "egg", "Is item 000826 gluten free?": "gluten", "allergens in fish sticks": "", "cookies with no nuts or eggs for Friday": "nut egg", "celliac": "",
  "can’t have dairy": "dairy", "plant-based milk": "", "veggie burger": "", "nothing with nuts, no nuts please": "nut", "non-dairy creamer": "dairy", "sesame free": "sesame",
  "soup without any added msg": "msg", "10 cases of chicken, no pork": "pork", "pork free hot links": "pork", "卵アレルギー": "", "グルテンフリー": "", "ナッツ抜き": "", "no babui": "babui", "beef free": "beef",
};
const NO = [
  "pork", "chicken by Friday, free delivery", "free delivery", "free range eggs", "no 10 can tomatoes", "no. 5126", "we have no more beef", "no eggs left, need 5 cases", "need 5 cases of eggs, no rush",
  "fat free milk", "sugar free syrup", "caffeine free diet coke", "salt free", "no salt added corn", "boneless chicken", "skinless chicken", "seedless watermelon", "duty free", "las vegas",
  "energy drink", "need shrimp and crab", "milk and eggs", "not frozen chicken?", "do you sell pork?", "beef, chicken, pork 10 cases each", "alcohol wipes", "なし", "梨", "low fat milk", "stainless pan",
  "wireless", "cheese pizza", "can't find corned beef", "do not deliver to Tumon", "free chicken sample", "chicken but not today", "notebook", "nonstick pan", "coffee creamer", "sin city",
];
let bad = 0;
const say = (line) => { bad++; console.log(line); };
for (const [text, foods] of Object.entries(YES)) {
  const found = dietRequest(text);
  if (!found) say(`missed: ${text}`);
  else for (const word of foods.split(" ").filter(Boolean)) if (!found.foods.includes(word)) say(`${text}: ${word} not in [${found.foods}]`);
}
for (const text of NO) if (dietRequest(text)) say(`wrongly caught: ${text} ${JSON.stringify(dietRequest(text))}`);
if (dietRequest("2 cases non-dairy creamer", { names: ["Non-Dairy Creamer"] })) say("a printed name was read as a request");
if (!dietRequest("nut free non-dairy creamer", { names: ["Non-Dairy Creamer"] })) say("a request beside a printed name was missed");
if (!dietRequest("no taro", { isFood: (word) => word === "taro" })) say("the site's own food was missed");
console.log(bad ? `${bad} problems` : `diet: ${Object.keys(YES).length + NO.length + 3} searches read correctly`);
process.exit(bad ? 1 : 0);
