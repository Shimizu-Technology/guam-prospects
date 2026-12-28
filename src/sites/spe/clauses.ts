/**
 * An order with a plain "no" in it: "rice 5 bags, no nori", 米と味噌、海苔は不要, "swap the ramen for soba".
 * Each thing we list comes in as one letter from GOODS, so what is left to read is only how it is asked for.
 * Every clause that names one of ours has to fit one of the few shapes below, whole. If one doesn't, this
 * says nothing at all, and the longer reader in find.ts takes the message.
 */

/** The letters our goods come in as. */
export const FIRST = 0xe100;
const G = "[\ue100-\ue1ff]";
/** After a "no" in brackets, the no is over. */
const OVER = "\ue0ff";
/** Stands where a new line of the message starts. */
const LINE = "\ue0fe";

/** What is said of the goods in one clause. `past` is what an earlier order had. */
export interface Clause {
  /** `either`: "udon, no soba, tofu and miso". The last two may be wanted, or turned down with the soba. */
  say: "want" | "no" | "later" | "past" | "aside" | "either";
  /** Our letters, with the amounts around them. For `aside`, the whole clause. */
  text: string;
  /** Whether anything but the bare name says it is wanted: an amount, "need", "please". */
  asked?: boolean;
  /** Traded for something else, or left out this time: a line of the order, and never what is in one. */
  line?: boolean;
  /** "Nori (no wasabi)": said about the thing before it. */
  inside?: boolean;
  /** "Just the udon", うどんだけ. */
  just?: boolean;
  /** "Hold the rice for the moment": set aside for them, or left off. Only they can say. */
  hold?: boolean;
}

const AMOUNT = "(?:\\d+(?:[.,/]\\d+)?|an?|one|two|three|four|five|six|seven|eight|nine|ten|twelve|half an?|a few|few|a couple(?: of)?|couple(?: of)?)";
const UNIT =
  "(?:cs|cases?|ca|bx|box(?:es)?|bgs?|bags?|packs?|pks?|pkts?|packets?|pcs?|pieces?|ct|ea|each|dz|doz(?:en)?|kgs?|kilos?|g|lbs?|pounds?|oz|gal(?:lons?)?|liters?|l|btls?|bottles?|cans?|jars?|tubs?|cartons?|ctns?|rolls?|bundles?|sks?|sacks?|pails?|units?|sets?|pairs?|blocks?|sheets?)";
const SO_MANY = `(?:x\\s?\\d+|\\d+\\s?x(?![a-z])|${AMOUNT}(?:\\s*${UNIT}(?![a-z]))?(?:\\s+of(?![a-z]))?)`;
const KIND = "(?:fresh|frozen|raw|large|small|big|medium|organic|regular|usual|extra|plain|whole|sliced|cheap|good)";
const ITEM = `(?:${SO_MANY}\\s*)?(?:(?:the|our|my|your|some|more|any|that|those|these|all|usual|of)\\s+)*(?:${KIND}\\s+)*${G}(?:\\s+(?:powder|paste|mix|flakes?|fresh|frozen))?(?:\\s*(?:[:=]\\s*)?${SO_MANY}|\\s+${UNIT}(?![a-z]))?(?:\\s*\\((?:${KIND}|${SO_MANY})\\))?`;
const LIST = `${ITEM}(?:\\s*(?:&|\\+|/|(?<![a-z])(?:and|plus|or|n)(?![a-z]))\\s*${ITEM})*`;
const WHEN = "(?:this time(?: around)?|this (?:week|month|order|round)|today|tonight|tomorrow|for (?:now|today|this (?:time|week|order)|tomorrow)|right now|now)";
const LINK = "(?:(?:yes to|plus|so|and|also|then|but|ok|okay|yes|yeah|well|oh|please|pls|plz|actually|instead|sorry|maybe)\\s+)*";
const ASK =
  "(?:(?:(?:can|could|may|would) (?:you|u|we|i|ya)(?: guys)?(?: please| pls)? (?:get|have|send|order|do|bring|add|drop off|make it)(?: (?:me|us|over))?|(?:(?:we|i)(?:['’]?(?:d|ll|re|m))?\\s+)?(?:(?:would|will|do|really|still|are|am|just|only)\\s+)*(?:need|needs|want|wants|like|take|get|getting|order|ordering|have|looking for|go with|going with|stick with|keep|keeping|do)(?: to (?:order|get|have|buy))?|(?:just|only)(?: (?:need|want|send|get|the))?|send(?: (?:me|us|over))?|give (?:me|us)|gimme|bring(?: us| me)?|add|make (?:it|that)|it(?:['’]?s| is)|double|triple)\\s+)";
