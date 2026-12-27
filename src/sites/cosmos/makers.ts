/*
 * Which company each name was filed under in Cosmos's old web catalog. It's only here so "shampoo, no Unilever"
 * can leave Unilever's out. Nothing on a page says who makes what.
 */
const FILED: Record<string, string> = {
  Unilever:
    "dove,axe,lipton,best-foods,tresemme,sunsilk,cream-silk,suave,vaseline,st-ives,lifebuoy,omo,comfort,persil,rexona,sunlight,lever-2000,Knorr,Degree,Bertolli,Ragu,Noxzema,Q-tips",
  "General Mills":
    "cheerios,lucky-charms,trix,cocoa-puffs,golden-grahams,cinnamon-toast-crunch,chex-mix,betty-crocker,Kix,Bisquick,Boo Berry,Bugles,Cookie Crisp,Frosted Toast Crunch,Fruit by the Foot,Fruit Roll-Ups,Gardetto’s,Gold Medal,Nature Valley,Oatmeal Crisp,Old El Paso,Progresso,Total",
  Reckitt: "lysol,air-wick,lime-a-way,Mop & Glo,Glass Plus",
  Ferrero: "ferrero-rocher,nutella,kinder,Tic Tac,Hanuta",
  Mars: "mars,mms,snickers,skittles,starburst,3 Musketeers,Combos,Twix,Altoids,5 gum,Life Savers,Wrigley’s,Dove",
  Hershey: "hersheys,reeses,Almond Joy,Brookside,Heath,Kit Kat,Nutrageous,Skor,Symphony,Whatchamacallit,Whoppers",
  Mondelēz: "trident,dentyne,sour-patch-kids,Halls,Stride,Bubblicious,Bubbaloo",
  "M.Y. San": "skyflakes",
};
const MAKER = new Map(Object.entries(FILED).flatMap(([maker, names]) => names.split(",").map((name) => [name, maker] as const)));

/** Names on the wall that are also a company's. */
const COMPANY = new Map([
  ["mars", "Mars"],
  ["hersheys", "Hershey"],
  ["ferrero-rocher", "Ferrero"],
  ["skyflakes", "M.Y. San"],
]);
export const makerOf = (id: string) => MAKER.get(id);
export const companyOf = (id: string) => COMPANY.get(id);
/** An older name goes by the pack it belongs under, or by its own. Dove the chocolate has no pack here, and it's Mars's. */
export const makerOfOlder = ({ name, under }: { name: string; under?: string }, start: string) => (/Peanut Butter Puffs/.test(name) ? "General Mills" : MAKER.get(under ?? start));
