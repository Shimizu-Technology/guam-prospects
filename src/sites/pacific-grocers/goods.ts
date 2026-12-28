import { list } from "./places.ts";

/** Things a store, a kitchen or a hotel orders. Only these, or a thing with an amount beside it, are named back as more they asked for. A name, a door or a greeting isn't one. */
const GOODS = list(
  "rice flour sugar salt pepper oil vinegar sauce sauces shoyu soy ketchup mustard mayo mayonnaise syrup honey jam jelly butter margarine lard cheese milk cream yogurt egg eggs bread buns bun rolls tortilla tortillas noodle noodles ramen udon pasta spaghetti macaroni mac cereal oats oatmeal " +
    "beef pork chicken turkey ham bacon sausage sausages hotdog hotdogs franks steak ribs brisket oxtail lamb duck fish tuna salmon sardines mackerel shrimp crab squid spam corned longanisa tocino bologna salami pepperoni jerky patties wings thighs drumsticks fillets " +
    "apple apples banana bananas orange oranges lemon lemons lime limes grape grapes pineapple peach peaches pear pears mango mangoes papaya coconut berries strawberries taro yam yams potato potatoes onion onions garlic ginger tomato tomatoes lettuce cabbage carrot carrots celery cucumber broccoli spinach corn beans bean peas mushrooms olives pickles kimchi tofu " +
    "chips crackers cookies cookie candy candies chocolate gum popcorn nuts peanuts snacks snack cake cakes donuts pancake pancakes waffles pudding gelatin soup soups broth chili ravioli stew salsa dip gravy spice spices seasoning adobo curry furikake kelaguen lumpia siopao " +
    "water soda sodas juice juices coffee tea beer wine liquor sprite coke pepsi fanta gatorade powerade redbull monster milo tang coca cola lemonade creamer ice " +
    "cup cups lid lids straw straws plate plates bowls fork forks spoon spoons knives napkin napkins towel towels tissue tissues paper foil wrap bags bag boxes box containers container trays gloves glove aprons skewers toothpicks utensils cutlery styrofoam " +
    "soap detergent bleach cleaner cleaners disinfectant sanitizer sponge sponges mop mops broom brooms bucket trash liners wipes degreaser shampoo toothpaste diapers batteries charcoal lighter propane lysol tide dawn windex pinesol downy ajax febreze pledge charmin bounty kleenex " +
    "hormel libbys delmonte dole heinz kraft campbells nestle kikkoman pringles doritos cheetos lays oreo ritz folgers nescafe lipton budweiser heineken corona",
);
export const isGoods = (word: string) => GOODS.has(word) || GOODS.has(word.replace(/s$/, ""));