const END = `(?:\\s+(?:(?:(?:is|are) )?still (?:good|fine|ok|okay|on)|(?:is|are) (?:fine|ok|okay|good)|yes|please|pls|plz|thanks?|thank you|thx|tnx|ty|only|instead|again|asap|too|as well|also|as usual|right|${WHEN}|(?:this )?(?:mon|tues?|wednes|wed|thurs?|fri|satur|sat|sun)(?:day)?(?: (?:morning|afternoon|am|pm))?|(?:for|by|on|before) (?:the |our |my )?(?:next )?(?!week\\b|month\\b|later\\b)[a-z0-9'’]+(?: (?!no\\b|not\\b)[a-z0-9]+){0,3}))*`;
const NO =
  "(?:(?:definitely|absolutely|really|just|def)\\s+)*(?:no need for|no need|no to|no thanks (?:on|to)|no|not(?: any)?|skip|hold off on|hold|cancel|drop|leave (?:out|off)|minus|forget(?: about)?|nix|scratch|ditch|scrap|remove|without|never ?mind|nvm|pass on|(?:(?:we|i)(?:['’]?ve)? )?stopped (?:selling|carrying|buying|ordering|using)|instead of|rather than|in place of|in lieu of|(?:(?:we|i)\\s+)?(?:do not|don['’]?t|did not|didn['’]?t|won['’]?t|will not) (?:need|want|send|include|add|bring|order|get)(?: (?:us|me))?(?: any)?|(?:(?:we|i)(?:['’]?(?:re|m))?\\s+)?(?:are\\s+|am\\s+)?(?:good|set|fine|ok|okay|all set) (?:on|for|with)|(?:(?:the|our|my)\\s+)?(?:customers?|guests?|clients?|people|folks) (?:do not|don['’]?t|never|aren['’]?t) (?:really )?(?:like|want|buy|buying|order|ordering)|(?:nobody|no one|no-one) (?:buys|likes|wants|orders|is buying|is ordering)|(?:we|i)(?:['’]?ve)? (?:still )?(?:have|got|have got) (?:enough|plenty of|lots of|tons of|loads of|a ton of|too much|too many))\\s+";
const WAIT = "(?:(?:can wait|will wait|(?:for |until |till )?(?:next (?:week|month|time|order|year|round)|another (?:time|day|week)|some other time|later(?: on)?)|not (?:now|today|yet|this (?:time|week|order|round)))(?: please| pls| thanks?)?)";
const BEFORE = "(?:(?:my|our|the|your)\\s+)?(?:last|previous|prior|past) (?:time|order|week|month|one|delivery|shipment|round)";
const HAD = "(?:had|was|were|got|ordered|sent|bought|did|included|used|took|came with|is)";
const CAN = "(?:(?:can|could) (?:you|u|ya|we|i)(?: guys)?(?: please)?\\s+|(?:we|i)(?:['’]?d)? (?:want|need|like) to\\s+|let['’]?s\\s+)?";
const whole = (shape: string) => new RegExp(`^\\s*${shape}\\s*$`, "i");
const pick = (...shapes: string[]) => shapes.map(whole);

