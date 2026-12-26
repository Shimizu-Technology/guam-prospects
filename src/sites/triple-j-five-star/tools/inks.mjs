/**
 * Every surface is a few flat tones, dark to light. `at` says how much light it takes to reach
 * each one, and `glint` is the wet highlight on top.
 */
const ink = (colors, at, glint, shine) => ({ colors, at, glint, shine });

/** Butcher's crimson: the outside of a muscle, then a freshly cut face. */
export const RAW = ink(["#3a0a12", "#6b131c", "#92202a", "#b03a38"], [0.24, 0.5, 0.86], "#e2a08c", 0.42);
export const FACE = ink(["#55101a", "#86202a", "#a82c31", "#c04b45"], [0.24, 0.48, 0.92], "#ecb49e", 0.46);
/** Warm beef fat. It never goes to pure white. */
export const FAT = ink(["#a77a56", "#d9b689", "#f0d9b2", "#fbeed3"], [0.26, 0.5, 0.8], "#fffaf0", 0.6);
export const BONE = ink(["#8a6f52", "#c9ae88", "#ecd9b8", "#fbf0d9"], [0.26, 0.5, 0.82]);
/** Seared: near black in the pan marks, then up through brown to a little gold. */
export const CRUST = ink(["#190b06", "#3a1a0c", "#5f2f15", "#8b4d22"], [0.26, 0.5, 0.78], "#e0a05a", 0.5);
export const BROWNFAT = ink(["#6b3510", "#b06a24", "#dfa04a", "#f8d28a"], [0.24, 0.46, 0.76], "#fff1cc", 0.5);
export const PINK = ink(["#7c2a24", "#b9544a", "#db8272", "#efaa97"], [0.24, 0.5, 0.86], "#ffe3d6", 0.5);
/** Smoked: black bark, brown beef, and the rosy ring between them. */
export const BARK = ink(["#0d0605", "#1f100a", "#38200f", "#5a351b"], [0.3, 0.56, 0.86], "#c98a52", 0.5);
export const BEEF = ink(["#411a10", "#743820", "#97522f", "#b56d3f"], [0.24, 0.48, 0.8], "#ecc79c", 0.5);
/** Juice on a fresh cut: one light tone, in small strokes. */
export const JUICE = ink(["#dba06a"], []);
export const RING = ink(["#5e1c1a", "#93392f", "#b25543"], [0.24, 0.6]);

export const RICE = ink(["#b79f7c", "#ddcbaa", "#f3e8d0", "#fffaf0"], [0.3, 0.52, 0.74]);
export const PLATE = ink(["#c5b190", "#e6d8bc", "#fbf3e0"], [0.3, 0.55]);
export const RIM = ink(["#07142c", "#0f2a55", "#1b3f78"], [0.3, 0.8]);
export const GRAVY = ink(["#240d05", "#43200c", "#653312"], [0.32, 0.72], "#c98744", 0.42);
export const WHITE = ink(["#cdbb9c", "#ece1cb", "#fffdf6"], [0.3, 0.55]);
export const YOLK = ink(["#c86c06", "#ee9d12", "#ffc433"], [0.3, 0.62], "#fff0bd", 0.5);
