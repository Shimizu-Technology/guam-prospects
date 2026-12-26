/**
 * Checks what the search finds, what the page says about it, and every word of the message it writes.
 *   node src/sites/quality-distributors/search.check.mjs
 * Prints the misses and exits 1 if there are any.
 */
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const at = (file) => JSON.stringify(fileURLToPath(new URL(file, import.meta.url)));
const { outputFiles } = await build({
  stdin: { contents: `export * from ${at("search.ts")}; export * from ${at("ask.ts")}; export * from ${at("data.ts")}; export * from ${at("guide.ts")};`, resolveDir: fileURLToPath(new URL(".", import.meta.url)) },
  bundle: true,
  write: false,
  format: "esm",
  logLevel: "error",
});
const { find, sayFound, beyond, broad, askFood, askWords, FOODS, HINTS } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);

const SEND = "Please send what you have, the case size and the price.";
/** What the Ask sheet's preview shows, put together the way src/kit/AskSheet.tsx does it. */
const preview = ({ about, question }) => [...about.map(([label, value]) => `${label}: ${value}`), "", question, "", "Test Kitchen · 555-0100"].join("\n").trim();

const misses = [];
let checked = 0;
const miss = (typed, wrong) => wrong.length > 0 && misses.push(`${typed}\n    ${wrong.join("\n    ")}`);

/** What has to be true of every message, whatever was typed. */
function rules(typed, found) {
  const wrong = [];
  const words = askWords(found);
  const all = [[undefined, words], ...found.foods.slice(0, 8).map((food) => [food, askFood(food, found)])];
  for (const [food, ask] of all) {
    const text = preview(ask);
    const where = food ? `${food.name}: ` : "";
    if (/if not|listed from|undefined|do you have (?:do|can (?:i|you|we)|what|where|how|is|need)\b/i.test(text)) wrong.push(`${where}writes “${ask.question}”`);
    if (/^Ask about (?:do|can (?:i|you|we)|what|where|how|is|are|need|looking)\b/i.test(ask.title)) wrong.push(`${where}titled “${ask.title}”`);
    if (food && food.hold !== "paper" && !text.includes(`Asking about: ${food.name}`)) wrong.push(`${where}isn't named in the message`);
    const wider = food && broad(found);
    if (found.sentence && !found.bare && !wider && !["closest", "near"].includes(found.kind) && !text.includes(typed)) wrong.push(`${where}lost the sentence: “${ask.question}”`);
    if (!food && !found.bare && !text.includes(found.sentence ? typed : found.thing)) wrong.push(`lost their words: “${ask.question}”`);
    if (food && beyond(food, found) && !found.sentence && !wider && /\d/.test(typed) && food.hold !== "paper" && !text.includes(found.thing)) wrong.push(`${where}lost a size: “${ask.question}”`);
    if (["question", "need"].includes(found.kind) && text.includes(SEND)) wrong.push(`${where}asks for a case size`);
    if (found.kind === "need" && !text.toLowerCase().includes(found.need.toLowerCase())) wrong.push(`${where}lost ${found.need}`);
  }
  const { heading } = sayFound(found);
  if (found.sentence && heading.includes(typed) && typed !== found.thing) wrong.push(`headed “${heading}”`);
  return wrong;
}

function check(typed, { kind, names = [], not = [], line, question }) {
  checked += 1;
  const found = find(typed);
  const got = found.foods.map((food) => food.name);
  const wrong = rules(typed, found);
  if (found.kind !== kind) wrong.push(`${found.kind}, not ${kind}`);
  if (got.slice(0, names.length).join(", ") !== names.join(", ")) wrong.push(`${got.slice(0, 5).join(", ") || "nothing"}, not ${names.join(", ")}`);
  for (const name of not) if (got.includes(name)) wrong.push(`${name} shouldn't be there`);
  if (["frozen", "chilled", "dry", "paper"].includes(line)) {
    if (found.hold?.id !== line) wrong.push(`${found.hold?.id ?? "no"} hold, not ${line}`);
  } else if (line && sayFound(found).line !== line) wrong.push(`says “${sayFound(found).line}”`);
  const asked = (found.foods[0] ? askFood(found.foods[0], found) : askWords(found)).question.replaceAll("\n\n", " ").replace(SEND, "+").trim();
  if (question && asked !== question) wrong.push(`asks “${asked}”`);
  miss(typed, wrong);
}

