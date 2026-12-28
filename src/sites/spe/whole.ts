/**
 * Whether a whole Japanese message is understood. Cards are shown beside a no, a comparison or a condition only
 * when every part of the message is on one of the lists here. Anything else goes to a person.
 */
export interface Known {
  /** A thing we know by name, how it comes (冷凍, 業務用), an amount, or a thing that isn't on our list. */
  kind: "thing" | "how" | "amount" | "other";
  text: string;
  from: number;
  to: number;
}
export interface Whole {
  /** Every part is on a list. */
  ok: boolean;
  /** It has a word of refusing, comparing or setting a condition. */
  sign: boolean;
  /** What is turned down, and what isn't. */
  refused: Known[];
  wanted: Known[];
  /** Asked for another time. */
  later: Known[];
}

const START = { thing: 0xe000, how: 0xe400, amount: 0xe800, other: 0xec00 };
const [T, H, N, O] = ["[\ue000-\ue3ff]", "[\ue400-\ue7ff]", "[\ue800-\uebff]", "[\uec00-\uefff]"];
/** How it comes, beside what the list itself knows. */
const HOW_WORDS =
  "冷凍|冷蔵|チルド|常温|生鮮|新鮮|生|乾燥|乾|国産|(?:韓国|中国|日本|台湾|タイ(?!プ)|北海道|九州|静岡|宇治|沖縄|鹿児島|信州|讃岐|日高|利尻|羅臼)産?|海外産|外国産|輸入|業務用|小売用|家庭用|客室用?|持ち帰り用?|使い捨て|プラスチック製?|プラ製?|ビニール製?|発泡スチロール製?|アルミ製?|ステンレス製?|紙製?|竹製?|木製?|粉末|液体|薄口|うすくち|濃口|こいくち|減塩|無添加|無糖|低糖|加糖|辛口|甘口|中辛|木綿|絹ごし|絹|無洗|小分け|個包装|大きい|小さい|大きな|小さな|大きめ|小さめ|厚め|薄め|太め|細め|特大|大|中|小|白い?|赤い?|黒い?|(?:辛|甘|高|濃|しょっぱ)くない|温かい|冷たい|安い|美味しい|おいしい|新しい|普通|柵|ペットボトル|切り身|フィレ|スライス|高級|徳用|缶入り?|瓶入り?|袋入り?|箱入り?|ふた付き|蓋付き";
/** How one is cut or served, which no card prints. */
const PART = "殻|皮|小?骨|頭|葉っ?ぱ?|根っ?こ?|内臓|はらわた|わた|ワタ|泥|土|種|芯|へた|ヘタ|尾|しっぽ|鱗|うろこ|筋|味付け?|着色料?|さや|つゆ|タレ|たれ|柄|香り|ロゴ|ふた|フタ|蓋|袋";
const HOWS = `(?:${H}(?:産|製|風|味)?|${HOW_WORDS})`;
const MADE = `(?:(?:${N}|${HOWS})(?:の|な)? *)`;
const THING = `(?:${MADE}*(?:${T}(?:製品?)?|${O}(?:乳|肉)?)(?:の?(?:${N}|${HOWS}(?!${T}|の${T})))*)`;
/** 冷凍, 冷凍品, 冷凍のもの. */
const KIND = `(?:${HOWS}(?:の?(?:もの|物|やつ|方|ほう)|品|なの|タイプ|サイズ)?)`;
const ONE = `(?:${THING}(?:の(?:もの|物|やつ)|タイプ|サイズ)?|${KIND})`;
const ONES = `(?:${ONE}(?:(?:と|の|や|も|か|・|及び|および|とか)${ONE})*)`;

