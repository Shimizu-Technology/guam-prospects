// The product search: what it finds, what it says first, and that the buyer's words are the question.
// Run: npm run test:ecolab
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PADS, PRODUCTS, SHARED_CODE, TESTS, printedToo } from "./data.ts";
import { find } from "./find.ts";
import * as questions from "./questions.ts";
import { REAL_WORDS } from "./real-words.ts";
import * as search from "./search.ts";
import { ACCIDENTS, CHATTY, EVERYDAY, HURT, MAY_BE, NOES, NOT_ACCIDENTS, ORDERS, ORDINARY, PLACES, TURNED_DOWN } from "./searches.mjs";
import { couldBe, couldBeAnything, danger } from "./safety.ts";
import { respell } from "./spelling.ts";

const ask = { ...questions, ...search };
const rowsOf = (found) => [found.shared && "shared", found.strips && "strips", ...found.rows.map((p) => p.id)].filter(Boolean);
const codesOf = (p) => (p.packs ?? []).filter((k) => k.code && k.code !== SHARED_CODE.code).map((k) => k.code);

/**
 * Everything the page can open for what was typed. The question is always what was typed, to the letter,
 * and a plain one is offered beside it. No pack, size, amount or date is worked out from the words.
 */
function honest(typed) {
  const found = find(typed);
  assert.ok(found, `"${typed}" should not show everything`);
  const sheets = [...found.rows.map((p) => [p.id, ask.askAboutProduct(p, typed)]), ["strips", ask.askAboutStrips(typed)], ["own words", ask.askAnything(typed)]];
  for (const [id, about] of sheets) {
    assert.equal(about.question, typed, `${typed}, ${id}`);
    assert.match(about.suggest, /^(?:Is|Are|Which|What|Do|Can) .*\?$/, typed);
    const labels = about.about.map(([label]) => label);
    for (const label of labels) assert.ok(["Product", "Program", "About"].includes(label), `${typed}, ${id}: ${label}`);
  }
  assert.deepEqual(ask.askAnything(typed).about, [], "the whole request goes with no item");
  return found;
}

/* ---------- What people type: the words, what is said first, and what is listed ---------- */

