/**
 * How people text a bakery, for telling a plain order from a sentence we may have misread (`doubtful` in search.ts).
 * The kit knows general ordering words. These are the ones it doesn't have. They're words only: nothing here lists or hides an item.
 */

/**
 * How people ask a bakery for things: who it's for, what's written on it, what the shop is asked about. The kit doesn't
 * know these. None of them can turn a sentence around, and none may be added that can.
 */
export const ASKED_WITH = (
  "son sons daughter daughters wife wifes husband husbands mom moms mommy mama mother mothers dad dads daddy papa father fathers parents grandma grandmas grandpa grandpas grandmother grandfather nana nanas tata " +
  "tatas lola lolas lolo lolos tita titas tito titos auntie aunties aunt uncle uncles sister sisters brother brothers cousin cousins niece nephew girlfriend boyfriend boss bosss coworker coworkers classmates " +
  "neighbor toddler toddlers ppl pax feed feeds happy first retirement promotion merienda reveal write writes writing written says saying name names wording decorated decorate decorating decoration decorations flower flowers floral hibiscus plumeria plumerias orchid orchids roses topping toppings topped topper " +
  "fondant frosted shaped tiered turning turns themed pink rainbow paw patrol bluey mermaid kitty minecraft pokemon barbie elsa sonic notice advance ahead far lead deposit deposits contain contains slicing " +
  "something plant based baseball softball basketball volleyball soccer football caret starter multi reuben cheesesteak cheesesteaks blt grandkids twins role roles bakon aple she he her him his myself himself " +
  "herself everyday rn tn ngayon bukas grad congrats congratulations luck job site work crew nurses shift classroom treat gift gifts surprise surprising celebrating celebrate hosting visiting flying landing " +
  "driving hoping wondering planning craving cravings loves loved obsessed picky hungry cute nice pretty yummy delicious awesome great lovely simple fancy saw seen heard shes hes engaged engagement married " +
  "graduating graduate turned older younger grandson granddaughter roommate roommates classmate teammates folks guy little honeymoon newlyweds random question questions suggestion suggestions suggest recommend " +
  "kinda sorta tryna gonna wanna gotta lemme grabbing grab treating bringing sending feeding eating heading arriving deciding choosing comparing wonder guess hopefully honestly basically literally warm crowd small " +
  "smallish biggish exact exactly nearby neighborhood practice recital performance concert ceremony gathering housewarming sleepover playdate fieldtrip carpool commute errand errands lunchtime dinnertime sunrise " +
  "sunset weekday weekdays afterwards beforehand payday bonus raffle tournament championship season rehearsal choir club book reading study library station crewmates squad unit platoon captain nurse doctors clinic " +
  "salon spa gym yoga dance piano guitar square squares round rounds box boxed stripe stripes sparkle sparkles glitter confetti balloon balloons candle candles diploma cap crown heart hearts star stars dino " +
  "dinosaur dinosaurs shark sharks truck trucks train trains princess unicorn butterfly lego spongebob avengers superman batman spidey moana ariel peppa cocomelon hotwheels anime beautiful prettiest adorable " +
  "gorgeous elegant classy bright pastel pale dusty navy teal turquoise lavender maroon cookout dream dealership drawn dentist said like likes liked ever yet ago area art artist ball bank beach bed bike bit body " +
  "born brief busy camera career center certain choose city clock code common community confirm consider country course crowded culture date decide decided desk director discuss display distance door dress east " +
  "elementary evening example excited exciting expecting experience expert eye face farm fan feel film fit forest general gentle glad goal grand guide hands happen hat hike hiking honest human idea ideas imagine " +
  "important invite invited join joining lake land learn lesson level likely link listen live lives local luau magazine mail medical meet member members memory modern moment moon mountain movies museum music " +
  "nature ocean official painting parade park parking particular partner path perform performing personal photo photos plane play player playing police poem possible prepare prepared present president private " +
  "prize professional program project proud public puppy kitten queen king rain realize receipt receive recent recipe record recovering surgery region relationship relax religious remember remind request result " +
  "rich ride ring road rock room rope rose royal sail schedule scene screen seat secret section seem series serious share shirt shoes shore shoulder side sign singer singing sky smart smile social society soldier " +
  "soldiers solid song sound source space speak speaking speech spelling spirit spot spring stage stair steady story stories street strong studio style subject summery sun sunny support survey swim swimming symbol " +
  "system talent task taxi team technology temple term testing text texture theater thousand ticket tickets title tone topic tour town toy toys track tradition trail tree trees trend true twin uniform unique " +
  "universe useful valley various version view village visit visitor volunteers vote voted walk walking wave weather web west wild win window winner winter wise wish wonderful world yard young zone budget " +
  "tight totally spaced reward elderly softer softest sweeter bestie bf gf bfs gfs fiance fiancee principal pregnant student bunny bunnies cat cats puppies dolphin turtle whale dragon lion tiger bear bears monkey " +
  "elephant giraffe panda koala penguin horse pony jungle safari reserve reserved bridal perfect realistically ranger travel travels spell sudden urge grew peach cream unsliced uncut tiniest quickest fastest " +
  "nicest freshest coupon taste tastes tasty sorry won teams mil fil amazing checking lasts longest camp hoy met dip crust theyre"
).split(" ");

