// The product search, one search at a time: what it finds, in order, and the message the first answer would send.
// Run: npm run test:ecolab
import assert from "node:assert/strict";
import test from "node:test";
import { PADS, PRODUCTS, SHARED_CODE, TESTS } from "./data.ts";
import { find, packOf } from "./find.ts";
import * as ask from "./questions.ts";

const FROM = "Test Kitchen · 555-0100";
const NOTHING = "Do you have this on Guam, or something like it?";

/** The first Ask button on the page for what was typed, filled in the way it opens. */
function answer(typed) {
  const found = find(typed);
  assert.ok(found, `"${typed}" should not show everything`);
  const about = found.shared
    ? ask.askAboutSharedCode()
    : found.strips
      ? ask.askAboutStrips(found.asked, found.silver)
      : found.rows[0]
        ? ask.askAboutProduct(found.rows[0], found)
        : ask.askAboutMissing(typed, found.wants);
  const message = ask.messageFor(about, { pick: about.pick && (about.pick.chosen ?? ask.NOT_SURE), line: about.line?.value, question: about.question, from: FROM });
  return { found, about, message, rows: [...(found.strips ? ["strips"] : []), ...found.rows.map((p) => p.id)] };
}

/** True of every message, whatever was typed. */
function wellFormed({ found, about, message }, typed) {
  assert.match(about.question, /^(?:[A-Z]|\d).*[?.]$/, `${typed}: the question is a whole sentence`);
  assert.ok(!/undefined|null|\bWe use: *\n/.test(message), `${typed}: nothing half filled in\n${message}`);
  const first = found.shared || found.strips ? undefined : found.rows[0];
  if (first?.caution && !found.silver) assert.ok(message.includes(first.caution.join(": ")), `${typed}: keeps the limit\n${message}`);
  // What they typed is in the message, or it is exactly the thing the message names.
  const words = (t) => t.toLowerCase().replace(/[^a-z0-9]/g, "");
  assert.ok(words(message).includes(words(typed)) || found.asked || found.code, `${typed}: keeps what was typed\n${message}`);
}

const table = (text) => text.trim().split("\n").map((line) => line.split("|").map((cell) => cell.trim()));