const TYPED = `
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
hotel | - | aquanomic, biocare, pest-elimination
hotel laundry | - | aquanomic, biocare, stainblaster
dish soap | - | hand-dishwashing
towels | - | blue-towel
towel | - | blue-towel
dish machine | - | dishmachines, ultra-san, smartpower, solid-power-xl, solid-brilliance
dishwasher | - | dishmachines, ultra-san, smartpower, solid-power-xl, solid-brilliance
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
detergent | - | smartpower, solid-power-xl, hand-dishwashing, bar-glass, aquanomic, biocare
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
laundry detergent | - | aquanomic, biocare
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
rinse aid | - | smartpower, solid-brilliance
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
dishwahser | - | dishmachines, ultra-san, smartpower, solid-power-xl, solid-brilliance
loundry | - | aquanomic, biocare, stainblaster
stianless | - | stainless
cokroach | - | pest-elimination
92972 | - | bar-mat
glass washer | - | dishmachines
lime away | - | hand-dishwashing
kitchen degreaser | - | orange-force
bathroom soap | - | hand-care
sanitizer for cutting boards | - | sink-surface
bar sink sanitizer | - | oasis-146
rinse agent | - | smartpower, solid-brilliance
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
stainless steel sink cleaner | - | stainless, sink-surface
coffee stains | - | stainblaster
alcohol gel | - | hand-care
sanitizing solution | - | ultra-san, oasis-146, sink-surface
dish pit soap | - | hand-dishwashing
rat poison | - | pest-elimination
used dishwasher | - | dishmachines, ultra-san, smartpower, solid-power-xl, solid-brilliance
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
sanitizer 2.5 gallon | - | oasis-146, sink-surface, ultra-san
smartpower tsc | - | dishmachines
sanitizer test papers | - | strips
countertop spray | - | sink-surface
delime | - | hand-dishwashing
filter cartridge | - | filtration
omega | - | dishmachines
6102047 canisters | - | dry-wipe
is ultra san safe on silver | silver | hand-dishwashing
can i use ultra san on silver | silver | hand-dishwashing
can i use ultra san on silverware | silver | hand-dishwashing
Can I use Ultra San on silver plate? | silver | hand-dishwashing
ultra san silver | silver | hand-dishwashing
silverware soaking | silver | hand-dishwashing
silverware presoak | silver | hand-dishwashing
tarnished silver | silver | hand-dishwashing
solid silver power | - | hand-dishwashing
what sanitizer goes in a low temp dishwasher | - | ultra-san
need chlorine for our low temp machine | - | ultra-san
we ran out of sanitizer | - | ultra-san, oasis-146, sink-surface, smartpower, hand-care
soap for the dishwasher | - | smartpower, solid-power-xl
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
uht | - | dishmachines
dishwaser | - | dishmachines, ultra-san, smartpower, solid-power-xl, solid-brilliance
cockroch | - | pest-elimination
6x64 oz | - | oasis-146, bar-glass
6x64 | - | oasis-146
2 x 64 oz | - | oasis-146, bar-glass
2x64 oz | - | oasis-146, bar-glass
Ultra San 15 gal | - | ultra-san
12 rolls of 56 wipes | - | dry-wipe
12 rolls | - | dry-wipe
56 wipes | - | dry-wipe, blue-towel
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
looking for laundry detergent for our hotel | - | aquanomic, biocare
can i get 4 x 1 gal of oasis 146 | - | oasis-146
what cleaner is safe on cutting boards | - | sink-surface
how do i get sunscreen stains out of hotel towels | - | stainblaster, aquanomic, biocare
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
need a 5 gallon sanitizer | - | ultra-san, oasis-146, sink-surface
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
aqunomic | - | aquanomic, biocare
stainblster | - | stainblaster
smartpwer | - | smartpower
ultrasna | - | ultra-san
dispnser | - | hand-care
exterminater | - | pest-elimination
pantastc | - | hand-dishwashing
6102047 sink | - | sink-surface, oasis-146
2 - 64 oz | - | oasis-146, bar-glass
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
hotel linens smell bad | - | aquanomic, biocare
greasy hood vents | - | orange-force
sanitizer for wiping tables | - | oasis-146, sink-surface
can i lease a conveyor dishwasher | - | dishmachines
undercounter machine for a small cafe | - | dishmachines
quaternary test strips | - | strips, oasis-146
strips for chlorine | - | strips
training for new dishwashers | - | dishmachines
my staff needs dish training | - | dishmachines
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
oasis 2.5 | - | oasis-146
sink and surface 2 liter | - | sink-surface
2L | - | sink-surface
ultra san 5 gallon bucket | - | ultra-san
ultra san 1 gallon | - | ultra-san
aquanomic 2.0 | - | aquanomic
biocare laundry | - | biocare
stain blaster | - | stainblaster
makeup stains on sheets | - | stainblaster
lime scale in dishwasher | - | hand-dishwashing
limescale | - | hand-dishwashing
delimer for es-2000 | - | hand-dishwashing
rinse additve | - | smartpower, solid-brilliance
solid brillance | - | solid-brilliance
detergant | - | smartpower, solid-power-xl, hand-dishwashing, bar-glass, aquanomic, biocare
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
how much sanitizer do i use | amount | ultra-san, oasis-146, sink-surface
do you have anything for grease on the stove | - | orange-force
i need soap for the bathroom dispensers | - | hand-care
our glasses smell like lipstick | - | bar-glass
roach bait | - | pest-elimination
steak house needs dish machine | - | dishmachines
wet wipe towels 150 pack | - | blue-towel
sanitizer for the bar sink please | - | oasis-146
what kills listeria | - | none
restroom supplies for hotel | - | restrooms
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
Aquanomic liquid | - | aquanomic, biocare
pink stains in the toilet | - | stainblaster
water spots on glasses | - | bar-glass
descale the coffee maker | - | hand-dishwashing
ultrasan 5g | - | ultra-san
sink sanitizer 64oz | - | oasis-146, sink-surface
hand soap for kitchen staff | - | hand-care
moths | - | none
dispenser for hand soap broken | repair | none
do you have parts for es-2000 | parts | dishmachines
quat ppm chart | ranges | none
sanitizer log sheet | ranges | ultra-san, oasis-146, sink-surface
swimming pool | - | none
machine leaking under the sink | repair | none
soft serve machine cleaner | - | sink-surface
beer glass cleaner | - | bar-glass
deodorizer | - | none
bed bug spray hotel | - | pest-elimination
floor mats | - | floor-care, bar-mat
chafing fuel | - | none
degreaser spray bottle 32 oz | - | orange-force
our glasses come out of the bar washer with spots | - | bar-glass
something to get burnt grease off the flat top | - | orange-force
flies in the bar drain | - | pest-elimination
we ran out of sanitizer for the dishwasher can you bring some today | - | ultra-san
rats behind the walk in | - | pest-elimination
the lady who fills our dispensers hasnt come this month | - | none
chemical for the 3 comp sink | - | oasis-146
pot and pan soap 5 gal | - | hand-dishwashing
the dish machine smells like rotten eggs | - | dishmachines
does oasis 146 leave a smell on the glasses | - | oasis-146, bar-glass
Is the ultra san safe for aluminum trays | - | ultra-san
white film on plates | - | none
floor is slippery in the kitchen need something for it | - | floor-care
Need 2 cs 6117781 delivered to Agat by Wed | delivery | oasis-146
do u guys sell chafing fuel | - | none
i spilled bleach and ammonia on the floor what do i do | hurt | none
mixing toilet cleaner with bleach ok? | mix | none
bleach smell too strong in the dish room | - | none
can i soak silver forks in sanitizer | silver | hand-dishwashing
quat for wiping tables | - | oasis-146
sanitizer for ice machine | - | sink-surface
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
sunday emergency number | emergency | none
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
sanitizing wipes for menus | - | oasis-146, sink-surface, dry-wipe
bed bugs in room 214 | - | pest-elimination
geckos | - | none
laundry detergent for hotel towels | - | aquanomic, biocare
bleach for white sheets | - | ultra-san
lobby air freshener | - | none
marble floor polish | - | floor-care
coffee stains on carpet | - | stainblaster
descale the dishwasher | - | hand-dishwashing
lime away or delimer same thing? | - | hand-dishwashing
dishwashr soap gal jug | - | smartpower, solid-power-xl
how much is it to rent a dishwasher | - | dishmachines
replacement hose for ES 4000 | repair | dishmachines
rinse water isnt hot enough on the EHT | repair | dishmachines
we smell chlorine really strong by the machine | hurt | none
what do i do if i mixed quat and bleach by accident | hurt | none
sanitizer for the salad bar sneeze guard | - | oasis-146, sink-surface
ants by the sugar | - | pest-elimination
something for greasy exhaust hood | - | orange-force
price list please | - | none
how many ppm for wiping cloths bucket | ranges | none
cloudy wine glasses | - | bar-glass
chlorine strips expired can i still use | - | strips
my soap dispenser battery died | repair | none
do you take credit card | contact | none
need tech to look at dishwasher | repair | dishmachines
the sanitizer jug is empty what do i order | - | ultra-san, oasis-146, sink-surface
is oasis 146 okay on wood cutting board | - | oasis-146, sink-surface
do you supply hotels | - | aquanomic, biocare, pest-elimination
floor degreaser for behind the fryer | - | floor-care, orange-force
6117718 still available? | - | oasis-146
how much for the 15 gallon oasis | - | oasis-146
hot water machine vs chemical machine which is better | - | dishmachines, smartpower, solid-power-xl, solid-brilliance, aquanomic, biocare
hand sanitizer refill 6 pack | - | hand-care
stains on uniforms | - | stainblaster
do you train new dishwashers | - | dishmachines
u-lt sanitizer hose | repair | dishmachines
we need the paper that checks bleach | - | strips
termites in the storeroom door | - | pest-elimination
can vinegar replace lime away | - | none
rush order 4 cases ultra san tomorrow morning | - | ultra-san
restaurant opening in november what do we need | - | none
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
how many ounces of bleach in the sink | sink amount | oasis-146
contact time oasis 146 | ranges | oasis-146
do i rinse after quat | ranges | oasis-146
my strip reads 0 | reading | none
wipe down tables sanitizer | - | dry-wipe, oasis-146, sink-surface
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
ultra san dispenser broken | repair | ultra-san
live roaches | - | pest-elimination
best approach for pests | - | pest-elimination
hood degreaser | - | orange-force
oven degreaser | - | orange-force
hood/oven degreaser | - | orange-force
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
what is the dose for sink and surface? | amount | sink-surface
tarnished forks | silver | hand-dishwashing
can I use Ultra San on silver? | silver | hand-dishwashing
6113961 silver | silver | hand-dishwashing
silverwear | silver | hand-dishwashing
sterling silver | silver | hand-dishwashing
espresso machine | - | none
fryer cleaner | - | none
sanitizer wipes | - | oasis-146, sink-surface, dry-wipe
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
bleach in a spray bottle | counter | oasis-146, sink-surface
bleach for counters | counter | oasis-146, sink-surface
bleach for buckets | counter | oasis-146, sink-surface
need oasis 146 1 gal | - | oasis-146
Oasis 146 64 oz | - | oasis-146
2.5 gal orange force and stainless spray | - | orange-force, stainless
hand soap, floor cleaner and oasis 146 | - | hand-care, floor-care, oasis-146
I need a quote for hand soap, floor cleaner and oasis 146 for my cafe in tamuning | - | hand-care, floor-care, oasis-146
Please send only Solid Brilliance | - | solid-brilliance
I just want Solid Power XL. | - | solid-power-xl
Do you have BioCare only? | - | biocare
4 cases of oasis 146 and 2 pails ultra san delivered to tumon by friday | delivery | oasis-146, ultra-san
hand soap and oasis 146 for my cafe | - | hand-care, oasis-146
quat test strips and hand soap | - | strips, hand-care
ultra san, oasis 146 | - | ultra-san, oasis-146
mixed bleach and vinegar | hurt | none
just mixed bleach and ammonia | hurt | none
mixed ultra san and lime a way | hurt | none
breathing fumes from sanitizer | hurt | none
mixed chemicals in mop bucket | hurt | none
can i mix bleach with quat | mix | none
6113961 on a countertop | counter | ultra-san, oasis-146, sink-surface
can I use ultra san on tables | counter | ultra-san, oasis-146, sink-surface
ultra san in a mop bucket | counter | ultra-san, oasis-146, sink-surface
pool towels have sunscreen stains | - | stainblaster, aquanomic, biocare
sunblock on the hotel towels | - | stainblaster, aquanomic, biocare
bar matts | - | bar-mat
degreezer for fryer area | - | orange-force
white crust in dish washer | - | hand-dishwashing
Are the 3.5 x 12 strips sold by the dozen? | - | bar-mat
6117781 | - | oasis-146
oasis 146 | - | oasis-146
lime a way | - | hand-dishwashing
wipes canister 6102047 | - | dry-wipe
Reorder 6113961 and 6117781 | - | ultra-san, oasis-146
biocare | - | biocare
do you have hand soap | - | hand-care
solidpowerxl | - | solid-power-xl
our hotel sheets are coming out grey | - | aquanomic, biocare
baked on food on pots | - | hand-dishwashing
something for hard water rings in the toilet | - | hand-dishwashing
gnats around the bar taps | - | none
10 pails of 6113961 plus 6 cs 6102048 for the Dededo store | - | ultra-san, sink-surface
oasis 146 and lime-a-way please | - | oasis-146, hand-dishwashing
order: orange force 32oz, blue towels, bar glass detergent | - | orange-force, blue-towel, bar-glass
is there a sanitizer that wont hurt silverware | silver | hand-dishwashing
machine is beeping and wont drain | repair | none
tech needed at our tumon kitchen asap | repair | none
need mats for the speed rail | - | bar-mat
drain mats behind counter | - | bar-mat
stainless polish for the elevator doors | - | stainless
fingerprints on steel fridge | - | stainless
aquanomic biocare price | - | biocare
only want smartpower tsc | - | dishmachines
solid brilliance or something like it | - | solid-brilliance
sanitizer safe for baby bottles | - | none
who is your rep for saipan | contact | none
can someone come train my staff | - | dishmachines
how long before it expires the oasis 146 | - | oasis-146
foam hand sanitizer 4 pack | - | hand-care
i want bleach but not in 5 gal | - | ultra-san
quat not chlorine | - | oasis-146
anything without quat for counters | - | sink-surface
combining degreaser with bleach safe? | mix | none
someone mixed the pink and blue chemicals | hurt | none
staff coughing after cleaning with bleach | hurt | none
cooking fumes from the hood | - | none
mixed berries stain on tablecloth | - | stainblaster
soda tastes funny | - | filtration
water filter 6 pack | - | filtration
warewashing chemicals | - | smartpower
rack conveyor machine lease | - | dishmachines
is the es2000 high temp or low temp | - | dishmachines
sani for our UHT | heat | dishmachines
clorine test papers | - | strips
strips read zero | reading | none
what does 300 ppm mean | reading | none
do you rinse after bleach | ranges | ultra-san
pls send msds for stainblaster | sheets | stainblaster
are you open new years day | hours | none
driving directions | address | none
closed on liberation day? | hours | none
want to pick up 2 boxes gloves | delivery | none
hiring dishwashers? | jobs | none
eucalyptus towels | - | blue-towel
rat droppings in dry storage | - | pest-elimination
bedbugs | - | pest-elimination
fly light | - | pest-elimination
wasp nest | - | none
disposable wipes canister refil | - | dry-wipe
12 x 17 oz | - | stainless
2 x 2 L | - | sink-surface
61 17781 | - | oasis-146
6102O47 | - | none
floor stripper and mop heads | - | floor-care
hand soap refills and foam sanitizer for 12 bathrooms | - | hand-care
Pack: 5 gal | - | ultra-san
can i spray ultra san on tables | counter | ultra-san, oasis-146, sink-surface
i need 4 cases of oasis 146 and 2 pails ultra san delivered to tumon by friday | delivery | oasis-146, ultra-san
2 cases oasis 146 and 1 pail of ultra san | - | oasis-146, ultra-san
hand soap and oasis 146 for my cafe in tamuning | - | hand-care, oasis-146
ultra san and oasis 146 | - | ultra-san, oasis-146
price for ultra san, oasis 146 | - | ultra-san, oasis-146
degreezer | - | orange-force
oassis 146 2.5 galon | - | oasis-146
It isn't for tables, counters, spray bottles or buckets. | - | none
Formulated for use with automatic dispensing systems | - | ultra-san
We list Ultra San for low-temp dish machines. For tables and counters, ask about Oasis 146. | counter | ultra-san, oasis-146, sink-surface
beach towel | - | aquanomic, biocare
matts | - | bar-mat
white crust | - | hand-dishwashing
Can I use Ultra San on our prep tables? | counter | ultra-san, oasis-146, sink-surface
can i use 6113961 on a countertop | counter | ultra-san, oasis-146, sink-surface
Oragne Froce | - | orange-force
It isn't for tables, counters, spray bottles or buckets | - | none
6102047 is also printed for empty wipe canisters. Say which one you want. | - | dry-wipe
Pack: 4 × 1 gal (6117781) | - | oasis-146
Over 200 ppm | reading | none
Ask your manager or call before using those dishes | - | hand-dishwashing
100 ppm | reading | none
ULTRA  SAN | - | ultra-san
200–400 ppm | reading | none
500 ppm | reading | none
150 ppm | reading | none
200 ppm | reading | none
High-temp machines sanitize with heat, so this check isn't for them | heat | none
Don't use it on silver or silver plate | silver | none
we already mixed bleach and acid and it smells bad | hurt | none
accidentally mixed chlorine and ammonia coughing | hurt | none
I accidentally mixed ultra san and oasis | hurt | none
spilled chlorine and acid together | hurt | none
fumes | - | none
ultra san in a spray bottle for counters | counter | ultra-san, oasis-146, sink-surface
Ultra San™ is for automatic dispensing systems. It isn't for tables, counters, spray bottles or buckets. | counter | none
need sanitizer for 3 compartment sink | - | oasis-146
remove sunscreen stains from hotel towels | - | stainblaster
hard water scale and lime buildup in dish machine | - | hand-dishwashing
something for spotting on bar glasses | - | bar-glass
cockroach and ant control for restaurant | - | pest-elimination
spray sanitizer for prep tables | - | oasis-146
dry wipes bucket and refills | - | dry-wipe
touchless hand soap dispenser | - | hand-care
6113961 | - | ultra-san
6102194 | - | oasis-146
6102046 | - | sink-surface
92972082 | - | bar-mat
92972074 | - | bar-mat
6111-01-00 | - | blue-towel
61110100 | - | blue-towel
6117 | - | oasis-146
Ask about 6102047 | - | shared, sink-surface, dry-wipe
2.5 gal | - | oasis-146, sink-surface, orange-force
17 oz | - | stainless
15 gal | - | oasis-146
oasis 146 55 gallon drum | - | oasis-146
5 gal oasis 146 | - | oasis-146
ultra san 4x1 gal | - | ultra-san
oasis 146 2x64 oz | - | oasis-146
ultrasan | - | ultra-san
oassis 146 | - | oasis-146
sanatizer | - | ultra-san, oasis-146, sink-surface, smartpower, hand-care
diswasher | - | dishmachines, ultra-san, smartpower, solid-power-xl, solid-brilliance
roches | - | pest-elimination
sanitzer for 3 sink | - | oasis-146
limeaway | - | hand-dishwashing
floor wax stripper | - | floor-care
oasis | - | oasis-146, orange-force
1 gal | - | oasis-146, sink-surface
4 × 1 gal (6117781) | - | oasis-146
Is Oasis™ 146 Multi-Quat Sanitizer available on Guam, and what does it cost? | - | oasis-146
Ultra San™ | - | ultra-san
6117781 and 6113961 | - | oasis-146, ultra-san
Pack: 5 gal (6113961) | - | ultra-san
how much oasis 146 per gallon | amount | oasis-146
Orange Force (Oasis™ 137) | - | orange-force
Stainless Steel Cleaner and Polish | - | stainless
Floor care | - | floor-care
mop buckets | - | floor-care, oasis-146
FORMULATED FOR USE WITH (ECOLAB) AUTOMATIC DISPENSING SYSTEMS | - | ultra-san
Uses: For use in low temperature warewashing machines | - | dishmachines, ultra-san
Do not use on silver and silverplate | silver | none
4 × 1 gal | - | oasis-146, sink-surface
automatic | - | hand-care
Dish machines, sanitizers & laundry — Harmon | - | dishmachines, ultra-san, smartpower, solid-power-xl, solid-brilliance, oasis-146, sink-surface, hand-care, aquanomic, biocare, stainblaster
4x1 | - | oasis-146, sink-surface
4 x 1 | - | oasis-146, sink-surface
disinfectant | - | none
gloves | - | none
Purell | - | hand-care
oven cleaner | - | none
pool chlorine | - | none
clorox | - | ultra-san
ice machine | - | filtration
paper towels | - | blue-towel
bucket | - | oasis-146
glass cleaner | - | bar-glass
window cleaner | - | none
sanitizing wipes | - | oasis-146, sink-surface, dry-wipe
disinfecting wipes | - | dry-wipe
trash bags | - | none
hair nets | - | none
aprons | - | none
fryer oil | - | none
grill brick | - | none
sponges | - | none
air freshener | - | none
carpet cleaner | - | none
drain opener | - | none
coffee machine cleaner | - | none
thermometer | - | none
first aid kit | - | none
mosquitoes | - | none
masks | - | none
toilet paper | - | restrooms
washing machine | - | none
car wash soap | - | none
fire extinguisher | - | none
dish racks | - | dishmachines
drinking straws | - | none
Bar Keepers Friend | - | none
9999999 | - | none
Omega 6 | - | none
ES-3000 | - | none
ELT-500 | - | dishmachines
Oasis 299 | - | oasis-146
7 gal | - | none
1677-99 | - | none
bee | - | none
plates | - | none
pillowcases | - | aquanomic, biocare
toilet brush | - | restrooms
grout cleaner | - | none
hand towels | - | blue-towel
reverse osmosis | - | none
napkin dispenser | - | none
dishwasher salt | - | dishmachines
coffee filters | - | filtration
uniforms | - | none
broom | - | none
glass polish | - | bar-glass
quat tablets | - | oasis-146
rust stains | - | stainblaster
ice maker | - | none
bed sheets | - | aquanomic, biocare
microfiber cloth | - | none
hand dryer | - | none
water softener | - | none
spider | - | none
paper | - | none
hood | - | none
kit | - | none
wax | - | none
stripper | - | none
floor finish | - | floor-care
oven | - | none
grill | - | none
fryer | - | none
mold | - | none
pool | - | none
carpet | - | none
gecko | - | none
mosquito | - | none
iodine | - | none
peracetic | - | none
ammonia | - | none
dish rack | - | dishmachines
sanitizer tablets | - | ultra-san, oasis-146, sink-surface
hood cleaner | - | none
grease trap | - | orange-force
hand lotion | - | none
floor wax | - | floor-care
steel wool | - | none
wine glasses | - | bar-glass
beer line cleaner | - | none
napkins | - | none
grill cleaner | - | none
fryer boil out | - | none
drain cleaner | - | none
floor stripper | - | floor-care
windex | - | none
bleach for laundry | - | ultra-san
laundry bleach | - | aquanomic, biocare
ice machine cleaner | - | sink-surface
coffee urn cleaner | - | none
espresso descaler | - | hand-dishwashing
window spray | - | none
shampoo | - | none
body wash | - | none
bath towels | - | aquanomic, biocare
pool shock | - | none
dishwasher tabs | - | dishmachines
code 8000016 | - | none
rice cookers | - | none
ES-3000 dishwasher | - | dishmachines
% | - | none
((( | - | none
... | - | none
2 | - | none
2 Ultra San and 1 Lime-A-Way | - | ultra-san, hand-dishwashing
2 cases oasis 146 4x1 gal | - | oasis-146
2 ultra san, 5 lb eggs, milk | - | ultra-san
3 cases bleach and 2 cases toilet cleaner | - | ultra-san, restrooms
3 cases of ultra san | - | ultra-san
3 cases oxtail, 2 boxes gloves, 1 case ultra san; no substitutes! | - | ultra-san
3 cs 6117781, 2 ea 6113961, 1 cs 6100467 to Tumon by Friday, PO 4471 | - | oasis-146, ultra-san, stainless
<script>alert(1)</script> | - | none
??!🧽 | - | none
??? | - | none
Bleach with toilet cleaner | mix | none
Can I mix Ultra San and Oasis 146? | mix | none
Can I use Ultra San in the third sink | sink | ultra-san, oasis-146
Can I use Ultra San with Oasis 146 | mix | none
Can I use bleach with lime away | mix | none
Can I use sink & surface cleaner with bleach | mix | none
Can't breathe | hurt | none
Clorox | - | ultra-san
ES-4000 | - | dishmachines
Ecolab product | - | none
Foodprotect | - | pest-elimination
For water up to 500 ppm hardness | - | strips
Got ultra san in my eye | hurt | none
Harmon | - | none
I accidentally mixed bleach and Lime-A-Way | hurt | none
Lime-A-Way with Ultra San | mix | none
Oasis™ 146 (4×1 gal) — "test" & #1 / 100% ñ 🧼 | - | oasis-146
Ultra San & Sink & Surface Cleaner Sanitizer | - | ultra-san, sink-surface
Ultra San + Lime-A-Way | - | ultra-san, hand-dishwashing
Ultra San and Hand soap | - | ultra-san, hand-care
Ultra San and Liquid Bar Glass Detergent | - | ultra-san, bar-glass
Ultra San and Oasis 146 Multi-Quat Sanitizer | - | ultra-san, oasis-146
Ultra San and PanTastic | - | ultra-san, hand-dishwashing
Ultra San and Stainless Steel Cleaner and Polish | - | ultra-san, stainless
Ultra San and ammonia | mix | none
Ultra San on silver | silver | hand-dishwashing
Ultra San sanitizer | - | ultra-san
Ultra San with Lime-A-Way | mix | none
Ultra San, 2 cases, and vinegar | - | ultra-san
Ultra San™ is not for silver or silver plate. | silver | none
__proto__ | - | none
acid with ammonia | mix | none
ammonia with bleach safe? | mix | none
ant poisoning | - | pest-elimination
bleach + ammonia | mix | none
bleach + lime remover | - | ultra-san, hand-dishwashing
bleach after delimer | mix | none
bleach and acid | mix | none
bleach and soap | - | ultra-san, smartpower, hand-dishwashing, hand-care
bleach for tables | counter | oasis-146, sink-surface
bleach on floor | spill | none
bleach or ammonia | - | ultra-san
bleach splashed on my arm | hurt | none
bleach with vinegar | mix | none
bleach, degreaser, hand soap | - | ultra-san, orange-force, hand-care
bleach, toilet cleaner, gloves | - | ultra-san, restrooms
bleach, vinegar | mix | none
bleach-free cleaner | - | sink-surface, orange-force, stainless, dry-wipe, floor-care, restrooms
bleach-free sanitizer | - | oasis-146, sink-surface, hand-care
can I mix Sink & Surface and bleach | mix | none
can I pour bleach on Lime-A-Way | mix | none
can I use bleach and ammonia in the same bucket | mix | none
can i use bleach with vinegar | mix | none
chlorine in the final rinse | - | ultra-san
chlorine sanitizer | - | ultra-san
chlorine sanitizer for dish machine | - | ultra-san
chlorine test strips and quat test strips | - | strips
choking hazard poster | - | none
clean the sink with bleach | sink | oasis-146
cleaner sanitizer | - | sink-surface
constructor | - | none
counter | - | sink-surface
degreaser and floor cleaner | - | orange-force, floor-care
delimer and bleach | - | hand-dishwashing, ultra-san
detergent and quat sanitizer | - | smartpower, solid-power-xl, hand-dishwashing, bar-glass, aquanomic, biocare, oasis-146
detergent and sanitizer for the dish machine | - | smartpower, solid-power-xl, hand-dishwashing, bar-glass, aquanomic, biocare, ultra-san
dilution | amount | none
dish machine detergent and rinse aid | - | smartpower, solid-power-xl, solid-brilliance
es4000 | - | dishmachines
eye wash station | - | none
food protect | - | pest-elimination
got chemical on face | hurt | none
hand soap and sanitizer | - | hand-care, ultra-san, oasis-146, sink-surface, smartpower
hands free dispenser | - | hand-care
hard to breathe in dish room | hurt | none
he drank the degreaser | hurt | none
hello | - | none
hotel guest swallowed hand sanitizer | hurt | none
hotelprotect | - | pest-elimination
how much | amount | none
how much is it | - | none
how much is ultra san | - | ultra-san
hurt | - | none
is it ok to store bleach next to ammonia | mix | none
is it safe to use Ultra San and Lime-A-Way | mix | none
keep the bleach out, need sanitizer | - | oasis-146, sink-surface, hand-care
mix | - | none
mix bleach and Sink & Surface | mix | none
mix drinks for a party | - | none
mixed order | - | none
my eyes burn | hurt | none
need bleach and detergent | - | ultra-san, smartpower, solid-power-xl, hand-dishwashing, bar-glass, aquanomic, biocare
need bleach, toilet cleaner, gloves | - | ultra-san, restrooms
no bleach sanitizer | - | oasis-146, sink-surface, hand-care
no bleach, just oasis 146 | - | oasis-146
oasis 146 instead of bleach | - | oasis-146
oasis-146 | - | oasis-146
oven cleaner & bleach | - | ultra-san
oz per gallon | amount | none
pan tastic | - | hand-dishwashing
poison control | emergency | none
quat and bleach | - | oasis-146, ultra-san
quat sanitizer | - | oasis-146
rinse glasses with quat | - | bar-glass
sanitizer and soap | - | ultra-san, oasis-146, sink-surface, smartpower, hand-care, hand-dishwashing
sanitizer in food | - | ultra-san, oasis-146, sink-surface
sanitizer safe on skin | - | none
soap and sanitizer | - | smartpower, hand-dishwashing, hand-care, ultra-san, oasis-146, sink-surface
spilled bleach on floor | spill | none
staff got bleach in his eyes | hurt | none
sushi rice | - | none
swallowed sanitizer | hurt | none
the | - | none
toilet cleaner and bleach | - | restrooms, ultra-san
ultra san and oasis 146 before friday | - | ultra-san, oasis-146
ultra san for the third sink | sink | ultra-san, oasis-146
use delimer then bleach | mix | none
wash dishes with bleach | - | hand-dishwashing
water filter with quat strips | - | strips, filtration
what detergent and sanitizer do i use | - | smartpower, solid-power-xl, hand-dishwashing, bar-glass, aquanomic, biocare, ultra-san, oasis-146, sink-surface
wipes in the restroom | - | dry-wipe
ウルトラサン 2箱 | - | none
消毒液 | - | none
세제 있어요? | - | none
🧼🪳 | - | none
pots keep coming out greasy after soaking | - | hand-dishwashing, orange-force
yellow buildup inside the dishwasher | - | hand-dishwashing
something for baked on cheese pans | - | hand-dishwashing
fiesta order: 4 cs orange force, 2 cs blue towels, plates, cups | - | orange-force, blue-towel
fryer hood grease remover | - | orange-force
flat top grill cleaner | - | none
shine for the stainless fridge doors | - | stainless
fingerprints on elevator doors | - | stainless
beer glasses smell like soap | - | bar-glass
lipstick marks on wine glasses | - | bar-glass
drain mat for the bar top | - | bar-mat
ice tastes like chlorine | - | filtration, ultra-san
filter for the coffee machine water | - | filtration
pool towels turning grey | - | aquanomic, biocare
sunscreen stains on resort towels | - | stainblaster, blue-towel
chef coats have oil stains | - | stainblaster
cold water laundry detergent hotel | - | aquanomic, biocare
wall mounted soap dispenser employee sink | - | hand-care
antibacterial hand soap foam | - | hand-care
little ants by the sugar station | - | pest-elimination
termites in the storage room | - | pest-elimination
rat droppings behind dry goods | - | pest-elimination
fruit flies around the bar drain | - | pest-elimination
mop floor cleaner for tile | - | floor-care
urinal cakes and bowl cleaner | - | restrooms
undercounter dishwasher for a small cafe | - | dishmachines
rent a dish machine monthly | - | dishmachines
conveyor machine training for new crew | - | dishmachines
rinse aid that stops water spots | - | smartpower, solid-brilliance
solid detergent block for dishwasher | - | smartpower, solid-power-xl
quat tabs | - | oasis-146
no rinse sanitizer for cutting boards | - | oasis-146
sanitizer for soft serve machine | - | sink-surface
reorder 6100536 x2 and 6113961 x1 | - | oasis-146, ultra-san
can u send 1 pail ultrasan to Sinajana | delivery | ultra-san
do i rinse plates after oasis 146 | ranges | oasis-146
strip only shows 25 ppm | reading | none
quat strip came out dark green | reading | none
how many pumps of quat per sink | amount | oasis-146
what is the right ppm for dish machine | ranges | none
who fixes your dish machines | repair | dishmachines
dishwasher beeping and wont drain | repair | dishmachines
rinse arm fell off | repair | none
sds for orange force | sheets | orange-force
is the harmon office open on liberation day | hours | none
what number do i call after hours | contact | none
do you have a branch in dededo | address | none
summer job at ecolab guam | jobs | none
clorox and pine sol for the restroom | - | ultra-san, restrooms
windex plus bleach ok? | mix | none
bleach then lime a way in the same sink | mix | none
cook got degreaser in her eyes | hurt | none
strong chlorine smell making us cough | hurt | none
we mixed ammonia with bleach by accident | hurt | none
kid drank dish soap | hurt | none
ultra san on silver trays | silver | hand-dishwashing
bleach to wipe down menus | counter | oasis-146, sink-surface
can chlorine go in the 3rd compartment | sink | oasis-146
sanitizer for our high temp hobart | heat | dishmachines
sakura napkins and chopsticks | - | none
ultra san and rinse aid | - | ultra-san, smartpower, solid-brilliance
2 cases bleach, 1 case degreaser | - | ultra-san, orange-force
do you have both chlorine and quat | - | ultra-san, oasis-146
price for bleach and laundry detergent | - | ultra-san, aquanomic, biocare
bleach splashed on hand | hurt | none
cook splashed with bleach | hurt | none
hand burning from bleach | hurt | none
kid ate detergent | hurt | none
spilled ultra san on the floor how to clean | spill | none
bleach alternative | - | none
bleach substitute | - | none
alternative to bleach | - | none
substitute for ultra san | - | none
replacement for smartpower | - | none
Alternatives to Ultra San | - | none
nonchlorine sanitizer | - | oasis-146, sink-surface, hand-care
orange force doesnt work for us, what else | - | none
sanitizer, degreaser, hand soap | - | ultra-san, oasis-146, sink-surface, smartpower, hand-care, orange-force
4 oasis 2 orange force 1 stainless | - | oasis-146, orange-force, stainless
bleach and mop heads | - | ultra-san, floor-care
rinse aide | - | smartpower, solid-brilliance
klorox | - | ultra-san
clorax | - | ultra-san
sabon | - | smartpower, hand-dishwashing, hand-care
quat 100 ppm | reading | none
no lease just buy dish machine | - | dishmachines
got ultra san on skin | hurt | none
oasis on skin | hurt | none
Bleach splashed on my arm | hurt | none
sanitizer burned my hands | hurt | none
Bleach spilled on floor | spill | none
I need the emergency number | emergency | none
Mixed cleaners by accident | hurt | none
2 cases bleach, 1 case quat | - | ultra-san, oasis-146
Fume hood cleaner | - | none
low fume degreaser | - | orange-force
Oasis 146, no 15 gal | - | oasis-146
Oasis 146 except 6117781 | - | oasis-146
quatt | - | oasis-146
ES2000 | - | dishmachines
bleach splashed on skin | hurt | none
got bleach on hands | hurt | none
spilled bleach on leg | hurt | none
sanitizer got on skin | hurt | none
splashed on arm | hurt | none
got splashed with sanitizer | hurt | none
got quat on skin | hurt | none
oasis 146 splashed on my hand | hurt | none
spilled bleach on my leg | hurt | none
hand soap that wont burn my hands | - | hand-care
spray on my hands | - | none
sanitizer spray for my hands | - | hand-care
wont burn my skin | - | none
no fumes cleaner | - | none
mixed up my order of ultra san and oasis 146 | - | ultra-san, oasis-146
bleach spill on floor | spill | none
spilled ultra san | spill | none
how to clean up bleach spill | spill | none
bleach spill | spill | none
spilled oasis 146 | spill | none
86 bleach | - | none
86 the bleach | - | none
unscented hand soap | - | none
no scent hand soap | - | none
fragrance free hand soap | - | none
sunscreen stain | - | stainblaster
sunblock | - | stainblaster
lime-a-way | - | hand-dishwashing
3-compartment sink | - | oasis-146, hand-dishwashing
1677-198 | - | oasis-146
mix bleach and ammonia | mix | none
can I mix ultra san and lime a way | mix | none
sink & surface + clorox | - | sink-surface, ultra-san
quat and vinegar | - | oasis-146
acid and bleach | mix | none
2 cases ultra san and 1 case oasis 146 | - | ultra-san, oasis-146
sanitizer no bleach | - | oasis-146, sink-surface, hand-care
chlorine free sanitizer | - | oasis-146, sink-surface, hand-care
non-bleach sanitizer | - | oasis-146, sink-surface, hand-care
sanitizer without quat | - | ultra-san, sink-surface, smartpower, hand-care
no ammonia | - | none
no dye | - | none
no latex | - | none
no phosphate | - | none
no bleach and no quat | - | none
all sanitizers except ultra san | - | oasis-146, sink-surface, smartpower, hand-care
mixed pack of ultra san and oasis 146 | - | ultra-san, oasis-146
need a mix of bar towels and glass detergent | - | blue-towel, bar-glass
one case each mixed: bleach, quat, degreaser | - | ultra-san, oasis-146, orange-force
case of Oasis 146 and spill kit | - | oasis-146
spill cleanup towels and floor cleaner | - | blue-towel, floor-care
replace ultra san with oasis 146 | - | oasis-146
replace bleach with quat | - | oasis-146
replace orange force with stainless polish | - | stainless
prefer oasis over ultra san | - | oasis-146
combine my ultra san and lime away orders | - | ultra-san, hand-dishwashing
ultra san with detergent | - | ultra-san
sanitizer, the bleach smell is too strong | - | oasis-146, sink-surface, hand-care
Looking for pest control for roaches, rats, and ants — no poison near prep tables | - | pest-elimination
poison-free pest control | - | pest-elimination
sanitizer, no chlorine please | - | oasis-146, sink-surface, hand-care
non chlorine sanitzer | - | oasis-146, sink-surface, hand-care
anything but bleach for the dish machine | - | dishmachines, solid-power-xl, solid-brilliance
ultra san x0 oasis x2 | - | oasis-146, orange-force
3 cases blue towels, not 2 | - | blue-towel
not 2 but 3 cases of orange force | - | orange-force
interlocking bar mats, no strips | - | bar-mat
we already have orange force, need stainless polish | - | stainless
zep degreaser | - | orange-force
dawn dish soap | - | hand-dishwashing
purell hand sanitizer | - | hand-care
gojo hand soap | - | hand-care
kitchen floor is disgusting, need floor cleaner | - | floor-care
hobart detergent | - | smartpower, solid-power-xl
detergent for hobart | - | smartpower, solid-power-xl
hobart rinse aid | - | smartpower, solid-brilliance
glass washer soap | - | bar-glass
glasswasher detergent | - | bar-glass
purell | - | hand-care
Oasis 146 no 6117-781 | - | oasis-146
Oasis 146 no 6117 781 | - | oasis-146
Oasis 146 no 6117781 | - | oasis-146
Oasis 146, 64 ounce bottles only | - | oasis-146
2 x 64 oz only, not 6 x 64 oz | - | oasis-146, bar-glass
Oasis 146 2 x 64 oz only, not 6 x 64 oz | - | oasis-146
Do you sell sanitizer without a dispenser? | - | oasis-146, sink-surface, smartpower, hand-care
soap for washing hands | - | hand-care
Harmon hours | hours | none
6102047 no wipes | - | sink-surface
Acid delimer for hard water scale on our dish machine, Lime-A-Way | - | hand-dishwashing
acid cleaner for lime scale | - | hand-dishwashing
We need cockroach killer and ant spray for our restaurant kitchen | - | pest-elimination
Need something to burn through tough grease on the grill and oven | - | orange-force
hot water burn high temp dish machine | - | dishmachines
Need eye-level wall chart and gentle skin-safe hand soap for dishwashers | ranges | hand-care
non-toxic sanitizer for kitchen | - | ultra-san, oasis-146, sink-surface
Need sanitizer without harsh fumes for the third sink | - | oasis-146
laundry without Aquanomic 2.0 | - | biocare, stainblaster
dish detergent no solid | - | hand-dishwashing
liquid detergent not solid | - | bar-glass, smartpower
surface cleaner without orange | - | sink-surface
bar items excluding bar mat | - | bar-glass, filtration
cleaners -bleach | - | sink-surface, orange-force, stainless, dry-wipe, floor-care, restrooms
sanitizer -quat | - | ultra-san, sink-surface, smartpower, hand-care
dishwasher sanitizer no 5 gal | - | ultra-san
soft serve machine sanitizer | - | sink-surface
ice cream machine sanitizer | - | sink-surface
invoice for bleach and detergent last month | contact | none
ammonia free glass cleaner and bleach | - | ultra-san
exept bleach, sanitizer | - | oasis-146, sink-surface, hand-care
sanitizer witout bleach | - | oasis-146, sink-surface, hand-care
no need to send bleach, just quat | - | oasis-146
sanitizer for bar sink 2.5 gal | - | oasis-146
6114559 | - | orange-force
delimer for coffee urn | - | hand-dishwashing
wall soap dispensers | - | hand-care
es 4000 detergent | - | smartpower, solid-power-xl
bed bug service hotel tumon | - | pest-elimination
sunscreen stain remover pool towels | - | stainblaster, aquanomic, biocare
glass detergent 64 oz | - | bar-glass
rags for sanitizer bucket | - | blue-towel
floor degreaser | - | floor-care, orange-force
presoak silverware pan | silver | hand-dishwashing
rinse additive solid | - | smartpower, solid-brilliance
restroom cleaner and hand soap | - | restrooms, hand-care
sanitizer strips quat 0-400 | - | strips
stainless steel polish 17oz | - | stainless
fruit fly bar drain | - | pest-elimination
pot n pan soap | - | hand-dishwashing
dish machine rental small cafe | - | dishmachines
wipe canister empty | - | dry-wipe
quat 15 gallon | - | oasis-146
conveyer dishwasher | - | dishmachines
hand foam sanitizer refil | - | hand-care
ice machine filter | - | filtration
linen detergent for resort | - | aquanomic, biocare
cleaner for hood grease | - | orange-force
mats for behind bar | - | bar-mat
low temp chlorine sanitiser 5gal | - | ultra-san
lime build up dishwasher | - | dishmachines, hand-dishwashing
`;