/** Every food by its own name, in a sentence, with a size, misspelled and with a need. */
function catalog() {
  const has = (typed, food, { kind = "match", first = false } = {}) => {
    checked += 1;
    const found = find(typed);
    const wrong = rules(typed, found);
    if (found.kind !== kind) wrong.push(`${found.kind}, not ${kind}`);
    const at = found.foods.indexOf(food);
    if (at < 0 || (first && at > 0)) wrong.push(`${food.name} is ${at < 0 ? "missing" : "not first"}`);
    miss(typed, wrong);
  };
  for (const food of FOODS) {
    const name = food.name.toLowerCase();
    has(food.name, food, { first: true });
    has(`do you have ${name}?`, food, { first: true });
    has(`need 3 cases of ${name} by friday`, food, { first: true });
    has(`any ${name} in stock this week`, food, { first: true });
    has(`Hi, how much is ${name}`, food, { first: true });
    if (food.hold === "paper") continue;
    has(`${name} 6/#10`, food, { first: true });
    has(`21/25 ${name}`, food, { first: true });
    has(`do you carry 80/20 ${name}`, food, { first: true });
    has(`halal ${name}`, food, { kind: "need", first: true });
    for (const other of food.aka?.split(", ").filter(Boolean) ?? []) has(other, food);
    for (const said of food.says?.split("; ") ?? []) for (const word of said.split(" ")) if (!["whole", "fat", "low", "off", "cap"].includes(word)) has(`${word} ${name}`, food);
    // One letter left out of the longest word, as long as that isn't another food's name.
    const long = name.split(/[ -]/).sort((a, b) => b.length - a.length)[0];
    if (long.length < 6) continue;
    const typo = name.replace(long, long.slice(0, 3) + long.slice(4));
    has(typo, food);
  }
}

/**
 * typed | kind | foods, first ones in order, "!" for one that mustn't be there | what the page says, or the hold it points to | the question
 * The question is the one for the first food, or for the words themselves when there are no foods. "+" stands for the
 * line asking for the case size and price.
 */