const WHEN = "(?:今回|今週|今日|今月|本日|今|当分|しばらく|当面|来週|再来週|来月|次回|今度|また今度|後日|あとで|後で|(?:年明け|来年|来週|来月)まで|毎週|毎月|明日|今朝|金曜日?|月曜日?|火曜日?|水曜日?|木曜日?|土曜日?|日曜日?)(?:分)?(?:は|の)?";
const SOFTLY = `(?:(?:${WHEN}|もう|まだ|いったん|一旦|とりあえず|やっぱり|やはり|特に|別に|全部|全て|すべて|できれば|出来れば|できるだけ|なるべく|可能なら|可能であれば|ちょっと)[、, ]*)`;
const PLEASE = "(?:(?:どうぞ)?(?:よろしく)?お願い(?:でき(?:ます|ません)(?:か|でしょうか)|(?:いた|致)?します|したい(?:です)?)?|(?:て)?(?:おいて)?(?:ください|下さい|くださいませ|もらえますか|いただけますか)|希望(?:です|(?:いた)?します)?|よろしく)";
const END = `(?:で(?:いい|よい|大丈夫|結構)(?:です)?|です|でした|ます|なので|ので|から|ため|のため|けれども?|けど|し(?![^、。 ])|が(?=[、。, ])|ね|よ|(?:に)?します|${PLEASE}|で|に)*`;
/** A plain no after the thing it is about. */
const NO = [
  "なし|無し|ナシ|抜き|ぬき|抜いて|不要(?:になりました)?|(?:い|要)ら(?:ない|ん|なくなりました)|(?:い|要)りません|必要(?:は|が|では?)?(?:ない|ありません|なし)",
  "なくて(?:も)?(?:いい|よい|大丈夫|結構|構いません)|入れないで|頼まなくて(?:も)?(?:いい|大丈夫)|探していません",
  "以外|除いて|除く|除外|外して|はずして|省いて|対象外|(?:では|じゃ|で)(?:ない|ありません)(?:もの|物|やつ|方|ほう)?|(?:では|じゃ|で)なくて?",
  "やめておきます|やめときます|やめとく|やめて|やめます|止めて|キャンセル(?:して|します)?|取り?消し(?:て|ます)?|(?:リスト|注文|カート)から(?:外して|削除して|消して)|削除(?:して)?|パス(?:します)?|ストップ|保留|見送ります|見合わせます|お断りします",
  "結構|大丈夫|遠慮(?:したい|します)|避けたい|避けて|避けます|苦手|嫌い|きらい|嫌|ng|不可|禁止|だめ|ダメ|駄目|困ります|困る|使(?:いません|わない|いたくない|えません|えない)|使用しません|好き(?:じゃ|では)ない|飽きた|飽きました|売れない|売れません",
  "足りて(?:い)?(?:ます|る)|間に合って(?:い)?(?:ます|る)|(?:まだ|もう)?(?:たくさん|十分に?|充分に?)(?:に)?あ(?:ります|る)(?! *[か?？])|十分|充分|残って(?:い)?(?:ます|る)|余って(?:い)?(?:ます|る)|(?:まだ|在庫が?|手元に)?あ(?:ります|る)(?! *[かっ?？])",
  "(?:他|ほか|別)(?:の(?:店|業者|ところ))?(?:で|から)(?:買って(?:い)?(?:ます|る)|買いました|手配済み)",
].join("|");
/** そばはしばらくいいです. By itself いいです may be a yes. */
const FINE = `(?:${WHEN}|もう)いい`;
const REFUSAL = `(?:の(?:ほう|方))?(?:は|が|も|を)?[ :：]*${SOFTLY}*(?:${NO}|${FINE})(?:な(?=の))?${END}(?:[、, ]*(?:${NO})${END})*`;
/** Later, and not now: neither a yes nor a no to what the card shows. */
const LATER = `(?:は|も|を)? *(?:来週|再来週|来月|次回|今度|また今度|後日|あとで|後で|次の注文)(?:で|に|は)?(?:回して)?${END}`;

