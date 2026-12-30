import { codeOf } from "./lib";

/** Item id in data/items.json, its ounces, and how tall the real glass stands in inches, so every picture shares one scale. */
export const GLASSES: [id: number, oz: number | null, inches: number][] = [
  [281, 1, 2.88],
  [290, 2, 0],
  [314, 2, 2.88],
  [286, 5, 3.5],
  [294, 5.5, 4.5],
  [287, 6, 4],
  [307, 6, 5.88],
  [300, 6.5, 6.13],
  [279, 7.75, 3.5],
  [299, 7.75, 3.5],
  [280, 8, 4.88],
  [292, 8, 4.63],
  [309, 8, 9.25],
  [302, 9, 5],
  [303, 9, 3.38],
  [301, 9, 4.5],
  [306, 10, 7],
  [289, 10.25, 3.5],
  [288, 10.5, 5.25],
  [283, 12, 5.5],
  [293, 12, 3.75],
  [295, 12, 5.63],
  [297, 12, 4.63],
  [313, 12, 8.38],
  [282, 12.5, 5.63],
  [298, 14, 4.75],
  [305, 14.5, 4.38],
  [296, 15, 8.25],
  [285, 16, 6.63],
  [304, 16, 5.88],
  [308, 16, 6.13],
  [310, 16, 8.92],
  [315, 16, 8.86],
  [312, 21, 6],
  [284, 34, 8],
  [311, null, 7],
];
/** The list for this mug's code gives no height, so it stands at the height of the same mug under another code. */
export const ABOUT = 312;
export const inchesOf = (id: number) => GLASSES.find(([one]) => one === id)?.[2] ?? 0;
/** The picture of a glass, by its Libbey code. */
export const pictureOf = (id: number) => `glass-${codeOf(id)}`;
