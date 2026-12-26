/**
 * Checks what the search finds, what the page says about it and the question it writes.
 *   node src/sites/quality-distributors/search.check.mjs
 * Every food is looked up by its own name, then every line below. Prints the misses and exits 1 if there are any.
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
const { find, sayFound, askFood, askWords, FOODS, HINTS, PAPER_LINE } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`);

const SEND = " Please send what you have, the case size and the price.";
const CLOSEST = "The closest from our 2007 to 2014 orders:";
const DISH = "Possible ingredients from our 2007 to 2014 orders:";
const SIZES = "The orders don’t show sizes or packs, so say what you need.";
const LISTS = "Our lists only cover food.";

/**
 * typed | kind | foods, first ones in order, "!" for one that mustn't be there | hold | line | question
 * The question is the one for the first food, or for the words themselves when there are no foods.
 */
const CASES = `
# Once wrong
bass | closest | Salmon fillets, !Candy, !Granola bars
chicken thighs bone in | closest | Chicken thighs | | ${CLOSEST} | Do you have chicken thighs bone in this week? If not, are chicken thighs in?
whole chicken | closest | Eight-cut chicken | | ${CLOSEST} | Do you have whole chicken this week? If not, is eight-cut chicken in?
peanuts | hold | !Peanut butter | dry | | Do you have peanuts this week?
cream | hold | !Cream cheese | chilled | | Do you have cream this week?
chocolate | closest | Candy, !Chocolate milk | | ${CLOSEST} | Do you have chocolate this week? If not, is candy in?
maple syrup | closest | Imitation maple syrup | | ${CLOSEST} | Do you have maple syrup this week? If not, is imitation maple syrup in?
chili powder | hold | !Dry milk, !Canned chili | dry
eggnog | hold | !Pasta, !Eggs | chilled
frog legs | hold | !Crab legs | frozen
swiss miss | hold | !Swiss steak | dry
motor oil | supplies | !Salad oil | | ${LISTS} | Do you have motor oil this week?
water chestnuts | hold | !Spring water | dry
wine | none | !Energy drinks | | | Do you have wine this week?
hineksa' aga'ga | closest | Rice | | ${CLOSEST}
gamson | hold | | frozen
donne' sali | closest | Produce
laguas | closest | Salmon fillets
mafuti | closest | Salmon fillets
red rice | closest | Rice
octopus | hold | | frozen
spam | closest | Canned goods | | ${CLOSEST} | Do you have spam this week? If not, are canned goods in?
prawns | match | Shrimp, Breaded shrimp | | | Is shrimp in this week? We’re looking for “prawns”.
uhang | match | Shrimp
kelaguen | dish | Chicken | | ${DISH} | Is chicken in this week? We’re looking for “kelaguen”.
shoyu | hold | | dry
NY strip | match | Striploin steaks
# Near misses, other names and things we don't have
non-dairy milk | none | !Milk | | | Do you have non-dairy milk this week?
hamachi | closest | Salmon fillets, !Ham
cola | closest | Carbonated drinks | | ${CLOSEST} | Do you have cola this week? If not, are carbonated drinks in?
case of eggs | match | Eggs, !Egg rolls | | ${SIZES} | Are eggs in this week? We’re looking for “case of eggs”.
ahi tuna | closest | Salmon fillets, !Light tuna
apple sauce | match | Canned applesauce
applesauce | match | Canned applesauce
milk powder | match | Dry milk
dry milk | match | Dry milk
powdered milk | match | Dry milk
canned tuna | closest | Light tuna | | ${CLOSEST}
tuna | match | Light tuna
chicken | match | Chicken, Chicken breasts | | | Is chicken in this week?
shrimp 16/20 | match | Shrimp | | ${SIZES} | Is shrimp in this week? We’re looking for “shrimp 16/20”.
do you have shrimp? | match | Shrimp | | | Is shrimp in this week?
finadene | dish | Produce | | ${DISH}
imitation crab | none | !Crab legs
gluten free pasta | none | !Pasta
napkins | paper | | paper | ${PAPER_LINE} | Do you have napkins this week?
soap | supplies | | | ${LISTS} | Do you have soap this week?
espresso machine | supplies | !Coffee
truffle oil | closest | Salad oil
rice vinegar | hold | !Rice | dry
milk chocolate | closest | Candy, !Milk
orange chicken | closest | Chicken, !Orange juice
# Spelling, spacing, order and small talk
chiken | match | Chicken | | You typed “chiken”.
shrmp | match | Shrimp | | You typed “shrmp”.
yogert | match | Yogurt | | You typed “yogert”.
tortila | match | Tortillas | | You typed “tortila”.
brocoli | closest | Produce
spagetti | closest | Pasta
mlik | match | Milk | | You typed “mlik”.
socks | none | !Beef pot roast
rib-eye | match | Beef ribeye
t-bone | match | T-bone steaks
8-cut chicken | match | Eight-cut chicken
1000 island | match | Thousand Island dressing
breast of chicken | match | Chicken breasts
wings breaded | match | Chicken wings
i need 10 cases of chicken thighs please | match | Chicken thighs | | ${SIZES}
40 lb box of chicken wings | match | Chicken wings | | ${SIZES}
ketchup packets | match | Ketchup | | ${SIZES}
frozen waffles | match | Waffles | | The orders don’t say if these were frozen.
eggs and bacon | match | Eggs, Liquid eggs, Sliced bacon
rice, eggs and flour | match | Rice, Eggs
shr | start | Shrimp, Breaded shrimp | | | Is shrimp in this week?
cof | start | Coffee, Creamer
# Kinds of food and whole holds
beef | match | Beef rib, !Beef pot pie, !Pork loin
fish | match | Cod fillets, Salmon fillets, !Shrimp
dairy | match | Milk, Butter, Cheese
snacks | match | Candy, Raisins
dry goods | match | Pasta
steak | match | Beef ribeye, Striploin steaks
paper products | match | Paper products | | | Do you sell paper products? If so, what’s in this week, and what sizes do the cases come in?
# Not in the orders
tofu | hold | | chilled
kimchi | hold | | chilled
lamb chops | hold | !Pork chops | frozen
duck | hold | | frozen
squid | hold | | frozen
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
ice cream | hold | | frozen
bagels | closest | Dinner rolls
pancit | closest | Pasta
instant noodles | hold | | dry
soy sauce | hold | !Sweet and sour sauce | dry
mayonnaise | hold | | dry
black pepper | hold | | dry
honey | hold | | dry
soup | hold | | dry
olive oil | closest | Salad oil
honey mustard | closest | Mustard
gatorade | closest | Sports drinks
green tea | hold | | dry
beer | none
soju | none
caviar | none
protein powder | hold | | dry
gloves | supplies | | | ${LISTS}
bleach | supplies | | | ${LISTS}
dog food | supplies | | | ${LISTS}
styrofoam clamshell | supplies | | | ${LISTS}
paper towels | paper | | paper | ${PAPER_LINE}
pizza boxes | paper | | paper | ${PAPER_LINE}
qwerty | none
# Typed fresh once the rest passed
beef tenderloin steaks | match | Beef tenderloin
veal cutlets | hold | | frozen
chicken strips | closest | Chicken tenderloins
buffalo wings | closest | Chicken wings
smoked turkey | closest | Turkey breast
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
lactose free milk | none | !Milk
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
hot tea | hold | | dry
choco chip cookies | closest | Cookies
rasins | match | Raisins
granola bar | match | Granola bars
tostadas | closest | Tortillas
fish sauce | hold | | dry
plastic forks | supplies
paper plates | paper | | paper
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
coconut milk canned | hold | | dry
evaporated milk | closest | Dry milk
butter unsalted 1 lb | closest | Butter
liquid egg whites | closest | Liquid eggs
rice 50 pound bag | match | Rice
garlic | closest | Produce
fresh basil | closest | Produce
lemons and limes | closest | Produce
ketchup & mustard | match | Ketchup, Mustard
mayo packets | hold | | dry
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
to go containers | paper | | paper
straws | paper | | paper
dish sponge | supplies
vegan burger | none | !Beef patties
birthday cake | closest | Pastries
frozen lasagna | match | Lasagna
hashbrown | closest | French fries
`;

