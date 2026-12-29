/**
 * Every sentence on the site, in English and Japanese.
 * In Japanese strings "|" marks every place a line may break, by hand, because Safari has no phrase breaking of its own.
 */
export interface Pair {
  en: string;
  ja: string;
}

const p = (en: string, ja: string): Pair => ({ en, ja });

export const COMPANY = "S.P.E. (Guam) Inc.";

export const CONTACT = {
  phone: "1-671-646-7144",
  phoneHref: "tel:+16716467144",
  fax: "1-671-646-1998",
  address: "165-A Leon Guerrero St, Harmon",
  mail: "P.O. Box 8364, Tamuning, Guam",
  mart: "267 Chalan San Antonio, Tamuning",
  martPhone: "1-671-646-6615",
  martPhoneHref: "tel:+16716466615",
};

export const ui = {
  notice: p("", "本サイトは |Shimizu Technology が|制作した|提案用サンプルです。|S.P.E. (Guam) Inc. の|公式サイトではありません。"),
  skip: p("Skip to content", "本文へ移動"),
  close: p("Close", "閉じる"),
  home: p("Home", "ホーム"),
  range: p("Product lines", "品目一覧"),
  store: p("Tokyo Mart", "TOKYO MART"),
  opening: p("New restaurants", "開業サポート"),
  contact: p("Contact", "お問い合わせ"),
  mainNav: p("Main", "メインメニュー"),
  footNav: p("Pages", "ページ一覧"),
  language: p("Language", "言語"),
  menu: p("Menu", "メニュー"),
  call: p("Call", "電話"),
};

export const home = {
  title: p("Japanese ingredients, wholesale", "日本食材の卸売"),
  air: p("By air,", "空から、"),
  sea: p("by sea.", "海から。"),
  service: p("Japanese food and supplies, wholesale on Guam", "日本食材・日本製品の|卸売"),
  buyers: p("For hotels, restaurants and supermarkets.", "グアムの|ホテル・レストラン・|スーパーマーケット向け"),
  tokyo: p("Tokyo", "東京"),
  harmon: p("Harmon, Guam", "グアム・ハーモン"),
  scene: p(
    "A drawing in two halves. Above the horizon a cargo plane, cut open to show its load. Below it a ship, cut open the same way. Tokyo stands at one end and the S.P.E. GUAM warehouse in Harmon at the other.",
    "水平線を境に上下に分かれたイラスト。上に貨物機、下に貨物船があり、どちらも断面から積み荷が見えます。左に東京、右にグアム・ハーモンの S.P.E. GUAM の倉庫があります。",
  ),
  pick: p("What do you need from Japan?", "どのような|日本食材を|お探しですか？"),
  /** Over the shelf, before anything is tapped. */
  pickHow: p("Pick a food to load the plane and ship.", "食材を選ぶと、|飛行機と船に|積み込まれます。"),
  pickNote: p("Our Tokyo parent exports these.", "東京の親会社が|輸出している|品目です。"),
  all: p("Browse product\u00a0lines", "品目一覧を|見る"),
  search: p("Search products", "品目を検索"),
  /** Under a pick. We don't know how each line travels, so it says to ask. */
  picked: p("Our Tokyo parent exports this line. Ask our Harmon warehouse how it ships.", "東京の親会社が|輸出している|品目です。|輸送方法については、|お問い合わせください。"),
  /** After a tap on a hold too small to choose from. */
  outlined: p("Tap the outlined item to load it.", "下の棚で|枠の付いた品目を|タップすると、|飛行機と船に|積み込まれます。"),
  ask: p("Ask us", "お問い合わせ"),
  /** Beside a picked line, whose own button already says "Ask us". */
  askOther: p("General question", "その他のお問い合わせ"),

  shelfTitle: p("See it on the shelf.\nAsk about buying wholesale.", "店頭で実物を|ご確認ください。"),
  shelfBody: p("Tokyo Mart in Tamuning is our own grocery store. It opened in 1974. If something on the shelf belongs on your menu, ask our Harmon warehouse about buying it wholesale.", "TOKYO MART（東京マート）は、|当社が|タムニングで|運営する|日本食料品店です。|1974年に|開店しました。|店頭で|気になる商品が|ございましたら、|業務用の|仕入れについて、|当社（ハーモン倉庫）まで|お気軽に|お問い合わせください。"),
  shelfLink: p("About Tokyo Mart", "TOKYO MART について"),

  past: p("In the early days: two air shipments a week and one ship a month.", "創業当初の|定期便は、|航空便が週2回、|船便が月1回でした。"),
  pastBody: p(
    "S.P.E. (Guam) Inc. was set up in April 1972, when Japanese hotels were opening in Guam and Saipan and their kitchens wanted Japanese vegetables. Exports to Guam started that June. In those early days our Tokyo parent, Sun Pacific Enterprise, ran its own regular shipments by air and by sea.",
    "S.P.E. (Guam) Inc. は、|1972年4月に|設立されました。|グアムや|サイパンに|日系ホテルが|相次いで開業し、|日本の野菜を|はじめとする|食材が|求められていた|時代です。|同年6月には、|グアム向けの|輸出が|始まりました。|当時は、|東京の親会社|サン・パシフィック・|エンタープライズが、|航空便と船便で|独自に|定期輸送を|行っておりました。",
  ),
  pastNow: p("For today’s shipments, ask Harmon.", "現在の|輸送スケジュールについては、|お問い合わせください。"),

  openTitle: p("Opening a restaurant?", "日本食レストランを|開業される方へ"),
  openBody: p("The S.P.E. group helps new Japanese restaurants, mainly in Guam and Saipan, get the fixtures and equipment they need to open.", "S.P.E. グループでは、|グアム・サイパンを|中心に、|日本食レストランなどの|新規開店に|必要な|什器・備品の|手配を|お手伝いしております。"),
  openLink: p("What we can help with", "サポート内容を見る"),
};