const CASES = `
# The buyer's words reach the message unchanged
do you have 21/25 shrimp? | match | Shrimp | | do you have 21/25 shrimp? +
Do you have 80/20 ground beef | match | Ground beef | | Do you have 80/20 ground beef +
do you have 2% milk? | match | Milk | | do you have 2% milk? +
Do you have 1/2 gallon milk? | match | Milk | | Do you have 1/2 gallon milk? +
do you have 6/#10 canned pineapple? | match | Canned pineapple | | do you have 6/#10 canned pineapple? +
80/20 ground beef | match | Ground beef | | Is ground beef in this week? We’re looking for “80/20 ground beef”. +
ground beef 80/20 | match | Ground beef | | Is ground beef in this week? We’re looking for “ground beef 80/20”. +
shrimp 16/20 | match | Shrimp | | Is shrimp in this week? We’re looking for “shrimp 16/20”. +
lobster tails 6 oz | match | Lobster | | Is lobster in this week? We’re looking for “lobster tails 6 oz”. +
10 cases of bacon | match | Sliced bacon | | Is sliced bacon in this week? We’re looking for “10 cases of bacon”. +
2% | match | Milk
# Questions that aren't about finding a food go through word for word
do you deliver to Saipan | question | | | do you deliver to Saipan
do you deliver to tamuning | question | | | do you deliver to tamuning
where are you located | question | | | where are you located
what are your hours | question | | | what are your hours
How do I open an account? | question | | | How do I open an account?
who handles pricing | question | | | who handles pricing
who do i talk to about pricing for my hotel | question | | | who do i talk to about pricing for my hotel
is your beef USDA choice | question | Beef rib | | is your beef USDA choice
Can I pick up butter today? | question | Butter | | Can I pick up butter today?
do you have a minimum order | question | | | do you have a minimum order
minimum order | question | | | Is there a minimum order?
delivery | question | | | Do you deliver?
account | question | | | How do we open an account?
do you supply schools | question | | | do you supply schools
what do you have | question | | | what do you have
is there parking | question | | | is there parking
where does your beef come from | question | Beef rib | | where does your beef come from
# Needs aren't optional
halal | need | | Our order list doesn’t record what’s halal. | Do you carry halal food?
kosher | need | | | Do you carry kosher food?
gluten free | need | | | Do you carry gluten free food?
vegan | need | | | Do you carry vegan food?
vegetarian | need | | | Do you carry vegetarian food?
dairy free | need | | | Do you carry dairy free food?
sugar free | need | | | Do you carry sugar free food?
plant based | need | | | Do you carry plant based food?
pork free | need | | | Do you carry pork free food?
halal chicken | need | Chicken | Our order list doesn’t say if these are halal. | Is any of your chicken halal?
Do you carry halal chicken? | need | Chicken | | Do you carry halal chicken?
kosher beef | need | Beef rib | | Is any of your beef rib kosher?
low sodium bacon | need | Sliced bacon | Our order list doesn’t say if this is low sodium. | Is any of your sliced bacon low sodium?
unsalted butter | need | Butter
butter unsalted 1 lb | need | Butter
gluten-free waffles | need | !Waffles | | Do you carry gluten-free waffles?
peanut-free cookies | need | !Cookies | | Do you carry peanut-free cookies?
lactose-free milk | need | !Milk | | Do you carry lactose-free milk?
lactose free milk | need | !Milk
gluten free pasta | need | !Pasta | | Do you carry gluten free pasta?
non-dairy milk | need | !Milk
vegan burger | need | !Beef patties
fat free milk | match | Milk
low fat milk | match | Milk
# Whole questions still find the food
need frozen shrimp for a restaurant | match | Shrimp | | need frozen shrimp for a restaurant +
looking for crab legs for hotel buffet | match | Crab legs | | looking for crab legs for hotel buffet +
what beef cuts do you have | match | Beef rib, Beef loin | | Is beef rib in this week? +
any bacon in stock this week | match | Sliced bacon | | any bacon in stock this week +
where can i buy rice wholesale | match | Rice | | where can i buy rice wholesale +
turkey for thanksgiving | match | Turkey breast, Turkey roast, Whole turkey
can I order milk and eggs | match | Milk | | can I order milk and eggs +
do you have paper towels and napkins | paper | | | do you have paper towels and napkins +
do you sell rice in bulk | match | Rice
what frozen foods do you carry | match | Beef rib
meron ba kayong bigas | match | Rice | | meron ba kayong bigas +
magkano ang manok | match | Chicken
we need 20 cases of ground beef 80/20 for a wedding | match | Ground beef
can you get me ribeye steaks by friday? | match | Beef ribeye
do you have soju | none | | | do you have soju
# Spelling and trade short forms
grond beef | match | Ground beef, !Beef rib | You typed “grond beef”. | Is ground beef in this week? +
choice ribeye 12 up | match | Beef ribeye | | Is beef ribeye in this week? We’re looking for “choice ribeye 12 up”. +
ribeye lip on 0x1 | match | Beef ribeye
chicken breast 6oz ivp | match | Chicken breasts
chix | match | Chicken
ckn brst | match | Chicken breasts
bnls chicken thighs | match | Chicken thighs
b/s chicken breast | near | Chicken breasts
cream chese | match | Cream cheese
spagetti | closest | Pasta
potatos | match | Potatoes | | Are potatoes in this week? +
beef tenderlion | match | Beef tenderloin
sasage | match | Pork sausage
srimp | match | Shrimp
shimp | match | Shrimp
bakon | match | Sliced bacon
cheeze | match | Cheese
yoghurt | match | Yogurt
lobstr | match | Lobster
sausge | match | Pork sausage
chick | start | Chicken, !Beef chuck
ribey | start | Beef ribeye
rib eye | match | Beef ribeye | | Is beef ribeye in this week? +
# Once led to the wrong food
#10 can | match | Canned goods, !Candy | | Are canned goods in this week? We’re looking for “#10 can”. +
#10 can tomatoes | closest | Canned goods, !Produce
bbq ribs | closest | Pork spareribs, !Chicken
sandwich | match | Sandwiches, !Tortillas | | Are sandwiches in this week? +
titiyas | closest | Tortillas, !Beef fajita strips
chicken kelaguen | dish | Chicken, !Shrimp, !Beef top round | | Is chicken in this week? We’re making chicken kelaguen. +
kelaguen | dish | Chicken | Possible ingredients from our 2007 to 2014 orders: | Is chicken in this week? We’re making kelaguen. +
pan tosta | closest | Dinner rolls
25 lb bag | none
# One order has to say all of it
raw breaded chicken wings | near | Chicken wings | Chicken wings are on our list, but no order says all of that. Ask us. | Are chicken wings in this week? +
raw chicken wings | match | Chicken wings
breaded chicken wings | match | Chicken wings
cooked chicken quarters | near | Chicken quarters
cooked breaded shrimp | near | Breaded shrimp
cooked chicken nuggets | near | Chicken nuggets
cooked breaded fish portions | near | Breaded fish portions
cooked beef pot roast | near | Beef pot roast
frozen waffles | near | Waffles
smoked turkey | near | Turkey breast
chicken thighs bone in | near | Chicken thighs
# From the reviews
oxtail | closest | Stewing beef | The closest from our 2007 to 2014 orders: | Is stewing beef in this week? +
snow crab | closest | Crab legs
mahimahi | closest | Salmon fillets
cigarettes | supplies
tinaktak | dish | Ground beef
hineksa' aga'ga' | closest | Rice
laggua | closest | Salmon fillets
mafute' | closest | Salmon fillets
bangus | closest | Salmon fillets
calrose | closest | Rice
lumpia | closest | Egg rolls
longanisa | closest | Pork sausage
drumsticks | closest | Eight-cut chicken
to-go boxes | paper
nitrile gloves | supplies
aluminum foil | supplies
# Once wrong
bass | closest | Salmon fillets, !Candy, !Granola bars
whole chicken | closest | Eight-cut chicken
peanuts | hold | !Peanut butter | dry
cream | hold | !Cream cheese | chilled
chocolate | closest | Candy, !Chocolate milk
maple syrup | closest | Imitation maple syrup
chili powder | hold | !Dry milk, !Canned chili | dry
eggnog | hold | !Pasta, !Eggs | chilled
frog legs | hold | !Crab legs | frozen
swiss miss | hold | !Swiss steak | dry
motor oil | supplies | !Salad oil
water chestnuts | hold | !Spring water | dry
wine | none | !Energy drinks
hineksa' aga'ga | closest | Rice
gamson | hold |  | frozen
donne' sali | closest | Produce
laguas | closest | Salmon fillets
mafuti | closest | Salmon fillets
red rice | closest | Rice
octopus | hold |  | frozen
spam | closest | Canned goods
prawns | match | Shrimp, Breaded shrimp
uhang | match | Shrimp
kelaguen | dish | Chicken
shoyu | hold |  | dry
NY strip | match | Striploin steaks
# Near misses, other names and things we don't have
hamachi | closest | Salmon fillets, !Ham
cola | closest | Carbonated drinks
case of eggs | match | Eggs, !Egg rolls
ahi tuna | closest | Salmon fillets, !Light tuna
apple sauce | match | Canned applesauce
applesauce | match | Canned applesauce
milk powder | match | Dry milk
dry milk | match | Dry milk
powdered milk | match | Dry milk
canned tuna | closest | Light tuna
tuna | match | Light tuna
chicken | match | Chicken, Chicken breasts
shrimp 16/20 | match | Shrimp
do you have shrimp? | match | Shrimp
finadene | dish | Produce
imitation crab | none | !Crab legs
napkins | paper |  | paper
soap | supplies
espresso machine | supplies | !Coffee
truffle oil | closest | Salad oil
rice vinegar | hold | !Rice | dry
milk chocolate | closest | Candy, !Milk
orange chicken | closest | Chicken, !Orange juice
# Spelling, spacing, order and small talk
chiken | match | Chicken
shrmp | match | Shrimp
yogert | match | Yogurt
tortila | match | Tortillas
brocoli | closest | Produce
spagetti | closest | Pasta
mlik | match | Milk
socks | none | !Beef pot roast
rib-eye | match | Beef ribeye
t-bone | match | T-bone steaks
8-cut chicken | match | Eight-cut chicken
1000 island | match | Thousand Island dressing
breast of chicken | match | Chicken breasts
wings breaded | match | Chicken wings
i need 10 cases of chicken thighs please | match | Chicken thighs
40 lb box of chicken wings | match | Chicken wings
ketchup packets | match | Ketchup
eggs and bacon | match | Eggs, Liquid eggs, Sliced bacon
rice, eggs and flour | match | Rice, Eggs
shr | start | Shrimp, Breaded shrimp
cof | start | Coffee, Creamer
# Kinds of food and whole holds
beef | match | Beef rib, !Beef pot pie, !Pork loin
fish | match | Cod fillets, Salmon fillets, !Shrimp
dairy | match | Milk, Butter, Cheese
snacks | match | Candy, Raisins
dry goods | match | Pasta
steak | match | Beef ribeye, Striploin steaks
paper products | match | Paper products
# Not in the orders
tofu | hold |  | chilled
kimchi | hold |  | chilled
lamb chops | hold | !Pork chops | frozen
duck | hold |  | frozen
squid | hold |  | frozen
scallops | closest | Shrimp
mahi mahi | closest | Salmon fillets
salmon belly | closest | Salmon fillets
pork belly | closest | Sliced bacon
ground pork | hold | !Ground beef | frozen
hot dogs | closest | Pork sausage
kalbi | closest | Beef short ribs
wagyu | closest | Beef ribeye
sour cream | closest | Cream cheese
oat milk | hold | !Milk | chilled
margarine | closest | Butter
lettuce | closest | Produce
mangoes | closest | Produce
ice cream | hold |  | frozen
bagels | closest | Dinner rolls
pancit | closest | Pasta
instant noodles | hold |  | dry
soy sauce | hold | !Sweet and sour sauce | dry
mayonnaise | hold |  | dry
black pepper | hold |  | dry
honey | hold |  | dry
soup | hold |  | dry
olive oil | closest | Salad oil
honey mustard | closest | Mustard
gatorade | closest | Sports drinks
green tea | hold |  | dry
beer | none
soju | none
caviar | none
protein powder | hold |  | dry
gloves | supplies
bleach | supplies
dog food | supplies
styrofoam clamshell | supplies
paper towels | paper |  | paper
pizza boxes | paper |  | paper
qwerty | none
# Typed fresh once the rest passed
beef tenderloin steaks | match | Beef tenderloin
veal cutlets | hold |  | frozen
chicken strips | closest | Chicken tenderloins
buffalo wings | closest | Chicken wings
jumbo prawns | match | Shrimp
tiger prawns | closest | Shrimp
baby back ribs | closest | Pork spareribs
swai | closest | Cod fillets
tuna fish | match | Light tuna
crab legs 2 lbs | match | Crab legs
frozen pizza | closest | Pizza crusts
hash browns | closest | French fries
potatos | match | Potatoes
idaho potatoes | closest | Potatoes
romaine lettuce | closest | Produce
yellow onions | closest | Produce
cherry tomatoes | closest | Produce
half gallon milk | match | Milk
string cheese | closest | Cheese
parmesan | closest | Cheese
plain yogurt | closest | Yogurt
brown eggs | closest | Eggs
sticky rice | closest | Rice
25 lb bag of sugar | match | Sugar
vegetable shortening | closest | Shortening
peanut oil | closest | Salad oil
bbq sauce | closest | Ketchup
italian dressing | closest | Ranch dressing
diet soda | closest | Carbonated drinks
sparkling water | closest | Carbonated drinks
coffee beans | closest | Coffee
hot tea | hold |  | dry
choco chip cookies | closest | Cookies
rasins | match | Raisins
granola bar | match | Granola bars
tostadas | closest | Tortillas
fish sauce | hold |  | dry
plastic forks | supplies
paper plates | paper |  | paper
laundry detergent | supplies
baby wipes | supplies
asdf | none
beef cubes | closest | Beef rib
steak fries | closest | French fries
corned beef brisket | closest | Beef brisket
chicken leg quarters | closest | Eight-cut chicken
honey baked ham | closest | Ham
turkey deli slices | closest | Turkey breast
clams | closest | Shrimp
salmon fillet 6oz | match | Salmon fillets
ribeye steaks 12 oz | match | Beef ribeye
whole wheat bread | closest | Dinner rolls
corn tortillas | closest | Tortillas
flour tortillas | closest | Tortillas
frozen strawberries | closest | Produce
coconut milk canned | hold |  | dry
evaporated milk | closest | Dry milk
liquid egg whites | closest | Liquid eggs
rice 50 pound bag | match | Rice
garlic | closest | Produce
fresh basil | closest | Produce
lemons and limes | closest | Produce
ketchup & mustard | match | Ketchup, Mustard
mayo packets | hold |  | dry
sugar substitute | none | !Sugar
orange soda | closest | Carbonated drinks
bottled water | closest | Spring water
kit kat | closest | Candy
beef broth | hold | !Beef rib | dry
canned peaches | closest | Canned goods
sweet corn | closest | Produce
chicken adobo | dish | Chicken
spring mix | closest | Produce
aluminum trays | supplies
to go containers | paper |  | paper
straws | paper |  | paper
dish sponge | supplies
birthday cake | closest | Pastries
frozen lasagna | match | Lasagna
hashbrown | closest | French fries
`;

for (const { ask, foods } of HINTS) for (const id of foods?.split(" ") ?? []) if (!FOODS.some((food) => food.id === id)) misses.push(`${ask.slice(0, 30)}: no food called ${id}`);
catalog();
for (const text of CASES.split("\n").filter((one) => one && !one.startsWith("# "))) {
  const [typed, kind, foods = "", line, question] = text.split("|").map((part) => part.trim() || undefined);
  const names = foods.split(", ").filter(Boolean);
  check(typed, { kind, names: names.filter((name) => !name.startsWith("!")), not: names.filter((name) => name.startsWith("!")).map((name) => name.slice(1)), line, question });
}

console.log(`${checked - misses.length} of ${checked} right`);
if (misses.length > 0) {
  console.log(misses.join("\n"));
  process.exitCode = 1;
}