/* typed | what it finds, in order | what the message has to say */
const SEARCHES = table(`
silver | hand-dishwashing | Ultra San™ is not for silver or silver plate ; safe on silver?
silver plate | hand-dishwashing | Looking for: silver plate ; Ultra San™ is not for silver or silver plate
silver sanitizer | hand-dishwashing | Ultra San™ is not for silver or silver plate ; Which sanitizer do you have on Guam that is safe on silver?
chlorine for silver | hand-dishwashing | Ultra San™ is not for silver or silver plate ; Which sanitizer
silverware | hand-dishwashing | Ultra San™ is not for silver or silver plate
leasing | dishmachines | Can we lease a dish machine on Guam?
lease | dishmachines | Can we lease a dish machine on Guam?
rental | dishmachines | Can we rent or lease a dish machine on Guam?
rent a dishwasher | dishmachines | Can we rent or lease a dish machine on Guam?
training | dishmachines | Do you offer dishwashing training for staff on Guam?
staff training | dishmachines | Do you offer dishwashing training for staff on Guam?
omega 5 | dishmachines | Model: Omega 5 ; Is the Omega 5 available on Guam?
es-2000 | dishmachines | Model: ES-2000 ; Is the ES-2000 available on Guam?
ES2000HT | dishmachines | Model: ES-2000HT ; Is the ES-2000HT available on Guam?
es 2000 ht | dishmachines | Is the ES-2000HT available on Guam?
soap dispenser | hand-care | Which soap dispensers do you have on Guam?
touchless dispenser | hand-care | Which touch-free dispensers do you have on Guam?
touchless soap dispenser | hand-care | touchless soap dispenser ; Which touch-free dispensers do you have on Guam?
hand sanitizer dispenser | hand-care | Which hand sanitizer dispensers do you have on Guam?
solid power | solid-power-xl | Is Solid Power™ XL available on Guam?
no rinse sanitizer | oasis-146 | Oasis™ 146 Multi-Quat Sanitizer
fruit flies | pest-elimination | We need help with fruit flies.
small flies | pest-elimination | We need help with small flies.
hotel | aquanomic, pest-elimination | Which laundry detergents do you have on Guam for a hotel?
hotel laundry | aquanomic, stainblaster | Which laundry detergents do you have on Guam for a hotel?
dish soap | hand-dishwashing | Which dish soaps do you have on Guam?
towels | blue-towel | Wet Wipe Blue Towel ; Pack: 150 per pack (6111-01-00)
towel | blue-towel | Looking for: towel
dish machine | dishmachines, ultra-san, smartpower, solid-power-xl | Which dish machines do you have on Guam?
dishwasher | dishmachines, ultra-san, smartpower, solid-power-xl | Which dish machines do you have on Guam?
dish machine strips | strips | Looking for: dish machine strips ; Which chlorine test strips fit our sanitizer?
quat strips | strips | Which quat test strips fit our sanitizer?
chlorine test strips | strips | Which chlorine test strips fit our sanitizer?
test strips | strips | Which test strips fit our sanitizer?
hands | hand-care | What do you have on Guam for hand soap and sanitizer?
bleach | ultra-san | Not for silver or silver plate
chlorine | ultra-san | Not for silver or silver plate
lime | hand-dishwashing | Which delimers do you have on Guam?
degreaser | orange-force | Which degreasers do you have on Guam?
sanitizer | ultra-san, oasis-146, sink-surface, smartpower, hand-care | Looking for: sanitizer
detergent | smartpower, solid-power-xl, hand-dishwashing, bar-glass, aquanomic | Which dish machine detergents do you have on Guam?
quat | oasis-146 | for water up to 500 ppm hardness
third sink | oasis-146 | for water up to 500 ppm hardness
3 compartment sink | oasis-146, hand-dishwashing | Looking for: 3 compartment sink
floor cleaner | floor-care | Which floor cleaners do you have on Guam?
toilet | restrooms | What do you have on Guam for cleaning toilets?
hand soap | hand-care | Which hand soaps do you have on Guam?
hand sanitizer | hand-care | Which hand sanitizers do you have on Guam?
bar glass | bar-glass | Pack: 2 × 64 oz (6102322)
bar mats | bar-mat | Interlocking Bar Mat and Strips
water filter | filtration | Which water filters do you have on Guam?
stainless | stainless | Pack: 12 × 17 oz (6100467)
laundry detergent | aquanomic | Which laundry detergents do you have on Guam?
stain remover | stainblaster | Which stain removers do you have on Guam?
sunscreen | stainblaster | Which stain removers do you have on Guam for sunscreen?
roaches | pest-elimination | We need help with roaches.
bed bugs | pest-elimination | We need help with bed bugs.
rats | pest-elimination | We need help with rats.
ipis | pest-elimination | We need help with ipis.
wipes | dry-wipe, blue-towel | Disposable Dry Wipe Cleaning System
high temp dishwasher | dishmachines | Which high-temp dish machines do you have on Guam?
undercounter dishwasher | dishmachines | Which undercounter dish machines do you have on Guam?
lease es-4000 | dishmachines | Can we lease the ES-4000 on Guam?
rinse aid | smartpower, solid-power-xl | Which rinse additives do you have on Guam?
low temp sanitizer | ultra-san | Not for silver or silver plate
clorine | ultra-san | Looking for: chlorine
sanitiser | ultra-san, oasis-146, sink-surface, smartpower, hand-care | sanitiser
cockroches | pest-elimination | cockroach
oas | oasis-146, orange-force | Oasis™ 146 Multi-Quat Sanitizer
pest eli | pest-elimination | Do you run this on Guam?
oasis 146 1 gal | oasis-146 | Pack: 4 × 1 gal (6117781)
5 gal | ultra-san | Looking for: 5 gal ; Pack: 5 gal (6113961)
61177 | oasis-146 | Oasis™ 146 Multi-Quat Sanitizer
6102047 | sink-surface, dry-wipe | Code: 6102047 ; Item: Not sure yet
ant | pest-elimination | We need help with ants.
ants | pest-elimination | We need help with ants.
bar | bar-glass, bar-mat, filtration | Liquid Bar Glass Detergent
stain | stainblaster | Which stain removers do you have on Guam?
strip | strips, bar-mat | Which test strips fit our sanitizer?
grease | orange-force | Which degreasers do you have on Guam?
hard water | hand-dishwashing | Which delimers do you have on Guam for hard water scale?
calcium | hand-dishwashing | Which delimers do you have on Guam for hard water scale?
scale | hand-dishwashing | Which delimers do you have on Guam?
hand soap dispenser | hand-care | Which soap dispensers do you have on Guam?
cockroaches | pest-elimination | We need help with cockroaches.
termites | pest-elimination | We need help with termites.
daga | pest-elimination | We need help with daga.
langaw | pest-elimination | We need help with langaw.
langgam | pest-elimination | We need help with langgam.
pest control | pest-elimination | Do you run pest control on Guam?
comfort room | restrooms | What do you have on Guam for restrooms?
cr | restrooms | What do you have on Guam for restrooms?
ice | filtration | Which water filters do you have on Guam for ice?
qt-40 | strips | Which quat test strips fit our sanitizer?
1677-52 | ultra-san | Looking for: 1677-52 ; Not for silver or silver plate
EPA 1677-198 | oasis-146 | Looking for: EPA 1677-198
1677-260 | sink-surface | Hard, nonporous food-contact surfaces.
bleech | ultra-san | Not for silver or silver plate
santizer | ultra-san, oasis-146, sink-surface, smartpower, hand-care | Not for silver or silver plate
dishwahser | dishmachines, ultra-san, smartpower, solid-power-xl | Which dish machines do you have on Guam?
loundry | aquanomic, stainblaster | Which laundry detergents do you have on Guam?
stianless | stainless | Pack: 12 × 17 oz (6100467)
cokroach | pest-elimination | We need help with cockroaches.
92972 | bar-mat | Interlocking Bar Mat and Strips
glass washer | dishmachines | Which glasswashers do you have on Guam?
lime away | hand-dishwashing | Is Lime-A-Way available on Guam?
kitchen degreaser | orange-force | Which degreasers do you have on Guam?
bathroom soap | hand-care | Which hand soaps do you have on Guam?
sanitizer for cutting boards | sink-surface | Hard, nonporous food-contact surfaces.
bar sink sanitizer | oasis-146 | for water up to 500 ppm hardness
rinse agent | smartpower, solid-power-xl | Which rinse additives do you have on Guam?
descale dishwasher | hand-dishwashing | Which delimers do you have on Guam?
mop heads | floor-care | Which floor cleaning tools do you have on Guam?
mop bucket | floor-care, oasis-146 | Which floor cleaning tools do you have on Guam?
hotel bed bugs | pest-elimination | We need help with bed bugs.
detergent for dishwasher | smartpower, solid-power-xl | Which dish machine detergents do you have on Guam?
oasis 137 2.5 gal | orange-force | Pack: 1 × 2.5 gal (6114559)
64 oz | oasis-146, bar-glass | Pack: 6 × 64 oz (6102194)
bar rags | blue-towel | Which cleaning cloths do you have on Guam?
foaming soap | hand-care | Which hand soaps do you have on Guam?
high temp dish machine detergent | smartpower, solid-power-xl | Which dish machine detergents do you have on Guam?
beer glass soap | bar-glass | Which bar glass detergents do you have on Guam?
bed bug treatment | pest-elimination | We need help with bed bugs.
rat traps | pest-elimination | We need help with rats.
cockroach spray | pest-elimination | We need help with cockroaches.
bathroom floor cleaner | floor-care, restrooms | Which floor cleaners do you have on Guam?
stainless steel sink cleaner | stainless | Pack: 12 × 17 oz (6100467)
coffee stains | stainblaster | Which stain removers do you have on Guam?
alcohol gel | hand-care | Which hand sanitizers do you have on Guam?
sanitizing solution | ultra-san, oasis-146, sink-surface | Not for silver or silver plate
dish pit soap | hand-dishwashing | Which dish soaps do you have on Guam?
rat poison | pest-elimination | We need help with rats.
used dishwasher | dishmachines, ultra-san, smartpower, solid-power-xl | Looking for: used dishwasher
automatic hand sanitizer | hand-care | Which touch-free dispensers do you have on Guam?
silver polish | hand-dishwashing | Ultra San™ is not for silver or silver plate
pot and pan detergent | hand-dishwashing | Which dish detergents do you have on Guam?
wet wipes | blue-towel | Is the Wet Wipe Blue Towel available on Guam?
drain flies | pest-elimination | We need help with drain flies.
drinking water | filtration | What do you have on Guam for water filtration?
grease remover spray | orange-force | Which degreasers do you have on Guam?
bar strips | bar-mat | Which bar mat strips do you have on Guam?
scale in dishwasher | hand-dishwashing | Which delimers do you have on Guam?
bar soap | hand-care | Which hand soaps do you have on Guam?
laundry stain spray | stainblaster | Which stain removers do you have on Guam?
german cockroach | pest-elimination | We need help with cockroaches.
beer tap mat | bar-mat | Which bar mats do you have on Guam?
water filter for ice machine | filtration | Which water filters do you have on Guam for ice?
silver dip | hand-dishwashing | Ultra San™ is not for silver or silver plate
dish machine lease price | dishmachines | Can we lease a dish machine on Guam?
soap for hands | hand-care | Which hand soaps do you have on Guam?
flies in kitchen | pest-elimination | We need help with flies.
sanitizer 2.5 gallon | oasis-146, sink-surface | Pack: 1 × 2.5 gal (6100536)
smartpower tsc | dishmachines | Is the SMARTPOWER TSC available on Guam?
sanitizer test papers | strips | Which test strips fit our sanitizer?
countertop spray | sink-surface | Hard, nonporous food-contact surfaces.
delime | hand-dishwashing | Which delimers do you have on Guam?
filter cartridge | filtration | Which water filters do you have on Guam?
omega | dishmachines | Is the Omega 5 available on Guam?
6102047 canisters | dry-wipe | Pack: 6 empty canisters
`);