const sticky = (source: string) => new RegExp(source, "y");
/** 餃子はニンニクなしで, うどんは冷凍以外で, 鮭は骨なしで: the first is wanted, and the second is not. */
const WITHOUT = sticky(`(${ONES})(?:は|が|も) *(?:(${ONE})|(?:${PART}))(?:は|を)?(?:なし|無し|抜き|ぬき|以外|(?:じゃ|では?)ない)(?:の?(?:もの|物|やつ|方|ほう))?(?:が|を)?(?:いい)?${END}`);
/** ふたなし, 骨抜き, フタなしの. */
const PLAIN_PART = sticky(`(?:${PART})(?:なし|無し|抜き|ぬき)(?:の(?:もの)?)?${END}`);
/** そばよりうどん, 冷凍ではなく生, うどんをやめて, 米なしで, 魚以外の. What comes next is still to be read. */
const RATHER = sticky(`(${ONES})(?:よりは|よりも?|の代わりに|のかわりに|(?:では|じゃ|で)なくて?|(?:では|じゃ|で)ない|(?:を)?(?:やめて|止めて|キャンセルして|抜いて|外して|除いて)|(?:なし|無し|抜き|ぬき|以外)(?:の|で))[、, ]*(?=[^、。, ])`);
/** うどんをそばに変更. */
const SWAPPED = sticky(`(${ONES})(?:を|から)(?=${ONE}(?:に|へ)(?:変更|替え|変え|換え|切り替え|[、。,. \\n]|$))`);
const REFUSED = sticky(`(${ONES})${REFUSAL}`);
const DEFERRED = sticky(`(${ONES})${LATER}`);
const WANTED = sticky(`(${ONE})`);

const PREFERRED = "(?:の?(?:ほう|方))?(?:が|を|で)?(?:いい|良い|よい|優先(?:したい|して|で)?|希望)(?:です)?";
/** Asking and ordering, days, thanks and greetings. */
const ORDER = [
  PLEASE, PREFERRED, WHEN, SOFTLY,
  "(?:が|を|は)?(?:欲しい|ほしい)(?:ん)?(?:のですが|のですけど|ですけど|ですが|です)?(?:けど)?", "(?:が|は|って)?(?:あり|ござい|置いて(?:い)?|売って(?:い)?|(?:取り)?扱って(?:い)?)ま(?:す|せん)(?:でしょう)?か", "(?:が|は|も)?(?:あり|ござい)ます(?= *[?？])", "(?:が|は|も|を)?(?:取り扱って(?:い)?ますか|届きますか|(?:追加)?できますか)", "(?:どんな|どのような|何か)(?:種類|もの|の)?(?:が)?", "(?:航空便|船便)(?:で)?", "(?:は|が)?ない(?:ん)?ですか",
  "(?:が|は)?(?:必要|要ります|いります|要る|いる|いります)(?:です|なので|ので)?(?:けど|が(?=[、。, ]))?", "(?:を)?(?:探して(?:い)?(?:ます|る)|頼みます|買いたい(?:です)?|見せて|送って|届けて|追加(?:で|して|したい(?:です)?)?|注文(?:したい(?:です)?|します)?|発注(?:したい(?:です)?|します)?|仕入れたい(?:です)?|購入したい(?:です)?)",
  "(?:を|の|が)?補充(?:を)?(?:したい(?:です)?|して|が?必要(?:です)?)?", "(?:が|を|も)?(?:切らして(?:い)?(?:ます|る)|切れました|なくなった|残り少ない|切れそうです|足りない(?:です)?|足りません|足りなくなりそう(?:です)?|なくなりました|なくなりそう(?:です)?)(?:ので|から)?",
  "で(?:も)?(?:いい|大丈夫|結構|構いません|かまいません)(?:です)?",
  "(?:だけ|のみ)(?:で)?(?:(?:いい|大丈夫|結構|十分)(?:です)?)?", "でお願い(?:します)?", "(?:に|へ)(?:して|します|変更(?:で|して)?|替えて|変えて|換えて)", "です|でした|ですが|ますか?|ですか|ので", "そのまま(?:で)?|残して|キープで",
  "すみません|こんにちは|おはようございます|お世話になって(?:い|お)ります|いつもお世話になって(?:い|お)ります|お世話になります|お疲れ様です|ありがとうございます|はじめまして|恐れ入ります",
  "急ぎません(?:が)?|至急|急ぎ(?:で|です)?|なるはやで?|早めに|まで(?:に)?|ごろ|頃|週に|月に|毎日", "あと|それと|それから|そして|また|または|ただし|但し|なお|でも|では|じゃあ|代わりに|その代わり|いつもの|同じ|他に|ほかに|合計|各", "は|が|を|も|の|に|で|と|や|か|へ|な|から|より(?=届|送)", "いくつか|少し|多めに?|くらい|ぐらい|ほど|約", "分|用に?|人前|人分|間分?|倍|店舗分?|種類", "(?:あ|え|えっと|あの)(?=[、, ])", "昨日|先日", "もの|物|やつ",
].join("|");
const WORDS = sticky(`(?:${ORDER})`);
const PAUSE = sticky("[、。,.!！?？・/／\\n :：;；~〜～…♪「」『』【】（）()]+|-(?![\ue000-\uefff])");
/** 請求書払いはできますか: a question with none of our goods in it. */
const QUESTION = sticky(`(?<=^|[、。,.!！?？\\n ])(?![はがをも])(?:(?!な[いくしん]|避|やめ|抜|除|外|不)[^\ue000-\uefff、。,.!！?？\\n]){1,25}(?:ます|です|でしょう)か`);
const COUNT = sticky(`(?:[×x]?${N}|[×x]?\\d+(?:\\.\\d+)?)`);
/** タモンで居酒屋をやっています. */
const SHOP = sticky(`(?:(?:タモン|タムニング|グアム|ハーモン|デデド)(?:で|の))?(?:(?:うち|当店|私たち|こちら)は)?(?:新しい)?(?:${T})?(?:居酒屋|寿司屋|うどん屋|そば屋|ラーメン屋|定食屋|焼肉店|食堂|レストラン|カフェ|ホテル|店|お店|屋)(?:を)?(?:やって(?:い)?ます|開きます|始めます|です)(?:が|ので|けど)?`);

