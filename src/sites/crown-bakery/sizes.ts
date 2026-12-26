/** The bakery's notice for each size: which cakes need days, and what else needs notice. */
const LARGER = "3 days for the Ultimate cakes, Sponge Cake, Tiramisu and Ube Cheesecake, 4 for Cheesecake. Custom designs need notice too";
export const SIZES = [
  { name: "9\u00a0in\u00a0round", w: 9, h: 9, round: true, serves: "8–12", short: "Most flavors, ready made", stock: "Most flavors, ready made", ahead: "3 days for German Chocolate and Ube Cheesecake. Custom designs need notice too" },
  { name: "8\u00a0×\u00a012\u00a0in", w: 12, h: 8, round: false, serves: "16–20", short: "Usually some, in the most popular flavors", stock: "Usually some, in the most popular flavors", ahead: LARGER },
  { name: "12\u00a0×\u00a016\u00a0in", w: 16, h: 12, round: false, serves: "30–40", short: "Usually some, in chiffon", stock: "Usually some, in chiffon", ahead: LARGER },
  { name: "18\u00a0×\u00a024\u00a0in", w: 24, h: 18, round: false, serves: "60–80", short: "Every flavor needs notice", stock: undefined, ahead: "Every flavor needs notice, chiffon included. 3 days for the Ultimate cakes, Sponge Cake, Tiramisu and Ube Cheesecake, 4 for Cheesecake" },
];

export type Size = (typeof SIZES)[number];

/** The smallest size that serves this many, if one does. */
export const sizeFor = (people: number): Size | undefined => (people > 0 ? SIZES.find((s) => Number(s.serves.split("–")[1]) >= people) : undefined);

/** The question a size opens. */
export const aboutSize = (s: Size) => ({ kind: "size" as const, size: s.name, servings: `About ${s.serves.replace("–", " to ")} people`, stock: s.stock, ahead: s.ahead, notice: s.round ? 3 : 4 });