/* Typed by people trying the page: typed | what is said first | what it finds | what the message has to say */
const REPORTED = table(`
is ultra san safe on silver | silver | hand-dishwashing, ultra-san | Label says: Ultra San™ is not for silver or silver plate. ; Which sanitizer do you have on Guam that is safe on silver?
can i use ultra san on silver | silver | hand-dishwashing, ultra-san | Label says: Ultra San™ is not for silver or silver plate. ; Which sanitizer do you have on Guam that is safe on silver?
can i use ultra san on silverware | silver | hand-dishwashing, ultra-san | Label says: Ultra San™ is not for silver or silver plate. ; Which sanitizer do you have on Guam that is safe on silver?
Can I use Ultra San on silver plate? | silver | hand-dishwashing, ultra-san | Label says: Ultra San™ is not for silver or silver plate. ; Which sanitizer do you have on Guam that is safe on silver?
ultra san silver | silver | hand-dishwashing, ultra-san | Label says: Ultra San™ is not for silver or silver plate. ; Which sanitizer do you have on Guam that is safe on silver?
silverware soaking | silver | hand-dishwashing | Label says: Ultra San™ is not for silver or silver plate. ; Which product do you have on Guam that is safe on silver?
silverware presoak | silver | hand-dishwashing | Label says: Ultra San™ is not for silver or silver plate. ; Which product do you have on Guam that is safe on silver?
tarnished silver | silver | hand-dishwashing | Label says: Ultra San™ is not for silver or silver plate. ; Which product do you have on Guam that is safe on silver?
silver sanitizer | silver | hand-dishwashing | Label says: Ultra San™ is not for silver or silver plate. ; Which sanitizer do you have on Guam that is safe on silver?
solid silver power | silver | hand-dishwashing | Label says: Ultra San™ is not for silver or silver plate. ; Is Solid Silver Power available on Guam?
what sanitizer goes in a low temp dishwasher | - | ultra-san | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
need chlorine for our low temp machine | - | ultra-san | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
we ran out of sanitizer | - | ultra-san, oasis-146, sink-surface, smartpower, hand-care | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
soap for the dishwasher | - | solid-power-xl, smartpower | Which dish machine detergents do you have on Guam?
something for ants | - | pest-elimination | Do you run pest control on Guam? We need help with ants.
my dishwasher is broken | repair | dishmachines | Can you help us with service for our dish machine?
dishwasher repair | repair | dishmachines | Can you help us with service for our dish machine?
service | repair | none | Can you help us with service or a repair?
leak | repair | none | Can you help us with service or a repair?
broken | repair | none | Can you help us with service or a repair?
repair | repair | none | Can you help us with service or a repair?
ulta san | - | ultra-san | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
ultra sann | - | ultra-san | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
ultra sn | - | ultra-san | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
oassis | - | oasis-146, orange-force | Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
oassi 146 | - | oasis-146 | Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
oais 146 | - | oasis-146 | Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
oais | - | oasis-146, orange-force | Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
oaisis 146 | - | oasis-146 | Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
smart powr | - | smartpower | Is SMARTPOWER™ available on Guam?
orang force | - | orange-force | Is Orange Force (Oasis™ 137) available on Guam?
stainles steel | - | stainless | Pack: 12 × 17 oz (6100467) ; Is Stainless Steel Cleaner and Polish available on Guam?
qaut | - | oasis-146 | Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
blech | - | ultra-san | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
blach | - | ultra-san | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
rodnts | - | pest-elimination | Do you run pest control on Guam? We need help with rodents.
rodnt | - | pest-elimination | Do you run pest control on Guam? We need help with rodents.
bateroom | - | restrooms | What do you have on Guam for restrooms?
teststrips | - | strips | Which test strips fit our sanitizer?
sanitizer bucket | - | oasis-146 | Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
where can i get test strips | - | strips | Which test strips fit our sanitizer?
how many ppm | - | strips | Which test strips fit our sanitizer?
drain | - | none | Do you have this on Guam, or something like it?
high temp sanitizer | heat | dishmachines | What do we need for a high-temp dish machine?
bar soap | - | hand-care | Which hand soaps do you have on Guam?
bar glass soap | - | bar-glass | Pack: 2 × 64 oz (6102322) ; Which bar glass detergents do you have on Guam?
2.5 gallon degreaser | - | orange-force | Pack: 1 × 2.5 gal (6114559) ; Which degreasers do you have on Guam?
es2000ht | - | dishmachines | Model: ES-2000HT ; Is the ES-2000HT available on Guam?
uht | - | dishmachines | Model: U-HT ; Is the U-HT available on Guam?
ipis | - | pest-elimination | Do you run pest control on Guam? We need help with ipis.
CR | - | restrooms | What do you have on Guam for restrooms?
clorine | - | ultra-san | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
dishwaser | - | dishmachines, ultra-san, smartpower, solid-power-xl | Which dish machines do you have on Guam?
cockroch | - | pest-elimination | Do you run pest control on Guam? We need help with cockroaches.
6x64 oz | - | oasis-146 | Pack: 6 × 64 oz (6102194) ; Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
6x64 | - | oasis-146 | Pack: 6 × 64 oz (6102194) ; Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
2 x 64 oz | - | bar-glass | Pack: 2 × 64 oz (6102322) ; Is Liquid Bar Glass Detergent available on Guam?
2x64 oz | - | bar-glass | Pack: 2 × 64 oz (6102322) ; Is Liquid Bar Glass Detergent available on Guam?
Ultra San 15 gal | - | ultra-san | Size: 15 gal (not on the list) ; Can we get Ultra San™ in that size on Guam?
12 rolls of 56 wipes | - | dry-wipe | Pack: 12 rolls of 56 wipes (6102274) ; Is the Disposable Dry Wipe Cleaning System available on Guam?
12 rolls | - | dry-wipe | Pack: 12 rolls of 56 wipes (6102274) ; Is the Disposable Dry Wipe Cleaning System available on Guam?
56 wipes | - | dry-wipe | Pack: 12 rolls of 56 wipes (6102274) ; Is the Disposable Dry Wipe Cleaning System available on Guam?
6 empty canisters | - | dry-wipe | Pack: 6 empty canisters ; Is the Disposable Dry Wipe Cleaning System available on Guam?
150 per pack | - | blue-towel | Pack: 150 per pack (6111-01-00) ; Is the Wet Wipe Blue Towel available on Guam?
12 x 12 in | - | bar-mat | Pack: Mat, 12 × 12 in. (92972082) ; Are the Interlocking Bar Mat and Strips available on Guam?
12 x 12 | - | bar-mat | Pack: Mat, 12 × 12 in. (92972082) ; Are the Interlocking Bar Mat and Strips available on Guam?
3.5 x 12 | - | bar-mat | Pack: Strip, 3.5 × 12 in. (92972074) ; Are the Interlocking Bar Mat and Strips available on Guam?
bar mat strips | - | bar-mat | Pack: Strip, 3.5 × 12 in. (92972074) ; Which bar mat strips do you have on Guam?
beer tap | - | bar-mat | Pack: Strip, 3.5 × 12 in. (92972074) ; Are the Interlocking Bar Mat and Strips available on Guam?
beverage station | - | bar-mat | Pack: Mat, 12 × 12 in. (92972082) ; Are the Interlocking Bar Mat and Strips available on Guam?
wait station | - | bar-mat | Pack: Mat, 12 × 12 in. (92972082) ; Are the Interlocking Bar Mat and Strips available on Guam?
trough | - | bar-mat | Pack: Strip, 3.5 × 12 in. (92972074) ; Are the Interlocking Bar Mat and Strips available on Guam?
soda | - | filtration | What do you have on Guam for water filtration?
mixed drinks | - | filtration | What do you have on Guam for water filtration?
tsc | - | dishmachines | Model: SMARTPOWER TSC ; Is the SMARTPOWER TSC available on Guam?
looking for laundry detergent for our hotel | - | aquanomic | Which laundry detergents do you have on Guam for a hotel?
can i get 4 x 1 gal of oasis 146 | - | oasis-146 | Pack: 4 × 1 gal (6117781) ; Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
what cleaner is safe on cutting boards | - | sink-surface | Is Sink & Surface Cleaner Sanitizer available on Guam?
how do i get sunscreen stains out of hotel towels | - | stainblaster | Which stain removers do you have on Guam for sunscreen?
my dish machine has white scale buildup | - | hand-dishwashing | Which delimers do you have on Guam?
our bar glasses are coming out cloudy | - | bar-glass | Pack: 2 × 64 oz (6102322) ; Which bar glass detergents do you have on Guam?
can you help with ants | - | pest-elimination | Do you run pest control on Guam? We need help with ants.
do you have anything for fruit flies | - | pest-elimination | Do you run pest control on Guam? We need help with fruit flies.
what do you have for a 3 compartment sink | - | oasis-146, hand-dishwashing | Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
we need sanitizer for our low temp dish machine | - | ultra-san | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
do you lease undercounter dish machines on guam | - | dishmachines | Can we lease undercounter dish machines on Guam?
we have cockroaches in the kitchen | - | pest-elimination | Do you run pest control on Guam? We need help with cockroaches.
do you sell test strips for oasis 146 | - | strips | Which quat test strips fit our sanitizer?
we need bleach for the dish machine | - | ultra-san | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
need a 5 gallon sanitizer | - | ultra-san | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
three bay sink | - | oasis-146, hand-dishwashing | Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
3rd sink | - | oasis-146 | Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
anay | - | pest-elimination | Do you run pest control on Guam? We need help with anay.
surot | - | pest-elimination | Do you run pest control on Guam? We need help with surot.
litmus paper | - | strips | Which test strips fit our sanitizer?
hydrion | - | strips | Which test strips fit our sanitizer?
lease dish machine | - | dishmachines | Can we lease a dish machine on Guam?
rent dishwasher | - | dishmachines | Can we rent or lease a dish machine on Guam?
chloine | - | ultra-san | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
chlorne | - | ultra-san | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
sanitiser | - | ultra-san, oasis-146, sink-surface, smartpower, hand-care | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
sanitzier | - | ultra-san, oasis-146, sink-surface, smartpower, hand-care | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
saniizer | - | ultra-san, oasis-146, sink-surface, smartpower, hand-care | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
sanitizor | - | ultra-san, oasis-146, sink-surface, smartpower, hand-care | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
limaway | - | hand-dishwashing | Is Lime-A-Way available on Guam?
limeway | - | hand-dishwashing | Is Lime-A-Way available on Guam?
desclaer | - | hand-dishwashing | Which delimers do you have on Guam?
degreser | - | orange-force | Which degreasers do you have on Guam?
aqunomic | - | aquanomic | Which laundry detergents do you have on Guam?
stainblster | - | stainblaster | Is StainBlaster™ available on Guam?
smartpwer | - | smartpower | Is SMARTPOWER™ available on Guam?
ultrasna | - | ultra-san | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
stianless | - | stainless | Pack: 12 × 17 oz (6100467) ; Is Stainless Steel Cleaner and Polish available on Guam?
dispnser | - | hand-care | Which touch-free dispensers do you have on Guam?
exterminater | - | pest-elimination | Do you run pest control on Guam?
pantastc | - | hand-dishwashing | Is Pantastic available on Guam?
6102047 canisters | - | dry-wipe | Pack: 6 empty canisters ; Is the Disposable Dry Wipe Cleaning System available on Guam?
6102047 sink | - | sink-surface | Pack: 4 × 1 gal (6102047) ; Is Sink & Surface Cleaner Sanitizer available on Guam?
2 - 64 oz | - | bar-glass | Pack: 2 × 64 oz (6102322) ; Is Liquid Bar Glass Detergent available on Guam?
4 - 1 gal | - | oasis-146, sink-surface | Pack: 4 × 1 gal (6117781) ; Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
15 gallon drums of oasis | - | oasis-146 | Pack: 15 gal (6117718) ; Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
Do you carry Oasis in 15-gallon drums? | - | oasis-146 | Pack: 15 gal (6117718) ; Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
kitchen roaches | - | pest-elimination | Do you run pest control on Guam? We need help with roaches.
`);

