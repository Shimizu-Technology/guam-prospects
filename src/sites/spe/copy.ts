/**
 * Every sentence on the site, in English and Japanese.
 * In Japanese strings "|" marks where a line may break; it becomes a zero-width space on the page.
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
  notice: p("", "このサイトは Shimizu Technology が制作した提案用のもので、S.P.E. (Guam) Inc. の公式サイトではありません。"),
  skip: p("Skip to content", "本文へ移動"),
  close: p("Close", "閉じる"),
  home: p("Home", "ホーム"),
  range: p("Product lines", "輸出品目"),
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
  lead: p("S.P.E. (Guam) Inc. wholesales Japanese ingredients and products to hotels, restaurants and supermarkets.", "日本食材・日本製品を、|ホテル・レストラン・|スーパー様へ|卸売販売しております。"),
  tokyo: p("Tokyo", "東京"),
  harmon: p("Harmon, Guam", "グアム・ハーモン"),
  scene: p(
    "A drawing in two halves. Above the horizon a cargo plane, cut open to show its load. Below it a ship, cut open the same way. Tokyo stands at one end and the S.P.E. GUAM warehouse in Harmon at the other.",
    "水平線で上下に分かれた絵。上には積荷が見える貨物機、下には積荷が見える貨物船。左に東京、右にグアム・ハーモンの S.P.E. GUAM の倉庫が描かれています。",
  ),
  pick: p("What do you need from Japan?", "日本の食材、|何をお探しですか。"),
  pickNote: p("Our Tokyo parent exports these. Pick one.", "東京の親会社の輸出品目です。"),
  all: p("See all product\u00a0lines", "輸出品目を|すべて見る"),
  ask: p("Ask Harmon", "お問い合わせ"),

  shelfTitle: p("See it on the shelf.\nAsk Harmon about a case.", "店頭でご確認のうえ、|ケース単位で|ご相談ください。"),
  shelfBody: p("Tokyo Mart in Tamuning is our own grocery store. It opened in 1974. If something on the shelf belongs on your menu, ask the Harmon warehouse about buying it wholesale.", "タムニングの TOKYO MART（東京マート）は、当社が運営する日本食料品店です。1974年に開店いたしました。メニューに取り入れたい商品がございましたら、卸売についてハーモン倉庫へお問い合わせください。"),
  shelfLink: p("About Tokyo Mart", "TOKYO MART について"),

  pastAir: p("It began with two flights a week", "はじまりは、|週2便の航空便と"),
  pastSea: p("and one ship a month.", "月1便の船便でした。"),
  pastBody: p(
    "S.P.E. (Guam) Inc. was set up in April 1972, when Japanese hotels were opening in Guam and Saipan and their kitchens wanted Japanese vegetables. Exports to Guam started that June. In those early days our Tokyo parent, Sun Pacific Enterprise, ran its own regular shipments by air and by sea.",
    "S.P.E. (Guam) Inc. は、1972年4月に設立されました。グアムやサイパンに日本のホテルが相次いで開業し、日本の野菜や食材が求められていた時代です。同年6月には、グアム向けの輸出が始まりました。当時は東京の親会社サン・パシフィック・エンタープライズが、独自に航空便と船便の定期輸送を行っておりました。",
  ),
  pastNow: p("For today's shipments, ask Harmon.", "現在の輸送スケジュールについては、|お問い合わせください。"),

  openTitle: p("Opening a restaurant?", "日本食レストランを|開業される方へ"),
  openBody: p("The S.P.E. group helps new Japanese restaurants, mainly in Guam and Saipan, get the fixtures and equipment they need to open.", "S.P.E. グループでは、グアム・サイパンを中心に、日本食レストランなどの新規開店に必要な什器・備品などの手配をお手伝いしております。"),
  openLink: p("What we can help with", "サポート内容を見る"),
};

export const range = {
  title: p("What comes from Japan", "日本からの|輸出品目"),
  lead: p("These are the lines our Tokyo parent, Sun Pacific Enterprise, exports. Pick one and ask the Harmon warehouse what it can supply.", "東京の親会社、サン・パシフィック・エンタープライズの輸出品目です。グアムでのお取り扱いについては、品目を選んでお問い合わせください。"),
  search: p("Find an ingredient", "品目を探す"),
  placeholder: p("Udon, kombu, tofu", "うどん、昆布、豆腐など"),
  clear: p("Clear search", "検索を消す"),
  everything: p("Everything", "すべて"),
  food: p("Food", "食品"),
  goods: p("Supplies", "厨房用品・日用品"),
  show: p("Show", "表示"),
  ask: p("Ask", "お問い合わせ"),
  found: p("{n} lines", "{n}品目"),
  foundOne: p("1 line", "1品目"),
  foundWord: p("“{q}” belongs under this line. Ask Harmon if it can supply it.", "「{q}」は、こちらの品目に含まれます。お取り扱いの有無は、お問い合わせください。"),
  foundWords: p("“{q}” could come under these {n} lines. Ask Harmon if it can supply it.", "「{q}」は、こちらの{n}品目に含まれる可能性があります。お取り扱いの有無は、お問い合わせください。"),
  elseTitle: p("Looking for something else?", "一覧にない商品も|ご相談ください。"),
  elseAsk: p("Ask Harmon by name", "商品名でお問い合わせ"),
  emptyTitle: p("“{q}” isn't in this list.", "「{q}」\u2060は|見つかりませんでした。"),
  emptyBody: p("The list shows kinds of goods, not every product. Ask Harmon about it by name.", "この一覧には、品目の分類のみを掲載しております。商品名をお知らせのうえ、お問い合わせください。"),
  emptyAsk: p("Ask about “{q}”", "「{q}」についてお問い合わせ"),
  emptyBack: p("Show everything", "すべての品目を見る"),
};

export const store = {
  title: p("Tokyo Mart", "TOKYO MART"),
  lead: p("Our Japanese grocery store in Tamuning.", "東京マートは、タムニングにある|当社運営の日本食料品店です。"),
  cooksTitle: p("Walk the aisles before you order.", "まずは店頭で、|実物をご覧ください。"),
  cooksBody: p("Look at the label and try it in your kitchen. When you find something you want in quantity, ask the Harmon warehouse about wholesale.", "商品ラベルをご確認のうえ、厨房でお試しください。まとまった数量をご検討の際は、卸売についてハーモン倉庫へお問い合わせください。"),
  shelfAlt: p("Tokyo Mart shelves lined with bottles of soy sauce, noodle broth and other Japanese seasonings", "醤油やつゆなどの調味料が並ぶ TOKYO MART の棚"),
  frontAlt: p("The Tokyo Mart storefront: a dusty pink building with red letters on a yellow sign", "黄色い看板に赤い文字の TOKYO MART の店舗外観"),
  drinksAlt: p("Bottled green tea, barley tea and juice on the chilled shelves at Tokyo Mart", "緑茶や麦茶、ジュースが並ぶ TOKYO MART の冷蔵棚"),
  drinksCap: p("Tea and soft drinks", "お茶・清涼飲料"),
  dailyAlt: p("Tokyo Mart shelves of hand cream, lotion and other toiletries", "ハンドクリームや化粧水などが並ぶ TOKYO MART の棚"),
  dailyCap: p("Daily goods", "日用雑貨"),
  signAlt: p("An old faded photo of a shop sign that reads SPE TOKYO MART", "「SPE TOKYO MART」と書かれた看板の古い写真"),
  signTitle: p("On Guam since 1974", "1974年、グアムに開店"),
  signBody: p(
    "The sign in this early photo reads SPE Tokyo Mart. S.P.E. (Guam) Inc. still runs both sides of the business: the store in Tamuning and the wholesale warehouse in Harmon.",
    "古い写真の看板には「SPE TOKYO MART」と記されています。タムニングの小売店とハーモンの卸売は、いずれも S.P.E. (Guam) Inc. が運営しております。",
  ),
  visit: p("Visit the store", "店舗のご案内"),
  hours: p("Call the store for today's hours.", "営業時間は、お電話でご確認ください。"),
  callStore: p("Call Tokyo Mart", "TOKYO MART に電話する"),
  askWholesale: p("Ask about wholesale", "卸売についてお問い合わせ"),
};

export const opening = {
  title: p("Opening a restaurant?", "日本食レストランを|開業される方へ"),
  lead: p("The S.P.E. group helps new Japanese restaurants, mainly in Guam and Saipan, get the fixtures and equipment they need to open.", "S.P.E. グループでは、グアム・サイパンを中心に、日本食レストランなどの新規開店に必要な什器・備品などの手配をお手伝いしております。"),
  ask: p("Tell Harmon about your restaurant", "開業についてお問い合わせ"),
  drawing: p("A small Japanese restaurant with its front wall removed, showing the kitchen on one side and the counter on the other", "正面の壁を外して、厨房とカウンターが見える小さな日本食レストランの絵"),
  equipTitle: p("For the kitchen and the counter", "厨房・客席向けの品目"),
  equipBody: p("Our Tokyo parent exports these alongside the food. Ask Harmon what it can bring in for you.", "東京の親会社が、食品とともに輸出している品目です。グアムへのお取り寄せについては、お問い合わせください。"),
  elseTitle: p("Need something else?", "そのほかの品目も|ご相談ください。"),
  elseAsk: p("Ask Harmon", "お問い合わせ"),
  tellTitle: p("What to have ready when you call", "ご相談の際に|お知らせください"),
  tell: [
    p("Where the restaurant is, and how big the kitchen is", "店舗の所在地と厨房の広さ"),
    p("What you plan to serve", "提供予定のメニュー"),
    p("What you still need: fixtures, kitchen equipment, containers, ingredients", "ご検討中の品目|（什器、厨房機器、容器、食材など）"),
    p("When you hope to open", "開業予定の時期"),
  ],
  saipan: p("Opening in Saipan? Our sister company, S.P.E. (Saipan) Inc., does the same wholesale work there.", "サイパンでは、姉妹会社の S.P.E. (Saipan) Inc. が同様の卸売を行っております。"),
  stock: p("Then the food: see all product lines", "食材の品目一覧を見る"),
};

export const contact = {
  title: p("Ask Harmon", "お問い合わせ"),
  lead: p("Call the Harmon warehouse, or write your question here.", "卸売に関するお問い合わせは、|お電話またはフォームで承ります。"),
  write: p("Write a question", "お問い合わせフォームを開く"),
  wholesale: p("Wholesale", "卸売"),
  wholesaleFor: p("For hotels, restaurants and supermarkets", "ホテル・レストラン・スーパー向け"),
  retail: p("Tokyo Mart, our store", "小売店 |TOKYO\u00a0MART"),
  retailFor: p("For groceries off the shelf", "東京マート（日本食料品店）"),
  phone: p("Phone", "電話"),
  fax: p("Fax", "FAX"),
  address: p("Address", "所在地"),
  mail: p("Mail", "郵送先"),
  map: p("Open in Maps", "地図を開く"),
  before: p("Coming to the warehouse? Call first.", "倉庫へお越しの際は、事前にお電話ください。"),
  photoAlt: p("The white metal S.P.E. GUAM warehouse in Harmon with its loading door open", "搬入口が開いた、ハーモンにある白い S.P.E. GUAM の倉庫"),
};

export const missing = {
  title: p("We can't find that page.", "ページが|見つかりません"),
  body: p("The address doesn't match anything here.", "アドレスをご確認いただくか、|ホームへお戻りください。"),
  back: p("Back to the start", "ホームへ戻る"),
};

export const ask = {
  title: p("Ask Harmon", "S.P.E. (Guam) Inc. への|お問い合わせ"),
  /** For a product line or a product. */
  item: p("About", "お問い合わせ品目"),
  /** For everything else: 品目 only ever means goods. */
  matter: p("About", "ご用件"),
  goesTo: p("Goes to", "宛先"),
  to: p("Harmon warehouse", "S.P.E. (Guam) Inc. ハーモン倉庫"),
  general: p("Wholesale", "卸売について"),
  opening: p("Opening a restaurant", "開業について"),
  product: p("Product name", "商品名"),
  productHint: p("Brand and size too, if you know them", "メーカー名・規格もご記入ください"),
  route: p("How should it travel?", "ご希望の輸送方法"),
  either: p("Not sure", "未定・要相談"),
  air: p("By air", "航空便"),
  sea: p("By sea", "船便"),
  question: p("Your question", "お問い合わせ内容"),
  foodQuestion: p(
    "Can you supply this? What sizes does it come in, and how long would it take to reach us?",
    "こちらの商品のお取り扱いはございますか。規格・入数と納期の目安をお知らせください。",
  ),
  goodsQuestion: p(
    "Can you supply this? What options are there, and what is the lead time?",
    "こちらの品目のお取り扱いはございますか。仕様と納期の目安をお知らせください。",
  ),
  openingQuestion: p(
    "We're opening a Japanese restaurant and need help with fixtures and equipment.",
    "日本食レストランの開業を予定しております。什器・備品の手配についてご相談したく、ご連絡いたしました。",
  ),
  business: p("Your business", "貴社名・店名"),
  reply: p("Phone or email for the reply", "ご連絡先（電話番号またはメールアドレス）"),
  preview: p("Preview message", "内容を確認する"),
  demo: p("Demo only. Nothing is sent.", "デモのため、実際には送信されません。"),
  sentBold: p("Demo only. Nothing was sent.", "デモのため、送信されていません。"),
  sent: p("This is what the Harmon warehouse would read:", "実際には、次の内容がハーモン倉庫に届きます。"),
  call: p("Call", "電話する"),
  edit: p("Edit", "修正する"),
  done: p("Done", "閉じる"),
};

export const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? "");
