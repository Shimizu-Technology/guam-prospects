// The product search: what it finds, what it says first, and that the message keeps every word.
// Run: npm run test:ecolab
import assert from "node:assert/strict";
import test from "node:test";
import { PADS, PRODUCTS, SHARED_CODE, TESTS } from "./data.ts";
import { find, packOf } from "./find.ts";
import * as ask from "./questions.ts";
import { REAL_WORDS } from "./real-words.ts";
import { respell } from "./spelling.ts";

const FROM = "Test Kitchen · 555-0100";
const SKIPPED = new Set("a an the do does you u have got carry sell any some please pls i we need want can could get buy me us of hi hello".split(" "));

/** Every sheet the page can open for what was typed, filled in the way it opens. */
function sheets(typed) {
  const found = find(typed);
  assert.ok(found, `"${typed}" should not show everything`);
  const all = [
    ...(found.shared ? [["shared", ask.askAboutSharedCode(typed)]] : []),
    ...(found.strips ? [["strips", ask.askAboutStrips(typed)]] : []),
    ...found.rows.map((p) => [p.id, ask.askAboutProduct(p, typed, found)]),
    ["own words", ask.askAnything(typed)],
  ];
  return { found, all: all.map(([id, about]) => ({ id, about, message: messageOf(about) })) };
}
const messageOf = (about, line = "") => ask.messageFor(about, { pick: about.pick && (about.pick.chosen ?? ask.NOT_SURE), line, question: about.question, from: FROM });
const rowsOf = (found) => [found.shared && "shared", found.strips && "strips", ...found.rows.map((p) => p.id)].filter(Boolean);

