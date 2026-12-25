import type { GoodsId } from "./art/Goods";
import type { Pair } from "./copy";

export interface Line {
  id: GoodsId;
  group: "food" | "goods";
  name: Pair;
  /** A shorter name for tight places. */
  short: Pair;
  /** Only where the published line says more than its name. */
  detail?: Pair;
  /** Set where there is something on record about how or when it first travelled. */
  record?: Pair;
  /** "air" only where the company has said so itself. Everything else is a question for Harmon. */
  route?: "air";
  /** Extra words a chef might search for. */
  words: string;
}

/** The Tokyo parent's published export lines. Kinds of food, not Guam stock. */
export const LINES: Line[] = [
  {
    id: "fish",
    group: "food",
    name: { en: "Fresh fish & seafood", ja: "生鮮魚介類" },
    short: { en: "Fresh fish", ja: "鮮魚" },
    record: {
      en: "When Tsukiji Market was open, fish bought in the morning sometimes flew out the same day.",
      ja: "築地市場があった頃は、朝に仕入れた魚を当日の航空便で送ることもありました。",
    },
    route: "air",
    words: "seafood sashimi sushi shellfish tuna maguro salmon hamachi uni ikura 魚 刺身 貝 さかな まぐろ マグロ うに ウニ サーモン",
  },
  {
    id: "produce",
    group: "food",
    name: { en: "Fresh vegetables & fruits", ja: "生鮮野菜・果物" },
    short: { en: "Vegetables", ja: "生鮮野菜" },
    record: {
      en: "Fresh vegetables were in the first exports to Guam, in June 1972. Ask Harmon how they travel now.",
      ja: "生鮮野菜と日本食品のグアム向け輸出は、1972年6月に始まりました。現在の輸送方法はお問い合わせください。",
    },
    words: "produce vegetable fruit daikon negi kabocha shiso やさい くだもの フルーツ 大根 だいこん ねぎ しそ かぼちゃ",
  },
  {
    id: "rice",
    group: "food",
    name: { en: "Rice & grains", ja: "米穀類" },
    short: { en: "Rice", ja: "米" },
    words: "gohan kome ごはん お米 こめ 雑穀",
  },
  {
    id: "soy",
    group: "food",
    name: { en: "Soy sauce & miso", ja: "醤油・味噌" },
    short: { en: "Soy sauce, miso", ja: "醤油・味噌" },
    words: "shoyu しょうゆ しょう油 みそ",
  },
  {
    id: "noodles",
    group: "food",
    name: { en: "Noodles", ja: "麺類" },
    short: { en: "Noodles", ja: "麺類" },
    detail: { en: "Udon, soba, ramen and pasta, shelf-stable or frozen.", ja: "うどん・そば・ラーメン・パスタ。常温品と冷凍品。" },
    words: "udon soba ramen pasta めん 麺 冷凍麺",
  },
  {
    id: "tofu",
    group: "food",
    name: { en: "Tofu & soybean products", ja: "大豆加工品" },
    short: { en: "Tofu", ja: "豆腐" },
    detail: { en: "Tofu, long-life tofu and dried soybean products.", ja: "豆腐、長期保存可能な豆腐、乾燥品。" },
    words: "soy bean とうふ 大豆",
  },
  {
    id: "seaweed",
    group: "food",
    name: { en: "Seaweed & dried foods", ja: "海藻・乾物類" },
    short: { en: "Seaweed, dried foods", ja: "海藻・乾物" },
    detail: { en: "Kombu, katsuobushi and wakame, for foodservice and retail.", ja: "昆布・鰹節・わかめなど。業務用・小売用。" },
    words: "konbu kelp nori shiitake 海苔 のり しいたけ bonito dashi katsuo こんぶ かつおぶし だし 出汁 ワカメ",
  },
  {
    id: "frozen-foods",
    group: "food",
    name: { en: "Frozen foods", ja: "冷凍加工品" },
    short: { en: "Frozen foods", ja: "冷凍食品" },
    detail: { en: "For foodservice and retail.", ja: "業務用・家庭用の冷凍食品。" },
    words: "freezer gyoza edamame 冷凍食品 れいとう 餃子 枝豆",
  },
  {
    id: "frozen-fish",
    group: "food",
    name: { en: "Frozen fish & seafood", ja: "冷凍魚類" },
    short: { en: "Frozen fish", ja: "冷凍魚" },
    detail: { en: "Fillets and portions, cut to the size you ask for.", ja: "フィレや切り身。ご希望のサイズに対応。" },
    words: "fillet portion seafood フィレ 切身 魚 さかな",
  },
  {
    id: "seasonings",
    group: "food",
    name: { en: "Seasonings", ja: "調味料類" },
    short: { en: "Seasonings", ja: "調味料" },
    detail: { en: "Japanese, Korean, Chinese and Western.", ja: "和食用から、韓国・中国・西洋料理用まで。" },
    words: "sauce spice vinegar wasabi curry 酢 わさび カレー korean chinese western 韓国 中華 洋食 香辛料 ソース",
  },
  {
    id: "drinks",
    group: "food",
    name: { en: "Drinks & tea", ja: "飲料" },
    short: { en: "Drinks & tea", ja: "飲料" },
    detail: { en: "Coffee, tea and soft drinks: liquid, powder or tea bags.", ja: "コーヒー・茶・清涼飲料。液体、粉末、ティーバッグ。" },
    words: "coffee tea juice soft drink お茶 紅茶 コーヒー ジュース",
  },
  {
    id: "snacks",
    group: "food",
    name: { en: "Snacks & cakes", ja: "お菓子" },
    short: { en: "Snacks & cakes", ja: "お菓子" },
    words: "sweets dessert candy mochi senbei もち せんべい 菓子 スイーツ デザート",
  },
  {
    id: "kitchen",
    group: "goods",
    name: { en: "Kitchen equipment & utensils", ja: "厨房機器・キッチン備品" },
    short: { en: "Kitchen equipment", ja: "厨房機器" },
    words: "fixture tools 什器 調理器具",
  },
  {
    id: "foodpack",
    group: "goods",
    name: { en: "Plastic food containers", ja: "プラスチック容器" },
    short: { en: "Food containers", ja: "食品容器" },
    words: "takeout bento packaging box 弁当 パック 容器",
  },
  {
    id: "daily",
    group: "goods",
    name: { en: "Daily goods", ja: "日用雑貨" },
    short: { en: "Daily goods", ja: "日用雑貨" },
    words: "household sundries commodities 生活用品",
  },
  {
    id: "hotel",
    group: "goods",
    name: { en: "Hotel room supplies", ja: "業務用客室備品" },
    short: { en: "Hotel room supplies", ja: "客室備品" },
    words: "amenities amenity アメニティ ホテル",
  },
  {
    id: "seasonal",
    group: "goods",
    name: { en: "Seasonal goods", ja: "季節用品" },
    short: { en: "Seasonal goods", ja: "季節用品" },
    words: "holiday 行事",
  },
];

export const line = (id: GoodsId) => LINES.find((entry) => entry.id === id)!;

/** Small words and case don't matter; every word typed has to be found somewhere. */
export function search(query: string): Line[] {
  const words = query.toLowerCase().normalize("NFKC").split(/[\s、,&・]+/).filter(Boolean);
  return LINES.filter((entry) => {
    const text = `${entry.name.en} ${entry.name.ja} ${entry.short.en} ${entry.short.ja} ${entry.detail?.en ?? ""} ${entry.detail?.ja ?? ""} ${entry.words}`.toLowerCase().normalize("NFKC");
    return words.every((word) => text.includes(word));
  });
}
