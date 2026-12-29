import { LISTED as LINES } from "../listed";
import type { GoodsId } from "../art/Goods";
import { search } from "../find";
import { noCards } from "./japanese";
import { shows } from "./refused";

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
/** In Japanese all of these leave no card. */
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
          if (script === 2) {
            noCards(check, "one of two ruled out", query);
            continue;
          }
          const wanted = new Set([...lines(a), ...(frame.includes("{c}") ? lines(c) : [])]);
          const shared = lines(b).filter((id) => !wanted.has(id));
          check("one of two ruled out", JSON.stringify(query), lines(query).filter((id) => shared.includes(id)).join(" "), "");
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
    // "Please opening a case of udon was easy" isn't English.
    // "No ramen, udon" may turn down both. "No ramen, udon please" asks for the udon.
    const both = /\b(?:no|not|cancel|skip) [a-z ]+, [a-z ]+$/i.test(query);
    for (const frame of japanese ? POLITE_JA : POLITE.filter((polite) => !(polite.startsWith("please") && /^opening/.test(query)) && !(both && polite === "{q} please"))) check("asked politely", JSON.stringify(frame.replace("{q}", query)), lines(frame.replace("{q}", query)), lines(query));
  }
}

/** The letters after each one: what has to be shown, and what never may be. "=" is an exact match with nothing left over. */
const NAMED_FIRST: [frame: string, shown: string, never: string][] = [
  ...["{a} is the one I don't want. {b} please.", "{a} I don't need. {b} please", "{a} isn't what I want. {b} please"].map((frame) => [frame, "b", "a"] as [string, string, string]),
  ["{a} and {b} are off the list. What else do you have?", "", "ab"],
  ["{a} and {b} are a no go, send 2 cs {c}", "c", "ab"],
  ["{a} & {b} didn't sell, {c} please", "c", "ab"],
  ...["are out", "didn't sell", "aren't needed", "I don't need", "are covered", "elsewhere", "no thanks", "can wait", "bombed"].flatMap((no) => [[`{a}, {b} and {c} ${no}`, "", "abc"], [`{a} and {b} ${no}`, "", "ab"]] as [string, string, string][]),
  ["{a} and {b} are sold out here, send 2 cs", "ab=", ""],
  ["{a}, {b} and {c} are out, please send more", "abc=", ""],
  // A no beats a yes, wherever it stands and whatever else asks for it.
  ...["{a} or {b} but no {b}", "{a} and {b}, scratch {b}", "{a} and {b}, drop the {b}", "no {b}. {a} and {b}", "{b}, {a} and {b} but no {b}"].map((frame) => [frame, "a", "b"] as [string, string, string]),
  ...["no thanks on {a}, {b} please", "not a fan of {a}. {b} 5 cases", "we're loaded with {a} so just the {b}"].map((frame) => [frame, "b", "a"] as [string, string, string]),
  ["no thanks on {a} and {b}, {c} please", "c", "ab"],
  ["{a} and {b}, just the second one", "", "ab"],
  ["{a} and {b}, the latter please", "", "ab"],
  // Who is ordering isn't an item, and the dash after it isn't a minus.
  ...["Mosa's - 4 cs {a}, 2 cs {b}", "P.O. 4471 - 12 bx {a}, 6 bx {b}", "PO #4471 - 12 cs {a}, 6 cs {b}"].map((frame) => [frame, "ab=", ""] as [string, string, string]),
  ...["can you drop 5 cases {a} tomorrow", "no {a} left, send 4", "no {a} on the shelf, need 3 cases"].map((frame) => [frame, "a", ""] as [string, string, string]),
  ["{a} (skip), {b}, {c}", "bc", "a"],
  ["{b}, {a} (skip), {c}", "bc", "a"],
  ["{a} and {b} (skip both), {c}", "c", "ab"],
  ["{a} or {b} but not {c}", "ab", "c"],
  ["anything other than {a}", "", "a"],
  ["something besides {a}", "", "a"],
  ["any but {a}", "", "a"],
  ["make that 2 cs {b} only", "b=", ""],
  ["2 cs {a}, 1 cs {b} for our new place in Tumon. Opening Jan 15. Thanks! - Ben", "ab=", ""],
  ["We don't have a wholesale account yet, need 5 cs {a}", "a=", ""],
  ...["u got {a}", "do yall have {a}", "can u send {a}", "r u able to get {a}"].map((frame) => [frame, "a=", ""] as [string, string, string]),
  // Who signed it and where it goes aren't items.
  ...["4 cs {a}, 2 cs {b} -Joe", "4 cs {a}, 2 cs {b} (Joe @ Proa)", "4 cs {a}, 2 cs {b}. Thanks! -Joe at Proa", "4 cs {a}, 2 cs {b}, deliver to 123 Marine Corps Dr", "{a} x3 {b} x2", "{a} qty 5, {b} qty 6"].map((frame) => [frame, "ab=", ""] as [string, string, string]),
  ["{a} 3 {b} 2 {c} 1", "abc=", ""],
  ...["cancel the {a} keep the {b}", "hold the {a}, double the {b}", "nix the {a}, double the {b}"].map((frame) => [frame, "b", "a"] as [string, string, string]),
  ["5 cs {a}; hold {b}", "a", "b"],
  ["{a}, no durian", "a", ""],
  ["PO#4471 {a} 10", "a=", ""],
  ["besides {a} we also need {b}", "ab=", ""],
  ["besides {a} we need {b} too", "ab=", ""],
  ["{a} if you have it, if not {b}", "ab=", ""],
  ["{b} if no {a}", "ab=", ""],
  ["no {b} or {c} just {a}", "a", "bc"],
  ["2 cs {a}, 1 cs {b}, skip the fries", "ab", ""],
  ["2 cs {a}, 3 cs {b}, no pizza please", "ab", ""],
  ["2 cs {c}, swap {b} in for the {a}", "bc", "a"],
  ...["why is there no {a}", "how come no {a}", "you have no {a}?", "you don't have any {a}?", "{a} please, don't be late"].map((frame) => [frame, "a=", ""] as [string, string, string]),
  ["need sum {a} n {b} 4 da weekend", "ab=", ""],
];
/** The same in Japanese: no card, whatever they ask for beside it. */
const NOT_IN_JAPANESE = ["{a}は要りません。{b}をお願いします", "{a}と{b}は不要です。{c}をください", "{a}と{b}は売れませんでした。{c}をお願いします", "{a}（不要）、{b}、{c}", "{a}と{b}は別で買います", "{a}、{b}、{c}は不要です", "{a}・{b}は対象外", "{a}か{b}、でも{b}はなし", "{a}と{b}、やっぱり{b}はやめます", "{b}は不要。{a}と{b}", "{a}は結構です、{b}をお願いします", "{a}は余っているので、{b}だけ", "{a}と{b}、2番目だけ", "{a}と{b}、後の方だけお願いします", "{a}はキャンセル、{b}はそのままで", "{a}をキャンセルして{b}は残してください", "{a}は保留、{b}は2倍で", "{a}があれば{a}、なければ{b}", "{a}がなければ{b}をお願いします", "{a}2ケース、{b}1ケース、ポテトはいりません"];
/** And orders that read plainly from end to end. */
const WHOLE_JAPANESE = ["{a}×3 {b}×2", "{a}のほかに、{b}も必要です", "{a}4ケース、{b}2ケース", "{a}と{b}はありませんか？", "{a}と{b}を探しています", "{a}\n{b}", "{a} 5箱\n{b} 3箱", "{a}や{b}はありますか", "{a}を5箱と{b}を2箱お願いします"];

