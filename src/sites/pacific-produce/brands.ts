/**
 * Brands buyers put in front of a food. The list prints none of them, so a brand comes off before the search:
 * the food is what gets looked up, and the page says to ask which brand. No brand here is ever shown.
 * After "=" is the food a buyer means by the name alone.
 */
const NAMES = `
s ?(?:&|and|n) ?w(?:['’]?s)?
b ?(?:&|and|n) ?m
a ?(?:&|and|n) ?w
arm (?:and|&|n|\\+)? ?hammers? = baking powder
(?<!\\b(?:the|a|at|our|my) )ball ?parks? = frankfurters
welchs? = fruit snacks
motts? = applesauce, fruit snacks
sunny select = popcorn
dinty moore = soup bowls
campbells? = soup bowls
crisco = shortening
skippy = peanut butter
jif = peanut butter
quaker(?= oat| instant| old| quick|$|,) = oatmeal
star ?kist = tuna
bumble ?bee = tuna
chicken of the sea = tuna
hellmann?s? = mayonnaise
best foods = mayonnaise
maruchan = cup noodles
nissin = cup noodles
hormel
stagg
heinz
hunts?(?! meat)
del monte
dole
libbys?
tyson'?s?
foster farms?
perdue
butterball
jennie ?-?o
farmer johns?
farmland
smithfield
johnsonville
jimmy deans?
oscar mayers?
hillshire(?: farms?)?
hebrew national
nathans
bar-? ?s
sabrett
vienna beef
zeigler
palm(?= (?:brand )?(?:corn|lunch|canned|beef)) = corned beef
rosarita
hereford
treet
krusteaz
uncle ben'?s?
lipton
top ramen
la choy
mission
bays
rhodes
boars head
land o ?lakes
kraft
kelloggs?
nutri-?grain
nature valley
general mills
betty crockers?
pillsbury
aunt jemimas?
bisquick
kikkoman
carnation
hersheys?
mccormick
nestle
knorr
prego
ragu
contadina
barilla
uncle bens
bens original
mahatma
kokuho(?: rose)?
calrose brand
ore-? ?ida
mccain
simplot
lamb weston
birds eye
green giant
sun-? ?maid
ocean spray
tropicana
minute maid
sunkist
chiquita
driscolls?
wesson
mazola
argo
clabber girl
rumford
domino(?= sugar)
c ?& ?h(?= )
orville redenbachers?
act ii
pop secret
chef boyardee
progresso
kirkland(?: signature)?
members mark
great value
sysco
us foods
swanson
tulip(?= luncheon| spam| ham|$)
pam(?= (?:cooking|spray|non))
huffy(?= )
miller(?= (?:hot|frank|sausage|beef))
redondos?
ma ?ling = spam
purefoods
gortons?
van holtens?
zippys?
cdo
hereford
lady'?s choice
mama sitas?
san marcos
`
  .trim()
  .split("\n")
  .map((line) => line.split(" = ") as [string, string?]);

const BRANDS = NAMES.map(([name, food]): [RegExp, string | undefined] => [new RegExp(`(?<![\\p{L}\\d'’-])(?:${name.replace(/ (?![?)&|(])/g, "[ -]?").replace(/s\?$/, "['’]?s?").replace(/s(?=$|\)|\[)/g, "['’]?s")})(?:['’]s)?(?:[ -]brand)?(?![\\p{L}\\d'’])`, "giu"), food]);