const EN = {
  swap: pick(
    `${LINK}${CAN}(?:(?:swap|switch|change|exchange|trade|replace)\\s+(?:out\\s+|(?:me |us )?from\\s+)?|sub\\s+out\\s+)(?<no>${LIST})\\s+(?:for|to|with|into|over to)\\s+(?<want>${LIST})${END}`,
    `${LINK}(?:swap|switch|change|move)\\s+(?:me |us )?(?:over )?to\\s+(?<want>${LIST})\\s+from\\s+(?<no>${LIST})${END}`,
    `${LINK}${CAN}(?:swap|switch|sub|trade)\\s+(?:in\\s+(?<want>${LIST})|(?<want2>${LIST})\\s+in)\\s+(?:for|in place of|instead of)\\s+(?<no>${LIST})${END}`,
    `${LINK}${CAN}(?:substitute|sub)\\s+(?<no>${LIST})\\s+with\\s+(?<want>${LIST})${END}`,
    `${LINK}(?:(?:(?:we|i) (?:need|want)|it['’]?s)\\s+)?not\\s+(?<no>${LIST}),?\\s+but\\s+(?:rather\\s+)?${ASK}?(?<want>${LIST})${END}`,
    `${LINK}(?:please )?(?:do not|don['’]?t) (?:include|send|add)\\s+(?:any\\s+)?(?<no>${LIST})\\s+with\\s+(?<want>${LIST})${END}`,
    `${LINK}(?:instead of|in place of|in lieu of|rather than)\\s+(?<no>${LIST})\\s+${ASK}?(?<want>${LIST})${END}`,
  ),
  over: pick(`${LINK}${ASK}?(?<want>${LIST})${END}\\s+(?:instead of|rather than|in place of|in lieu of|not)\\s+(?<no>${LIST})${END}`),
  /** Only for two things on one card. "Noodles except shrimp" may be about what is in them. */
  but: pick(`${LINK}${ASK}?(?:(?:all|any|every)(?: of)?\\s+)?(?<want>${LIST})\\s+(?:except(?: for)?|exclud(?:e|es)|besides|minus|other than|excluding|aside from|apart from|but(?: not)?)\\s+(?<no>${LIST})(?:\\s+(?:one|ones|kind))?${END}`),
  no: pick(`${LINK}(?:${WHEN}\\s+)?${NO}(?<no>${LIST})(?:\\s+(?:ones?|needed|necessary|on (?:it|this|there|this order)))?${END}`, `${LINK}(?:take|leave)\\s+(?<no>${LIST})\\s+(?:off|out)(?: (?:of )?(?:the|this|my|our) (?:order|list))?${END}`, `${LINK}take (?:off|out)\\s+(?<no>${LIST})${END}`, `${LINK}(?<no>${LIST})\\s+(?:(?:is|are|r)\\s+)?(?:not (?:needed|necessary|required|wanted)|no longer (?:needed|necessary|required|wanted)|no thanks|no thank you|no need|cancel(?:led|ed)?)${END}`, `${LINK}(?<no>${ITEM})\\s+(?:no|nope)${END}`, `${LINK}(?<no>${LIST})\\s+(?:is|are)\\s+(?:an?\\s+)?(?:hard\\s+|definite\\s+)?no(?:[\\s-]go)?${END}`),
  later: pick(`${LINK}(?:we|i) (?:do not|don['’]?t|won['’]?t|will not) need\\s+(?:any\\s+)?(?<later>${LIST})\\s+(?:until|till?|before)(?: [a-z0-9]+){1,3}`, `${LINK}${ASK}?(?<later>${LIST})\\s+${WAIT}`, `${LINK}(?:next (?:week|month|time|order))\\s+${ASK}?(?<later>${LIST})${END}`),
  past: pick(`${LINK}(?:${SO_MANY}\\s*)?(?<past>${LIST})\\s+${BEFORE}`, `${LINK}${BEFORE}\\s+(?:(?:we|i|you|it)\\s+)?(?:${HAD}\\s+)?(?<past>${LIST})`, `${LINK}(?:we|i|you)(?: guys)?\\s+${HAD}\\s+(?<past>${LIST})\\s+${BEFORE}`,
    `${LINK}(?:(?:we|i)(?:['’]?ve)?\\s+)?(?:(?:already|still)\\s+(?:have|got)|(?:have|got)\\s+already)\\s+(?<past>${LIST})(?:\\s+(?:left|here|in stock|at the (?:shop|store|restaurant)))?${END}`, `${LINK}(?:(?:we|i)(?:['’]?ve)?\\s+)?(?:have|got)\\s+(?<past>${LIST})\\s+already`,
    `${LINK}(?<past>${LIST}),?\\s+(?:(?:we|i)(?:['’]?ve)?\\s+)?(?:(?:still|already)\\s+)?(?:have|got)(?:\\s+got)?\\s+(?:tons|plenty|enough|lots|loads|a (?:ton|lot|bunch)|too (?:much|many))(?:\\s+(?:left|here|of (?:it|them|that)))?${END}`,
    `${LINK}(?:(?:we|i)(?:['’]?(?:re|m)| are| am)?\\s+)?(?:returning|sending back|want to return|need to return)\\s+(?<past>${LIST})${END}`),
  want: pick(`${LINK}(?<when>${WHEN}\\s+)?(?<ask>${ASK})?(?<want>${LIST})(?<end>${END})`),
};

