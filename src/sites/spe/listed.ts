import type { GoodsId } from "./art/Goods";
import { LINES, type Line } from "./goods";

/** What the search knows about a line, beyond what is printed. Only the search loads this. */
interface Known {
  /** Other words a buyer types, separated by commas. They lead here; they are never shown as stock. */
  words: string;
  /** Words that fit no published line exactly. The page says they could come under this one. */
  maybe?: string;
  /** Words printed on the card that describe the line and name nothing by themselves. */
  attrs?: string;
  /** What its drawing shows. Someone who rules one of these out isn't shown the drawing. */
  drawn: string;
}
export type Listed = Line & Known;

const KNOWN: Record<GoodsId, Known> = {
  fish: {
    words:
      "akami, chutoro, chuutoro, otoro, ootoro, negitoro, 赤身, まぐろ赤身, まぐろの赤身, マグロ赤身, マグロの赤身, 中トロ, 大トロ, ネギトロ, ねぎとろ, サク取りマグロ, サク取りまぐろ, 柵取りまぐろ, まぐろのサク, マグロのサク, botan ebi, botanebi, ぼたんえび, 牡丹海老, 甘鯛, kaibashira, 貝柱, yellowfin, yellowfin tuna, bigeye tuna, bluefin tuna, albacore, kihada, きはだまぐろ, キハダマグロ, キハダ, メバチマグロ, クロマグロ, ビンチョウマグロ, fish, sardine, sashimi, shellfish, tuna, maguro, salmon, hamachi, yellowtail, uni, sea urchin, ikura, salmon roe, scallop, hotate, shrimp, prawn, ebi, crab, squid, octopus, eel, unagi, unagee, snapper, tai, mackerel, saba, oyster, clam, sea bass, halibut, 魚, さかな, 刺身, さしみ, 貝, まぐろ, 鮪, サーモン, 鮭, はまち, ぶり, うに, 雲丹, いくら, ほたて, 帆立, えび, 海老, 蟹, かに, いか, 烏賊, たこ, うなぎ, 鰻, 鯛, さば, 鯖, 牡蠣, 魚介, ahi, ahi tuna, toro, katsuo, aji, sanma, hirame, kanpachi, trout, lobster, ロブスター, オマール海老, seafood, ama ebi, tobiko, masago, fish roe, 鮮魚, かつお, 鰹, あじ, 鯵, さんま, 秋刀魚, ひらめ, 平目, かんぱち, あさり, はまぐり, しじみ, 甘えび, 甘海老, とびこ, トロ, 海鮮, シーフード, 刺身用サーモン, 刺身用まぐろ, まぐろ刺身, サーモン刺身, 鮮魚刺身, 本マグロ, 本まぐろ, 本鮪, 寿司ネタ, すしネタ, mahi mahi, 車海老, 車えび, 伊勢海老, さけ, しゃけ, 真鯛, まだい, madai, たい, kani, zuwaigani, ずわいがに, ズワイガニ, snow crab, king crab, tarabagani, タラバガニ, 塩サバ, 塩さば, 塩鯖, buri, sawara, さわら, 鰆, iwashi, いわし, 鰯, ika, tako, amaebi, crabs, asari, hamaguri, 鮮魚類, たら, 鱈, tara, かき, kaki, 生がき, 生牡蠣, raw oysters",
    maybe: "sushi, 寿司, すし, 鮨",
    attrs: "fresh, 生鮮, 生",
    drawn: "fish, snapper, tai, madai, 魚, 鯛, 真鯛, whole fish, ice, styrofoam, foam box, 氷, 発泡スチロール",
  },
  produce: {
    words:
      "fuji apple, fuji apples, musk melon, muskmelon, crown melon, マスクメロン, クラウンメロン, ふじりんご, shine muscat, シャインマスカット, bell pepper, green pepper, mustard greens, takenoko, bamboo shoots, bamboo shoot, たけのこ, 筍, 竹の子, produce, daikon, negi, green onion, scallion, leek, kabocha, kabocha squash, squash, pumpkin, shiso, cabbage, cucumber, eggplant, mushroom, shiitake, しいたけ, enoki, shimeji, burdock, gobo, lotus root, renkon, yuzu, apple, melon, strawberry, 野菜, やさい, 果物, くだもの, フルーツ, 大根, だいこん, ねぎ, 葱, 玉ねぎ, たまねぎ, しそ, 大葉, かぼちゃ, きのこ, えのき, しめじ, ごぼう, れんこん, 柚子, ゆず, りんご, いちご, 白菜, キャベツ, きゅうり, なす, fresh vegetables, vegetables, fruit, ginger, garlic, onion, nagaimo, yamaimo, mizuna, mitsuba, nira, bean sprouts, tomato, potato, sweet potato, taro, carrot, lettuce, spinach, napa cabbage, shishito, maitake, king oyster mushroom, eryngii, fresh shiitake, mikan, mandarin, nashi, pear, peach, persimmon, grape, watermelon, avocado, lemon, lime, orange, banana, broccoli, asparagus, radish, 生姜, しょうが, にんにく, ニンニク, 長ねぎ, 青ねぎ, 長芋, 山芋, 大和芋, みょうが, 三つ葉, 水菜, 小松菜, ほうれん草, 春菊, にら, もやし, トマト, じゃがいも, さつまいも, 里芋, にんじん, 人参, レタス, ピーマン, ししとう, ブロッコリー, 舞茸, まいたけ, エリンギ, 生しいたけ, 青果, みかん, 梨, 桃, 柿, ぶどう, メロン, すいか, 西瓜, レモン, アボカド, バナナ, オレンジ, corn, とうもろこし, peas, 国産野菜, 青梗菜, チンゲン菜, bok choy, すだち, sudachi, かぼす, kabosu, tamanegi, ninjin, hakusai, shoga, ninniku, satsumaimo, jagaimo, okra, オクラ, もも, かき, ringo, ichigo, kyuri, nasu, kinoko, yasai, kudamono, kaki, ooba, oba, moyashi, 椎茸",
    attrs: "fresh, 生鮮, 生",
    drawn: "daikon, kabocha, pumpkin, squash, negi, leek, green onion, scallion, 大根, かぼちゃ, ねぎ, 葱, 長ねぎ, 青ねぎ, radish, onion, foam box, 発泡スチロール",
  },
  rice: {
    words:
      "sushi rice, sticky rice, mochi rice, brown rice, short grain rice, barley, gohan, kome, お米, こめ, ごはん, ご飯, もち米, 玄米, 雑穀, 麦, koshihikari, white rice, glutinous rice, multigrain, 白米, 精米, 無洗米, 新米, 寿司米, すし米, 業務用米, 雑穀米, 押し麦, 大麦, コシヒカリ, koshi hikari, akitakomachi, あきたこまち, hitomebore, ひとめぼれ, sasanishiki, ササニシキ, yumepirika, ゆめぴりか, nanatsuboshi, ななつぼし, tsuyahime, つや姫, タイ米, ジャスミンライス, jasmine rice, okome, おこめ, calrose, カルローズ, genmai, mochigome, もちごめ, haigamai, short grain, medium grain rice, ライス",
    maybe:
      "flour, wheat flour, bread flour, cake flour, rice flour, 小麦粉, こむぎこ, 薄力粉, 強力粉, 米粉, 上新粉, もち粉, 粉, 白玉粉, mochiko, cake mix, pancake mix, ホットケーキミックス",
    drawn: "rice, gohan, 米, お米, ごはん, ご飯, 茶碗, bowl, rice bowl, soup bowl, donburi, tableware, bag, sack, 丼, どんぶり, 椀, お椀, 器, 食器, 茶わん, 袋",
  },
  soy: {
    words:
      "shoyu sauce, shouyu sauce, soy sauce, shoyu, tamari, miso, miso paste, red miso, white miso, 醤油, しょうゆ, しょう油, 醬油, 正油, たまり, 味噌, みそ, 赤味噌, 白味噌, light soy sauce, dark soy sauce, saikyo miso, hatcho miso, 薄口醤油, うすくち醤油, 濃口醤油, 濃口, 薄口, 刺身醤油, 西京味噌, 八丁味噌, 合わせ味噌, soya sauce, syouyu, shouyu, 白みそ, 赤みそ, 白醤油, 白しょうゆ, 甘口醤油, shiro miso, shiromiso, aka miso, akamiso, awase miso, 合わせみそ, 麦味噌, 麦みそ, 米味噌, 米みそ, 丸大豆醤油, だし醤油, 昆布醤油, 有機醤油, 田舎味噌, 味噌ペースト, koikuchi, usukuchi, 濃口しょうゆ, 薄口しょうゆ, お醤油, お味噌",
    maybe: "miso soup, instant miso soup, 味噌汁, みそ汁, みそしる",
    drawn: "soy sauce, shoyu, miso, 醤油, 味噌, bottle, tub, barrel, spatula, spoon, 瓶, ボトル, 樽, 桶, へら, しゃもじ",
  },
  noodles: {
    words:
      "udon, undon, udn, udn noodle, udn noodles, udonn, soba, ramen, pasta, spaghetti, frozen udon, frozen noodles, frozen ramen, somen, yakisoba, buckwheat noodles, めん, 麺, うどん, そば, 蕎麦, ラーメン, 拉麺, パスタ, スパゲッティ, そうめん, 焼きそば, やきそば, 冷凍麺, 冷凍うどん, 冷凍ラーメン, 冷凍そば, hiyamugi, macaroni, chinese noodles, instant noodles, instant ramen, cup noodles, rice noodles, ひやむぎ, 中華麺, 生麺, 乾麺, インスタントラーメン, カップ麺, 即席麺, マカロニ, スパゲティ, ビーフン, egg noodles, fresh noodles, ramen noodles, dried noodles, frozen soba, frozen pasta, frozen somen, shelf stable udon, shelf stable soba, shelf stable ramen, shelf stable pasta, shelf stable noodles, 常温うどん, 常温そば, 常温ラーメン, 常温パスタ, 常温麺, 生ラーメン, 生うどん, 生そば, 讃岐うどん, 冷やし中華, 冷麺, soumen, chukamen, menrui, 麺類, らーめん, 中華そば, 日本そば, 味噌煮込みうどん, 味噌ラーメン, 醤油ラーメン, 塩ラーメン, とんこつラーメン, 豚骨ラーメン, つけ麺, 稲庭うどん, 天ぷらそば, 天ぷらうどん, 茶そば, 十割そば, 二八そば, とんこつ, きつねうどん, たぬきうどん, 月見うどん, カレーうどん, 鍋焼きうどん, 焼きうどん, 焼うどん, かけうどん, ざるうどん, ざるそば, かけそば, たぬきそば, きつねそば, ソース焼きそば, 冷凍パスタ",
    maybe: "shirataki, glass noodles, harusame, しらたき, 春雨, はるさめ",
    attrs: "shelf stable, frozen, 常温, 常温品, 冷凍, 冷凍品",
    drawn: "udon, soba, ramen, noodles, chopsticks, bowl, narutomaki, うどん, そば, 蕎麦, ラーメン, 麺, 箸, お箸, 丼, なると, soup bowl, donburi, tableware, fish cake, kamaboko, 割り箸, 椀, お椀, 器, 食器, どんぶり, かまぼこ, ラーメン丼",
  },
  tofu: {
    words:
      "豆ふ, お豆ふ, bean curd, beancurd, tofoo, tofo, toffu, soybeans, soy beans, silken tofu, firm tofu, natto, aburaage, fried tofu, koya tofu, inarizushi, いなり寿司, toufu, touhu, long life tofu, yuba, soymilk, とうふ, 大豆, 納豆, なっとう, 油揚げ, あぶらあげ, 厚揚げ, 高野豆腐, 湯葉, 豆乳, tofu, soybean, black soybeans, 黒豆, atsuage, inari, kinako, okara, 豆腐, 絹豆腐, 絹ごし豆腐, 木綿豆腐, 焼き豆腐, いなり, 稲荷, いなり揚げ, がんもどき, おから, きな粉, きなこ, とうにゅう, abura age, kinu tofu, momen tofu, nattou, soy milk, tonyu, dried tofu, soy products, 乾燥大豆",
    maybe: "konnyaku, konjac, sesame tofu, ごま豆腐, 胡麻豆腐, こんにゃく, 蒟蒻",
    attrs: "dried, long life, 乾燥, 長期保存",
    drawn: "tofu, soybean, edamame, negi, green onion, plate, 豆腐, 大豆, 枝豆, ねぎ, 皿, お皿, dish, tray, platter, tableware, scallion, leek, 食器, 葱, トレー",
  },
  seaweed: {
    words:
      "noori, sea vegetables, kombu, konbu, kelp, katsuobushi, bonito flakes, dried bonito, wakame, nori, hijiki, dried shiitake, shiitake, dashi, sesame, 昆布, こんぶ, 鰹節, かつお節, かつおぶし, 削り節, わかめ, 若布, 海苔, のり, ひじき, 椎茸, しいたけ, 干し椎茸, だし, 出汁, 乾物, ごま, 胡麻, seaweed, bonito, katsuo, niboshi, dried sardines, dried shrimp, aonori, kanpyo, kanten, agar, wood ear, kikurage, sesame seeds, sushi nori, 花かつお, 花鰹, かつお, 鰹, 削りぶし, 煮干し, にぼし, 桜えび, 青のり, あおさ, 焼き海苔, 焼きのり, 寿司海苔, 味付け海苔, 刻み海苔, もずく, めかぶ, とろろ昆布, だし昆布, 日高昆布, 利尻昆布, 羅臼昆布, 真昆布, 昆布茶, かんぴょう, 切り干し大根, きくらげ, 寒天, 白ごま, 黒ごま, いりごま, 海藻, dried shiitake mushrooms, dried mushrooms, だしパック, black sesame, white sesame, 塩昆布, 韓国のり, 韓国海苔, korean seaweed, kezuribushi, goma, hoshi shiitake, 小魚, dried fish, かつお昆布",
    maybe:
      "azuki, adzuki, red beans, umeboshi, pickled plum, pickles, pickled daikon, pickled vegetables, tsukemono, 小豆, あずき, 梅干し, 梅干, うめぼし, 漬物, 漬け物, つけもの, takuan, たくあん, しば漬け, 福神漬け, 浅漬け, 南高梅",
    attrs: "dried, foodservice, food service, retail, 業務用, 小売用, 小売り用, 小売, 乾燥",
    drawn: "kombu, konbu, kelp, seaweed, katsuobushi, bonito flakes, bonito, bowl, 昆布, 鰹節, かつお節, 削り節, 海藻, dried bonito, soup bowl, tableware, 椀, お椀, 器, 食器, 丼, 花かつお",
  },
  "frozen-foods": {
    words:
      "から揚げ, カラ揚げ, 海老天, えび天, 海老天ぷら, えび天ぷら, ebiten, gyoza, dumplings, potstickers, edamame, frozen tempura, shrimp tempura, tempura, croquette, korokke, takoyaki, karaage, shumai, fish cake, kamaboko, chikuwa, ギョーザ, 餃子, ぎょうざ, 枝豆, えだまめ, 天ぷら, てんぷら, 天麩羅, コロッケ, たこ焼き, たこやき, 唐揚げ, からあげ, 焼売, しゅうまい, frozen vegetables, spring rolls, harumaki, tonkatsu, ebi fry, fried shrimp, okonomiyaki, yakitori, nikuman, crab stick, imitation crab, imitation crab meat, crab meat sticks, krab, surimi, kanikama, narutomaki, french fries, 冷凍野菜, 春巻き, 春巻, とんかつ, トンカツ, エビフライ, 海老フライ, お好み焼き, 焼き鳥, やきとり, 肉まん, かまぼこ, 蒲鉾, ちくわ, 竹輪, さつま揚げ, はんぺん, カニカマ, かに風味かまぼこ, なると, フライドポテト, ハンバーグ, シュウマイ, fried chicken, フライドチキン, tempura shrimp, frozen tempura shrimp, frozen fried shrimp, 冷凍餃子, 冷凍コロッケ, 冷凍枝豆, 冷凍たこ焼き, 豚カツ, chicken nuggets, chicken karaage, 鶏の唐揚げ, 焼鳥, gyouza, syumai, shuumai, siu mai, tenpura, 冷凍天ぷら, 冷凍唐揚げ, フライ, かきフライ, 牡蠣フライ",
    maybe:
      "gyoza wrappers, dumpling wrappers, ice cream, 餃子の皮, アイスクリーム, アイス, mochi ice cream, matcha ice cream, onigiri, rice balls, おにぎり, おむすび, 焼きおにぎり",
    attrs: "frozen, foodservice, food service, retail, 冷凍, 業務用, 小売用, 小売り用, 小売",
    drawn: "gyoza, dumplings, potstickers, tray, 餃子, 冷凍餃子, トレー, plate, bag, 皿, お皿, 袋",
  },
  "frozen-fish": {
    words:
      "akami, chutoro, chuutoro, otoro, ootoro, negitoro, 赤身, まぐろ赤身, まぐろの赤身, マグロ赤身, マグロの赤身, 中トロ, 大トロ, ネギトロ, ねぎとろ, サク取りマグロ, サク取りまぐろ, 柵取りまぐろ, まぐろのサク, マグロのサク, kaibashira, 貝柱, yellowfin, yellowfin tuna, bigeye tuna, bluefin tuna, albacore, kihada, きはだまぐろ, キハダマグロ, キハダ, メバチマグロ, クロマグロ, ビンチョウマグロ, fish, fillet, filet, portion, maguro, yellowtail, hamachi, はまち, snapper, tai, madai, 鯛, まだい, たい, salmon, tuna, shrimp, prawn, ebi, scallop, hotate, crab, squid, octopus, eel, unagi, unagee, kazunoko, herring roe, 数の子, かずのこ, mackerel, saba, black cod, gindara, sea bass, halibut, フィレ, 切り身, 切身, 魚, さかな, サーモン, 鮭, まぐろ, 鮪, えび, 海老, ほたて, 帆立, 蟹, かに, いか, 烏賊, たこ, うなぎ, 鰻, 蒲焼, かばやき, さば, 鯖, 銀だら, ahi, frozen shrimp, frozen tuna, anago, conger eel, shishamo, mentaiko, tarako, tobiko, masago, ikura, sanma, aji, seafood, cod, trout, lobster, ロブスター, オマール海老, fish roe, 冷凍えび, 冷凍エビ, 冷凍まぐろ, 穴子, あなご, ししゃも, 明太子, めんたいこ, たらこ, とびこ, いくら, さんま, 秋刀魚, あじ, 鯵, ほっけ, シーフード, 冷凍イカ, 寿司ネタ, すしネタ, mahi mahi, さけ, しゃけ, 真鯛, kani, zuwaigani, ずわいがに, ズワイガニ, snow crab, king crab, tarabagani, タラバガニ, 塩サバ, 塩さば, 塩鯖, kabayaki, unagi kabayaki, うなぎ蒲焼, 鰻の蒲焼, うなぎの蒲焼き, 蒲焼き, ika, tako, buri, ぶり, 西京漬け, oyster, 牡蠣, かき, kaki",
    attrs: "frozen, 冷凍, cut, カット",
    drawn: "fish, salmon, fillet, portion, 魚, 鮭, サーモン, 切り身, fish steak, plate, dish, tray, ice, bone, 皿, お皿, トレー, 氷, 骨",
  },
  seasonings: {
    words:
      "お好みソース, つゆの素, めんつゆの素, 麺つゆ, sushi su, sushisu, sushizu, sushi zu, sauce, mirin, ponzu, panko, breadcrumbs, tempura, tempura flour, tempura batter, tempura mix, rice vinegar, rice vinager, vinager, vineger, vinegar, wasabi, curry, curry roux, teriyaki sauce, tonkatsu sauce, noodle broth, tsuyu, mentsuyu, mayonnaise, mayo, sesame oil, oil, spice, salt, sugar, furikake, shichimi, togarashi, gochujang, みりん, 味醂, ポン酢, ぽんず, パン粉, 天ぷら粉, 酢, 米酢, わさび, 山葵, カレー, カレールー, つゆ, めんつゆ, マヨネーズ, ごま油, 油, 塩, 砂糖, ふりかけ, 七味, 香辛料, ソース, たれ, dashi, dashi powder, dashi stock, white dashi, cooking sake, sushi vinegar, soy vinegar, rayu, chili oil, oyster sauce, sweet and sour sauce, yakiniku sauce, okonomi sauce, worcestershire sauce, sukiyaki sauce, ketchup, dressing, sesame dressing, mustard, karashi, sansho, pepper, yuzu kosho, curry powder, msg, soup base, ramen soup, ramen broth, soup stock, cooking oil, vegetable oil, frying oil, canola oil, tenkasu, tempura sauce, doubanjiang, rice seasoning, 調味料, だし, 出汁, 白だし, しろだし, しらだし, shirodashi, shiro dashi, shiradashi, 和風だし, 昆布だし, かつおだし, 味噌だれ, わさびマヨネーズ, わさびマヨ, 醤油だれ, うどんつゆ, そばつゆ, うどんスープ, 海老天ぷら, えび天ぷら, 顆粒だし, だしの素, 料理酒, 料理用酒, お酢, 寿司酢, すし酢, 胡麻油, ごまあぶら, ラー油, 食用油, サラダ油, 揚げ油, 天ぷら, てんぷら, 天麩羅, tenpura, 天つゆ, 天かす, 揚げ玉, 胡椒, こしょう, コショウ, 一味, 山椒, からし, 和からし, マスタード, 柚子胡椒, ゆず胡椒, ゆずこしょう, 柚子こしょう, 薬味, 焼肉のたれ, 焼き肉のタレ, とんかつソース, お好み焼きソース, ウスターソース, オイスターソース, ケチャップ, トマトケチャップ, ドレッシング, ごまだれ, カレー粉, ラーメンスープ, スープ, コチュジャン, 豆板醤, トウバンジャン, 甜麺醤, 本みりん, ほんだし, hondashi, うま味調味料, スパイス, しお, 粗塩, 岩塩, 海塩, 食塩, 天然塩, ごま塩, さとう, しちみ, unagi sauce, eel sauce, うなぎのたれ, ポン酢醤油, だしパック, fish sauce, black pepper, rice wine vinegar, シーズニング, 鶏ガラスープ, 鶏ガラ, chicken stock, chicken broth, 天ぷら油, お好み焼き粉, たこ焼き粉, 唐揚げ粉, から揚げ粉, 焼き鳥のたれ, 焼鳥のたれ, yakitori sauce, yakitori tare, tare, komezu, goma abura, mirin seasoning, からしチューブ",
    maybe:
      "ajinomoto, 味の素, あじのもと, kimchee, kimuchi, starch, potato starch, cornstarch, katakuriko, umeboshi, pickled plum, pickles, pickled daikon, pickled vegetables, tsukemono, kimchi, pickled ginger, gari, beni shoga, ochazuke, 片栗粉, かたくりこ, でんぷん, 澱粉, コーンスターチ, 梅干し, 梅干, うめぼし, 漬物, 漬け物, つけもの, キムチ, ガリ, 紅生姜, 紅しょうが, お茶漬け, takuan, たくあん, しば漬け, 福神漬け, 浅漬け, 南高梅, sushi ginger",
    attrs: "korean, chinese, western, japanese, 和食, 和食用, 韓国, 韓国料理, 中国, 中華, 中華料理, 西洋料理, 洋食, 洋風, 和風",
    drawn: "sauce, chili oil, rayu, gochujang, togarashi, pepper, 七味, 一味, ラー油, コチュジャン, ソース, oil, sesame oil, vinegar, shichimi, chili, bottle, jar, 油, ごま油, 酢, 唐辛子, 瓶, ボトル",
  },
  drinks: {
    words:
      "coffee bean, コーヒー豆, root beer, ginger beer, ginger ale, ルートビア, ジンジャーエール, ジンジャービア, tea, green tea, matcha, sencha, hojicha, genmaicha, barley tea, oolong tea, black tea, tea bags, coffee, juice, soda, tonic water, club soda, soft drinks, children's drinks, kids drinks, お子様向けの飲料, お子様向け飲料, お子様用の飲料, お子様用飲料, 子供向けの飲料, 子供用の飲料, ramune, ドリンク, お茶, 茶, 緑茶, 抹茶, 煎茶, ほうじ茶, 玄米茶, 麦茶, ウーロン茶, 紅茶, コーヒー, 珈琲, ジュース, 清涼飲料, ソフトドリンク, ラムネ, iced tea, water, mineral water, sparkling water, cola, sports drink, energy drink, vegetable juice, beverages, coffee beans, 飲み物, 水, ミネラルウォーター, 炭酸水, 炭酸, コーラ, 柚子ジュース, ゆずジュース, りんごジュース, オレンジジュース, トマトジュース, スポーツドリンク, 野菜ジュース, 粉末茶, 粉末緑茶, 番茶, 烏龍茶, ティーバッグ, ティーパック, 紅茶ティーバッグ, まっちゃ, canned coffee, bottled tea, bottled water, juices, ocha, おちゃ, ryokucha, mugicha, koucha, kocha, houjicha, gyokuro, 玉露, りょくちゃ, むぎちゃ, ほうじちゃ, せんちゃ, げんまいちゃ, こうちゃ, ウーロンちゃ, drink, お水, tea bag",
    maybe: "non alcoholic, non alcohol, ノンアルコール, ノンアル",
    attrs: "liquid, powder, 液体, 粉末",
    drawn: "coffee, coffee beans, tea, black tea, tea bag, juice, orange juice, orange, soda, soft drinks, bottle, can, cup, teacup, mug, tableware, コーヒー, コーヒー豆, 珈琲, お茶, 茶, 紅茶, ティーバッグ, ジュース, オレンジジュース, オレンジ, 炭酸, 清涼飲料, ボトル, 瓶, 缶, カップ, コップ, 食器",
  },
  snacks: {
    words:
      "sweets, dessert, candy, chocolate, pocky, ポッキー, cookies, mochi, dango, 団子, だんご, daifuku, dorayaki, senbei, rice crackers, rice cake, 菓子, スイーツ, デザート, ケーキ, 和菓子, 洋菓子, もち, 餅, 大福, どら焼き, せんべい, 煎餅, チョコレート, あめ, クッキー, snack, cake, chips, potato chips, gummies, gum, jelly, pudding, castella, manju, yokan, wagashi, arare, okaki, taiyaki, biscuits, crackers, おかし, お菓子, スナック, スナック菓子, ポテトチップス, グミ, ガム, ゼリー, プリン, カステラ, まんじゅう, 饅頭, ようかん, 羊羹, あられ, おかき, たい焼き, 飴, キャンディ, チョコ, ビスケット, wasabi peas, okashi, 駄菓子, rice cakes, sembei, お餅, 切り餅, おもち, もなか, 最中, cakes",
    maybe:
      "melon pan, melonpan, メロンパン, anpan, あんパン, anko, red bean paste, ice cream, あんこ, 餡, つぶあん, こしあん, アイスクリーム, アイス, mochi ice cream, matcha ice cream",
    drawn: "cake, castella, mochi, dango, senbei, rice crackers, rice cake, nori, ケーキ, カステラ, 餅, もち, 煎餅, せんべい, 海苔, 和菓子, skewers, seaweed, wagashi, 団子, だんご, 串, 竹串",
  },
  kitchen: {
    words:
      "kitchen, wok, woks, knife, knives, chopsticks, pot, pan, ladle, tongs, cutting board, rice cooker, takoyaki maker, takoyaki pan, takoyaki grill, whisk, strainer, fixtures, cookware, tools, 什器, 調理器具, 包丁, ほうちょう, 箸, はし, 割り箸, 割箸, わりばし, 鍋, なべ, フライパン, まな板, おたま, 炊飯器, たこ焼き器, たこ焼き機, たこ焼きプレート, ざる, 厨房, 備品, sashimi knife, sharpening stone, whetstone, fryer, deep fryer, grill, stove, oven, steamer, refrigerator, freezer, rice warmer, sushi mat, bamboo mat, spatula, skewers, kitchen scale, kitchenware, kitchen tools, 厨房機器, 厨房用品, キッチン用品, キッチン, 調理器具類, 調理道具, 柳刃, 出刃, 砥石, フライヤー, グリル, コンロ, オーブン, 蒸し器, せいろ, 冷蔵庫, 冷凍庫, 巻きす, 飯台, 寿司桶, へら, 串, 竹串, 菜箸, トング, 泡立て器, 栓抜き, 型抜き, 骨抜き, 缶切り, ピーラー, おろし金, はかり, 業務用厨房機器, yanagiba, deba, 割りばし, おてもと, kitchen supplies, restaurant equipment, restaurant supplies, utensils, equipment, すし桶, 桶, 土鍋, 両手鍋, 片手鍋, 寸胴鍋, 寸胴, 中華鍋, ステンレス鍋, アルミ鍋, 雪平鍋, 行平鍋, すき焼き鍋, rice paddle, shamoji, しゃもじ, waribashi, hocho, houchou, hochou, nabe, hashi, chopstix, disposable chopsticks, otama, manaita, zaru, donabe, suihanki, saibashi, おはし, お箸, おなべ, お鍋, 厨房設備, pots, pans, refrigerators",
    maybe:
      "plate, plates, dish, dishes, bowl, soup bowl, rice bowl, donburi, cup, mug, glass, glasses, teacup, saucer, platter, serving tray, tableware, dinnerware, crockery, china, ceramics, cutlery, flatware, silverware, spoon, fork, noren, 皿, お皿, さら, 小皿, 大皿, 取り皿, 平皿, 食器, しょっき, 丼, どんぶり, 丼ぶり, 器, うつわ, 小鉢, 鉢, ボウル, 茶碗, 茶わん, お椀, 椀, 汁椀, 湯呑, 湯のみ, 湯飲み, グラス, コップ, カップ, 陶器, 磁器, スプーン, フォーク, ナイフ, カトラリー, れんげ, 箸置き, お盆, おぼん, のれん, ラーメン丼, ラーメン鉢, teapot, 急須, ramen bowls, noodle bowls, sake cup, 焼酎グラス, ビールグラス, ワイングラス, ジョッキ, ビールジョッキ, 酒器, beer glasses, wine glasses, beer mug, tokkuri, 徳利, おちょこ, お猪口, シェーカー",
    drawn: "pot, pan, knife, knives, ladle, cookware, 鍋, お鍋, なべ, 包丁, ナイフ, おたま, 両手鍋, 寸胴鍋, lid, stockpot, 寸胴, ふた, 蓋",
  },
  foodpack: {
    words:
      "to go containers, to go box, togo, takeout containers, take out boxes, bento box, bento containers, bento, food pack, packaging, tray, lid, 容器, 蓋, 蓋付き, ふた付き, 蓋付き容器, 弁当容器, 弁当箱, 弁当, べんとう, パック, トレー, トレイ, ふた, 持ち帰り容器, テイクアウト容器, テイクアウト, plastic containers, clamshell, sushi container, sushi tray, soup container, deli containers, disposable containers, 寿司容器, 寿司桶容器, 丼容器, どんぶり容器, スープ容器, 使い捨て容器, 食品容器, フードパック, プラ容器, プラスチック, 惣菜容器, food containers, takeout boxes, plastic food containers, sushi boxes, takeaway containers, takeaway boxes, お弁当容器, お弁当箱, 使い捨て弁当箱, plastic container",
    maybe:
      "plastic cups, straws, plastic wrap, aluminum foil, plastic bags, disposable plates, plastic spoons, プラカップ, カップ, ストロー, ラップ, アルミホイル, レジ袋, ビニール袋",
    drawn: "bowl, soup bowl, lid, tray, bento box, bento, 丼, 椀, ふた, 蓋, 蓋付き, ふた付き, トレー, トレイ, 弁当箱, 弁当, 丼容器, スープ容器, 弁当容器, donburi, お椀, どんぶり, 器",
  },
  daily: {
    words:
      "household goods, sundries, suponji, supponji, soap, detergent, toothbrush, tissue, 生活用品, 日用品, 雑貨, 石けん, せっけん, 洗剤, 歯ブラシ, ティッシュ, toilet paper, paper towels, trash bags, garbage bags, sponge, bleach, stationery, batteries, dish soap, laundry detergent, トイレットペーパー, ペーパータオル, キッチンペーパー, ごみ袋, ゴミ袋, スポンジ, 漂白剤, 文房具, 電池, 食器用洗剤, ハンドソープ, 歯ブラシセット, kitchen towels, キッチンタオル, household supplies, cleaning supplies, 文具, hand soap",
    maybe:
      "nitrile gloves, latex gloves, vinyl gloves, scissors, はさみ, napkins, paper napkins, oshibori, wet towels, wet wipes, gloves, disposable gloves, toothpicks, plastic wrap, aluminum foil, straws, apron, ナプキン, 紙ナプキン, おしぼり, 紙おしぼり, 使い捨て手袋, 手袋, つまようじ, 爪楊枝, ラップ, アルミホイル, ストロー, レジ袋, ビニール袋, エプロン",
    drawn: "toothbrush, soap, hand soap, dish soap, detergent, stationery, cup, 歯ブラシ, 石けん, 洗剤, ハンドソープ, 食器用洗剤, 文房具, 文具, 歯ブラシセット, コップ, pencil, pen, bottle, bleach, mug, 鉛筆, ペン, ボトル, カップ",
  },
  hotel: {
    words:
      "amenities, amenity, toiletries, slippers, towels, shampoo, アメニティ, ホテル, スリッパ, タオル, シャンプー, 歯ブラシ, toothbrush, hotel amenities, soap, conditioner, body wash, lotion, razor, comb, hairbrush, shower cap, cotton swabs, toothpaste, bathrobe, yukata, guest room, bath towels, コンディショナー, リンス, ボディソープ, 石けん, せっけん, カミソリ, ヘアブラシ, シャワーキャップ, 綿棒, 歯磨き粉, バスローブ, 浴衣, ゆかた, バスタオル, 客室, 客室用品, アメニティグッズ, ホテル用品, ホテル備品, 歯ブラシセット, hotel supplies, room supplies, hotel toiletries, room slippers, アメニティー",
    attrs: "業務用",
    drawn:
      "toothbrush, towels, bath towels, shampoo, conditioner, body wash, lotion, toiletries, cup, 歯ブラシ, タオル, バスタオル, シャンプー, コンディショナー, リンス, ボディソープ, 歯ブラシセット, コップ, hand towels, face towels, soap, bottle, mug, フェイスタオル, ハンドタオル, 石けん, ボトル, カップ",
  },
  seasonal: {
    words:
      "seasonal, 季節, holiday, new year, decorations, 行事, 正月, 飾り, christmas, halloween, kadomatsu, kagami mochi, party goods, クリスマス, ハロウィン, お正月, 正月飾り, 門松, しめ縄, しめ飾り, 鏡餅, ひな祭り, 季節商品, shimenawa, hinamatsuri, new year decorations",
    maybe: "osechi, lanterns, calendar, gift, おせち, 提灯, カレンダー, ギフト",
    drawn: "kagami mochi, mikan, mandarin, orange, gift, mochi, 鏡餅, 正月飾り, お正月, 正月, みかん, ギフト, 餅, new year, new year decorations, rice cake, ribbon, もち, お餅, 切り餅, オレンジ",
  },
};

export const LISTED: Listed[] = LINES.map((entry) => ({ ...entry, ...KNOWN[entry.id] }));
export const listed = (id: GoodsId) => LISTED.find((entry) => entry.id === id)!;
