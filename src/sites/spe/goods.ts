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
  /** Other words a buyer types, separated by commas. They lead here; they are never shown as stock. */
  words: string;
  /** Words that fit no published line exactly. The page says they could come under this one. */
  maybe?: string;
  /** Words printed on the card that describe the line and name nothing by themselves. */
  attrs?: string;
  /** What its drawing shows. Someone who rules one of these out isn't shown the drawing. */
  drawn: string;
}

/** The Tokyo parent's published export lines. Kinds of food, not Guam stock. */
export const LINES: Line[] = [
  {
    id: "fish",
    group: "food",
    name: { en: "Fresh fish & seafood", ja: "生鮮魚介類" },
    short: { en: "Fresh fish", ja: "鮮魚" },
    parent: {
      en: "Our Tokyo parent exports fish. In Tsukiji Market days, some flew out the day it was bought. Ask Harmon what it can supply.",
      ja: "東京の親会社が|輸出している|品目です。|築地市場が|営業していた頃は、|朝仕入れた魚を|その日のうちに|空輸することも|ありました。|グアムでの|取り扱いは、|当社に|お問い合わせください。",
    },
    words:
      "kaibashira, 貝柱, yellowfin, yellowfin tuna, bigeye tuna, bluefin tuna, albacore, kihada, きはだまぐろ, キハダマグロ, キハダ, メバチマグロ, クロマグロ, ビンチョウマグロ, fish, sardine, sashimi, shellfish, tuna, maguro, salmon, hamachi, yellowtail, uni, sea urchin, ikura, salmon roe, scallop, hotate, shrimp, prawn, ebi, crab, squid, octopus, eel, unagi, snapper, tai, mackerel, saba, oyster, clam, sea bass, halibut, 魚, さかな, 刺身, さしみ, 貝, まぐろ, 鮪, サーモン, 鮭, はまち, ぶり, うに, 雲丹, いくら, ほたて, 帆立, えび, 海老, 蟹, かに, いか, 烏賊, たこ, うなぎ, 鰻, 鯛, さば, 鯖, 牡蠣, 魚介, ahi, ahi tuna, toro, katsuo, aji, sanma, hirame, kanpachi, trout, lobster, seafood, ama ebi, tobiko, masago, fish roe, 鮮魚, かつお, 鰹, あじ, 鯵, さんま, 秋刀魚, ひらめ, 平目, かんぱち, あさり, はまぐり, しじみ, 甘えび, 甘海老, とびこ, トロ, 海鮮, シーフード, 刺身用サーモン, 刺身用まぐろ, まぐろ刺身, サーモン刺身, 鮮魚刺身, 本マグロ, 本まぐろ, 本鮪, 寿司ネタ, すしネタ, mahi mahi, 車海老, 車えび, 伊勢海老, さけ, しゃけ, 真鯛, まだい, madai, たい, kani, zuwaigani, ずわいがに, ズワイガニ, snow crab, king crab, tarabagani, タラバガニ, 塩サバ, 塩さば, 塩鯖, buri, sawara, さわら, 鰆, iwashi, いわし, 鰯, ika, tako, amaebi, crabs, asari, hamaguri, 鮮魚類, たら, 鱈, tara, かき, kaki, 生がき, 生牡蠣, raw oysters",
    maybe: "sushi, 寿司, すし, 鮨",
    attrs: "fresh, 生鮮, 生",
    drawn: "fish, snapper, tai, madai, 魚, 鯛, 真鯛",
  },
  {
    id: "produce",
    group: "food",
    name: { en: "Fresh vegetables & fruits", ja: "生鮮野菜・果物" },
    short: { en: "Vegetables", ja: "生鮮野菜" },
    parent: {
      en: "Our Tokyo parent began exporting fresh vegetables to Guam in June 1972. Ask Harmon what it can supply.",
      ja: "東京の親会社は、|1972年6月に|生鮮野菜の|グアム向け輸出を|始めました。|現在の|取り扱いは、|当社に|お問い合わせください。",
    },
    words:
      "bell pepper, green pepper, mustard greens, takenoko, bamboo shoots, bamboo shoot, たけのこ, 筍, 竹の子, produce, daikon, negi, green onion, scallion, leek, kabocha, kabocha squash, squash, pumpkin, shiso, cabbage, cucumber, eggplant, mushroom, shiitake, しいたけ, enoki, shimeji, burdock, gobo, lotus root, renkon, yuzu, apple, melon, strawberry, 野菜, やさい, 果物, くだもの, フルーツ, 大根, だいこん, ねぎ, 葱, 玉ねぎ, たまねぎ, しそ, 大葉, かぼちゃ, きのこ, えのき, しめじ, ごぼう, れんこん, 柚子, ゆず, りんご, いちご, 白菜, キャベツ, きゅうり, なす, fresh vegetables, vegetables, fruit, ginger, garlic, onion, nagaimo, yamaimo, mizuna, mitsuba, nira, bean sprouts, tomato, potato, sweet potato, taro, carrot, lettuce, spinach, napa cabbage, shishito, maitake, king oyster mushroom, eryngii, fresh shiitake, mikan, mandarin, nashi, pear, peach, persimmon, grape, watermelon, avocado, lemon, lime, orange, banana, broccoli, asparagus, radish, 生姜, しょうが, にんにく, ニンニク, 長ねぎ, 青ねぎ, 長芋, 山芋, 大和芋, みょうが, 三つ葉, 水菜, 小松菜, ほうれん草, 春菊, にら, もやし, トマト, じゃがいも, さつまいも, 里芋, にんじん, 人参, レタス, ピーマン, ししとう, ブロッコリー, 舞茸, まいたけ, エリンギ, 生しいたけ, 青果, みかん, 梨, 桃, 柿, ぶどう, メロン, すいか, 西瓜, レモン, アボカド, バナナ, オレンジ, corn, とうもろこし, peas, 国産野菜, 青梗菜, チンゲン菜, bok choy, すだち, sudachi, かぼす, kabosu, tamanegi, ninjin, hakusai, shoga, ninniku, satsumaimo, jagaimo, okra, オクラ, もも, かき, ringo, ichigo, kyuri, nasu, kinoko, yasai, kudamono, kaki, ooba, oba, moyashi, 椎茸",
    attrs: "fresh, 生鮮, 生",
    drawn: "daikon, kabocha, pumpkin, squash, negi, leek, green onion, scallion, 大根, かぼちゃ, ねぎ, 葱, 長ねぎ, 青ねぎ",
  },
  {
    id: "rice",
    group: "food",
    name: { en: "Rice & grains", ja: "米穀類" },
    short: { en: "Rice", ja: "米" },
    parent: {
      en: "Our Tokyo parent exports rice and grains. Ask Harmon what it can supply.",
      ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いは、|当社に|お問い合わせください。",
    },
    words:
      "sushi rice, sticky rice, mochi rice, brown rice, short grain rice, barley, gohan, kome, お米, こめ, ごはん, ご飯, もち米, 玄米, 雑穀, 麦, koshihikari, white rice, glutinous rice, multigrain, 白米, 精米, 無洗米, 新米, 寿司米, すし米, 業務用米, 雑穀米, 押し麦, 大麦, コシヒカリ, タイ米, ジャスミンライス, jasmine rice, okome, おこめ, calrose, カルローズ, genmai, mochigome, もちごめ, haigamai, short grain, medium grain rice, ライス",
    maybe:
      "flour, wheat flour, bread flour, cake flour, rice flour, 小麦粉, こむぎこ, 薄力粉, 強力粉, 米粉, 上新粉, もち粉, 粉, 白玉粉, mochiko, cake mix, pancake mix, ホットケーキミックス",
    drawn: "rice, gohan, 米, お米, ごはん, ご飯, 茶碗",
  },
  {
    id: "soy",
    group: "food",
    name: { en: "Soy sauce & miso", ja: "醤油・味噌" },
    short: { en: "Soy sauce, miso", ja: "醤油・味噌" },
    parent: {
      en: "Our Tokyo parent exports soy sauce and miso. Ask Harmon what it can supply.",
      ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いは、|当社に|お問い合わせください。",
    },
    words:
      "shoyu sauce, shouyu sauce, soy sauce, shoyu, tamari, miso, miso paste, red miso, white miso, 醤油, しょうゆ, しょう油, 正油, たまり, 味噌, みそ, 赤味噌, 白味噌, light soy sauce, dark soy sauce, saikyo miso, hatcho miso, 薄口醤油, うすくち醤油, 濃口醤油, 刺身醤油, 西京味噌, 八丁味噌, 合わせ味噌, soya sauce, syouyu, shouyu, 白みそ, 赤みそ, 白醤油, 白しょうゆ, 甘口醤油, shiro miso, shiromiso, aka miso, akamiso, awase miso, 合わせみそ, 麦味噌, 麦みそ, 米味噌, 米みそ, 丸大豆醤油, だし醤油, 昆布醤油, 有機醤油, 田舎味噌, 味噌ペースト, koikuchi, usukuchi, 濃口しょうゆ, 薄口しょうゆ, お醤油, お味噌",
    maybe:
      "miso soup, instant miso soup, 味噌汁, みそ汁, みそしる",
    drawn: "soy sauce, shoyu, miso, 醤油, 味噌",
  },
  {
    id: "noodles",
    group: "food",
    name: { en: "Noodles", ja: "麺類" },
    short: { en: "Noodles", ja: "麺類" },
    detail: { en: "Udon, soba, ramen and pasta, shelf-stable or frozen.", ja: "うどん・|そば・|ラーメン・|パスタ。|常温品と冷凍品。" },
    parent: {
      en: "Our Tokyo parent exports udon, soba, ramen and pasta. Ask Harmon what it can supply.",
      ja: "うどん・|そば・|ラーメン・|パスタ。|東京の親会社が|輸出している|品目です。|グアムでの|取り扱いは、|当社に|お問い合わせください。",
    },
    words:
      "udon, soba, ramen, pasta, spaghetti, frozen udon, frozen noodles, frozen ramen, somen, yakisoba, buckwheat noodles, めん, 麺, うどん, そば, 蕎麦, ラーメン, 拉麺, パスタ, スパゲッティ, そうめん, 焼きそば, やきそば, 冷凍麺, 冷凍うどん, 冷凍ラーメン, 冷凍そば, hiyamugi, macaroni, chinese noodles, instant noodles, instant ramen, cup noodles, rice noodles, ひやむぎ, 中華麺, 生麺, 乾麺, インスタントラーメン, カップ麺, 即席麺, マカロニ, スパゲティ, ビーフン, egg noodles, fresh noodles, ramen noodles, dried noodles, frozen soba, frozen pasta, frozen somen, 生ラーメン, 生うどん, 生そば, 讃岐うどん, 冷やし中華, 冷麺, soumen, chukamen, menrui, 麺類, らーめん, 中華そば, 日本そば, 味噌煮込みうどん, 味噌ラーメン, 醤油ラーメン, 塩ラーメン, とんこつラーメン, 豚骨ラーメン, つけ麺, 稲庭うどん, 天ぷらそば, 天ぷらうどん, 茶そば, 十割そば, 二八そば, とんこつ, きつねうどん, たぬきうどん, 月見うどん, カレーうどん, 鍋焼きうどん, 焼きうどん, 焼うどん, かけうどん, ざるうどん, ざるそば, かけそば, たぬきそば, きつねそば, ソース焼きそば, 冷凍パスタ",
    maybe:
      "shirataki, glass noodles, harusame, しらたき, 春雨, はるさめ",
    attrs: "shelf stable, frozen, 常温, 常温品, 冷凍, 冷凍品",
    drawn: "udon, soba, ramen, noodles, chopsticks, bowl, narutomaki, うどん, そば, 蕎麦, ラーメン, 麺, 箸, お箸, 丼, なると",
  },
  {
    id: "tofu",
    group: "food",
    name: { en: "Tofu & soybean products", ja: "大豆加工品" },
    short: { en: "Tofu", ja: "豆腐" },
    detail: { en: "Tofu, long-life tofu and dried soybean products.", ja: "豆腐・|長期保存できる|豆腐・|乾燥大豆製品。" },
    parent: {
      en: "Our Tokyo parent exports tofu, long-life tofu and dried soybean products. Ask Harmon what it can supply.",
      ja: "豆腐・|長期保存できる|豆腐・|乾燥大豆製品。|東京の親会社が|輸出している|品目です。|グアムでの|取り扱いは、|当社に|お問い合わせください。",
    },
    words:
      "soybeans, soy beans, silken tofu, firm tofu, natto, aburaage, fried tofu, koya tofu, inarizushi, いなり寿司, toufu, touhu, long life tofu, yuba, soymilk, とうふ, 大豆, 納豆, なっとう, 油揚げ, あぶらあげ, 厚揚げ, 高野豆腐, 湯葉, 豆乳, tofu, soybean, black soybeans, 黒豆, atsuage, inari, kinako, okara, 豆腐, 絹豆腐, 絹ごし豆腐, 木綿豆腐, 焼き豆腐, いなり, 稲荷, いなり揚げ, がんもどき, おから, きな粉, きなこ, とうにゅう, abura age, kinu tofu, momen tofu, nattou, soy milk, tonyu, dried tofu, soy products, 乾燥大豆",
    maybe:
      "konnyaku, konjac, sesame tofu, ごま豆腐, 胡麻豆腐, こんにゃく, 蒟蒻",
    attrs: "dried, long life, 乾燥, 長期保存",
    drawn: "tofu, soybean, edamame, negi, green onion, plate, 豆腐, 大豆, 枝豆, ねぎ, 皿, お皿",
  },
  {
    id: "seaweed",
    group: "food",
    name: { en: "Seaweed & dried foods", ja: "海藻・乾物類" },
    short: { en: "Seaweed, dried foods", ja: "海藻・乾物" },
    detail: { en: "Kombu, katsuobushi and wakame, for foodservice and retail.", ja: "昆布・鰹節・|わかめなど。|業務用・小売用。" },
    parent: {
      en: "Our Tokyo parent exports kombu, katsuobushi and wakame. Ask Harmon what it can supply.",
      ja: "昆布・|鰹節・|わかめなど。|東京の親会社が|輸出している|品目です。|グアムでの|取り扱いは、|当社に|お問い合わせください。",
    },
    words:
      "noori, sea vegetables, kombu, konbu, kelp, katsuobushi, bonito flakes, dried bonito, wakame, nori, hijiki, dried shiitake, shiitake, dashi, sesame, 昆布, こんぶ, 鰹節, かつお節, かつおぶし, 削り節, わかめ, 若布, 海苔, のり, ひじき, 椎茸, しいたけ, 干し椎茸, だし, 出汁, 乾物, ごま, 胡麻, seaweed, bonito, katsuo, niboshi, dried sardines, dried shrimp, aonori, kanpyo, kanten, agar, wood ear, kikurage, sesame seeds, sushi nori, 花かつお, 花鰹, かつお, 鰹, 削りぶし, 煮干し, にぼし, 桜えび, 青のり, あおさ, 焼き海苔, 焼きのり, 寿司海苔, 味付け海苔, 刻み海苔, もずく, めかぶ, とろろ昆布, だし昆布, 日高昆布, 利尻昆布, 羅臼昆布, 真昆布, 昆布茶, かんぴょう, 切り干し大根, きくらげ, 寒天, 白ごま, 黒ごま, いりごま, 海藻, dried shiitake mushrooms, dried mushrooms, だしパック, black sesame, white sesame, 塩昆布, 韓国のり, 韓国海苔, korean seaweed, kezuribushi, goma, hoshi shiitake, 小魚, dried fish, かつお昆布",
    maybe:
      "azuki, adzuki, red beans, umeboshi, pickled plum, pickles, pickled daikon, pickled vegetables, tsukemono, 小豆, あずき, 梅干し, 梅干, うめぼし, 漬物, 漬け物, つけもの, takuan, たくあん, しば漬け, 福神漬け, 浅漬け, 南高梅",
    attrs: "dried, foodservice, food service, retail, 業務用, 小売用, 小売り用, 小売, 乾燥",
    drawn: "kombu, konbu, kelp, seaweed, katsuobushi, bonito flakes, bonito, bowl, 昆布, 鰹節, かつお節, 削り節, 海藻",
  },
  {
    id: "frozen-foods",
    group: "food",
    name: { en: "Frozen foods", ja: "冷凍加工品" },
    short: { en: "Frozen foods", ja: "冷凍食品" },
    detail: { en: "For foodservice and retail.", ja: "業務用・|小売用。" },
    parent: {
      en: "Our Tokyo parent exports frozen foods for foodservice and retail. Ask Harmon what it can supply.",
      ja: "業務用・|小売用の|冷凍食品。|東京の親会社が|輸出している|品目です。|グアムでの|取り扱いは、|当社に|お問い合わせください。",
    },
    words:
      "gyoza, dumplings, potstickers, edamame, frozen tempura, shrimp tempura, tempura, croquette, korokke, takoyaki, karaage, shumai, fish cake, kamaboko, chikuwa, ギョーザ, 餃子, ぎょうざ, 枝豆, えだまめ, 天ぷら, てんぷら, 天麩羅, コロッケ, たこ焼き, たこやき, 唐揚げ, からあげ, 焼売, しゅうまい, frozen vegetables, spring rolls, harumaki, tonkatsu, ebi fry, fried shrimp, okonomiyaki, yakitori, nikuman, crab stick, kanikama, narutomaki, french fries, 冷凍野菜, 春巻き, 春巻, とんかつ, トンカツ, エビフライ, 海老フライ, お好み焼き, 焼き鳥, やきとり, 肉まん, かまぼこ, 蒲鉾, ちくわ, 竹輪, さつま揚げ, はんぺん, カニカマ, かに風味かまぼこ, なると, フライドポテト, ハンバーグ, シュウマイ, fried chicken, フライドチキン, tempura shrimp, frozen tempura shrimp, frozen fried shrimp, 冷凍餃子, 冷凍コロッケ, 冷凍枝豆, 冷凍たこ焼き, 豚カツ, chicken nuggets, chicken karaage, 鶏の唐揚げ, 焼鳥, gyouza, syumai, shuumai, siu mai, tenpura, 冷凍天ぷら, 冷凍唐揚げ, フライ, かきフライ, 牡蠣フライ",
    maybe:
      "gyoza wrappers, dumpling wrappers, ice cream, 餃子の皮, アイスクリーム, アイス, mochi ice cream, matcha ice cream, onigiri, rice balls, おにぎり, おむすび, 焼きおにぎり",
    attrs: "frozen, foodservice, food service, retail, 冷凍, 業務用, 小売用, 小売り用, 小売",
    drawn: "gyoza, dumplings, potstickers, tray, 餃子, 冷凍餃子, トレー",
  },
  {
    id: "frozen-fish",
    group: "food",
    name: { en: "Frozen fish & seafood", ja: "冷凍魚介類" },
    short: { en: "Frozen fish", ja: "冷凍魚介" },
    detail: { en: "For frozen fish, our Tokyo parent can arrange fillets and portions in the size you request.", ja: "東京の親会社では、|冷凍魚の|フィレや切り身を|ご希望のサイズで|手配できます。" },
    parent: {
      en: "For frozen fish, our Tokyo parent can arrange fillets and portions in the size you request. Ask Harmon what it can supply.",
      ja: "東京の親会社では、|冷凍魚の|フィレや切り身を|ご希望のサイズで|手配できます。|グアムでの|取り扱いは、|当社に|お問い合わせください。",
    },
    words:
      "kaibashira, 貝柱, yellowfin, yellowfin tuna, bigeye tuna, bluefin tuna, albacore, kihada, きはだまぐろ, キハダマグロ, キハダ, メバチマグロ, クロマグロ, ビンチョウマグロ, fish, fillet, filet, portion, maguro, yellowtail, hamachi, はまち, snapper, tai, madai, 鯛, まだい, たい, salmon, tuna, shrimp, prawn, ebi, scallop, hotate, crab, squid, octopus, eel, unagi, mackerel, saba, black cod, gindara, sea bass, halibut, フィレ, 切り身, 切身, 魚, さかな, サーモン, 鮭, まぐろ, 鮪, えび, 海老, ほたて, 帆立, 蟹, かに, いか, 烏賊, たこ, うなぎ, 鰻, 蒲焼, かばやき, さば, 鯖, 銀だら, ahi, frozen shrimp, frozen tuna, anago, conger eel, shishamo, mentaiko, tarako, tobiko, masago, ikura, sanma, aji, seafood, cod, trout, lobster, fish roe, 冷凍えび, 冷凍エビ, 冷凍まぐろ, 穴子, あなご, ししゃも, 明太子, めんたいこ, たらこ, とびこ, いくら, さんま, 秋刀魚, あじ, 鯵, ほっけ, シーフード, 冷凍イカ, 寿司ネタ, すしネタ, mahi mahi, さけ, しゃけ, 真鯛, kani, zuwaigani, ずわいがに, ズワイガニ, snow crab, king crab, tarabagani, タラバガニ, 塩サバ, 塩さば, 塩鯖, kabayaki, unagi kabayaki, うなぎ蒲焼, 鰻の蒲焼, うなぎの蒲焼き, 蒲焼き, ika, tako, buri, ぶり, 西京漬け, oyster, 牡蠣, かき, kaki",
    attrs: "frozen, 冷凍, cut, カット",
    drawn: "fish, salmon, fillet, portion, 魚, 鮭, サーモン, 切り身",
  },
  {
    id: "seasonings",
    group: "food",
    name: { en: "Seasonings", ja: "調味料類" },
    short: { en: "Seasonings", ja: "調味料" },
    detail: { en: "Japanese, Korean, Chinese and Western.", ja: "和食・|韓国料理・|中華料理・|西洋料理用。" },
    parent: {
      en: "Our Tokyo parent exports Japanese, Korean, Chinese and Western seasonings. Ask Harmon what it can supply.",
      ja: "和食・|韓国料理・|中華料理・|西洋料理用の|調味料。|東京の親会社が|輸出している|品目です。|グアムでの|取り扱いは、|当社に|お問い合わせください。",
    },
    words:
      "sauce, mirin, ponzu, panko, breadcrumbs, tempura, tempura flour, tempura batter, tempura mix, rice vinegar, vinegar, wasabi, curry, curry roux, teriyaki sauce, tonkatsu sauce, noodle broth, tsuyu, mentsuyu, mayonnaise, mayo, sesame oil, oil, spice, salt, sugar, furikake, shichimi, togarashi, gochujang, みりん, 味醂, ポン酢, ぽんず, パン粉, 天ぷら粉, 酢, 米酢, わさび, 山葵, カレー, カレールー, つゆ, めんつゆ, マヨネーズ, ごま油, 油, 塩, 砂糖, ふりかけ, 七味, 香辛料, ソース, たれ, dashi, dashi powder, dashi stock, white dashi, cooking sake, sushi vinegar, soy vinegar, rayu, chili oil, oyster sauce, sweet and sour sauce, yakiniku sauce, okonomi sauce, worcestershire sauce, sukiyaki sauce, ketchup, dressing, sesame dressing, mustard, karashi, sansho, pepper, yuzu kosho, curry powder, msg, soup base, ramen soup, ramen broth, soup stock, cooking oil, vegetable oil, frying oil, canola oil, tenkasu, tempura sauce, doubanjiang, rice seasoning, 調味料, だし, 出汁, 白だし, しろだし, しらだし, shirodashi, shiro dashi, shiradashi, 和風だし, 昆布だし, かつおだし, 味噌だれ, わさびマヨネーズ, わさびマヨ, 醤油だれ, うどんつゆ, そばつゆ, うどんスープ, 海老天ぷら, えび天ぷら, 顆粒だし, だしの素, 料理酒, 料理用酒, お酢, 寿司酢, すし酢, 胡麻油, ごまあぶら, ラー油, 食用油, サラダ油, 揚げ油, 天ぷら, てんぷら, 天麩羅, tenpura, 天つゆ, 天かす, 揚げ玉, 胡椒, こしょう, コショウ, 一味, 山椒, からし, 和からし, マスタード, 柚子胡椒, 薬味, 焼肉のたれ, 焼き肉のタレ, とんかつソース, お好み焼きソース, ウスターソース, オイスターソース, ケチャップ, トマトケチャップ, ドレッシング, ごまだれ, カレー粉, ラーメンスープ, スープ, コチュジャン, 豆板醤, トウバンジャン, 甜麺醤, 本みりん, ほんだし, hondashi, うま味調味料, スパイス, しお, 粗塩, 岩塩, 海塩, 食塩, 天然塩, ごま塩, さとう, しちみ, unagi sauce, eel sauce, うなぎのたれ, ポン酢醤油, だしパック, fish sauce, black pepper, rice wine vinegar, シーズニング, 鶏ガラスープ, 鶏ガラ, chicken stock, chicken broth, 天ぷら油, お好み焼き粉, たこ焼き粉, 唐揚げ粉, から揚げ粉, 焼き鳥のたれ, 焼鳥のたれ, yakitori sauce, yakitori tare, tare, komezu, goma abura, mirin seasoning, からしチューブ",
    maybe:
      "ajinomoto, 味の素, あじのもと, kimchee, kimuchi, starch, potato starch, cornstarch, katakuriko, umeboshi, pickled plum, pickles, pickled daikon, pickled vegetables, tsukemono, kimchi, pickled ginger, gari, beni shoga, ochazuke, 片栗粉, かたくりこ, でんぷん, 澱粉, コーンスターチ, 梅干し, 梅干, うめぼし, 漬物, 漬け物, つけもの, キムチ, ガリ, 紅生姜, 紅しょうが, お茶漬け, takuan, たくあん, しば漬け, 福神漬け, 浅漬け, 南高梅, sushi ginger",
    attrs: "korean, chinese, western, japanese, 和食, 和食用, 韓国, 韓国料理, 中国, 中華, 中華料理, 西洋料理, 洋食",
    drawn: "sauce, chili oil, rayu, gochujang, togarashi, pepper, 七味, 一味, ラー油, コチュジャン, ソース",
  },
  {
    id: "drinks",
    group: "food",
    name: { en: "Drinks & tea", ja: "飲料" },
    short: { en: "Drinks & tea", ja: "飲料" },
    detail: { en: "Coffee, tea and children’s drinks: liquid, powder or tea bags.", ja: "コーヒー・紅茶・|お子様向けの|飲料など。|液体・|粉末・|ティーバッグ。" },
    parent: {
      en: "Our Tokyo parent exports coffee, tea and children’s drinks. Ask Harmon what it can supply.",
      ja: "コーヒー・|紅茶・|お子様向けの|飲料など。|東京の親会社が|輸出している|品目です。|グアムでの|取り扱いは、|当社に|お問い合わせください。",
    },
    words:
      "coffee bean, コーヒー豆, root beer, ginger beer, ginger ale, ルートビア, ジンジャーエール, ジンジャービア, tea, green tea, matcha, sencha, hojicha, genmaicha, barley tea, oolong tea, black tea, tea bags, coffee, juice, soda, soft drinks, children's drinks, kids drinks, ramune, ドリンク, お茶, 茶, 緑茶, 抹茶, 煎茶, ほうじ茶, 玄米茶, 麦茶, ウーロン茶, 紅茶, コーヒー, 珈琲, ジュース, 清涼飲料, ソフトドリンク, ラムネ, iced tea, water, mineral water, sparkling water, cola, sports drink, energy drink, vegetable juice, beverages, coffee beans, 飲み物, 水, ミネラルウォーター, 炭酸水, 炭酸, コーラ, 柚子ジュース, ゆずジュース, りんごジュース, オレンジジュース, トマトジュース, スポーツドリンク, 野菜ジュース, 粉末茶, 粉末緑茶, 番茶, 烏龍茶, ティーバッグ, ティーパック, 紅茶ティーバッグ, まっちゃ, canned coffee, bottled tea, bottled water, juices, ocha, おちゃ, ryokucha, mugicha, koucha, kocha, houjicha, gyokuro, 玉露, りょくちゃ, むぎちゃ, ほうじちゃ, せんちゃ, げんまいちゃ, こうちゃ, ウーロンちゃ, drink, お水, tea bag",
    maybe: "non alcoholic beer, nonalcoholic beer, non alcohol beer, non alcoholic wine, ノンアルコールビール, ノンアルコール, ノンアルビール, ノンアル",
    attrs: "liquid, powder, 液体, 粉末",
    drawn: "tea, green tea, matcha, bottled tea, tea bag, cup, teacup, お茶, 茶, 緑茶, 抹茶, 湯呑, カップ",
  },
  {
    id: "snacks",
    group: "food",
    name: { en: "Snacks & cakes", ja: "お菓子" },
    short: { en: "Snacks & cakes", ja: "お菓子" },
    parent: {
      en: "Our Tokyo parent exports snacks and cakes. Ask Harmon what it can supply.",
      ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いは、|当社に|お問い合わせください。",
    },
    words:
      "sweets, dessert, candy, chocolate, pocky, ポッキー, cookies, mochi, daifuku, dorayaki, senbei, rice crackers, rice cake, 菓子, スイーツ, デザート, ケーキ, 和菓子, 洋菓子, もち, 餅, 大福, どら焼き, せんべい, 煎餅, チョコレート, あめ, クッキー, snack, cake, chips, potato chips, gummies, gum, jelly, pudding, castella, manju, yokan, wagashi, arare, okaki, taiyaki, biscuits, crackers, おかし, お菓子, スナック, スナック菓子, ポテトチップス, グミ, ガム, ゼリー, プリン, カステラ, まんじゅう, 饅頭, ようかん, 羊羹, あられ, おかき, たい焼き, 飴, キャンディ, チョコ, ビスケット, wasabi peas, okashi, 駄菓子, rice cakes, sembei, お餅, 切り餅, おもち, もなか, 最中, cakes",
    maybe:
      "melon pan, melonpan, メロンパン, anpan, あんパン, anko, red bean paste, ice cream, あんこ, 餡, つぶあん, こしあん, アイスクリーム, アイス, mochi ice cream, matcha ice cream",
    drawn: "cake, castella, mochi, dango, senbei, rice crackers, rice cake, nori, ケーキ, カステラ, 餅, もち, 煎餅, せんべい, 海苔, 和菓子",
  },
  {
    id: "kitchen",
    group: "goods",
    name: { en: "Kitchen equipment & utensils", ja: "厨房機器・|キッチン備品" },
    short: { en: "Kitchen equipment", ja: "厨房機器" },
    parent: {
      en: "Our Tokyo parent exports kitchen equipment and utensils. Ask Harmon what it can supply.",
      ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いは、|当社に|お問い合わせください。",
    },
    words:
      "kitchen, knife, knives, chopsticks, pot, pan, ladle, tongs, cutting board, rice cooker, takoyaki maker, takoyaki pan, takoyaki grill, whisk, strainer, fixtures, cookware, tools, 什器, 調理器具, 包丁, ほうちょう, 箸, はし, 割り箸, 割箸, わりばし, 鍋, なべ, フライパン, まな板, おたま, 炊飯器, たこ焼き器, たこ焼き機, たこ焼きプレート, ざる, 厨房, 備品, sashimi knife, sharpening stone, whetstone, fryer, deep fryer, grill, stove, oven, steamer, refrigerator, freezer, rice warmer, sushi mat, bamboo mat, spatula, skewers, kitchen scale, kitchenware, kitchen tools, 厨房機器, 厨房用品, キッチン用品, キッチン, 調理器具類, 調理道具, 柳刃, 出刃, 砥石, フライヤー, グリル, コンロ, オーブン, 蒸し器, せいろ, 冷蔵庫, 冷凍庫, 巻きす, 飯台, 寿司桶, へら, 串, 竹串, 菜箸, トング, 泡立て器, 栓抜き, 型抜き, 骨抜き, 缶切り, ピーラー, おろし金, はかり, 業務用厨房機器, yanagiba, deba, 割りばし, おてもと, kitchen supplies, restaurant equipment, restaurant supplies, utensils, equipment, すし桶, 桶, 土鍋, 両手鍋, 片手鍋, 寸胴鍋, 寸胴, 中華鍋, ステンレス鍋, アルミ鍋, 雪平鍋, 行平鍋, すき焼き鍋, rice paddle, shamoji, しゃもじ, waribashi, hocho, houchou, hochou, nabe, hashi, chopstix, disposable chopsticks, otama, manaita, zaru, donabe, suihanki, saibashi, おはし, お箸, おなべ, お鍋, 厨房設備, pots, pans, refrigerators",
    maybe:
      "plate, plates, dish, dishes, bowl, soup bowl, rice bowl, donburi, cup, mug, glass, glasses, teacup, saucer, platter, serving tray, tableware, dinnerware, crockery, china, ceramics, cutlery, flatware, silverware, spoon, fork, noren, 皿, お皿, さら, 小皿, 大皿, 取り皿, 平皿, 食器, しょっき, 丼, どんぶり, 丼ぶり, 器, うつわ, 小鉢, 鉢, ボウル, 茶碗, 茶わん, お椀, 椀, 汁椀, 湯呑, 湯のみ, 湯飲み, グラス, コップ, カップ, 陶器, 磁器, スプーン, フォーク, ナイフ, カトラリー, れんげ, 箸置き, お盆, おぼん, のれん, ラーメン丼, ラーメン鉢, teapot, 急須, ramen bowls, noodle bowls, sake cup, tokkuri, 徳利, おちょこ, お猪口, シェーカー",
    drawn: "pot, pan, knife, knives, ladle, cookware, 鍋, お鍋, なべ, 包丁, ナイフ, おたま, 両手鍋, 寸胴鍋",
  },
  {
    id: "foodpack",
    group: "goods",
    name: { en: "Plastic food containers", ja: "プラスチック|容器" },
    short: { en: "Food containers", ja: "食品容器" },
    parent: {
      en: "Our Tokyo parent exports plastic food containers. Ask Harmon what it can supply.",
      ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いは、|当社に|お問い合わせください。",
    },
    words:
      "to go containers, to go box, togo, takeout containers, take out boxes, bento box, bento containers, bento, food pack, packaging, tray, lid, 容器, 弁当容器, 弁当箱, 弁当, べんとう, パック, トレー, トレイ, ふた, 持ち帰り容器, テイクアウト容器, テイクアウト, plastic containers, clamshell, sushi container, sushi tray, soup container, deli containers, disposable containers, 寿司容器, 寿司桶容器, 丼容器, どんぶり容器, スープ容器, 使い捨て容器, 食品容器, フードパック, プラ容器, プラスチック, 惣菜容器, food containers, takeout boxes, plastic food containers, sushi boxes, takeaway containers, takeaway boxes, お弁当容器, お弁当箱, 使い捨て弁当箱, plastic container",
    maybe:
      "paper cups, plastic cups, straws, plastic wrap, aluminum foil, plastic bags, paper plates, disposable plates, plastic spoons, 紙コップ, プラカップ, カップ, 紙皿, ストロー, ラップ, アルミホイル, レジ袋, ビニール袋, paper bags, 紙袋",
    drawn: "bowl, soup bowl, lid, tray, bento box, bento, 丼, 椀, ふた, トレー, トレイ, 弁当箱, 弁当, 丼容器, スープ容器, 弁当容器",
  },
  {
    id: "daily",
    group: "goods",
    name: { en: "Daily goods", ja: "日用雑貨" },
    short: { en: "Daily goods", ja: "日用雑貨" },
    parent: {
      en: "Our Tokyo parent exports daily goods. Ask Harmon what it can supply.",
      ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いは、|当社に|お問い合わせください。",
    },
    words:
      "household goods, sundries, soap, detergent, toothbrush, tissue, 生活用品, 日用品, 雑貨, 石けん, せっけん, 洗剤, 歯ブラシ, ティッシュ, toilet paper, paper towels, trash bags, garbage bags, sponge, bleach, stationery, batteries, dish soap, laundry detergent, トイレットペーパー, ペーパータオル, キッチンペーパー, ごみ袋, ゴミ袋, スポンジ, 漂白剤, 文房具, 電池, 食器用洗剤, ハンドソープ, 歯ブラシセット, kitchen towels, キッチンタオル, household supplies, cleaning supplies, 文具, hand soap",
    maybe:
      "scissors, はさみ, napkins, paper napkins, oshibori, wet towels, wet wipes, gloves, disposable gloves, toothpicks, plastic wrap, aluminum foil, straws, apron, ナプキン, 紙ナプキン, おしぼり, 紙おしぼり, 使い捨て手袋, 手袋, つまようじ, 爪楊枝, ラップ, アルミホイル, ストロー, レジ袋, ビニール袋, エプロン",
    drawn: "toothbrush, soap, hand soap, dish soap, detergent, stationery, cup, 歯ブラシ, 石けん, 洗剤, ハンドソープ, 食器用洗剤, 文房具, 文具, 歯ブラシセット, コップ",
  },
  {
    id: "hotel",
    group: "goods",
    name: { en: "Hotel room supplies", ja: "業務用客室備品" },
    short: { en: "Hotel room supplies", ja: "客室備品" },
    parent: {
      en: "Our Tokyo parent exports hotel room supplies. Ask Harmon what it can supply.",
      ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いは、|当社に|お問い合わせください。",
    },
    words:
      "amenities, amenity, toiletries, slippers, towels, shampoo, アメニティ, ホテル, スリッパ, タオル, シャンプー, 歯ブラシ, toothbrush, hotel amenities, soap, conditioner, body wash, lotion, razor, comb, hairbrush, shower cap, cotton swabs, toothpaste, bathrobe, yukata, guest room, bath towels, コンディショナー, リンス, ボディソープ, 石けん, せっけん, カミソリ, ヘアブラシ, シャワーキャップ, 綿棒, 歯磨き粉, バスローブ, 浴衣, ゆかた, バスタオル, 客室, 客室用品, アメニティグッズ, ホテル用品, ホテル備品, 歯ブラシセット, hotel supplies, room supplies, hotel toiletries, room slippers, アメニティー",
    attrs: "業務用",
    drawn: "toothbrush, towels, bath towels, shampoo, conditioner, body wash, lotion, toiletries, cup, 歯ブラシ, タオル, バスタオル, シャンプー, コンディショナー, リンス, ボディソープ, 歯ブラシセット, コップ",
  },
  {
    id: "seasonal",
    group: "goods",
    name: { en: "Seasonal goods", ja: "季節用品" },
    short: { en: "Seasonal goods", ja: "季節用品" },
    parent: {
      en: "Our Tokyo parent exports seasonal goods. Ask Harmon what it can supply.",
      ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いは、|当社に|お問い合わせください。",
    },
    words:
      "seasonal, 季節, holiday, new year, decorations, 行事, 正月, 飾り, christmas, halloween, kadomatsu, kagami mochi, party goods, クリスマス, ハロウィン, お正月, 正月飾り, 門松, しめ縄, しめ飾り, 鏡餅, ひな祭り, 季節商品, shimenawa, hinamatsuri, new year decorations",
    maybe:
      "osechi, lanterns, calendar, gift, おせち, 提灯, カレンダー, ギフト",
    drawn: "kagami mochi, mikan, mandarin, orange, gift, mochi, 鏡餅, 正月飾り, お正月, 正月, みかん, ギフト, 餅",
  },
];

export const line = (id: GoodsId) => LINES.find((entry) => entry.id === id)!;

/** Prawns, squid and roe aren't filleted. Asked about by name, their line leaves out the sentence about cutting fish to size. */
export const UNCUT: Pair = {
  en: "Our Tokyo parent exports frozen fish and seafood. Ask Harmon what it can supply.",
  ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いは、|当社に|お問い合わせください。",
};
