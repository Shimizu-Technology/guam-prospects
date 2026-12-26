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
  notice: p("", "このサイトは |Shimizu Technology が|制作した|提案用のもので、|S.P.E. (Guam) Inc. の|公式サイトではありません。"),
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
    "水平線で上下に分かれた絵。上には積荷が見える貨物機、下には積荷が見える貨物船。左に東京、右にグアム・ハーモンの S.P.E. GUAM の倉庫が描かれています。",
  ),
  pick: p("What do you need from Japan?", "日本の食材、|何をお探しですか。"),
  pickNote: p("Our Tokyo parent exports these. Pick one.", "親会社（東京）の|輸出品目です。|品目をお選びください。"),
  all: p("Browse product\u00a0lines", "品目一覧を|見る"),
  search: p("Search products", "品目を検索"),
  /** Under a pick. We don't know how each line travels, so the trip is only ever a drawing. */
  picked: p("Our Tokyo parent exports this line. The trip is only a drawing, not its route.", "親会社（東京）の|輸出品目です。|輸送の様子はイメージです。"),
  ask: p("Ask us", "お問い合わせ"),

  shelfTitle: p("See it on the shelf.\nAsk about buying wholesale.", "店頭で実物を|ご確認ください。"),
  shelfBody: p("Tokyo Mart in Tamuning is our own grocery store. It opened in 1974. If something on the shelf belongs on your menu, ask Harmon about buying it wholesale.", "タムニングの |TOKYO MART|（東京マート）は、|当社が運営する|日本食料品店です。|1974年に|開店いたしました。|店頭で|気になる商品が|見つかりましたら、|卸売での|ご購入について|お問い合わせください。"),
  shelfLink: p("About Tokyo Mart", "TOKYO MART について"),

  past: p("In the early days: two air shipments a week and one ship a month.", "当初は、|航空便が週2便、|船便が月1便でした。"),
  pastBody: p(
    "S.P.E. (Guam) Inc. was set up in April 1972, when Japanese hotels were opening in Guam and Saipan and their kitchens wanted Japanese vegetables. Exports to Guam started that June. In those early days our Tokyo parent, Sun Pacific Enterprise, ran its own regular shipments by air and by sea.",
    "S.P.E. (Guam) Inc. は、|1972年4月に|設立されました。|グアムや|サイパンに|日本のホテルが|相次いで開業し、|日本の野菜や|食材が|求められていた|時代です。|同年6月には、|グアム向けの|輸出が|始まりました。|当時は|東京の親会社、|サン・パシフィック・|エンタープライズが、|独自に|航空便と船便の|定期輸送を|行っておりました。",
  ),
  pastNow: p("For today’s shipments, ask Harmon.", "現在の|輸送スケジュールについては、|お問い合わせください。"),

  openTitle: p("Opening a restaurant?", "日本食レストランを|開業される方へ"),
  openBody: p("The S.P.E. group helps new Japanese restaurants, mainly in Guam and Saipan, get the fixtures and equipment they need to open.", "S.P.E. グループでは、|グアム・サイパンを|中心に、|日本食レストランなどの|新規開店に|必要な|什器・備品の|手配を|お手伝いしております。"),
  openLink: p("What we can help with", "サポート内容を見る"),
};