/** Each brand spelled out, without the parts that say where it counts: "ball park", "land o lakes". */
function plainly(name: string): string {
  let left = name;
  // Lookarounds can hold brackets of their own, so they're cut by counting.
  for (let at = left.search(/\(\?<?[=!]/); at >= 0; at = left.search(/\(\?<?[=!]/)) {
    let depth = 0;
    let end = at;
    do {
      if (left[end] === "(") depth += 1;
      if (left[end] === ")") depth -= 1;
      end += 1;
    } while (depth > 0 && end < left.length);
    left = left.slice(0, at) + left.slice(end);
  }
  return left.replace(/\(\?:[^)]*\)\??/g, " and ").replace(/\[[^\]]*\]\??/g, "").replace(/-\? \?|\\b| \?/g, " ").replace(/['’]\?/g, "").replace(/s\?/g, "s").replace(/\?-\?/g, "").replace(/\?/g, "").replace(/-/g, " ").replace(/\s+/g, " ").trim();
}
/** Short ones are a letter away from too many real words. */
const SPELLED = NAMES.map(([name, food]) => ({ words: plainly(name).split(" "), food })).map(({ words, food }) => ({ size: words.length, letters: words.join(""), food })).filter(({ letters }) => letters.length >= 3);
// This one is on the list under its own name, so only a slip of it is read here.
SPELLED.push({ size: 1, letters: "spam", food: "spam" });

/** Words of their own, each a letter from a brand. "Bananas are done" isn't about Dole. */
export const OWN_WORDS = new Set(
  `done dose dope dome doll dolls dove doze dote dolt role mole bole ways says days hays jays lays bars bats bans bads bags pad pads pal pals pale palms pat paw par pap dam cam calm balm psalm hurt hurts hunt hint hints haunt punt runt stunt hut huts hung hunk
    hunks aunts shunt craft crafts draft graft raft kraut greet tweet rage quake quakes lesson lessons fission omission progress miller millers killer filler muller milder tiller motto mottos moth moths mutt mitt mitts moat mort molt stage stag stags nettle pestle nestled
    largo tulips huff puffy fluffy snippy skimpy gif jig tarnation argon treed trek`.split(/\s+/),
);
/** Where they also buy. "We now get bananas from Sysco" says what they don't need, so it's read whole. */
const ELSEWHERE = /\b(?:from|with|to|at|through|using?|via|called|than|goes?|went)\s+(?:sysco|us foods)\b/i;

/** For the tests. */
export const SPELLINGS = NAMES.map(([name]) => plainly(name));

/** One letter added, dropped, changed or swapped with the next. */
function oneOff(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}

/** "Spamm", "dinty more", "kikoman": a brand with one letter wrong is still that brand, unless it's another word. */
function misspelled(piece: string, isWord: (word: string) => boolean): { before: string; after: string; food?: string } | null {
  const tokens = [...piece.matchAll(/[\p{L}'’]+/gu)].map((m) => ({ at: m.index, end: m.index + m[0].length, word: m[0].toLowerCase().replace(/['’]/g, "") }));
  for (const size of [4, 3, 2, 1]) {
    for (let i = 0; i + size <= tokens.length; i += 1) {
      const run = tokens.slice(i, i + size);
      const letters = run.map((t) => t.word).join("");
      // Two words that are nearly a brand's two words are that brand. "Best food" and "us food" are only talk.
      if (letters.length < 3 || (size === 1 && OWN_WORDS.has(letters)) || ((size === 1 || letters.length < 8 || /^(?:usfoods?|bestfoods?)$/.test(letters)) && run.every((t) => isWord(t.word)))) continue;
      const brand = SPELLED.find((b) => b.size === size && (oneOff(letters, b.letters) || (b.letters.endsWith("s") && b.letters.length > 4 && oneOff(letters, b.letters.slice(0, -1)))) && (b.letters.length > 4 || letters.length >= b.letters.length));
      if (brand) return { before: piece.slice(0, run[0]!.at), after: piece.slice(run.at(-1)!.end), food: brand.food };
    }
  }
  return null;
}

interface Reader {
  /** A word in its own right, so never a brand spelled wrong. */
  isWord: (word: string) => boolean;
  /** These words name a food. */
  isFood: (text: string) => boolean;
  /** These words say no to something. */
  saysNo: (text: string) => boolean;
}

/** "Hormel", and nothing else. */
export const isBrand = (words: string) => BRANDS.some(([name]) => words.trim() !== "" && words.replace(name, "").trim() === "");

/** Takes the brands out. One that comes with any "no" stays in, so the "no" is read with it. */
export function withoutBrands(text: string, { isFood, saysNo, isWord }: Reader): { text: string; brand: boolean } {
  let brand = false;
  const standIn = (before: string, after: string, food?: string) =>
    food && !isFood(`${before.split(/\b(?:and|or|plus)\b/i).at(-1)!} ${after.split(/\b(?:and|or|plus)\b/i)[0]!}`) ? ` ${food} ` : " ";
  const left = text
    .split(/([,;\n]|[.!?](?=\s|$))/)
    .map((piece) => {
      if (ELSEWHERE.test(piece)) return piece;
      let bare = piece;
      let means: string | undefined;
      for (const [name, food] of BRANDS) {
        // "A case of Crisco and some bacon": with no food beside it, the name is the food.
        const now = bare.replace(name, (...all) => {
          const at = all.find((part): part is number => typeof part === "number")!;
          return standIn(bare.slice(0, at), bare.slice(at + (all[0] as string).length), food);
        });
        if (now === bare) continue;
        bare = now;
        means ??= food;
      }
      if (bare === piece) {
        const slip = misspelled(piece, isWord);
        if (slip) bare = `${slip.before}${standIn(slip.before, slip.after, slip.food)}${slip.after}`;
      }
      if (bare === piece || saysNo(` x ${bare} `) || saysNo(piece)) return piece;
      brand = true;
      return !isFood(bare) && means ? `${bare} ${means}` : bare;
    })
    .join("");
  return { text: left, brand };
}
