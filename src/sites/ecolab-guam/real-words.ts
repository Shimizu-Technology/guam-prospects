/*
 * Ordinary words that are one or two letters from a word the search knows: "heat" and "head",
 * "live" and "lime". They are never taken for a misspelling. Made from a dictionary;
 * find.test.mjs checks that none of them is changed.
 */
export const REAL_WORDS = new Set(
  `
will well wall walk walks walked wale wales wail waled heard held herd hear hears heal heals heap heaps wind winds wing wings wink wins cloud clouds
actresses adaptives aday additions additively additiver additivers addressed addressee addressees addresser
addressers addressor addressors adductive adoptives agen agens agenty aggresses alay ament aments ammoniate
ammoniates ammonites ammoniumed ammoniumers ammonoids anam anan anans anas andy anent ansay anty argent
argents aromatics asthmatic asthmatics auditive auditiver auditivers auditives autocratic autolytic automatas
automated automater automaters automatical automatin automating automatism automatisms automatist automatize
automatizes automaton automatons automatous autometric away aways axiomatic axiomatics backet ballrooms bard bards
bathrobes bathroomed bathroot bathroots batter batteries batters bawl bawls beach beaches bear beard beards bears
beater beaters beatsters beatters becket beckets beder beders bedotters beed beef beefs beek been beens beeragers
beery bees beet beets beger begers begetters beier beler belter belters bener beners benetters benter bere berer
beres beretters bers beser besetters bester betaer betaers betted betteders betteds bettor bettors bever bevers
beyer bidetters bier biers bitter bitters bizetters bleachers blee bleer bleers blees blench blenches blued bluer
bluet bluets blur blurs boar boars bogard bogards boil boils boll bolls bool bools bord bords botter botters bowel
bowels bowies bowla bowlas bows breach breaches breer breers bretter bretters brilliancies brilliancy brilliant
brilliants broke brokeners broker brokers brokey bucked bucker buckers buretters busket buskets butter butteries
butters byer byers cade cades cadre cadres cage cages cake cakes calcifies came cames canastaer cane canes
canistered cape capes card cards cared carer carers caret carets carey caries carl carls carp carps carr cars cart
carte cartes carts carve carves cary case casuister casuisters cate cates catting cave caves cere ceres chansters
chattings chemical chemically chloramine chloramines chlorates chlordane chlordanes chloride chlorides chlorinate
chlorinates chlorite chlorites chorine chorines chunters clare cleaned cleaninger cleanlier cleanlyer cleanseer
cleanseers cleanser cleansers cleansing clearer clearers clearing clearings clearingy clearring clearwing clearwings
cleating cleaver cleavers cleaving clericals cloches clogger cloggers cloisters clot clothe clothes clots cogged
cointers colorings comforted comforter comforters commercially commercing compartmental compartmented comport
comportment comportments comports concentrated concentrative concentrator concentrators consister constants
constructor contacted contacter contactor conter contract contracts contrails contrasts controler convector
convectors conveners convertor convertors conveyer conveyers core cores coth counted countered counterposes
countesses countries couranter couranters courter courters courtiers couter cruenters cure cures curetting cutteding
cuttering cuttingly cynismers czarister czaristers dada dadas dagga daggas dags dagy dama damas dana dash dashes
dashs data datas deceivers declaimer declaimers decliners decreased decreases deferents deferment deferments degas
degraders degrease degreased degreases delayered delime delimiter delimiters deliverer deliverers deliveresses
delver delvers denimer denimers denimmers dentalers deposable deposables deprivers deprivery derailing deriver
deriverer derivers derivery descale descaled descales descanter descanters despairer despairers destained destiner
destriers detailers detainer detainers detaining detergence detergency detergenter detergenters detergenty determent
determents deterrent deterrents detraining diapenter diapenters dich digresser digressers dink dinks disc discagers
discs diseasing dises dishwater dishwaters dishy disk disks dismalers dispeller dispellers dispelling dispensable
dispensables dispensaries dispensary dispensater dispensaters dispense dispensed dispenseer dispenserer dispensering
dispenses dispersed disperser dispersers disperses dispersing displeasing disponeer disposals disposers disposing
disprovable disputable disputables diss dissenter dissenters dissenting disses distender distenders distending
distrainer distrainers disy divergent divergents doable doubled doubler doublers doublet doublets doubly draftings
dragonflies dragonfly dragonflys drainering draisines drank dranks drappings drattings drinky drisk drunk drunks
dulcimers durainning elicitation elicitations eliminating eliminationer eliminationers eliminative eliminator
eliminators empt energizes equipotent examination examinations exterminate exterminated exterminates extermination
exterminations exterminatory falter falters fanal farce farces felter felters fiaters figuration figurations fileer
filer filers fileter fileters filetters filiation filiations filler fillers filleters filmer filmers filmeters
filterers filtrating filtrationer filtrationers finale finales findal findals finial finials fiter fitter fitters
flam flams flirtation flirtations fliters floer floers flood floods flour flours fluor fluors foal foals foamy fods
fold folds fond fonds fool fools foos foot foots forced forceps forcer forcers forche ford fords fore fores forge
forges form forme formes forms forte fortes freit frit frits fruity gass glads glams glans glanses glasswork
glassworks glasswort glassworts glassy gloss glosses grass grasses greased greaser greasers greases greave greaves
hads handy handys hank hanks hans hanses hany hardy hardys hare hared hares haring hark harks harm harms harn harp
harps harr harrs hart harts harv heady heal heals heap heaps hear hears heat heats heed heeds heigh heiring henad
hend herd herds hering hexad hexads hiding hieing hight hiking hind hinds hirelings hiving hoard hoards hoars hoers
horses hosel hosels hostel hostels hoted hotely hoter hoters hour houri houris houses hovel hovels hugh hurds
hydration hydrations hygiened hygiener hygieners hygienics ibis ibises imis indentation indentations infect infects
infeudation inject injects insert inserts inset insets inspect inspects intelligencer intelligencers intelligent
intelligenter intelligenters intelligents interlacing interlinking interlocaling interlocating interlockering
interlooping interloping interloting interstation interstations interworking ipil iris irises kitcheners laking lame
lames larger largo largos larve larves leading leadings leafing leaning leanings leaping learnings leas leased
leaser leasering leasers leases leash leashes leashing leasinger leasingers leasingy least leasting leasts leave
leaves leaving leavings leking lekking lensing lessing leysing lice lices lien liens life lifes like liken likens
likes lile limb limbs limed limen limens limer limers limey limeys limmus limn limns limo limos limp limps lims limu
limy linden lindens line linea lineas lined lineds liner liners lines linin linn linns linon linons linten lire
lires lite lites litus live liven livens lives mace maces machaners machin machinate machinates machined machinelies
machiner machineries machinery machinist machinists machins machiny malineses malting maltings managementals
managementer managementers managementy mangal mantal mantals mantlings manualers manuel manul marchites marting
masting matchings mating matings mattering mazutting meal meals meatting medal medals mental mentals meta metad
metads metaly metas metel metting meuse mica micas miche miches mick micks mico micos mide mides mike miked mikes
mile miled miles mime mimed mimes mince minces mine mined mines mire mired mires mise mite mites mitting mixen
mixens mixer mixers mixes moise moose morse motting moule moules mous moused mouser mousers mouses mousey mousse
mousses mousy mufti muftis mult muse mutting oases orage orages orangeers oranger orangers orangey outranges pacer
pacers pacs pads pager pagers paier pains pais paler palers palish palper palpers pals pamer pamper pampers pams
pand pane paner paners panes pang pangs pank panks panos panse pansy pant pants paons papaer papaers pape papeies
papery papes papey paps paragrams parer parers pars parses pass passes past pasts pater paters pats pauper paupers
paus pauses paver pavers pawer pawers pawns paws payer payers pays peans peat peats pelt pelts pens pent pents pert
perts pesa pesas peses peso pesos peste pestes pesty pesy pets phantasmic phots pins piper pipers pist pists pits
plans plots plower plowers pober poder poders pods poer poes poets poher pohers pois poises poker pokers polder
polders poler polers polis polises polisheds polishers polishy pols polts ponder ponders poner pons ponts poper
popers popish pops porer porers ports poser posers poses poss posses post posts pote poter poters potes pott potts
poty pouts powderers powdery pows precise premieres premised premises premiss premisser premissers premisses prest
prests previse problemed problemer problemers problemy programer programers programma programmas programy promise
promisees promisers publishes puns purposed purposely purposes purposive puts quad quads qualifies qualify quan
quant quantities quants quart quarts quas quay quays quit quits race races rach raches racky racy rage rages raia
raias raid raids raif rain rains rais raises rance rances rane ranes rang ranged rangeds ranger rangers rangle
rangles rangs rangy rank ranks rant rants rauk rauks raul reach reaches reck recks recover recoveries recovers rect
rectal rects reet reets refillers reft reit reits rekill remockers remoppers remorders remoter removaler removalers
remove removed removes renal rend rends renes renet renets renk rentables renty renu repairers report reports
reprovers resolvers resorb resorbs resorters resorty rest restproof rests retort retorts rets revolvers rial rials
rick ricks rident rill rills rine rines ringe ringes rinsed rinser rinsers rinses rise roam roams rock rocks
rodenters roil roils role roles rolf rood roods roof roofs rook rooks roomy root roots ruck rucks rull rulls runt
runts sading safely saging sail sails sain sains saking sale sales saling saltation saltations salteners salver
salvers salving sanitize sanitized sanitizes sank sanks saps saring satiation satiations satieties satin sating
satins sawing saying sayings scala scald scalds scaled scaler scalers scalp scalps scaly scap scape scapes scare
scares schout scoot scoots scot scots scott scour scours scrip scrips scut scuts sedations seed seeds sensitizer
sensitizers shale shales shall shaving shavings shingle shingleds shinglers shingles shortener shorteners shot shots
shout shouts siak sick sicks silk silker silkers silks siller sillers siloer siloers sils siltation siltations
silter silvereds silverers silvern silverns silvery sina sinas sind sindle sinds sine sines sing singe singes
singled singler singlers singlet singlets singly sings sinh sins sinus siny situation situations skaff skeel skeels
skil skils skink skinks slain slap slaps slaving sleed slid slids slink slinks sliver slivers sloke slot slots smalt
smalts smeed smell smells smoked smoker smokers smokey smokies smoky smote smout snap snaps sneed snoke snokes snot
snots snout snouts soak soaks soam soapy soar soars sods sody sofa sofas softened soja sojas soka sola solas sold
soldi soldis solds soled soli solidi solidus solidy solied solio solios solis sols solver solvers soma somas songles
soot soots sops sora soras sorda sordas sortation sorteders sorterers sots soul souls soup soups soving soya soyas
spaeed spale spales spall spalls spat spats spay spays sped speds speedy speel speels speen speer spend spends spet
spets spewed spexed spied spink spinks spit spits splay splays spoil spoils spoke spokes spoot spor spors sport
sports spoty spout spouts sprad sprat sprats spreed springles spry stadion stadions staginess staia staid staidness
staidnesses stainlessly staio stair stairs stale stales stalkless stall stallions stalls stamin stamins stampless
stan stap starn starns stasimons stateless stationed stationer stationers staun staveless staving stavings steal
steals steed steeds steek steely steen steens steep steeps steer steers stein steins stele steles stell stells
stevel stevels stiff stiffs stingless stink stinks stoff stoffs stoke stokes stolid stot stots stout stoutener
stouteners stouts strain strains strap straps stray strays streel stria strias striation striations strid strids
strig strigoses strigs stringless stripe stripes stript stripy strit strits strop strops stuff stuffs subface
subfacies sudations sunk sunks superlies supples supplices supplied supplier suppliers surat surats surfaced
surfacer surfacers surplices swain swains swale swales swap swaps swingle swingles swot systemeds systemers
systemics systemy tamp tamps tarnishes tasting tastings teat teats technical technicals technicist technicists
technicon technicons teest teests teet teethings teets telt telting telts temperate temperateer temperateers
temperaters temperates temperatured temperaturer temperaturers tempi tempis tempo tempos tempt temptings tempts
tempy tent tenting tents terminate terminates termine terminers termines termiter termiters termtimes terp terps
testa testas teste testeding testering testes testifies testinger testingers testis testising testy teting text
texting texts theisting thermite thermites though through throughs toil toiled toiler toilers toilettes toils toll
tolls tols took toom toon toons toop toot toots tost toucherer tough toughs towed tower towers trailing trailings
traipsing trappings travising treatmenty trest tresting trining trowel trowels tump tumps turloughs tysting
underbounder underbounders underchanters undercoater undercoatters undercrusters undercutter underpointer
underpointers urial urinalers urinaries vinegary vineyards wader waders wafer wafers waft wafter wafters wafts wager
wagers waif waifs wail wails wain wains waist waists waiter waiters waker wakers waler walt walter want wanter
wanters wants wardrooms warerooms wart warts wases washy wasp wasping wasps wast waster wasters wasting watchings
watery wats watt watts waver wavers waxer waxers weter weters whippings whit whits wice wide wides wife wifes wifing
wile wiles wiling wime wimping wine wines wining wiped wiper wipers wire wires wiring wirings wise wish wishes
wishing wising wite wites wits wive wives wiving writ writs
both bash batch batches bathe bats bate beth bench benches beech belch beachy guess guesses gust gusts cram creak creamy crease poll polls polo
poor poop poof pooh sift sifts softy sort sorts server servers swerve serge taster tasty tasted tate
still stills spell spells spelled spiel spiels spile skill skills skilled shill shills sill sills swill swills stilled
spilt slash slashes slashed slasher splosh shin shins sken skid skids skim skims skip skips skit skits skein skeins
skis spin spins spun dank exes eyed eves ewes emes shallow shallows shallower sallow scalloped scallops burring
burying barring burling bunting busting buried burled burner burners burnet burred barred borned bused bursting
accidental accidentals burden burdened burdens burlap spiller
`
    .trim()
    .split(/\s+/),
);