/* Typed fresh, the way a kitchen, a bar or a hotel would, after the search was written. */
const FRESH = table(`
where do i buy ultra san | - | ultra-san | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
our sanitizer dispenser is leaking | repair | hand-care | Can you help us with service for our dispenser?
do you guys have oasis 146 in the 64 ounce | - | oasis-146 | Pack: 6 × 64 oz (6102194) ; Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
got rats in the storeroom | - | pest-elimination | Do you run pest control on Guam? We need help with rats.
need new mats behind the bar | - | bar-mat | Pack: Mat, 12 × 12 in. (92972082) ; Which bar mats do you have on Guam?
which soap goes in the third sink | - | oasis-146 | Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
the dish machine wont start | repair | dishmachines | Can you help us with service for our dish machine?
price of oasis 146 | price | oasis-146 | What is the price of Oasis™ 146 Multi-Quat Sanitizer?
how much is orange force | price | orange-force | What is the price of Orange Force (Oasis™ 137)?
do you deliver to tumon | delivery | none | Can you deliver to us on Guam?
fruit flys at the bar | - | pest-elimination | Do you run pest control on Guam? We need help with fruit flies.
hotel linens smell bad | - | aquanomic | Which laundry detergents do you have on Guam for a hotel?
greasy hood vents | - | orange-force | Which degreasers do you have on Guam?
sanitizer for wiping tables | - | ultra-san, oasis-146, sink-surface | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
can i lease a conveyor dishwasher | - | dishmachines | Can we lease conveyor dish machines on Guam?
undercounter machine for a small cafe | - | dishmachines | Which undercounter dish machines do you have on Guam?
quaternary test strips | - | strips | Which quat test strips fit our sanitizer?
strips for chlorine | - | strips | Which chlorine test strips fit our sanitizer?
training for new dishwashers | - | dishmachines | Do you offer dishwashing training for staff on Guam?
my staff needs dish training | - | dishmachines, hand-dishwashing | Do you offer dishwashing training for staff on Guam?
floor cleanr | - | floor-care | Which floor cleaners do you have on Guam?
restrom cleaner | - | restrooms | Which restroom cleaners do you have on Guam?
toilet bowl cleaner refill | - | restrooms | What do you have on Guam for cleaning toilets?
foam soap for bathrooms | - | hand-care | Which hand soaps do you have on Guam?
hand sanitizer refills | - | hand-care | Which hand sanitizers do you have on Guam?
touchless soap dispensors | - | hand-care | Which touch-free dispensers do you have on Guam?
blue towels 150 | - | blue-towel | Pack: 150 per pack (6111-01-00) ; Which towels do you have on Guam?
bar towels | - | blue-towel | Pack: 150 per pack (6111-01-00) ; Which towels do you have on Guam?
wipes for tables | - | dry-wipe, blue-towel | Is the Disposable Dry Wipe Cleaning System available on Guam?
stainless polish for fridge | - | stainless | Pack: 12 × 17 oz (6100467) ; Is Stainless Steel Cleaner and Polish available on Guam?
17 oz stainless cleaner | - | stainless | Pack: 12 × 17 oz (6100467) ; Is Stainless Steel Cleaner and Polish available on Guam?
12x17 | - | stainless | Pack: 12 × 17 oz (6100467) ; Is Stainless Steel Cleaner and Polish available on Guam?
32 oz orange force | - | orange-force | Pack: 6 × 32 oz (6100463) ; Is Orange Force (Oasis™ 137) available on Guam?
oasis 137 | - | orange-force | Is Orange Force (Oasis™ 137) available on Guam?
oasis 2.5 | - | oasis-146, orange-force | Pack: 1 × 2.5 gal (6100536) ; Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
sink and surface 2 liter | - | sink-surface | Pack: 2 × 2 L (6102048) ; Is Sink & Surface Cleaner Sanitizer available on Guam?
2L | - | sink-surface | Pack: 2 × 2 L (6102048) ; Is Sink & Surface Cleaner Sanitizer available on Guam?
ultra san 5 gallon bucket | - | ultra-san | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
ultra san 1 gallon | - | ultra-san | Size: 1 gal (not on the list) ; Can we get Ultra San™ in that size on Guam?
aquanomic 2.0 | - | aquanomic | Is Aquanomic™ 2.0 Low-Temp available on Guam?
biocare laundry | - | aquanomic | Which laundry detergents do you have on Guam?
stain blaster | - | stainblaster | Is StainBlaster™ available on Guam?
makeup stains on sheets | - | stainblaster | Which stain removers do you have on Guam?
lime scale in dishwasher | - | hand-dishwashing | Which delimers do you have on Guam?
limescale | - | hand-dishwashing | Which delimers do you have on Guam?
delimer for es-2000 | - | hand-dishwashing | Which delimers do you have on Guam?
rinse additve | - | smartpower, solid-power-xl | Which rinse additives do you have on Guam?
solid brillance | - | solid-power-xl | Is Solid Brilliance available on Guam?
detergant | - | smartpower, solid-power-xl, hand-dishwashing, bar-glass, aquanomic | Which dish machine detergents do you have on Guam?
dish detergent for pots and pans | - | hand-dishwashing | Which dish detergents do you have on Guam?
grease on the floor | - | orange-force, floor-care | Which degreasers do you have on Guam?
termite inspection | - | pest-elimination | Do you run pest control on Guam? We need help with termites.
bedbugs in room 12 | - | pest-elimination | Do you run pest control on Guam? We need help with bedbugs.
ants in my kitchen and rats too | - | pest-elimination | Do you run pest control on Guam? We need help with ants.
better tasting ice | - | filtration | Which water filters do you have on Guam for ice?
ice tastes bad | - | filtration | Which water filters do you have on Guam for ice?
do you sell gloves | - | none | Do you have this on Guam, or something like it?
pizza oven cleaner | - | none | Do you have this on Guam, or something like it?
are you hiring | jobs | none | Are you hiring on Guam?
who do i call for service | repair | none | Can you help us with service or a repair?
detergent for es-4000 | - | smartpower, solid-power-xl | Which dish machine detergents do you have on Guam?
es 2000 ht | - | dishmachines | Model: ES-2000HT ; Is the ES-2000HT available on Guam?
how much oasis per gallon | mix | oasis-146, orange-force | What does the label say about using Oasis™ 146 Multi-Quat Sanitizer?
how to dilute oasis 146 | mix | oasis-146 | What does the label say about using Oasis™ 146 Multi-Quat Sanitizer?
mixing ratio for third sink | mix | oasis-146 | What does the label say about using Oasis™ 146 Multi-Quat Sanitizer?
mixed drinks | - | filtration | What do you have on Guam for water filtration?
how much sanitizer do i use | mix | ultra-san, oasis-146, sink-surface, smartpower, hand-care | Pack: 5 gal (6113961) ; What does the label say about using Ultra San™?
do you have anything for grease on the stove | - | orange-force | Which degreasers do you have on Guam?
i need soap for the bathroom dispensers | - | hand-care | Which soap dispensers do you have on Guam?
our glasses smell like lipstick | - | bar-glass | Pack: 2 × 64 oz (6102322) ; Which bar glass detergents do you have on Guam?
roach bait | - | pest-elimination | Do you run pest control on Guam? We need help with roaches.
steak house needs dish machine | - | dishmachines | Which dish machines do you have on Guam?
wet wipe towels 150 pack | - | blue-towel | Pack: 150 per pack (6111-01-00) ; Which towels do you have on Guam?
sanitizer for the bar sink please | - | oasis-146 | Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
what kills listeria | - | none | Do you have this on Guam, or something like it?
restroom supplies for hotel | - | restrooms, aquanomic, pest-elimination | What do you have on Guam for restrooms?
bleach 5 gal | - | ultra-san | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
bleach and test strips | - | strips, ultra-san | Which chlorine test strips fit our sanitizer?
oasis 146, orange force | - | oasis-146, orange-force | Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
stain remover for blood on sheets | - | stainblaster | Which stain removers do you have on Guam?
food safe sanitizer | - | ultra-san, oasis-146, sink-surface | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
no rinse sanitiser for counters | - | oasis-146 | Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
pot washing soap | - | hand-dishwashing | Which dish soaps do you have on Guam?
presoak for flatware | - | hand-dishwashing | Which presoaks do you have on Guam?
solid detergent | - | smartpower, solid-power-xl | Which dish machine detergents do you have on Guam?
high temp dishwasher detergent | - | smartpower, solid-power-xl | Which dish machine detergents do you have on Guam?
low-temp machine rental | - | dishmachines | Can we rent or lease low-temp dish machines on Guam?
1 gal orange force | - | orange-force | Size: 1 gal (not on the list) ; Can we get Orange Force (Oasis™ 137) in that size on Guam?
Aquanomic liquid | - | aquanomic | Which laundry detergents do you have on Guam?
pink stains in the toilet | - | restrooms, stainblaster | What do you have on Guam for cleaning toilets?
water spots on glasses | - | bar-glass | Pack: 2 × 64 oz (6102322) ; Which bar glass detergents do you have on Guam?
descale the coffee maker | - | none | Do you have this on Guam, or something like it?
ultrasan 5g | - | ultra-san | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
sink sanitizer 64oz | - | oasis-146 | Pack: 6 × 64 oz (6102194) ; Is Oasis™ 146 Multi-Quat Sanitizer available on Guam?
hand soap for kitchen staff | - | hand-care | Which hand soaps do you have on Guam?
moths | - | none | Do you have this on Guam, or something like it?
dispenser for hand soap broken | repair | hand-care | Can you help us with service for our dispenser?
do you have parts for es-2000 | parts | dishmachines | Do you have parts for ES-2000 on Guam?
quat ppm chart | - | strips, oasis-146 | Which quat test strips fit our sanitizer?
sanitizer log sheet | - | ultra-san, oasis-146, sink-surface | Pack: 5 gal (6113961) ; Is Ultra San™ available on Guam?
swimming pool | - | none | Do you have this on Guam, or something like it?
machine leaking under the sink | repair | none | Can you help us with service or a repair?
soft serve machine cleaner | - | none | Do you have this on Guam, or something like it?
beer glass cleaner | - | bar-glass | Pack: 2 × 64 oz (6102322) ; Which bar glass detergents do you have on Guam?
deodorizer | - | none | Do you have this on Guam, or something like it?
bed bug spray hotel | - | pest-elimination | Do you run pest control on Guam? We need help with bed bugs.
floor mats | - | none | Do you have this on Guam, or something like it?
chafing fuel | - | none | Do you have this on Guam, or something like it?
degreaser spray bottle 32 oz | - | orange-force | Pack: 6 × 32 oz (6100463) ; Which degreasers do you have on Guam?
`);