export const range = {
  title: p("What comes from Japan", "日本からの|輸出品目"),
  lead: p("These are lines our Tokyo parent, Sun Pacific Enterprise, exports.", "東京の親会社、|サン・パシフィック・|エンタープライズの|輸出品目です。"),
  search: p("Find an ingredient", "品目を探す"),
  placeholder: p("Udon, kombu, tofu", "うどん、昆布、豆腐など"),
  clear: p("Clear search", "検索を消す"),
  everything: p("Everything", "すべて"),
  food: p("Food", "食品"),
  goods: p("Supplies", "厨房用品・日用品"),
  show: p("Show", "表示"),
  askFirst: p("Ask our Harmon warehouse", "お問い合わせ"),
  /** Headings count what is on the page, and never say it is what the buyer meant. */
  one: p("1 product group", "表示中の品目：|1件"),
  many: p("{n} product groups", "表示中の品目：|{n}件"),
  /** Any word left over. */
  oneClose: p("This comes closest. Your question goes as you typed it.", "最も近い品目を|表示しています。|ご入力内容のまま、|お問い合わせいただけます。"),
  close: p("These come closest. Your question goes as you typed it.", "最も近い品目を|表示しています。|ご入力内容のまま、|お問い合わせいただけます。"),
  /** The one instruction for the whole shelf. */
  pickOne: p("Pick a line and ask what we can supply on Guam.", "グアムでの|お取り扱いについては、|品目を選んで|お問い合わせください。"),
  cantTell: p("We can’t tell from here. Ask us.", "このサイトでは|確認できません。|お問い合わせください。"),
  /** Before the parts of a longer order that nothing here answers to. */
  also: p("Also in your question:", "そのほかの|ご入力内容："),
  alcoholTitle: p("Alcoholic drinks aren’t shown here.", "酒類は、|こちらには|掲載しておりません。"),
  alcoholBody: p("Ask S.P.E. (Guam) Inc. about them.", "S.P.E. (Guam) Inc. へ|お問い合わせください。"),
  tradeTitle: p("Ask about buying wholesale.", "卸売について|お問い合わせください。"),
  tradeBody: p("Prices, minimum orders and delivery aren’t listed here.", "価格・|最低注文数・|配送については、|こちらには|掲載しておりません。"),
  placeTitle: p("Where to find us", "所在地・電話番号"),
  placeLink: p("Maps and contact details", "地図・連絡先を見る"),
  elseTitle: p("Looking for something else?", "一覧にない商品も|ご相談ください。"),
  /** Over a line that only comes closest. */
  notQuite: p("Not quite it?", "お探しの品目と|違う場合は"),
  elseAsk: p("Ask about another product", "商品名で|お問い合わせ"),
  emptyTitle: p("We couldn’t match that wording.", "一致する品目が|見つかりませんでした。"),
  emptyBody: p("This page shows kinds of goods, not every product. Ask us, and your words go in the message.", "このページには、|品目の分類のみを|掲載しております。|ご入力内容のまま、|お問い合わせいただけます。"),
  emptyAsk: p("Ask our Harmon warehouse", "この内容で|お問い合わせ"),
  emptyBack: p("Show everything", "すべての品目を見る"),
  saipan: p("In Saipan, our sister company, S.P.E. (Saipan) Inc., does the same wholesale work.", "サイパンでは、|姉妹会社の |S.P.E. (Saipan) Inc. が|同様の卸売を|行っております。"),
};