export const range = {
  title: p("What comes from Japan", "日本からの|輸出品目"),
  lead: p("These are lines our Tokyo parent, Sun Pacific Enterprise, exports.", "東京の親会社、|サン・パシフィック・|エンタープライズの|輸出品目です。"),
  search: p("Find food or supplies", "品目を探す"),
  placeholder: p("Udon, kombu, tofu", "うどん、昆布、豆腐など"),
  clear: p("Clear search", "検索内容を消去"),
  everything: p("Everything", "すべて"),
  food: p("Food", "食品"),
  goods: p("Supplies", "厨房用品・日用品"),
  show: p("Show", "品目の絞り込み"),
  askFirst: p("Ask our Harmon warehouse", "お問い合わせ"),
  /** Headings count what is on the page, and never say it is what the buyer meant. */
  one: p("1 product group", "表示中の品目：|1件"),
  many: p("{n} product groups", "表示中の品目：|{n}件"),
  /** Any word left over. */
  /** English only: in Japanese nothing is shown that is only close. */
  oneClose: "This comes closest. Your question goes as you typed it.",
  close: "These come closest. Your question goes as you typed it.",
  /** The one instruction for the whole shelf. */
  pickOne: p("Pick a line and ask what we can supply on Guam.", "グアムでの|取り扱いについては、|品目を選んで|お問い合わせください。"),
  cantTell: p("We can’t tell from here. Ask us.", "このサイトでは|確認できません。|お問い合わせください。"),
  /** Words that aren't plain searching or ordering, so it may mean the opposite of what it matched. No line is named or counted. */
  waiting: p("Looking through the list…", "品目を|確認しております…"),
  failedTitle: p("The search didn’t load.", "検索機能を|読み込めませんでした。"),
  failedBody: p("Try again, or ask us and your words go in the message.", "もう一度|お試しいただくか、|ご入力内容のまま、|お問い合わせください。"),
  failedRetry: p("Try the search again", "もう一度|検索する"),
  unsure: p("We may have read that wrong, so we haven’t guessed.", "お探しの品目を|特定できませんでした。"),
  /** They said what they don't want, so nothing failed: a person reads it as they wrote it. */
  asWritten: p("Ask us, and your words go in the message.", "ご希望の内容は、|そのまま|お問い合わせいただけます。"),
  unsureBody: p("Ask us, and your words go in the message.", "ご入力内容のまま、|お問い合わせいただけます。"),
  unsureShow: p("Show what we matched", "該当しそうな品目を|表示する"),
  /** In Japanese, for the rest of a sentence, which can't be cut out of it and still say the same. */
  allOfIt: p("Your whole message goes in the question.", "お問い合わせには|入力内容が|すべて|反映されます。"),
  /** Before the parts of a longer order that nothing here answers to. */
  also: p("Also in your question:", "あわせて|ご入力いただいた|内容："),
  /** Before the things they turned down, put off or already have. */
  off: p("Not part of this search:", "今回の検索から|除いた商品："),
  /** "Hold the rice for Friday" may mean keep it for them, or leave it off. */
  hold: p("You wrote “hold” for {item}. Tell us in your question if you want it set aside or left off.", "「{item}」は、|お取り置きか、|今回は不要かを|お問い合わせ内容に|お書き添えください。"),
  /** "Udon, no soba, tofu and miso": the last two may be wanted, or not. Their answer goes in the message under their own words. */
  either: p("Do you want {items}, or no {items}?", "「{items}」は|必要ですか、|それとも|不要ですか？"),
  eitherYes: p("We want {items}", "「{items}」も必要です"),
  eitherNo: p("No {items}", "「{items}」は不要です"),
  alcoholTitle: p("Alcoholic drinks aren’t shown here.", "酒類は|掲載しておりません。"),
  alcoholBody: p("Ask S.P.E. (Guam) Inc. about them.", "当社まで|お問い合わせください。"),
  tradeTitle: p("Ask about buying wholesale.", "卸売について|お問い合わせください。"),
  tradeBody: p("Prices, minimum orders and delivery aren’t listed here.", "価格・|最低発注数量・|配送条件は|掲載しておりません。"),
  placeTitle: p("Where to find us", "所在地・電話番号"),
  placeLink: p("Maps and contact details", "地図・連絡先を見る"),
  elseTitle: p("Looking for something else?", "一覧にない商品も|ご相談ください。"),
  /** Over a line that only comes closest. */
  notQuite: p("Not quite it?", "お探しの品目と|違う場合は"),
  elseAsk: p("Ask about another product", "商品名を入力して|問い合わせる"),
  emptyTitle: p("We couldn’t match that wording.", "お探しの品目を|特定できませんでした。"),
  emptyBody: p("This page shows kinds of goods, not every product. Ask us, and your words go in the message.", "このページに|掲載しているのは、|商品の大まかな|分類のみです。|一覧にない商品も、|ご入力内容のまま|お問い合わせいただけます。"),
  /** Something they don't want, and nothing about what is in it. */
  leftOutTitle: p("You’ve ruled something out, so we haven’t listed anything.", "お探しの品目を|特定できませんでした。"),
  leftOutBody: p("Ask us, and your words go in the message.", "ご入力内容のまま、|お問い合わせいただけます。"),
  /** An allergy, a diet, or what is in it. */
  dietBody: p("Ingredients, allergens and other product details aren’t listed here. Ask us, and your words go in the message.", "原材料や|アレルギー対応などの|詳細は|掲載しておりませんので、|ご入力内容のまま|お問い合わせください。"),
  emptyAsk: p("Ask our Harmon warehouse", "この内容で|お問い合わせ"),
  emptyBack: p("Show everything", "すべての品目を見る"),
  /** Food or Supplies chosen, with everything the search found on the other side. */
  noFood: p("No food matches your search.", "食品には、|一致する品目が|ありません。"),
  noGoods: p("No supplies match your search.", "厨房用品・日用品には、|一致する品目が|ありません。"),
  otherOne: p("There is 1 match under {group}.", "「{group}」に|1件あります。"),
  otherMany: p("There are {n} matches under {group}.", "「{group}」に|{n}件あります。"),
  showAll: p("Show all matches", "一致した品目を|すべて見る"),
  saipan: p("In Saipan, our sister company, S.P.E. (Saipan) Inc., does the same wholesale work.", "サイパンでは、|姉妹会社の |S.P.E. (Saipan) Inc. が|同様の卸売を|行っております。"),
};

