import { search, soFar } from "../find";
import { LISTED } from "../listed";

/** Ways a buyer in Japanese turns {a} down, or would rather have {b}. */
export const TURNED = [
  "{b}、{a}は不要", "{a}はいりません。{b}をお願いします", "{a}なしで{b}", "{b}をください。{a}は避けたいです", "{b}、できれば{a}は避けたい",
  "{b}、{a}は遠慮したい", "{a}より{b}がいい", "{a}よりも{b}が欲しい", "{a}はしばらくいいです。{b}だけ", "{a}ではなく{b}",
  "{a}じゃない{b}はありますか", "{a}以外で{b}をお願いします", "{b}、{a}はNG", "{a}は苦手なので{b}で", "{a}が嫌いなので、{b}をください",
  "{b}をお願いします。{a}だと困ります", "{a}は使えないので{b}を探しています", "{a}になるくらいなら{b}で", "{a}もいいけど、{b}のほうが助かります", "{a}はもう十分あるので{b}を3箱",
  "{a}は控えています。{b}はありますか", "{b}が一番、{a}は二の次", "{a}はやめて{b}にします", "{a}はパス、{b}で", "{a}だったら要らないです。{b}ならお願いします",
  "{b}があれば{a}は結構です", "{a}にはうんざりなので{b}", "{a}は卒業して{b}に切り替えたい", "{b}をメインに、{a}は外したい", "{a}抜きでお願いします、{b}",
  "{b}（{a}は除く）", "{a}の代わりに{b}", "{a}、うちでは出せません。{b}ください", "{a}は在庫がだぶついていて、{b}が必要です", "どちらかというと{a}より{b}",
  "{a}をやめて{b}", "{a}は勘弁してください。{b}で", "{b}希望、{a}不可", "{a}は対象外で{b}", "{b}だけ。{a}は当分見送ります",
  "{a}はお客様に出しづらいので{b}を", "{a}は高いから{b}", "{a}は間に合っています、{b}を10袋", "{a}以外の{b}", "{b}が欲しいんですが、{a}は無しの方向で",
  // Said without one of the plain words for no.
  "{a}はノーサンキュー、{b}", "{a}をカットして{b}", "{a}お断り {b}", "{a}いらん {b}くれ", "{b} {a}ヤメ", "{a}ボツ、{b}", "{a}から離れて{b}", "{b}オンリー、{a}ゼロで",
  "{a}禁止 {b}", "{a}が入ってない{b}", "{b}！{a}ではないやつ", "{a}を使ってない{b}", "{a}じゃねえ、{b}", "{a}はもうたくさん {b}", "{a}アレルギーなので{b}", "{b}（{a}×）",
  "{b}、{a}を減らして", "{a}離れしたい。{b}", "{a}でない{b}", "{a}は仕入れ済み。{b}", "{a}の在庫処分中、{b}を", "{a}ではちょっと…{b}", "{a}はまた来月、{b}", "{a}以外なら何でも、{b}とか",
  "脱{a}、{b}", "{a}フリーの{b}", "非{a}の{b}", "{a}よか{b}", "{a}やめ{b}", "{a}いや{b}", "{b}（{a}じゃない方）", "{a}を避けた{b}",
  "{a}を切って{b}", "{a}の注文を取り下げ、{b}", "{a}は返品したい。{b}を送って", "{a}が多すぎたので{b}", "{a}→{b}", "{a}→{b}に変更", "{b}＞{a}", "{a}＜{b}",
  "{b} -{a}", "{b} ※{a}NG", "{b}（{a}ＮＧ）", "{b}、{a}ノー", "{a}撤廃、{b}", "{a}の代替で{b}", "{a}代替の{b}", "{a}もう飽きた{b}",
  "{a}は出ない。{b}", "{a}は合わず{b}", "{b}のみ希望。{a}混入不可", "{a}は好まない。{b}", "{b}。{a}の気分ではない", "{a}を頼んだ覚えはない。{b}です", "{a}が届いた。頼んだのは{b}", "{a}は下げて{b}",
  "{a}を外した{b}", "{b}一択、{a}はなし寄り", "{a}はいや。{b}", "{a}を除いた{b}", "{a}をのぞく{b}", "{a}はお休み。{b}", "{b}がメイン。{a}は当店では扱わない", "{a}控えめに{b}",
  "{a}少なめ{b}多め", "{a}から{b}へ", "{a}を{b}に", "{a}派ではなく{b}派", "{b}派です。{a}派ではない", "{a}ぬきの{b}", "{a}無しの{b}", "{a}ナシ{b}アリ",
  "{a}✕{b}○", "{a}:× {b}:○", "{a}は０、{b}は３箱", "{a}0箱 {b}3箱",
];
/** Two things on one card, or one that also comes the way they don't want. The last is every way the turned-down one is written on a card. */
export const PAIRS: [a: string, b: string, never: RegExp][] = [
  ["そば", "うどん", /そば|蕎麦|soba/i],
  ["コーヒー", "緑茶", /コーヒー|coffee/i],
  ["紅茶", "コーヒー", /紅茶|black tea/i],
  ["醤油", "味噌", /醤油|soy sauce/i],
  ["昆布", "わかめ", /昆布|kombu/i],
  ["豆腐", "納豆", /豆腐|tofu/i],
  ["冷凍", "魚", /冷凍|frozen/i],
  ["冷凍", "うどん", /冷凍|frozen/i],
  ["冷凍", "生の魚", /冷凍|frozen/i],
  ["冷凍", "新鮮な野菜", /冷凍|frozen/i],
  ["冷凍の魚", "鮮魚", /冷凍|frozen/i],
  ["プラスチック", "紙の容器", /プラスチック|plastic/i],
  ["プラスチックの容器", "箸", /プラスチック|plastic/i],
  ["野菜", "果物", /野菜|vegetable/i],
  ["中華調味料", "和風だし", /中・|chinese/i],
  ["紙コップ", "割り箸", /紙コップ|paper cup/i],
];
/** All that a search puts on the page: each card as the shelf writes it, and the buyer's own words that it repeats. */
export function shownFor(typed: string, { found, held, also, unlisted, hold } = search(typed)): string {
  const cards = [...found, ...(held ?? [])].flatMap(({ line: { id }, subject }) => {
    const { name, detail } = LISTED.find((one) => one.id === id)!;
    const own = "line" in subject ? subject : undefined;
    return [own?.as ?? "", ...(own?.bare ? [] : [name.en, name.ja]), ...(detail && !own?.brief ? [detail.en, detail.ja] : [])];
  });
  return [...cards, ...(also ?? []), ...(unlisted ?? []), ...(hold ?? [])].join(" / ").replaceAll("|", "");
}
/** No card may show or print what was turned down, however they say it. */
export function turned(check: (group: string, what: string, got: string, want: string) => void) {
  for (const [a, b, never] of PAIRS)
    for (const frame of TURNED) {
      const typed = frame.replaceAll("{a}", a).replaceAll("{b}", b);
      check("turned down in Japanese", JSON.stringify(typed), shownFor(typed).match(never)?.[0] ?? "", "");
      check("turned down in Japanese", `${JSON.stringify(typed)}, still typing`, shownFor(typed, soFar(typed)).match(never)?.[0] ?? "", "");
    }
}
