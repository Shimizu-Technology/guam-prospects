// The product search, one search at a time: what it finds, in order, and the message the first answer would send.
// Run: npm run test:ecolab
import assert from "node:assert/strict";
import test from "node:test";
import { PADS, PRODUCTS, SHARED_CODE, TESTS } from "./data.ts";
import { find } from "./find.ts";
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
      ? ask.askAboutStrips(found.asked)
      : found.rows[0]
        ? ask.askAboutProduct(found.rows[0], found)
        : ask.askAboutMissing(typed);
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
bar soap | hand-care, bar-glass | Which hand soaps do you have on Guam?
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

/* Not on the page. Each one says so and offers to ask, with the buyer's own words. */
const NOT_LISTED = table(`
disinfectant
delivery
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
silver necklace
bee
plates
pillowcases
toilet brush
grout cleaner
hand towels
sanitizer bucket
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
dish machine repair
napkins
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
  for (const pad of PADS) for (const name of pad.names) assert.equal(answer(name).found.rows[0]?.pad, pad.id, name);
});

for (const [typed, rows, says] of SEARCHES) {
  test(`"${typed}"`, () => {
    const a = answer(typed);
    assert.deepEqual(a.rows, rows.split(/,\s*/), `${typed} found ${a.rows.join(", ")}`);
    for (const part of says.split(" ; ")) assert.ok(a.message.includes(part), `missing "${part}" in\n${a.message}`);
    wellFormed(a, typed);
  });
}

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