/* Not on the page. Each one says so and offers to ask, with the buyer's own words. */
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

test("every order code finds its product with the right pack already chosen", () => {
  let codes = 0;
  for (const p of PRODUCTS) {
    for (const { size, code } of p.packs ?? []) {
      if (!code || code === SHARED_CODE.code) continue;
      for (const typed of [code, `#${code}`, `order ${code}`, code.replace(/^(\d{4})/, "$1 ")]) {
        const a = answer(typed);
        assert.deepEqual(a.rows, [p.id], typed);
        assert.ok(a.message.includes(`Pack: ${size} (${code})`), `${typed}\n${a.message}`);
        wellFormed(a, typed);
      }
      codes += 1;
    }
  }
  assert.equal(codes, 15);
});

test("the code printed for two products asks which one", () => {
  const a = answer("6102047");
  assert.deepEqual(a.rows, ["sink-surface", "dry-wipe"]);
  assert.equal(a.about.pick.chosen, undefined);
  assert.deepEqual(a.about.pick.options, ["Sink & Surface Cleaner Sanitizer, 4 × 1 gal", "Empty canisters for dry wipes, 6 in a pack", "Not sure yet"]);
  const picked = ask.messageFor(a.about, { pick: a.about.pick.options[1], question: a.about.question, from: FROM });
  assert.ok(picked.startsWith("Code: 6102047\nItem: Empty canisters for dry wipes, 6 in a pack"), picked);
  // From either row the pack is chosen and the code goes along.
  assert.equal(ask.askAboutProduct(a.found.rows[0], a.found).pick.chosen, "4 × 1 gal (6102047)");
  assert.equal(ask.askAboutProduct(a.found.rows[1], a.found).pick.chosen, "6 empty canisters");
});

