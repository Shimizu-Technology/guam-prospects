import { search } from "../find";
import { about } from "../message";
import { noCards } from "./japanese";

/** Things that share a card, each by every name buyers use for it. */
const CARDS: string[][][] = [
  [["soy sauce", "shoyu", "shouyu", "醤油", "しょうゆ", "しょう油", "正油", "醬油", "ショウユ", "お醤油"], ["miso", "味噌", "みそ", "ミソ", "お味噌"]],
  [["bonito flakes", "katsuobushi", "dried bonito", "鰹節", "かつお節", "かつおぶし", "削り節", "花かつお"], ["kombu", "konbu", "kelp", "昆布", "こんぶ"], ["wakame", "わかめ", "若布"], ["nori", "海苔", "のり"]],
  [["coffee", "珈琲", "コーヒー"], ["black tea", "紅茶"], ["green tea", "緑茶", "抹茶", "matcha"], ["juice", "ジュース"]],
  [["udon", "うどん"], ["soba", "そば", "蕎麦"], ["ramen", "ラーメン"], ["pasta", "パスタ", "spaghetti"]],
  [["tofu", "豆腐", "とうふ", "お豆腐"], ["natto", "納豆"]],
  [["fruit", "果物"], ["vegetables", "野菜"], ["daikon", "大根"], ["cabbage", "キャベツ"]],
  [["salmon", "鮭", "サーモン"], ["tuna", "maguro", "まぐろ", "鮪"], ["shrimp", "prawns", "えび", "海老"]],
  [["pots", "鍋"], ["knives", "包丁", "ナイフ"], ["ladles", "おたま"]],
  [["gyoza", "餃子"], ["edamame", "枝豆"]],
];
const japanese = (text: string) => /[\u3041-\u9fff]/.test(text);

/** "No shoyu, miso only": in Japanese no card at all. In English what they turned down is in no name, description, picture, Ask sheet or message, in either language. */
export function names(check: (group: string, what: string, got: string, want: string) => void) {
  for (const card of CARDS)
    for (const no of card)
      for (const wanted of card) {
        if (no === wanted) continue;
        for (const a of no)
          for (const b of wanted) {
            if (japanese(a) || japanese(b)) {
              for (const query of [`no ${a}, 2 cs ${b}`, `${a}は不要、${b}だけ`, `${b}2ケース、${a}なし`, `${a}抜きで${b}`]) noCards(check, "by any name", query);
              continue;
            }
            const queries = [`no ${a}, ${b} only`, `2 cs ${b} - ${a} not needed`];
            for (const query of queries) check("by any name", `"${query}"`, search(query).found.flatMap(({ line, subject }) => {
              if (!("line" in subject)) return [];
              const said = [subject.as ?? "", ...(subject.as && subject.bare ? [] : [line.name.en, line.name.ja]), ...(subject.brief || !line.detail ? [] : [line.detail.en, line.detail.ja]), about(subject, "en"), about(subject, "ja"), ...(subject.crate ? [] : [line.drawn])].join("; ").replaceAll("|", "").toLowerCase();
              return no.filter((name) => (japanese(name) ? said.includes(name) : new RegExp(`(?<![a-z])${name.replace(/s$/, "")}`).test(said)));
            }).join(" "), "");
          }
      }
}
