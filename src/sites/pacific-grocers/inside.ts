/**
 * A "no" to what's in a can or a bottle. We print no ingredients, so nobody here can say which of them is free of it, and the
 * answer is Ask. A "no" to a flavor leaves out what the maker's own label says has that fruit in it, too.
 */
const FRUIT = String.raw`(?:mangos?|mangoes|strawberr(?:y|ies)|watermelons?|lemons?|limes?|pears?|apples?|pineapples?|cherr(?:y|ies)|kiwis?|grapes?|peach(?:es)?|oranges?|berr(?:y|ies)|fruits?(?!\s*punch))`;
const FOOD = String.raw`(?:${FRUIT}|chicken|beef|pork|meats?|turkey|soy|sugar|dairy|milk|nuts?|corn|wheat|gluten|egg)`;
const STUFF = String.raw`(?:ingredients?|pur[eé]e[sd]?|pulp|nectar|concentrates?|extracts?|flavou?rings?|sweeten(?:ers?|ed|ing)|sugars?|syrup|hfcs|sucralose|aspartame|stevia|dyes?|colou?rings?|food colou?rs?|caffeine|preservatives?|additives?|fillers?|by-?products?)`;
const NOT = String.raw`(?:no|not|non|without|w\/o|zero|0|minus|skip|avoid(?:ing)?|hold|leave out|(?:can['’]?t|cannot|can not|do(?:es)?(?:n['’]?t| not)) (?:have|contain|want|like|do|eat|drink|include))`;
const BETWEEN = String.raw`(?:(?:any|the|more|added|extra|artificial|natural|real|fresh|other|kind of|type of|trace(?:s)? of|high|fructose|corn|red|yellow|blue|food|fruit|and|or|of|cane)\s+)*`;
/** An item by its own name has the word in it too: "no Mucho Mango juice", "no Fruit Punch juice". */
const NOT_ITS_NAME = String.raw`(?<!\b(?:mucho|chicken|beef)\s+)`;
const WITHIN: RegExp[] = [
  // "No mango ingredients", "without any mango purée", "no added sugar", "no artificial sweeteners"
  new RegExp(String.raw`\b${NOT}\s+${BETWEEN}(?:${FOOD}(?:\s*(?:,|\/|or|and|&)?\s*${FOOD})*\s+)?${BETWEEN}${STUFF}(?![\p{L}])`, "iu"),
  // "No mango at all", "no strawberry in it", "no mango of any kind", "with no mango inside"
  new RegExp(String.raw`\b${NOT}\s+${BETWEEN}${FRUIT}(?:\s*(?:or|and|&|\/)\s*${FRUIT})*\s+(?:juice\s+)?(?:please\s+)?(?:at all|whatsoever|inside|content|in (?:it|them|there|any|the (?:drink|juice|bottle|can|ingredients|mix))|of any (?:kind|sort)|(?:on|in) the label)\b`, "iu"),
  // "Without any mango", "no any mango"
  new RegExp(String.raw`\b${NOT}\s+any\s+(?:\p{L}+\s+)?${NOT_ITS_NAME}${FRUIT}\b`, "iu"),
  // "Nothing with mango in it", "no onions in it"
  new RegExp(String.raw`\b(?:nothing|none|not (?:any|the) ones?)\s+(?:with|that has|having|containing)\s+(?:\p{L}+\s+){1,3}(?:in (?:it|them)|inside)\b|\b(?:no|without|zero)\s+(?:any\s+)?\p{L}{3,}\s+(?:in (?:it|them)|inside)\b`, "iu"),
  // "Mango free", "free of mango"
  new RegExp(String.raw`\b${FRUIT}[\s-]*free\b|\bfree (?:of|from)\s+${BETWEEN}${FRUIT}\b`, "iu"),
  // "Can't have mango", "doesn't have mango", "not made with mango", "contains no mango", "has no mango"
  new RegExp(String.raw`\b(?:can['’]?t|cannot|can not|must ?n['’]?t|should ?n['’]?t|never|do(?:es)?(?:n['’]?t| not)) (?:have|eat|drink|do|take|tolerate|contain|include|use)\s+${BETWEEN}${FRUIT}\b`, "iu"),
  new RegExp(String.raw`\b(?:contain(?:s|ing)?|ha(?:s|ve|ving)|got|made (?:with|from|of)|made)\s+(?:no|zero|without)\s+${BETWEEN}${FRUIT}\b|\bnot (?:made|mixed|sweetened|flavou?red|colou?red) (?:with|from|of)\b`, "iu"),
];
/** "No mango juice", "without fruit juice", "no juice". Beside a drink it's what's in the bottle. Beside a can of meat it's a drink they don't want. */
const JUICE = new RegExp(String.raw`\b${NOT}\s+${BETWEEN}(?:${NOT_ITS_NAME}${FRUIT}\s+)?(?:juices?(?!\s*(?:box|pack|pouch))|fruits?(?!\s*punch))\b`, "iu");
/** "We have no mango, send 2 cases", "you don't have any mango?": the shelf is short of it. */
const NONE_LEFT = /\b(?:we|i|you|u|they|store|shelf|shelves)(?:['’](?:ve|re|m))?\s+(?:\p{L}+\s+)?(?:do ?n['’]?t (?:have|got|carry)(?: any)?|(?:have|has|got|had|carry)(?: got)? (?:no|zero))\b/giu;
export function asksNoneInside(line: string, drinks: boolean): boolean {
  const typed = line.replace(NONE_LEFT, " ");
  return WITHIN.some((way) => way.test(typed)) || (drinks && JUICE.test(typed));
}

/**
 * For leaving out, and never shown: the fruit each drink lists. The Tall Boys are from the maker's pages, read December 29, 2026.
 * The maker has no page for the Golden Bear can, so it goes by the flavor in its name and by what a food label site copies from
 * the can.
 * drinkarizona.com/products/fruit-punch-20oz-tallboy, /watermelon-20oz-tallboy, /mucho-mango-20oz-tallboy
 */
const HOLDS: Record<string, string> = {
  "arizona-fruit-punch": "pear mango apple pineapple cherry strawberry",
  "arizona-watermelon": "pear mango pineapple kiwi watermelon cherry",
  "arizona-mucho-mango": "mango pear",
  "arizona-golden-bear": "strawberry lemon pear",
};
export const holds = (id: string, fruit: string): boolean => (HOLDS[id] ?? "").split(" ").includes(fruit);
const ONE: Record<string, string> = { mangos: "mango", mangoes: "mango", strawberries: "strawberry", watermelons: "watermelon", pears: "pear", apples: "apple", pineapples: "pineapple", cherries: "cherry", kiwis: "kiwi", lemons: "lemon" };
export const asOne = (word: string): string => ONE[word] ?? word;
/** "AriZona, no cherry": a fruit that isn't one of our flavors can only be about what's in the bottle. */
export const refusesFruit = (typed: string): boolean => new RegExp(String.raw`\b${NOT}\s+${BETWEEN}${FRUIT}\b`, "iu").test(typed);
