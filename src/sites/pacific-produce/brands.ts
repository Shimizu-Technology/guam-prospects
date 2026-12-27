/**
 * Brands buyers put in front of a food. The list prints none of them, so a brand comes off before the search:
 * the food is what gets looked up, and the page says to ask which brand. No brand here is ever shown.
 * After "=" is the food a buyer means by the name alone.
 */
const NAMES = `
arm (?:and|&|n|\\+)? ?hammers? = baking powder
(?<!\\b(?:the|a|at|our|my) )ball ?parks? = frankfurters
welchs? = fruit snacks
motts? = fruit snacks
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
`
  .trim()
  .split("\n")
  .map((line) => line.split(" = ") as [string, string?]);

const BRANDS = NAMES.map(([name, food]): [RegExp, string | undefined] => [new RegExp(`(?<![\\p{L}\\d'’-])(?:${name.replace(/ (?![?)&|(])/g, "[ -]?").replace(/s\?$/, "['’]?s?").replace(/s(?=$|\)|\[)/g, "['’]?s")})(?:['’]s)?(?:[ -]brand)?(?![\\p{L}\\d'’])`, "giu"), food]);

interface Reader {
  /** These words name a food. */
  isFood: (text: string) => boolean;
  /** These words say no to something. */
  saysNo: (text: string) => boolean;
}

/** Takes the brands out. One that comes with any "no" stays in, so the "no" is read with it. */
export function withoutBrands(text: string, { isFood, saysNo }: Reader): { text: string; brand: boolean } {
  let brand = false;
  const left = text
    .split(/([,;\n]|[.!?](?=\s|$))/)
    .map((piece) => {
      let bare = piece;
      let means: string | undefined;
      for (const [name, food] of BRANDS) {
        const now = bare.replace(name, " ");
        if (now === bare) continue;
        bare = now;
        means ??= food;
      }
      if (bare === piece || saysNo(` x ${bare} `) || saysNo(piece)) return piece;
      brand = true;
      return !isFood(bare) && means ? `${bare} ${means}` : bare;
    })
    .join("");
  return { text: left, brand };
}