const words = (text) =>
  text
    .toLowerCase()
    .replace(/[™®©'’]/g, "")
    .replace(/\b(?:gallons?|gals?|g)\b|(?<=\d)(?:gallons?|gal|g)\b/g, " gal ")
    .replace(/\b(?:ounces?|oz)\b|(?<=\d)(?:ounces?|oz)\b/g, " oz ")
    .replace(/\b(?:liters?|l)\b|(?<=\d)(?:liters?|l)\b/g, " l ")
    .replace(/×/g, "x")
    .replace(/(?<=\d)x(?=\d)/g, " x ")
    .split(/[^a-z0-9.]+/)
    .map((w) => w.replace(/^\.|\.$/g, ""))
    .filter(Boolean);

/** What holds for every sheet, whatever was typed. */
function honest(typed) {
  const { found, all } = sheets(typed);
  for (const { id, about, message } of all) {
    const where = `"${typed}", ${id}\n${message}`;
    if (about.question !== typed) {
      // One plain question, and nothing typed is missing from the sheet.
      assert.match(about.question, /^[A-Z][^?\n]*\?$/, where);
      const says = words(message);
      const flat = message.toLowerCase().replace(/[^a-z0-9]/g, "");
      for (const w of words(typed)) assert.ok(SKIPPED.has(w) || says.includes(w) || says.includes(w.replace(/s$/, "")) || says.includes(w.replace(/es$/, "")) || says.includes(`${w}s`) || (/\d/.test(typed) && flat.includes(w.replace(/\W/g, ""))) || flat.includes(typed.toLowerCase().replace(/[^a-z0-9]/g, "")), `lost "${w}" from ${where}`);
    }
    assert.doesNotMatch(message, /Looking for:|undefined|null|We use: *\n/, where);
    const p = PRODUCTS.find((x) => x.id === id);
    if (p) {
      assert.ok(message.includes(p.name), where);
      if (p.caution) assert.ok(message.includes(p.caution.join(": ")), `keeps the limit: ${where}`);
    } else if (id === "own words") assert.equal(message, `${ask.FROM_SITE}\n${typed}\n\n${FROM}`);
  }
  return { found, all };
}

const table = (text) => text.trim().split("\n").map((line) => line.split("|").map((cell) => cell.trim()));

/* typed | what is said first | what it finds, in order */
const KITCHEN = table(`
silver | silver | hand-dishwashing
silver plate | silver | hand-dishwashing
silver sanitizer | silver | hand-dishwashing
chlorine for silver | silver | hand-dishwashing
silverware | silver | hand-dishwashing
leasing | - | dishmachines
lease | - | dishmachines
rental | - | dishmachines
rent a dishwasher | - | dishmachines
training | - | dishmachines
staff training | - | dishmachines
omega 5 | - | dishmachines
es-2000 | - | dishmachines
ES2000HT | - | dishmachines
es 2000 ht | - | dishmachines
soap dispenser | - | hand-care
touchless dispenser | - | hand-care
touchless soap dispenser | - | hand-care
hand sanitizer dispenser | - | hand-care
solid power | - | solid-power-xl
no rinse sanitizer | - | oasis-146
fruit flies | - | pest-elimination
small flies | - | pest-elimination
hotel | - | aquanomic, pest-elimination
hotel laundry | - | aquanomic, stainblaster
dish soap | - | hand-dishwashing
towels | - | blue-towel
towel | - | blue-towel
dish machine | - | dishmachines, ultra-san, smartpower, solid-power-xl
dishwasher | - | dishmachines, ultra-san, smartpower, solid-power-xl
dish machine strips | - | strips
quat strips | - | strips
chlorine test strips | - | strips
test strips | - | strips
hands | - | hand-care
bleach | - | ultra-san
chlorine | - | ultra-san
lime | - | hand-dishwashing
degreaser | - | orange-force
sanitizer | - | ultra-san, oasis-146, sink-surface, smartpower, hand-care
detergent | - | smartpower, solid-power-xl, hand-dishwashing, bar-glass, aquanomic
quat | - | oasis-146
third sink | - | oasis-146
3 compartment sink | - | oasis-146, hand-dishwashing
floor cleaner | - | floor-care
toilet | - | restrooms
hand soap | - | hand-care
hand sanitizer | - | hand-care
bar glass | - | bar-glass
bar mats | - | bar-mat
water filter | - | filtration
stainless | - | stainless
laundry detergent | - | aquanomic
stain remover | - | stainblaster
sunscreen | - | stainblaster
roaches | - | pest-elimination
bed bugs | - | pest-elimination
rats | - | pest-elimination
ipis | - | pest-elimination
wipes | - | dry-wipe, blue-towel
high temp dishwasher | - | dishmachines
undercounter dishwasher | - | dishmachines
lease es-4000 | - | dishmachines
rinse aid | - | smartpower, solid-power-xl
low temp sanitizer | - | ultra-san
clorine | - | ultra-san
sanitiser | - | ultra-san, oasis-146, sink-surface, smartpower, hand-care
cockroches | - | pest-elimination
oas | - | oasis-146, orange-force
pest eli | - | pest-elimination
oasis 146 1 gal | - | oasis-146
5 gal | - | ultra-san
61177 | - | oasis-146
6102047 | - | shared, sink-surface, dry-wipe
ant | - | pest-elimination
ants | - | pest-elimination
bar | - | bar-glass, bar-mat, filtration
stain | - | stainblaster
strip | - | strips, bar-mat
grease | - | orange-force
hard water | - | hand-dishwashing
calcium | - | hand-dishwashing
scale | - | hand-dishwashing
hand soap dispenser | - | hand-care
cockroaches | - | pest-elimination
termites | - | pest-elimination
daga | - | pest-elimination
langaw | - | pest-elimination
langgam | - | pest-elimination
pest control | - | pest-elimination
comfort room | - | restrooms
cr | - | restrooms
ice | - | filtration
qt-40 | - | strips
1677-52 | - | ultra-san
EPA 1677-198 | - | oasis-146
1677-260 | - | sink-surface
bleech | - | ultra-san
santizer | - | ultra-san, oasis-146, sink-surface, smartpower, hand-care
dishwahser | - | dishmachines, ultra-san, smartpower, solid-power-xl
loundry | - | aquanomic, stainblaster
stianless | - | stainless
cokroach | - | pest-elimination
92972 | - | bar-mat
glass washer | - | dishmachines
lime away | - | hand-dishwashing
kitchen degreaser | - | orange-force
bathroom soap | - | hand-care
sanitizer for cutting boards | - | sink-surface
bar sink sanitizer | - | oasis-146
rinse agent | - | smartpower, solid-power-xl
descale dishwasher | - | hand-dishwashing
mop heads | - | floor-care
mop bucket | - | floor-care, oasis-146
hotel bed bugs | - | pest-elimination
detergent for dishwasher | - | smartpower, solid-power-xl
oasis 137 2.5 gal | - | orange-force
64 oz | - | oasis-146, bar-glass
bar rags | - | blue-towel
foaming soap | - | hand-care
high temp dish machine detergent | - | smartpower, solid-power-xl
beer glass soap | - | bar-glass
bed bug treatment | - | pest-elimination
rat traps | - | pest-elimination
cockroach spray | - | pest-elimination
bathroom floor cleaner | - | floor-care, restrooms
stainless steel sink cleaner | - | stainless
coffee stains | - | stainblaster
alcohol gel | - | hand-care
sanitizing solution | - | ultra-san, oasis-146, sink-surface
dish pit soap | - | hand-dishwashing
rat poison | - | pest-elimination
used dishwasher | - | dishmachines, ultra-san, smartpower, solid-power-xl
automatic hand sanitizer | - | hand-care
silver polish | silver | hand-dishwashing
pot and pan detergent | - | hand-dishwashing
wet wipes | - | blue-towel
drain flies | - | pest-elimination
drinking water | - | filtration
grease remover spray | - | orange-force
bar strips | - | bar-mat
scale in dishwasher | - | hand-dishwashing
bar soap | - | hand-care
laundry stain spray | - | stainblaster
german cockroach | - | pest-elimination
beer tap mat | - | bar-mat
water filter for ice machine | - | filtration
silver dip | silver | hand-dishwashing
dish machine lease price | - | dishmachines
soap for hands | - | hand-care
flies in kitchen | - | pest-elimination
sanitizer 2.5 gallon | - | oasis-146, sink-surface
smartpower tsc | - | dishmachines
sanitizer test papers | - | strips
countertop spray | - | sink-surface
delime | - | hand-dishwashing
filter cartridge | - | filtration
omega | - | dishmachines
6102047 canisters | - | dry-wipe
is ultra san safe on silver | silver | hand-dishwashing, ultra-san
can i use ultra san on silver | silver | hand-dishwashing, ultra-san
can i use ultra san on silverware | silver | hand-dishwashing, ultra-san
Can I use Ultra San on silver plate? | silver | hand-dishwashing, ultra-san
ultra san silver | silver | hand-dishwashing, ultra-san
silverware soaking | silver | hand-dishwashing
silverware presoak | silver | hand-dishwashing
tarnished silver | silver | hand-dishwashing
solid silver power | - | hand-dishwashing
what sanitizer goes in a low temp dishwasher | - | ultra-san
need chlorine for our low temp machine | - | ultra-san
we ran out of sanitizer | - | ultra-san, oasis-146, sink-surface, smartpower, hand-care
soap for the dishwasher | - | solid-power-xl, smartpower
something for ants | - | pest-elimination
my dishwasher is broken | repair | dishmachines
dishwasher repair | repair | dishmachines
service | repair | none
leak | repair | none
broken | repair | none
repair | repair | none
ulta san | - | ultra-san
ultra sann | - | ultra-san
ultra sn | - | ultra-san
oassis | - | oasis-146, orange-force
oassi 146 | - | oasis-146
oais 146 | - | oasis-146
oais | - | oasis-146, orange-force
oaisis 146 | - | oasis-146
smart powr | - | smartpower
orang force | - | orange-force
stainles steel | - | stainless
qaut | - | oasis-146
blech | - | ultra-san
blach | - | ultra-san
rodnts | - | pest-elimination
rodnt | - | pest-elimination
bateroom | - | restrooms
teststrips | - | strips
sanitizer bucket | - | oasis-146
where can i get test strips | - | strips
how many ppm | ranges | none
drain | - | none
high temp sanitizer | heat | dishmachines
bar glass soap | - | bar-glass
2.5 gallon degreaser | - | orange-force
es2000ht | - | dishmachines
uht | - | dishmachines
CR | - | restrooms
dishwaser | - | dishmachines, ultra-san, smartpower, solid-power-xl
cockroch | - | pest-elimination
6x64 oz | - | oasis-146
6x64 | - | oasis-146
2 x 64 oz | - | bar-glass
2x64 oz | - | bar-glass
Ultra San 15 gal | - | ultra-san
12 rolls of 56 wipes | - | dry-wipe
12 rolls | - | dry-wipe
56 wipes | - | dry-wipe
6 empty canisters | - | dry-wipe
150 per pack | - | blue-towel
12 x 12 in | - | bar-mat
12 x 12 | - | bar-mat
3.5 x 12 | - | bar-mat
bar mat strips | - | bar-mat
beer tap | - | bar-mat
beverage station | - | bar-mat
wait station | - | bar-mat
trough | - | bar-mat
soda | - | filtration
mixed drinks | - | filtration
tsc | - | dishmachines
looking for laundry detergent for our hotel | - | aquanomic
can i get 4 x 1 gal of oasis 146 | - | oasis-146
what cleaner is safe on cutting boards | - | sink-surface
how do i get sunscreen stains out of hotel towels | - | stainblaster
my dish machine has white scale buildup | - | hand-dishwashing
our bar glasses are coming out cloudy | - | bar-glass
can you help with ants | - | pest-elimination
do you have anything for fruit flies | - | pest-elimination
what do you have for a 3 compartment sink | - | oasis-146, hand-dishwashing
we need sanitizer for our low temp dish machine | - | ultra-san
do you lease undercounter dish machines on guam | - | dishmachines
we have cockroaches in the kitchen | - | pest-elimination
do you sell test strips for oasis 146 | - | strips
we need bleach for the dish machine | - | ultra-san
need a 5 gallon sanitizer | - | ultra-san
three bay sink | - | oasis-146, hand-dishwashing
3rd sink | - | oasis-146
anay | - | pest-elimination
surot | - | pest-elimination
litmus paper | - | strips
hydrion | - | strips
lease dish machine | - | dishmachines
rent dishwasher | - | dishmachines
chloine | - | ultra-san
chlorne | - | ultra-san
sanitzier | - | ultra-san, oasis-146, sink-surface, smartpower, hand-care
saniizer | - | ultra-san, oasis-146, sink-surface, smartpower, hand-care
sanitizor | - | ultra-san, oasis-146, sink-surface, smartpower, hand-care
limaway | - | hand-dishwashing
limeway | - | hand-dishwashing
desclaer | - | hand-dishwashing
degreser | - | orange-force
aqunomic | - | aquanomic
stainblster | - | stainblaster
smartpwer | - | smartpower
ultrasna | - | ultra-san
dispnser | - | hand-care
exterminater | - | pest-elimination
pantastc | - | hand-dishwashing
6102047 sink | - | sink-surface
2 - 64 oz | - | bar-glass
4 - 1 gal | - | oasis-146, sink-surface
15 gallon drums of oasis | - | oasis-146
Do you carry Oasis in 15-gallon drums? | - | oasis-146
kitchen roaches | - | pest-elimination
where do i buy ultra san | - | ultra-san
our sanitizer dispenser is leaking | repair | none
do you guys have oasis 146 in the 64 ounce | - | oasis-146
got rats in the storeroom | - | pest-elimination
need new mats behind the bar | - | bar-mat
which soap goes in the third sink | - | oasis-146
the dish machine wont start | repair | dishmachines
price of oasis 146 | - | oasis-146
how much is orange force | - | orange-force
do you deliver to tumon | delivery | none
fruit flys at the bar | - | pest-elimination
hotel linens smell bad | - | aquanomic
greasy hood vents | - | none
sanitizer for wiping tables | - | oasis-146, sink-surface
can i lease a conveyor dishwasher | - | dishmachines
undercounter machine for a small cafe | - | dishmachines
quaternary test strips | - | strips
strips for chlorine | - | strips
training for new dishwashers | - | dishmachines
my staff needs dish training | - | dishmachines, hand-dishwashing
floor cleanr | - | floor-care
restrom cleaner | - | restrooms
toilet bowl cleaner refill | - | restrooms
foam soap for bathrooms | - | hand-care
hand sanitizer refills | - | hand-care
touchless soap dispensors | - | hand-care
blue towels 150 | - | blue-towel
bar towels | - | blue-towel
wipes for tables | - | dry-wipe, blue-towel
stainless polish for fridge | - | stainless
17 oz stainless cleaner | - | stainless
12x17 | - | stainless
32 oz orange force | - | orange-force
oasis 137 | - | orange-force
oasis 2.5 | - | oasis-146, orange-force
sink and surface 2 liter | - | sink-surface
2L | - | sink-surface
ultra san 5 gallon bucket | - | ultra-san
ultra san 1 gallon | - | ultra-san
aquanomic 2.0 | - | aquanomic
biocare laundry | - | aquanomic
stain blaster | - | stainblaster
makeup stains on sheets | - | stainblaster
lime scale in dishwasher | - | hand-dishwashing
limescale | - | hand-dishwashing
delimer for es-2000 | - | hand-dishwashing
rinse additve | - | smartpower, solid-power-xl
solid brillance | - | solid-power-xl
detergant | - | smartpower, solid-power-xl, hand-dishwashing, bar-glass, aquanomic
dish detergent for pots and pans | - | hand-dishwashing
grease on the floor | - | orange-force, floor-care
termite inspection | - | pest-elimination
bedbugs in room 12 | - | pest-elimination
ants in my kitchen and rats too | - | pest-elimination
better tasting ice | - | filtration
ice tastes bad | - | filtration
do you sell gloves | - | none
pizza oven cleaner | - | none
are you hiring | jobs | none
who do i call for service | repair | none
detergent for es-4000 | - | smartpower, solid-power-xl
how much oasis per gallon | amount | oasis-146, orange-force
how to dilute oasis 146 | amount | oasis-146
mixing ratio for third sink | amount | oasis-146
how much sanitizer do i use | amount | ultra-san, oasis-146, sink-surface, smartpower, hand-care
do you have anything for grease on the stove | - | orange-force
i need soap for the bathroom dispensers | - | hand-care
our glasses smell like lipstick | - | bar-glass
roach bait | - | pest-elimination
steak house needs dish machine | - | dishmachines
wet wipe towels 150 pack | - | blue-towel
sanitizer for the bar sink please | - | oasis-146
what kills listeria | - | none
restroom supplies for hotel | - | restrooms, aquanomic, pest-elimination
bleach 5 gal | - | ultra-san
bleach and test strips | - | strips, ultra-san
oasis 146, orange force | - | oasis-146, orange-force
stain remover for blood on sheets | - | stainblaster
food safe sanitizer | - | ultra-san, oasis-146, sink-surface
no rinse sanitiser for counters | - | oasis-146
pot washing soap | - | hand-dishwashing
presoak for flatware | - | hand-dishwashing
solid detergent | - | smartpower, solid-power-xl
high temp dishwasher detergent | - | smartpower, solid-power-xl
low-temp machine rental | - | dishmachines
1 gal orange force | - | orange-force
Aquanomic liquid | - | aquanomic
pink stains in the toilet | - | restrooms, stainblaster
water spots on glasses | - | bar-glass
descale the coffee maker | - | none
ultrasan 5g | - | ultra-san
sink sanitizer 64oz | - | oasis-146
hand soap for kitchen staff | - | hand-care
moths | - | none
dispenser for hand soap broken | repair | none
do you have parts for es-2000 | parts | dishmachines
quat ppm chart | ranges | oasis-146
sanitizer log sheet | - | ultra-san, oasis-146, sink-surface
swimming pool | - | none
machine leaking under the sink | repair | none
soft serve machine cleaner | - | none
beer glass cleaner | - | bar-glass
deodorizer | - | none
bed bug spray hotel | - | pest-elimination
floor mats | - | none
chafing fuel | - | none
degreaser spray bottle 32 oz | - | orange-force
our glasses come out of the bar washer with spots | - | bar-glass
something to get burnt grease off the flat top | - | orange-force
flies in the bar drain | - | pest-elimination
we ran out of sanitizer for the dishwasher can you bring some today | - | ultra-san, smartpower
rats behind the walk in | - | pest-elimination
the lady who fills our dispensers hasnt come this month | - | none
chemical for the 3 comp sink | - | oasis-146
pot and pan soap 5 gal | - | hand-dishwashing
the dish machine smells like rotten eggs | - | dishmachines
does oasis 146 leave a smell on the glasses | - | oasis-146
Is the ultra san safe for aluminum trays | - | ultra-san
white film on plates | - | none
floor is slippery in the kitchen need something for it | - | floor-care
Need 2 cs 6117781 delivered to Agat by Wed | delivery | oasis-146
do u guys sell chafing fuel | - | none
i spilled bleach and ammonia on the floor what do i do | mix | none
mixing toilet cleaner with bleach ok? | mix | none
bleach smell too strong in the dish room | ranges | ultra-san
can i soak silver forks in sanitizer | silver | hand-dishwashing
quat for wiping tables | - | oasis-146
sanitizer for ice machine | - | none
the pump on the soap thing is stuck | repair | none
rinse arm not spinning | repair | none
machine keep beeping | repair | none
wash temp only gets to 120 | repair | none
booster heater out | repair | none
test paper for sanitizer | - | strips
quat papers | - | strips
the strip turned dark green what does that mean | reading | none
400 ppm too much? | reading | none
how long do i leave the plates in the sanitizer | ranges | ultra-san, oasis-146, sink-surface
do we rinse after oasis | ranges | oasis-146
sanitizer bucket water how often to change | - | oasis-146
MSDS sheet orange force | sheets | orange-force
who do i call after 5pm | contact | none
sunday emergency number | contact | none
do you have office in Saipan | address | none
you guys by the harmon mcdonalds? | address | none
can you come look at our kitchen | - | none
want to open an account | contact | none
invoice question | contact | none
driver position | jobs | none
urinal blocks | - | restrooms
black garbage bags 55 gal | - | none
gloves large box | - | none
hand soap refill for the wall dispenser | - | hand-care
sanitizing wipes for menus | - | none
bed bugs in room 214 | - | pest-elimination
geckos | - | none
laundry detergent for hotel towels | - | aquanomic
bleach for white sheets | - | none
lobby air freshener | - | none
marble floor polish | - | none
coffee stains on carpet | - | none
descale the dishwasher | - | hand-dishwashing
lime away or delimer same thing? | - | hand-dishwashing
dishwashr soap gal jug | - | smartpower, solid-power-xl
how much is it to rent a dishwasher | - | dishmachines
replacement hose for ES 4000 | repair | dishmachines
rinse water isnt hot enough on the EHT | repair | dishmachines
we smell chlorine really strong by the machine | - | ultra-san, dishmachines
what do i do if i mixed quat and bleach by accident | mix | none
sanitizer for the salad bar sneeze guard | - | oasis-146, sink-surface
ants by the sugar | - | pest-elimination
something for greasy exhaust hood | - | none
price list please | - | none
how many ppm for wiping cloths bucket | ranges | blue-towel
cloudy wine glasses | - | bar-glass
chlorine strips expired can i still use | - | strips
my soap dispenser battery died | repair | none
do you take credit card | - | none
need tech to look at dishwasher | repair | dishmachines
the sanitizer jug is empty what do i order | - | ultra-san, oasis-146, sink-surface
is oasis 146 okay on wood cutting board | - | oasis-146, sink-surface
do you supply hotels | - | aquanomic, pest-elimination
floor degreaser for behind the fryer | - | none
6117718 still available? | - | oasis-146
how much for the 15 gallon oasis | - | oasis-146
hot water machine vs chemical machine which is better | - | none
hand sanitizer refill 6 pack | - | hand-care
stains on uniforms | - | none
do you train new dishwashers | - | dishmachines
u-lt sanitizer hose | repair | dishmachines
we need the paper that checks bleach | - | strips
termites in the storeroom door | - | pest-elimination
can vinegar replace lime away | - | hand-dishwashing
rush order 4 cases ultra san tomorrow morning | - | ultra-san
restaurant opening in november what do we need | - | none
`);

/* Typed by people trying to break it. */
const REPORTED = table(`
safety data sheet | sheets | none
safety daga sheet | - | pest-elimination
Safety data sheet for oasis 146 | sheets | oasis-146
data | - | none
dish machine not draining | repair | dishmachines
dishwasher not heating | repair | dishmachines
dish machine is down | repair | dishmachines
dish machine error e5 | repair | dishmachines
dishwasher no water | repair | dishmachines
dish machine wont fill | repair | dishmachines
won't drain | repair | none
won't turn on | repair | none
Dish machine not dispensing sanitizer | repair | dishmachines
dish machine died | repair | dishmachines
mix bleach with ammonia | mix | none
can i mix bleach and quat | mix | none
how many ounces of bleach in the sink | automatic amount | oasis-146, sink-surface
contact time oasis 146 | ranges | oasis-146
do i rinse after quat | ranges | oasis-146
my strip reads 0 | reading | none
wipe down tables sanitizer | - | oasis-146, sink-surface, dry-wipe
door gasket for es-2000 | repair | dishmachines
can i pick up oasis 146 today | delivery | oasis-146
silverfish | - | none
hours | hours | none
address | address | none
phone | contact | none
ES-2000HT sanitizer | heat | dishmachines
ES-2000HT chlorine | heat | dishmachines
6113961 high temp sanitizer | heat | dishmachines
sliver sanitizer | silver | hand-dishwashing
How much does 6117781 cost? | - | oasis-146
Do you sell 2 cases of 6113961 in Dededo? | - | ultra-san
can you deliver 6102047 tomorrow? | delivery | shared, sink-surface, dry-wipe
6113961 and 6117781 | - | ultra-san, oasis-146
6117781 and 8000016 | - | oasis-146
ES-2000 not draining | repair | dishmachines
ES-4000 is not heating | repair | dishmachines
my dishwasher is clogged | repair | dishmachines
machine down | repair | none
my EHT won't heat | repair | dishmachines
who can remove roaches in Tumon? | - | pest-elimination
how much oasis 146 for a 10 gallon sink? | amount | oasis-146
how do I mix bleach and quat? | mix | none
ultra san dispenser broken | repair | none
live roaches | - | pest-elimination
best approach for pests | - | pest-elimination
hood degreaser | - | none
oven degreaser | - | none
hood/oven degreaser | - | none
what are your Harmon hours? | hours | none
what jobs does orange force do? | - | orange-force
can you deliver 6113961 to Harmon? | delivery | ultra-san
price for 6117781 | - | oasis-146
how do I dilute 6117781? | amount | oasis-146
all purpose cleaner | - | orange-force
cr cleaner | - | restrooms
oasis 146 5 gal | - | oasis-146
ultra san 55 gal | - | ultra-san
55 gal bleach | - | ultra-san
what sanitizer for high-temp dish machine? | heat | dishmachines
how much oasis 146 per gallon? | amount | oasis-146
what is the dose for sink and surface? | amount | sink-surface, oasis-146
tarnished forks | silver | hand-dishwashing
can I use Ultra San on silver? | silver | hand-dishwashing, ultra-san
6113961 silver | silver | hand-dishwashing, ultra-san
silverwear | silver | hand-dishwashing
sterling silver | silver | hand-dishwashing
espresso machine | - | none
fryer cleaner | - | none
sanitizer wipes | - | none
mold remover | - | none
food service sanitizer | - | ultra-san, oasis-146, sink-surface
bar service | - | none
customer service | contact | none
jobs | jobs | none
hiring | jobs | none
careers | jobs | none
dish machine down | repair | dishmachines
my dish machine is down | repair | dishmachines
dish machine not heating | repair | dishmachines
no sanitizer coming out of dish machine | repair | dishmachines
machine not draining | repair | none
dispenser not pumping | repair | none
how many oz of oasis 146 per gallon? | amount | oasis-146
ES-2000 broken | repair | dishmachines
Omega 5 leaking | repair | dishmachines
Solid Silver Power price | - | hand-dishwashing
solid silver power 5 gal | - | hand-dishwashing
1677-52-541 | - | none
ants and roaches | - | pest-elimination
dish pit quat strip | - | strips
low cost quat strips | - | strips
can I mix bleach and quat? | mix | none
service tech | repair | none
service call | repair | none
need service | repair | none
five gallons of water oasis 146 | - | oasis-146
bleach in a spray bottle | automatic | oasis-146
bleach for counters | automatic | sink-surface
bleach for buckets | automatic | oasis-146
`);

/* Not on the page. */
const NOT_LISTED = table(`
disinfectant
gloves
Purell
oven cleaner
pool chlorine
clorox
ice machine
paper towels
bucket
glass cleaner
window cleaner
sanitizing wipes
disinfecting wipes
trash bags
hair nets
aprons
fryer oil
grill brick
sponges
air freshener
carpet cleaner
drain opener
coffee machine cleaner
thermometer
first aid kit
mosquitoes
masks
toilet paper
washing machine
car wash soap
fire extinguisher
dish racks
drinking straws
Bar Keepers Friend
9999999
Omega 6
ES-3000
ELT-500
Oasis 299
7 gal
1677-99
bee
plates
pillowcases
toilet brush
grout cleaner
hand towels
reverse osmosis
napkin dispenser
dishwasher salt
coffee filters
uniforms
broom
glass polish
quat tablets
rust stains
ice maker
bed sheets
microfiber cloth
hand dryer
water softener
spider
paper
hood
kit
wax
stripper
floor finish
oven
grill
fryer
mold
pool
carpet
gecko
mosquito
iodine
peracetic
ammonia
dish rack
sanitizer tablets
hood cleaner
grease trap
hand lotion
floor wax
steel wool
wine glasses
beer line cleaner
napkins
grill cleaner
fryer boil out
drain cleaner
floor stripper
windex
bleach for laundry
laundry bleach
ice machine cleaner
coffee urn cleaner
espresso descaler
window spray
shampoo
body wash
bath towels
pool shock
dishwasher tabs
code 8000016
rice cookers
ES-3000 dishwasher
`).flat();

for (const [typed, first, rows] of [...KITCHEN, ...REPORTED]) {
  test(`"${typed}"`, () => {
    const { found } = honest(typed);
    assert.equal(found.needs.join(" ") || "-", first);
    assert.equal(rowsOf(found).join(", ") || "none", rows);
  });
}
for (const typed of NOT_LISTED) {
  test(`"${typed}" isn't listed`, () => assert.deepEqual(rowsOf(honest(typed).found), []));
}

/* ---------- Codes, names and packs ---------- */

test("every order code finds its product with the right pack already chosen", () => {
  let codes = 0;
  for (const p of PRODUCTS) {
    for (const { size, code } of p.packs ?? []) {
      if (!code || code === SHARED_CODE.code) continue;
      for (const typed of [code, `#${code}`, `order ${code}`, code.replace(/^(\d{4})/, "$1 "), `price for ${code}`, `can you deliver ${code} to Harmon?`]) {
        const { found, all } = honest(typed);
        assert.deepEqual(rowsOf(found), [p.id], typed);
        assert.ok(all[0].message.includes(`Pack: ${size} (${code})`), `${typed}\n${all[0].message}`);
      }
      codes += 1;
    }
  }
  assert.equal(codes, 15);
});

test("two codes find two products, and a code that isn't here is named", () => {
  const codes = PRODUCTS.flatMap((p) => (p.packs ?? []).filter((k) => k.code && k.code !== SHARED_CODE.code).map((k) => [p.id, k.code]));
  for (const [id, code] of codes) {
    const [other, second] = codes.find(([x]) => x !== id);
    const { found } = honest(`${code} and ${second}`);
    assert.deepEqual(new Set(rowsOf(found)), new Set([id, other]), `${code} and ${second}`);
    assert.deepEqual(find(`${code} and 8000016`).unknown, ["8000016"]);
  }
  assert.deepEqual(find("8000016").unknown, ["8000016"]);
  assert.deepEqual(find("1677-52-541").unknown, ["1677-52-541"]);
  assert.deepEqual(find("call me at 671-555-0100").unknown, []);
});

test("the code printed for two products asks which one", () => {
  const { all } = honest("6102047");
  const { about } = all[0];
  assert.equal(about.pick.chosen, undefined);
  assert.deepEqual(about.pick.options, ["Sink & Surface Cleaner Sanitizer, 4 × 1 gal", "Empty canisters for dry wipes, 6 in a pack", "Not sure yet"]);
  const picked = ask.messageFor(about, { pick: about.pick.options[1], question: about.question, from: FROM });
  assert.ok(picked.startsWith("Code: 6102047\nItem: Empty canisters for dry wipes, 6 in a pack"), picked);
  assert.equal(all[1].about.pick.chosen, "4 × 1 gal (6102047)");
  assert.equal(all[2].about.pick.chosen, "6 empty canisters");
});

test("every name, brand and model finds its row first, and asks one plain question", () => {
  for (const p of PRODUCTS) {
    for (const name of [p.name, ...(p.names ?? []), ...(p.models ?? [])]) {
      for (const typed of [name, name.replace(/[™&()-]/g, " ").replace(/\s+/g, " ").trim().toLowerCase(), `do you have ${name}`, `2 cases of ${name}`]) {
        const { found, all } = honest(typed);
        assert.equal(found.rows[0]?.id, p.id, typed);
        const sheet = all.find((s) => s.id === p.id);
        assert.notEqual(sheet.about.question, typed);
        if (typed.startsWith("2")) assert.ok(sheet.message.includes("How many: 2 cases"), sheet.message);
      }
    }
  }
  for (const pad of PADS) for (const [name] of pad.names) assert.equal(find(name).rows[0]?.pad, pad.id, name);
});

test("every printed pack finds its row, however it's typed, and only that pack is chosen", () => {
  for (const p of PRODUCTS) {
    for (const { size, code } of p.packs ?? []) {
      const ways = [size, size.replace(/×/g, "x"), size.replace(/ × /g, "x").replace(/ (gal|oz|L|in)\b/, "$1"), size.replace("gal", "gallon").replace("oz", "ounce"), size.replace("gal", "gallons").replace("oz", "ounces"), size.toUpperCase()];
      for (const typed of ways) {
        const { found } = honest(typed);
        assert.ok(found.rows.includes(p), `${typed} found ${rowsOf(found)}`);
        for (const q of found.rows) assert.equal(packOf(q, found)?.size, size, `${typed}: ${q.id}`);
        const named = honest(`${p.name} ${typed}`).found;
        assert.equal(named.rows[0], p, `${p.name} ${typed} found ${rowsOf(named)}`);
        assert.equal(packOf(p, named)?.size, size, `${p.name} ${typed}`);
      }
      // Copied off the page, code and all.
      if (code && code !== SHARED_CODE.code) assert.equal(honest(`${size} ${code}`).found.rows[0], p);
    }
  }
});

test("a size a product isn't listed in is kept as typed, and no pack is chosen", () => {
  for (const p of PRODUCTS.filter((x) => x.packs)) {
    for (const size of ["15 gal", "7 gal", "1 gal", "3 × 64 oz", "10 rolls", "9 L"]) {
      const { found, all } = honest(`${p.name} ${size}`);
      if (found.rows[0] !== p || packOf(p, found)) continue;
      const { about, message } = all[0];
      assert.equal(about.pick, undefined, `${p.name} ${size}`);
      assert.ok(message.includes(size), message);
      assert.doesNotMatch(message, /\bPack:/);
    }
  }
});

test("a sink, a date or a quantity is never a pack size", () => {
  for (const typed of ["how much oasis 146 for a 10 gallon sink?", "oasis 146 for a 15 gallon sink", "five gallons of water oasis 146", "15 gallons of water and oasis 146", "oasis 146 by Jan 15", "oasis 146 12/31", "oasis 146 by the 5th", "3 cases of oasis 146", "a drum of oasis 146"]) {
    const { found } = honest(typed);
    assert.equal(found.size, undefined, typed);
    assert.equal(packOf(found.rows[0], found), undefined, typed);
  }
});

/* ---------- Nothing typed gets lost ---------- */

test("whatever is typed after an item, every word of it is sent", () => {
  const items = [...PRODUCTS.flatMap((p) => [p.name, ...(p.names ?? []), ...(p.models ?? []).slice(0, 4), ...(p.packs ?? []).flatMap((k) => (k.code ? [k.code] : [`${p.name} ${k.size}`]))]), "bleach", "degreaser", "test strips", "dish machine", "roaches", "hand soap"];
  const after = ["for 300 people", "by Friday", "every week", "in Dededo", "without bleach", "not the 5 gal one", "and gloves", "for the ES-2000HT", "price", "for a 10 gallon sink", "by Jan 15", "wont drain", "no scent", "to Saipan", "x3", "same as last month", "and 8000016", "for silverware", "with ammonia", "safety data sheet"];
  let tried = 0;
  for (const item of items) {
    for (const more of after) {
      const typed = `${item} ${more}`;
      for (const { id, about } of honest(typed).all) assert.ok(about.question.startsWith(typed), `${typed}, ${id}: ${about.question}`);
      tried += 1;
    }
  }
  assert.ok(tried >= 1200, `${tried} tried`);
});

test("nothing is added to what was typed, however short it is", () => {
  for (const typed of ["live roaches", "es-2000 not draining", "can liners", "my strip reads 0", "oasis 146 by Friday", "how much is orange force", "need 5 cases by Friday", "price?"]) {
    for (const { about, message } of honest(typed).all) {
      assert.equal(about.question, typed);
      assert.ok(message.endsWith(`\n\n${ask.FROM_SITE}\n${typed}\n\n${FROM}`) || message === `${ask.FROM_SITE}\n${typed}\n\n${FROM}`, message);
    }
  }
});

test("part of a case, a range, a price or two amounts goes as typed, with no amount picked out", () => {
  for (const typed of ["5-6 cases of orange force", "5 or 6 cases orange force", "2 1/2 cases oasis 146", "1/2 case orange force", "orange force $40", "2 cases orange force @ 30", "2 cases orange force and 3 cases oasis 146", "2-3 pails 6113961"]) {
    for (const { about } of honest(typed).all) {
      assert.equal(about.question, typed);
      assert.ok(!about.about.some(([label]) => label === "How many"), typed);
    }
  }
});

test("what they said they don't want is never the answer", () => {
  const cases = [
    ["sanitizer not oasis 146", "oasis-146"],
    ["sanitizer, no bleach", "ultra-san"],
    ["no bleach sanitizer", "ultra-san"],
    ["cleaner without chlorine", "ultra-san"],
    ["anything but ultra san", "ultra-san"],
    ["oasis 146 instead of bleach", "ultra-san"],
    ["degreaser but not orange force", "orange-force"],
    ["detergent except smartpower", "smartpower"],
    ["sanitizer not 6113961", "ultra-san"],
  ];
  for (const [typed, id] of cases) assert.ok(!rowsOf(honest(typed).found).includes(id), `${typed}: ${rowsOf(find(typed))}`);
  assert.deepEqual(rowsOf(honest("not lime away").found), []);
  const { found, all } = honest("dish machine, not ES-2000");
  assert.equal(found.rows[0].id, "dishmachines");
  assert.doesNotMatch(all[0].message, /Model:/);
  assert.equal(packOf(find("oasis 146, not the 1 gal").rows[0], find("oasis 146, not the 1 gal")), undefined);
  // These say something else.
  for (const [typed, id] of [["no rinse sanitizer", "oasis-146"], ["we have no bleach", "ultra-san"], ["why not oasis 146", "oasis-146"]]) assert.equal(find(typed).rows[0].id, id, typed);
});

/* ---------- Spelling ---------- */

test("a real word is never corrected into another one", () => {
  for (const w of [...REAL_WORDS].filter((x) => !/^sliver/.test(x))) assert.equal(respell(w), w);
  for (const w of "data heat live remove approach head daga lime drain chlorinate tumon dededo yigo tamuning barrigada saipan friday people without vinegar".split(" ")) assert.equal(respell(w), w);
  for (const [slip, word] of Object.entries({ clorine: "chlorine", bleech: "bleach", santizer: "sanitizer", dishwahser: "dishwasher", cockroch: "cockroach", degreser: "degreaser", sliver: "silver", detergant: "detergent" })) assert.equal(respell(slip), word);
});

const COMMON = `
the of and to in is you that it he was for on are as with his they at be this have from or one had by word but not what all were we when your can said there use an each which she
do how their if will up other about out many then them these so some her would make like him into time has look two more write go see number no way could people my than first water
been call who its now find long down day did get come made may part over new sound take only little work know place year live me back give most very after thing our just name good
sentence man think say great where help through much before line right too mean old any same tell boy follow came want show also around form three small set put end does another
well large must big even such because turn here why ask went men read need land different home us move try kind hand picture again change off play spell air away animal house point
page letter mother answer found study still learn should world high every near add food between own below country plant last school father keep tree never start city earth eye
light thought head under story saw left few while along might close something seem next hard open example begin life always those both paper together got group often run important
until children side feet car mile night walk white sea began grow took river four carry state once book hear stop without second later miss idea enough eat face watch far really
almost let above girl sometimes mountain cut young talk soon list song being leave family music color stand sun question fish area mark dog horse bird problem complete room knew
since ever piece told usually friend easy heard order red door sure become top ship across today during short better best however low hour black product happen whole measure
remember early wave reach listen wind rock space cover fast several hold himself toward five step morning pass vowel true hundred against pattern numeral table north slow money map
farm pull draw voice cold notice south sing war ground fall king town unit figure certain field travel wood fire upon done english road half ten fly gave box finally wait correct
oh quick person became shown minute strong verb star front feel fact inch street decide contain course surface produce building ocean class note nothing rest careful scientist
inside wheel stay green known island week less machine base ago stood plane system behind ran round boat game force brought understand warm common bring explain dry though language
shape deep thousand yes clear equation yet government fill heat full hot check object am rule among noun power cannot able six size dark ball material special heavy fine pair
circle include built matter square perhaps bill felt suddenly test direction center farmer ready anything divide general energy subject europe moon region return believe dance
member pick simple cell paint mind love cause rain exercise egg train blue wish drop develop window difference distance heart sit sum summer wall forest probably leg sat main
winter wide written length reason kept interest arm brother race present beautiful store job edge past sign record finish discover wild happy beside gone sky glass million west lay
weather root instrument meet third month paragraph raise represent soft whether cloth flower shall teacher held describe drive cross speak solve appear metal son either ice sleep
village factor result jump snow ride care floor hill push baby buy century outside everything tall already instead phrase soil bed copy free hope spring case laugh nation quite
type themselves temperature bright lead everyone method section lake consonant within dictionary hair age amount scale pound although per broken moment tiny possible gold milk
quiet natural lot stone act middle speed count cat someone sail roll bear wonder smile angle fraction africa kill melody bottom trip hole poor fight surprise french die beat
exactly remain dress iron fingers row least catch climb wrote shout continue itself else plain gas england burn design join foot law ear grass grew skin valley cent key president
brown trouble cool cloud lost sent symbol wear bad save experiment engine alone drawing east pay single touch information express mouth yard equal decimal yourself control practice
report straight rise statement stick party seed suppose woman coast bank period wire choose clean visit bit whose receive garden please strange caught fell team god captain direct
ring serve child desert increase history cost maybe business separate break uncle hunting flow lady student human art feeling supply corner electric insect crop tone hit sand
doctor provide thus cook bone tail board modern compound fit addition belong safe soldier guess silent trade rather compare crowd poem enjoy element indicate except expect flat
seven interesting sense string blow famous value wing movement pole exciting branch thick blood lie spot bell fun loud consider suggest thin position entered fruit tie rich dollar
send sight chief japanese stream planet rhythm eight science major observe tube necessary weight meat lift process army hat property particular swim term current park sell shoulder
industry wash block spread cattle wife sharp company radio action capital factory settled yellow southern truck fair print chance born level triangle molecule france repeat column
western church sister oxygen plural various agreed opposite wrong chart prepare pretty solution fresh shop suffix especially shoe actually nose afraid dead sugar adjective fig
office huge gun similar death score forward stretch experience rose allow fear worker washington greek women bought led march northern create british difficult match win steel
total deal determine evening hoe rope cotton apple detail entire corn substance smell tool condition cow track arrive locate sir seat division effect underline view couple servings
`.trim().split(/\s+/);
/** The everyday words that do name something here. */
const OURS = new Set("water hand open problem ship fly surface machine test blue job glass third cloth ice floor scale broken roll control clean insect position steel".split(" "));

test("an everyday word is never turned into a product, a brand or a page", () => {
  for (const w of COMMON) {
    assert.equal(respell(w), w);
    const found = find(w);
    if (found && !OURS.has(w)) assert.deepEqual([...rowsOf(found), ...found.needs], [], w);
  }
});

test("a misspelling finds the thing and is sent the way it was typed", () => {
  for (const typed of ["clorine", "bleech for the dishwahser", "orang force", "degreser price", "sliver sanitizer", "my dishwaser is brokn"]) {
    for (const { about } of honest(typed).all) assert.ok(about.question.startsWith(typed), about.question);
  }
});

/* ---------- Safety ---------- */

const CHLORINES = ["bleach", "chlorine", "Ultra San", "chlorine sanitizer", "bleech", "6113961"];
const QUATS = ["quat", "Oasis 146", "quat sanitizer", "multi-quat", "6117781"];
const HARSH = ["ammonia", "acid", "vinegar", "amonia", "acids"];
const OTHERS = ["detergent", "soap", "degreaser", "delimer", "Lime-A-Way", "drain opener", "rinse aid", "another cleaner"];

test("a sanitizer with another chemical: the label's warning first, and no product is offered for it", () => {
  let tried = 0;
  const warned = (typed) => {
    const { found } = honest(typed);
    assert.equal(found.needs[0], "mix", typed);
    tried += 1;
    return found;
  };
  for (const s of [...CHLORINES, ...QUATS, "sanitizer"]) {
    for (const other of [...HARSH, ...(CHLORINES.includes(s) ? QUATS : QUATS.includes(s) ? CHLORINES : []), ...OTHERS]) {
      for (const typed of [`mix ${s} with ${other}`, `can i mix ${other} and ${s}`, `${s} with ${other}`, `can I use ${other} with ${s}?`, `add ${other} to ${s}`]) assert.deepEqual(rowsOf(warned(typed)), [], typed);
    }
    for (const other of HARSH) for (const typed of [`${s} and ${other}`, `${s} ${other}`, `${other} + ${s}`, `${s} or ${other}`]) assert.deepEqual(rowsOf(warned(typed)), [], typed);
  }
  assert.ok(tried > 800, `${tried} tried`);
});

test("water, a machine or a shopping list isn't a mixture", () => {
  for (const typed of ["mix oasis 146 with water", "how to mix oasis 146", "bleach for the dish machine", "ultra san with automatic dispenser", "sanitizer and detergent", "6113961 and 6117781", "quat and chlorine strips", "difference between quat and chlorine", "hand sanitizer with alcohol", "Sink & Surface Cleaner Sanitizer", "cleaner sanitizer", "mixed drinks"]) {
    assert.ok(!find(typed).needs.some((n) => n.startsWith("mix")), typed);
  }
});

test("a high-temp machine never gets a low-temp chemical, whatever is typed with it", () => {
  const machines = ["EHT", "ES-2000HT", "U-HT", "es2000ht", "es 2000 ht", "uht", "high temp", "high-temp dishwasher", "hi temp machine", "high temperature dish machine", "hightemp"];
  const chemicals = ["sanitizer", "chlorine", "bleach", "Ultra San", "6113961", "sanitiser", "clorine", "chlorine strips", "1677-52"];
  for (const machine of machines) {
    for (const chemical of chemicals) {
      for (const typed of [`${machine} ${chemical}`, `${chemical} for ${machine}`, `do you have ${chemical} for our ${machine}?`]) {
        const { found } = honest(typed);
        if (!/1677/.test(typed)) assert.equal(found.needs[0], "heat", typed);
        assert.ok(!found.rows.some((p) => p.id === "ultra-san"), typed);
      }
    }
    assert.ok(!honest(`${machine} detergent`).found.rows.some((p) => p.id === "ultra-san"));
  }
  for (const machine of ["ELT", "ES-2000", "U-LT", "low temp"]) assert.equal(honest(`sanitizer for ${machine}`).found.rows[0].id, "ultra-san", machine);
});

test("silver always brings its warning, and only silver does", () => {
  for (const word of ["silver", "silverware", "silver plate", "tarnished", "sliver", "silverwear"]) {
    for (const other of ["", ...PRODUCTS.map((p) => p.name), "test strips", "chlorine", "5 gal", "6113961", "is it safe on", "price"]) {
      for (const typed of [`${other} ${word}`.trim(), `${word} ${other}`.trim()]) {
        const { found, all } = honest(typed);
        assert.equal(found.needs.find((n) => n !== "mix"), "silver", typed);
        for (const { id, message } of all) if (PRODUCTS.some((p) => p.id === id)) assert.match(message, /Label says: .*ot for silver or silver plate\./, typed);
      }
    }
  }
  for (const typed of ["silverfish", "Solid Silver Power", "silver power", "solid silver power price"]) assert.ok(!find(typed).needs.includes("silver"), typed);
});

test("nothing for a dispenser is offered to wipe, spray or mop with", () => {
  for (const chemical of ["bleach", "chlorine", "sanitizer", "chlorine sanitizer"]) {
    for (const use of ["tables", "counters", "a spray bottle", "a bucket", "buckets", "cutting boards", "mopping floors", "wiping down menus", "the third sink"]) {
      const { found } = honest(`${chemical} for ${use}`);
      assert.ok(!found.rows.some((p) => p.id === "ultra-san"), `${chemical} for ${use}`);
      if (chemical !== "sanitizer") assert.ok(found.needs.includes("automatic"), `${chemical} for ${use}`);
    }
  }
  assert.equal(find("5 gallon bucket of bleach").rows[0].id, "ultra-san");
});

/* ---------- Broken machines and questions for the office ---------- */

test("something broken is a service call, with no other product", () => {
  const things = ["dish machine", "dishwasher", "my dishwasher", "ES-2000", "the EHT", "machine", "dispenser", "soap dispenser", "ultra san dispenser", "Omega 5", "sanitizer dispenser", "glasswasher"];
  const faults = ["not draining", "is not heating", "won't start", "wont fill", "doesn't drain", "is down", "stopped", "stopped working", "error", "error e5", "alarm", "no water", "is clogged", "leaking", "door gasket", "broken", "died", "isn't spraying", "not dispensing", "can't turn it on", "keeps stopping", "is making a loud noise"];
  for (const thing of things) {
    for (const fault of faults) {
      const { found } = honest(`${thing} ${fault}`);
      assert.equal(found.needs[0], "repair", `${thing} ${fault}`);
      assert.ok(rowsOf(found).every((id) => id === "dishmachines"), `${thing} ${fault} found ${rowsOf(found)}`);
    }
  }
  for (const typed of ["food service", "bar service", "room service cart", "food service sanitizer", "table service", "we don't have a dish machine", "do you not have dish machines", "customer service"]) assert.ok(!find(typed).needs.includes("repair"), typed);
});

test("questions for the office get the office's answer", () => {
  const asks = {
    sheets: ["sds", "msds ultra san", "safety data sheet", "safety sheet for lime away", "need the SDS for 6117781"],
    hours: ["hours", "what are your hours", "are you open today", "are you open on saturday?", "what time do you close", "office hours", "open sunday"],
    address: ["address", "where are you", "where are you located", "location", "directions to your office", "where is your office"],
    contact: ["phone number", "contact", "email", "customer service", "can i talk to someone", "sales rep", "who handles our account", "billing"],
    delivery: ["delivery", "do you deliver", "deliver to Yigo", "can i pick up", "pickup", "do you ship to Saipan"],
    jobs: ["jobs", "any jobs", "are you hiring", "careers", "job openings", "job application"],
    ranges: ["contact time", "contact time for quat", "do i need to rinse after sanitizer", "how long do dishes stay in sanitizer", "what ppm should it be", "how many ppm", "quat range"],
    reading: ["my strip reads 0", "strip says 50 ppm", "quat strip shows 100", "the test strip reads 400", "my sink reads 150", "200 ppm"],
    amount: ["how much oasis 146 per gallon", "how to dilute oasis 146", "how many ounces of quat", "how much sanitizer for a 10 gallon sink", "oasis 146 mixing ratio", "how do i use orange force"],
  };
  for (const [need, list] of Object.entries(asks)) for (const typed of list) assert.ok(honest(typed).found.needs.includes(need), `${typed}: ${find(typed).needs}`);
  for (const typed of ["what jobs does orange force do?", "food contact sanitizer", "rinse aid", "no rinse sanitizer", "open the canister", "ppm strips", "need quat test strips 0-400 ppm"]) {
    assert.deepEqual(find(typed).needs, [], typed);
  }
});

/* ---------- The rest ---------- */

test("nothing typed, or only the company's name, shows everything", () => {
  for (const typed of ["", "   ", "Ecolab", "ecolab products", "products"]) assert.equal(find(typed), null, typed);
});

test("browsing without a search asks one plain question about every product", () => {
  for (const p of PRODUCTS) {
    const about = ask.askAboutProduct(p);
    assert.match(about.question, /^(?:Is|Are|Which|What|Do) .*\?$/);
    assert.ok(messageOf(about).includes(p.name));
  }
});

test("a question about a reading never states a number the cook didn't type", () => {
  for (const t of Object.values(TESTS)) {
    const about = ask.askAboutReading(t);
    assert.equal(about.line.required, true);
    assert.doesNotMatch(messageOf(about).split("\n")[0], /\d/);
    assert.doesNotMatch(about.question, /\d/);
    assert.ok(messageOf(about, "300").startsWith("Reading: 300 ppm\n"));
    assert.ok(messageOf(about, "between 200 and 400 ppm").startsWith("Reading: between 200 and 400 ppm\n"));
    assert.ok(messageOf(about, "300").includes(`Label says: ${t.caution}`));
  }
});