test("every product name finds that product first", () => {
  for (const p of PRODUCTS) {
    for (const typed of [p.name, p.name.toLowerCase().replace(/[™&()]/g, " ")]) {
      const a = answer(typed);
      assert.equal(a.found.rows[0]?.id, p.id, typed);
      assert.ok(a.message.includes(p.name), a.message);
      wellFormed(a, typed);
    }
  }
});

test("every model and brand inside a row finds that row and is named in the question", () => {
  for (const p of PRODUCTS) {
    for (const name of [...(p.names ?? []), ...(p.models ?? [])]) {
      for (const typed of [name, name.replace(/[™-]/g, " ").toLowerCase(), name.replace(/[™\s-]/g, "").toLowerCase()]) {
        const a = answer(typed);
        assert.equal(a.found.rows[0]?.id, p.id, typed);
        assert.ok(a.about.question.includes(name), `${typed}: ${a.about.question}`);
        wellFormed(a, typed);
      }
    }
  }
});

test("everything a home page pad lists can be found", () => {
  for (const pad of PADS) for (const [name] of pad.names) assert.equal(answer(name).found.rows[0]?.pad, pad.id, name);
});

for (const [typed, rows, says] of SEARCHES) {
  test(`"${typed}"`, () => {
    const a = answer(typed);
    assert.deepEqual(a.rows, rows.split(/,\s*/), `${typed} found ${a.rows.join(", ")}`);
    for (const part of says.split(" ; ")) assert.ok(a.message.includes(part), `missing "${part}" in\n${a.message}`);
    wellFormed(a, typed);
  });
}