export const store = {
  title: p("Tokyo Mart", "TOKYO MART"),
  lead: p("Our Japanese grocery store in Tamuning.", "TOKYO MART（東京マート）は、|タムニングにある|当社運営の|日本食料品店です。"),
  cooksTitle: p("Walk the aisles before you order.", "まずは店頭で、|実物をご覧ください。"),
  cooksBody: p("Look at the label and try it in your kitchen. When you find something you want in quantity, ask our Harmon warehouse about buying it wholesale.", "商品ラベルを|ご確認のうえ、|店頭で|お求めいただき、|厨房で|お試しください。|まとめて|仕入れたい商品が|ございましたら、|卸売について|お問い合わせください。"),
  shelfAlt: p("Tokyo Mart shelves lined with bottles of soy sauce, noodle broth and other Japanese seasonings, in 2014 or earlier", "醤油やつゆなどの調味料が並ぶ TOKYO MART の棚（2014年以前の写真）"),
  frontAlt: p("The Tokyo Mart storefront in 2014 or earlier: a dusty pink building with red letters on a yellow sign", "黄色い看板に赤い文字で「TOKYO MART」と書かれた、落ち着いたピンク色の店舗（2014年以前の写真）"),
  frontCap: p("Photo from 2014 or earlier.", "2014年以前の写真"),
  shelfCap: p("Soy sauce, broths and seasonings. Photo from 2014 or earlier.", "醤油・つゆ・調味料|（2014年以前の写真）"),
  freshAlt: p("Tomatoes at Tokyo Mart in 2014 or earlier, behind handwritten signs. One reads Japanese Tomato, the other Grow Guam Hydroponic Tomatoes", "手書きの札が付いた TOKYO MART のトマト売り場。日本産トマトとグアム産水耕栽培トマトが並んでいます（2014年以前の写真）"),
  freshCap: p("Fresh produce. Photo from 2014 or earlier.", "青果|（2014年以前の写真）"),
  signAlt: p("An old faded photo of a shop sign that reads SPE TOKYO MART", "「SPE TOKYO MART」と書かれた看板の古い写真"),
  signTitle: p("On Guam since 1974", "1974年、グアムに開店"),
  signBody: p(
    "The sign in this early photo reads SPE Tokyo Mart. S.P.E. (Guam) Inc. has two sides: the store in Tamuning and the wholesale warehouse in Harmon.",
    "この古い写真の|看板には|「SPE TOKYO MART」と|記されています。|S.P.E. (Guam) Inc. は、|タムニングで|小売店を運営し、|ハーモンの倉庫を|拠点に|卸売を|行っております。",
  ),
  visit: p("Visit the store", "店舗のご案内"),
  hours: p("Call the store for today’s hours.", "営業時間は、|お電話で|ご確認ください。"),
  callStore: p("Call Tokyo Mart", "TOKYO MART に|電話する"),
  askWholesale: p("Ask our Harmon warehouse", "卸売について|お問い合わせ"),
};