/** Any of these beside something that isn't understood, and nothing is shown. A guess too many only sends them to a person. */
const SIGN =
  /より|避|さけ|遠慮|控え|ひかえ|結構|けっこう|いい|良い|しばらく|当分|当面|やめ|止|辞|苦手|嫌|きらい|キライ|ng|エヌジー|困|使え(?!る)|使わ|使い(?:ません|たくない)|できれば|出来れば|たら|なら|れば|けど|けれど|が(?=[、。, \n])|な[くいし]|無[しい用理]|ません|ナシ|ずに|ぬき|抜|除|外|はず|断|不[要可用]|禁止|だめ|ダメ|駄目|パス|ストップ|キャンセル|保留|見送|見合|延期|中止|卒業|飽|余|十分|充分|足り|間に合(?!いますか)|残|まだ(?!あり[^、。]*か)|もう|代わ|かわり|変更|変え|(?<!詰め)替え|換え|却下|拒否|勘弁|減|少な|休|廃|売れ|いまいち|微妙|ちょっと|合わな|合いませ|×(?![\ue800-\uebff\d])|[✕✖✗❌]|むしろ|どちらか|どっちか|ほうが|方が|優先|あ(?:る|ります)(?! *[か?？])|他[でのか]|別[のでに]|次回|今度|(?:は|も|、) *(?:来週|来月)|(?:来週|来月)で|後[でに日]|以外|要ら|いら|いりま|控|制限|[→⇒＞＜<>➡]|から[^、。\n]*へ|ボツ|ノー(?!ト|マル|ス)|フリー(?!ザ|ズ)|脱(?=[\ue000-\uefff])|代替|代用|カット(?:で|して(?!もら|いただ|くだ|ほし|欲し)|します)|懲り|臭|悪|まずい|不味|違|返品|返金|取り下げ|処分|すぎ|過ぎ|うんざり|無駄|反対|解約|終了|削|撤|既|済|卒|否|邪魔|諦|あきらめ|(?<!使い)捨て|[-−–](?=[\ue000-\ue7ff\uec00-\uefff])/i;