for (const [typed, first, rows, says] of [...REPORTED, ...FRESH]) {
  test(`"${typed}"`, () => {
    const a = answer(typed);
    assert.equal([a.found.silver && "silver", a.found.heat && "heat", a.found.wants].filter(Boolean).join(" ") || "-", first);
    assert.equal(a.rows.join(", ") || "none", rows);
    for (const part of says.split(" ; ")) assert.ok(a.message.includes(part), `missing "${part}" in\n${a.message}`);
    wellFormed(a, typed);
  });
}

test("silver always brings its warning, whatever is typed with it", () => {
  const others = ["", ...PRODUCTS.map((p) => p.name), "test strips", "chlorine", "dishwasher", "5 gal", "6113961", "is it safe on", "rice cooker", "price"];
  for (const word of ["silver", "silverware", "silver plate", "tarnished"]) {
    for (const other of others) {
      for (const typed of [`${other} ${word}`, `${word} ${other}`]) {
        const a = answer(typed);
        assert.ok(a.found.silver, typed);
        for (const p of a.found.rows) {
          const about = ask.askAboutProduct(p, a.found);
          assert.ok(ask.messageFor(about, { question: about.question, from: FROM }).includes("Label says: Ultra San™ is not for silver or silver plate."), `${typed}: ${p.id}`);
        }
        assert.ok(a.message.includes("Ultra San™ is not for silver or silver plate."), typed);
      }
    }
  }
});