export const opening = {
  title: p("Opening a restaurant?", "日本食レストランを|開業される方へ"),
  lead: p("The S.P.E. group helps new Japanese restaurants, mainly in Guam and Saipan, get the fixtures and equipment they need to open.", "S.P.E. グループでは、|グアム・サイパンを|中心に、|日本食レストランなどの|新規開店に|必要な|什器・備品の|手配を|お手伝いしております。"),
  ask: p("Tell us about your restaurant", "開業について|お問い合わせ"),
  drawing: p("A small Japanese restaurant with its front wall removed, showing the kitchen on one side and the counter on the other", "正面の壁を外して、厨房とカウンターが見える小さな日本食レストランのイラスト"),
  equipTitle: p("For the kitchen and the counter", "厨房機器・|容器など"),
  equipBody: p("Our Tokyo parent, Sun Pacific Enterprise, exports these alongside the food. Ask what we can bring in for you.", "東京の親会社、|サン・パシフィック・|エンタープライズが、|食品とともに|輸出している|品目です。|グアムで|手配できる品目については、|当社に|お問い合わせください。"),
  elseTitle: p("Need something else?", "ほかの品目も|ご相談ください。"),
  elseAsk: p("Ask about another product", "商品名を入力して|問い合わせる"),
  tellTitle: p("What to have ready when you call", "ご相談の際に|お知らせいただきたいこと"),
  tell: [
    p("Where the restaurant is, and how big the kitchen is", "店舗の所在地と|厨房の広さ"),
    p("What you plan to serve", "提供予定のメニュー"),
    p("What you still need: fixtures, kitchen equipment, containers, ingredients", "必要な品目|（什器、|厨房機器、|容器、|食材など）"),
    p("When you hope to open", "開業予定の時期"),
  ],
  saipan: p("Opening in Saipan? Our sister company, S.P.E. (Saipan) Inc., does the same wholesale work there.", "サイパンでは、|姉妹会社の |S.P.E. (Saipan) Inc. が|同様の卸売を|行っております。"),
  stock: p("Then the food: browse product lines", "食材の|品目一覧を見る"),
};

