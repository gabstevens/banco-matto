#!/usr/bin/env python3
"""
Compile beginner-friendly A0/A1 bilingual Italian-English dictionary metadata
(`src/data/wordDetails.json` + `public/wordDetails.json`) for all 76 nouns and
14 adjectives, merging curated real-world photo references from Wikimedia.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
CATALOG_PATH = ROOT / "src" / "data" / "catalog.json"
PHOTOS_MANIFEST_PATH = ROOT / "scripts" / ".cache" / "photos-manifest.json"
OUT_SRC_PATH = ROOT / "src" / "data" / "wordDetails.json"
OUT_PUB_PATH = ROOT / "public" / "wordDetails.json"


# Curated A0/A1 learner dictionary records:
# (phoneticGuide, pronunciationTip, enDefinition, itDefinition, [(it, en), ...], memoryHook)
NOUN_ENTRIES: dict[str, tuple[str, str | None, str, str, list[tuple[str, str]], str]] = {
    "pizza": (
        "PIT-tsa",
        "Double 'zz' is pronounced like 'ts' in 'cats', not like English 'z'.",
        "Baked flatbread topped with tomato sauce, melted mozzarella, and herbs.",
        "Un piatto rotondo con pomodoro e mozzarella.",
        [
            ("Prendo una pizza margherita, per favore.", "I'll take a margherita pizza, please."),
            ("La pizza è appena uscita dal forno!", "The pizza just came out of the oven!"),
        ],
        "Notice 'pizza' stays lowercase in Italian, and becomes 'pizze' in the plural.",
    ),
    "mela": (
        "ME-la",
        "The stressed 'e' is closed and clean, like the 'ay' in 'say' without the glide.",
        "Crisp round fruit with red, green, or yellow skin from an apple tree.",
        "Un frutto rotondo, dolce e croccante.",
        [
            ("Vorrei due mele rosse per la torta.", "I'd like two red apples for the cake."),
            ("Mangio una mela fresca ogni mattina.", "I eat a fresh apple every morning."),
        ],
        "Think of 'marmalade' or 'melon'—classic Italian feminine noun (-a -> -e).",
    ),
    "pane": (
        "PA-ne",
        "Every vowel is pronounced clearly, including the final '-e' (PAH-neh).",
        "Baked loaf made from flour and water, a staple on every Italian table.",
        "Un alimento morbido fatto con farina e forno.",
        [
            ("Avete del pane caldo stamattina?", "Do you have any warm bread this morning?"),
            ("Compro sempre un po' di pane dal fornaio.", "I always buy some bread from the baker."),
        ],
        "Same root as English 'companion' (someone you share bread with) and 'panini'!",
    ),
    "gatto": (
        "GAT-to",
        "Hold the double 'tt' briefly (gat-to) before releasing the 't'.",
        "Small furry pet with whiskers that purrs and chases mice.",
        "Un piccolo animale domestico con i baffi.",
        [
            ("Il gatto nero dorme sempre al sole.", "The black cat always sleeps in the sun."),
            ("Ho visto due gatti davanti al banco.", "I saw two cats in front of the stall."),
        ],
        "Double consonants change meaning in Italian—always give both 't's a beat!",
    ),
    "cane": (
        "KA-ne",
        "'c' before 'a' makes a hard 'k' sound; finish clearly with '-ne'.",
        "Friendly loyal four-legged pet known as humanity's best friend.",
        "Un animale fedele che abbaia e gioca.",
        [
            ("Il mio cane ama correre in piazza.", "My dog loves running in the piazza."),
            ("Quel cane piccolo è molto simpatico!", "That small dog is very friendly!"),
        ],
        "Like 'canine' in English! Even though it ends in '-e', 'cane' is masculine ('il cane').",
    ),
    "caffe": (
        "kaf-FÈ",
        "Double 'ff' plus a grave accent on the final 'è' shifts the stress right to the end.",
        "Rich dark roasted brew, usually served short as espresso at an Italian bar.",
        "Una bevanda scura e calda molto forte.",
        [
            ("Prendo un caffè caldo al bancone.", "I'll have a hot coffee at the counter."),
            ("Due caffè caldi, per favore!", "Two hot coffees, please!"),
        ],
        "Words ending in an accented vowel ('caffè') never change in the plural: 'due caffè'.",
    ),
    "ombrello": (
        "om-BREL-lo",
        "Drop the 'o' with definite article: \"l'ombrello\". Give double 'll' a clear pause.",
        "Folding fabric canopy held over your head to stay dry in rain or shade.",
        "Un oggetto che protegge dalla pioggia.",
        [
            ("Porto un ombrello blu perché piove.", "I'm bringing a blue umbrella because it's raining."),
            ("Oh no, questo ombrello è rotto!", "Oh no, this umbrella is broken!"),
        ],
        "Literally from Italian 'ombra' (shade)—originally for sun, just like 'parasol'!",
    ),
    "chiave": (
        "KYA-ve",
        "'ch' is ALWAYS hard like 'k' (never 'ch' as in 'cheese'), blending 'kyah-veh'.",
        "Small cut metal tool used to unlock a door, lock, or suitcase.",
        "Un oggetto di metallo per aprire la porta.",
        [
            ("Dove ho messo la chiave di casa?", "Where did I put the house key?"),
            ("Servono tre chiavi per questo portone.", "Three keys are needed for this gate."),
        ],
        "Italian 'chi' = 'ky' (like musical 'key'). Also means musical clef/key!",
    ),
    "libro": (
        "LEE-bro",
        "Crisp rolled or tapped 'r' between 'b' and 'o'.",
        "Bound collection of printed or blank pages held between covers.",
        "Pagine scritte insieme per leggere o studiare.",
        [
            ("Leggo un libro vecchio prima di dormire.", "I read an old book before sleeping."),
            ("Ho comprato due libri nuovi in centro.", "I bought two new books downtown."),
        ],
        "Think of English 'library'—both come from Latin 'liber'!",
    ),
    "fragola": (
        "FRA-go-la",
        "Stress falls on the FIRST syllable (FRA-go-la), not the middle.",
        "Sweet bright-red berry dotted with tiny golden seeds.",
        "Un frutto rosso, dolce e piccolo.",
        [
            ("Vorrei tre fragole mature, grazie!", "I'd like three ripe strawberries, thanks!"),
            ("Il gelato alla fragola è il mio preferito.", "Strawberry gelato is my favorite."),
        ],
        "Sounds like 'fragrant'—because ripe Italian strawberries smell amazing!",
    ),
    "banana": (
        "ba-NA-na",
        "Unlike English, every 'a' stays bright and open: bah-NAH-nah.",
        "Curved yellow tropical fruit with a soft sweet inside.",
        "Un frutto giallo, lungo e dolce.",
        [
            ("Metto una banana fresca nello zaino.", "I put a fresh banana in my backpack."),
            ("Compriamo due banane per la merenda.", "Let's buy two bananas for a snack."),
        ],
        "Spelled identically in English and Italian—just keep the vowels crisp!",
    ),
    "chitarra": (
        "ki-TAR-ra",
        "'ch' is hard 'k', and double 'rr' rolls slightly longer than a single 'r'.",
        "Six-stringed wooden musical instrument played by plucking or strumming.",
        "Uno strumento musicale con sei corde.",
        [
            ("Suona una vecchia chitarra in piazza.", "He plays an old guitar in the square."),
            ("Mi piace molto il suono della chitarra.", "I really like the sound of the guitar."),
        ],
        "Remember: Italian swaps 'gu-' for 'ch-' ('ki-TAR-ra'), same family as 'guitar'.",
    ),
    "torta": (
        "TOR-ta",
        "Clear tapped 'r' and crisp 't' with an open 'o'.",
        "Sweet baked dessert for birthdays, breakfast, or afternoon tea.",
        "Un dolce al forno per feste e compleanni.",
        [
            ("Questa torta calda profuma di limone.", "This warm cake smells like lemon."),
            ("Prepariamo una grande torta per domenica!", "Let's make a big cake for Sunday!"),
        ],
        "Like a French 'tarte' or English 'torte'—any baked cake or tart in Italy!",
    ),
    "gelato": (
        "je-LA-to",
        "'ge-' makes a soft English 'j' sound (like 'gem'); never hard 'g'.",
        "Slow-churned Italian ice cream, denser and silkier than standard ice cream.",
        "Un dolce freddo e cremoso molto amato.",
        [
            ("Due gelati freddi al pistacchio, per favore.", "Two cold pistachio gelatos, please."),
            ("D'estate mangio il gelato quasi ogni giorno.", "In summer I eat gelato almost every day."),
        ],
        "Literally means 'frozen'—same root as 'gelid' and English 'gelatin'!",
    ),
    "biscotto": (
        "bee-SKOT-to",
        "'sc' before 'o' is hard ('sk'), followed by a crisp double 'tt'.",
        "Crunchy baked treat often dipped into morning espresso or milk.",
        "Un piccolo dolce croccante da forno.",
        [
            ("Vuoi un biscotto con il caffè?", "Do you want a cookie with your coffee?"),
            ("Ho preparato quattro biscotti al burro.", "I baked four butter cookies."),
        ],
        "Literally 'twice-baked' ('bis' + 'cotto')—where English got the word 'biscuit'!",
    ),
    "carota": (
        "ka-RO-ta",
        "Hard 'c' like 'k'; stress sits squarely on 'RO'.",
        "Bright orange crunchy root vegetable.",
        "Una verdura arancione lunga e croccante.",
        [
            ("Il coniglio mangia subito la carota.", "The rabbit eats the carrot right away."),
            ("Servono tre carote fresche per il sugo.", "Three fresh carrots are needed for the sauce."),
        ],
        "Nearly identical to 'carrot'—just swap one 'r' for a singing vowel ending '-a'!",
    ),
    "fungo": (
        "FOON-go",
        "Notice the plural adds an 'h': 'un fungo -> due funghi' to keep 'g' hard!",
        "Earthy forest mushroom or cap-shaped fungus used in sauces and risotto.",
        "Un prodotto del bosco con il cappello.",
        [
            ("Questo risotto ha un buon profumo di fungo.", "This risotto smells lovely of mushroom."),
            ("Ho trovato due funghi nel mercato.", "I found two mushrooms at the market."),
        ],
        "Easy cognate with 'fungus'—and watch that plural 'funghi' ('FOON-gee')!",
    ),
    "uva": (
        "OO-va",
        "Clean pure 'oo' sound; remember 'uva' stays singular in Italian even for a bunch!",
        "Sweet purple or green berries growing in clusters on a vine.",
        "Piccoli frutti dolci che crescono in grappoli.",
        [
            ("Assaggia un po' d'uva dolce!", "Taste some sweet grapes!"),
            ("Con l'uva si fa un ottimo vino.", "Great wine is made from grapes."),
        ],
        "Watch out! English says plural 'grapes', but Italian uses singular 'l'uva' for a bunch.",
    ),
    "pera": (
        "PE-ra",
        "Softly tapped 'r' between vowels.",
        "Bell-shaped juicy orchard fruit with green or golden skin.",
        "Un frutto dolce con la forma a campana.",
        [
            ("Questa pera è matura e succosa.", "This pear is ripe and juicy."),
            ("Metto due pere nel cestino della spesa.", "I put two pears in the shopping basket."),
        ],
        "Almost identical to 'pear'—just switch the last two letters!",
    ),
    "ananas": (
        "A-na-nas",
        "Same spelling singular and plural! Stress lands on the first syllable (AH-nah-nas).",
        "Spiky golden tropical fruit with tangy sweet yellow flesh.",
        "Un frutto tropicale dolce con la corona verde.",
        [
            ("L'ananas è dolce e molto rinfrescante.", "The pineapple is sweet and very refreshing."),
            ("Quanto costa un ananas oggi?", "How much does a pineapple cost today?"),
        ],
        "In most of Europe, pineapples are called 'ananas'—and it stays 'gli ananas' in plural!",
    ),
    "cipolla": (
        "chee-POL-la",
        "'ci-' makes a soft 'chee' sound; pause on double 'll'.",
        "Pungent layered bulb used to start almost every savory Italian sauce.",
        "Un ortaggio tondo che si usa in cucina.",
        [
            ("La zuppa inizia sempre con una cipolla.", "Soup always starts with an onion."),
            ("Questa cipolla fa piangere gli occhi!", "This onion makes your eyes water!"),
        ],
        "Famous red onions from Calabria ('cipolla di Tropea') are sweet enough to eat raw!",
    ),
    "patata": (
        "pa-TA-ta",
        "Open bright 'a' sounds on every syllable: pah-TAH-tah.",
        "Starchy earthy tuber great roasted, mashed, or fried.",
        "Un tubero morbido ottimo al forno.",
        [
            ("Mi piacciono le patate al forno con rosmarino.", "I like roasted potatoes with rosemary."),
            ("Prendo quattro patate grandi per cena.", "I'll take four big potatoes for dinner."),
        ],
        "Sounds playful and rhythmic: 'pa-ta-ta' = 'potato'!",
    ),
    "panino": (
        "pa-NEE-no",
        "Stress is on 'NEE'. Remember: one sandwich = 'un panino', two = 'due panini'!",
        "Filled Italian bread roll made with cheese, prosciutto, or roasted vegetables.",
        "Un pezzo di pane imbottito per pranzo.",
        [
            ("Vorrei un panino caldo con mozzarella.", "I'd like a hot sandwich with mozzarella."),
            ("Facciamo due panini per il viaggio in treno.", "Let's make two sandwiches for the train trip."),
        ],
        "Literally 'little bread' ('pane' + '-ino'). English borrowed its plural 'panini'!",
    ),
    "ciambella": (
        "cham-BEL-la",
        "'cia-' sounds like 'cha' in 'charm' (silent 'i'); linger on double 'll'.",
        "Ring-shaped fried or baked sweet pastry dusted with sugar.",
        "Un dolce rotondo con un buco nel centro.",
        [
            ("Compro una ciambella fresca per colazione.", "I buy a fresh donut for breakfast."),
            ("Queste ciambelle sono morbidissime!", "These donuts are super soft!"),
        ],
        "Also describes inflatable pool rings in Italy because of the donut shape!",
    ),
    "anguria": (
        "an-GOO-rya",
        "'ng' blends smoothly like 'finger'; glide smoothly through '-ria'.",
        "Huge refreshing summer melon with green rind and juicy red flesh.",
        "Un grande frutto estivo verde fuori e rosso dentro.",
        [
            ("Che buona una fetta d'anguria fredda!", "How good is a slice of cold watermelon!"),
            ("In agosto mangiamo l'anguria in giardino.", "In August we eat watermelon in the garden."),
        ],
        "Northern/central Italy says 'anguria', while southern Italy also calls it 'cocomero'!",
    ),
    "vino": (
        "VEE-no",
        "Pure clear 'ee' vowel on the first syllable, crisp 'oh' at the end.",
        "Fermented grape drink served with dinner across Italy's regions.",
        "Una bevanda fatta con l'uva.",
        [
            ("Beviamo un bicchiere di vino freddo!", "Let's drink a glass of chilled wine!"),
            ("Questa bottiglia viene dalla Toscana.", "This bottle comes from Tuscany."),
        ],
        "As in the famous Latin phrase 'In vino veritas'—virtually identical to 'wine'!",
    ),
    "pesce": (
        "PE-she",
        "'sce' ALWAYS makes a soft 'sheh' sound (like 'shell'), never 'sk'!",
        "Water-dwelling animal with fins and scales, or fresh seafood at market.",
        "Un animale che nuota nel mare o nei fiumi.",
        [
            ("Il pesce fresco arriva presto la mattina.", "Fresh fish arrives early in the morning."),
            ("C'è un pesce arancione nella fontana.", "There's an orange fish in the fountain."),
        ],
        "Waiter note: 'pesce' ('PEH-sheh') is fish, while 'pesca' ('PES-ka') is peach!",
    ),
    "tazza": (
        "TAT-tsa",
        "Double 'zz' sounds sharp like 'ts' in 'cats'.",
        "Handled ceramic cup for tea, hot chocolate, or cappuccino.",
        "Un recipiente con manico per bere bevande calde.",
        [
            ("Questa tazza bianca è per il cappuccino.", "This white mug is for cappuccino."),
            ("Attento, quella tazza piccola è caldissima!", "Careful, that small mug is very hot!"),
        ],
        "A tiny espresso cup is a 'tazzina' (add '-ina' for cute/small)!",
    ),
    "macchina": (
        "MAK-kee-na",
        "Remember: 'ch' before 'i' is ALWAYS hard 'k', plus stress on the FIRST syllable!",
        "Four-wheeled motor vehicle; also means any machine (even an espresso maker!).",
        "Un veicolo a quattro ruote per viaggiare.",
        [
            ("Arriva una macchina rossa in strada.", "A red car is arriving on the street."),
            ("La nostra macchina nuova è molto silenziosa.", "Our new car is very quiet."),
        ],
        "Looks like English 'machine'—Italians call a car 'la macchina' ('the machine')!",
    ),
    "treno": (
        "TRE-no",
        "Clean rolled 'r' and crisp closed 'e'.",
        "Connected rail cars running along iron tracks between cities.",
        "Un mezzo di trasporto che viaggia sui binari.",
        [
            ("Il treno per Firenze parte alle nove.", "The train to Florence leaves at nine."),
            ("Viaggiare in treno è molto comodo.", "Traveling by train is very comfortable."),
        ],
        "Identical root to 'train'—super easy to spot in train stations ('Stazione')!",
    ),
    "bicicletta": (
        "bee-chee-KLET-ta",
        "'ci' sounds like 'chee', followed by crisp double 'tt'.",
        "Two-wheeled pedal bike popular for cruising cobblestone streets.",
        "Un mezzo a due ruote con i pedali.",
        [
            ("Vado al mercato con la bicicletta verde.", "I go to the market on the green bicycle."),
            ("Ho comprato una bicicletta nuova!", "I bought a new bicycle!"),
        ],
        "Often shortened affectionately in spoken Italian to 'la bici' ('BEE-chee')!",
    ),
    "aereo": (
        "a-E-re-o",
        "Pronounce every vowel cleanly across the word: ah-EH-reh-oh.",
        "Powered flying aircraft carrying passengers across the sky.",
        "Un grande mezzo che vola nel cielo.",
        [
            ("L'aereo decolla sopra le nuvole.", "The airplane takes off above the clouds."),
            ("Prendo l'aereo per andare in Italia.", "I'm taking the airplane to go to Italy."),
        ],
        "Think of English 'aerial' or 'aeroplane'!",
    ),
    "casa": (
        "KA-za",
        "Between two vowels, single 's' softens gently toward a 'z' sound (KAH-zah).",
        "Building where people live; conveys both 'house' and 'home'.",
        "Il luogo dove vive una famiglia.",
        [
            ("Questa casa gialla ha un bel giardino.", "This yellow house has a lovely garden."),
            ("Torno a casa per cena.", "I'm heading back home for dinner."),
        ],
        "Spanish 'casa', Latin 'casa'—used both for the building and 'at home' ('a casa')!",
    ),
    "sedia": (
        "SE-dya",
        "Say 'SEH-dyah' in two smooth beats.",
        "Piece of furniture with four legs and a backrest for one person to sit on.",
        "Un mobile su cui ci si siede.",
        [
            ("Questa sedia è rotta, non sederti lì!", "This chair is broken, don't sit there!"),
            ("Mettiamo quattro sedie intorno al tavolo.", "Let's put four chairs around the table."),
        ],
        "Same Latin root as English 'sedentary' and 'seat'!",
    ),
    "tavolo": (
        "TA-vo-lo",
        "Stress is on the FIRST syllable (TAH-vo-lo).",
        "Flat piece of furniture on legs used for dining, working, or market displays.",
        "Un mobile con un piano per mangiare o lavorare.",
        [
            ("Pulisco questo tavolo sporco con un panno.", "I'm cleaning this dirty table with a cloth."),
            ("C'è un tavolo libero fuori al sole.", "There's an open table outside in the sun."),
        ],
        "'Il tavolo' is a piece of furniture; 'la tavola' means the set dinner table!",
    ),
    "letto": (
        "LET-to",
        "Hold the double 'tt' briefly—single 't' doesn't exist here!",
        "Soft framed furniture where you sleep at night.",
        "Il mobile morbido dove si dorme.",
        [
            ("Il mio letto è molto comodo.", "My bed is very comfortable."),
            ("Stasera vado a letto presto.", "Tonight I'm going to bed early."),
        ],
        "Also the past participle of 'leggere' (read), though context makes it obvious!",
    ),
    "divano": (
        "dee-VA-no",
        "Stress falls smoothly in the middle: dee-VAH-no.",
        "Comfortable cushioned sofa seating several people in the living room.",
        "Un grande sedile morbido per il salotto.",
        [
            ("Il gatto dorme sul divano blu.", "The cat is sleeping on the blue couch."),
            ("Questo divano è perfetto per leggere.", "This sofa is perfect for reading."),
        ],
        "English got the literary word 'divan' directly from Italian 'divano'!",
    ),
    "orologio": (
        "o-ro-LO-jo",
        "'gio' is a soft English 'jo' (the 'i' just softens the 'g' and isn't pronounced separately).",
        "Timepiece for the wall or your wrist ('clock' and 'watch' share one word!).",
        "Uno strumento che indica l'ora.",
        [
            ("Questo orologio vecchio apparteneva al nonno.", "This old clock belonged to Grandpa."),
            ("Il mio orologio è rotto e si è fermato.", "My watch is broken and stopped."),
        ],
        "Same root as English 'horology' (the study of timekeeping)!",
    ),
    "cappello": (
        "kap-PEL-lo",
        "Double BOTH 'pp' and 'll' cleanly—notice 'capello' with one 'p' means 'hair'!",
        "Headwear with a brim or crown worn for sun protection or style.",
        "Un accessorio che si porta sulla testa.",
        [
            ("Indossa un cappello giallo sotto il sole.", "He's wearing a yellow hat in the sun."),
            ("Hai visto il mio cappello nero?", "Have you seen my black hat?"),
        ],
        "Be careful: double-p 'caPPeLLo' = hat; single-p 'caPeLLo' = a single strand of hair!",
    ),
    "scarpa": (
        "SKAR-pa",
        "'sc' before 'a' is hard like 'sk'; plural is 'scarpe'.",
        "Protective footwear worn outdoors for walking or running.",
        "Una calzatura che protegge il piede.",
        [
            ("Guarda quella scarpa sporca di fango!", "Look at that muddy dirty shoe!"),
            ("Ho comprato due scarpe nuove per camminare.", "I bought two new shoes for walking."),
        ],
        "A shoe store in Italy is a 'negozio di scarpe'!",
    ),
    "occhiali": (
        "ok-KYA-lee",
        "Double 'cc' + 'h' stays hard ('ok-KYAH-lee'), never 'och'.",
        "Pair of lenses in a frame worn on the nose to help you see or block sun.",
        "Lenti con montatura per vedere meglio.",
        [
            ("Ho dimenticato gli occhiali sul tavolo!", "I forgot my glasses on the table!"),
            ("Quei VIP portano sempre occhiali scuri.", "Those VIPs always wear dark sunglasses."),
        ],
        "Think of 'ocul-' (ocular / eye). Always masculine plural in Italian: 'gli occhiali'!",
    ),
    "zaino": (
        "DZAY-no",
        "Initial 'z' vibrates like 'dz' in 'adze'. Takes masculine 'lo/uno' in singular: \"uno zaino\".",
        "Canvas or nylon bag carried on your back with two shoulder straps.",
        "Una borsa che si porta sulle spalle.",
        [
            ("Metto i libri nello zaino nuovo.", "I put the books in the new backpack."),
            ("Uno zaino leggero è ottimo per viaggiare.", "A light backpack is great for traveling."),
        ],
        "Remember: words starting with 'z-' take 'lo' and 'uno' ('uno zaino', 'lo zaino')!",
    ),
    "candela": (
        "kan-DE-la",
        "Stress lands clearly on 'DE': kan-DEH-la.",
        "Stick of wax with a wick that burns to give warm flickering light.",
        "Un cilindro di cera con una piccola fiamma.",
        [
            ("Accendiamo una candela sul tavolo.", "Let's light a candle on the table."),
            ("Sulla torta ci sono quattro candele.", "There are four candles on the cake."),
        ],
        "Easy cognate with 'candle' and 'chandelier'!",
    ),
    "valigia": (
        "va-LEE-ja",
        "Note 'gia' sounds like 'jah' (the 'i' mainly softens the 'g').",
        "Structured travel bag packed with clothes for a trip.",
        "Una grande borsa per i viaggi.",
        [
            ("La valigia è già pronta vicino alla porta.", "The suitcase is already ready by the door."),
            ("Prendo una valigia piccola per il weekend.", "I'm taking a small suitcase for the weekend."),
        ],
        "Looks like English 'valise'—a classic word for luggage!",
    ),
    "telefono": (
        "te-LE-fo-no",
        "Stress stays on 'LE' (te-LEH-fo-no), earlier than English speakers expect!",
        "Handheld or desk device used to call or message someone far away.",
        "Un dispositivo per parlare con persone lontane.",
        [
            ("Il mio telefono nuovo fa belle foto.", "My new phone takes great photos."),
            ("Oops, lo schermo del telefono è rotto.", "Oops, the phone screen is broken."),
        ],
        "In Italy 'ph' is ALWAYS spelled 'f': 'telefono', 'foto', 'elefante'!",
    ),
    "cucchiaio": (
        "kook-KYA-yo",
        "Triple vowel finish ('-aio') flows smoothly as 'yah-yo' after hard 'kky'!",
        "Curved oval utensil used for eating soup, gelato, or stirring coffee.",
        "Una posata per mangiare la zuppa o il gelato.",
        [
            ("Mi serve un cucchiaio per questo gelato.", "I need a spoon for this gelato."),
            ("Mescola lo zucchero con il cucchiaino.", "Stir the sugar with the teaspoon."),
        ],
        "It's a fun Italian tongue-twister to practice—say 'kook-KYAH-yo' slowly first!",
    ),
    "forchetta": (
        "for-KET-ta",
        "'ch' is hard 'k', plus a bouncy double 'tt'!",
        "Pronged table utensil used for twirling pasta or picking up bites.",
        "Una posata con le punte per mangiare.",
        [
            ("Metti una forchetta vicino a ogni piatto.", "Put a fork next to each plate."),
            ("In Italia la pasta si mangia con la forchetta!", "In Italy pasta is eaten with a fork!"),
        ],
        "Think of English 'fork' + '-etta' (a little fork)!",
    ),
    "matita": (
        "ma-TEE-ta",
        "Clear 'ee' in the middle syllable: mah-TEE-tah.",
        "Wooden drawing or writing tool with a graphite or colored core.",
        "Uno strumento di legno per disegnare e scrivere.",
        [
            ("Disegno gli oggetti con una matita.", "I sketch the items with a pencil."),
            ("Hai una matita per scrivere la lista?", "Do you have a pencil to write the list?"),
        ],
        "From 'amathita' (hematite mineral)—you'll see 'matite' in every 'cartoleria' (stationery shop)!",
    ),
    "giacca": (
        "JAK-ka",
        "'gia-' sounds like 'jah', ending on a crisp double 'kk' (plural: 'giacche').",
        "Short outer garment worn over a shirt against cool breezes.",
        "Un capo leggero da mettere sopra la maglia.",
        [
            ("Metto la giacca nera perché fa fresco.", "I'm putting on my black jacket because it's chilly."),
            ("Questa giacca è sporca di farina.", "This jacket is dirty with flour."),
        ],
        "Sounds right like 'jacket'—just ends in feminine '-a'!",
    ),
    "calzino": (
        "kal-TSEE-no",
        "Single 'z' here sounds sharp like 'ts' (kal-TSEE-no).",
        "Soft knitted covering worn on your foot inside a shoe.",
        "Un indumento morbido per coprire il piede.",
        [
            ("Questo calzino è sporco dopo la passeggiata.", "This sock is dirty after the walk."),
            ("Cerco sempre il secondo calzino!", "I'm always looking for the second sock!"),
        ],
        "Same family as 'calzone' (which originally meant a big trouser leg / stocking)!",
    ),
    "porta": (
        "POR-ta",
        "Crisp open 'o' and clear tapped 'r'.",
        "Hinged wooden or glass barrier opened to enter a room or shop.",
        "L'ingresso di legno che si apre e si chiude.",
        [
            ("Chiudi la porta piano, per favore.", "Close the door softly, please."),
            ("La nostra porta verde si vede dalla piazza.", "Our green door is visible from the piazza."),
        ],
        "Think of English 'portal' and 'porter' (a door keeper)!",
    ),
    "cuscino": (
        "koo-SHEE-no",
        "'sci' is ALWAYS soft 'shee' (like 'sheep'), never 'sk'!",
        "Soft stuffed cushion you rest your head on in bed or on a sofa.",
        "Un sacchetto morbido per appoggiare la testa.",
        [
            ("Questo cuscino sul letto è sofficissimo.", "This pillow on the bed is super soft."),
            ("Metto due cuscini colorati sul divano.", "I put two colorful cushions on the couch."),
        ],
        "Where English got the word 'cushion'!",
    ),
    "fiore": (
        "FYO-re",
        "Glide smoothly from 'f' through 'yo-reh'. Takes masculine articles ('il fiore').",
        "Colorful fragrant blossom on a plant or in a bouquet.",
        "La parte colorata e profumata di una pianta.",
        [
            ("Che bello questo fiore giallo sul balcone!", "How lovely this yellow flower on the balcony is!"),
            ("Compro tre fiori gialli per la tavola.", "I'm buying three yellow flowers for the table."),
        ],
        "Think of 'flora', 'florist', and 'Firenze' (Florence—the city of flowers)!",
    ),
    "albero": (
        "AL-be-ro",
        "Stress lands on the VERY FIRST syllable (AL-be-ro); definite form drops 'o': \"l'albero\".",
        "Tall woody plant with roots, a trunk, and leafy branches.",
        "Una grande pianta alta con tronco e foglie.",
        [
            ("Un grande albero fa ombra nella piazza.", "A big tree makes shade in the square."),
            ("Gli uccelli cantano tra i rami dell'albero.", "The birds sing among the tree branches."),
        ],
        "Like 'Arbor Day'—Latin 'arbor' shifted its 'r' to 'l' in Italian ('albero')!",
    ),
    "sole": (
        "SO-le",
        "Sound out both syllables evenly: SOH-leh (not like English 'sole').",
        "Bright golden star at the center of our sky giving warmth and daylight.",
        "La stella luminosa che scalda il giorno.",
        [
            ("Oggi c'è un sole meraviglioso!", "Today there is wonderful sunshine!"),
            ("Prendiamo il caffè fuori al sole.", "Let's have coffee outside in the sun."),
        ],
        "Think of 'solar' and the famous song 'O Sole Mio'!",
    ),
    "luna": (
        "LOO-na",
        "Pure rounded 'oo' vowel on 'LOO'.",
        "Silver-white celestial body glowing across the night sky.",
        "Il corpo celeste che illumina la notte.",
        [
            ("Guarda quanto è luminosa la luna stanotte!", "Look how bright the moon is tonight!"),
            ("La luna piena brilla sopra i tetti.", "The full moon shines above the rooftops."),
        ],
        "Same root as English 'lunar' and 'lunatic'!",
    ),
    "stella": (
        "STEL-la",
        "Give the double 'll' a clear pause before ending cleanly with '-a'.",
        "Distant sparkling point of light shining in the night sky.",
        "Un punto luminoso che brilla nel cielo notturno.",
        [
            ("Vedi quella stella luminosa lassù?", "Do you see that bright star up there?"),
            ("Hai guadagnato tre stelle in questo turno!", "You earned three stars in this shift!"),
        ],
        "Think of 'stellar' and 'constellation'!",
    ),
    "nuvola": (
        "NOO-vo-la",
        "Stress is right at the start: NOO-vo-la.",
        "Fluffy white or grey mass of mist floating high in the sky.",
        "Una massa bianca e soffice nel cielo.",
        [
            ("C'è solo una piccola nuvola bianca in cielo.", "There's just one little white cloud in the sky."),
            ("Le nuvole corrono veloci con il vento.", "The clouds race fast with the wind."),
        ],
        "Remember the cloud computing / 'nebula' image: light fluffy 'NOO-vo-la'!",
    ),
    "uccello": (
        "oot-CHEL-lo",
        "Double 'cc' before 'e' sounds like 't-ch' (oot-CHEL-lo), plus crisp double 'll'!",
        "Feathered animal with wings and a beak that sings and flies.",
        "Un animale con le ali e le piume che vola.",
        [
            ("Un piccolo uccello canta sulla finestra.", "A small bird is singing on the window."),
            ("Gli uccelli volano sopra il mercato.", "The birds fly above the market."),
        ],
        "In the plural 'uccelli' ('oot-CHEL-lee'), keep both 'c' and 'ch' soft!",
    ),
    "coniglio": (
        "ko-NEEL-yo",
        "'gli' is a signature Italian sound—press the middle of your tongue against the palate ('ll-y' in 'million')!",
        "Soft long-eared hopping mammal known for loving carrots.",
        "Un animale morbido con lunghe orecchie.",
        [
            ("Il coniglio bianco salta nel prato.", "The white rabbit hops in the meadow."),
            ("Questo coniglio ha orecchie lunghissime!", "This rabbit has super long ears!"),
        ],
        "Great word to master the Italian 'gli' sound: 'ko-NEEL-yo'!",
    ),
    "farfalla": (
        "far-FAL-la",
        "Both 'a's stay bright, followed by a smooth double 'll'.",
        "Delicate daytime insect with two colorful patterned wings.",
        "Un insetto leggero con ali colorate.",
        [
            ("Una farfalla si è posata sul fiore!", "A butterfly landed on the flower!"),
            ("I bambini rincorrono le farfalle gialle.", "The kids chase the yellow butterflies."),
        ],
        "Also the name of bowtie pasta: 'farfalle' literally means 'butterflies'!",
    ),
    "rana": (
        "RA-na",
        "Light tapped 'r' on 'RA-na'.",
        "Smooth green amphibian with long hind legs that leaps and croaks near ponds.",
        "Un piccolo anfibio verde che salta vicino all'acqua.",
        [
            ("Guarda quella rana piccola sulla foglia!", "Look at that small frog on the leaf!"),
            ("La rana salta subito nello stagno.", "The frog jumps straight into the pond."),
        ],
        "Used in Italian children's stories—'la rana' is short, punchy, and easy to remember!",
    ),
    "gufo": (
        "GOO-fo",
        "Hard 'g' with pure rounded 'oo': GOO-fo.",
        "Nocturnal bird with huge round eyes that hunts silently at night.",
        "Un uccello notturno con grandi occhi rotondi.",
        [
            ("Un gufo saggio guarda dall'albero.", "A wise owl watches from the tree."),
            ("Di notte si sente cantare il gufo.", "At night you can hear the owl hooting."),
        ],
        "Sounds almost like 'goof-oh'—easy to remember with those big round owl eyes!",
    ),
    "cavallo": (
        "ka-VAL-lo",
        "Pause on double 'll' (ka-VAL-lo), just like the plural 'cavalli'.",
        "Strong graceful four-legged animal people ride, with a flowing mane.",
        "Un animale veloce e forte con la criniera.",
        [
            ("Il cavallo corre veloce lungo il sentiero.", "The horse runs fast along the trail."),
            ("Ho visto un cavallo marrone in campagna.", "I saw a brown horse in the countryside."),
        ],
        "Same Latin root as English 'cavalry' and 'chivalry'!",
    ),
    "pinguino": (
        "pin-GWEE-no",
        "'gui' sounds smoothly like 'gwee'—no hard pause after 'g'!",
        "Tuxedo-patterned flightless bird that waddles on land and swims fast.",
        "Un uccello bianco e nero che ama nuotare.",
        [
            ("Perché c'è un pinguino al mercato?!", "Why is there a penguin at the market?!"),
            ("Il pinguino nuota veloce nell'acqua fredda.", "The penguin swims fast in cold water."),
        ],
        "Total cognate with 'penguin'—and one of Banco Matto's favorite absurd guests!",
    ),
    "astronave": (
        "a-stro-NA-ve",
        "Starts with vowel 'a-', so indefinite drops the 'a': \"un'astronave\"!",
        "Futuristic rocket or flying saucer built to travel beyond Earth.",
        "Un veicolo che vola nello spazio.",
        [
            ("Un'astronave è atterrata in piazza!", "A spaceship landed in the piazza!"),
            ("Questa astronave va fino alle stelle.", "This spaceship travels all the way to the stars."),
        ],
        "Literally 'star-ship': 'astro' (star) + 'nave' (ship)!",
    ),
    "polpo": (
        "POL-po",
        "Both syllables are crisp and bouncy: POHL-poh.",
        "Clever ocean creature with eight curling suction-cup arms.",
        "Un animale marino intelligente con otto tentacoli.",
        [
            ("Il polpo nuota tra gli scogli blu.", "The octopus swims among the blue rocks."),
            ("Un polpo curioso osserva dal mare.", "A curious octopus watches from the sea."),
        ],
        "Notice 'polpo' = octopus (8 arms), whereas 'polipo' is coral polyp!",
    ),
    "pipistrello": (
        "pee-pee-STREL-lo",
        "Four rhythmic syllables ending with a clear double 'll'!",
        "Winged night-flying mammal that navigates by sound.",
        "Un piccolo mammifero alato che vola di notte.",
        [
            ("Un pipistrello vola sotto la luna.", "A bat is flying under the moon."),
            ("I pipistrelli escono solo al tramonto.", "Bats only come out at sunset."),
        ],
        "One of the most joyful Italian words to say out loud: 'pee-pee-STREL-lo'!",
    ),
    "lumaca": (
        "loo-MA-ka",
        "Hard 'k' at the end ('ca'), while plural becomes 'lumache' ('loo-MA-keh')!",
        "Slow little garden creature carrying a spiral shell on its back.",
        "Un piccolo animale lento con il guscio a spirale.",
        [
            ("La lumaca cammina piano dopo la pioggia.", "The snail walks slowly after the rain."),
            ("Ho trovato una lumaca su una foglia verde.", "I found a snail on a green leaf."),
        ],
        "Watch the spelling rule: feminine words ending in '-ca' add an 'h' in plural ('lumache')!",
    ),
    "riccio": (
        "REET-cho",
        "Double 'cc' + 'i' makes a crisp 't-ch' ('REET-cho'), and plural drops the double 'i': 'ricci'.",
        "Spiny nocturnal little woodland mammal that curls into a protective ball.",
        "Un piccolo animale notturno coperto di spine.",
        [
            ("Un riccio simpatico dorme vicino all'albero.", "A cute hedgehog sleeps near the tree."),
            ("Attento, il riccio ha molte spine!", "Careful, the hedgehog has lots of spines!"),
        ],
        "Also means 'curly' or 'curl' ('capelli ricci' = curly hair)!",
    ),
    "fenicottero": (
        "fe-nee-KOT-te-ro",
        "Double 'tt' with main stress on 'KOT': fe-nee-KOT-teh-ro.",
        "Tall pink wading bird famous for balancing gracefully on one leg.",
        "Un alto uccello rosa che sta su una zampa.",
        [
            ("Un fenicottero rosa guarda il mercato!", "A pink flamingo is watching the market!"),
            ("I fenicotteri vivono vicino alle lagune.", "Flamingos live near lagoons."),
        ],
        "From Greek 'phoinikopteros' ('red/crimson wing')—even spotted in Sardinia!",
    ),
    "sirena": (
        "see-RE-na",
        "Even cadence with stress in the middle: see-REH-nah.",
        "Mythical sea creature with a human upper body and a fish tail.",
        "Una creatura fantastica metà donna e metà pesce.",
        [
            ("La sirena canta seduta sullo scoglio.", "The mermaid sings sitting on the rock."),
            ("Sembra uscita da una favola di sirene!", "It looks straight out of a mermaid fairy tale!"),
        ],
        "Like English 'siren'—in Italy 'sirena' means both mermaid and alarm siren!",
    ),
    "drago": (
        "DRA-go",
        "Hard 'g' (Drah-go); plural adds an 'h' to stay hard: 'draghi' ('DRA-gee').",
        "Legendary winged reptile that guards castles and breathes fire.",
        "Un animale fantastico con le ali che sputa fuoco.",
        [
            ("Un piccolo drago dorme sul castello!", "A little dragon is sleeping on the castle!"),
            ("Questo drago ama molto la pizza calda.", "This dragon really loves hot pizza."),
        ],
        "Same root as English 'dragon'—remember the 'h' in plural 'draghi'!",
    ),
    "corona": (
        "ko-RO-na",
        "Clean open vowels: ko-ROH-nah.",
        "Jeweled golden circlet worn by kings, queens, or festival winners.",
        "Un cerchio d'oro portato sulla testa da re e regine.",
        [
            ("Questa corona d'oro brilla al sole!", "This golden crown shines in the sun!"),
            ("Chi porta la corona guida la festa.", "Whoever wears the crown leads the festival."),
        ],
        "Direct cousin of English 'coronation'!",
    ),
    "castello": (
        "ka-STEL-lo",
        "Short crisp double 'll' before '-o'.",
        "Fortified stone fortress with towers, battlements, and arched gates.",
        "Un grande edificio antico con torri di pietra.",
        [
            ("C'è un castello antico sulla collina.", "There's an old castle on the hill."),
            ("Visitiamo il castello prima di cena.", "Let's visit the castle before dinner."),
        ],
        "Every Italian hilltop town has one—and notice how 'castle' echoes 'castello'!",
    ),
    "balena": (
        "ba-LE-na",
        "Smooth syllable flow: bah-LEH-nah.",
        "Enormous marine mammal that swims across deep oceans and spouts mist.",
        "Un gigantesco mammifero che vive negli oceani.",
        [
            ("Una balena enorme salta fuori dall'acqua!", "A huge whale leaps out of the water!"),
            ("Le balene cantano sotto il mare blu.", "Whales sing beneath the blue sea."),
        ],
        "Cognate with English 'baleen' (whalebone)!",
    ),
}


ADJECTIVE_ENTRIES: dict[str, tuple[str, str | None, str, str, list[tuple[str, str]], str]] = {
    "rosso": (
        "ROS-so",
        "Double 'ss' stays crisp and voiceless (never like 'z'); changes to -a / -i / -e.",
        "Warm bright color of ripe strawberries, tomatoes, and Ferrari cars.",
        "Il colore caldo delle fragole e dei pomodori.",
        [
            ("Vorrei una macchina rossa, per favore.", "I'd like a red car, please."),
            ("Guarda queste due mele rosse!", "Look at these two red apples!"),
        ],
        "Think of 'Rosso Corsa' (Italian racing red)! Ends in -o/-a/-i/-e.",
    ),
    "blu": (
        "BLOO",
        "Clean single syllable. Invariable—stays 'blu' for both masculine, feminine, and plural!",
        "Deep clear color of the summer sky and Mediterranean sea.",
        "Il colore del cielo sereno e del mare.",
        [
            ("Avete un ombrello blu per la pioggia?", "Do you have a blue umbrella for the rain?"),
            ("Mi piacciono molto queste scarpe blu.", "I really like these blue shoes."),
        ],
        "Super beginner-friendly: 'blu' NEVER changes endings ('due scarpe blu')!",
    ),
    "verde": (
        "VER-de",
        "Pronounce final '-e' cleanly (VEH-deh). Same form for m/f ('verde'), '-i' in plural ('verdi').",
        "Fresh natural color of basil leaves, frogs, and crisp green apples.",
        "Il colore dell'erba fresca e del basilico.",
        [
            ("Prendo una bicicletta verde per la città.", "I'm taking a green bicycle for the city."),
            ("Vorrei tre mele verdi, per favore.", "I'd like three green apples, please."),
        ],
        "Like 'verdant' and 'Salsa Verde'! Only 2 endings: '-e' (singular) and '-i' (plural).",
    ),
    "giallo": (
        "JAL-lo",
        "'gia-' sounds like 'jah', followed by a crisp double 'll' (JAHL-lo).",
        "Sunny golden color of lemons, bananas, and sunflowers.",
        "Il colore luminoso del sole e dei limoni.",
        [
            ("Quella casa gialla è bellissima!", "That yellow house is gorgeous!"),
            ("Ho raccolto tre fiori gialli stamattina.", "I picked three yellow flowers this morning."),
        ],
        "In Italy, mystery novels are called 'libri gialli' because their classic covers were yellow!",
    ),
    "nero": (
        "NE-ro",
        "Closed clear 'e' and lightly tapped 'r': NEH-roh.",
        "Deepest dark shade of night skies, espresso, and sleek black cats.",
        "Il colore scuro della notte e del carbone.",
        [
            ("Il mio gatto nero ama il cuscino caldo.", "My black cat loves the warm pillow."),
            ("Vedi quei due gatti neri sul muro?", "Do you see those two black cats on the wall?"),
        ],
        "Think of 'caffè nero' or 'pinot nero'—regular 4-ending adjective (-o/-a/-i/-e)!",
    ),
    "bianco": (
        "BYAN-ko",
        "Add 'h' in the plural ('bianchi / bianche') to keep the 'k' sound hard!",
        "Pure bright shade of clouds, snow, porcelain mugs, and milk.",
        "Il colore luminoso della neve e delle nuvole.",
        [
            ("Vorrei due tazze bianche per il caffè.", "I'd like two white mugs for coffee."),
            ("Il coniglio bianco salta nel giardino.", "The white rabbit hops in the garden."),
        ],
        "Same root as English 'blank' and 'blanch'—and watch that plural 'h': 'bianchi'!",
    ),
    "grande": (
        "GRAN-de",
        "Uses 'grande' for both masculine and feminine singular, switching to 'grandi' in plural.",
        "Large in size, tall, or generous compared to normal.",
        "Di dimensioni molto ampie o alte.",
        [
            ("Dividiamo una pizza grande in piazza!", "Let's share a big pizza in the square!"),
            ("Quel castello ha delle porte grandi.", "That castle has large doors."),
        ],
        "Familiar from coffee menus! Just like 'verde', only changes '-e' -> '-i'!",
    ),
    "piccolo": (
        "PEEK-ko-lo",
        "Stress sits on the FIRST syllable (PEEK-ko-lo), with crisp double 'kk'.",
        "Tiny, compact, or miniature in size.",
        "Di dimensioni ridotte o minute.",
        [
            ("Una rana piccola salta sulla foglia.", "A small frog jumps on the leaf."),
            ("Preferisco una tazza piccola per l'espresso.", "I prefer a small mug for espresso."),
        ],
        "Like a 'piccolo' flute—the smallest flute in the orchestra!",
    ),
    "caldo": (
        "KAL-do",
        "Notice this false friend! 'Caldo' means HOT/warm—'freddo' means cold.",
        "Piping warm or freshly heated, like espresso or bread out of the oven.",
        "Con temperatura alta, appena scaldato o cotto.",
        [
            ("Vorrei due caffè caldi al banco!", "I'd like two hot coffees at the counter!"),
            ("La pizza calda profuma tantissimo.", "The hot pizza smells amazing."),
        ],
        "Careful false friend! 'Caldo' = HOT (like 'cauldron' / 'scald'), NOT 'cold'!",
    ),
    "freddo": (
        "FRED-do",
        "Short crisp double 'dd' between 'e' and 'o'.",
        "Chilled, icy, or refreshingly cool straight from the freezer.",
        "Con temperatura bassa o ghiacciata.",
        [
            ("Con questo sole prendo due gelati freddi!", "In this sun I'm getting two cold gelatos!"),
            ("Un bicchiere di vino freddo, grazie.", "A glass of cold wine, thanks."),
        ],
        "Compare 'freddo' with 'affogato al freddo'—cold treats vs. 'caldo' (hot)!",
    ),
    "rotto": (
        "ROT-to",
        "Hold the double 'tt' cleanly: ROHT-toh.",
        "Cracked, snapped, or no longer working properly.",
        "Che ha una crepa o non funziona più.",
        [
            ("Oh no, questo ombrello è rotto!", "Oh no, this umbrella is broken!"),
            ("Hai un orologio rotto sullo scaffale?", "Do you have a broken clock on the shelf?"),
        ],
        "Comes from past participle of 'rompere' (break)—cognate with English 'rupture'!",
    ),
    "sporco": (
        "SPOR-ko",
        "Notice plural adds 'h' to stay hard: 'sporchi' (m) / 'sporche' (f)!",
        "Covered in mud, dust, crumbs, or stains needing a wipe.",
        "Che ha macchie, polvere o fango.",
        [
            ("Ho due scarpe sporche dopo il temporale!", "I have two dirty shoes after the storm!"),
            ("Pulisci quel tavolo sporco, per favore.", "Wipe that dirty table, please."),
        ],
        "Just like 'bianco', plural adds an 'h' ('sporche') before '-e' or '-i'!",
    ),
    "nuovo": (
        "NWO-vo",
        "'uo' glides together swiftly like 'nwo': NWOH-vo.",
        "Brand-new, freshly made, or unused, still sparkling clean.",
        "Appena fatto, mai usato prima.",
        [
            ("Guarda che bella la mia bici nuova!", "Look how nice my new bike is!"),
            ("Ho comprato uno zaino nuovo per il viaggio.", "I bought a new backpack for the trip."),
        ],
        "Think of 'nova' / 'novità' (what's new)!",
    ),
    "vecchio": (
        "VEK-kyo",
        "'cch' keeps the 'k' sound hard before 'io': VEK-kyoh ('vecchi' in m.pl!).",
        "Aged, vintage, or worn gracefully over many years.",
        "Che ha molti anni, antico o usato a lungo.",
        [
            ("Ho trovato due libri vecchi al mercatino.", "I found two old books at the flea market."),
            ("Questa vecchia chitarra suona ancora bene!", "This old guitar still sounds great!"),
        ],
        "Think of 'Ponte Vecchio' (Old Bridge) in Florence—classic Italian landmark word!",
    ),
}

ADJECTIVE_META: dict[str, tuple[str, str, str, str]] = {
    "rosso": ("rosso", "rossa", "rossi", "rosse"),
    "blu": ("blu", "blu", "blu", "blu"),
    "verde": ("verde", "verde", "verdi", "verdi"),
    "giallo": ("giallo", "gialla", "gialli", "gialle"),
    "nero": ("nero", "nera", "neri", "nere"),
    "bianco": ("bianco", "bianca", "bianchi", "bianche"),
    "grande": ("grande", "grande", "grandi", "grandi"),
    "piccolo": ("piccolo", "piccola", "piccoli", "piccole"),
    "caldo": ("caldo", "calda", "caldi", "calde"),
    "freddo": ("freddo", "fredda", "freddi", "fredde"),
    "rotto": ("rotto", "rotta", "rotti", "rotte"),
    "sporco": ("sporco", "sporca", "sporchi", "sporche"),
    "nuovo": ("nuovo", "nuova", "nuovi", "nuove"),
    "vecchio": ("vecchio", "vecchia", "vecchi", "vecchie"),
}


def main() -> None:
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))
    photos_manifest: dict[str, list[dict[str, str]]] = {}
    if PHOTOS_MANIFEST_PATH.exists():
        photos_manifest = json.loads(PHOTOS_MANIFEST_PATH.read_text(encoding="utf-8"))

    details: dict[str, Any] = {}

    for word in catalog:
        wid = word["id"]
        if wid not in NOUN_ENTRIES:
            raise KeyError(f"Missing curated dictionary entry for word '{wid}'")
        phonetic, tip, en_def, it_def, examples, hook = NOUN_ENTRIES[wid]

        is_plural_only = wid == "occhiali"
        if is_plural_only:
            pos_it = "sostantivo maschile plurale"
            pos_en = "masculine plural noun"
        elif word["gender"] == "f":
            pos_it = "sostantivo femminile"
            pos_en = "feminine noun"
        else:
            pos_it = "sostantivo maschile"
            pos_en = "masculine noun"

        details[wid] = {
            "id": wid,
            "kind": "word",
            "partOfSpeechIt": pos_it,
            "partOfSpeechEn": pos_en,
            "phoneticGuide": phonetic,
            **({"pronunciationTip": tip} if tip else {}),
            "enDefinition": en_def,
            "itDefinition": it_def,
            "exampleSentences": [
                {
                    "it": ex_it,
                    "en": ex_en,
                    "audioClip": f"/audio/examples/{wid}_ex{i}.mp3",
                }
                for i, (ex_it, ex_en) in enumerate(examples)
            ],
            "memoryHook": hook,
            "photos": photos_manifest.get(wid, []),
        }

    for adj_id in ADJECTIVE_META:
        key = f"adj:{adj_id}"
        phonetic, tip, en_def, it_def, examples, hook = ADJECTIVE_ENTRIES[adj_id]
        details[key] = {
            "id": key,
            "kind": "adjective",
            "partOfSpeechIt": "aggettivo",
            "partOfSpeechEn": "adjective",
            "phoneticGuide": phonetic,
            **({"pronunciationTip": tip} if tip else {}),
            "enDefinition": en_def,
            "itDefinition": it_def,
            "exampleSentences": [
                {
                    "it": ex_it,
                    "en": ex_en,
                    "audioClip": f"/audio/examples/adj_{adj_id}_ex{i}.mp3",
                }
                for i, (ex_it, ex_en) in enumerate(examples)
            ],
            "memoryHook": hook,
            "photos": [],
        }

    serialized = json.dumps(details, ensure_ascii=False, indent=2) + "\n"
    OUT_SRC_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_SRC_PATH.write_text(serialized, encoding="utf-8")
    OUT_PUB_PATH.write_text(serialized, encoding="utf-8")
    print(f"Wrote {len(details)} rich dictionary entries (76 nouns + 14 adjectives) to {OUT_SRC_PATH} and {OUT_PUB_PATH}")


if __name__ == "__main__":
    main()