/** The no comes after the name, or one thing in an order is marked off: every two lines, in each wording. */
export function afterTheName(check: (group: string, what: string, got: string, want: string) => void, takes: (at: number) => boolean = () => true) {
  let at = 0;
  const lines = (query: string) => {
    const { found, held = [] } = search(query);
    return { shown: found.map(({ line }) => line.id), all: [...found, ...held].map(({ line }) => line.id) };
  };
  for (const [i, one] of LINES.entries())
    for (const [j, two] of LINES.entries()) {
      if (one === two) continue;
      const third = LINES.find((_, k) => k !== i && k !== j && k >= (i + j) % (LINES.length - 2))!;
      for (const [f, frame] of [...NOT_IN_JAPANESE, ...WHOLE_JAPANESE].entries()) {
        if (!takes((at += 1))) continue;
        const [a, b, c] = [WORDS[one.id][(f + i) % 2]![2], WORDS[two.id][(f + j) % 2]![2], WORDS[third.id][f % 2]![2]];
        if (new Set([a, b, c]).size < 3) continue;
        const query = frame.replaceAll("{a}", a).replaceAll("{b}", b).replaceAll("{c}", c);
        if (f < NOT_IN_JAPANESE.length) noCards(check, "no after the name", query);
        else check("whole orders", JSON.stringify(query), `${[...new Set(lines(query).shown)].sort().join(" ")} ${search(query).exact}`, `${[...new Set([...lines(a).shown, ...lines(b).shown])].sort().join(" ")} true`);
      }
      for (const [script, frames] of [NAMED_FIRST, NAMED_FIRST].entries())
        for (const [f, [frame, shown, never]] of frames.entries()) {
          // Our letters take every third wording. One thing alone doesn't need every partner.
          if ((script === 1 && (i + j + f) % 3) || (!frame.includes("{b}") && (j - i + LINES.length) % LINES.length > 2)) continue;
          if (!takes((at += 1))) continue;
          const word = (id: GoodsId, turn: number) => WORDS[id][(f + turn) % 2]![script]!;
          const names: Record<string, string> = { a: word(one.id, i), b: word(two.id, j), c: word(third.id, 0) };
          if (new Set(Object.values(names)).size < 3) continue;
          const query = frame.replace(/\{(\w)\}/g, (_, name: string) => names[name]!);
          const { shown: got, all } = lines(query);
          const wanted = new Set([...shown.replace("=", "")].flatMap((name) => lines(names[name]!).shown));
          const refused = [...never].flatMap((name) => lines(names[name]!).all).filter((id) => !wanted.has(id));
          // 鮭 without 切り身 has no frozen fish: that card prints it.
          const barred = new Set([...never].flatMap((name) => lines(names[name]!).all));
          check("no after the name", JSON.stringify(query), all.filter((id) => refused.includes(id)).join(" "), "");
          check("no after the name", `${JSON.stringify(query)} still shows the rest`, [...wanted].filter((id) => !got.includes(id) && !barred.has(id)).join(" "), "");
          // Everything they name is on the page, listed as left off, or quoted. None goes missing without a word.
          const { off = [], also: quoted = [], held = [] } = search(query);
          const said = [...off, ...quoted];
          const gone = !all.length ? [] : [...new Set(frame.match(/(?<=\{)\w/g))].map((name) => names[name]!).filter((name) => !said.some((words) => words.includes(name)) && !lines(name).all.some((id) => all.includes(id)));
          check("no after the name", `${JSON.stringify(query)} loses nothing`, gone.join(", "), "");
          check("no after the name", `${JSON.stringify(query)} leaves off only what they turned down`, held.length ? "" : off.filter((words) => !/^(?:durian|fries|pizza|ポテト)$/.test(words) && ![...never].some((name) => words.includes(names[name]!) || names[name]!.includes(words))).join(", "), "");
          if (!shown.includes("=")) continue;
          const { exact, also, rest } = search(query);
          const plainly = Object.values(names).every((name) => search(name).exact);
          check("no after the name", `${JSON.stringify(query)} is exact`, String((!plainly || exact === true) && !also && !rest), "true");
        }
    }
}

/** One thing wanted and one turned down, with nothing else to read. {a} is wanted, {b} isn't. A = marks one that can't be about what is in it. */
const CLEAR = ["{a} 5 cs, no {b}", "no {b}, 5 cs {a}", "no {b} please, just {a}", "{a} 3 cs, skip the {b}", "swap the {b} for {a}=", "{a} instead of {b}=", "last order had {b}, this time {a} only=", "{a} this time not {b}=", "{a} this week, {b} next week=", "cancel the {b} and send 2 cs {a}", "{a} 2 cs - no {b} needed", "Hyatt Regency Guam, 10 cases of {a}, no {b}", "2 cs {a}. no {b}", "I need {a}. Please leave out {b}", "last week 2 cs {b}, this week 3 cs {a}=", "{b} last time, {a} this time=", "the customers dont like {b}, send {a}=", "nobody buys {b}, send {a}=", "got {b}, wanted {a}=", "yes to {a}, no to {b}", "{b} no longer needed, 5 cs {a}", "no problem if out of {b}, 2 cs {a} is fine", "cancel {b}. keep {a}",
  "{b} is a no this week, 3 cs {a}=", "{b} is a no, 3 cs {a}", "already have {b}. looking for {a}=", "we still have {b}, need 2 cs {a}=", "{b} can wait, {a} 5 cs friday=", "returning 2 cs {b}, need {a}=", "not {b} but {a}=", "swap {a} in for the {b}=", "swap in {a} for {b}=", "please swap in 2 cs {a} for the {b}=", "sub in {a} for {b}=", "switch {a} in for {b}=", "substitute {b} with {a}=", "sub {b} with {a}=", "replace {b} with {a}=", "2 cs {b}, scratch the {b}, get {a} instead", "2 cs {a}, skip the fries, no {b}", "{a} yes, {b} no", "{b} no {a} yes"];
const CLEAR_JA = ["{a}5箱、{b}なし", "{a}5箱、{b}は不要です", "{b}は要りません、{a}だけ", "今回は{b}不要、{a}を4ケース", "{b}を{a}に変更してください", "{b}の代わりに{a}を3箱", "{b}じゃなくて{a}をお願いします", "前回は{b}でした、今回は{a}だけ", "{a}は今週、{b}は来週で", "{a}5箱 {b}なし", "{a}2ケース、{b}は抜きで", "居酒屋さくら、{a}3箱、{b}なし", "{a}を2ケース。{b}はなし。", "先週は{b}2ケース、今週は{a}3ケース", "{b}は前回、今回は{a}",
  "今週は{b}なし、{a}3ケース", "{b}ではなく{a}", "{b}ではなくて{a}を2ケース", "{b}はまだあります。{a}をください", "{b}はもうあります。{a}をお願いします", "{b}は来週でいいです、{a}5ケース金曜日", "{b}2ケース返品します。{a}をください", "{b}をやめて{a}にしてください"];
/** Nobody puts chopsticks in rice, and nothing of ours goes into a cabbage: beside these the no is a line of the order. */
const NOT_A_RECIPE = new Set<GoodsId>(["fish", "produce", "rice", "kitchen", "foodpack", "daily", "hotel", "seasonal"]);
/** But these may well have the second in them: shrimp gyoza, rice crackers, tea with brown rice. */
const RECIPE = new Set(["frozen-foods fish", "frozen-foods produce", "snacks fish", "snacks rice", "drinks rice"]);
export function clearNo(check: (group: string, what: string, got: string, want: string) => void, takes: (at: number) => boolean = () => true) {
  let at = 0;
  for (const one of LINES)
    for (const two of LINES)
      for (const [script, frames] of [CLEAR, [], CLEAR_JA].entries())
        for (const [f, said] of frames.entries()) {
          if (!takes((at += 1))) continue;
          const [a, b] = one === two ? [WORDS[one.id][f % 2]![script]!, WORDS[one.id][(f + 1) % 2]![script]!] : [WORDS[one.id][f % 2]![script]!, WORDS[two.id][(f + 1) % 2]![script]!];
          // "Bento boxes, no containers": no card is one without the other.
          if (a === b || a.includes(b) || b.includes(a) || (one === two && /^(?:容器|お菓子|seaweed)$/.test(b))) continue;
          const frame = said.replace("=", "");
          const query = frame.replaceAll("{a}", a).replaceAll("{b}", b);
          if (script === 2) {
            noCards(check, "a clear no", query);
            continue;
          }
          const { found, held = [], off = [] } = search(query);
          const wanted = new Set(search(a).found.map(({ line }) => line.id));
          const all = [...found, ...held];
          check("a clear no", JSON.stringify(query), all.filter(({ line, subject }) => !wanted.has(line.id) || shows(line, subject, b)).map(({ line }) => line.id).join(" "), "");
          if (frame === said && ((!NOT_A_RECIPE.has(one.id) && !NOT_A_RECIPE.has(two.id)) || RECIPE.has(`${one.id} ${two.id}`))) continue;
          check("a clear no", `${JSON.stringify(query)} is answered`, `${found.length > 0} ${off.filter((words) => words !== "fries").join("|").toLowerCase()}`, `true ${b}`);
        }
}
