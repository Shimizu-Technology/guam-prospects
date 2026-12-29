/**
 * Advance widths of Anybody ExtraBold, in thousandths of an em, at width 50, 100 and 150.
 * They let one typeface stretch or squeeze to fill any label, the way a printer sets a pack.
 */
const EM: Record<string, [number, number, number]> = {
  "0": [337, 640, 943],
  "1": [297, 603, 911],
  "2": [336, 654, 973],
  "3": [331, 654, 977],
  "4": [363, 647, 932],
  "5": [331, 646, 960],
  "6": [331, 652, 973],
  "7": [293, 586, 879],
  "8": [331, 644, 956],
  "9": [331, 653, 975],
  "A": [338, 739, 1142],
  "B": [337, 710, 1084],
  "C": [337, 706, 1075],
  "D": [335, 702, 1070],
  "E": [229, 593, 957],
  "F": [229, 552, 875],
  "G": [338, 729, 1120],
  "H": [337, 722, 1107],
  "I": [170, 332, 493],
  "J": [335, 700, 1065],
  "K": [348, 673, 1000],
  "L": [232, 539, 846],
  "M": [548, 963, 1377],
  "N": [435, 831, 1228],
  "O": [334, 729, 1125],
  "P": [338, 676, 1015],
  "Q": [337, 730, 1125],
  "R": [341, 688, 1035],
  "S": [340, 710, 1081],
  "T": [282, 667, 1053],
  "U": [339, 732, 1125],
  "V": [350, 724, 1098],
  "W": [555, 1068, 1581],
  "X": [367, 725, 1084],
  "Y": [359, 731, 1103],
  "Z": [233, 610, 988],
  "a": [348, 700, 1053],
  "b": [337, 698, 1060],
  "c": [342, 660, 978],
  "d": [338, 703, 1068],
  "e": [342, 698, 1055],
  "f": [263, 526, 789],
  "g": [338, 706, 1075],
  "h": [336, 690, 1045],
  "i": [174, 313, 453],
  "j": [179, 328, 478],
  "k": [355, 668, 980],
  "l": [170, 312, 454],
  "m": [505, 1014, 1524],
  "n": [336, 687, 1038],
  "o": [337, 700, 1063],
  "p": [337, 698, 1060],
  "q": [338, 699, 1061],
  "r": [336, 684, 1032],
  "s": [345, 690, 1036],
  "t": [254, 551, 848],
  "u": [339, 686, 1034],
  "v": [355, 669, 983],
  "w": [579, 1001, 1423],
  "x": [358, 689, 1021],
  "y": [368, 664, 960],
  "z": [231, 574, 917],
  "&": [437, 847, 1257],
  ".": [177, 262, 346],
  ",": [191, 329, 466],
  "'": [133, 196, 258],
  "’": [127, 216, 305],
  "-": [218, 479, 739],
  "é": [342, 698, 1055],
  "(": [214, 389, 563],
  ")": [215, 393, 570],
  "?": [357, 659, 961],
  " ": [95, 260, 425]
};
const FALLBACK: [number, number, number] = [340, 690, 1040];

export const NARROWEST = 62;
export const WIDEST = 150;

function widthAt(text: string, stretch: number): number {
  let total = 0;
  for (const char of text) {
    const [narrow, normal, wide] = EM[char] ?? FALLBACK;
    total += stretch <= 100 ? narrow + ((normal - narrow) * (stretch - 50)) / 50 : normal + ((wide - normal) * (stretch - 100)) / 50;
  }
  return total / 1000;
}

export interface Fit {
  size: number;
  /** font-stretch, in percent */
  stretch: number;
  /** The width the text will take, in the same unit as `size`. */
  length: number;
}

/** Set `text` at `size` and stretch it to `width`; shrink only when `least`, the narrowest cut allowed, is still too wide. */
export function fitText(text: string, width: number, size: number, widest = WIDEST, least = NARROWEST): Fit {
  const narrowest = widthAt(text, least) * size;
  if (narrowest >= width) return { size: (size * width) / narrowest, stretch: least, length: width };
  const broadest = widthAt(text, widest) * size;
  if (broadest <= width) return { size, stretch: widest, length: broadest };
  let low = least;
  let high = widest;
  for (let i = 0; i < 12; i += 1) {
    const middle = (low + high) / 2;
    if (widthAt(text, middle) * size < width) low = middle;
    else high = middle;
  }
  return { size, stretch: Math.round(low * 10) / 10, length: width };
}