test("every printed pack finds its row, however it's typed, and only that pack is chosen", () => {
  for (const p of PRODUCTS) {
    for (const { size } of p.packs ?? []) {
      const ways = [size, size.replace(/×/g, "x"), size.replace(/ × /g, "x").replace(/ (gal|oz|L|in)\b/, "$1"), size.replace("gal", "gallon").replace("oz", "ounce"), size.replace("gal", "gallons").replace("oz", "ounces"), size.toUpperCase()];
      for (const typed of ways) {
        const { found, rows } = answer(typed);
        assert.ok(rows.includes(p.id), `${typed} found ${rows}`);
        assert.equal(packOf(p, found)?.size, size, typed);
        for (const q of found.rows) assert.equal(packOf(q, found)?.size, size, `${typed}: ${q.id}`);
        const named = answer(`${p.name} ${typed}`);
        assert.equal(named.rows[0], p.id, `${p.name} ${typed} found ${named.rows}`);
        assert.equal(packOf(p, named.found)?.size, size, `${p.name} ${typed}`);
      }
    }
  }
});

test("a size a product isn't listed in is kept as typed, and no pack is chosen", () => {
  for (const p of PRODUCTS.filter((x) => x.packs)) {
    for (const size of ["15 gal", "7 gal", "1 gal", "3 × 64 oz", "10 rolls", "9 L"]) {
      const { found, about, message } = answer(`${p.name} ${size}`);
      if (found.rows[0] !== p || packOf(p, found)) continue;
      assert.equal(about.pick, undefined, `${p.name} ${size}`);
      assert.ok(message.includes(size), message);
      assert.ok(!/\bPack:/.test(message), message);
      for (const k of p.packs) if (k.code) assert.ok(!message.includes(k.code), message);
    }
  }
});

for (const typed of NOT_LISTED) {
  test(`"${typed}" isn't listed, and says so`, () => {
    const a = answer(typed);
    assert.deepEqual(a.rows, []);
    assert.equal(a.message, `Looking for: ${typed}\n\n${NOTHING}\n\n${FROM}`);
  });
}

test("nothing typed, or only the company's name, shows everything", () => {
  for (const typed of ["", "   ", "Ecolab", "ecolab products", "products"]) assert.equal(find(typed), null, typed);
});

test("a question about a reading carries the number the kit really gave", () => {
  for (const t of Object.values(TESTS)) {
    for (const reading of t.readings) {
      const about = ask.askAboutReading(t, reading);
      const as = (line) => ask.messageFor(about, { line, question: about.question, from: FROM });
      const chosen = `Reading: ${[reading.past, reading.mark].filter(Boolean).join(" ")} ppm\n`;
      assert.ok(as(about.line.value).replace(/\u00a0/g, " ").startsWith(chosen), as(about.line.value));
      assert.ok(as("300").startsWith("Reading: 300 ppm\n"));
      assert.ok(as("300 ppm").startsWith("Reading: 300 ppm\n"));
      assert.ok(as("300").includes(`Label says: ${t.caution}`));
    }
  }
});

test("the strip question is whole with or without the sanitizer they use", () => {
  const about = ask.askAboutStrips("quat strips");
  const as = (line) => ask.messageFor(about, { line, question: about.question, from: FROM });
  assert.equal(as(""), `Looking for: quat strips\n\nWhich quat test strips fit our sanitizer?\n\n${FROM}`);
  assert.equal(as("Oasis 146"), `Looking for: quat strips\nWe use: Oasis 146\n\nWhich quat test strips fit our sanitizer?\n\n${FROM}`);
});