/** "Heyyy", "hiii", "lol", "haha": noise, however long it goes on. */
export const NOISE = /^(?:h+e+y+a*|h+i+|h+e+l+o+|yo+|omg+|lo+l+|lmao+|(?:ha){2,}h?|(?:he){2,}|pl+s+|thx+|ty+|tysm|hm+|u+m+|u+h+|ok|okay|oki|gm|aloha|yay+|wo+w+)$/;

/** Said together these are plain, though one of the words alone might not be: "hold two for me", "everything bagel". */
export const PLAINLY = /^i said\b|(?<!\b(?:has|have|had|got|gotta|needs?|ready) )\bto go\b(?=\s*(?:$|[,.;!?]|for\b|please\b|pls\b))|\bthinking (?:of|about) (?:doing|getting|ordering|having)\b|\blast time (?:we|i) (?:got|had|ordered|bought)\b(?=.*\bstill (?:around|available|there|made|on the menu)\b)|\b(?:are|is) (?:those|these|they|that|it) still (?:around|available|there|made|on the menu)\b|\bwhat else\b|\bin (?:\w+ )?(?:letters|lettering)\b|\b(?:hold|save)\b(?=[^,;.!?]*\bfor (?:me|us)\b)|\bsave (?:me|us)\b|\bright now\b|\beverything (?=bagels?\b)|\bthat (?=(?:feeds?|serves?|says?|looks?)\b)|^does anything\b|\bhot ?dogs?\b|\b(?:our|my) dogs?\b(?! (?:hates?|won|will|can|is))|\bspelling bee\b|\b(?:fly|flying|go|going|come|coming|came|move|moving|head|heading) back (?=(?:to|from|home|on)\b)|\bbefore (?:we|i|they) fly out\b|\bout yet\b|\bretir(?:es?|ing) (?=(?:on|in|this|next|soon|after|\d|mon|tue|wed|thu|fri|sat|sun))|\bless than (?=\d)|\bsending over\b|(?<=\b(?:that|which|it|and|to) says? )[^,;.!?]+|(?<=\bwrite )(?!off\b|out\b)[^,;.!?]+|\bbeen (?=(?:buying|craving|wanting|coming|eating|getting|looking)\b)|\bsince (?:i|we) (?:was (?:little|young|small|a kid)|left (?:guam|home)|moved (?:here|back))\b|\bjust had a baby\b|\bwas called\b|\bhonor roll\b|\btoo late to\b|\bfarewell\b(?! to\b)|\bany (?:way to|chance)\b|\bdrop off\b(?! the\b| your\b)|\bwalk[ -]?ins?\b|\b(?:sweet tooth|book club|real life)\b|\bstill (?=(?:warm|fresh|hot|open|available)\b)|\bearly enough\b|\bput (?=(?:a|an|his|her|our|my|their|both|some|the)? ?(?:names?|photos?|pictures?|words?|writing|message|candles?|age|number)\b)|\bbut (?=(?:how|what|when|where|which|can|could|do|does|is|are|for|only|also|like|in|with|we|i|my)\b)|(?<=\b(?:name (?:is|under)|name's|names|under the name|says?|say|happy \p{L}+|good luck|congrats|way to go) )\p{L}+(?=\s*(?:$|[,.;!?]|(?:in|on)\b))|\bway to go\b|\b(?:sells?|sold|selling) out\b|\border was for\b|\bend of (?:the|my) day\b|(?<=\b(?:get|grab|order) [^,;.!?]{3,40}) to go\b(?=\s*(?:$|[,.!?]))|\bwhats? the wait\b|\b(?:big|small|early) enough\b|\bstill (?=on the menu\b)|\bfarewell (?=(?:party|cake|lunch|dinner|for)\b)|(?<=\b(?:custard|cream|creme|fruit|berry|blueberry|jelly|apple|lemon|donuts?|cake) )filled\b|\bput aside\b(?=[^,;.!?]*\bfor (?:me|us)\b)|\bready to go\b|\bon (?:my|our|the) way\b|\bswing by\b|\bkeeps? asking\b|\bswears? by\b|\bso bad(?=\s*(?:rn\b|right now\b|[,.!?]))|\bdid i miss (?:it|them)\b|(?<=\b(?:any|still have|still got|got any)\b[^,;.!?]{1,40})\bleft\b(?=\s*(?:$|[,.!?]|or\b|today|now|for\b))|(?<=\bwhat time\b[^,;.!?]{1,40})\bcomes? out\b/giu;

/** Something asked for: "need 2 more", "can i get", "how much". */
export const ASKS_FOR = /\d|\b(?:need|want|wants|get|grab|order|have|got|buy|looking|reserve|pick(?:ing)? up|love|craving|how (?:much|many)|is there|are there|is the|are the|can (?:i|we|you)|could|may i|please|pls)\b/i;

/** Words that turn a sentence around. Anything two slips from one of these is never taken for a word of ours. */
export const TURNS = "except accept unless without wout besides minus avoid exclude excluding excepting nothing never neither barring leave hold omit skip cancel allergic instead rather".split(" ");

/** The ones that show the row they rule out when they're misspelled: "any kind execpt ube". */
export const MISSPELLED = "except excepting excluding exclude without unless besides barring".split(" ");

/** Words in a description that say how, not what: "covered in", "topped with". They could be about anything. */
export const NOT_OURS_ALONE = /^(?:cover(?:ed)?|filled|coated|soaked|contains?|available|optional|other|cake|two|three|or)$/;

/** These are never let through as a slip of something else: "hates" isn't "dates", and "stopped" isn't "topped". */
export const ALWAYS_STRANGE = /\b(?:wast(?:e|ed|ing)|hat(?:es?|ed|ing)|skipped|stopped|banned|bor(?:ed|ing)|chok(?:e|ed|es)|fired|stinks?|burned|halted|ending|fasting|leaves|(?:to|please|you) sub|sub (?:out|in|something|it)|out of love|(?<!\b(?:you|u|yall|guys|they|also|still|will|to) )accept)\b/i;

/** News about stock or prices, and not an order: "Received: 3 cases of rye", "no room left for rye". */
export const ABOUT_STOCK = /^\s*(?:received|delivered|used)\s*:|\bno price increases?\b|\b(?:no|any|out of) (?:more )?(?:room|space)(?: left)? for\b/i;
/** A sign or another alphabet can be the whole "no": "❌ ube", "ube 🤮", "ube なし". */
export const NOT_READ = /[^\P{L}\p{Script=Latin}]+|[❌✖✗✘⛔🚫🚯👎🤮🤢🤧😷🙅💀☠🗑🏥💔😡🤬😖😣👋]/u;