const heading = (found) => (found.kind === "match" ? `“${found.read ?? found.words}”` : found.kind === "start" ? `Starting with “${found.words}”` : `We don’t have “${found.words}” listed. Ask us.`);
const misses = [];
let checked = 0;
function check(typed, want) {
  checked += 1;
  const found = find(typed);
  const say = sayFound(found);
  const names = found.foods.map((food) => food.name);
  const asked = found.foods[0] ? askFood(found.foods[0], found) : askWords(found.words);
  const wrong = [];
  const is = (what, got, expected) => expected !== undefined && got !== expected && wrong.push(`${what}: ${got ?? "nothing"}, not ${expected}`);
  is("kind", found.kind, want.kind);
  is("hold", found.hold?.id, want.hold);
  is("line", say.line, want.line);
  is("heading", say.heading, heading(found));
  const paper = want.names?.[0] === "Paper products";
  is("question", asked.question, want.question && (paper ? want.question : want.question + SEND));
  is("foods", names.slice(0, want.names?.length ?? 0).join(", "), want.names?.join(", "));
  for (const name of want.not ?? []) if (names.includes(name)) wrong.push(`${name} shouldn't be there`);
  // Whatever was typed is in the question, unless it's only a part or a misspelling of the food's own name.
  if (found.kind === "closest" || found.kind === "dish" || found.foods.length === 0) if (!asked.question.includes(found.words)) wrong.push("the question dropped their words");
  if (wrong.length > 0) misses.push(`${typed}\n    ${wrong.join("\n    ")}`);
}

for (const { ask, foods } of HINTS) for (const id of foods?.split(" ") ?? []) if (!FOODS.some((food) => food.id === id)) misses.push(`${ask.slice(0, 30)}: no food called ${id}`);
for (const { name } of FOODS) check(name, { kind: "match", names: [name], line: undefined });
for (const line of CASES.split("\n").filter((text) => text && !text.startsWith("#"))) {
  const [typed, kind, foods = "", hold, said, question] = line.split("|").map((part) => part.trim());
  const names = foods.split(", ").filter(Boolean);
  check(typed, { kind, names: names.filter((name) => !name.startsWith("!")), not: names.filter((name) => name.startsWith("!")).map((name) => name.slice(1)), hold: hold || undefined, line: said || undefined, question: question || undefined });
}

console.log(`${checked - misses.length} of ${checked} right`);
if (misses.length > 0) {
  console.log(misses.join("\n"));
  process.exitCode = 1;
}
