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
      ja: "東京の親会社が|輸出している|品目です。|築地市場が|豊洲に|移転する前は、|朝仕入れた魚を|その日のうちに|空輸することも|ありました。|グアムでの|取り扱いに|ついては、|当社に|お問い合わせください。",
    },
  },
  {
    id: "produce",
    group: "food",
    name: { en: "Fresh vegetables & fruits", ja: "生鮮野菜・果物" },
    short: { en: "Vegetables", ja: "生鮮野菜" },
    parent: {
      en: "Our Tokyo parent began exporting fresh vegetables to Guam in June 1972. Ask Harmon what it can supply.",
      ja: "東京の親会社は、|1972年6月に|生鮮野菜の|グアム向け輸出を|始めました。|現在の|取り扱いに|ついては、|当社に|お問い合わせください。",
    },
  },
  {
    id: "rice",
    group: "food",
    name: { en: "Rice & grains", ja: "米穀類" },
    short: { en: "Rice", ja: "米" },
    parent: {
      en: "Our Tokyo parent exports rice and grains. Ask Harmon what it can supply.",
      ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いに|ついては、|当社に|お問い合わせください。",
    },
  },
  {
    id: "soy",
    group: "food",
    name: { en: "Soy sauce & miso", ja: "醤油・味噌" },
    short: { en: "Soy sauce, miso", ja: "醤油・味噌" },
    parent: {
      en: "Our Tokyo parent exports soy sauce and miso. Ask Harmon what it can supply.",
      ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いに|ついては、|当社に|お問い合わせください。",
    },
  },
  {
    id: "noodles",
    group: "food",
    name: { en: "Noodles", ja: "麺類" },
    short: { en: "Noodles", ja: "麺類" },
    detail: { en: "Udon, soba, ramen and pasta, shelf-stable or frozen.", ja: "うどん・|そば・|ラーメン・|パスタ。|常温品と冷凍品。" },
    parent: {
      en: "Our Tokyo parent exports udon, soba, ramen and pasta. Ask Harmon what it can supply.",
      ja: "東京の親会社では、|うどん・|そば・|ラーメン・|パスタを|輸出しております。|グアムでの|取り扱いに|ついては、|当社に|お問い合わせください。",
    },
  },
  {
    id: "tofu",
    group: "food",
    name: { en: "Tofu & soybean products", ja: "大豆加工品" },
    short: { en: "Tofu", ja: "豆腐" },
    detail: { en: "Tofu, long-life tofu and dried soybean products.", ja: "豆腐|（長期保存タイプを|含む）・|乾燥大豆製品。" },
    parent: {
      en: "Our Tokyo parent exports tofu, long-life tofu and dried soybean products. Ask Harmon what it can supply.",
      ja: "東京の親会社では、|豆腐|（長期保存タイプを|含む）・|乾燥大豆製品を|輸出しております。|グアムでの|取り扱いに|ついては、|当社に|お問い合わせください。",
    },
  },
  {
    id: "seaweed",
    group: "food",
    name: { en: "Seaweed & dried foods", ja: "海藻・乾物類" },
    short: { en: "Seaweed, dried foods", ja: "海藻・乾物" },
    detail: { en: "Kombu, katsuobushi and wakame, for foodservice and retail.", ja: "昆布・鰹節・|わかめなど。|業務用・小売用。" },
    parent: {
      en: "Our Tokyo parent exports kombu, katsuobushi and wakame. Ask Harmon what it can supply.",
      ja: "東京の親会社では、|昆布・|鰹節・|わかめなどを|輸出しております。|グアムでの|取り扱いに|ついては、|当社に|お問い合わせください。",
    },
  },
  {
    id: "frozen-foods",
    group: "food",
    name: { en: "Frozen foods", ja: "冷凍加工品" },
    short: { en: "Frozen foods", ja: "冷凍食品" },
    detail: { en: "For foodservice and retail.", ja: "業務用・|小売用。" },
    parent: {
      en: "Our Tokyo parent exports frozen foods for foodservice and retail. Ask Harmon what it can supply.",
      ja: "東京の親会社では、|業務用・|小売用の|冷凍食品を|輸出しております。|グアムでの|取り扱いに|ついては、|当社に|お問い合わせください。",
    },
  },
  {
    id: "frozen-fish",
    group: "food",
    name: { en: "Frozen fish & seafood", ja: "冷凍魚介類" },
    short: { en: "Frozen fish", ja: "冷凍魚介" },
    detail: { en: "For frozen fish, our Tokyo parent can arrange fillets and portions in the size you request.", ja: "東京の親会社では、|冷凍魚の|フィレや切り身を|ご希望のサイズで|手配できます。" },
    parent: {
      en: "For frozen fish, our Tokyo parent can arrange fillets and portions in the size you request. Ask Harmon what it can supply.",
      ja: "東京の親会社では、|冷凍魚の|フィレや切り身を|ご希望のサイズで|手配できます。|グアムでの|取り扱いに|ついては、|当社に|お問い合わせください。",
    },
  },
  {
    id: "seasonings",
    group: "food",
    name: { en: "Seasonings", ja: "調味料類" },
    short: { en: "Seasonings", ja: "調味料" },
    detail: { en: "Japanese, Korean, Chinese and Western.", ja: "和食・|韓国料理・|中華料理・|西洋料理用。" },
    parent: {
      en: "Our Tokyo parent exports Japanese, Korean, Chinese and Western seasonings. Ask Harmon what it can supply.",
      ja: "東京の親会社では、|和食・|韓国料理・|中華料理・|西洋料理用の|調味料を|輸出しております。|グアムでの|取り扱いに|ついては、|当社に|お問い合わせください。",
    },
  },
  {
    id: "drinks",
    group: "food",
    name: { en: "Drinks & tea", ja: "飲料" },
    short: { en: "Drinks & tea", ja: "飲料" },
    detail: { en: "Coffee, tea and children’s drinks: liquid, powder or tea bags.", ja: "コーヒー・紅茶・|お子様向けの|飲料など。|液体・|粉末・|ティーバッグ。" },
    parent: {
      en: "Our Tokyo parent exports coffee, tea and children’s drinks. Ask Harmon what it can supply.",
      ja: "東京の親会社では、|コーヒー・|紅茶・|お子様向けの|飲料などを|輸出しております。|グアムでの|取り扱いに|ついては、|当社に|お問い合わせください。",
    },
  },
  {
    id: "snacks",
    group: "food",
    name: { en: "Snacks & cakes", ja: "お菓子" },
    short: { en: "Snacks & cakes", ja: "お菓子" },
    parent: {
      en: "Our Tokyo parent exports snacks and cakes. Ask Harmon what it can supply.",
      ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いに|ついては、|当社に|お問い合わせください。",
    },
  },
  {
    id: "kitchen",
    group: "goods",
    name: { en: "Kitchen equipment & utensils", ja: "厨房機器・|キッチン備品" },
    short: { en: "Kitchen equipment", ja: "厨房機器" },
    parent: {
      en: "Our Tokyo parent exports kitchen equipment and utensils. Ask Harmon what it can supply.",
      ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いに|ついては、|当社に|お問い合わせください。",
    },
  },
  {
    id: "foodpack",
    group: "goods",
    name: { en: "Plastic food containers", ja: "プラスチック|容器" },
    short: { en: "Food containers", ja: "食品容器" },
    parent: {
      en: "Our Tokyo parent exports plastic food containers. Ask Harmon what it can supply.",
      ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いに|ついては、|当社に|お問い合わせください。",
    },
  },
  {
    id: "daily",
    group: "goods",
    name: { en: "Daily goods", ja: "日用雑貨" },
    short: { en: "Daily goods", ja: "日用雑貨" },
    parent: {
      en: "Our Tokyo parent exports daily goods. Ask Harmon what it can supply.",
      ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いに|ついては、|当社に|お問い合わせください。",
    },
  },
  {
    id: "hotel",
    group: "goods",
    name: { en: "Hotel room supplies", ja: "業務用客室備品" },
    short: { en: "Hotel room supplies", ja: "客室備品" },
    parent: {
      en: "Our Tokyo parent exports hotel room supplies. Ask Harmon what it can supply.",
      ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いに|ついては、|当社に|お問い合わせください。",
    },
  },
  {
    id: "seasonal",
    group: "goods",
    name: { en: "Seasonal goods", ja: "季節用品" },
    short: { en: "Seasonal goods", ja: "季節用品" },
    parent: {
      en: "Our Tokyo parent exports seasonal goods. Ask Harmon what it can supply.",
      ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いに|ついては、|当社に|お問い合わせください。",
    },
  },
];

export const line = (id: GoodsId) => LINES.find((entry) => entry.id === id)!;

/** Prawns, squid and roe aren't filleted. Asked about by name, their line leaves out the sentence about cutting fish to size. */
/** For a card that goes by what they asked for, because the line's own words name something they ruled out. */
export const THIS_LINE: Pair = {
  en: "Our Tokyo parent exports this line. Ask Harmon what it can supply.",
  ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いに|ついては、|当社に|お問い合わせください。",
};
export const UNCUT: Pair = {
  en: "Our Tokyo parent exports frozen fish and seafood. Ask Harmon what it can supply.",
  ja: "東京の親会社が|輸出している|品目です。|グアムでの|取り扱いに|ついては、|当社に|お問い合わせください。",
};
