/** Checks src/kit/diet.ts: which searches ask to leave a food out. `node scripts/diet-check.mjs` */
import { dietRequest, foodInEnglish, saysNo, signature } from "../src/kit/diet.ts";

const YES = {
  "cookies no huevos": "huevo", "rice sin mariscos": "marisco", "syrup no cacahuate": "cacahuate", "taco sin queso": "queso",
  "86 the shrimp, tuna 2 cs": "shrimp", "no pork, chicken wings 3 cases": "pork", "no pork, or beef 2 cs": "pork beef",
  "no pork - beef and chicken only": "pork", "without shrimp — lobster and crab only": "shrimp", "no pork. beef and chicken only please": "pork",
  "muffins −walnuts": "walnut", "muffins –walnuts": "walnut",
  "strawberry reaction smoothie base": "", "egg reaction, need muffins": "egg",
  "rice instead of pork": "pork", "chicken rather than pork": "pork", "instead of beef, chicken": "beef", "if no nuts, muffins are fine": "nut", "Instead of shrimp, crab legs": "shrimp", "instead of beef, pork loin": "beef", "hi, instead of bacon, ham please": "bacon", "instead of shrimp, crab or lobster, send fish": "shrimp crab lobster",
  "neither beef nor pork": "beef pork", "gyoza, no pig": "pork", "pig free gyoza": "pork", "we dont eat pig": "pork", "no swine please": "pork", "not interested in pork": "pork", "prefer chicken to pork": "pork", "86 shrimp": "shrimp", "cancel the bacon": "bacon", "drop the bacon": "bacon", "swap bacon for ham": "bacon", "replace the bacon with ham": "bacon", "stop sending us milk": "milk", "no more chicken": "chicken", "no need rice, no pork": "pork", "pork no": "pork", "munga babui": "babui", "taya' babui": "babui", "ti ya-hu babui": "babui", "ayaw ko ng manok": "manok", "trigger: shellfish": "shellfish",
  "muffins w/out nuts": "nut", "muffins w/ out nuts": "nut", "n0 nuts": "nut", "croissants -chocolate": "chocolate", "croissants neither almond nor chocolate": "almond chocolate", "g.f. muffins": "", "muffins sans nuts": "nut",
  "no need for shrimp": "shrimp", "pork is out, chicken only": "pork", "No more beef": "beef", "prawns are a no-go": "prawn", "no thanks on the milk": "milk", "pork is off the table": "pork", "we don't need any eggs": "egg",
  "cake without walnts": "walnut", "cake without peenuts": "peanut", "donuts no cocnut": "coconut", "no choclate": "chocolate", "bread without peecans or walnts": "pecan walnut", "no shrmp": "shrimp", "without almnds and eggs": "almond egg", "rolls apart from coconut": "coconut", "donuts besides chocolate": "chocolate", "my wife hates coconut": "coconut",
  "cookies don't show peanuts": "peanut", "cookies no pnut": "peanut", "no pnuts": "peanut", "don't give me pork": "pork", "please don’t list eggs": "egg", "muffins w/o eggs": "egg", "cookies w/o peanuts": "peanut",
  "egg gives him hives": "egg", "coconut makes her sick": "coconut", "he breaks out from peanuts": "peanut", "coconut sensitivity": "coconut", "milk reaction": "milk", "reaction to eggs": "egg", "sensitive to msg": "msg", "nuts give my son a rash": "nut",
  "my mom hates coconut": "coconut", "can't stand coconut": "coconut", "sans coconut": "coconut", "coconut? no thanks": "coconut", "dad hates chocolate cake": "chocolate", "not a fan of onions": "onion", "my kid hates nuts, cookies for Friday": "nut", "pork not allowed": "pork", "we don't like pork": "pork",
  "candy without food coloring": "dye", "ice cream without red dye": "dye", "no artificial colors": "dye", "without artificial colours or nuts": "dye nut", "keep the dairy out": "dairy", "leave the egg out of it": "egg", "nothing with nuts": "nut", "take the fish off the list": "fish", "omit shellfish please": "shellfish",
  "do the muffins have eggs": "egg", "do these have nuts?": "nut", "does your bread have milk": "milk", "do your buns have egg or milk": "egg milk", "do muffins have dairy": "dairy", "which drinks have red 40": "dye", "red 40 free": "dye", "red dye 40": "dye", "yellow 5": "dye", "FD&C red 40": "dye", "tartrazine": "tartrazine", "pku": "pku", "any nuts in mug": "nut", "is there egg wash on the challah": "egg", "does dr pepper have nuts": "nut",
  "does SkyFlakes have wheat?": "wheat", "Does Lucky Me have egg": "egg",
  "soba nuki": "soba", "soba arerugi": "", "ebi arerugii": "", "guruten free": "", "ebi iranai": "ebi", "buta iranai gyoza": "buta", "udon katsuobushi nuki": "katsuobushi", "shoyu komugi nashi": "komugi",
  "そばは要りません": "そば", "えびは不要": "えび", "ramen tamago nashi": "tamago", "tamago-nashi": "tamago", "shoyu nashi": "shoyu", "ramen butaniku nuki": "butaniku", "egg nashi": "egg",
  "soda for diabetics": "", "diabetic snacks": "", "keto bread": "", "sugar free soda for diabetics": "",
  "pork free": "pork", "pork-free sausage": "pork", "shrimp free noodles": "shrimp", "fish free": "fish", "no shellfish": "shellfish", "without shellfish": "shellfish",
  "avoid shellfish": "shellfish", "no fish": "fish", "no seafood": "seafood", "no meat": "meat", "avoid milk": "milk", "anything but shrimp": "shrimp",
  "shrimp alergy": "shrimp", "anaphylaxis to shrimp": "shrimp", "walang baboy": "baboy", "walang gatas": "gatas", "no peanuts in cookies": "peanut", "no eggs in the pasta": "egg",
  "halal pork": "", "kosher pork": "", "alergic to eggs": "egg", "allergic to eggs and milk": "egg milk", "halaal beef": "", "hallal chicken": "", "i dont eat pork": "pork",
  "I don’t eat pork or beef": "pork beef", "We don't serve pork, what else do you have": "pork", "we do not allow alcohol": "alcohol", "meatles chili": "", "leave off the eggs": "egg", "do your rolls have milk in them?": "milk", "no whole wheat": "wheat", "gf cake": "", "which breads have milk?": "milk", "what cookies have nuts": "nut", "does the peanut butter cookie have milk": "milk", "wihout nuts brownie": "nut", "does the pb cup shake have peanuts": "peanut", "zero nuts": "nut", "drinks w/o red 40": "dye", "without red dye 40": "dye", "no high fructose corn syrup": "fructose", "soda without hfcs": "fructose", "with zero dairy": "dairy", "withouth egg": "egg", "meetless patties": "", "nut free wedding cake": "nut", "carrot cake no tree nuts": "nut", "peanut allergy": "peanut", "gluten intolerance": "", "lactose intolerant": "lactose",
  "vegan chili": "", "vegitarian": "", "gluten free pasta": "gluten", "glutenfree": "gluten", "w/o soy": "soy", "without soy": "soy", "free of nuts": "nut", "dairy and egg free": "dairy egg",
  "eggless mayo": "egg", "Is item 000826 gluten free?": "gluten", "allergens in fish sticks": "", "cookies with no nuts or eggs for Friday": "nut egg", "celliac": "",
  "can’t have dairy": "dairy", "plant-based milk": "", "veggie burger": "", "nothing with nuts, no nuts please": "nut", "non-dairy creamer": "dairy", "sesame free": "sesame",
  "soup without any added msg": "msg", "10 cases of chicken, no pork": "pork", "pork free hot links": "pork", "卵アレルギー": "", "グルテンフリー": "", "ナッツ抜き": "", "no babui": "babui", "beef free": "beef",
  "chicken, not pork": "pork", "Do your noodles contain egg?": "egg", "Does 000826 contain wheat?": "wheat", "is there peanut in the sauce": "peanut", "do you have no pork sausage": "pork", "any nuts in the cadbury": "nut",
  "does pepsi have aspartame": "aspartame", "does diet pepsi contain aspartame?": "aspartame", "drinks without aspartame": "aspartame", "no preservatives": "preservative", "dye free candy": "dye", "bacon no nitrates": "nitrate",
  "hotdogs that arent pork": "pork", "hotdogs that aren’t pork": "pork", "hindi baboy": "baboy", "hold the pork": "pork", "all meat but pork": "pork", "pork freee sausage": "pork", "pork fre sausage": "pork", "leave out the egg": "egg", "muslim friendly chicken": "", "food for muslims": "", "hindu meals": "",
  "えびが食べられない": "えび", "卵が食べられません": "卵", "えびを除いて": "えび", "卵を使っていない麺": "卵", "卵を使わない麺": "卵", "小麦を含まない醤油": "小麦", "豚肉を含みません": "豚肉", "小麦フリー": "小麦", "エッグフリー": "えっぐ",
  "乳製品を避けたい": "乳製品", "豚肉不可": "豚肉", "豚肉NG": "豚肉", "魚以外": "魚", "卵除去": "卵", "えび無": "えび", "コシャー": "", "ハラーム": "", "はらる": "", "ハラール": "", "ムスリム向け": "", "精進料理": "", "アレルゲン": "", "ノンエッグ": "えっぐ",
  "卵は入っていますか": "卵", "ナッツは使われていますか？": "なっつ", "ｸﾞﾙﾃﾝﾌﾘｰ": "", "ｴﾋﾞ抜き": "えび", "ＧＬＵＴＥＮ ＦＲＥＥ": "gluten", "えびアレルギー": "えび", "エビなしの寿司": "えび", "牛乳が飲めない、乳糖不耐症": "",
};
const NO = ["juice no guava", "no calamansi", 
  "Friday instead of Monday, chicken", "pickup rather than delivery",
  "drop off chicken at the back", "86 cases chicken", "do you have pork or no", "switch plates", "quit claim", "drop 5 cases chicken at Harmon", "trigger spray bottle",
  "coca-cola", "chips - large", "shrimp 16-20", "chicken -10 cases",
  "chicken is out, need 5 cases", "drop the milk at our store", "no more beef, need 5 cases", "no need to call", "is the milk out of stock", "no thanks to the driver", "no more than 5 cases of chicken", "shrimp is out of stock, when is it back",
  "muffins no batter", "no better price", "no floor display", "no daily delivery", "no later than Friday", "no longer need chicken", "without charge", "no paper cups", "besides chicken I need rice", "no scallions", "no gelato", "no additional items", "without shrink wrap", "no cashier", "no crates", "no white bread", "no carton", "no matter what", "no flavor", "no sauce", "no cinnamon", "no stock",
  "pnut butter", "don't give up", "show me chicken", "please don't show prices", "list of eggs you carry",
  "sick of waiting for my order", "sensitive to light", "I hate waiting, 10 cases chicken", "is the chicken not good", "customers react to samples",
  "do you guys have eggs", "do your stores have milk", "do they have pork", "do the hotels have eggs", "does your Harmon store have nuts", "do you still have chicken", "do you not have pork", "why do you not have shrimp",
  "red food coloring", "natural food coloring 1 gal", "keep the milk out of the sun", "keep the freezer door out", "keep the rice out until noon", "leave the boxes out front", "no red cups", "no color cups", "nothing with a logo",
  "is there shrimp in stock", "is there milk in gallons", "blue 2 cases", "yellow 5 gal bucket", "gatorade yellow 6 pack", "red 40 oz cups", "any nuts in bulk", "any nuts in 5 lb bags", "any eggs in Saipan", "is there milk on the truck", "red cups 40 count", "blue 1 inch tape",
  "does anyone have eggs", "does your store have nuts", "does Payless have soy sauce", "does it have milk tea",
  "nashi pear", "nashi", "2 cases nashi", "fresh nashi", "chicken and nashi pears", "raman", "ramen", "ketchup", "袋は要りません", "袋は不要", "diet dr pepper", "diet pepsi",
  "pork", "chicken by Friday, free delivery", "free delivery", "free range eggs", "no 10 can tomatoes", "no. 5126", "we have no more beef", "no eggs left, need 5 cases", "need 5 cases of eggs, no rush",
  "fat free milk", "sugar free syrup", "caffeine free diet coke", "salt free", "no salt added corn", "boneless chicken", "skinless chicken", "seedless watermelon", "duty free", "las vegas",
  "energy drink", "need shrimp and crab", "milk and eggs", "not frozen chicken?", "do you sell pork?", "beef, chicken, pork 10 cases each", "alcohol wipes", "なし", "梨", "low fat milk", "stainless pan",
  "wireless", "cheese pizza", "can't find corned beef", "do not deliver to Tumon", "free chicken sample", "chicken but not today", "notebook", "nonstick pan", "coffee creamer", "sin city", "kosher salt", "kosher dill pickles", "fresh not frozen tuna", "rice, not sushi rice", "large container", "any shrimp in stock", "any chicken in bulk", "stevia packets", "do you have eggs", "do you have stevia", "why isn't chicken on your list", "hold the chicken until Friday", "all meat, 10 cases", "chicken but not until Friday", "is it out of eggs", "muslin cloth", "jam", "rain", "jasmine rice", "whole wheat bread", "do you have milk in stock", "do you have eggs in the store", "which stores have milk", "does your store have eggs", "does the Harmon branch have eggs", "does the store have milk", "coke zero, milk", "syrup for my soda machine at the bowling alley", "no red 40 oz cups left", "red 40 oz cups", "corn syrup", "karo corn syrup 1 gal", "pepsi zero cheese pizza", "does anyone have chicken", "wholesale without delivery", "what do you have, chicken or pork", "what brands have chicken", "cakes with nuts", "no whole chicken", "meatloaf", "meatleaf", "meatlosf", "meatloas", "do you serve pork", "why don't you serve breakfast",
  "栓抜き", "型抜き", "骨抜き", "骨なしの魚", "種なしの梅干し", "取っ手なしの鍋", "蓋なし", "袋なし", "氷なし", "在庫なし", "問題なし", "無塩バター", "バター無塩", "卵", "卵が入った麺", "いかがですか", "魚の骨抜き", "無洗米", "鍋", "えびと豚肉",
];
/** Worded in ways no list of foods will ever cover. A site lists nothing for these unless it can read them. */
const SAYS_NO = ["shrimp, no 16/20", "beer, take out stout", "actually take out stout. just the lager please", "take out gin and rum", "rice no 50#", "rice no 25 lb", "米は結構です", "soap other then dove", "soap rather then dove", "soap exept dove", "soap witout dove", "soap insted of dove", "soap beside dove", "ube x0 taro x2", "no need for ube", "vodka, rum, !gin", "!gin vodka", "海苔は大丈夫です、米だけお願いします", "魚は地元で仕入れています。米が必要です", "麺は自家製です。醤油をください", "kome wa kekkou desu", "米と海苔、やっぱり海苔だけ", 
  "bagels with the exception of blueberry", "I have all the bagels I need, just muffins please", "we've got all the rice we can use",
  "all rolls bar raisin", "rolls unless raisin", "cakes barring chocolate",
  "latex free gloves", "latex-free gloves", "latexfree gloves", "powder free gloves", "powder-free gloves", "powderless gloves", "no latex gloves", "gloves without powder", "sausage pork-less",
  "any frozen seafood but shrimp", "any other bread but rye", "all your frozen fish but bangus", "0 cases ube, 2 cases rye", "ube 0 cs", "we've had enough rye", "had enough of ube", "lose rye", "pecan would kill my son", "rye will kill me", "ube would send my son to the hospital", "leave the rye at the shop", "everything bar Skittles", "Tide is off the table", "skipping the rye", "chef refuses ube", "rye is unacceptable", "chef vetoed the ube", "ube is a dealbreaker", "ube is a deal breaker", "keep the shrimp out of the gyoza", "no 🦐", "shrimp upsets my stomach", "米は対象外", "ウニ×", "ウニ、いくら ✕", "shrimp ❌", "うどんではなく、そば", "そばじゃなくて、うどん", "魚は対象外", "肉と魚は対象外です", "うどんを除く", "tofu wo nozoku", "tofu ha fuyou", "soba janai", "scrap the rye", "lay off the ube", "keep the rye away from my order", "we have too much rye", "rolls sin queso", "ti malago ube", "we have enough rye", "we're good on mug, send dew", "enough pepsi already", "all sodas save for pepsi", "rather have water than gatorade", "last time you sent dew by mistake", "ebi wa iranai", "tamago wo nuite", "ebi kirai", "ebi nigate",
  "えびは嫌い", "えびで蕁麻疹", "えびは結構です", "えびは遠慮します", "えびを控えています", "えびを外して", "えびが合わない", "えびにあたる", "ウニいりません", "うどん以外はありませんか",
  "drop the ube", "drop the ube in the rolls", "please drop the ube and rye", "non-Tyson chicken", "non tyson chicken", "non-Kraft cheese", "different brand than Tyson", "alternative to Tyson", "substitute for Simplot fries", "dnt need rye", "done with Kraft", "fed up with rye", "we're switching from Kraft", "Kraft is off the menu", "take rye off our list", "nada Tyson", "Tyson is a hard pass", "we stopped using Tyson", "lose the rye", "strike the ube", "deduct the ube", "negative on rye",
  "tåya' ube", "TÅYA’ rye", "munga' rye", "ube bread, tåya' rye",
  "86 rye, add ube", "86 rye and taro", "86'd the ube", "hold off on rye", "pause the rye", "stopping rye", "stop rye", "excl. rye", "dropping rye", "ban rye", "discontinue rye", "forgo rye", "forego the ube", "cut the rye", "rye? no. ube? yes", "ube bread - 5, rye bread - 0", "rye: 0, ube: 5",
  "no Sunkist", "no fries", "no satay", "no Monterey jack", "no sundaes", "not Tuesday Morning brand, no friands", "any brand but Heinz", "all flavors but grape", "stay away from Colgate", "steer clear of Tide", "hold the ube", "forget the rye", "zero Sunkist", "ube rolls with zero rye", "tired of Colgate", "sick of rye", "we already have Heinz", "we have plenty of rye", "Tide didn't sell last time",
  "keep Lavazza off it", "pass on the peach", "nobody here likes taro", "prefer ube to taro", "leave the taro out",
  "croissants but none of the almond ones", "do not send bagels", "bagels -ube", "rolls w/out rye", "neither rye nor ube", "2 cs croissants no choc 1 cs bagels no ube", "croissants instead of bagels",
  "86 the brioche", "cancel the hot dog buns", "remove hot dog buns, add pan de sal", "stop sending wheat bread", "drop the brioche", "scratch the rye", "no longer need brioche", "not interested in rye", "replace the rye with ube", "swap rye for ube", "0 brioche", "take out the rye", "pullman 28 oz not 24 oz", "we can't serve raisins, need rolls", "huwag ube",
  "rolls without pan de sal for me", "bagels no 4 oz", "no cheese sheet", "tacos skip the taro", "my boss refuses ube", "rye is banned here", "anything aside from rye", "donuts besides maple", "none of the ube ones", "nix the taro", "drinks that aren't grape", "it shouldn't have taro", "ube makes me sick",
  "bread, never rye", "not the rye", "I can't do ube", "we don't want the taro one", "everything but the rye", "instead of rye", "taro free", "ube is out", "nothing ube", "walang ube", "no eggs", "allergic to taro", "chicken, not frozen", "ube is a no", "muffins w/o batter", "タロ以外",
];
const SAYS_NOTHING_OF_THE_KIND = [
  "strip loin 0 x 1", "ribeye 0 x 0, 3 cs",
  "hopefully you can send me a price", "we will send our driver", "Dave's Killer bread", "leave it at the shop", "leave the order at the warehouse", "bread to help lose weight", "Skippy peanut butter", "skipjack tuna", "refuse bags 55 gal", "any bar soap", "candy bar", "bar stools", "drop the ube at our store", "drop it at the back", "non-slip mats", "non-stick pan", "non-dairy creamer", "nonfat milk", "non-alcoholic beer", "non-woven bags", "Nong Shim", "two different sizes", "foregost ube", "eggs ×5", "3×5 cards", "ube × 10 cases", "2 cases ube, no substitutions", "ube, don't call before 8", "is shipping free on ube", "do you have enough bacon for 200 people", "sin city ube", "お米の在庫がないので急ぎです", "we have no soap left, send dove", "other than that, 2 cs dove", "the store beside the church needs ube", "2 cases of ube and no delivery", "ube, pickup not delivery", "3 cases ube, not 2", "not 2 but 3 cases of ube", "ube x 10", "two cases of ube, no need for delivery", "ube x3, no need to call", "ube!", "ube! taro! bread!", "hello!ube please", "米は金曜日で大丈夫ですか", "配達は金曜日は大丈夫です、米10袋", "支払いは現金で大丈夫ですか", "no preference on shipping, just need ube", "ube, take out containers", "take out boxes and ube", "do you do take out", "we do take out orders, need ube", "2 cases no 10 cans of ube", "うどんはありませんか", "醤油が足りない", "すみません、うどん10箱", "うどんはないですか", "見積もりをいただけませんか", "keep the milk out of the sun",
  "I'm done with my order, 5 cases ube", "granada syrup", "Canada dry", "strike anywhere matches", "ube sold 5 off the truck",
  "jalapeño ube", "crème brûlée", "がんばる",
  "86 oz ube", "86 lbs ube", "cut green beans", "center cut pork chops", "one stop shop", "can the driver stop at the back", "ube - 0.5 lb", "$86 ube", "ube - 10 cases", "drop cloth",
  "not Monday", "not on Sundays, ube", "no Saturday delivery", "not thurs", "hold the order until Friday", "hold the ube until Friday", "don't forget the ube", "I forget the name, ube", "coke zero", "gatorade zero orange", "zero sugar cola", "we already have an account", "sick of waiting, 10 cases ube", "I didn't receive my ube",
  "I prefer hazelnut syrup", "prefer delivery Friday, ube",
  "trigger spray bottle", "drop off chicken at the back",
  "coca-cola", "rolls - large", "16-20 shrimp",
  "drop off at the back door, ube", "scratch pads", "stain remover", "10 cases ube", "86 cases ube", "2.0 oz cups", "nonstop snacks", "bus stop",
  "ube", "10 cases of taro, no rush", "no. 10 can tomatoes", "no 10 cans", "chicken but not today", "not until Friday", "can't find corned beef", "do you not have pork", "why don't you carry ube", "free delivery", "free samples of ube", "out of ube, need 5 cases", "we ran out of rye", "takeout boxes", "take out containers",
  "sugar free syrup", "caffeine free diet coke", "fat free milk", "nonstick pan", "nori", "butter", "notebook", "walnut", "donut", "big but cheap", "besides ube, I need rye", "no salt added corn", "I don't know the size, ube", "don't deliver before 7", "boneless chicken", "sin city", "骨なしの魚", "outdoor table", "freezer", "freeze dried fruit", "whether or not you have ube", "not sure, maybe rye",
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
if (dietRequest("卵なし麺 2ケース", { names: ["卵なし麺"] })) say("a printed Japanese name was read as a request");
if (dietRequest("does it contain egg?")?.kind !== "contents") say("a contents question has the wrong kind");
const site = { isFood: (word) => ["salami", "rice", "sushi"].includes(word) };
if (!dietRequest("ham, not salami", site)) say("not + the site's own food was missed");
if (dietRequest("rice, not sushi rice", site)) say("rice, not sushi rice was read as a request");
if (!dietRequest("no taro", { isFood: (word) => word === "taro" })) say("the site's own food was missed");
for (const text of SAYS_NO) if (!saysNo(text) && !dietRequest(text)) say(`a "no" was missed: ${text}`);
for (const text of SAYS_NOTHING_OF_THE_KIND) if (saysNo(text)) say(`read as a "no": ${text}`);
if (saysNo("2 cases non-dairy creamer, sin alcohol wipes", ["Non-Dairy Creamer"])) say("a printed name was read as a no");
if (saysNo("powder-free gloves large", ["Vinyl gloves, powder free"])) say("a printed powder free glove was read as a no");
if (!saysNo("latex free powder free gloves", ["Vinyl gloves, powder free"])) say("latex free was missed beside powder free");
if (saysNo("2 cs PORK HOCK REGULAR -CANADA", ["PORK HOCK REGULAR -CANADA"])) say("a printed name with a dash was read as a no");
if (!saysNo("pork hock regular -canada, no beef", ["PORK HOCK REGULAR -CANADA"])) say("a no beside a printed name with a dash was missed");
if (foodInEnglish("leche") !== "milk" || foodInEnglish("huevos") !== "egg" || foodInEnglish("shrimp") !== "shrimp") say("a food word has the wrong English");
// Item codes in capitals aren't a signature.
for (const [typed, want] of Object.entries({ "FP-P100TALL-PP with C-KC107TS": "", "2 taro -- Vic": " -- Vic", "2 taro - Ray, Harbor Grill": " - Ray, Harbor Grill", "2 taro thanks! Mia @ Blue Reef Cafe": "! Mia @ Blue Reef Cafe", "2 taro (Pat, Reef Hotel)": " (Pat, Reef Hotel)", "2 taro -Al": " -Al", "taro (Rose, Pink)": "", "rice -Milk": "", "2 taro - Kalani at Proa": " - Kalani at Proa", "2 taro (Joe @ Proa)": " (Joe @ Proa)", "2 taro, Maria from Hyatt": ", Maria from Hyatt" }))
  if (signature(typed) !== want) { console.log(`signature: ${typed} => ${JSON.stringify(signature(typed))}`); process.exit(1); }
console.log(bad ? `${bad} problems` : `diet: ${Object.keys(YES).length + NO.length + SAYS_NO.length + SAYS_NOTHING_OF_THE_KIND.length + 12} searches read correctly`);
process.exit(bad ? 1 : 0);
