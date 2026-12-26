/** What a row is or is for, then words that fit it second-best, then words that only go along with those. */
export type Words = { is: string[]; also?: string[]; with?: string };

export const WORDS: Record<string, Words> = {
  "ultra-san": {
    is: ["ultra san", "chlorine", "chlorine sanitizer", "bleach", "sanitizer", "liquid sanitizer", "destainer", "low temp sanitizer", "dish machine sanitizer", "dishwasher sanitizer", "low temp dish machine sanitizer", "final rinse sanitizer", "rinse sanitizer"],
    also: ["dish machine", "machine", "low temp", "low temp machine", "low temp dish machine", "dispensing system"],
    with: "liquid commercial solution",
  },
  smartpower: {
    is: ["smartpower", "dish machine detergent", "dish machine soap", "dish machine chemicals", "solid sanitizer", "liquid detergent", "solid detergent", "rinse additive", "rinse aid", "rinse agent", "warewashing"],
    also: ["soap", "detergent", "presoak", "sanitizer", "solid", "dish machine", "chemicals", "powder"],
    with: "high low temp liquid",
  },
  "solid-power-xl": {
    is: ["solid power xl and solid brilliance", "solid power", "solid power xl", "solid brilliance", "brilliance", "solid detergent", "dish machine detergent", "dish machine soap", "rinse additive", "rinse aid", "rinse agent"],
    also: ["detergent", "solid", "dish machine", "chemicals"],
    with: "high low temp",
  },
  dishmachines: {
    is: [
      "dish machine", "dishwashing machine", "machine", "high temp", "low temp", "high temp machine", "low temp machine", "single rack", "double rack", "conveyor", "undercounter", "glasswasher",
      "tsc", "lease", "leasing", "rent", "rental", "training", "staff training", "dishwashing training", "warewashing training",
    ],
    also: ["warewashing", "energy saving", "staff", "commercial"],
    with: "small big large new used door type energy bar",
  },
  "oasis-146": {
    is: [
      "oasis 146 multi quat sanitizer", "oasis", "oasis 146", "146", "multi quat", "quat", "quaternary", "quaternary ammonium", "sanitizer", "no rinse", "no rinse sanitizer", "sanitizer concentrate", "third sink", "3 compartment sink", "3 compartment", "3 sink",
      "sink sanitizer", "bar sink sanitizer", "mop bucket sanitizer", "bucket sanitizer", "sanitizer bucket", "bar sink", "spray and wipe", "food contact sanitizer", "surface sanitizer", "sanitizer spray", "manual sanitizer",
    ],
    also: ["floor", "mop", "mop bucket", "sink", "spray", "concentrate", "food contact", "surface"],
    with: "liquid spray bottle concentrate solution",
  },
  "sink-surface": {
    is: ["sink and surface cleaner sanitizer", "sink and surface", "cleaner sanitizer", "sanitizer cleaner", "surface cleaner", "sink cleaner", "counter", "countertop", "counter cleaner", "countertop cleaner", "cutting board", "sanitizer cutting board", "cutting board sanitizer", "surface sanitizer", "sink sanitizer", "food contact", "sanitizer", "surface"],
    also: ["sink", "cleaner"],
    with: "spray bottle table prep solution",
  },
  "hand-dishwashing": {
    is: [
      "hand dishwashing", "dishwashing", "dish soap", "dish detergent", "dishwashing soap", "dishwashing liquid", "dishwashing detergent", "hand dish soap", "hand dish detergent", "manual dishwashing", "dish liquid", "pot", "pan", "pots and pans", "delimer", "descaler", "lime", "lime remover", "lime scale", "scale remover", "lime scale remover", "calcium", "calcium remover", "hard water", "hard water stain", "hard water scale",
      "pantastic", "lime a way", "solid lime a way", "dip it", "dip it xp", "solid silver power", "silver power", "scout", "presoak", "dish",
      "dish machine scale", "dish machine lime", "dish machine delimer", "dish machine descaler",
    ],
    also: ["detergent", "soap", "warewashing", "sink soap", "3 compartment sink", "manual"],
    with: "sink liquid manual concentrate pit",
  },
  "orange-force": {
    is: ["orange force", "orange force oasis 137", "oasis 137", "137", "degreaser", "grease", "grease remover", "grease cleaner", "multi surface", "multi surface cleaner", "multi purpose cleaner", "all purpose cleaner", "greasy soil", "orange cleaner"],
    also: ["cleaner", "oasis", "smoke", "surface"],
    with: "spray bottle concentrate",
  },
  stainless: {
    is: ["stainless steel cleaner and polish", "stainless", "stainless steel", "stainless cleaner", "stainless polish", "polish", "steel polish", "steel cleaner", "metal polish", "metal cleaner"],
    also: ["cleaner", "steel"],
    with: "spray sink appliance equipment refrigerator fridge freezer",
  },
  "dry-wipe": {
    is: ["disposable dry wipe cleaning system", "dry wipe", "wipe", "disposable wipe", "wipe roll", "canister", "empty canister", "wipe canister", "wipe dispenser", "roll", "wipe refill"],
    also: ["cleaner", "disposable", "cleaning system"],
    with: "large reusable",
  },
  "blue-towel": {
    is: ["wet wipe blue towel", "blue towel", "towel", "wet wipe", "wiping cloth", "cloth", "rag", "cleaning cloth", "cleaning towel", "kitchen towel", "bar towel", "foodservice towel"],
    also: ["wipe", "blue"],
    with: "bar foodservice reusable wet",
  },
  "floor-care": {
    is: ["floor care", "floor", "floor cleaner", "floor tool", "floor cleaning tool", "hard floor cleaner", "hard floor", "floor soap", "slippery floor", "mop", "mop head", "mop bucket"],
    also: ["cleaner"],
    with: "tile restroom hard daily",
  },
  restrooms: {
    is: ["restroom", "restroom cleaner", "restroom supplies", "bathroom", "bathroom cleaner", "toilet", "toilet cleaner", "toilet bowl", "toilet bowl cleaner", "comfort room", "cr", "washroom", "urinal"],
    also: ["cleaner", "bowl cleaner"],
    with: "floor spray tile",
  },
  "bar-glass": {
    is: ["liquid bar glass detergent", "bar glass detergent", "bar glass", "bar glass cleaner", "bar glass soap", "glass detergent", "glassware", "glassware detergent", "glass soap", "glass", "beer glass", "beer glass cleaner", "cloudy glass", "cloudy wine glass", "bar"],
    also: ["detergent", "low foam"],
    with: "soap detergent liquid",
  },
  "bar-mat": {
    is: ["interlocking bar mat and strips", "bar mat", "mat", "interlocking mat", "bar mat strip", "mat strip", "bar strip", "matting", "speed rail mat", "speed rail strip", "speed rail", "bar top mat", "beer tap", "beverage station", "wait station", "trough", "bar trough", "bar top trough", "bar top", "bar"],
    also: ["strip"],
    with: "rubber black drain beer tap",
  },
  filtration: {
    is: ["water filtration", "water filter", "filter", "filtration", "water", "water treatment", "water quality", "soda", "soda water", "mixed drink", "better ice"],
    also: ["ice", "ice machine filter", "water filter ice machine", "filter ice machine", "ice machine water filter", "ice filter", "soda filter", "bar"],
    with: "soda cartridge system drinking ice",
  },
  aquanomic: {
    is: ["aquanomic 2 0 low temp and biocare", "aquanomic", "aquanomic 2 0", "aquanomic low temp", "aquanomic 2 0 low temp", "aquanomic 2 0 low temp laundry", "aquanomic biocare", "aquanomic biocare solid laundry", "biocare", "laundry", "laundry detergent", "laundry soap", "laundry chemicals", "low temp laundry", "hotel laundry", "hotel", "linen", "linen detergent", "on premise laundry", "opl", "fabric softener", "softener"],
    also: ["detergent", "low temp", "resort", "laundry dispenser", "laundry equipment", "chemicals"],
    with: "liquid solid commercial powder",
  },
  stainblaster: {
    is: ["stainblaster", "stain", "stain remover", "laundry stain remover", "spot remover", "sunscreen", "sunscreen stain", "sunscreen stain remover"],
    also: ["laundry", "linen", "hotel laundry"],
    with: "blood coffee wine food oil makeup towel spray",
  },
  "hand-care": {
    is: [
      "hand care", "hand", "hand soap", "bar soap", "hand wash", "hand washing", "hand hygiene", "hand sanitizer", "foam hand sanitizer", "foam hand soap", "foam soap", "restroom soap", "bathroom soap", "foam sanitizer", "hand gel", "antibacterial soap", "antibacterial hand soap", "antibacterial",
      "dispenser", "soap dispenser", "hand soap dispenser", "sanitizer dispenser", "hand sanitizer dispenser", "touchfree", "touchfree dispenser", "touchfree soap dispenser", "touchfree sanitizer dispenser", "touchfree hand sanitizer dispenser", "automatic dispenser", "automatic soap dispenser",
    ],
    also: ["soap", "sanitizer", "foam", "gel", "hygiene", "automatic"],
    with: "bulk liquid alcohol wall mount mounted restroom",
  },
  "pest-elimination": {
    is: [
      "pest", "pest control", "pest elimination", "pest management", "pest program", "exterminator", "cockroach", "roach", "ipis", "daga", "langaw", "langgam", "anay", "surot", "rat", "mouse", "mice", "rodent", "fly", "fruit fly", "small fly", "large fly", "drainfly", "ant", "termite", "bed bug", "insect", "bug",
      "foodprotect", "hotelprotect", "pest intelligence", "ecolab pest intelligence", "hotel", "hotel pest control",
    ],
    also: ["control", "problem", "infestation", "resort"],
    with: "german american treatment spray trap poison killer removal bait service inspection hotel company",
  },
};

export const STRIPS: Words = {
  is: [
    "test strip", "strip", "testing strip", "test paper", "test kit", "testing kit", "chlorine strip", "quat strip", "sanitizer strip", "quat paper", "chlorine paper", "bleach paper", "sanitizer paper", "dish machine strip", "chlorine test", "quat test", "sanitizer test", "litmus", "litmus paper", "litmus strip", "ppm", "ppm test",
    "qt 40", "qt 10", "ppm strip", "hydrion", "hydrion paper", "sink strip",
  ],
  also: ["chlorine", "bleach", "quat", "sanitizer", "dish machine", "sink", "third sink", "3 compartment sink", "3 sink", "test", "kit", "paper", "oasis 146", "oasis", "ultra san", "low temp", "high range", "for"],
};