export const contact = {
  title: p("Contact us", "お問い合わせ"),
  lead: p("Call us, or write your question here.", "卸売については、|お電話または|フォームで|お問い合わせください。"),
  write: p("Ask our Harmon warehouse", "お問い合わせフォームを|開く"),
  wholesale: p("Wholesale", "卸売"),
  wholesaleFor: p("For hotels, restaurants and supermarkets", "ホテル・レストラン・|スーパーマーケット向け"),
  retail: p("Tokyo Mart, our store", "TOKYO MART（東京マート）"),
  retailFor: p("For groceries off the shelf", "店頭でのお買い物"),
  phone: p("Phone", "電話"),
  fax: p("Fax", "FAX"),
  address: p("Address", "所在地"),
  mail: p("Mail", "郵送先"),
  map: p("Open in Maps", "地図を開く"),
  before: p("Coming to the warehouse? Call first.", "倉庫へ|お越しの際は、|事前に|お電話ください。"),
  photoAlt: p("The white metal S.P.E. GUAM warehouse in Harmon with its loading door open", "ハーモンにある S.P.E. GUAM の白い倉庫。搬入口の扉が開いています。"),
  photoCap: p("Harmon warehouse. Photo date unknown.", "ハーモンの倉庫|（撮影時期不明）"),
};

export const missing = {
  title: p("We can’t find that page.", "ページが|見つかりません"),
  body: p("The address doesn’t match anything here.", "アドレスを|ご確認いただくか、|ホームへ|お戻りください。"),
  back: p("Back to the start", "ホームへ戻る"),
};

