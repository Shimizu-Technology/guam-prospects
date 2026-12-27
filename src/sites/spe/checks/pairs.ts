import { LISTED as LINES } from "../listed";
import type { GoodsId } from "../art/Goods";
import { search } from "../find";

/** Two words for every line, in each way a buyer types them: English, our letters, Japanese. */
const WORDS: Record<GoodsId, [string, string, string][]> = {
  fish: [["salmon", "ebi", "鮭"], ["shrimp", "hamachi", "えび"]],
  produce: [["cabbage", "daikon", "大根"], ["green onion", "negi", "ねぎ"]],
  rice: [["rice", "kome", "米"], ["brown rice", "genmai", "お米"]],
  soy: [["soy sauce", "shoyu", "醤油"], ["miso", "miso", "味噌"]],
  noodles: [["udon", "udon", "うどん"], ["ramen", "soba", "そば"]],
  tofu: [["tofu", "tofu", "豆腐"], ["natto", "natto", "納豆"]],
  seaweed: [["seaweed", "nori", "海苔"], ["bonito flakes", "kombu", "昆布"]],
  "frozen-foods": [["dumplings", "gyoza", "餃子"], ["edamame", "takoyaki", "枝豆"]],
  "frozen-fish": [["frozen tuna", "gindara", "切り身"], ["black cod", "anago", "明太子"]],
  seasonings: [["mayonnaise", "mirin", "マヨネーズ"], ["curry", "ponzu", "カレー"]],
  drinks: [["green tea", "ocha", "お茶"], ["coffee", "matcha", "抹茶"]],
  snacks: [["candy", "senbei", "せんべい"], ["chocolate", "mochi", "お菓子"]],
  kitchen: [["chopsticks", "hashi", "箸"], ["cutting board", "nabe", "鍋"]],
  foodpack: [["bento boxes", "bento", "弁当箱"], ["trays", "bento", "容器"]],
  daily: [["detergent", "senzai", "洗剤"], ["sponge", "supponji", "ごみ袋"]],
  hotel: [["slippers", "surippa", "スリッパ"], ["shampoo", "yukata", "タオル"]],
  seasonal: [["christmas decorations", "kadomatsu", "門松"], ["kadomatsu", "shimenawa", "しめ縄"]],
};

/** Buying a and not b. */
const EN = ["{a} no {b}", "{a}, no {b}", "{a} + {c} - {b}", "{a} and {b}, {b} not needed", "{a} and {b}, buying {b} elsewhere", "{a} and {b}, {b} next week", "{a} and {b}, delete {b}", "{a} and {b}, please remove the {b} from the order", "{a} and {b}, cancel the {b}", "2 cases {a} no {b}", "{a} y / {b} n"];
const ROMAJI = ["{a} no {b}", "{a}, no {b}", "{a} + {c} - {b}", "{a} to {b}, {b} wa fuyou", "{a} to {b}, {b} wa betsu de kau", "{a} to {b}, {b} wa raishu", "{a} to {b}, {b} wa sakujo", "{b} wa sakujo shite kudasai. {a} dake"];
const JA = ["{a}と{b}、{b}は不要", "{a}と{b}、{b}は別で買う", "{a}と{b}、{b}は来週", "{a}と{b}、{b}は来週に回して", "{a}と{b}、{b}は削除", "{b}は注文から削除してください。{a}だけ", "{a}だけ。{b}は注文から削除してください", "{a}と{b}、{b}は取り消し", "{a}と{b}、{b}は外してください", "{a}と{b}、{b}はキャンセルで", "{a}と{b}、{b}は抜いてください", "{a}と{b}、{b}はなしで", "{a}＋{c}－{b}", "{a}、{b}は別途手配します"];

/** Names that are Japanese with "no" in them, so the second word is what they want. */
const REAL = /^(?:udon|soba) no (?:tsuyu|men)$/;

/** For every two lines: what was ruled out is neither shown nor behind "Show what we matched". */
export function pairs(check: (group: string, what: string, got: string, want: string) => void, takes: (at: number) => boolean = () => true) {
  let at = 0;
  const lines = (query: string) => {
    const { found, held = [] } = search(query);
    return [...found, ...held].map(({ line }) => line.id);
  };
  for (const [i, one] of LINES.entries())
    for (const [j, two] of LINES.entries()) {
      if (one === two) continue;
      const third = LINES.find((_, k) => k !== i && k !== j && k >= (i + j) % (LINES.length - 2))!;
      for (const [script, frames] of [EN, ROMAJI, JA].entries())
        for (const [f, frame] of frames.entries()) {
          const word = (id: GoodsId, turn = 0) => WORDS[id][(f + turn) % 2]![script]!;
          const [a, b, c] = [word(one.id), word(two.id, i), word(third.id)];
          if (a === b || (script === 1 && REAL.test(`${a} no ${b}`))) continue;
          if (!takes((at += 1))) continue;
          const query = frame.replaceAll("{a}", a).replaceAll("{b}", b).replaceAll("{c}", c);
          const wanted = new Set([...lines(a), ...(frame.includes("{c}") ? lines(c) : [])]);
          const shared = lines(b).filter((id) => !wanted.has(id));
          check(process.env.FRAMES ? frame : "one of two ruled out", JSON.stringify(query), lines(query).filter((id) => shared.includes(id)).join(" "), "");
        }
    }
}

/** A courtesy, before or after. It never changes what is left out. */
const POLITE = ["{q} please", "{q} thanks", "{q} tnx", "hi {q}", "please {q}", "thanks {q}", "hi, {q}, thank you"];
const POLITE_JA = ["{q}お願いします", "{q}、お願いします", "すみません、{q}", "すみません{q}", "お願いします。{q}", "{q}。すみません"];

/** Every "leave out" search again, asked politely: the same lines, shown and behind the button. */
export function polite(queries: string[], check: (group: string, what: string, got: string, want: string) => void) {
  const lines = (query: string) => {
    const { found, held } = search(query);
    return `${found.map(({ line }) => line.id).sort().join(" ")} (${(held ?? []).map(({ line }) => line.id).sort().join(" ")})`;
  };
  for (const query of new Set(queries)) {
    const japanese = /[\u3041-\u9fff]/.test(query);
    for (const frame of japanese ? POLITE_JA : POLITE) check("asked politely", JSON.stringify(frame.replace("{q}", query)), lines(frame.replace("{q}", query)), lines(query));
  }
}
