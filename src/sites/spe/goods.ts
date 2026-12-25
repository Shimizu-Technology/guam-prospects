import type { GoodsId } from "./art/Goods";
import type { Pair } from "./copy";

export interface Line {
  id: GoodsId;
  group: "food" | "goods";
  name: Pair;
  /** A shorter name for tight places. */
  short: Pair;
  /** Only where the published line says more than its name. Shown under "what our Tokyo parent exports". */
  detail?: Pair;
  /** The same facts as a sentence that says whose list this is, for anywhere a line stands on its own. */
  parent: Pair;
  /** "air" only where the company has said so itself. */
  route?: "air";
  /** Other words a buyer types, separated by commas. They lead here; they are never shown as stock. */
  words: string;
}

/** The Tokyo parent's published export lines. Kinds of food, not Guam stock. */
export const LINES: Line[] = [
  {
    id: "fish",
    group: "food",
    name: { en: "Fresh fish & seafood", ja: "生鮮魚介類" },
    short: { en: "Fresh fish", ja: "鮮魚" },
    parent: {
      en: "Our Tokyo parent exports it. In the Tsukiji Market days, some fish flew out the day it was bought.",
      ja: "東京の親会社の輸出品目です。築地市場が開場していた頃は、朝に仕入れた魚を当日の航空便でお送りすることもありました。",
    },
    route: "air",
    words:
      "sashimi, sushi, shellfish, tuna, maguro, salmon, hamachi, yellowtail, uni, sea urchin, ikura, salmon roe, scallop, hotate, shrimp, prawn, ebi, crab, squid, octopus, eel, unagi, snapper, tai, mackerel, saba, oyster, clam, sea bass, halibut, 魚, さかな, 刺身, さしみ, 寿司, すし, 貝, まぐろ, 鮪, サーモン, 鮭, はまち, ぶり, うに, 雲丹, いくら, ほたて, 帆立, えび, 海老, 蟹, かに, いか, 烏賊, たこ, うなぎ, 鰻, 鯛, さば, 鯖, 牡蠣, 魚介",
  },
  {
    id: "produce",
    group: "food",
    name: { en: "Fresh vegetables & fruits", ja: "生鮮野菜・果物" },
    short: { en: "Vegetables", ja: "生鮮野菜" },
    parent: {
      en: "Our Tokyo parent first exported them to Guam in June 1972. Ask Harmon what it can supply.",
      ja: "東京の親会社が、1972年6月にグアム向けの輸出を始めた品目です。現在のお取り扱いについては、お問い合わせください。",
    },
    words:
      "produce, daikon, negi, green onion, scallion, leek, kabocha, pumpkin, shiso, cabbage, cucumber, eggplant, mushroom, enoki, shimeji, burdock, gobo, lotus root, renkon, yuzu, apple, melon, strawberry, 野菜, やさい, 果物, くだもの, フルーツ, 大根, だいこん, ねぎ, 葱, 玉ねぎ, たまねぎ, しそ, 大葉, かぼちゃ, きのこ, えのき, しめじ, ごぼう, れんこん, 柚子, ゆず, りんご, いちご, 白菜, キャベツ, きゅうり, なす",
  },
  {
    id: "rice",
    group: "food",
    name: { en: "Rice & grains", ja: "米穀類" },
    short: { en: "Rice", ja: "米" },
    parent: {
      en: "Our Tokyo parent exports rice and grains. Ask Harmon what it can supply.",
      ja: "東京の親会社は、米穀類を輸出しております。グアムでのお取り扱いについては、お問い合わせください。",
    },
    words: "sushi rice, sticky rice, mochi rice, brown rice, short grain rice, barley, gohan, kome, お米, こめ, ごはん, ご飯, もち米, 玄米, 雑穀, 麦",
  },
  {
    id: "soy",
    group: "food",
    name: { en: "Soy sauce & miso", ja: "醤油・味噌" },
    short: { en: "Soy sauce, miso", ja: "醤油・味噌" },
    parent: {
      en: "Our Tokyo parent exports soy sauce and miso. Ask Harmon what it can supply.",
      ja: "東京の親会社は、醤油・味噌を輸出しております。グアムでのお取り扱いについては、お問い合わせください。",
    },
    words: "soy sauce, shoyu, tamari, miso, miso paste, red miso, white miso, 醤油, しょうゆ, しょう油, 正油, たまり, 味噌, みそ, 赤味噌, 白味噌",
  },
  {
    id: "noodles",
    group: "food",
    name: { en: "Noodles", ja: "麺類" },
    short: { en: "Noodles", ja: "麺類" },
    detail: { en: "Udon, soba, ramen and pasta, shelf-stable or frozen.", ja: "うどん・そば・ラーメン・パスタ。常温品と冷凍品。" },
    parent: {
      en: "Our Tokyo parent exports udon, soba, ramen and pasta. Ask Harmon what it can supply.",
      ja: "東京の親会社は、うどん・そば・ラーメン・パスタを輸出しております。グアムでのお取り扱いについては、お問い合わせください。",
    },
    words:
      "udon, soba, ramen, pasta, spaghetti, frozen udon, frozen noodles, frozen ramen, somen, yakisoba, buckwheat noodles, めん, 麺, うどん, そば, 蕎麦, ラーメン, 拉麺, パスタ, スパゲッティ, そうめん, 焼きそば, やきそば, 冷凍麺, 冷凍うどん, 冷凍ラーメン, 冷凍そば",
  },
  {
    id: "tofu",
    group: "food",
    name: { en: "Tofu & soybean products", ja: "大豆加工品" },
    short: { en: "Tofu", ja: "豆腐" },
    detail: { en: "Tofu, long-life tofu and dried soybean products.", ja: "豆腐、長期保存豆腐、大豆乾燥品。" },
    parent: {
      en: "Our Tokyo parent exports tofu, long-life tofu and dried soybean products. Ask Harmon what it can supply.",
      ja: "東京の親会社は、豆腐・長期保存豆腐・大豆乾燥品を輸出しております。グアムでのお取り扱いについては、お問い合わせください。",
    },
    words: "soybeans, soy beans, silken tofu, firm tofu, natto, aburaage, fried tofu, koya tofu, long life tofu, yuba, soymilk, とうふ, 大豆, 納豆, なっとう, 油揚げ, あぶらあげ, 厚揚げ, 高野豆腐, 湯葉, 豆乳",
  },
  {
    id: "seaweed",
    group: "food",
    name: { en: "Seaweed & dried foods", ja: "海藻・乾物類" },
    short: { en: "Seaweed, dried foods", ja: "海藻・乾物" },
    detail: { en: "Kombu, katsuobushi and wakame, for foodservice and retail.", ja: "昆布・鰹節・わかめなど。業務用・小売用。" },
    parent: {
      en: "Our Tokyo parent exports kombu, katsuobushi and wakame. Ask Harmon what it can supply.",
      ja: "東京の親会社は、昆布・鰹節・わかめなどを輸出しております。グアムでのお取り扱いについては、お問い合わせください。",
    },
    words:
      "kombu, konbu, kelp, katsuobushi, bonito flakes, dried bonito, wakame, nori, hijiki, dried shiitake, shiitake, dashi, sesame, 昆布, こんぶ, 鰹節, かつお節, かつおぶし, 削り節, わかめ, 若布, 海苔, のり, ひじき, 椎茸, しいたけ, 干し椎茸, だし, 出汁, 乾物, ごま, 胡麻",
  },
  {
    id: "frozen-foods",
    group: "food",
    name: { en: "Frozen foods", ja: "冷凍加工品" },
    short: { en: "Frozen foods", ja: "冷凍食品" },
    detail: { en: "For foodservice and retail.", ja: "業務用・家庭用の冷凍食品。" },
    parent: {
      en: "Our Tokyo parent exports frozen foods for foodservice and retail. Ask Harmon what it can supply.",
      ja: "東京の親会社は、業務用・家庭用の冷凍食品を輸出しております。グアムでのお取り扱いについては、お問い合わせください。",
    },
    words:
      "gyoza, dumplings, potstickers, edamame, frozen tempura, shrimp tempura, tempura, croquette, korokke, takoyaki, karaage, shumai, fish cake, kamaboko, chikuwa, ギョーザ, 冷凍, れいとう, 餃子, ぎょうざ, 枝豆, えだまめ, 天ぷら, てんぷら, 天麩羅, コロッケ, たこ焼き, たこやき, 唐揚げ, からあげ, 焼売, しゅうまい",
  },
  {
    id: "frozen-fish",
    group: "food",
    name: { en: "Frozen fish & seafood", ja: "冷凍魚類" },
    short: { en: "Frozen fish", ja: "冷凍魚" },
    detail: { en: "Fillets and portions. Our Tokyo parent cuts them to the size asked for.", ja: "フィレや切り身。東京の親会社がご希望のサイズに対応しております。" },
    parent: {
      en: "Our Tokyo parent exports fillets and portions, and cuts them to the size asked for. Ask Harmon what it can supply.",
      ja: "東京の親会社は、冷凍魚のフィレや切り身を、ご希望のサイズに合わせて輸出しております。グアムでのお取り扱いについては、お問い合わせください。",
    },
    words:
      "fillet, filet, portion, salmon, tuna, shrimp, prawn, ebi, scallop, hotate, crab, squid, octopus, eel, unagi, mackerel, saba, black cod, gindara, sea bass, halibut, フィレ, 切り身, 切身, 魚, さかな, サーモン, 鮭, まぐろ, 鮪, えび, 海老, ほたて, 帆立, 蟹, かに, いか, 烏賊, たこ, うなぎ, 鰻, 蒲焼, かばやき, さば, 鯖, 銀だら",
  },
  {
    id: "seasonings",
    group: "food",
    name: { en: "Seasonings", ja: "調味料類" },
    short: { en: "Seasonings", ja: "調味料" },
    detail: { en: "Japanese, Korean, Chinese and Western.", ja: "和食用から、韓国・中国・西洋料理用まで。" },
    parent: {
      en: "Our Tokyo parent exports Japanese, Korean, Chinese and Western seasonings. Ask Harmon what it can supply.",
      ja: "東京の親会社は、和食用から韓国・中国・西洋料理用までの調味料を輸出しております。グアムでのお取り扱いについては、お問い合わせください。",
    },
    words:
      "sauce, mirin, ponzu, panko, breadcrumbs, tempura, tempura flour, tempura batter, tempura mix, rice vinegar, vinegar, wasabi, curry, curry roux, teriyaki sauce, tonkatsu sauce, noodle broth, tsuyu, mentsuyu, mayonnaise, mayo, kewpie, sesame oil, oil, spice, salt, sugar, furikake, shichimi, togarashi, gochujang, korean, chinese, western, みりん, 味醂, ポン酢, ぽんず, パン粉, 天ぷら粉, 酢, 米酢, わさび, 山葵, カレー, カレールー, つゆ, めんつゆ, マヨネーズ, ごま油, 油, 塩, 砂糖, ふりかけ, 七味, 香辛料, ソース, たれ, 韓国, 中華, 洋食",
  },
  {
    id: "drinks",
    group: "food",
    name: { en: "Drinks & tea", ja: "飲料" },
    short: { en: "Drinks & tea", ja: "飲料" },
    detail: { en: "Coffee, tea and soft drinks: liquid, powder or tea bags.", ja: "コーヒー・お茶・清涼飲料。液体、粉末、ティーバッグ。" },
    parent: {
      en: "Our Tokyo parent exports coffee, tea and soft drinks. Ask Harmon what it can supply.",
      ja: "東京の親会社は、コーヒー・お茶・清涼飲料を輸出しております。グアムでのお取り扱いについては、お問い合わせください。",
    },
    words:
      "tea, green tea, matcha, sencha, hojicha, genmaicha, barley tea, oolong tea, black tea, tea bags, coffee, juice, soda, soft drinks, ramune, ドリンク, お茶, 茶, 緑茶, 抹茶, 煎茶, ほうじ茶, 玄米茶, 麦茶, ウーロン茶, 紅茶, コーヒー, 珈琲, ジュース, 清涼飲料, ソフトドリンク, ラムネ",
  },
  {
    id: "snacks",
    group: "food",
    name: { en: "Snacks & cakes", ja: "お菓子" },
    short: { en: "Snacks & cakes", ja: "お菓子" },
    parent: {
      en: "Our Tokyo parent exports snacks and cakes. Ask Harmon what it can supply.",
      ja: "東京の親会社は、お菓子を輸出しております。グアムでのお取り扱いについては、お問い合わせください。",
    },
    words:
      "sweets, dessert, candy, chocolate, cookies, mochi, daifuku, dorayaki, senbei, rice crackers, rice cake, 菓子, スイーツ, デザート, ケーキ, 和菓子, 洋菓子, もち, 餅, 大福, どら焼き, せんべい, 煎餅, チョコレート, あめ, クッキー",
  },
  {
    id: "kitchen",
    group: "goods",
    name: { en: "Kitchen equipment & utensils", ja: "厨房機器・キッチン備品" },
    short: { en: "Kitchen equipment", ja: "厨房機器" },
    parent: {
      en: "Our Tokyo parent exports kitchen equipment and utensils. Ask Harmon what it can supply.",
      ja: "東京の親会社は、厨房機器・キッチン備品を輸出しております。グアムでのお取り扱いについては、お問い合わせください。",
    },
    words:
      "knife, knives, chopsticks, pot, pan, ladle, tongs, cutting board, rice cooker, whisk, strainer, fixtures, cookware, tools, 什器, 調理器具, 包丁, ほうちょう, 箸, はし, 割り箸, 割箸, わりばし, 鍋, なべ, フライパン, まな板, おたま, 炊飯器, ざる, 厨房, 備品",
  },
  {
    id: "foodpack",
    group: "goods",
    name: { en: "Plastic food containers", ja: "プラスチック容器" },
    short: { en: "Food containers", ja: "食品容器" },
    parent: {
      en: "Our Tokyo parent exports plastic food containers. Ask Harmon what it can supply.",
      ja: "東京の親会社は、プラスチック製の食品容器を輸出しております。グアムでのお取り扱いについては、お問い合わせください。",
    },
    words:
      "to go containers, to go box, togo, takeout containers, take out boxes, bento box, bento containers, bento, food pack, packaging, tray, lid, 容器, 弁当容器, 弁当箱, 弁当, べんとう, パック, トレー, トレイ, ふた, 持ち帰り容器, テイクアウト容器, テイクアウト",
  },
  {
    id: "daily",
    group: "goods",
    name: { en: "Daily goods", ja: "日用雑貨" },
    short: { en: "Daily goods", ja: "日用雑貨" },
    parent: {
      en: "Our Tokyo parent exports daily goods. Ask Harmon what it can supply.",
      ja: "東京の親会社は、日用雑貨を輸出しております。グアムでのお取り扱いについては、お問い合わせください。",
    },
    words: "household goods, sundries, soap, detergent, toothbrush, tissue, 生活用品, 日用品, 雑貨, 石けん, せっけん, 洗剤, 歯ブラシ, ティッシュ",
  },
  {
    id: "hotel",
    group: "goods",
    name: { en: "Hotel room supplies", ja: "業務用客室備品" },
    short: { en: "Hotel room supplies", ja: "客室備品" },
    parent: {
      en: "Our Tokyo parent exports hotel room supplies. Ask Harmon what it can supply.",
      ja: "東京の親会社は、業務用の客室備品を輸出しております。グアムでのお取り扱いについては、お問い合わせください。",
    },
    words: "amenities, amenity, toiletries, slippers, towels, shampoo, アメニティ, ホテル, スリッパ, タオル, シャンプー, 歯ブラシ, toothbrush",
  },
  {
    id: "seasonal",
    group: "goods",
    name: { en: "Seasonal goods", ja: "季節用品" },
    short: { en: "Seasonal goods", ja: "季節用品" },
    parent: {
      en: "Our Tokyo parent exports seasonal goods. Ask Harmon what it can supply.",
      ja: "東京の親会社は、季節用品を輸出しております。グアムでのお取り扱いについては、お問い合わせください。",
    },
    words: "holiday, new year, decorations, 行事, 正月, 飾り",
  },
];

export const line = (id: GoodsId) => LINES.find((entry) => entry.id === id)!;