export const ask = {
  title: p("Ask a question", "お問い合わせ"),
  /** For a product line or a product. */
  item: p("About", "お問い合わせ品目"),
  /** For a product they named themselves, under the box that says 商品名. */
  named: p("About", "お問い合わせ商品"),
  /** Tapped from a search that only came close, so the message doesn't seem to say it is what they typed. */
  closest: p("Closest product line", "最も近い品目"),
  /** A buyer who changes their mind can take the line they tapped off the message, and bring it back. */
  remove: p("Remove", "品目を外す"),
  removeLabel: p("Remove {item} from the message", "{item}をお問い合わせから外す"),
  putBack: p("Put back “{item}”", "「{item}」を戻す"),
  /** They picked one line and then wrote that they want another. */
  still: p("Are you still asking about “{item}”?", "「{item}」も|お問い合わせに|含めますか？"),
  keep: p("Keep it", "含める"),
  /** For everything else: 品目 only ever means goods. */
  matter: p("About", "ご用件"),
  goesTo: p("Goes to", "宛先"),
  to: p("S.P.E. (Guam) Inc., Harmon", "S.P.E. (Guam) Inc.|（ハーモン倉庫）"),
  general: p("Wholesale", "卸売について"),
  opening: p("Opening a restaurant", "開業について"),
  product: p("Product name", "商品名"),
  productHint: p("Brand and size, if known", "メーカー名・規格など"),
  route: p("Any preference for air or sea? (optional)", "ご希望の|輸送方法（任意）"),
  routeLine: p("Air or sea", "ご希望の輸送方法"),
  either: p("No preference", "特になし"),
  air: p("By air", "航空便"),
  sea: p("By sea", "船便"),
  question: p("Your question", "お問い合わせ内容"),
  /** With a product name typed above it, the name is enough. */
  questionOptional: p("Your question (optional)", "お問い合わせ内容|（任意）"),
  /** Our label over their words in the message. Nothing is ever added to the words. */
  fromSite: p("Question from the website:", "お問い合わせ内容："),
  /** Offered for a line tapped by itself, and added only when tapped. The marks are only for that link. */
  foodLineQuestion: p(
    "Which of these can you supply, and in what sizes? How long would they take to reach us?",
    "{item}で|取り扱いのある商品と、|各商品の|規格・入数・|納期の目安を|教えてください。",
  ),
  goodsLineQuestion: p("Which of these can you supply? What options are there, and what is the lead time?", "取り扱いのある|{item}と、|各商品の仕様・|納期の目安を|教えてください。"),
  /** Offered under the buyer's own words, and added only when tapped. {q} is one of the two below, whose marks are only for this link. */
  offer: p("Add “{q}”", "次の文を追加：|「{q}」"),
  foodQuestion: p(
    "Can you supply this? What sizes does it come in, and how long would it take to reach us?",
    "こちらの商品の|取り扱いの有無と、|規格・入数・|納期の目安を|教えてください。",
  ),
  goodsQuestion: p("Can you supply this? What options are there, and what is the lead time?", "こちらの商品の|取り扱いの有無と、|仕様・|納期の目安を|教えてください。"),
  /** Offered under an empty box, never put in it: they haven't said what they need. */
  openingQuestion: p(
    "We’re opening a Japanese restaurant and need help with fixtures and equipment.",
    "日本食レストランの|開業を|予定しております。|什器・備品の手配について|ご相談したく、|ご連絡いたしました。",
  ),
  /** Above the box, so none of it is in their message. */
  openingHint: p("It helps to say where the restaurant is, the size of the kitchen, what you plan to serve, what you need and when you hope to open.", "店舗の所在地、|厨房の広さ、|提供予定の|メニュー、|必要な品目、|開業予定の|時期などを|お書きください。"),
  /** With nothing attached, the box also has to ask what it's about. */
  questionHint: p("What you need, how much, and when", "商品名・数量・|ご希望の時期など"),
  questionHintItem: p("What you need, how much, and when", "数量・ご希望の時期など"),
  needProduct: p("Enter the product name.", "商品名を|ご入力ください。"),
  needQuestion: p("Write your question.", "お問い合わせ内容を|ご入力ください。"),
  needBusiness: p("Enter your business name.", "貴社名または店名を|ご入力ください。"),
  needReply: p("Enter a phone number or an email so we can reply.", "電話番号または|メールアドレスを|ご入力ください。"),
  checkReply: p("Check the phone number or email, so we can reply.", "電話番号または|メールアドレスの|形式を|ご確認ください。"),
  business: p("Your business", "貴社名・店名"),
  reply: p("Phone or email for the reply", "ご連絡先|（電話・メール）"),
  preview: p("Preview message", "内容を確認する"),
  demo: p("Demo only. Nothing is sent.", "デモのため、|実際には|送信されません。"),
  sent: p("Demo only. This is a preview of your question. Nothing is sent.", "お問い合わせ内容の|確認画面です。|デモのため、|送信されません。"),
  call: p("Call {phone}", "{phone} に電話する"),
  edit: p("Edit", "修正する"),
  done: p("Done", "閉じる"),
};

export const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