/** Asking after something, 要りませんか aside, or having run out of it, is no refusal. */
const NO_SIGN = /(?:あり|ござい|置いて(?:い)?|扱って(?:い)?|もらえ|いただけ|でき)ません(?:か|でしょうか)|ないですか|ないんですか|すみません|急ぎません(?:が)?|(?:が|を|も)?(?:足りない|足りません|足りなくなりそう|切らして|なくなった|残り少ない|なくなりました|なくなりそう)|残り(?=[\ue800-\uebff])|もう(?=[\ue800-\uebff])|いい(?=[\ue000-\uefff])|サイズ違い|(?:ほしい|欲しい|たい)(?:ん|の)(?:です)?(?:けど|が)|(?:辛|甘|高|濃|しょっぱ)くない|(?:だけ|のみ)(?:で(?:いい|結構|大丈夫)(?:です)?)?|(?:が|でも?)(?:いい|大丈夫|結構)(?:です)?/g;

export function understand(typed: string, known: readonly Known[]): Whole {
  // Every known word is one letter, so the lists above only have to say what may stand around it.
  let text = "";
  let at = 0;
  const seen = new Map<string, Known>();
  for (const [i, one] of known.slice(0, 1000).entries()) {
    // 冷凍0箱: none of it.
    const letter = one.kind === "amount" && /^0(?![\d.])/.test(one.text) ? "なし" : String.fromCharCode(START[one.kind] + i);
    seen.set(letter, one);
    text += typed.slice(at, one.from) + letter;
    at = one.to;
  }
  text = `${text}${typed.slice(at)}`.toLowerCase().replace(/(?<![\d.])0(?![\d.])/g, "なし");
  const of = (part = "") => {
    const out: Known[] = [];
    for (const [word] of part.matchAll(new RegExp(`${T}|${H}|${O}|${HOW_WORDS}`, "g"))) out.push(seen.get(word) ?? { kind: "how", text: word, from: 0, to: 0 });
    return out;
  };
  const dead = new Set<number>();
  type Read = Pick<Whole, "refused" | "wanted" | "later">;
  const none: Read = { refused: [], wanted: [], later: [] };
  const read = (from: number): Read | null => {
    if (from >= text.length) return none;
    if (dead.has(from)) return null;
    const tries: [RegExp, (match: RegExpExecArray) => Partial<Read>][] = [
      [PAUSE, () => none],
      [SHOP, () => none],
      [WITHOUT, (match) => ({ refused: of(match[2]), wanted: of(match[1]) })],
      [REFUSED, (match) => ({ refused: of(match[1]) })],
      [SWAPPED, (match) => ({ refused: of(match[1]) })],
      [RATHER, (match) => ({ refused: of(match[1]) })],
      [DEFERRED, (match) => ({ later: of(match[1]) })],
      [PLAIN_PART, () => none],
      [WANTED, (match) => ({ wanted: of(match[1]) })],
      [COUNT, () => none],
      [QUESTION, () => none],
      [WORDS, () => none],
    ];
    for (const [form, made] of tries) {
      form.lastIndex = from;
      const match = form.exec(text);
      if (!match || !match[0]) continue;
      const rest = read(from + match[0].length);
      if (!rest) continue;
      const own = { ...none, ...made(match) };
      return { refused: [...own.refused, ...rest.refused], wanted: [...own.wanted, ...rest.wanted], later: [...own.later, ...rest.later] };
    }
    dead.add(from);
    return null;
  };
  const whole = read(0);
  const about = text.replace(NO_SIGN, " ");
  const sign = SIGN.test(about) || (whole === null && new RegExp(`(?:${T}|${H}|${O})は`).test(about.replace(/は(?=(?:まだ)?ありますか|ございますか|ありませんか|どこ|いくら|何|いつ|どれ|どう)/g, "")));
  return { ok: whole !== null, sign, ...(whole ?? none) };
}