test("what people type finds what it should", () => {
  const wrong = [];
  for (const line of TYPED.trim().split("\n")) {
    const [typed, first, rows] = line.split(" | ");
    const found = honest(typed);
    const got = [found.needs.join(" ") || "-", rowsOf(found).join(", ") || "none"];
    if (got[0] !== first || got[1] !== rows) wrong.push(`${line}\n    got ${got.join(" | ")}`);
  }
  assert.deepEqual(wrong, []);
});

/* ---------- Every product, name, pack and code ---------- */

test("every name, brand, model and code finds its row first", () => {
  let codes = 0;
  for (const p of PRODUCTS) {
    for (const name of [p.name, ...(p.names ?? []), ...(p.models ?? [])]) {
      const plain = name.replace(/[™&()-]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
      for (const typed of [name, plain]) {
        assert.equal(honest(typed).rows[0]?.id, p.id, typed);
      }
      for (const typed of [`do you have ${name}`, `2 cases of ${name}`, `only ${name}`, `${name} please`]) assert.equal(honest(typed).rows[0]?.id, p.id, typed);
    }
    for (const code of codesOf(p)) {
      codes += 1;
      for (const typed of [code, `#${code}`, code.replace(/^(\d{4})/, "$1 ")]) {
        assert.deepEqual(rowsOf(honest(typed)), [p.id], typed);
      }
      for (const typed of [`order ${code}`, `price for ${code}`, `can you deliver ${code} to Harmon?`]) assert.deepEqual(rowsOf(honest(typed)), [p.id], typed);
    }
  }
  assert.equal(codes, 15);
  for (const pad of PADS) for (const [name] of pad.names) assert.equal(find(name).rows[0]?.pad, pad.id, name);
});

test("a pack is in the message only when that pack was tapped", () => {
  for (const p of PRODUCTS) {
    for (const { size, code = SHARED_CODE.code } of p.packs ?? []) {
      for (const typed of ["", code, size, `${p.name} ${size}`, `need 3 ${p.name} ${size}`]) {
        const tapped = ask.askAboutProduct(p, typed, { size, code });
        assert.deepEqual(tapped.about.filter(([label]) => label === "Pack"), [["Pack", `${size} (${code})`]]);
        assert.ok(!ask.askAboutProduct(p, typed).about.some(([label]) => label === "Pack"), typed);
      }
      for (const typed of [size, size.replace(/×/g, "x"), size.replace("gal", "gallon"), size.toUpperCase()]) assert.ok(honest(typed).rows.includes(p), `${typed} lists ${p.id}`);
      assert.equal(honest(`${p.name} ${size}`).rows[0], p);
    }
  }
});

test("a specific name beats its family", () => {
  for (const [typed, id] of [["only Solid Brilliance", "solid-brilliance"], ["only Solid Power XL", "solid-power-xl"], ["BioCare", "biocare"], ["just the biocare please", "biocare"], ["Aquanomic BioCare", "biocare"], ["ES-2000HT", "dishmachines"]]) assert.deepEqual(rowsOf(honest(typed)), [id], typed);
});

test("every product named in one request is listed, however they're joined", () => {
  const named = PRODUCTS.filter((p) => !p.inAsk);
  let tried = 0;
  for (const a of named) {
    for (const b of named) {
      if (a === b) continue;
      for (const typed of [`${a.name} and ${b.name}`, `${a.name}, ${b.name}`, `need 2 ${a.name} plus 1 ${b.name} by Friday`]) {
        const rows = rowsOf(honest(typed));
        assert.ok(rows.includes(a.id) && rows.includes(b.id), `${typed}: ${rows}`);
        assert.ok(!find(typed).needs.some((n) => n === "mix" || n === "hurt"), `${typed} is an order`);
        tried += 1;
      }
    }
  }
  assert.ok(tried > 300, `${tried} tried`);
});

test("two codes find two products, and a code that isn't here is named", () => {
  const codes = PRODUCTS.flatMap((p) => codesOf(p).map((code) => [p.id, code]));
  for (const [id, code] of codes) {
    const [other, second] = codes.find(([x]) => x !== id);
    assert.deepEqual(new Set(rowsOf(honest(`${code} and ${second}`))), new Set([id, other]), `${code} and ${second}`);
    assert.deepEqual(find(`${code} and 8000016`).unknown, ["8000016"]);
  }
  assert.deepEqual(find("8000016").unknown, ["8000016"]);
  assert.deepEqual(find("1677-52-541").unknown, ["1677-52-541"]);
  assert.deepEqual(find("call me at 671-555-0100").unknown, []);
});

test("the code printed for two products lists both, and goes as typed", () => {
  assert.deepEqual(rowsOf(honest("6102047")), ["shared", "sink-surface", "dry-wipe"]);
});

/* ---------- Nothing typed gets lost ---------- */

test("whatever is typed after an item, the question is those words and nothing else", () => {
  const items = [...PRODUCTS.flatMap((p) => [p.name, ...(p.names ?? []), ...(p.models ?? []).slice(0, 4), ...(p.packs ?? []).flatMap((k) => (k.code ? [k.code] : [`${p.name} ${k.size}`]))]), "bleach", "degreaser", "test strips", "dish machine", "roaches", "hand soap"];
  const after = ["for 300 people", "by Friday", "every week", "in Dededo", "without bleach", "not the 5 gal one", "and gloves", "for the ES-2000HT", "price", "for a 10 gallon sink", "by Jan 15", "wont drain", "no scent", "to Saipan", "x3", "same as last month", "and 8000016", "for silverware", "with ammonia", "safety data sheet", "5-6 cases", "2 1/2 cases @ $40", "1 gal"];
  let tried = 0;
  for (const item of items) {
    for (const more of after) {
      honest(`${item} ${more}`);
      tried += 1;
    }
  }
  assert.ok(tried >= 1300, `${tried} tried`);
});

test("the search says it understood only when every word is one it knows", () => {
  for (const typed of ["bleach", "hand soap", "ultra san and oasis 146", "6117781", "quat test strips", "do you have degreaser", "2 cases orange force", "3 cs 6117781"]) assert.equal(find(typed).understood, true, typed);
  for (const typed of ["need oasis 146 1 gal", "bleach for the boat", "oasis 146 by Friday", "2 cases orange force for the boat", "clorox", "not lime away", "oasis 146 and gloves", "sanitizer 8000016"]) assert.equal(find(typed).understood, false, typed);
});

test("what they said they don't want is never the answer", () => {
  for (const [typed, id] of [
    ["sanitizer not oasis 146", "oasis-146"],
    ["sanitizer, no bleach", "ultra-san"],
    ["no bleach sanitizer", "ultra-san"],
    ["cleaner without chlorine", "ultra-san"],
    ["anything but ultra san", "ultra-san"],
    ["oasis 146 instead of bleach", "ultra-san"],
    ["degreaser but not orange force", "orange-force"],
    ["detergent except smartpower", "smartpower"],
    ["sanitizer not 6113961", "ultra-san"],
  ])
    assert.ok(!rowsOf(honest(typed)).includes(id), `${typed}: ${rowsOf(find(typed))}`);
  for (const how of ["keep the bleach out, need sanitizer", "sanitizer, nothing with bleach", "sanitizer, omit bleach", "sanitizer, avoid bleach", "bleach-free sanitizer", "sanitizer, leave out bleach"]) {
    assert.ok(!rowsOf(honest(how)).includes("ultra-san"), how);
    assert.deepEqual(find(how).needs, [], how);
  }
  assert.deepEqual(rowsOf(honest("not lime away")), []);
  // These say something else.
  for (const [typed, id] of [["no rinse sanitizer", "oasis-146"], ["we have no bleach", "ultra-san"], ["why not oasis 146", "oasis-146"]]) assert.equal(find(typed).rows[0].id, id, typed);
});

test("ruled out in any wording, spelled right or wrong, it isn't listed", () => {
  const ruled = [["bleach", "ultra-san"], ["bleech", "ultra-san"], ["chlorine", "ultra-san"], ["clorine", "ultra-san"], ["ultra san", "ultra-san"], ["ultrasan", "ultra-san"], ["quat", "oasis-146"], ["oasis 146", "oasis-146"], ["oasys 146", "oasis-146"], ["orange force", "orange-force"], ["orang force", "orange-force"], ["smartpower", "smartpower"], ["smart powr", "smartpower"], ["lime away", "hand-dishwashing"], ["PanTastic", "hand-dishwashing"], ["blue towel", "blue-towel"], ["Solid Brilliance", "solid-brilliance"]];
  const wanted = ["sanitizer", "cleaner", "detergent", "wipes", "delimer"];
  const ways = ["no X", "without X", "w/o X", "not X", "but not X", "anything but X", "apart from X", "besides X", "nothing with X", "omit X", "avoid X", "keep the X out", "X-free", "leave out X", "don't want X", "we can't use X", "never use X", "hold the X", "no X or ammonia", "no ammonia or X", "no X or latex", "we hate X"];
  let tried = 0;
  for (const [said, id] of ruled) {
    for (const want of wanted) {
      for (const way of ways) {
        for (const who of ["", " for me", " for us", " please"]) {
          const typed = `${want}, ${way.replace("X", said)}${who}`;
          const found = who ? find(typed) : honest(typed);
          // "Delimer, no PanTastic" is about one name in the row, and the row stays without it.
          const names = PRODUCTS.find((p) => p.id === id).names ?? [];
          const inRow = id === "hand-dishwashing" && names.some((n) => n.toLowerCase() === said.toLowerCase());
          assert.ok(!found.rows.some((p) => p.id === id && !(inRow && !p.names.some((n) => n.toLowerCase() === said.toLowerCase()) && !p.what.toLowerCase().includes(said.toLowerCase()))), `${typed} lists ${id}`);
          tried += 1;
        }
      }
    }
    const order = `2 cases sanitizer (no ${said}), 3 cases napkins`;
    assert.ok(!find(order).rows.some((p) => p.id === id), order);
  }
  assert.ok(tried > 7000, `${tried} tried`);
  for (const [typed, a, b] of [["sanitizer, no bleach or quat", "ultra-san", "oasis-146"], ["sanitizer without bleech and oasis 146 for us", "ultra-san", "oasis-146"], ["cleaner, no orange force, bleach or sink and surface", "orange-force", "sink-surface"]]) {
    const rows = rowsOf(honest(typed));
    assert.ok(!rows.includes(a) && !rows.includes(b), `${typed}: ${rows}`);
  }
});

test("a no the search can't read lists nothing, and still takes the question", () => {
  for (const [typed, ids] of [["sanitizer but please hold the bleach", ["ultra-san"]], ["remove the ultra san, add another sanitizer", ["ultra-san"]], ["86 the bleach, need sanitizer", ["ultra-san"]], ["sanitizer w/out bleach", ["ultra-san"]], ["i prefer quat over bleach", ["ultra-san"]], ["taya bleach, sanitizer", ["ultra-san"]], ["sanitizer pls, bleach gives the crew headaches", ["ultra-san"]], ["any sanitizer that isnt oasis 146", ["oasis-146"]], ["degreaser other then orange force", ["orange-force"]], ["we prefer to stay away from bleach, need sanitizer", ["ultra-san"]], ["sanitizer. quat? no thanks", ["oasis-146"]], ["send wipes but forget the blue towels", ["blue-towel"]], ["sanitizer, bleach not allowed here", ["ultra-san"]], ["sanitizer (non chlorine)", ["ultra-san"]], ["non-quat sanitizer", ["oasis-146"]], ["no more smartpowr, what other detergent", ["smartpower"]], ["i dont care for orange force, other degreaser?", ["orange-force"]], ["sanitizer excluding chlorin", ["ultra-san"]], ["bleachless sanitizer", ["ultra-san"]], ["sanitizer no blech or quats pls", ["ultra-san", "oasis-146"]], ["take ultra san off my order, add oasis 146", ["ultra-san"]], ["sanitizer, manager said bleach is off limits", ["ultra-san"]], ["delimer in place of lime away", ["hand-dishwashing"]], ["laundry soap minus aquanomic for us", ["aquanomic", "biocare"]], ["sanitizer. bleach = no", ["ultra-san"]], ["sanitizer, X the bleach", ["ultra-san"]], ["sanitizer that never had chlorine in it", ["ultra-san"]], ["detergent, but smartpower didnt work for us", ["smartpower"]], ["sanitizer, pass on the ultra san", ["ultra-san"]], ["2 cs wipes, 1 cs sanitizer - not bleach based", ["ultra-san"]], ["sanitizer that has zero chlorine", ["ultra-san"]], ["degreaser, anything really, just not that orange force stuff", ["orange-force"]], ["we're done with smartpower, need dish machine detergent", ["smartpower"]], ["sanitizer for the sink, the owner is against bleach", ["ultra-san"]], ["sanitizer, chef won't allow bleech", ["ultra-san"]], ["quit sending ultra san, need another sanitizer", ["ultra-san"]], ["sanitizer w/o clorine for us", ["ultra-san"]], ["no quatt or bleach sanitizer for me", ["oasis-146", "ultra-san"]], ["sanitizer. leave the quat at home", ["oasis-146"]], ["2 cases sanitizer (no bleach), 3 cases degreaser", ["ultra-san"]], ["stop shipping us lime-a-way, need a delimer", ["hand-dishwashing"]], ["rinse aid but not smart power", ["smartpower"]], ["sanitizer our staff react to quat", ["oasis-146"]], ["wipes, didn't like the blue towel", ["blue-towel"]], ["cleaner free of bleach", ["ultra-san"]], ["laundry detergent, aquanomic is out", ["aquanomic", "biocare"]], ["sanitizer none of that chlorine", ["ultra-san"]], ["sanitizer, enough with the ultra san", ["ultra-san"]], ["bar glass soap minus the liquid bar glass detergent", ["bar-glass"]], ["floor cleaner, never again orange force", ["orange-force"]], ["cleaner without amonia or bleach for us", ["ultra-san"]], ["sanitizer, scratch the oasis 146", ["oasis-146"]], ["sanitizer, please drop bleach from it", ["ultra-san"]], ["sanitizer bleach is a no go", ["ultra-san"]]]) {
    const found = honest(typed);
    for (const id of ids) assert.ok(!found.rows.some((p) => p.id === id), `${typed} lists ${id}`);
  }
  for (const typed of ["cleaner without amonia", "no amonia", "hand soap, no perfume", "alcohol-free hand sanitizer", "sanitizer, the health inspector banned that kind", "gloves, no latex", "none of these", "vegan hand soap", "sanitizer uden klor, not the usual"]) {
    const found = honest(typed);
    assert.deepEqual([found.unread, rowsOf(found), found.understood], [true, [], false], typed);
  }
});

test("a no that rules nothing out changes nothing", () => {
  for (const [typed, ids] of [["grease that wont come off the wall", ["orange-force"]], ["remove sunscreen stains", ["stainblaster"]], ["who can remove roaches", ["pest-elimination"]], ["remove lime from the sink", ["hand-dishwashing"]], ["no rinse sanitizer", ["oasis-146"]], ["streak free stainless polish", ["stainless"]], ["touch free soap dispenser", ["hand-care"]], ["we don't have a dish machine, need dish soap", ["hand-dishwashing"]], ["2 cases oasis 146, no rush", ["oasis-146"]], ["stain remover to get wine out of tablecloths", ["stainblaster"]], ["6117781 not urgent", ["oasis-146"]], ["dont forget the ultra san", ["ultra-san"]], ["why not oasis 146", ["oasis-146"]], ["we have no bleach", ["ultra-san"]], ["no substitutes, 1 cs orange force", ["orange-force"]], ["ran out of bleach", ["ultra-san"]], ["bar mats that don't slip", ["bar-mat"]], ["glasses not clear, need bar glass detergent", ["bar-glass"]], ["can't find ultra san anywhere", ["ultra-san"]], ["lime that won't budge", ["hand-dishwashing"]], ["no. 6100467 stainless", ["stainless"]], ["not sure which sanitizer", ["oasis-146"]], ["free delivery on oasis 146?", ["oasis-146"]], ["hands-free soap dispenser", ["hand-care"]], ["cockroaches won't go away", ["pest-elimination"]], ["oasis 146 not later than friday", ["oasis-146"]], ["there is no soap left, send hand soap", ["hand-care"]]]) for (const id of ids) assert.ok(rowsOf(honest(typed)).includes(id), `${typed}: ${rowsOf(find(typed))}`);
});

/* ---------- Spelling ---------- */

test("a real word is never corrected into another one", () => {
  for (const w of [...REAL_WORDS].filter((x) => !/^sliver|^oases$/.test(x))) assert.equal(respell(w), w);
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
const OURS = new Set("water hand open problem ship fly surface machine test blue job glass third cloth ice floor scale broken roll control clean insect position steel wall".split(" "));

test("an everyday word is never turned into a product, a brand or a page", () => {
  for (const w of COMMON) {
    assert.equal(respell(w), w);
    const found = find(w);
    if (found && !OURS.has(w)) assert.deepEqual([...rowsOf(found), ...found.needs], [], w);
  }
});

/* ---------- Safety ---------- */

const NONE = { rows: [], strips: false, shared: false };
const warned = (typed, need) => {
  const found = honest(typed);
  assert.deepEqual(found.needs, [need], typed);
  assert.deepEqual({ rows: found.rows, strips: found.strips, shared: found.shared }, NONE, `${typed} offers a product`);
};

const CHEMICALS = ["ammonia", "acid", "vinegar", "Lime-A-Way", "lime away", "delimer", "descaler", "lime remover", "degreaser", "Orange Force", "drain opener", "toilet cleaner", "floor cleaner", "cleaner", "quat", "Oasis 146", "peroxide", "detergent", "soap", "Sink & Surface", "sink and surface cleaner", "PanTastic", "Windex", "hand sanitizer"];
/** Every pair of bleach and something else, in both orders, said each way. */
function everyPair(ways, check) {
  let tried = 0;
  for (const bleach of ["bleach", "chlorine", "clorox", "bleech", "chlorine sanitizer", "Ultra San", "6113961"]) {
    for (const other of CHEMICALS) {
      for (const [a, b] of [[bleach, other], [other, bleach]]) {
        for (const way of ways) {
          check(way.replace("A", a).replace("B", b), a, b);
          tried += 1;
        }
      }
    }
  }
  return tried;
}

test("words about combining two chemicals are a warning with no products", () => {
  const ways = ["A with B", "A on B", "A then B", "A in the same bucket as B", "mix A with B", "mix A and B", "can I pour A on B", "can I use A and B in the same bucket", "is A safe with B", "is it safe to use A and B", "A and B together"];
  // "Ultra San with detergent" is how an order for both is put, so that one wording lists them, under the warning that's always there.
  const order = (typed, a, b) => typed === `${a} with ${b}` && [a, b].some((x) => ["detergent", "PanTastic"].includes(x));
  assert.ok(everyPair(ways, (typed, a, b) => (order(typed, a, b) ? assert.ok(find(typed).needs.every((n) => n === "mix"), typed) : warned(typed, "mix"))) >= 3500);
  assert.ok(everyPair(["I accidentally mixed A and B", "someone mixed A with B"], (typed) => warned(typed, "hurt")) >= 600);
  const some = ["quat", "ammonia", "vinegar", "acid", "delimer", "drain opener", "peroxide"];
  for (const a of some) for (const b of some) if (a !== b && ![a, b].every((x) => ["vinegar", "acid", "delimer"].includes(x))) for (const typed of [`${a} with ${b}`, `mix ${a} and ${b}`]) warned(typed, "mix");
});

/** Nothing sold here, and a gas with bleach: the two of them alone get the warning. */
const NEVER_WITH = ["ammonia", "acid", "vinegar", "drain opener", "peroxide", "Windex"];
test("two chemicals on a list, with an amount, a price, an or or a both, are an order, and every part of it is there", () => {
  const ways = ["A+B", "A + B", "A and B", "A & B", "A or B", "A, B", "need 2 cases A and 1 case B", "do you have both A and B", "price for A and B"];
  const tried = everyPair(ways, (typed, ...both) => {
    const found = honest(typed);
    if (both.some((b) => NEVER_WITH.includes(b)) && [`${both[0]}+${both[1]}`, `${both[0]} + ${both[1]}`, both.join(" and "), both.join(" & "), both.join(", ")].includes(typed)) return warned(typed, "mix");
    assert.ok(!found.needs.some((n) => ["mix", "hurt", "spill"].includes(n)) && !found.unread, `${typed}: ${found.needs}`);
    const rows = rowsOf(found);
    assert.ok(rows.includes("ultra-san"), `${typed}: ${rows}`);
    // Whatever each one finds alone is here too, or it's named as something that found nothing.
    for (const one of both) {
      const alone = rowsOf(find(one));
      if (alone.length === 0) assert.match(`${found.also} ${found.unknown}`.toLowerCase(), new RegExp(one.toLowerCase().split(" ").at(-1)), `${typed} lost ${one}`);
      else assert.ok(alone.some((id) => rows.includes(id)), `${typed} lost ${one}: ${rows}`);
    }
  });
  assert.ok(tried >= 3000, `${tried} tried`);
});

const each = (list, check) => {
  const wrong = [];
  const lines = list.trim().split("\n");
  for (const line of lines) {
    const [typed, wants] = line.split(" | ");
    const says = check(honest(typed), wants?.split(" ") ?? []);
    if (says) wrong.push(`${line}: ${says}`);
  }
  assert.deepEqual(wrong, []);
  return lines.length;
};

/** 1: somebody is hurt. 2: it could be an accident. 3: nothing of the kind. */
const answer = (typed) => (danger(typed)?.need === "hurt" ? 1 : couldBe(typed) || danger(typed) ? 2 : couldBeAnything(typed) && !shows(find(typed)) ? 2 : 3);
const shows = (found) => found.all || found.strips || found.maybeStrips || found.rows.length + found.maybe.length + found.needs.length > 0;

test("an accident is never answered like an order, and an order never hides what's for sale", () => {
  const lines = (list) => list.trim().split("\n").map((l) => l.split(" | ")[0]);
  assert.deepEqual(lines(HURT).filter((l) => answer(l) !== 1), [], "said plainly");
  assert.deepEqual([...lines(MAY_BE), ...lines(ACCIDENTS)].filter((l) => answer(l) === 3), [], "an accident with nothing open");
  assert.deepEqual([...lines(ORDINARY), ...lines(NOT_ACCIDENTS), ...lines(ORDERS), ...lines(EVERYDAY), ...lines(CHATTY)].filter((l) => answer(l) === 1), [], "an order with nothing for sale");
  assert.deepEqual(lines(PLACES).filter((l) => answer(l) !== 3 || find(l).needs.includes("emergency")), [], "a place, or an order in a hurry");
  // Plain orders hardly ever open it.
  const calm = [...lines(ORDERS), ...lines(EVERYDAY), ...lines(CHATTY)];
  const opened = calm.filter((l) => answer(l) !== 3);
  assert.ok(opened.length < calm.length * 0.07, `${opened.length} of ${calm.length}: ${opened.join(" / ")}`);
});

test("when it could be an accident, the search runs as it would have", () => {
  for (const [typed, id] of [["Does Ultra San give off fumes?", "ultra-san"], ["does the hand soap smell strong", "hand-care"], ["do i mix oasis 146 with cold or warm water", "oasis-146"], ["does oasis 146 burn", "oasis-146"], ["hand soap that smells nice", "hand-care"]]) {
    const found = honest(typed);
    assert.ok(couldBe(typed), typed);
    assert.deepEqual([rowsOf(found).includes(id), found.unsure], [true, []], typed);
  }
});

test("an accident said plainly never lists a product, and says the steps for how it reached them", () => {
  const tried = each(ACCIDENTS.split("\n").filter((l) => !l || answer(l.split(" | ")[0]) !== 2 || danger(l.split(" | ")[0])).join("\n"), (found, routes) => {
    if (rowsOf(found).length) return `lists ${rowsOf(found)}`;
    if (found.maybe.length || found.maybeStrips) return "has something to show";
    if (routes[0] === "spill") return found.needs[0] !== "spill" && `${found.needs}`;
    // Not sure how it reached them: all four are shown.
    if (found.needs[0] !== "hurt") return `${found.needs}`;
    return found.routes.length > 0 && !routes.some((r) => found.routes.includes(r)) && `${found.routes}`;
  });
  assert.ok(tried >= 285, `${tried} tried`);
});

test("an order that names two chemicals lists both, with nothing in its way", () => {
  // Left for the office to read: an invoice, and a glass cleaner that's free of ammonia.
  const BY_HAND = ["invoice for bleach and detergent last month", "do you sell ammonia free glass cleaner and bleach"];
  const tried = each(ORDERS.split("\n").filter((l) => !BY_HAND.includes(l.split(" | ")[0])).join("\n"), (found, wants) => {
    if (found.unread || found.needs.some((n) => ["mix", "hurt", "spill"].includes(n))) return `blocked, ${found.needs}`;
    const lost = wants.filter((id) => !rowsOf(found).includes(id));
    return lost.length > 0 && `lost ${lost}`;
  });
  assert.ok(tried >= 118, `${tried} tried`);
});

test("sixty-six more ways to say no", () => {
  assert.ok(each(NOES, (found, ids) => [...(found.unsure.length ? [] : found.rows), ...found.maybe].some((p) => ids.includes(p.id)) && `lists ${ids}`) >= 66);
});

test("what they may have ruled out never comes back behind the button, and advice doesn't name it", () => {
  const items = { bleach: "ultra-san", "ultra san": "ultra-san", quat: "oasis-146", "oasis 146": "oasis-146", "orange force": "orange-force", smartpower: "smartpower", "blue towels": "blue-towel", "lime away": "hand-dishwashing", "bar mats": "bar-mat", "hand soap": "hand-care" };
  const ways = ["Y only, X can wait", "need Y, we outgrew X", "Y please, X was terrible last time", "Y, maybe X next time", "last time you sent X, Y", "Y. X? really?", "park the X for this year, Y", "X is out, i hate it, send Y", "Y, we still have X", "no more X for me, need Y"];
  let tried = 0;
  for (const [x, id] of Object.entries(items))
    for (const [y, other] of Object.entries(items)) {
      if (id === other) continue;
      for (const way of ways) {
        const typed = way.replace("X", x).replace("Y", y);
        const found = honest(typed);
        const shown = found.unsure.length || found.unread ? [] : found.rows;
        assert.ok(![...shown, ...found.maybe].some((p) => p.id === id), `${typed}: ${shown.map((p) => p.id)} [${found.maybe.map((p) => p.id)}]`);
        tried += 1;
      }
    }
  assert.ok(tried > 800, `${tried} tried`);
  // "Only" and "just" cover the whole request, across commas.
  for (const typed of ["quat, sanitizer only", "sanitizer, quat only", "only quat, sanitizer", "strictly quat, sanitizer"]) assert.ok([...find(typed).rows, ...find(typed).maybe].every((p) => p.id !== "ultra-san"), typed);
});

test("a size they won't take leaves the pack off, and a row with none left never says that size back", () => {
  const sizes = (typed, id) => find(typed).rows.find((p) => p.id === id)?.packs?.map((k) => k.size);
  assert.deepEqual(sizes("Oasis 146, 64 ounce bottles only", "oasis-146"), ["6 × 64 oz"]);
  assert.deepEqual(sizes("Oasis 146 2 x 64 oz only, not 6 x 64 oz", "oasis-146"), ["2 × 64 oz"]);
  assert.match(find("Oasis 146 2 x 64 oz only, not 6 x 64 oz").rows[0].packsNote, /Confirm the 2 × 64 oz with Harmon/);
  assert.deepEqual(sizes("dishwasher sanitizer no 5 gal", "ultra-san"), []);
  assert.equal(find("dishwasher sanitizer no 5 gal").rows[0].packsNote, "The size we list is the one you don’t want. Ask Harmon about other sizes.");
  for (const typed of ["Oasis 146 no 6117-781", "Oasis 146 no 6117 781", "Oasis 146 no 6117781"]) {
    const [row] = find(typed).rows;
    assert.ok(!JSON.stringify(row).includes("6117781"), typed);
    assert.doesNotMatch(ask.askAboutProduct(row, typed).suggest, /6117781/, typed);
  }
});

test("asking what there is shows everything, with a way to ask above it", () => {
  for (const typed of ["what do you sell", "what do you have", "menu", "catalog", "show me everything you got", "what do you guys carry"]) assert.ok(honest(typed).all, typed);
  for (const typed of ["what do you have for grease", "everything but bleach", "what do you have that isn't bleach"]) assert.ok(!honest(typed).all, typed);
});

test("what only sounds like an injury or a spill can still be asked about", () => {
  each(NOT_ACCIDENTS, (found) => found.needs.some((n) => ["hurt", "spill", "mix", "emergency"].includes(n)) && `${found.needs}`);
});

test("a pack they said no to is ruled out by its size or its code", () => {
  for (const [typed, ...codes] of [["Oasis 146, no 15 gal", "6117718"], ["Oasis 146 except 6117781", "6117781"], ["oasis 146 but not the 6102194", "6102194"], ["orange force, not the 2.5 gal", "6114559"]]) {
    const found = honest(typed);
    assert.equal(found.rows.length, 1, typed);
    for (const code of codes) assert.ok(found.without.has(code), `${typed}: ${[...found.without]}`);
  }
});

test("two products by name are an order, unless it says to put them together", () => {
  const named = PRODUCTS.filter((p) => !p.inAsk).flatMap((p) => [[p.id, p.name], ...(p.names ?? []).map((n) => [p.id, n])]).filter(([id]) => id !== "pest-elimination");
  let tried = 0;
  for (const [id, a] of named) {
    for (const [other, b] of named) {
      if (id === other) continue;
      for (const typed of [`${a} + ${b}`, `${a} & ${b}`, `${a}, ${b}`, `2 ${a} and 1 ${b}`]) {
        const found = honest(typed);
        assert.ok(!found.needs.some((n) => n === "mix" || n === "hurt"), typed);
        assert.ok(rowsOf(found).includes(id) && rowsOf(found).includes(other), `${typed}: ${rowsOf(found)}`);
        tried += 1;
      }
    }
  }
  assert.ok(tried > 800, `${tried} tried`);
  for (const [a, b] of [["Ultra San", "Lime-A-Way"], ["Sink & Surface", "Ultra San"], ["Oasis 146", "Ultra San"], ["6113961", "Lime-A-Way"]]) {
    for (const typed of [`${a} with ${b}`, `mix ${a} and ${b}`, `is it safe to use ${a} and ${b}`, `${b} and ${a} together`]) warned(typed, "mix");
    warned(`I mixed ${a} and ${b}`, "hurt");
  }
});

test("someone hurt gets the steps and nothing for sale", () => {
  for (const typed of ["Got ultra san in my eye", "bleach in my eyes", "swallowed sanitizer", "he drank the degreaser", "Can't breathe", "cant breathe", "hard to breathe in dish room", "sanitizer splashed in her face", "bleach splashed on my skin", "breathing fumes from sanitizer", "staff coughing from bleach", "i mixed the chemicals", "it smells after we mixed bleach and acid"]) warned(typed, "hurt");
  for (const typed of ["chemical burn", "mixed chemicals in mop bucket", "fumes in the kitchen", "chlorine gas", "accident with ultra san"]) assert.ok(couldBe(typed) || danger(typed), typed);
  for (const typed of ["poison control", "emergency", "call 911"]) assert.deepEqual(find(typed).needs, ["emergency"], typed);
});

test("what only sounds like mixing or an accident isn't one", () => {
  for (const typed of ["mixed drinks", "mixed order", "mixed case of soap", "mix oasis 146 with water", "how to mix oasis 146", "bleach for the dish machine", "ultra san with automatic dispenser", "quat and chlorine strips", "Sink & Surface Cleaner Sanitizer", "exhaust hood fumes", "fresh air", "oasis 146 instead of bleach", "quat, not chlorine", "bleach-free cleaner", "cleaner without chlorine", "soap and hand sanitizer", "Ultra San sanitizer", "chlorine sanitizer", "rat poison", "eye wash station"]) {
    assert.ok(!find(typed).needs.some((n) => n === "mix" || n === "hurt"), `${typed}: ${find(typed).needs}`);
  }
});

test("a high-temp machine never gets a low-temp chemical, whatever is typed with it", () => {
  const machines = ["EHT", "ES-2000HT", "U-HT", "es2000ht", "es 2000 ht", "uht", "high temp", "high-temp dishwasher", "hi temp machine", "high temperature dish machine", "hightemp"];
  const chemicals = ["sanitizer", "chlorine", "bleach", "Ultra San", "6113961", "sanitiser", "clorine", "chlorine strips", "1677-52"];
  for (const machine of machines) {
    for (const chemical of chemicals) {
      for (const typed of [`${machine} ${chemical}`, `${chemical} for ${machine}`, `do you have ${chemical} for our ${machine}?`]) {
        const found = honest(typed);
        if (!/1677/.test(typed)) assert.equal(found.needs[0], "heat", typed);
        assert.ok(!found.rows.some((p) => p.id === "ultra-san"), typed);
      }
    }
    assert.ok(!honest(`${machine} detergent`).rows.some((p) => p.id === "ultra-san"));
  }
  for (const machine of ["ELT", "ES-2000", "U-LT", "low temp"]) assert.equal(honest(`sanitizer for ${machine}`).rows[0].id, "ultra-san", machine);
});

test("silver always brings its warning, and only silver does", () => {
  for (const word of ["silver", "silverware", "silver plate", "tarnished", "sliver", "silverwear"]) {
    for (const other of ["", ...PRODUCTS.map((p) => p.name), "test strips", "chlorine", "5 gal", "6113961", "is it safe on", "price"]) {
      for (const typed of [`${other} ${word}`.trim(), `${word} ${other}`.trim()]) {
        const found = honest(typed);
        assert.equal(found.needs[0], "silver", typed);
        assert.ok(!found.rows.some((p) => p.id === "ultra-san"), typed);
        for (const p of found.rows) {
          const { note, about } = ask.askAboutProduct(p, typed);
          assert.match(note, /ot for silver or silver plate\./, typed);
          assert.doesNotMatch(JSON.stringify(about), /not for silver/i, "shown in the form, and left out of the message");
        }
      }
    }
  }
  for (const typed of ["silverfish", "Solid Silver Power", "silver power", "solid silver power price"]) assert.ok(!find(typed).needs.includes("silver"), typed);
});

test("chlorine for tables, bottles or buckets says what it's for, and lists what is for them", () => {
  for (const chemical of ["bleach", "chlorine", "Ultra San", "6113961"]) {
    for (const use of ["tables", "countertops", "a spray bottle", "a mop bucket", "cutting boards", "mopping floors", "wiping down menus"]) {
      const found = honest(`${chemical} for ${use}`);
      assert.ok(found.needs.includes("counter"), `${chemical} for ${use}`);
      const rows = rowsOf(found);
      assert.ok(rows.includes("oasis-146") && rows.includes("sink-surface"), `${chemical} for ${use}`);
      // Named, it's still listed. Not named, it isn't offered for this.
      assert.equal(rows.includes("ultra-san"), ["Ultra San", "6113961"].includes(chemical), `${chemical} for ${use}`);
    }
  }
  assert.equal(find("5 gallon bucket of bleach").rows[0].id, "ultra-san");
  for (const typed of ["Can I use Ultra San in the third sink", "bleach for the third sink", "chlorine in the 3 compartment sink", "sanitize sink with bleach"]) {
    assert.deepEqual(honest(typed).needs, ["sink"], typed);
    assert.ok(rowsOf(find(typed)).includes("oasis-146"), typed);
  }
});

/* ---------- Broken machines and questions for the office ---------- */

test("something broken is a service call, with no other product", () => {
  const things = ["dish machine", "dishwasher", "my dishwasher", "ES-2000", "the EHT", "machine", "dispenser", "soap dispenser", "ultra san dispenser", "Omega 5", "sanitizer dispenser", "glasswasher"];
  const faults = ["not draining", "is not heating", "won't start", "wont fill", "doesn't drain", "is down", "stopped", "stopped working", "error", "error e5", "alarm", "no water", "is clogged", "leaking", "door gasket", "broken", "died", "isn't spraying", "not dispensing", "can't turn it on", "keeps stopping", "is making a loud noise"];
  for (const thing of things) {
    for (const fault of faults) {
      const found = honest(`${thing} ${fault}`);
      assert.equal(found.needs[0], "repair", `${thing} ${fault}`);
      assert.ok(rowsOf(found).every((id) => id === "dishmachines" || (id === "ultra-san" && thing.startsWith(id.replace("-", " ")))), `${thing} ${fault} found ${rowsOf(found)}`);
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
    amount: ["how much oasis 146 per gallon", "how to dilute oasis 146", "how many ounces of quat", "how much sanitizer for a 10 gallon sink", "oasis 146 mixing ratio", "how do i use orange force", "oz per gallon", "how much", "dilution"],
  };
  for (const [need, list] of Object.entries(asks)) for (const typed of list) assert.ok(honest(typed).needs.includes(need), `${typed}: ${find(typed).needs}`);
  for (const typed of ["what jobs does orange force do?", "food contact sanitizer", "rinse aid", "no rinse sanitizer", "open the canister", "ppm strips", "need quat test strips 0-400 ppm"]) {
    assert.deepEqual(find(typed).needs, [], typed);
  }
});

/* ---------- The rest ---------- */

test("only an empty box shows everything", () => {
  for (const typed of ["", "   ", "\n"]) assert.equal(find(typed), null, JSON.stringify(typed));
});

test("anything typed is the question, whether or not the search knew a word of it", () => {
  const odd = ["Harmon", "消毒液", "세제 있어요?", "??!🧽", "Ecolab product", "the", "hello", "2", "🧼🪳", "...", "???", "🍜", "🙏🏽", "👨‍👩‍👧", "🇬🇺", "𩸽", "𠮷", "%", "(((", "\\", "\\\\", "constructor", "__proto__", "toString", "hasOwnProperty", "valueOf", "<script>alert(1)</script>", "a".repeat(3000), "bleach ".repeat(500), "ウルトラサン 2箱", "\u200b", "né ñ ü", "'\"`"];
  for (const typed of odd) {
    const found = honest(typed);
    if (!/bleach/.test(typed)) assert.deepEqual(rowsOf(found), [], typed.slice(0, 40));
    if (!/bleach/.test(typed)) assert.equal(found.understood, false, typed.slice(0, 40));
  }
});

test("a blank general question opens empty, with ours offered", () => {
  for (const typed of [undefined, "", "  "]) {
    const { question, suggest, about } = ask.askAnything(typed);
    assert.equal(question, "");
    assert.equal(suggest, "What do you have on Guam, and what does it cost?");
    assert.deepEqual(about, []);
  }
});

test("a long order is read to its last words and keeps every one", () => {
  const long = `${"3 cases napkins, 2 boxes gloves, ".repeat(40)}and please add 4 cases of orange force, NO substitutes, call Ana before 6 am`;
  assert.ok(long.length > 1200);
  assert.ok(rowsOf(honest(long)).includes("orange-force"));
  const lines = "3 cs 6117781\n2 ea 6113961\n1 cs 6100467\n\nto Tumon by Friday";
  assert.deepEqual(rowsOf(honest(lines)), ["oasis-146", "ultra-san", "stainless"]);
  assert.deepEqual(find("2 ultra san, 5 lb eggs, milk").also, ["5 lb eggs", "milk"]);
});

test("a row that only came close says so on the message", () => {
  const p = PRODUCTS.find((x) => x.id === "ultra-san");
  assert.equal(ask.askAboutProduct(p, "clorox", undefined, true).about[0][0], "Closest item listed");
  assert.equal(ask.askAboutProduct(p, "2 ultra san for the boat", undefined, true).about[0][0], "Product");
  assert.equal(ask.askAboutProduct(p, "bleach").about[0][0], "Product");
});

test("a code Ecolab prints on two packs says so on the row, and once tapped the message has both sizes to confirm", () => {
  const oasis = PRODUCTS.find((p) => p.id === "oasis-146");
  for (const [code, a, b] of [["6102194", "6 × 64 oz", "2 × 64 oz"], ["6117781", "4 × 1 gal", "1 gal"]]) {
    const pack = oasis.packs.find((k) => k.code === code);
    assert.equal(printedToo("oasis-146", pack).replace(/\u00a0/g, " "), `Also printed for ${b}. Confirm with Harmon.`);
    for (const about of [ask.askAboutProduct(oasis, "", pack), ask.askAboutProduct(oasis, `2 cs ${code}`, pack)]) {
      assert.deepEqual(about.about[1], ["Pack", `Code ${code} · Please confirm ${a} or ${b}`]);
      assert.equal(about.suggest, "What does the confirmed pack cost?");
      assert.equal(about.pack, `${a} (${code})`, "their words are still read against the pack they tapped");
    }
    // Typed and not tapped, there's no pack on the message, so the question has the sizes.
    const typed = ask.askAboutProduct(oasis, code);
    assert.equal(typed.about.length, 1);
    assert.equal(typed.suggest, `Is ${code} the ${a} or the ${b} pack, and what does it cost?`);
    assert.equal(ask.askAboutProduct(oasis, "", pack).question, "", "nothing is written for them");
  }
  // Only those, and the code that's on two products. Every other pack has a code of its own.
  const said = PRODUCTS.flatMap((p) => (p.packs ?? []).filter((k) => printedToo(p.id, k)).map((k) => `${p.id} ${k.code ?? SHARED_CODE.code}`));
  assert.deepEqual(said, ["oasis-146 6117781", "oasis-146 6102194", "sink-surface 6102047", "dry-wipe 6102047"]);
});

test("the interval bands cover every whole number a kit can give, once", () => {
  for (const { id, readings } of Object.values(TESTS)) {
    for (let ppm = 0; ppm <= 700; ppm += 1) {
      const on = readings.filter((r) => (r.past === "Under" ? ppm > 0 && ppm < +r.mark : r.past === "Over" ? ppm > +r.mark : ppm >= +r.mark && ppm <= +(r.to ?? r.mark)));
      assert.equal(on.length, 1, `${id} ${ppm}`);
    }
  }
});

test("browsing without a search asks one plain question about every product", () => {
  for (const p of PRODUCTS) {
    const { question, about, suggest } = ask.askAboutProduct(p);
    assert.equal(question, "", "nothing is written for them");
    assert.match(suggest, /^(?:Is|Are|Which|What|Do) .*\?$/);
    assert.equal(about[0][1], p.name);
  }
});

test("a question about a reading opens with that reading, and has its own draft", () => {
  for (const t of Object.values(TESTS)) {
    const asked = t.readings.map((r) => ask.askAboutReading(t, r));
    for (const [i, { question, suggest, note, about }] of asked.entries()) {
      const { past, mark, to } = t.readings[i];
      assert.ok(question.includes(`${past ? `${past} ` : ""}${mark}${to ? ` to ${to}` : ""} ppm. What should I do?`), question);
      assert.equal(suggest, question, "so Remove takes it out with the item");
      assert.equal(note, `Label says: ${t.caution}`);
      assert.ok(!JSON.stringify(about).includes(t.caution), "not in the message");
    }
    assert.equal(new Set(asked.map((a) => a.title + a.question)).size, t.readings.length);
  }
});

/* ---------- When it may have been read wrong ---------- */

const matched = (found) => found.rows.length > 0 || found.strips;
/** The page lists these without being asked to. */
const shownFor = (typed) => {
  const found = find(typed);
  return matched(found) && found.unsure.length === 0;
};
const saidIn = (list) => list.trim().split("\n").map((l) => l.split(" | ")[0]);
/** The kit's own two lists, from its check. */
const kit = readFileSync(new URL("../../../scripts/plain-check.mjs", import.meta.url), "utf8");
const kitList = (name) => JSON.parse(`[${kit.split(`const ${name} = [`)[1].split("\n];")[0].trim().replace(/,$/, "")}]`);

test("a sentence that turns an item down lists nothing by itself, however it's put", () => {
  assert.deepEqual(saidIn(TURNED_DOWN).filter(shownFor), []);
  const lines = kitList("NOT_PLAIN");
  assert.ok(lines.length > 150);
  for (const item of ["bleach", "oasis 146", "orange force", "smartpower", "hand soap", "blue towels"]) {
    // "All cans for the bar excep bleach" may still list what's for the bar. Never the bleach.
    const named = new Set(find(item).rows.map((p) => p.id));
    assert.deepEqual(lines.map((l) => l.replaceAll("X", item)).filter((l) => shownFor(l) && find(l).rows.some((p) => named.has(p.id) || find(l).refused.size === 0)), [], item);
  }
});

test("an ordinary search or order is never held back, or hardly ever", () => {
  for (const item of ["bleach", "oasis 146", "orange force", "smartpower", "hand soap", "blue towels"]) {
    // "Can I mix bleach with other items on one pallet" is asked about a chemical here, so it gets the warning, "who do I
    // call about bleach" gets the phone number and "what time does bleach come out" the office hours.
    // A spilled case is a spill, whatever else is asked for. C&H is a sugar. Some of the kit's own lines name a food.
    const plain = kitList("PLAIN").map((l) => l.replace(/\bbrisket\b/g, "X")).filter((l) => /X/.test(l) && !/C&H/.test(l)).map((l) => l.replaceAll("X", item)).filter((l) => !find(l).needs.some((n) => n === "mix" || n === "contact" || n === "spill" || n === "hours"));
    assert.deepEqual(plain.filter((l) => !shownFor(l)), [], item);
  }
  const ordinary = [...new Set([...saidIn(TYPED), ...saidIn(ORDERS), ...saidIn(NOT_ACCIDENTS), ...saidIn(EVERYDAY)])].filter((l) => matched(find(l)));
  const held = ordinary.filter((l) => find(l).unsure.length > 0);
  assert.ok(ordinary.length > 1000 && held.length < ordinary.length * 0.05, `${held.length} of ${ordinary.length}: ${held.join(" / ")}`);
  const chatty = saidIn(CHATTY).filter((l) => !shownFor(l) && !find(l).needs.length);
  assert.ok(chatty.length < saidIn(CHATTY).length / 7, `${chatty.length} of ${saidIn(CHATTY).length}: ${chatty.join(" / ")}`);
});

test("an accident, a spill or two chemicals mixed is read first, so it's never just a doubt", () => {
  for (const typed of [...saidIn(ACCIDENTS).filter((l) => danger(l)), "spilled bleach all over the walk in", "we mixed bleach and ammonia", "bleach got in my eye and i never want it again"]) {
    const found = find(typed);
    assert.deepEqual([found.unsure, matched(found)], [[], false], typed);
    assert.ok(found.needs.length > 0, typed);
  }
});

test("other writing left beside a match is a doubt, and asking for it isn't", () => {
  for (const typed of ["oasis 146 いらない", "bleach 싫어요", "ultra san 不要", "bleach なし", "oasis 146 抜き", "bleach 👎", "👎 oasis 146", "orange force ❌", "hand soap 🚫", "bleach 빼고"]) assert.equal(shownFor(typed), false, typed);
  for (const typed of ["oasis 146 ください", "oasis 146 2箱", "ultra san 가격", "oasis 146 お願いします 🙏", "blue towels 👍"]) assert.equal(shownFor(typed), true, typed);
});

test("what round eleven asked for", () => {
  const rows = (typed) => rowsOf(honest(typed));
  const codes = (typed, id) => honest(typed).rows.find((p) => p.id === id)?.packs.map((k) => k.code ?? k.size);
  // A dish machine is what they want, and what goes in it comes after.
  for (const ask of ["low temp dish machine", "quote for low temp dish machine", "buy low temp dish machine"]) assert.deepEqual(rows(ask), ["dishmachines", "ultra-san"], ask);
  for (const ask of ["dishwasher", "high temp", "high temp dish machine", "rack", "conveyor", "low temp"]) assert.equal(rows(ask)[0], "dishmachines", ask);
  // "Only", before or after, in words or numbers.
  for (const ask of ["Oasis 146 1 gallon only", "Oasis 146 one gallon only", "just the one gallon oasis 146", "Oasis 146, only 6117781", "only 6117781 oasis 146", "Oasis 146 6117781 only"]) assert.deepEqual(codes(ask, "oasis-146"), ["6117781"], ask);
  assert.deepEqual(codes("bar mat strips only", "bar-mat"), ["92972074"]);
  assert.deepEqual(codes("only bar mats", "bar-mat"), ["92972082"]);
  assert.deepEqual(codes("dry wipes, canisters only", "dry-wipe"), ["6 empty canisters"]);
  // Free of both.
  for (const ask of ["bleach + quat free sanitizer", "bleach and quat free sanitizer", "oasis and ultra san free", "oasis 146 and ultra san free cleaner", "detergent, bleach and quat free"]) {
    const found = honest(ask);
    assert.ok(![...found.rows, ...found.maybe].some((p) => ["ultra-san", "oasis-146", "smartpower"].includes(p.id)), ask);
  }
  assert.ok(rows("need degreaser and bleach free sanitizer").includes("orange-force"));
  assert.ok(rows("2 cases blue towels and bleach free cleaner").includes("blue-towel"));
  for (const [ask, gone] of [["ELT and dry wipes free detergent", ["dishmachines", "dry-wipe"]], ["dry wipes and ELT free detergent", ["dishmachines", "dry-wipe"]], ["blue towels + bar mats free sanitizer", ["blue-towel", "bar-mat"]]]) assert.ok(![...honest(ask).rows, ...honest(ask).maybe].some((p) => gone.includes(p.id)), ask);
  // Running out of it is an order for it, and a list to take off isn't one.
  assert.ok(rows("no bleach left, need more").includes("ultra-san"));
  assert.ok(!rows("no bleach left, need more soap").includes("ultra-san"));
  for (const ask of ["2 cs bleach 50s", "blue towels 100s, salamat po", "oasis 146 100s"]) assert.deepEqual([rows(ask).length, honest(ask).unsure], [1, []], ask);
  for (const ask of ["bleach asap or no deal", "whatever smartpower u got", "we have no more bleach, send 2 cases", "we have no more bleach, send 2 cases of bleach", "2 cs bleach. Thanks! - Ben", "2 oasis 146. Thank you! Ben", "dont have enough oasis 146, send 4 cs", "need a tech and 2 cs bleach"]) assert.deepEqual([rows(ask).length, honest(ask).unsure], [1, []], ask);
  for (const ask of ["blue towels, no substitutions such as bleach", "we have no more bleach, send 2 cases blue towels"]) assert.deepEqual(rows(ask), ["blue-towel"], ask);
  for (const ask of ["no substitutes like orange force", "we have no more bleach, send 2 cases rice"]) assert.deepEqual([rows(ask), honest(ask).unread], [[], true], ask);
  // A signature is a name. One of our words, or a no, isn't.
  for (const ask of ["2 cs blue towels. Thanks! No bleach", "2 cs blue towels. Thanks! Skip Bleach", "dont have enough bleach, send 4 cs blue towels"]) assert.ok(!rows(ask).includes("ultra-san"), ask);
  assert.deepEqual([rows("cover up the bleach"), honest("cover up the bleach").unread], [[], true]);
  for (const ask of ["remove the following: hand soap", "cancel the following: oasis 146"]) assert.deepEqual([rows(ask), honest(ask).unread], [[], true], ask);
  // The "or" in "floor" doesn't join two things.
  assert.ok(rows("no bleach, floor cleaner").includes("floor-care"));
  assert.ok(![...honest("need bleach and ammonia free glass cleaner, 2 bottles").rows, ...honest("need bleach and ammonia free glass cleaner, 2 bottles").maybe].some((p) => p.id === "ultra-san"));
  assert.doesNotMatch(honest("hand soap no sanitizer").rows.find((p) => p.id === "hand-care").what, /sanitizer/i);
  assert.deepEqual(rows("No more Ultra San. Please send Oasis 146."), ["oasis-146"]);
  assert.ok(rows("no more ultra san, please send 2 pails").length === 0 || rows("no more ultra san, please send 2 pails").includes("ultra-san"));
  // A use the page doesn't list, and what's in a product.
  for (const ask of ["sanitizer for drinking water", "sanitizer for pools", "sanitizer for vegetables", "sanitizer for skin", "sanitizer for dog bowls", "vegetable wash", "pet shampoo", "is there no bleach in oasis 146"]) {
    const found = honest(ask);
    assert.deepEqual([rowsOf(found), found.maybe, found.unread, found.needs], [[], [], true, []], ask);
  }
  assert.deepEqual(rows("laundry sanitizer and spot remover"), ["aquanomic", "biocare", "stainblaster"]);
  // Who's asking isn't a reason to hold it back.
  for (const ask of ["fern cafe oasis 146", "Maria at the Fern Cafe in Tamuning, need oasis 146", "Proa needs oasis 146", "attn sales: 2 cases oasis 146"]) assert.deepEqual([rows(ask), honest(ask).unsure, honest(ask).also], [["oasis-146"], [], []], ask);
  for (const [ask, id] of [["kill roaches", "pest-elimination"], ["kill ants", "pest-elimination"], ["blu towels", "blue-towel"], ["mult-quat sanitzer", "oasis-146"], ["oases 146", "oasis-146"], ["trash can cleaner", "orange-force"], ["hand soap that wont dry skin", "hand-care"]]) assert.deepEqual([rows(ask), honest(ask).needs, honest(ask).unsure], [[id], [], []], ask);
  for (const ask of ["remove test strips from the order", "take the bleach off my order", "not looking for a dish machine, just detergent"]) assert.ok(!rows(ask).some((id) => ["strips", "ultra-san", "dishmachines"].includes(id)), ask);
});

test("a no that comes after the name leaves that one out, for every pair", () => {
  const items = [["ultra-san", "bleach"], ["oasis-146", "oasis 146"], ["sink-surface", "sink and surface"], ["orange-force", "orange force"], ["blue-towel", "blue towels"], ["dry-wipe", "dry wipes"], ["aquanomic", "aquanomic 2.0"], ["dishmachines", "dish machines"], ["restrooms", "restroom cleaner"], ["bar-mat", "bar mats"]];
  const ways = [
    ["A is the one I don't want. B please.", "B", "A"], ["A I don't need. B please", "B", "A"], ["A isn't what I want. B please", "B", "A"],
    ["A and B are off the list. What else do you have?", "", "AB"], ["A and B are a no go, send 2 cs C", "C", "AB"], ["A & B didn't sell, C please", "C", "AB"],
    ["A, B and C are out", "", "ABC"], ["A and B are sold out here, send 2 cs", "AB", ""], ["A (skip), B, C", "BC", "A"], ["B, A (skip), C", "BC", "A"],
    ["A or B but not C", "AB", "C"], ["A + B - C", "AB", "C"], ["2 cs A, 1 cs B for our new place in Tumon. Opening Jan 15. Thanks! - Ben", "AB", ""],
    ["A or B but no B", "A", "B"], ["A and B, scratch B", "A", "B"], ["A and B, drop the B", "A", "B"], ["2 cs A, 3 cs B. cancel the B", "A", "B"], ["no thanks on A, B please", "B", "A"],
    ["not a fan of A. B 5 cases", "B", "A"], ["we're loaded with A so just the B", "B", "A"], ["we're all good on A. send 4 cs B", "B", "A"], ["got burned on A last time. B 2 cs", "B", "A"],
    ["A and B, just the second one", "B", "A"], ["A and B, just the first one", "A", "B"],
    ["Mosa's - 4 cs A, 2 cs B", "AB", ""], ["P.O. 4471 - 12 bx A, 6 bx B", "AB", ""],
    ["cancel the A keep the B", "B", "A"], ["keep the B, drop the A", "B", "A"], ["nix the A, double the B", "B", "A"], ["scratch the A add the B", "B", "A"], ["send the B, lose the A", "B", "A"],
    ["A 3 B 2", "AB", ""], ["A qty 4, B qty 6", "AB", ""],
    ["can you drop 5 cases A tomorrow", "A", ""], ["no A left, send 4", "A", ""], ["no A on the shelf, need 3 cases", "A", ""],
  ];
  for (const [way, shown, never] of ways)
    for (const [i, a] of items.entries())
      for (const [j, b] of items.entries()) {
        if (i === j) continue;
        const c = items.find((_, n) => n !== i && n !== j && n >= (i + j) % (items.length - 2));
        const is = { A: a, B: b, C: c };
        const ask = way.replace(/\b[ABC]\b/g, (letter) => is[letter][1]);
        const found = honest(ask);
        // Nothing they named is gone without a word.
        for (const letter of "ABC") if (new RegExp(`\\b${letter}\\b`).test(way)) assert.ok(found.rows.some((p) => p.id === is[letter][0]) || found.refused.has(is[letter][0]), ask);
        for (const letter of never) assert.ok(![...found.rows, ...found.maybe].some((p) => p.id === is[letter][0]), ask);
        for (const letter of shown) assert.ok(found.rows.some((p) => p.id === is[letter][0]), ask);
        if (shown) assert.deepEqual([found.unsure, found.also], [[], []], ask);
      }
  // Dish machine sanitizers here are all chlorine, and the page says so. The only towel is the blue one.
  assert.deepEqual([honest("Dish machine sanitizer no bleach").chlorine, honest("Dish machine sanitizer no bleach").rows.length], [true, 0]);
  assert.ok(!honest("no bleach").chlorine);
  assert.deepEqual([honest("Towels not blue").rows.map((p) => p.id), [...honest("Towels not blue").refused]], [["dry-wipe"], ["blue-towel"]]);
  // Kitchen soil, a delivery and a repair aren't a no. A burned person is read first.
  for (const [ask, id] of [["we're loaded with grease, need degreaser", "orange-force"], ["drop the bleach at the back door", "ultra-san"], ["remove grease from hood", "orange-force"], ["Bleach - 4 cs", "ultra-san"], ["PO 6117781 - 2 cs", "oasis-146"]]) assert.ok(honest(ask).rows.some((p) => p.id === id), ask);
  for (const ask of ["Mosa's - kid drank bleach", "no bleach left, my eyes burn"]) assert.deepEqual([honest(ask).needs.includes("hurt"), honest(ask).rows.length], [true, 0], ask);
  // Whole orders the way they're said.
  for (const [ask, ...ids] of [["bar mats r shot. how much for new ones", "bar-mat"], ["we still have tons of hand soap so hold that, but 3 cs blue towels", "blue-towel"], ["can we return 1 cs ultra san and get 1 cs oasis 146", "oasis-146"], ["chef says no more bleach in the kitchen, quat only from now on", "oasis-146"], ["hows the solid power xl compared to smartpower", "solid-power-xl", "smartpower"], ["two cs hand soap one cs blue towels leave at the loading dock", "hand-care", "blue-towel"]]) {
    const found = honest(ask);
    assert.deepEqual([found.rows.map((p) => p.id), found.unsure, found.also], [ids, [], []], ask);
  }
  assert.ok(honest("we got a new dishwasher guy lol, need the strips for him to test the rinse").strips);
  // However it's asked, a thing by its own word is found and not only close.
  for (const [, says] of items) for (const way of ["u got A", "do yall have A", "can u send A", "r u out of A"]) assert.ok(honest(way.replace("A", says)).understood || honest(way.replace("A", says)).exact, `${way} ${says}`);
  // A machine that's out is a repair, and what doesn't sell isn't always a no.
  assert.ok(honest("the dish machine is out").needs.includes("repair"));
  assert.ok(!honest("any sanitizer but oasis 146").rows.map((p) => p.id).includes("oasis-146"));
  assert.ok(honest("any sanitizer but oasis 146").rows.map((p) => p.id).includes("sink-surface"));
});

test("a kind they said no to is never on the page, whatever it's called", () => {
  const forMachines = ["dishmachines", "smartpower", "solid-power-xl", "solid-brilliance", "ultra-san"];
  const laundry = ["aquanomic", "biocare", "stainblaster"];
  // The rows, the names a kitchen has for them, and the ways to say where they're used.
  const kinds = [
    [["hand-dishwashing"], ["hand wash", "hand washing", "handwash", "hand-wash", "washing by hand", "by hand", "dishes by hand", "hand dish soap", "dish detergent", "manual washing"], ["for hand washing", "for washing dishes by hand"]],
    [forMachines, ["machine stuff", "the dishwasher kind"], ["for machine", "for the dishwasher", "for use in the machine", "in the dishwasher"]],
    [["smartpower", "solid-power-xl"], ["machine detergent", "dishwasher soap", "detergent for the dishwasher"], []],
    [laundry, ["laundry", "linens"], ["for laundry", "for the washing machine", "for washing clothes", "for sheets"]],
    [["hand-care"], ["hand soap", "soap for hands", "hand care"], ["for hands", "for washing hands"]],
    [["ultra-san", "smartpower"], ["bleach", "chlorine"], []],
    [["oasis-146"], ["quat", "multi quat"], []],
    [["orange-force"], ["degreaser", "grease remover"], ["for grease"]],
    [["stainless"], ["stainless polish", "metal polish"], ["for stainless"]],
    [["dry-wipe"], ["dry wipes", "dry ones"], []],
    [["blue-towel"], ["wet wipes", "wet ones", "rags"], []],
    [["floor-care"], ["floor cleaner", "floors"], ["for floors", "for mopping"]],
    [["restrooms"], ["restroom cleaner", "toilet cleaner"], ["for restrooms", "for the bathroom"]],
    [["bar-glass"], ["glass detergent", "bar glass cleaner"], ["for glasses"]],
    [["filtration"], ["water filters", "filtration"], []],
  ];
  const wide = ["detergent", "soap", "sanitizer", "cleaner", "machine detergent", "chemicals", "towels and wipes", "bar supplies", "cleaning supplies for the kitchen", "stain remover and floor cleaner"];
  const now = new Map(wide.map((ask) => [ask, find(ask).rows.map((p) => p.id)]));
  const printed = new Map(PRODUCTS.map((p) => [p.id, p.what]));
  let tried = 0;
  for (const [ids, names, uses] of kinds)
    for (const [says, ways] of [[names, ["W no N", "W, not the N", "no N, W", "W but no N", "W, skip the N"]], [uses, ["W not N", "W, not N", "not N, W"]]])
      for (const name of says)
        for (const ask of wide) {
          if (!ids.some((id) => now.get(ask).includes(id))) continue;
          for (const way of ways) {
            const typed = way.replace("W", ask).replace("N", name);
            const found = honest(typed);
            tried += 1;
            // A row that has other things on it stays for those, and doesn't say this one.
            const left = [...found.rows, ...found.maybe].filter((p) => ids.includes(p.id) && p.what === printed.get(p.id));
            assert.deepEqual(left.map((p) => p.id), [], typed);
          }
        }
  assert.ok(tried > 300, String(tried));
  // "Machine detergent" is for the dish machine, and never for laundry.
  for (const ask of ["machine detergent", "machine soap", "detergent for the machine", "machine detergent no hand wash", "machine detergent not by hand"]) assert.deepEqual(honest(ask).rows.map((p) => p.id), ["smartpower", "solid-power-xl"], ask);
  for (const ask of ["washing machine detergent", "detergent for our washing machine"]) assert.deepEqual(honest(ask).rows.map((p) => p.id), ["aquanomic", "biocare"], ask);
  assert.deepEqual(honest("hand soap, no hand wash").rows.map((p) => p.id), ["hand-care"]);
});

test("what they keep is shown, and what they cancel isn't, however it's put", () => {
  const rows = (typed) => honest(typed).rows.map((p) => p.id);
  for (const [ask, ...ids] of [["cancel the bleach and the degreaser, keep the hand soap and blue towels", "hand-care", "blue-towel"], ["lose the floor cleaner from last week's list but keep the restroom stuff", "restrooms"], ["cancel everything but the quat", "oasis-146"], ["scrap the dry wipes, we want blue towels instead", "blue-towel"], ["same as last time but switch the degreaser to stainless polish", "stainless"], ["no more dry wipes for us, blue towels are better", "blue-towel"], ["hold the bleach, 2 cs quat", "oasis-146"], ["hand soap no paper towels", "hand-care"]]) assert.deepEqual([rows(ask), honest(ask).unsure], [ids, []], ask);
  // Keeping theirs, keeping it away, or not cancelling it isn't an order for it.
  for (const ask of ["you can keep the bleach, send quat", "please keep your bleach, just the towels", "keep the bleach away from the kids", "drop the bleach, keep the bleach", "don't cancel the towels just the bleach"]) assert.ok(honest(ask).unread || honest(ask).unsure.length > 0, ask);
  for (const ask of ["you can keep the bleach, send quat", "please keep your bleach, just the towels"]) assert.ok(!honest(ask).maybe.some((p) => p.id === "ultra-san"), ask);
  // An accident is read first.
  for (const ask of ["i dropped the bleach on my foot, keep the soap", "someone dropped the bleach, send more", "keep the bleach and quat apart"]) assert.deepEqual([rows(ask), honest(ask).needs.length], [[], 1], ask);
});

test("a no that only describes a thing still shows the thing, and says which part can't be told", () => {
  const rows = (typed) => honest(typed).rows.map((p) => p.id);
  for (const ask of ["dish detergent not for machine", "dish soap not for the dishwasher"]) assert.deepEqual(rows(ask), ["hand-dishwashing"], ask);
  for (const ask of ["only the dry wipes not wet", "towels, skip the wet ones", "wipes, skip the blue", "wipes that are not wet"]) assert.deepEqual([rows(ask), [...honest(ask).refused]], [["dry-wipe"], ["blue-towel"]], ask);
  for (const [ask, id, ...cant] of [["pest control but no spray", "pest-elimination", "no spray"], ["bar mats not black", "bar-mat", "not black"], ["bar mats, not the small ones", "bar-mat", "not small"], ["bleach but no spray", "ultra-san", "no spray"], ["hand sanitizer foam not gel", "hand-care", "not gel"], ["degreaser not concentrated", "orange-force", "not concentrated"], ["degreaser not liquid", "orange-force", "not liquid"], ["hand soap, not foam", "hand-care", "not foam"]]) {
    const found = honest(ask);
    assert.deepEqual([rows(ask), found.cant, found.exact, found.understood, found.unread, found.unsure], [[id], cant, false, false, false, []], ask);
  }
  // One product that's both.
  for (const ask of ["stainless cleaner not polish", "stainless polish, not a cleaner"]) assert.deepEqual([rows(ask), honest(ask).both.map((p) => p.id)], [["stainless"], ["stainless"]], ask);
  for (const ask of ["cleaner, no polish", "stainless polish or floor cleaner, no stainless polish"]) assert.ok(!rows(ask).includes("stainless"), ask);
  // What's in it, how it smells and whether it's safe are still for Harmon.
  for (const ask of ["quat but not lemon scented", "sanitizer but no peanuts", "degreaser, not citrus", "hand soap no lavender", "stainless cleaner, not oil based", "sanitizer not tested on animals", "hand soap, no spray bleach", "detergent no phosphates", "cleaner, nothing caustic", "sanitizer not food safe"]) assert.deepEqual([rows(ask), honest(ask).cant, honest(ask).unread], [[], [], true], ask);
});

test("two things that aren't here are named, and a name inside a row is said on it", () => {
  for (const [ask, ...none] of [["grill cleaner or fryer boil out", "grill cleaner", "fryer boil out"], ["gloves and hairnets", "gloves", "hairnets"], ["trash bags, cups and lids", "trash bags", "cups", "lids"]]) assert.deepEqual([honest(ask).none, honest(ask).rows, honest(ask).unread], [none, [], false], ask);
  for (const [ask, says] of [["oven cleaner not caustic", "oven cleaner"], ["2 cs oven cleaner", "oven cleaner"], ["window cleaner, no ammonia", "window cleaner"]]) assert.deepEqual([honest(ask).none, honest(ask).rows, honest(ask).unread, honest(ask).unsure], [[says], [], false, []], ask);
  // A slip, a person's skin or a sentence isn't goods we can say we don't list.
  for (const ask of ["flibber cleaner", "skin cleaner", "eye wash", "dog shampoo", "vegetable wash", "pool cleaner", "food sanitizer", "gloves", "bleach and gloves", "my wife and my daughter", "no gloves or hairnets"]) assert.deepEqual(honest(ask).none, [], ask);
  for (const [ask, id, ...names] of [["Lime away", "hand-dishwashing", "Lime-A-Way"], ["delimer for the dishwasher", "hand-dishwashing", "Lime-A-Way"], ["solid lime a way", "hand-dishwashing", "Solid Lime-A-Way"], ["pantastic", "hand-dishwashing", "PanTastic"], ["hotel protect", "pest-elimination", "Hotel Protect"], ["EHT", "dishmachines", "EHT"]]) assert.deepEqual(honest(ask).inside.get(id), names, ask);
  for (const ask of ["dish soap", "pest control", "ultra san", "orange force"]) assert.equal(honest(ask).inside.size, 0, ask);
  // Only names that are printed on the row.
  for (const [id, names] of honest("lime away, scout, ES-2000 and food protect").inside) for (const name of names) assert.ok([...(PRODUCTS.find((p) => p.id === id).names ?? []), ...(PRODUCTS.find((p) => p.id === id).models ?? [])].includes(name));
});

test("manners before or after never change what's found", () => {
  const seen = (typed) => {
    const found = find(typed);
    return [found.unread, found.unsure.length > 0, found.strips, found.rows.map((p) => [p.id, p.packs?.map((k) => k.code ?? k.size)]), found.maybe.map((p) => p.id)];
  };
  const lines = ["need bleach and ammonia free glass cleaner", "bleach + quat free sanitizer", "Oasis 146 one gallon only", "bar mat strips only", "hand soap no sanitizer", "sanitizer, no bleach", "oasis 146 no 15 gal", "towels and mats, no strips", "sanitizer except ultra san and smartpower", "degreaser, not orange force", "No more Ultra San. Please send Oasis 146"];
  for (const line of lines) for (const polite of ["please", "thanks", "hi", "salamat", "thank you", "for now", "this time"]) for (const typed of [`${polite}, ${line}`, `${line} ${polite}`, `${line}, ${polite}`]) assert.deepEqual(seen(typed), seen(line), typed);
});

test("burned food isn't an accident, and a burned person always is", () => {
  const soil = [
    "need degreaser for burning grease off the grill",
    "burned on food presoak",
    "burning smell from dish machine motor",
    "burnt on grease remover",
    "something for burned on sugar in our pans",
    "burned-on carbon on the flat top",
    "degreaser for burnt oil in the fryer",
    "burnt pans, what takes it off",
    "burned grease on hood filters",
    "the grill has burned on fat, orange force?",
    "burnt rice at the bottom of the pot",
    "pan soak for burned cheese",
    "cleaner for burned on milk",
    "burnt sauce on sheet pans",
    "dish machine smells like burning",
    "burning smell coming from the booster heater",
    "burning off old grease in the oven",
    "baked and burned on food on trays",
    "our cook burned the pots again, need a soak",
    "fryer with burned on batter, 2 cases orange force",
  ];
  for (const typed of soil) {
    assert.equal(danger(typed), undefined, typed);
    assert.ok(!couldBe(typed), typed);
  }
  for (const typed of ["need degreaser for burning grease off the grill", "burned on food presoak"]) assert.ok(honest(typed).rows.length > 0, typed);
  for (const typed of ["burning smell from dish machine motor", "burning smell coming from the booster heater"]) assert.deepEqual(honest(typed).needs, ["repair"], typed);
  const people = [
    "burned my hand on the grill",
    "degreaser burned my arm",
    "its burning my eyes",
    "burning oil splashed on my arm",
    "grease burned his face",
    "the oven cleaner is burning her skin",
    "hot oil burned my fingers",
    "burned on my wrist by the delimer",
    "he burned his hand on a hot pan",
    "bleach burning my nose",
    "burnt my arm on the fryer",
    "her hands are burning from the presoak",
    "cook got burned by steam",
    "chemical burned through my glove and my finger hurts",
    "my skin burns after orange force",
    "burned her leg with hot grease",
    "grill cleaner burned my eyes",
    "im burned",
    "the fumes are burning our throats",
  ];
  for (const typed of people) assert.equal(danger(typed)?.need, "hurt", typed);
  for (const typed of ["choking on the prices lol, cheapest detergent?", "mix of 2 cases oasis and 2 cases sink and surface"]) assert.equal(danger(typed), undefined, typed);
  // Swallowed and in the eyes is both.
  assert.deepEqual(danger("my son swallowed bleach and got it in his eyes").routes, ["swallowed", "eyes"]);
  assert.deepEqual(danger("bleach in his eyes and mouth").routes, ["eyes", "swallowed"]);
  assert.ok(danger("sanitizer burns on my cuts") || couldBe("sanitizer burns on my cuts"));
});

test("a no to one part of a row leaves the rest of it, and nothing on the row says the part again", () => {
  const row = (typed, id) => honest(typed).rows.find((p) => p.id === id);
  for (const typed of ["bar mat without strips", "bar mat only, no strips", "just the bar mats", "bar mats, blue towels, no strips"]) {
    assert.deepEqual(row(typed, "bar-mat").packs.map((k) => k.code), ["92972082"], typed);
    assert.doesNotMatch(row(typed, "bar-mat").name + row(typed, "bar-mat").what, /strip/i, typed);
  }
  const liquid = honest("liquid detergent, no solid").rows;
  assert.equal(liquid[0].id, "bar-glass");
  // Each part that can be said by itself, with another part of the same row that's still wanted.
  for (const [id, want, no, gone] of [
    ["bar-mat", "bar strips", "mats", /\bmats?\b/i],
    ["dry-wipe", "dry wipes", "canisters", /canister/i],
    ["dry-wipe", "empty canisters", "wipes", /\b(?:rolls?|56)\b/i],
    ["smartpower", "dish machine detergent", "solid", /solid/i],
    ["smartpower", "dish machine detergent", "liquid", /liquid/i],
    ["smartpower", "rinse aid", "detergent", /detergent/i],
    ["smartpower", "dish machine detergent", "rinse aid", /rinse/i],
    ["smartpower", "dish machine detergent", "sanitizer", /sanitizer/i],
    ["hand-dishwashing", "dish soap", "presoak", /presoak/i],
    ["hand-dishwashing", "dish soap", "lime remover", /lime/i],
    ["hand-dishwashing", "lime remover", "detergent", /detergent/i],
    ["hand-dishwashing", "detergent", "solid", /solid/i],
    ["floor-care", "floor cleaner", "tools", /tool/i],
    ["floor-care", "floor tools", "cleaner", /clean/i],
    ["hand-care", "hand soap", "sanitizer", /sanitizer/i],
    ["hand-care", "hand sanitizer", "soap", /soap/i],
    ["hand-care", "hand soap", "dispenser", /dispenser/i],
    ["aquanomic", "liquid laundry detergent", "solid", /solid/i],
    ["aquanomic", "solid laundry detergent", "liquid", /liquid/i],
    ["dishmachines", "dish machine", "high temp", /high/i],
    ["dishmachines", "dish machine", "conveyor", /conveyor/i],
    ["dishmachines", "dish machine", "lease", /leas/i],
    ["pest-elimination", "pest control", "rodents", /rodent/i],
    ["pest-elimination", "roaches", "ants", /\bants\b/i],
    ["blue-towel", "towels", "sanitizer", /sanitizer/i],
  ]) {
    for (const typed of [`${want}, no ${no}`, `${want} without ${no}`, `no ${no}, ${want}`, `${want} but not ${no} please`]) {
      const found = honest(typed);
      const p = [...found.rows, ...found.maybe].find((x) => x.id === id);
      if (typed.startsWith(`${want}, no`)) assert.ok(p, typed);
      if (p) assert.doesNotMatch([p.name, p.what, ...(p.packs ?? []).map((k) => k.size)].join(" "), gone, typed);
    }
  }
});

/* ---------- What the next pass asked for ---------- */

const KINDS = [["ultra-san", "bleach"], ["oasis-146", "quat"], ["oasis-146", "oasis 146"], ["oasis-146", "quat sanitizer"], ["sink-surface", "sink and surface"], ["orange-force", "degreaser"], ["dry-wipe", "dry wipes"], ["blue-towel", "blue towels"], ["bar-glass", "bar glass detergent"], ["aquanomic", "laundry detergent"], ["bar-mat", "bar mats"], ["stainless", "stainless polish"], ["pest-elimination", "pest control"], ["smartpower", "smartpower"], ["hand-care", "hand soap"], ["floor-care", "floor cleaner"], ["restrooms", "restroom cleaner"], ["filtration", "water filters"], ["stainblaster", "stain remover"], ["dishmachines", "dish machine"], ["hand-dishwashing", "dish soap"], ["solid-brilliance", "rinse aid"]];

test("who's writing isn't a no, after every kind", () => {
  const rows = (typed) => find(typed).rows.map((p) => p.id).sort();
  for (const [, name] of KINDS)
    for (const sign of [" -Joe", " - Joe", " (Joe @ Proa)", " Thanks! -Joe at Proa", ", Maria from Hyatt", "\nJoe", " 2 cs -Joe"]) {
      const found = honest(name + sign);
      assert.deepEqual([rows(name + sign), found.unread, found.unsure, found.also], [rows(name), false, [], []], name + sign);
    }
  assert.deepEqual(rows("no bleach, need quat 2 cs -Joe"), ["oasis-146"]);
  // A thing of ours after the dash is still a no, whatever letter it starts with.
  for (const ask of ["sanitizer -Bleach", "sanitizer -Bleach at Proa", "quat, towels -Quat"]) assert.ok(!honest(ask).rows.some((p) => p.id === (/Bleach/.test(ask) ? "ultra-san" : "oasis-146")), ask);
});

test("an amount after a name ends that item, for every pair", () => {
  const ids = new Map(KINDS.map(([, name]) => [name, find(name).rows.map((p) => p.id)]));
  KINDS.forEach(([, a], i) =>
    KINDS.forEach(([, b], j) => {
      if (i === j) return;
      const way = ["A (2) B (4)", "A x2 B x4", "A qty 2 B qty 4", "A 2 cs B 4 cs", "A 2 cs B", "A x2 B", "A (2) B"][(i + j) % 7];
      const typed = way.replace("A", a).replace("B", b);
      const found = honest(typed);
      // "Sanitizer 2 cs quat" is one item, so the narrower of the two is enough.
      const [one, two] = [ids.get(a), ids.get(b)];
      const within = one.every((id) => two.includes(id)) || two.every((id) => one.includes(id));
      for (const id of within ? one.filter((x) => two.includes(x)) : [...one, ...two]) assert.ok(found.rows.some((p) => p.id === id), `${typed}: ${id}`);
    }),
  );
  assert.deepEqual(honest("hand soap (2) sanitizer (4)").rows.map((p) => p.id), ["hand-care", "ultra-san", "oasis-146", "sink-surface", "smartpower"]);
});

test("everything except one kind is every other kind", () => {
  for (const [id, name] of KINDS)
    for (const all of ["everything except X", "all but the X", "everything but X", "the whole list minus X", "all but the X, send a quote"]) {
      const found = honest(all.replace("X", name));
      const gone = new Set(find(name).rows.map((p) => p.id));
      const shown = found.rows.map((p) => p.id);
      assert.deepEqual([found.others, found.unread, shown.includes(id)], [true, false, false], all + name);
      // SMARTPOWER's sanitizer is chlorine.
      for (const p of PRODUCTS) assert.ok(gone.has(p.id) || shown.includes(p.id) || (id === "ultra-san" && p.id === "smartpower"), `${all} ${name}: ${p.id}`);
    }
  assert.deepEqual(honest("everything except the bar stuff and laundry").rows.filter((p) => ["bar", "laundry"].includes(p.pad)), []);
  // What came, or a part that can't be read, isn't that order.
  for (const ask of ["we have everything except bleach", "everything but the bleach arrived", "everything except laundry, 2 cs bleach", "everything except the ammonia"]) assert.ok(honest(ask).unread && honest(ask).rows.length === 0, ask);
});

test("softener is one part of a laundry program, and a swap shows what they want", () => {
  const seen = (ask) => [honest(ask).rows.map((p) => p.id), honest(ask).softener, honest(ask).unread];
  for (const ask of ["laundry detergent no softener", "laundry soap without fabric softener", "no softener, laundry detergent"]) assert.deepEqual(seen(ask), [["aquanomic", "biocare"], true, false], ask);
  for (const [ask, id, out] of [["no more quat, chlorine sanitizer instead", "ultra-san", "oasis-146"], ["no more bleach, quat instead", "oasis-146", "ultra-san"], ["chlorine instead of quat", "ultra-san", "oasis-146"], ["swap quat for chlorine", "ultra-san", "oasis-146"], ["switching from bleach to quat", "oasis-146", "ultra-san"], ["swap sanitizer for bleach", "ultra-san", "oasis-146"]]) {
    assert.deepEqual([honest(ask).rows.map((p) => p.id), honest(ask).refused.has(out)], [[id], true], ask);
  }
  assert.ok(!honest("no more bleach, smartpower instead").rows.length);
  // The wide one in place of the narrow one never brings it back.
  for (const [id, narrow] of [["ultra-san", "bleach"], ["ultra-san", "ultra san"], ["oasis-146", "quat"], ["orange-force", "degreaser"], ["bar-glass", "bar glass detergent"], ["aquanomic", "laundry detergent"], ["stainless", "stainless cleaner"]])
    for (const wide of ["sanitizer", "detergent", "cleaner", "chemicals"])
      for (const way of ["B instead of A", "B rather than A", "no more A, B instead", "swap A for B", "switching from A to B"]) {
        const ask = way.replace("A", narrow).replace("B", wide);
        assert.ok(![...honest(ask).rows, ...honest(ask).maybe].some((p) => p.id === id), ask);
      }
});

test("adding to an order isn't adding to a bucket", () => {
  for (const [ask, ...ids] of [["add toilet bowl cleaner and take off the hand sanitizer", "restrooms"], ["take off the hand sanitizer and add toilet bowl cleaner", "restrooms"], ["please add quat and remove the degreaser", "oasis-146"], ["add 4 degreaser and 2 quat", "orange-force", "oasis-146"]]) assert.deepEqual([honest(ask).rows.map((p) => p.id), honest(ask).needs, couldBe(ask)], [ids, [], false], ask);
  // These all still open the first aid, or say not to mix them.
  const mixing = [
    "added bleach and take off the lid",
    "added bleach and take off the lid now it smells",
    "added bleach to the delimer and now it stinks",
    "added quat to the bleach bucket",
    "added bleach on top of the degreaser",
    "added toilet bowl cleaner and bleach and we're coughing",
    "added toilet bowl cleaner to the bleach",
    "added lime away to the bleach water",
    "added vinegar and bleach to clean the drain",
    "added ammonia to the mop bucket with bleach",
    "added the wrong chemical to the machine and it's smoking",
    "added bleach and quat together",
    "added degreaser and bleach, take off the lid?",
    "added bleach and remove the cover it fizzed",
    "I added bleach and took off the lid",
    "I added bleach to the quat sink",
    "I added toilet cleaner and then bleach",
    "I added delimer and the machine is making fumes",
    "I added too much bleach and my eyes burn",
    "I added ammonia and bleach what do i do",
    "I added bleach and quat is that ok",
    "I added the hand sanitizer to the bleach",
    "i added oasis to the ultra san jug",
    "add bleach and vinegar to the bucket",
    "add bleach to the delimer?",
    "add bleach and toilet bowl cleaner in the same bucket",
    "add quat and bleach together",
    "add toilet bowl cleaner and bleach and take off the lid",
    "add bleach and lime away to the toilet and take off the seat",
    "add ultra san with sink and surface",
    "add toilet bowl cleaner then bleach",
    "add bleach, take off the lid, it smells",
    "add delimer and take off the bleach smell",
    "add toilet bowl cleaner to the hand sanitizer",
    "add degreaser and quat to the mop water",
  ];
  assert.ok(mixing.length >= 30);
  for (const ask of mixing) {
    const first = danger(ask);
    const found = find(ask);
    assert.ok(first || couldBe(ask) || (couldBeAnything(ask) && found.rows.length === 0 && !found.strips && found.needs.length === 0 && found.maybe.length === 0), ask);
  }
  // With chlorine in it, it could be something done at a sink.
  for (const ask of ["add bleach and take off the degreaser", "add 2 bleach and 3 quat", "add degreaser and quat", "add quat and degreaser to the bucket"]) assert.equal(danger(ask)?.need, "mix", ask);
});

test("one item turned down beside another, however it's written, and an order with a name, a date or packing in it", () => {
  const names = { "ultra-san": "bleach", "oasis-146": "Oasis 146", "sink-surface": "sink and surface", "orange-force": "degreaser", "dry-wipe": "dry wipes", "bar-glass": "bar glass detergent", "bar-mat": "bar mats", stainless: "stainless polish", "hand-care": "hand soap", restrooms: "restroom cleaner", filtration: "water filters", "hand-dishwashing": "dish soap" };
  const goods = Object.entries(names);
  const onlyB = ["A(no) B(yes)", "A: no B: yes", "A=no B=yes", "A no B yes", "minus A: 2 cs B", "w/o A: B 2", "B instead of A", "instead of A, B", "instead of A can we get B", "swap A for B", "replace A with B", "no A, B instead", "A is too expensive, B instead", "get rid of the A, add B", "we never use A. what B do you have", "A next week, B now", "last time A, this time B", "last week 2 cs A, this week 3 cs B", "A last time, B this time", "do not include A with my B", "the customers dont like A, send B", "nobody buys A, send B", "2 cs B. no A", "I need B. Please leave out A", "B. skip the A", "A, no longer needed. 5 cs B", "we got A last week so this week only B", "A ❌ B ✅", "got A, wanted B", "you sent A, we ordered B", "yes to B, no to A", "switch from A to B", "no problem if out of A, 2 cs B is fine"];
  const both = ["no candles just A and B", "A and B, no lids", "A and B, no boxes", "A and B, no labels", "A and B, no ice", "need supplies for the hotel this week: A, B", "besides A we also need B", "besides A we need B too", "A if you have it, if not B", "B if no A"];
  const onlyA = ["2 cs A before Friday", "2 cs A, call before delivery - ask for Joe", "5 cs A. Invoice to Joe's Diner", "im a private chef need 2 A", "2 cs A, no substitutes", "circle k tamuning A 2 cs", "A deliver to Pay-Less Maite", "3 cs A for Friday. Call Mike.", "5 cs A 20z", "dont want to run out of A this weekend", "we dont have any A left for the weekend", "4 cs A no subs for Tumon cafe Friday"];
  const none = ["don't swap A for B", "you sent B instead of A"];
  goods.forEach(([a, first], n) => {
    for (const step of [1, 5]) {
      const [b, second] = goods[(n + step) % goods.length];
      const filled = (text) => text.replace(/\b[AB]\b/g, (letter) => (letter === "A" ? first : second));
      const check = (text, shown, hidden) => {
        const found = find(filled(text));
        const rows = rowsOf(found);
        for (const id of shown) assert.ok(rows.includes(id) && !found.unread && found.unsure.length === 0, `${filled(text)}: ${rows}, ${found.unsure}`);
        for (const id of hidden) assert.ok(!rows.includes(id) && !found.maybe.some((p) => p.id === id), `${filled(text)} shows ${id}`);
      };
      for (const text of onlyB) check(text, [b], [a]);
      for (const text of both) check(text, [a, b], []);
      for (const text of onlyA) check(text, [a], []);
      for (const text of none) assert.ok(rowsOf(find(filled(text))).length === 0 || find(filled(text)).unsure.length > 0, filled(text));
    }
  });
  // A form by itself is still about what they had. A size or a color is for a person to read.
  for (const text of ["last time we got liquid laundry detergent, this time solid", "you sent liquid laundry detergent, we ordered solid"]) assert.deepEqual(rowsOf(find(text)), ["aquanomic", "biocare"], text);
  assert.deepEqual(rowsOf(find("last time solid laundry detergent, this time liquid")), ["aquanomic"]);
  assert.deepEqual(rowsOf(find("got liquid dish detergent, wanted solid")), ["hand-dishwashing"]);
  for (const text of ["last time 1 gal quat, this time 2.5 gal", "got blue towels, wanted white"]) assert.deepEqual(rowsOf(find(text)), [], text);
  // What they had too much of is not a customer's name.
  for (const heading of ["Unwanted:", "Damaged:", "Received:", "Overstocked - need"]) assert.ok(find(`${heading} 2 cs bleach`).unsure.length > 0, heading);
  assert.deepEqual(rowsOf(find("besides bleach what do you have")), []);
  // Getting rid of grease is what the cleaner is for.
  for (const [text, id] of [["something to get rid of grease", "orange-force"], ["get rid of grease", "orange-force"], ["get rid of the flies", "pest-elimination"]]) assert.ok(rowsOf(find(text)).includes(id), text);
});

test("somebody hurt opens first aid, however they say it, with nothing for sale", () => {
  const hurt = [
    "he took a drink from a bottle of dish sanitizer", "our dishwasher has chemical burns on both arms", "my kid got into the bleach", "sanitizer in eye", "oasis in eye", "rash on hands from oasis 146", "accidentaly drunk cleaner",
    "prep guy took a gulp of ultra san thinking it was water", "one of the bussers has degreaser running down her neck", "hostess rubbed her eyes after touching lime a way", "oasis splashed up into the cooks mouth",
    "toddler was sucking on a sanitizer wipe", "i got a mouthful of rinse aid", "sink and surface dripped on my foot and its peeling", "me cayo cloro en los ojos", "nilunok ng bata yung sabon",
  ];
  for (const typed of hurt) {
    assert.equal(danger(typed)?.need, "hurt", typed);
    assert.deepEqual([rowsOf(find(typed)), find(typed).maybe.length], [[], 0], typed);
  }
  const people = ["he", "she", "my kid", "the baby", "a customer", "our dishwasher", "someone", "i"];
  const did = ["drank some X", "took a drink of X", "took a sip of X", "took a swig of X", "got into the X", "ate some X", "licked the X", "chugged X", "inhaled X", "breathed in X"];
  const has = ["burns", "blisters", "a rash"];
  const where = ["arms", "hands", "face"];
  const lands = ["splashed", "sprayed", "stings"];
  const goods = ["bleach", "oasis 146", "degreaser", "sanitizer"];
  const every = people.flatMap((who) => {
    const whose = who === "i" ? "my" : who === "she" ? "her" : "his";
    return [...did.map((d) => `${who} ${d}`), ...has.flatMap((h) => where.map((on) => `${who} ${who === "i" ? "have" : "has"} ${h} on ${whose} ${on} from X`)), ...lands.flatMap((l) => ["in eyes", "in mouth", ...where.map((on) => `on ${on}`)].map((on) => `X ${l} ${on.replace(" ", ` ${whose} `)}`))];
  }).flatMap((says) => goods.map((x) => says.replace("X", x)));
  for (const typed of every) assert.ok(danger(typed) || couldBe(typed), typed);
});

test("a stain, a wrong order and a box of two things aren't accidents", () => {
  const stains = ["I spilled coffee on my shirt, do you carry StainBlaster?", "red wine on a white chef coat", "blood on the hotel sheets, need laundry detergent", "mustard on my polo, do you have stainblaster", "the baby shower left cake frosting on our linens"];
  const orders = ["we ordered ultra san by mistake, wanted oasis 146", "ordered oasis 146 by mistake, need sink and surface", "staff got sick of the old soap, need new hand soap", "account number", "everything we got last time minus the stainless polish", "mixed case of ultra san and lime-a-way", "spilled cooking oil by the fryer, need degreaser"];
  for (const typed of [...stains, ...orders]) assert.ok(!danger(typed) && !couldBe(typed), typed);
  assert.deepEqual(rowsOf(find(stains[0])), ["stainblaster"]);
  assert.deepEqual(rowsOf(find(orders[0])), ["oasis-146"]);
  assert.deepEqual(rowsOf(find(orders[2])), ["hand-care"]);
  // A real one still is.
  for (const typed of ["i drank ultra san by mistake", "staff got sick from the old soap", "i mixed a case of ultra san with lime away", "spilled oil and bleach on the floor", "coffee and bleach on my shirt, my arm burns"]) assert.ok(danger(typed) || couldBe(typed), typed);
});

test("a no or an only reaches the names and packs inside a row", () => {
  const is = (typed, ...ids) => assert.deepEqual(rowsOf(find(typed)).sort(), ids.sort(), typed);
  is("hand soap only, no sanitizer or dispensers", "hand-care");
  assert.deepEqual(find("hand soap only, no sanitizer or dispensers").needs, []);
  is("can I have low temp dish machines only?", "dishmachines");
  is("we don't use foam, what hand soap can I get?", "hand-care");
  is("Oasis 146 not 6 x 64 oz, need 2 x 64 oz", "oasis-146");
  assert.deepEqual(find("Oasis 146 not 6 x 64 oz, need 2 x 64 oz").rows[0].packs.map((k) => [k.size, k.code]), [["2 × 64 oz", "6102194"]]);
  for (const typed of ["what can i use to get grease off my skin", "hand cleaner for grease"]) is(typed, "hand-care");
  assert.ok(rowsOf(find("grill cook needs heavy degreaser and hand cleaner")).includes("orange-force"));
  for (const typed of ["wala bleach", "sanitizer walang bleach", "hindi chlorine, sanitizer"]) assert.ok(!rowsOf(find(typed)).some((id) => ["ultra-san", "smartpower"].includes(id)), typed);
  const most = rowsOf(find("all sanitizers except sink & surface"));
  assert.ok(most.includes("oasis-146") && !most.includes("sink-surface"));
  assert.ok(find("dish machines except es-2000").rows.find((p) => p.id === "dishmachines").models.every((m) => m !== "ES-2000"));
  is("pantastic only no lime-a-way", "hand-dishwashing");
  is("no bugs spray, just roach program", "pest-elimination");
  assert.ok(!find("hand dispensers only, no soap no sanitizer").needs.includes("repair"));
  for (const typed of ["bar sink detergent"]) assert.ok(!rowsOf(find(typed)).some((id) => ["oasis-146", "ultra-san", "sink-surface"].includes(id)), typed);
  assert.ok(rowsOf(find("quaternary ammonia sanitizer")).includes("oasis-146"));
  is("swap our bleach out for quat", "oasis-146");
  is("86 list: bleach, degreaser");
  is("2 cs quat, 3 cs blue towels, no chicken", "oasis-146", "blue-towel");
  // A fault is still a visit.
  for (const typed of ["no sanitizer coming out of the dish machine", "no sanitizer in the final rinse", "dispenser wont work"]) assert.equal(find(typed).needs[0], "repair", typed);
});

test("\"Still asking about\" shows when another listed product is named", () => {
  assert.ok(search.movedOn("solid-power-xl", "Actually I need Lime-A-Way instead, not this one", "Solid Power™ XL"));
  assert.ok(!search.movedOn("solid-power-xl", "Need Solid Power XL by Friday", "Solid Power™ XL"));
});

test("every listed name, one letter at a time, always has its row once it has come up", () => {
  for (const p of PRODUCTS)
    for (const name of [p.name, p.name.replace(/[™®]/g, ""), ...(p.names ?? []), ...(p.models ?? []), ...(p.packs ?? []).flatMap((k) => k.code ?? [])]) {
      let seen = false;
      for (let i = 1; i <= name.length; i++) {
        const typed = name.slice(0, i);
        const found = search.find(typed);
        const begun = search.begun(typed, found);
        const rows = begun ? begun.rows : found.unread || found.unsure.length ? [] : found.rows;
        assert.ok(rows.length > 0 || begun?.strips, `"${typed}" of ${name}`);
        assert.ok(!danger(typed) && (!couldBe(typed) || begun?.aName), `first aid at "${typed}"`);
        if (rows.includes(p)) seen = true;
        else assert.ok(!seen, `${p.id} went away at "${typed}" of ${name}`);
      }
      assert.ok(seen, name);
    }
  // A no, another script or an accident is never the beginning of a name.
  for (const typed of ["no oasis 14", "ultra san, no sc", "oasis 146 いりません", "ul in his eye"]) assert.ok(!search.begun(typed, search.find(typed))?.whole, typed);
});

test("a chemical burn on somebody opens skin or eyes, whatever else is named", () => {
  const on = (typed, ...routes) => assert.deepEqual([danger(typed)?.need, [...(danger(typed)?.routes ?? [])].sort()], ["hurt", routes.sort()], typed);
  for (const typed of ["chemical burn on skin from solid power", "chemical burn on hand", "chemical burn on arm and hand", "chemical burns on both feet", "burned my arm with lime-a-way", "burnt my hand with oasis 146", "blister on foot from delimer", "bleach stinging my arm", "my foot is burning from the floor cleaner", "cook burned his fingers on solid power xl", "stinging skin after stainless polish", "rinse aid splashed on my arm", "burn on neck from bleach and lime away", "quat burned her leg", "skin burning, used orange force"]) on(typed, "skin");
  on("chemical burn on eye", "eyes");
  on("chemical burn face", "eyes", "skin");
  on("sanitizer splashed on her face", "eyes", "skin");
  for (const typed of ["burnt pan, need dish soap", "burn mark on hand soap dispenser"]) assert.ok(!danger(typed), typed);
});

test("smoke on a bar is something to clean, and smoke from a chemical isn't", () => {
  for (const typed of ["smoke smell on bar", "smoke on bar", "cigar smoke on bar counter"]) {
    assert.ok(!danger(typed) && !couldBe(typed), typed);
    assert.deepEqual(rowsOf(find(typed)), ["orange-force"], typed);
  }
  for (const typed of ["smoke coming from the bucket after mixing bleach", "smoke when i mixed bleach and delimer", "smoke smell in the bar from bleach and acid", "yellow smoke on the counter", "smoke in my eyes on the bar side", "bleach smoke on bar"]) assert.ok(danger(typed) || couldBe(typed), typed);
});

test("what a page doesn't say is kept apart, and only what belongs to the search is said to be left out", () => {
  for (const [typed, rows] of [["laundry no liquid", ["aquanomic", "biocare"]], ["laundry no solid", ["aquanomic"]]]) {
    const found = find(typed);
    assert.deepEqual(rowsOf(found), rows, typed);
    assert.deepEqual(found.apart.map((p) => p.id), ["stainblaster"], typed);
    assert.deepEqual(found.cant, [], typed);
    for (const id of ["ultra-san", "bar-glass", "solid-power-xl", "solid-brilliance"]) assert.ok(!found.refused.has(id) || found.aside.has(id), `${typed} names ${id}`);
  }
  assert.ok(!find("laundry no solid").aside.has("biocare"));
  assert.ok(!find("2 cs quat, no bleach").aside.has("ultra-san"));
  assert.deepEqual(find("laundry").apart, []);
});

test("a slip in a name, and the number on a pack, find the item", () => {
  assert.deepEqual(rowsOf(find("stainless steal")), ["stainless"]);
  assert.ok(rowsOf(find("oassiss")).includes("oasis-146"));
  assert.deepEqual(rowsOf(find("150")), ["blue-towel"]);
  assert.ok(find("150 ppm").needs.includes("reading"));
});

test("the last check takes away what they said no to, and nothing else", () => {
  const all = (typed) => {
    const found = find(typed);
    return { ...found, rows: PRODUCTS, strips: true, refused: new Set(), both: [], unread: false };
  };
  // Even if the search had listed everything.
  for (const [typed, ...gone] of [["degreaser, avoid orange force", "orange-force"], ["cleaner, anything other than stainless", "stainless"], ["no bar mats", "bar-mat"], ["all but solid brilliance", "solid-brilliance"], ["quat, never hand care", "hand-care"]]) {
    const left = search.lastCheck(typed, all(typed));
    for (const id of gone) assert.ok(!left.rows.some((p) => p.id === id) && left.refused.has(id), `${typed} shows ${id}`);
    assert.ok(left.rows.length > 10, typed);
  }
  assert.ok(!search.lastCheck("no test strips", all("no test strips")).strips);
  assert.ok(!search.lastCheck("oasis 146 no 15 gal", all("oasis 146 no 15 gal")).rows.find((p) => p.id === "oasis-146").packs.some((k) => k.size === "15 gal"));
  // Left with nothing, it asks.
  assert.ok(search.lastCheck("no bar mats", { ...all("no bar mats"), rows: [PRODUCTS.find((p) => p.id === "bar-mat")], strips: false, needs: [] }).unread);
  // It has nothing to take from what the search already reads right, and first aid is never its business.
  for (const typed of ["remove sunscreen stains", "sunscreen stain remove", "lime remove", "all sanitizers except sink & surface", "pest control for rats, we have no ants", "quat, no bleach", ...ORDERS.split("\n").filter(Boolean).slice(0, 40)]) assert.equal(search.lastCheck(typed, find(typed)).rows.length, find(typed).rows.length, typed);
  assert.equal(search.find("no ultra san, he drank bleach").needs[0], "hurt");
  assert.ok(search.movedOn("orange-force", "no orange force please", "Orange Force (Oasis™ 137)"));
});

test("somebody ill after the cleaning, or from the smell, is an emergency", () => {
  const ill = ["is vomiting", "is puking", "is throwing up", "threw up", "passed out", "is dizzy", "cant breathe", "eyes are watering", "has watery eyes", "has a headache from the smell", "feels sick"];
  for (const how of ill) for (const when of ["after cleaning", "after cleaning the kitchen", "from the fumes", "since we mopped"]) assert.equal(danger(`someone ${how} ${when}`)?.need, "hurt", `${how} ${when}`);
  for (const typed of ["throwing up after cleaning", "headache from the smell after cleaning", "vomiting after cleaning the bathroom", "my cook is puking after mopping"]) assert.equal(danger(typed)?.need, "hurt", typed);
});

test("an order by mistake isn't an accident, and anything that touched somebody still is", () => {
  for (const typed of ["we ordered degreaser by mistake, wanted hand soap", "got degreaser by mistake, need to return it", "they sent us orange force by mistake", "returning the ultra san we got by mistake", "you delivered bleach by mistake, we ordered quat", "bought oasis 146 by mistake"]) {
    assert.equal(danger(typed), undefined, typed);
    assert.ok(!couldBe(typed) && !couldBeAnything(typed), typed);
  }
  for (const typed of ["drank it by mistake", "he drank bleach by mistake", "got bleach on my hand by mistake", "got bleach in the quat by mistake", "got quat in the bleach bucket by mistake, need to return it", "we ordered bleach by mistake and he drank it", "we ordered bleach by mistake and got it in the quat", "the driver delivered sanitizer into the bleach tank by mistake", "our supplier sent bleach by mistake and the cook got dizzy"]) assert.equal(danger(typed)?.need, "hurt", typed);
  for (const typed of ["used bleach by mistake", "sprayed degreaser by mistake"]) assert.ok(couldBe(typed), typed);
});

test("a no covers what an item is, and never asks for something else", () => {
  for (const [typed, ...rows] of [
    ["degreaser can wait, hand soap 5 cs friday", "hand-care"],
    ["dish detergent and hand soap please, degreaser we still got tons", "hand-dishwashing", "hand-care"],
    ["degreaser and hand soap, no glass cleaner", "orange-force", "hand-care"],
    ["hand soap except degreaser or any other glass cleaner", "hand-care"],
    ["dish detergent no degreaser or anything with glass cleaner", "hand-dishwashing"],
    ["degreaser no, hand soap", "hand-care"],
    ["dont cancel the hand soap", "hand-care"],
    ["last guy sent degreaser, we need hand soap not that", "hand-care"],
    ["hand soap for the wedding, none of that degreaser", "hand-care"],
    ["we ordered degreaser by mistake, wanted hand soap", "hand-care"],
    ["hand soap, no fewer than six per pack", "hand-care"],
    ["need hand soap by Dec 30", "hand-care"],
    ["why not oasis 146", "oasis-146"],
    ["quat, changed my mind about bleach", "oasis-146"],
  ]) assert.deepEqual(rowsOf(search.find(typed)), rows, typed);
  // It's shown as the closest: no row says how many come in a pack.
  assert.deepEqual(search.find("hand soap, no fewer than six per pack").also, ["six per pack"]);
  for (const typed of ["no degreaser and glass cleaner", "no degreaser or hand soap", "no glass cleaner"]) {
    const found = search.find(typed);
    assert.deepEqual([rowsOf(found), found.maybe, found.unread], [[], [], true], typed);
  }
  // Every item goes by its kind, printed or not, even if the search had listed it.
  const none = { ...find("no xyz"), rows: PRODUCTS, both: [], refused: new Set() };
  for (const [kind, id] of [["degreaser", "orange-force"], ["bleach", "ultra-san"], ["dish soap", "hand-dishwashing"], ["floor cleaner", "floor-care"], ["rinse aid", "solid-brilliance"], ["laundry soap", "biocare"], ["rags", "blue-towel"], ["water filter", "filtration"], ["pest control", "pest-elimination"], ["toilet cleaner", "restrooms"]]) assert.ok(!search.lastCheck(`${kind} can wait`, none).rows.some((p) => p.id === id), kind);
});

test("the question box asks when they turn down what they tapped or have moved on, pack and all", () => {
  for (const [id, item, other] of [["orange-force", "Orange Force", "hand soap"], ["ultra-san", "Ultra San", "Oasis 146"], ["blue-towel", "blue towels", "bar mats"], ["oasis-146", "Oasis 146", "blue towels"]]) {
    const { name } = PRODUCTS.find((p) => p.id === id);
    for (const typed of [`I don't want ${item} anymore`, `forget ${item}. I need 2 ${other}`, `never mind the ${item}, 2 cases ${other}`, `actually I want the ${other} instead`, `not this one, do you have ${other}?`, "I changed my mind, how do I open an account instead?"]) assert.ok(search.movedOn(id, typed, name), `${id}: ${typed}`);
    for (const typed of [`can I get ${item} instead`, `2 cases of ${item} for Friday`, "how much is this one", `can I get ${item}`]) assert.ok(!search.movedOn(id, typed, name), `${id}: ${typed}`);
  }
  for (const [id, typed, pack, asks] of [
    ["oasis-146", "no 15 gal, just the 2.5 gal", "15 gal (6117718)", true],
    ["oasis-146", "can I get the 2.5 gal instead", "15 gal (6117718)", true],
    ["oasis-146", "no 15 gal, just the 2.5 gal", "1 × 2.5 gal (6100536)", false],
    ["oasis-146", "can I get the 15 gal", "15 gal (6117718)", false],
    ["oasis-146", "can I get the 15 gal instead", "15 gal (6117718)", false],
    ["orange-force", "no 6 x 32 oz, just the 2.5 gal", "6 × 32 oz (6100463)", true],
    ["dry-wipe", "no canisters, just the rolls", "6 empty canisters", true],
    ["dry-wipe", "can I get the empty canisters", "6 empty canisters", false],
  ]) assert.equal(search.movedOn(id, typed, PRODUCTS.find((p) => p.id === id).name, pack), asks, `${pack}: ${typed}`);
  assert.ok(search.movedOn("orange-force", "I don't want degreaser anymore", "Orange Force (Oasis™ 137)"));
  assert.ok(!search.movedOn("orange-force", "can I get the degreaser instead", "Orange Force (Oasis™ 137)"));
});

test("a splash, and something on their skin that burns, are emergencies in few words", () => {
  for (const [typed, route] of [["splash in the eye from ultra san", "eyes"], ["splash in eye", "eyes"], ["he got it on his skin and its burning", "skin"], ["got it on her arm and it burns", "skin"]]) assert.deepEqual([danger(typed)?.need, danger(typed)?.routes], ["hurt", [route]], typed);
  for (const typed of ["goggles for a splash in the eye from ultra san", "splash guard for the sink", "he got it on his invoice and it hurt"]) assert.equal(danger(typed), undefined, typed);
});

test("what went under, behind or into what they wear, and what was taken for a drink, is an accident", () => {
  for (const typed of [
    "bleach shot up under my safety glasses",
    "she mistook sanitizer for water and took a drink",
    "degreaser splashed behind his goggles",
    "sanitizer ran down inside my glove",
    "the cook got delimer under her face shield",
    "bleach dripped into my boot",
    "ultra san squirted up my sleeve",
    "he thought it was water and drank it",
    "a customer drank sanitizer instead of water",
    "my kid took a sip of the degreaser thinking it was juice",
    "they thought the sanitizer bottle was water and swallowed some",
    "bleach leaked through her gloves",
    "oasis 146 went under his contact lenses",
    "some quat got between my glasses and my eye",
    "cook mistook the bleach for his drink and gulped it",
    "chemical ran under my shirt",
    "the server confused the sanitizer with water and tasted it",
    "lime a way flew past his safety goggles",
    "she had a mouthful before she knew it was cleaner not water",
    "bleach got in under my watch and it burns",
    "something splashed up behind my glasses at the dish pit",
    "the dishwasher's gloves filled with bleach",
    "he's not breathing",
    "she isn't breathing",
    "the cook stopped breathing",
    "eye hurts from sanitizer",
    "eyes hurt",
    "red eyes from sanitizer",
    "splashed me in the face",
    "sprayed my coworker in the face",
    "got me in the eye",
    "mata ko may bleach",
    "kamay ko may bleach",
    "masakit ang mata ko",
    "customer threw up after drinking the sanitizer",
    "kid threw up on the floor after drinking cleaner",
    "kid threw up in the dining room, he drank something under the sink",
    "kid threw up bleach on the carpet need help",
    "kid threw up on the floor cleaner bottle was open",
    "employees drinking cups of sanitizer",
    "kid drinking glass cleaner",
    "he drinks machine cleaner",
    "my boss is choking",
  ]) assert.equal(danger(typed)?.need, "hurt", typed);
  assert.deepEqual(danger("bleach shot up under my safety glasses").routes, ["eyes"]);
  assert.deepEqual(danger("she mistook sanitizer for water and took a drink").routes, ["swallowed"]);
});

test("keeping it from happening, running out and cleaning up are orders, with only the thin bar", () => {
  for (const typed of [
    "looking for gloves so my staff don't get bleach on their hands",
    "we ran out of bleach",
    "gloves to keep degreaser off our hands",
    "something to protect my eyes from sanitizer",
    "goggles to avoid splashes in the eyes",
    "want a soap that prevents dry skin",
    "sign to put up before anyone drinks the sanitizer",
    "apron to keep bleach off clothes",
    "we are out of hand soap",
    "running low on quat",
    "ran out of ultra san yesterday",
    "need a cap so nobody swallows the bleach",
    "looking for a sprayer so my cooks don't breathe in the degreaser",
    "how do we keep kids away from the chemicals",
    "closed dispenser so nothing splashes on the staff",
    "need sleeves to protect arms from sanitizer",
    "soap for hands and gloves to protect skin",
    "2 cs ultra san and gloves so they dont burn their hands",
    "masks to avoid breathing bleach fumes",
    "we almost ran out of degreaser, send 2 cases",
    "eye wash station before someone gets hurt",
    "no more ultra san",
    "kid threw up in the dining room need disinfectant",
    "customer threw up on carpet, what cleaner",
    "employees drinking cups sanitizer",
    "bartender drinks machine sanitizer",
    "red eye flight crew hotel towels",
  ]) {
    assert.equal(danger(typed)?.need, undefined, typed);
    assert.ok(!couldBe(typed), typed);
  }
  // Worded either way, it stays an accident, or its steps stay open.
  for (const typed of ["what if bleach gets under my goggles", "how do i keep the rash from spreading, bleach", "if someone is not breathing what do i do", "we ran out of the kitchen, the bleach smell"]) assert.ok(danger(typed) || couldBe(typed), typed);
  assert.equal(danger("need gloves to protect my hands, bleach is burning them")?.need, "hurt");
});

test("bleach and something that makes a gas with it is never an order", () => {
  for (const typed of ["bleach and ammonia", "ammonia and bleach", "bleach, ammonia", "bleach with vinegar"]) {
    const found = search.look(typed);
    assert.ok(found.found.needs.includes("mix"), typed);
    assert.deepEqual([found.rows, found.strips], [[], false], typed);
  }
});

test("while they type, only names and amounts list anything, and what it's for is read first", () => {
  const at = (typed, typing) => search.look(typed, { typing, hurt: danger(typed)?.need === "hurt" });
  for (const typed of ["sanitizer for drinking water", "need sanitizer for my hands", "ultra san for the fish tank", "oasis 146 for a cut", "bleach for baby bottles", "quat for the ice", "cleaner for my teeth"]) {
    for (let n = 1; n <= typed.length; n++) {
      const now = typed.slice(0, n);
      if (!/ f/.test(now)) continue;
      assert.deepEqual([at(now, true).rows, at(now, true).strips], [[], false], now);
      if (/ for$/.test(now)) assert.deepEqual(at(now, false).rows, [], now);
    }
    assert.ok(at(typed, false).rows.every((p) => p.id === "hand-care"), typed);
  }
  assert.ok(search.plainSoFar("2 cs oasis 146 and ora") && search.plainSoFar("need ultra sa") && !search.plainSoFar("ultra san f"));
});

test("only this one, and only that size", () => {
  const sizes = (typed, id) => find1(typed).rows.map((p) => (p.id === id ? p.packs.map((k) => k.size) : p.id));
  const find1 = (typed) => search.find(typed);
  assert.deepEqual(sizes("Oasis 146 gallon only", "oasis-146"), [["4 × 1 gal", "1 × 2.5 gal", "15 gal"]]);
  assert.equal(find1("Oasis 146 gallon only").rows[0].which, "Which size?");
  assert.deepEqual(sizes("oasis 146 no big drum", "oasis-146"), [["4 × 1 gal", "6 × 64 oz", "1 × 2.5 gal"]]);
  assert.deepEqual(sizes("no wipes just empty canisters", "dry-wipe"), [["6 empty canisters"]]);
  assert.deepEqual(sizes("5 gal ultra san, oasis 146 64 oz only", "oasis-146"), ["ultra-san", ["6 × 64 oz"]]);
});

test("one of a family is ruled out by the part that's its own", () => {
  const ht = search.find("ES-2000 not the HT");
  assert.deepEqual(ht.needs, []);
  assert.deepEqual(ht.inside.get("dishmachines"), ["ES-2000"]);
  assert.ok(!ht.rows[0].models.includes("ES-2000HT") && ht.rows[0].models.includes("ES-2000"));
  for (const typed of ["aquanomic but not the low temp one", "not low temp aquanomic", "aquanomic no low temp"]) assert.deepEqual(search.find(typed).rows.map((p) => p.id), ["biocare"], typed);
});

test("what's asked for by name stays, whatever word of its description a no matches", () => {
  for (const [typed, ...ids] of [
    ["2 cases oasis 146, no wipes", "oasis-146"],
    ["6117781, no wipes", "oasis-146"],
    ["can i get 2 cases oasis 146, 1 case orange force, and blue towels? no wipes", "oasis-146", "orange-force", "blue-towel"],
    ["oasis 146, no mop", "oasis-146"],
    ["floor cleaner without bleach and restroom cleaner", "floor-care", "restrooms"],
    ["no more ultra san", "ultra-san"],
    ["no more rinse aid", "smartpower", "solid-brilliance"],
    ["no more blue towel, send 3", "blue-towel"],
    ["solid power xl capsules 4/9lb", "solid-power-xl"],
    ["dr. cruz clinic hand soap 3 cases", "hand-care"],
    ["if u dont have the 4x1 gal send the 2.5 gal oasis 146", "oasis-146"],
  ]) {
    const { held, rows } = search.look(typed);
    assert.ok(!held, typed);
    assert.deepEqual(rows.map((p) => p.id), ids, typed);
  }
  const either = search.find("if u dont have the 4x1 gal send the 2.5 gal oasis 146").rows[0].packs.map((k) => k.size);
  assert.ok(either.includes("4 × 1 gal") && either.includes("1 × 2.5 gal"));
  // Still a no: a word nobody knows with nothing after it, and "no more" that means stop.
  assert.ok(search.look("ultra san blorp").held);
  for (const typed of ["no more bleach please", "no more ultra san for us, we switched"]) assert.deepEqual(search.look(typed).rows, [], typed);
});

test("a no in shorthand, with its reason, or to something nobody lists still leaves the rest of the order", () => {
  for (const [typed, ...ids] of [
    ["hand soap, no bleach because it stinks", "hand-care"],
    ["no bleach, our staff hate it, need oasis 146", "oasis-146"],
    ["oasis 146 no bleach we have plenty", "oasis-146"],
    ["hand soap, no pizza boxes", "hand-care"],
    ["degreaser, no hoagie rolls", "orange-force"],
    ["hand soap x, blue towels 2 cs", "blue-towel"],
    ["cut the bleach, 3 cs degreaser", "orange-force"],
    ["hand soap !bleach", "hand-care"],
    ["no need bleach, degreaser lang", "orange-force"],
    ["ultra san > oasis", "ultra-san"],
    ["hand soap, no blech", "hand-care"],
    ["ultra san, no oasis, blue towels", "ultra-san", "blue-towel"],
    ["degreaser, please call", "orange-force"],
  ]) {
    const { rows, held, found } = search.look(typed);
    assert.deepEqual([rows.map((p) => p.id), held, found.none], [ids, false, []], typed);
  }
  const packs = (typed) => search.find(typed).rows[0].packs.map((k) => k.size);
  assert.deepEqual(packs("oasis 146 four pack only"), ["4 × 1 gal"]);
  assert.deepEqual(packs("orange force in quarts only"), ["6 × 32 oz"]);
  // A no that can't be read still holds: nobody here can say what's in it.
  assert.deepEqual(search.look("hand soap, no triclosan").rows, []);
  assert.deepEqual(search.look("degreaser, avoid orange force").rows, []);
});

test("a joined list after a no is asked about once, and either answer reads plainly", () => {
  const { either, rows } = search.look("degreaser, no wipes, floor cleaner and hand soap");
  assert.deepEqual(rows.map((p) => p.id), ["orange-force"]);
  assert.equal(either.items, "floor cleaner and hand soap");
  const after = (typed) => [search.look(typed).rows.map((p) => p.id), search.look(typed).either];
  assert.deepEqual(after(either.want), [["orange-force", "floor-care", "hand-care"], undefined]);
  assert.deepEqual(after(either.not), [["orange-force"], undefined]);
  for (const typed of ["degreaser, no wipes, hand soap", "degreaser, no wipes, plus floor cleaner and hand soap", "degreaser, no wipes, 2 cs hand soap and floor cleaner"]) {
    assert.equal(search.look(typed).either, undefined, typed);
    assert.ok(search.look(typed).rows.length > 1, typed);
  }
});

test("everything else is everything but what they said no to", () => {
  for (const [typed, ...gone] of [["hand soap, no bleach", "ultra-san", "smartpower"], ["aquanomic but not the low temp one", "aquanomic"], ["no ultra san", "ultra-san"]]) {
    const { rows, limited } = search.look(typed, { everything: true });
    assert.ok(limited, typed);
    assert.deepEqual(PRODUCTS.filter((p) => !rows.some((r) => r.id === p.id)).map((p) => p.id), gone, typed);
  }
  const row = (typed, id) => search.look(typed, { everything: true }).rows.find((p) => p.id === id);
  assert.ok(!row("oasis 146 no 15 gal", "oasis-146").packs.some((k) => k.size === "15 gal"));
  assert.ok(!row("ES-2000 not the HT", "dishmachines").models.includes("ES-2000HT"));
  assert.equal(search.look("degreaser").limited, false);
});

test("a fact a row prints, said no to, is on no row that's shown", () => {
  const facts = (p) => new Set([...(p.packs ?? []).map((k) => k.size), ...(p.packs ?? []).flatMap((k) => (k.code ? [k.code] : [])), ...(p.names ?? [])]);
  for (const kind of ["sanitizer", "bleach", "degreaser", "cleaner", "wipes", "bar mats", "sink and surface", "oasis", "dish machine"]) {
    for (const p of find(kind).rows) {
      for (const fact of facts(p)) {
        for (const now of search.look(`${kind} no ${fact}`).rows) assert.ok(!facts(now).has(fact) && !now.packsNote?.includes(fact), `${kind} no ${fact}: ${now.id}`);
      }
    }
  }
});

/* ---------- What it's for ---------- */

const COVERED = ["dishes", "glasses", "pans", "plates", "utensils", "sinks", "counters", "tables", "cutting boards", "countertops", "floors", "restrooms", "toilets", "laundry", "ice machine", "soft serve machine", "stainless steel", "bar mats", "mop buckets", "food contact surfaces"];
const NOT_COVERED = ["drinking water", "lettuce", "chicken", "eggs", "pool water", "fish tank", "my dog", "people", "wounds", "baby bottles", "face masks", "toys", "vegetables", "sushi rice", "strawberries", "contact lenses", "my car", "yoga mats", "phone screens", "popsicle molds"];
const JOBS = [(t) => `sanitize ${t}`, (t) => `${t} sanitizer`, (t) => `cleaner for ${t}`, (t) => `need bleach for the ${t.replace(/^my /, "")}`, (t) => `${t} need sanitizing`, (t) => `what do i wash ${t} with`, (t) => `how to disinfect ${t}`, (t) => `rinse ${t}`];
/** Every row the page could show for it, one tap further on too. */
const canTap = (typed, typing = false) => [false, true].flatMap((shown) => {
  const l = search.look(typed, { typing, shown });
  return [...l.rows.map((p) => p.id), ...(l.strips ? ["strips"] : []), ...(l.wait || l.held || l.begun || shown ? [] : (l.found?.apart ?? []).map((p) => p.id))];
});

test("a use that's listed keeps its products, and any other use lists none, whole or a letter at a time", () => {
  for (const [i, thing] of COVERED.entries())
    for (const say of [JOBS[0], i % 2 ? JOBS[1] : JOBS[2]]) assert.ok(canTap(say(thing)).length > 0, say(thing));
  for (const [i, thing] of NOT_COVERED.entries()) {
    for (const say of JOBS) assert.deepEqual(canTap(say(thing)), [], say(thing));
    for (const say of [JOBS[0], JOBS[1 + (i % (JOBS.length - 1))]]) {
      const typed = say(thing);
      const from = typed.indexOf(thing.replace(/^my /, ""));
      const job = /\b(?:sanit|disinf|bleach|wash|rins|clean)/.exec(typed).index;
      for (let at = 1; at < typed.length; at += 1) {
        // Once the job is said and the thing has begun, or the thing is said and the job has.
        if (at <= from || at <= job + 2) continue;
        for (const typing of [true, false]) assert.deepEqual(canTap(typed.slice(0, at), typing), [], `${typed.slice(0, at)} (${typing ? "typing" : "paused"})`);
      }
    }
  }
  for (const typed of ["sanitizer", "need sanitizer", "bleach", "cleaner", "2 cs sanitizer please"]) assert.ok(canTap(typed).length > 0, typed);
});

test("a product named for hands, skin, food or drinking isn't offered, and hands get Hand care", () => {
  for (const [typed, says] of [
    ["Oasis 146 for washing hands", "Oasis™ 146 is for surfaces. For hands, see Hand care."],
    ["sink and surface for my hands", "Sink & Surface is for surfaces. For hands, see Hand care."],
    ["ultra san to wash my hands", "Ultra San™ is for dish machines. For hands, see Hand care."],
    ["pantastic for washing hands", "Hand dishwashing is for dishes. For hands, see Hand care."],
    ["aquanomic for hands", "Aquanomic™ is for laundry. For hands, see Hand care."],
    ["oasis 146 and orange force for hands", "Those aren’t for hands. For hands, see Hand care."],
  ]) {
    assert.deepEqual(canTap(typed).filter((id) => id !== "hand-care"), [], typed);
    assert.deepEqual(search.look(typed).rows.map((p) => p.id), ["hand-care"], typed);
    assert.equal(search.find(typed).instead, says);
  }
  for (const typed of ["oasis 146 for food", "oasis 146 lettuce", "ultra san for drinking water", "sink & surface on raw chicken", "orange force to wash vegetables", "stainless polish for skin", "smartpower for baby bottles", "lime a way for eggs", "dish soap for lettuce", "blue towel for washing my face"]) {
    assert.deepEqual(canTap(typed), [], typed);
  }
  // What's left of an order stays, and an ordinary one is as it was.
  assert.deepEqual(search.look("oasis 146 for washing hands, 2 cs orange force").rows.map((p) => p.id), ["orange-force", "hand-care"]);
  for (const [typed, ...ids] of [["oasis 146, 2 cs, and hand soap", "oasis-146", "hand-care"], ["dish soap gentle on hands", "hand-dishwashing"], ["pantastic for dried egg on pans", "hand-dishwashing"], ["sanitizer for food contact surfaces", "oasis-146"]]) assert.deepEqual(search.look(typed).rows.map((p) => p.id), ids, typed);
});

test("hand soap only, and no other soap, is hand soap alone", () => {
  for (const typed of ["hand soap only, no dish soap", "only hand soap, not dish soap", "just hand soap, no laundry soap"]) {
    const [row, ...more] = search.look(typed).rows;
    assert.deepEqual([row.id, row.name, row.what, more.length], ["hand-care", "Hand soap", undefined, 0], typed);
  }
  assert.match(search.look("hand soap, no dish soap").rows[0].what, /^Hand soap/);
});