const JA_MANY = "(?:[×x]\\s?\\d+|(?:\\d+(?:\\.\\d+)?|[一二三四五六七八九十]+)\\s*(?:ケース|cs|ctn|箱|袋|個|本|枚|パック|セット|缶|kg|キロ|g|グラム|束|玉|食|丁|尾|匹|膳|つ|l|リットル|升|斗|瓶|ダース|入り?|入)?)";
const JA_ITEM = `(?:${JA_MANY}の?\\s*)?(?:(?:いつもの|冷凍の?|生の?|大きい|小さい|業務用の?|普通の|その|この|例の)\\s*)*${G}(?:\\s*\\([^()]{1,8}\\))?(?:(?:を|は|が|も|だけ|のみ)(?=\\s*${JA_MANY}))?(?:\\s*${JA_MANY})*(?:ずつ|ほど|くらい|ぐらい)?`;
const JA_LIST = `${JA_ITEM}(?:\\s*(?:と|や|・|\\+|&|および|及び|か|\\s)\\s*${JA_ITEM})*`;
const JA_LINK = "(?:(?:今回は?|今日は?|今週は?|今月は?|本日は?|では|じゃあ?|あと|それと|それから|また|なお|ただし|ただ|でも|やっぱり|やはり|やっぱ|代わりに|その代わり|できれば|とりあえず|すみませんが?|まず)\\s*)*";
const JA_PLEASE = "(?:(?:て|で)?(?:おいて)?(?:ください|下さい|くださいませ)|(?:で|にて)?(?:よろしく)?お願い(?:します|いたします|致します|できますか|したいです)?|(?:で|にて)?よろしく)";
const JA_ASK = `(?:(?:だけ|のみ)(?:で(?:いい|結構|大丈夫|十分)(?:です)?)?)?(?:を|で|は|が|も)?(?:${JA_PLEASE}|(?:が|を)?(?:欲しい|ほしい)(?:です)?|(?:の(?:ほう|方))?がいい(?:です)?|を優先(?:したい(?:です)?|して|で)?(?:${JA_PLEASE})?|(?:を)?(?:に)?(?:注文|発注|希望|追加|変更)(?:で|します|したい(?:です)?|し(?=て))?(?:${JA_PLEASE})?|(?:が)?(?:必要|要ります|いります|要る|いる)(?:です)?|(?:に)?します|頼みます|(?:送|届け)(?:って|て)(?:${JA_PLEASE})?|(?:そのまま|残し|キープ)(?:で|て)?(?:${JA_PLEASE})?|(?:に|で)(?:して)(?:${JA_PLEASE})?|今週|今日|本日|明日|です|も)?(?:ね|よ)?`;
const JA_DAY = "(?:\\s*(?:今週の?)?[月火水木金土日]曜日?(?:着|配達|納品)?(?:に|までに|まで|で)?)?";
const JA_NO = `(?:は|が|も|を)?(?:今回は?|今週は?|今日は?|今月は?|もう|別に|特に)?\\s*(?:(?:まだ|もう)?(?:(?:在庫|手元)[がに])?(?:たくさん|十分に?)?あ(?:る|ります)(?:ので|から|ため)、?\\s*)?(?:なし|無し|抜き|ぬき|不要|(?:要|い)ら(?:ない|ん)|(?:要|い)りません|必要(?:ない|ありません|なし)|なくて(?:も)?(?:いい|よい|大丈夫|結構|ok)|結構|けっこう|外し|はずし|除[いく]|省い|抜い|キャンセル|取り?消し|やめ(?:ておき|とき|ます)?|止め|パス|入れない|入れず|遠慮し?|足り|間に合っ|余っ|見送[りっ]|あ(?:る|ります)(?=ので|から)|(?:まだ|もう|すでに|既に)(?:(?:在庫|手元)[がに])?(?:たくさん)?(?:あり|ある|残っ))(?:で|て|に|し|して|い(?=[まる])|おり|ます|る|です|ので|から)*(?:${JA_PLEASE})?(?:ね|よ)?`;
const JA_WAIT = `(?:は|が|も)?\\s*(?:また)?(?:来週|再来週|来月|次回|今度|後日|あとで|後で|次の?(?:注文|時|とき|便|機会)?)(?:に|で|から|以降|は)?(?:回して|まわして|し(?:て|ます))?(?:いい|大丈夫|結構)?(?:です|ます)?(?:${JA_PLEASE})?`;
const JA_BEFORE = "(?:前回|先週|先月|この前|前|前々回)(?:の注文|の時|のとき)?(?:は|に)?";
const JA_SWITCH = "(?:に|へ)(?:変更|変え|替え|代え|かえ|交換|切り替え|差し替え)(?:し)?(?:て|で)?";
const JA = {
  swap: pick(
    `${JA_LINK}(?<no>${JA_LIST})(?:を|から|は)\\s*(?<want>${JA_LIST})${JA_SWITCH}(?:${JA_PLEASE}|ほしいです|欲しいです|もらえますか|できますか)?`,
    `${JA_LINK}(?<no>${JA_LIST})(?:の(?:代わり|かわり|替わり)に|では?なくて?|じゃなくて?|よりも?|を?(?:やめ|止め)て)\\s*(?<want>${JA_LIST})${JA_ASK}`,
  ),
  over: [] as RegExp[],
  but: pick(`${JA_LINK}(?<no>${JA_LIST})以外の(?<want>${JA_LIST})${JA_ASK}`, `${JA_LINK}(?<no>${JA_LIST})(?:なし|無し|抜き|ぬき)[での]\\s*(?<want>${JA_LIST})${JA_ASK}`),
  no: pick(`${JA_LINK}(?<no>${JA_LIST})${JA_NO}`, `${JA_LINK}(?<no>${JA_LIST})(?:で(?:は)?|じゃ)なく(?:て)?`),
  later: pick(`${JA_LINK}(?<later>${JA_LIST})${JA_WAIT}`, `(?:来週|再来週|来月|次回)は?\\s*(?<later>${JA_LIST})${JA_ASK}`),
  past: pick(`${JA_BEFORE}\\s*(?<past>${JA_LIST})(?:でした|だった|を?(?:頼み|注文し|もらい|買い|お願いし)まし?た|を?(?:頼んだ|注文した|もらった|買った))(?:が|けど|けれど|ので|から)?`, `(?:前回|先週|先月|この前)(?:の注文)?は\\s*(?<past>${JA_LIST})`, `(?<past>${JA_LIST})は(?:前回|先週|先月|この前)(?:でした|だけ)?`, `${JA_LINK}(?<past>${JA_LIST})(?:を|は)?(?:返品|返却)(?:し(?:ます|たい(?:です)?|て(?:ください|下さい)?)|です|で|希望(?:です)?)?(?:${JA_PLEASE})?`),
  want: pick(`(?<when>${JA_LINK})(?<ask>)(?<want>${JA_LIST})(?<end>${JA_DAY}${JA_ASK})`),
};

