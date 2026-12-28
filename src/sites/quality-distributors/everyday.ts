/** The commonest English words. They mean what they say, so none is taken for a misspelled food: "better" isn't butter. */
export const EVERYDAY = new Set(
  (
    "kid kids guests customers wat wut cheaper cheapest whichever whatever whoever sooner soonest newer newest bigger biggest smaller smallest nearest fewer lighter heavier party wedding brunch buffet lunch dinner " +
    "a able about above account across act action actual add addition adjective afraid africa after again against age ago agree air all allow almost alone " +
    "along already also although always am america among amount an and angle animal another answer any anything appear april are area arm army around " +
    "arrive art as ask at august away baby back bad ball bank base be bear beat beautiful became because become bed been before began begin behind being " +
    "believe bell belong below beside best better between big bill bit black block blood blow blue board boat body bone book born both bottom bought box " +
    "boy branch brand break bright bring british broken brother brought brown budget building built burn business but buy by call came can cannot capital " +
    "captain car care careful carry case cat catch cattle caught cause cell cent center century certain chance change chart cheap check chief child " +
    "children choose church circle city class clean clear climb close clothes cloud coast cold color column come common company compare complete compound " +
    "condition consider consonant contain continue control cook cool copy corner correct cost cotton could couldnt count country couple course cover create " +
    "credit crop cross crowd cry current customer cut dance dark day dead deal death december decide decimal deep delivery describe desert design detail " +
    "determine develop dictionary did die difference different difficult direct direction discount discover distance divide division do doctor does dollar " +
    "done door down dozens draw drawing dress drive drop dry during each ear early earth east easy eat edge effect eight either electric element else end " +
    "energy engine england english enjoy enough enter entire equal equation especially europe even evening event ever every everyone everything exactly " +
    "example except exciting exercise expect experience experiment explain express eye face fact factor factory fair fall family famous far farm farmer " +
    "fast father fear february feel feeling feet fell felt few field fig fight figure fill finally find fine finger finish fire first fit five flat floor " +
    "flow flower fly follow food foot for force forest form forward found four fraction france free french fresh friday friend from front full fun game " +
    "garden gas gave general get girl give glass go god gold gone good got government grass great greek green grew ground group grow guess guest gun had " +
    "hair half hand happen happy hard has hat have he head hear heard heart heat heavy held help her here high hill him himself his history hit hold hole " +
    "holiday home hope horse hot hour house how however huge human hundred hunt i ice idea if important in inch include increase indian indicate industry " +
    "information insect inside instead instrument interest interesting into invoice iron is island it its itself january japanese job join july jump june " +
    "just keep kept key kill kind king knew know known lady lake land language large last later laugh law lay lead learn least leave led left leg length " +
    "less let lets letter level lie life lift light like line list listen little live locate long look lost lot loud love low machine made main major make " +
    "man manager many map march mark match material matter may maybe me mean measure meet melody member men menu message metal method middle might mile " +
    "million mind minute miss modern molecule moment monday money month moon more morning most mother mountain mouth move movement much music must my name " +
    "nation natural near necessary need never new next night no nor north northern nose not note nothing notice noun november now number numeral object " +
    "observe ocean october of off offer office often oh old on once one only open opposite or order other our out outside over own oxygen page paint pair " +
    "paper paragraph park part particular party pass past pattern pay payment people per perhaps period person phrase pick picture piece pieces place plain " +
    "plan plane planet plant play please plural poem point pole poor position possible pound power practice prepare present president pretty price print " +
    "probably problem process produce product property provide pull push put question quick quiet quite quote race radio rain raise ran rather reach read " +
    "ready really reason received record red region remain remember repeat report represent rest result return rhythm rich ride right ring rise river road " +
    "rock roll room root rope rose round row rule run safe said sail sale same sand sat saturday save saw say scale school science scientist score sea seat " +
    "second section see seed seem seen sell send sense sent sentence separate september serve serves serving servings set settle seven several shall shape " +
    "sharp she ship shoe shop short should shoulder shout show shown side sight sign silent similar simple since sing single sir sister sit six size skin " +
    "sky sleep slow small smell smile snow so soft soil soldier solution solve some someone something sometimes son song soon sound south southern space " +
    "speak special speed spell spot spread spring square stand star start state statement stay steel step stick still stone stood stop store story straight " +
    "strange stream street stretch string strong student study subject substance such suddenly suffix suggest sum summer sun sunday supplier supply suppose " +
    "sure surface surprise swim symbol system table tail take talk tall teacher team tell temperature ten term test than that the their them themselves " +
    "then there these they thick thin thing think third this those though thought thousand three through thursday thus tie time tiny to today together told " +
    "tone tonight too took tool top total touch toward town track trade train travel tree triangle trip trouble truck true try tube tuesday turn two type " +
    "uncle under underline understand unit until up upon us use usually valley value various verb very view village visit voice vowel wait walk wall want " +
    "war warm was wash washington wasnt watch wave way we wear weather wednesday week weekend weight well went were west western what wheel when where " +
    "whether which while white who whole whose why wide wife wild will win wind window winter wire wish with within without woman women wonder wont wood " +
    "word work worker world would wouldnt write written wrong wrote yard year yellow yes yesterday yet you young your yourself"
  ).split(" "),
);