export const store = {
  title: p("Tokyo Mart", "TOKYO MART"),
  lead: p("Our Japanese grocery store in Tamuning.", "東京マートは、タムニングにある|当社運営の日本食料品店です。"),
  cooksTitle: p("Walk the aisles before you order.", "まずは店頭で、|実物をご覧ください。"),
  cooksBody: p("Look at the label and try it in your kitchen. When you find something you want in quantity, ask about buying it wholesale.", "商品ラベルを|ご確認のうえ、|厨房で|お試しください。|まとめて|仕入れたい商品が|ございましたら、|卸売について|お問い合わせください。"),
  shelfAlt: p("Tokyo Mart shelves lined with bottles of soy sauce, noodle broth and other Japanese seasonings, in 2014 or earlier", "醤油やつゆなどの調味料が並ぶ TOKYO MART の棚（2014年以前の写真）"),
  frontAlt: p("The Tokyo Mart storefront in 2014 or earlier: a dusty pink building with red letters on a yellow sign", "黄色い看板に赤い文字の TOKYO MART の店舗外観（2014年以前の写真）"),
  frontCap: p("Photo from 2014 or earlier.", "2014年以前の写真"),
  shelfCap: p("Soy sauce, broths and seasonings. Photo from 2014 or earlier.", "醤油・つゆ・調味料|（2014年以前の写真）"),
  freshAlt: p("Tomatoes at Tokyo Mart in 2014 or earlier, behind handwritten signs. One reads Japanese Tomato, the other Grow Guam Hydroponic Tomatoes", "TOKYO MART のトマト売り場（2014年以前の写真）。手書きの札に「日本産トマト」とグアム産の水耕栽培トマトの名前が書かれています"),
  freshCap: p("Fresh produce. Photo from 2014 or earlier.", "青果|（2014年以前の写真）"),
  signAlt: p("An old faded photo of a shop sign that reads SPE TOKYO MART", "「SPE TOKYO MART」と書かれた看板の古い写真"),
  signTitle: p("On Guam since 1974", "1974年、グアムに開店"),
  signBody: p(
    "The sign in this early photo reads SPE Tokyo Mart. S.P.E. (Guam) Inc. has two sides: the store in Tamuning and the wholesale warehouse in Harmon.",
    "この古い写真の|看板には|「SPE TOKYO MART」と|記されています。|S.P.E. (Guam) Inc. は、|タムニングの小売店と|ハーモンの卸売事業を|運営しております。",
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
  drawing: p("A small Japanese restaurant with its front wall removed, showing the kitchen on one side and the counter on the other", "正面の壁を外して、厨房とカウンターが見える小さな日本食レストランの絵"),
  equipTitle: p("For the kitchen and the counter", "厨房機器・|容器など"),
  equipBody: p("Our Tokyo parent, Sun Pacific Enterprise, exports these alongside the food. Ask what we can bring in for you.", "東京の親会社、|サン・パシフィック・|エンタープライズが、|食品とともに|輸出している|品目です。|グアムでの|お取り扱い・|手配については、|お問い合わせください。"),
  elseTitle: p("Need something else?", "ほかの品目も|ご相談ください。"),
  elseAsk: p("Ask about another product", "商品名で|お問い合わせ"),
  tellTitle: p("What to have ready when you call", "ご相談の際に|お知らせいただきたいこと"),
  tell: [
    p("Where the restaurant is, and how big the kitchen is", "店舗の所在地と|厨房の広さ"),
    p("What you plan to serve", "提供予定のメニュー"),
    p("What you still need: fixtures, kitchen equipment, containers, ingredients", "ご検討中の品目|（什器、|厨房機器、|容器、|食材など）"),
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
  wholesaleFor: p("For hotels, restaurants and supermarkets", "ホテル・レストラン・|スーパー向け"),
  retail: p("Tokyo Mart, our store", "TOKYO MART|（東京マート）"),
  retailFor: p("For groceries off the shelf", "店頭でのお買い物"),
  phone: p("Phone", "電話"),
  fax: p("Fax", "FAX"),
  address: p("Address", "所在地"),
  mail: p("Mail", "郵送先"),
  map: p("Open in Maps", "地図を開く"),
  before: p("Coming to the warehouse? Call first.", "倉庫へ|お越しの際は、|事前に|お電話ください。"),
  photoAlt: p("The white metal S.P.E. GUAM warehouse in Harmon with its loading door open, in 2015 or earlier", "搬入口が開いた、ハーモンにある白い S.P.E. GUAM の倉庫（2015年以前の写真）"),
  photoCap: p("Photo from 2015 or earlier.", "2015年以前の写真"),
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
  /** Tapped from a search that only came close, so the message doesn't seem to say it is what they typed. */
  closest: p("Closest product line", "最も近い品目"),
  /** A buyer who changes their mind can take the line they tapped off the message, and bring it back. */
  remove: p("Remove", "品目を外す"),
  removeLabel: p("Remove {item} from the message", "{item}をお問い合わせから外す"),
  putBack: p("Put back “{item}”", "「{item}」を戻す"),
  /** For everything else: 品目 only ever means goods. */
  matter: p("About", "ご用件"),
  goesTo: p("Goes to", "宛先"),
  to: p("S.P.E. (Guam) Inc., Harmon", "S.P.E. (Guam) Inc.|（ハーモン倉庫）"),
  general: p("Wholesale", "卸売について"),
  opening: p("Opening a restaurant", "開業について"),
  product: p("Product name", "商品名"),
  productHint: p("Brand and size, if known", "メーカー名・規格など"),
  route: p("Any preference for air or sea? (optional)", "ご希望の|輸送方法（任意）"),
  routeLine: p("Air or sea", "輸送のご希望"),
  either: p("No preference", "特になし"),
  air: p("By air", "航空便"),
  sea: p("By sea", "船便"),
  question: p("Your question", "お問い合わせ内容"),
  /** With a product name typed above it, the name is enough. */
  questionOptional: p("Your question (optional)", "お問い合わせ内容|（任意）"),
  /** Our label over their words in the message. Nothing is ever added to the words. */
  fromSite: p("Question from the website:", "お問い合わせ内容："),
  /** No line breaks inside a sentence: these go into a text box the buyer can edit. */
  foodLineQuestion: p(
    "Which of these can you supply, and in what sizes? How long would they take to reach us?",
    "こちらの品目について、お取り扱い商品、規格・入数、納期の目安をお知らせください。",
  ),
  goodsLineQuestion: p("Which of these can you supply? What options are there, and what is the lead time?", "こちらの品目について、お取り扱い商品、仕様、納期の目安をお知らせください。"),
  /** Offered under the buyer's own words, and added only when tapped. {q} is one of the two below, whose marks are only for this link. */
  offer: p("Add “{q}”", "次の文を追加：|「{q}」"),
  foodQuestion: p(
    "Can you supply this? What sizes does it come in, and how long would it take to reach us?",
    "こちらの商品について、|お取り扱いの有無、|規格・入数、|納期の目安を|お知らせください。",
  ),
  goodsQuestion: p("Can you supply this? What options are there, and what is the lead time?", "こちらの商品について、|お取り扱いの有無、|仕様、|納期の目安を|お知らせください。"),
  openingQuestion: p(
    "We’re opening a Japanese restaurant and need help with fixtures and equipment.",
    "日本食レストランの開業を予定しております。什器・備品の手配についてご相談したく、ご連絡いたしました。",
  ),
  /** One line each under the opening question. A line left blank stays out of the message. */
  openingPrompts: [
    p("Location and kitchen size:", "店舗の所在地と厨房の広さ："),
    p("Menu:", "提供予定のメニュー："),
    p("What we need:", "必要な品目："),
    p("Opening date:", "開業予定の時期："),
  ],
  questionHint: p("What you need, how much, and when", "数量・ご希望の時期など"),
  needProduct: p("Enter the product name.", "商品名を|ご入力ください。"),
  needQuestion: p("Write your question.", "お問い合わせ内容を|ご入力ください。"),
  needBusiness: p("Enter your business name.", "貴社名または店名を|ご入力ください。"),
  needReply: p("Enter a phone number or an email so we can reply.", "電話番号または|メールアドレスを|ご入力ください。"),
  checkReply: p("Check the phone number or email, so we can reply.", "電話番号または|メールアドレスを|ご確認ください。"),
  business: p("Your business", "貴社名・店名"),
  reply: p("Phone or email for the reply", "ご連絡先|（電話・メール）"),
  preview: p("Preview message", "内容を確認する"),
  demo: p("Demo only. Nothing is sent.", "デモのため、|実際には|送信されません。"),
  sent: p("Demo only. This is a preview of your question. Nothing is sent.", "デモ用の|プレビューです。|実際には|送信されません。"),
  call: p("Call", "電話する"),
  edit: p("Edit", "修正する"),
  done: p("Done", "閉じる"),
};

export const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