const MANY = new RegExp(`(?<![a-z])(?:${SO_MANY})(?![a-z])|${JA_MANY}`, "i");
/** Goods with the amounts beside them, one at a time. */
export const items = (list: string, japanese: boolean) => list.match(new RegExp(japanese ? JA_ITEM : ITEM, "gi")) ?? [];

/** What sells is about the goods, not about what is in them. */
const LIKED = /\b(?:customers?|guests?|clients?|people|folks|nobody|no one|no-one)\b/i;
const TIME = new RegExp(`(?<![a-z])${WHEN}(?![a-z])|(?:今回|今日|今週|今月|本日)`, "i");
/** Said about the order, and in the message anyway. */
const BY_THE_WAY = /^\W*(?:(?:the |it['’]?s |they(?:['’]?re| are) |was |were )?(?:wrong|too) (?:size|kind|type|one|item|big|small|many|much|expensive)|(?:the )?same (?:amount|size|qty|quantity|number|price|as (?:usual|before|always|last time))|like (?:last (?:time|week|month)|always|usual)|(?:we|i) (?:order|buy|get|use) (?:it|them|this|that) (?:every|each|all the) \w+|(?:毎週|毎月|いつも).{0,6}(?:頼んで|注文して|買って|使って)い?(?:ます|る)|(?:数量?|量)は?同じ(?:です|で)?|サイズ(?:が)?(?:違い|間違い)(?:です|でした|ました)?)\W*$/i;
const HOLD = whole(`${LINK}(?:can you |could you )?hold (?:on to )?(?<held>${LIST})\\s+(?:(?:aside )?for (?!this|today)|until|till?|by).*`);
/** "Rice / no noodles / tofu": spaced slashes part whole lines. "No vanilla / chocolate" opens with its no, which may cover both. */
const SLASHED = /(?:^|\s)(?:no|not|x|skip|without)\s|\s(?:no|x)$|(?:なし|無し|抜き|不要)$/i;
function slashes(text: string): string {
  const parts = text.split(/\s+[/／]\s+/);
  return parts.length > 2 && !SLASHED.test(parts[0]!) && parts.some((part) => SLASHED.test(part)) && parts.every((part) => new RegExp(G).test(part)) ? parts.join("\n") : text;
}
/** Where one thing said ends and the next begins. */
function cut(text: string, japanese: boolean): string[] {
  text = slashes(text);
  if (japanese) {
    return text
      .replace(new RegExp(`\\(\\s*(${G})\\s*(?:は)?(?:なし|無し|抜き|不要|以外)\\s*\\)`, "g"), `、$1不要${OVER}、`)
      // 米は無しで豆腐を2丁: the no is about the rice.
      .replace(new RegExp(`(${G})は(?:なし|無し|抜き|ぬき)で\\s*(?=[^\\s、。])`, "g"), "$1は不要、")
      // そばなしで豆腐と味噌: the same, without the は.
      .replace(new RegExp(`(${G})(?:は|を)?(?:なし|無し|抜き|ぬき|不要)で\\s*(?=${JA_ITEM})`, "g"), "$1は不要、")
      // そばは不要です。うどんはありますか？: asking for it is wanting it.
      .replace(new RegExp(`(${G})(?:は|が|も)?\\s*(?:あり|ござい)ま(?:す|せん)(?:でしょう)?か(?:ね)?\\s*\\?*`, "g"), "$1をください、")
      .replace(new RegExp(`(${G})以外で\\s*(?=${G}(?:だけ|のみ))`, "g"), "$1は不要、")
      .replace(new RegExp(`(なし|無し|抜き|不要|いりません|要りません|いらない|結構です)(?:で|です)?\\s+(?=\\S)`, "g"), "$1、")
      // 米をうどんに、味噌を醤油に変更: both are changed.
      .replace(new RegExp(`(${G}を${G})に\\s*[、,]\\s*(?=${G}を${G}に(?:変更|変え|替え|代え|交換))`, "g"), "$1に変更、")
      // 米5袋 海苔なし: with an amount after it, the first thing is finished.
      .replace(new RegExp(`(${G}\\s*${JA_MANY})\\s*(?=${G})`, "gi"), "$1、")
      .replace(/(?:けれども?|けど|(?<=す)が)\s*[、,]?/g, "、")
      .split(/[、,。.!！;；\n]+/);
  }
  return text
    .replace(/\n+/g, (line) => line + LINE)
    // "Swap A for B and C for D".
    .replace(new RegExp(`\\b((?:swap|switch|change|exchange|trade|replace)(?:\\s+out)?)(\\s[^,;.!?\\n]*?${G}[^,;.!?\\n]*?\\s(?:for|to|with|into)\\s[^,;.!?\\n]*?${G}[^,;.!?\\n]*?)\\s+and\\s+(?=[^,;.!?\\n]*?${G}[^,;.!?\\n]*?\\s(?:for|to|with|into)\\s[^,;.!?\\n]*?${G})`, "gi"), "$1$2, $1 ")
    // "Udon yes soba no".
    .replace(new RegExp(`(${G}\\s+(?:yes|no))\\s+(?=(?:the\\s+)?${G}\\s+(?:yes|no)(?![a-z]))`, "gi"), (pair) => (/\byes\b/i.test(text) ? `${pair}, ` : pair))
    // "No rice or nori just udon".
    .replace(new RegExp(`(\\b(?:no|not|skip)\\b[^,;.!?\\n]*?${G}(?:\\s+(?:please|pls|plz))?)\\s+(?=(?:just|only|send|need|want|give)\\b[^,;.!?\\n]*?${G})`, "gi"), "$1, ")
    .replace(new RegExp(`\\s+[-–—]+\\s*(?=(?:the\\s+)?${G}\\s+(?:is\\s+|are\\s+)?(?:not?|nope)\\b)`, "gi"), ", ")
    .replace(/\s+[-–—]+\s*(?=(?:no|not|skip|hold|without|cancel|don['’]?t|just|only)\b)/gi, ", ")
    .replace(new RegExp(`\\(\\s*(?:-\\s*|(?:no|not|skip|hold|without)\\s+)(?:the\\s+)?(${G})\\s*\\)`, "gi"), `, no $1${OVER}, `)
    .replace(new RegExp(`(${G}[^,;.!?\\n]*?)\\s+(?=(?:(?:but|and)\\s+)?(?:(?:definitely|absolutely|def)\\s+)?(?:no|hold|skip|cancel|nix|ditch|drop|scratch|forget)\\s+(?:the\\s+|any\\s+)?${G})`, "gi"), "$1, ")
    .replace(new RegExp(`(${G}[^,;.!?\\n]*?)\\s+(?=(?:but\\s+)?(?:definitely\\s+|absolutely\\s+|def\\s+)not\\s+)`, "gi"), "$1, ")
    .replace(/\s+and\s+(?=(?:please\s+)?(?:send|need|add|keep|bring|get|order|skip|cancel|hold|drop|no|want)\s)/gi, ", ")
    .replace(/\s+so\s+(?=(?:this|just|only|send|need)\b)/gi, ", ")
    .split(/[,;!?\n]+|\.(?=[\s,]|$)|\s+but\s+(?=just|only|need|send|want|keep)/i);
}

/**
 * The message, clause by clause, or null when any of it could be read another way.
 * `sameCard` tells whether two of our letters stand on one card.
 */
export function readClauses(text: string, japanese: boolean, refuses: (clause: string) => boolean, sameCard: (a: string, b: string) => boolean): Clause[] | null {
  const shapes = japanese ? JA : EN;
  const said: Clause[] = [];
  const letters = new RegExp(G, "g");
  /** A "no" that a bare name right after it may still belong to. */
  let open = false;
  /** Bare names in a row, one to a clause. */
  let bare = 0;
  /** "Udon, no soba, tofu and miso": bare names after the no, with something wanted before it. */
  let after: { clause: Clause; count: number; joined: boolean }[] = [];
  /** A plain list after the no is wanted, one thing or many. A list joined with "and" can be read two ways, so only they can say. */
  const settle = () => {
    const [count, joined] = [after.reduce((sum, one) => sum + one.count, 0), after.some((one) => one.joined)];
    if (count > 1 && joined) for (const { clause } of after) clause.say = "either";
    after = [];
  };
  for (const part of cut(text, japanese)) {
    const over = part.includes(OVER);
    const clause = part.replace(OVER, "").replaceAll(LINE, "").trim();
    if (!clause) continue;
    // On a line of its own it has nothing to do with the no above.
    if (part.includes(LINE)) [open, after] = [false, (settle(), after)];
    if (!letters.test(clause)) {
      if (refuses(clause)) return null;
      if (BY_THE_WAY.test(clause)) continue;
      said.push({ say: "aside", text: clause });
      continue;
    }
    letters.lastIndex = 0;
    const find = (some: RegExp[]) => some.map((shape) => shape.exec(clause)?.groups).find(Boolean) as Record<string, string | undefined> | undefined;
    const turned = find(shapes.swap) ?? find(shapes.over);
    const but = turned ? undefined : find(shapes.but);
    if (but && !(but.no!.match(letters) ?? []).every((no) => (but.want!.match(letters) ?? []).some((want) => sameCard(no, want)))) return null;
    const both = turned ?? but;
    if (both) {
      said.push({ say: "want", text: (both.want ?? both.want2)!, asked: true }, { say: "no", text: both.no!, line: but ? !/(?:なし|無し|抜き|ぬき)[での]/.test(clause) : !/\bnot\b|n['’]?t\b/i.test(clause) || /\bnot\b.*\bbut\b/i.test(clause) || TIME.test(clause) });
      [open, bare] = [false, 0];
      continue;
    }
    // "Hold rice for me until Friday" keeps it for them, or leaves it off till then.
    const held = HOLD.exec(clause)?.groups?.held;
    if (held) {
      said.push({ say: "no", text: held, line: true, hold: true });
      [open, bare] = [false, 0];
      continue;
    }
    if (/\bhold\b.*\b(?:for (?!this|today)|until|till?|by)\b/i.test(clause)) return null;
    const no = find(shapes.no)?.no;
    if (no) {
      // 鮭、大根、米は不要です: all three could be meant.
      if (japanese ? bare > 1 : bare > 0 && !(shapes.no[0]!.test(clause) || /^\W*(?:\w+ )?(?:take|leave)\b|\b(?:no|nope)\b(?!\s+(?:thanks?|need)\b)/i.test(clause))) return null;
      settle();
      said.push({ say: "no", text: no, inside: over || undefined, line: TIME.test(clause) || LIKED.test(clause) });
      [open, bare] = [!over && !japanese, 0];
      continue;
    }
    const [later, past] = [find(shapes.later)?.later, find(shapes.past)?.past];
    if (later ?? past) {
      if (later && bare > (japanese ? 1 : 0)) return null;
      said.push({ say: later ? "later" : "past", text: (later ?? past)! });
      [open, bare] = [false, 0];
      continue;
    }
    const want = find(shapes.want);
    // 米、海苔はなし、あと味噌も. "Rice, no nori, plus miso".
    const added = /^\W*(?:plus|also|yes to)\b|^\s*(?:あと|それと|それから|また)/i.test(clause);
    if (!want) return null;
    const asked = Boolean(want.ask || want.end?.trim() || want.when?.trim() || MANY.test(want.want!.replace(letters, "")));
    // "No rice, udon": the udon may be turned down too.
    // "No ramen, udon please" asks for the udon. "No ramen, udon or soba please" may turn down all three.
    const please = /\b(?:please|pls|plz|only)\W*$/i.test(clause) && items(want.want!, japanese).length === 1;
    if (open && !added && !please && !/\byes\b/i.test(clause) && !(want.ask || want.when?.trim() || MANY.test(want.want!.replace(letters, "")))) {
      if (!said.slice(0, -1).some(({ say }) => say === "want") && !after.length) return null;
      const one: Clause = { say: "want", text: want.want! };
      const count = items(want.want!, japanese).length;
      after.push({ clause: one, count, joined: (count > 1 && !/^[^&/]*\bplus\b[^&/]*$/i.test(clause)) || (after.length > 0 && /^\W*(?:and|or|&)(?![a-z])/i.test(clause)) });
      said.push(one);
      continue;
    }
    // "No shrimp or black cod, just dumplings" chooses between things. One "no" could still be about the recipe.
    const last = said.at(-1);
    if (last?.say === "no" && (last.text.match(letters)?.length ?? 0) > 1 && /^\W*(?:just|only)\b/i.test(clause)) last.line = true;
    said.push({ say: "want", text: want.want!, asked, just: /^\W*(?:just|only)\b|\bonly\W*$|(?:だけ|のみ)/i.test(clause) });
    bare = asked || items(want.want!, japanese).length > 1 ? 0 : bare + 1;
    open = false;
  }
  settle();
  return said;
}
