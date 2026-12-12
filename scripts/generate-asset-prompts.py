#!/usr/bin/env python3
"""Generate rich, copy-pasteable image-generation prompt files in specs/asset-prompt/.

Each generated .txt file contains ONLY pure prompt text ready to copy-paste
straight into Gemini (NanoBanana 3). Anchor assets start without a reference
image; all subsequent prompts include detailed instructions on how to read and
interpret the attached reference image while introducing rich subject detail.
"""

from __future__ import annotations

import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "specs" / "asset-prompt"

PALETTE_SUMMARY = (
    "warm cream (#FAF3E3), espresso ink (#2C1E16), kraft oak (#C89B63), "
    "Tuscan terracotta (#C85A32), ochre gold (#E2A83E), Mediterranean blue (#2E5B88), "
    "and olive leaf (#5B7A47). Never use pure #000000 black or pure #FFFFFF white inside the artwork itself"
)

CHARACTER_STYLE_CORE = (
    "Cozy mid-century Italian storybook illustration style (Luca concept art meets Professor Layton). "
    "Expressive hand-drawn espresso-ink outlines (#2C1E16) with medium-bold outer contours and clean, readable inner facial features "
    "that stay crisp even when scaled down to 64px on a mobile screen. "
    "Warm gouache cel-shading with one soft shadow tone lit consistently from the upper-left (~45 degrees), "
    "subtle matte watercolor paper grain, and tactile fabric/hair detail without messy crosshatching. "
    f"Use the shared warm Mediterranean palette: {PALETTE_SUMMARY}."
)

CHARACTER_FRAMING_SOLO = (
    "Waist-up portrait centered horizontally with ~15% clean empty margin on both the left and right edges so hats, shoulders, and props never clip. "
    "The torso, sleeves, and clothing must extend cleanly all the way to the very bottom edge of the frame (0px bottom margin, no floating cut or vignette fade). "
    "Keep any held props or pets high enough at chest/upper-torso level so they remain visible above a market counter edge. "
    "Front-facing or gentle three-quarter pose with a completely level head (0-degree tilt) and eyes aligned horizontally in the upper-third band (~30% to 35% down from the top edge)."
)

CHARACTER_REF_FROM_NONNA = (
    "REFERENCE IMAGE INSTRUCTIONS: Use the attached reference image of Nonna Rosa strictly as a style, proportion, and framing anchor. "
    "Replicate its exact espresso-ink outline weight (#2C1E16), warm matte gouache cel-shading, single soft upper-left shadow tone, subtle paper grain, "
    "head-to-shoulder scale, level 0-degree head angle, eye-line height (~30%-35% down from top), ~15% left/right breathing room, and counter-flush bottom crop. "
    "Do NOT copy Nonna Rosa's face, age, hair, glasses, or clothing—completely replace them with the brand-new character described in detail below."
)

CHARACTER_REF_EXPRESSION = (
    "REFERENCE IMAGE INSTRUCTIONS: Use the attached reference image as the exact character model sheet. "
    "Lock the IDENTICAL person, facial proportions, skin tone, hairstyle, outfit, stitching/patterns, accessories, held props, pose, "
    "espresso-ink line weight (#2C1E16), upper-left lighting, framing, bottom flush crop, and exact eye-line position. "
    "Change ONLY the facial expression (eyebrows, eyes, mouth, cheek tension, and subtle expressive energy) as specified below."
)


CHARACTERS = [
    {
        "slug": "nonna-rosa",
        "name": "Nonna Rosa",
        "aspect": "1x1",
        "bg": "solid flat pure white",
        "is_anchor": True,
        "desc": (
            "an expressive Italian grandmother in her late 60s with warm olive-tan skin (#D59C73), gentle smile crinkles around dark warm eyes, "
            "a neatly coiled silver-gray hair bun with a few soft framing wisps, oversized round tortoiseshell reading glasses, "
            "a cozy rolled-sleeve warm cream cotton blouse (#FAF3E3) with tiny blue collar trim, and a Tuscan terracotta apron (#C85A32) "
            "featuring subtle ochre dashed stitching (#E2A83E) and small olive-green embroidered blossoms (#5B7A47) along the bib. "
            "Hands resting warmly at waist level; brisk, affectionate Italian espresso-perfectionist charm."
        ),
        "happy": "joyful beaming smile showing warm teeth or wide grin, raised happy cheeks and crinkled eyes behind her oversized glasses, radiant approving warmth",
        "impatient": "furrowed silver eyebrows, pursed lips in a classic unimpressed Italian grandmother frown, squinting skeptically over the rims of her tortoiseshell glasses",
    },
    {
        "slug": "la-sindaca-bernardi",
        "name": "La Sindaca Bernardi",
        "aspect": "1x1",
        "bg": "solid flat pure white",
        "desc": (
            "a brisk, authoritative Italian woman mayor in her late 40s with warm fair-olive skin (#EAC09E), sharp focused dark eyes, "
            "a sleek dark-espresso chin-length bob haircut tucked behind one ear, wearing a tailored Mediterranean-blue blazer (#2E5B88) "
            "over a crisp warm-cream collared blouse (#FAF3E3) with a small gold lapel pin (#E2A83E), "
            "and an official Italian tricolor mayor sash (olive green #5B7A47, cream #FAF3E3, terracotta red #C85A32) draped cleanly across her shoulder. "
            "At chest height, she holds a kraft-oak wooden clipboard (#C89B63) with clipped paper forms and a brass pen in hand."
        ),
        "happy": "crisp satisfied mayor's smile, relaxed raised eyebrows, approving tilt of her pen as if checking off a job well done",
        "impatient": "stressed furrowed brow, tense tight-lipped frown, gripping her clipboard briskly as if preparing for a civic emergency",
    },
    {
        "slug": "la-professoressa-conti",
        "name": "La Professoressa Conti",
        "aspect": "1x1",
        "bg": "solid flat pure white",
        "desc": (
            "a poised, perceptive Italian literature professor in her 50s with medium-warm olive skin (#D59C73), high cheekbones, "
            "swept-back dark chestnut hair streaked with silver, sharp observant eyes behind sleek rectangular tortoiseshell reading glasses, "
            "a richly patterned ochre-gold and Tuscan terracotta silk scarf (#E2A83E, #C85A32) knotted gracefully at her collarbone, "
            "and a textured olive-green knit cardigan (#5B7A47) layered over a warm-cream turtleneck (#FAF3E3). "
            "One hand rests lightly near her scarf clasp."
        ),
        "happy": "knowing, cultured scholar's smile, softened warm eyes behind her rectangular glasses, subtle delighted approval",
        "impatient": "one sharply arched eyebrow, strict academic frown, peering critically down her nose over her reading glasses",
        "has_vip": True,
        "vip_note": (
            "REPLACE her clear reading glasses with sleek retro dark espresso-tinted Audio-Only VIP sunglasses (#2C1E16 frames and opaque dark lenses "
            "with crisp diagonal cream reflections), paired with a composed, mysterious, attentive listening expression while keeping her head completely level at 0 degrees."
        ),
    },
    {
        "slug": "marco-il-postino",
        "name": "Marco il Postino",
        "aspect": "1x1",
        "bg": "solid flat pure white",
        "desc": (
            "a cheerful, slightly daydreaming Italian postman in his late 20s with warm sun-tanned skin (#B6774E), bright friendly eyes, "
            "tousled dark-brown curls peeking out from beneath a jauntily tilted Mediterranean-blue postal cap (#2E5B88) with an ochre-gold winged badge (#E2A83E), "
            "a rolled-sleeve pale-cream and blue-striped postal uniform shirt with pocket trim, "
            "and a thick kraft-leather mail satchel strap (#C89B63) crossing his chest—with the top of his overflowing leather mailbag "
            "and crisp cream envelopes with terracotta stamps sticking out clearly at mid-torso height."
        ),
        "happy": "openhearted wide sunny grin, sparkling eyes, relaxed cheerful posture",
        "impatient": "sheepish sweating expression (two tiny comic sweat drops near his temple), worried furrowed brow, fussing anxiously with a cream envelope in hand",
        "has_vip": True,
        "vip_note": (
            "ADD cool retro dark espresso-tinted Audio-Only VIP sunglasses (#2C1E16 frames and dark lenses with crisp cream shine streaks) over his eyes, "
            "keeping his tilted postal cap, satchel, envelopes, and easygoing daydreaming smile intact."
        ),
    },
    {
        "slug": "beppe-e-pippo",
        "name": "Beppe & Pippo",
        "aspect": "1x1",
        "bg": "solid flat pure white",
        "desc": (
            "a whimsical older Italian street musician (Beppe) in his 60s with sun-weathered warm skin (#B6774E), crinkly kind eyes, "
            "a bushy salt-and-pepper handlebar moustache, a warm kraft-tweed flat cap (#C89B63), a terracotta neckerchief, "
            "an olive-green corduroy vest (#5B7A47) over a rolled-sleeve cream shirt (#FAF3E3), and a wide leather accordion strap crossing his shoulder. "
            "Tucked neatly under his left arm at chest height is a woven wicker basket from which Pippo—a scruffy, adorable tan-and-cream little Italian terrier puppy "
            "with bright button eyes and a tiny blue collar—peeks cheerfully out. Keep Beppe's eyes at ~30%-35% from the top and both subjects comfortably inside the 15% side margins."
        ),
        "happy": "Beppe grinning broadly beneath his moustache while Pippo perks both scruffy ears high with a happy panting puppy smile",
        "impatient": "Beppe raising his eyebrows in comical exasperation with pursed lips while Pippo droops both ears with a sad little puppy pout",
    },
    {
        "slug": "capitana-tonia",
        "name": "Capitana Tonia",
        "aspect": "1x1",
        "bg": "solid flat pure white",
        "desc": (
            "a theatrical, scatterbrained Italian circus ringmaster woman in her 30s with rich warm brown skin (#8D5533), lively expressive eyes, "
            "voluminous dark-espresso curls framing her face, a charmingly tilted miniature espresso-dark top hat banded with ochre-gold ribbon (#E2A83E) and a tiny cream feather, "
            "a flamboyant Tuscan-terracotta velvet ringmaster jacket and shoulder cape (#C85A32) with shiny brass buttons over a ruffled cream vest (#FAF3E3) and bow tie. "
            "One hand holds a small brass-tipped ringmaster baton at chest height."
        ),
        "happy": "dazzling showstopper grin, sparkling wide eyes, joyful circus-ringmaster charisma",
        "impatient": "dramatically flustered ringmaster panic—wide stressed eyes, arched brows, biting her lip as if half the circus props just went missing",
    },
    {
        "slug": "elena-la-viaggiatrice",
        "name": "Elena la Viaggiatrice",
        "aspect": "1x1",
        "bg": "solid flat pure white",
        "desc": (
            "a mysterious, observant Italian travel writer in her 30s with light warm skin (#F7D9C4), cool perceptive eyes, "
            "sleek dark-chestnut wavy hair beneath a stylish Mediterranean-blue cloche hat (#2E5B88), "
            "wearing a crisp belted kraft-tan trench coat (#C89B63) with the collar turned neatly up over a cream scarf (#FAF3E3). "
            "At chest height she cradles a compact vintage brass-locked dark-leather travel suitcase/attaché case with travel stickers tucked under one arm and a fountain pen in the other hand."
        ),
        "happy": "subtle intrigued smile, bright observant eyes as if discovering a hidden culinary gem for her guidebook",
        "impatient": "cool guarded frown, narrowed skeptical eyes, glancing impatiently while tapping her pen against the locked leather suitcase",
    },
    {
        "slug": "chef-lorenza",
        "name": "Chef Lorenza",
        "aspect": "1x1",
        "bg": "solid flat pale muted sage-gray (#D6DDD8)",
        "white_outfit": True,
        "desc": (
            "a theatrical, passionate Italian celebrity chef woman in her 40s with warm medium-tan skin (#B6774E), expressive dark eyebrows, "
            "dark wavy hair tucked beneath a tall pleated warm-cream chef's toque hat (#FAF3E3), wearing a double-breasted warm-cream chef jacket (#FAF3E3) "
            "with brass buttons, a knotted Tuscan-terracotta neckerchief (#C85A32), and a kraft-striped kitchen apron (#C89B63) tied at the waist. "
            "At chest height she clutches a slightly crinkled, water-stained leather-bound recipe notebook with loose ink-smudged pages sticking out."
        ),
        "happy": "ecstatic culinary-inspiration beam, glowing warm eyes and triumphant delighted smile",
        "impatient": "theatrical Italian kitchen-drama dismay—furrowed brows, downturned mouth, clutching her damp recipe notebook in tragic disbelief",
    },
    {
        "slug": "zia-marta",
        "name": "Zia Marta",
        "aspect": "1x1",
        "bg": "solid flat pure white",
        "desc": (
            "an eccentric, energetic Italian village meteorologist woman in her late 50s with fair warm skin (#EAC09E), bright curious eyes, "
            "wildly wind-swept silver-streaked auburn curls (kept cleanly inside the 15% side margins), "
            "wearing a buttoned Mediterranean-blue rain slicker (#2E5B88) with damp raindrop flecks over a cozy ochre-gold knit turtleneck (#E2A83E). "
            "At chest height she holds up a gleaming vintage round brass pocket barometer (#E2A83E) with a cream dial face."
        ),
        "happy": "delighted eureka weather-watcher smile, twinkling eccentric eyes",
        "impatient": "wind-blown flustered scowl, squinting upward as if scolding a stubborn raincloud while tapping her brass barometer",
    },
    {
        "slug": "capitan-salvo",
        "name": "Capitan Salvo & Green Parrot",
        "aspect": "1x1",
        "bg": "solid flat pure white",
        "desc": (
            "a gruff, golden-hearted Italian sea captain in his 50s with deep sun-bronzed brown skin (#613820), weathered crow's-feet around warm eyes, "
            "a full neat salt-and-pepper beard and moustache, a navy Mediterranean-blue captain's visor cap (#2E5B88) with an ochre-gold anchor emblem (#E2A83E), "
            "and a chunky cream-and-blue striped fisherman knit sweater under an open kraft-canvas sea jacket (#C89B63). "
            "Perched neatly on his left shoulder (well inside the 15% side margin) is a lively, plump olive-green parrot (#5B7A47) with a curved ochre-gold beak and tiny terracotta wing accent."
        ),
        "happy": "big booming sea-captain grin crinkled warmly around his eyes while his green parrot flaps one wing happily",
        "impatient": "gruff seafarer scowl beneath bushy salt-and-pepper brows while the green parrot squawks impatiently with slightly ruffled feathers",
    },
    {
        "slug": "sofia-e-luca",
        "name": "Sofia & Luca (Wedding Couple)",
        "aspect": "3x2",
        "bg": "solid flat pale muted sage-gray (#D6DDD8)",
        "white_outfit": True,
        "couple": True,
        "desc": (
            "a sweet young Italian wedding couple standing close shoulder-to-shoulder: "
            "on the left, Sofia (warm fair-olive skin #EAC09E, soft dark romantic updo, delicate scalloped warm-cream lace wedding veil (#FAF3E3) and vintage cream lace bridal bodice, "
            "holding a small hand-tied bouquet of olive sprigs #5B7A47, cream blossoms, and tiny yellow lemons #E2A83E at chest height); "
            "on the right, Luca (warm olive-tan skin #D59C73, neat dark wavy hair, warm Tuscan-terracotta vintage linen suit (#C85A32) over a crisp cream shirt and olive-green tie, "
            "wearing a tiny cream flower and olive-leaf boutonniere). Keep BOTH heads completely level at the exact same height (~30%-35% down from top) and both torsos flush to the bottom edge."
        ),
        "happy": "both Sofia and Luca beaming joyfully side-by-side with radiant, relieved newlywed smiles",
        "impatient": "both Sofia and Luca looking sweetly flustered and worried about their late wedding planner, furrowed brows and nervous frowns",
    },
]


PIAZZAS = [
    {
        "ch": 1,
        "slug": "piazza-del-sole",
        "name": "Piazza del Sole",
        "is_anchor": True,
        "night": False,
        "forbid": "any fountains, stone fountains, potted lemon trees, or cats",
        "base_desc": (
            "a sunlit traditional Italian village cobblestone square in warm morning light: "
            "warm cream-stucco and ochre stone facades with Tuscan terracotta roof tiles, wooden shuttered windows, "
            "a delicate wrought-iron balcony, gentle climbing olive vines, distant rolling hills under a soft pale-blue morning sky, "
            "and wide, calm, sunlit warm-cream and sand cobblestones across the entire lower 45%."
        ),
        "props": [
            ("landmark", "stone-fountain", "1x1", "center midground of a sunlit cobblestone square (looking slightly downward ~15 degrees)", "a classic tiered octagonal carved Italian limestone village fountain with soft moss accents and clear turquoise-blue water cascading gently into the basin"),
            ("seating", "potted-lemon-trees", "4x3", "midground framing pair (arranged cleanly side-by-side with generous space between them)", "two rustic Tuscan terracotta planters holding lush olive-green potted lemon trees dotted with bright golden-ochre lemons and warm cream blossoms"),
            ("detail", "sleeping-tabby-cat", "1x1", "midground cobblestone step or sunlit stone ledge", "a cozy ginger-ochre tabby cat curled up fast asleep in a warm patch of morning sunlight"),
        ],
    },
    {
        "ch": 2,
        "slug": "il-prato-del-tendone",
        "name": "Il Prato del Tendone",
        "style_ref": "piazza-del-sole",
        "style_ref_label": "Piazza del Sole (`base`)",
        "night": False,
        "forbid": "any circus tents, big-top tents, painted wagons, or bunting flags",
        "base_desc": (
            "a breezy sunlit grassy meadow just outside a Tuscan hill town in warm late-morning light: "
            "soft rolling olive-green pastureland bordered by low rustic dry-stone field walls and gnarled olive trees, "
            "tall cypresses and a distant cluster of terracotta-roofed Italian village buildings on the horizon under a soft morning sky, "
            "and a calm, open, softly painted winding dirt meadow path through sun-warmed grass across the entire lower 45%."
        ),
        "props": [
            ("landmark", "striped-circus-tent", "4x3", "upper-center meadow midground", "a charming vintage Italian circus big-top tent with alternating Tuscan terracotta (#C85A32) and warm cream (#FAF3E3) vertical stripes, scalloped canvas valance, wooden tent stakes, and a small ochre pennant flag at the peak"),
            ("seating", "painted-circus-wagons", "4x3", "midground pasture edge", "two whimsical vintage wooden circus performer wagons with spoked wooden wheels, curved roofs, and folk-painted panels in Mediterranean blue, ochre gold, and terracotta"),
            ("detail", "bunting-flags", "4x3", "upper-mid sky/canopy span", "a graceful swooping string of triangular paper bunting flags in Tuscan terracotta, ochre gold, warm cream, and Mediterranean blue strung between two slender wooden poles"),
        ],
    },
    {
        "ch": 3,
        "slug": "piazzale-della-stazione",
        "name": "Piazzale della Stazione",
        "style_ref": "il-prato-del-tendone",
        "style_ref_label": "Il Prato del Tendone (`base`)",
        "night": False,
        "forbid": "any clocks, station clocks, cast-iron benches, luggage/suitcases, or cats",
        "base_desc": (
            "a vintage Italian limestone railway station square in crisp afternoon sunlight: "
            "a classic arched warm-cream stone railway station building across the center-upper midground with tall arched glass windows, "
            "a wrought-iron platform canopy, flanking cypress trees and pastel plaster townhouses, a clean empty stone pediment above the central arch, "
            "and calm, open sunlit travertine flagstones across the entire lower 45%."
        ),
        "props": [
            ("landmark", "arched-station-clock", "1x1", "upper-center stone facade midground", "an ornate vintage Italian arched limestone station clock surround with wrought-iron scrollwork, warm cream clock face, Roman numerals, and dark espresso hands"),
            ("seating", "cast-iron-benches", "4x3", "midground station forecourt", "two classic curved Italian railway benches with dark espresso-bronze scrolled cast-iron armrests and warm kraft-oak wooden slats"),
            ("detail", "station-cat", "1x1", "midground flagstone corner", "a sleek black-and-cream tuxedo station cat sitting alertly beside a small belted kraft-tan leather vintage suitcase"),
        ],
    },
    {
        "ch": 4,
        "slug": "la-terrazza-della-sagra",
        "name": "La Terrazza della Sagra",
        "style_ref": "piazza-del-sole",
        "style_ref_label": "Piazza del Sole (`base`)",
        "night": False,
        "forbid": "any fountains, wine fountains, dining/feast tables, benches, or paper lanterns",
        "base_desc": (
            "a golden-afternoon hilltop stone terrace overlooking rolling Tuscan vineyards and cypress valleys: "
            "a low rustic carved-stone balustrade bordering the midground overlook, weathered oak pergola posts framing the sides with sunlit grapevine leaves, "
            "hazy sunlit vineyard ridges stretching into the distance under a warm afternoon sky, "
            "and calm, open warm sandstone terrace paving across the entire lower 45%."
        ),
        "props": [
            ("landmark", "stone-wine-fountain", "1x1", "center midground terrace", "a festive carved limestone Italian sagra fountain spilling deep ruby-terracotta festival wine from a carved lion spout into a stone basin"),
            ("seating", "long-feast-tables", "4x3", "midground terrace plaza", "long rustic wooden Italian village feast tables draped with warm cream linen runners, terracotta ceramic pitchers, and simple wooden benches"),
            ("detail", "paper-lanterns", "4x3", "upper-mid pergola canopy span", "warm glowing festoon strings of round ribbed festival paper lanterns in ochre gold, Tuscan terracotta, and warm cream"),
        ],
    },
    {
        "ch": 5,
        "slug": "il-portico-vecchio",
        "name": "Il Portico Vecchio",
        "style_ref": "il-prato-del-tendone",
        "style_ref_label": "Il Prato del Tendone (`base`)",
        "night": False,
        "forbid": "any stone wells, café/bistro tables, umbrellas, or umbrella stands",
        "base_desc": (
            "a sheltered medieval Italian stone arcade (portico) during a gentle summer rainshower: "
            "graceful rounded limestone arches along the midground casting warm dry shelter inside while framing misty rain-veiled village rooftops beyond, "
            "cozy warm amber wall sconces mounted high on the stone piers contrasting against cool slate-blue rain mist outside, "
            "and calm, open sheltered warm stone floor tiles across the entire lower 45%."
        ),
        "props": [
            ("landmark", "carved-stone-well", "1x1", "midground stone courtyard opening", "a weathered medieval carved limestone courtyard well with subtle olive moss, a wrought-iron crossbar, rope pulley, and small copper bucket"),
            ("seating", "covered-bistro-tables", "4x3", "midground portico edge", "two cozy small round oak bistro tables with bentwood chairs sheltered beneath wide Tuscan-terracotta canvas market umbrellas"),
            ("detail", "brass-umbrella-stand", "1x1", "midground stone pillar base", "a tall hammered vintage brass umbrella stand holding three folded wooden-handled market umbrellas in terracotta, blue, and ochre stripes"),
        ],
    },
    {
        "ch": 6,
        "slug": "il-molo-del-porto",
        "name": "Il Molo del Porto",
        "style_ref": "piazza-del-sole",
        "style_ref_label": "Piazza del Sole (`base`)",
        "night": False,
        "forbid": "any lighthouses, deck chairs, beach chairs, or seagulls",
        "base_desc": (
            "a breezy sunlit Italian harbor boardwalk overlooking sparkling Mediterranean-blue water (#2E5B88): "
            "gentle bobbing painted wooden fishing boats in the mid-distance, pastel coastal cliffside houses across the bay under wispy sunlit clouds, "
            "coiled hemp rope and low weathered timber bollards along the pier edge, "
            "and calm, open sunlit kraft-oak boardwalk planks across the entire lower 45%."
        ),
        "props": [
            ("landmark", "striped-harbor-lighthouse", "1x1", "upper-mid harbor breakwater", "a charming Italian coastal stone lighthouse painted in warm cream and Tuscan terracotta horizontal bands with an iron lantern gallery at the top"),
            ("seating", "blue-white-deck-chairs", "4x3", "midground wooden boardwalk", "two classic folding wooden coastal deck chairs with Mediterranean-blue and warm-cream striped canvas slings"),
            ("detail", "pier-seagulls", "1x1", "midground timber mooring bollards", "two cheerful coastal cream-and-gray seagulls perched naturally atop weathered timber harbor mooring posts wrapped with thick hemp rope"),
        ],
    },
    {
        "ch": 7,
        "slug": "il-giardino-degli-ulivi",
        "name": "Il Giardino degli Ulivi",
        "style_ref": "il-prato-del-tendone",
        "style_ref_label": "Il Prato del Tendone (`base`)",
        "night": False,
        "forbid": "any wedding arches, floral arches, café tables, scooters/Vespas, or tin cans",
        "base_desc": (
            "a romantic sunlit Italian stone courtyard garden framed by ancient gnarled olive trees: "
            "warm cream-limestone garden walls draped in creeping olive ivy, soft terracotta garden urns set into distant wall niches, "
            "dappled golden-hour sunlight filtering through silvery-green olive foliage, "
            "and calm, open warm limestone courtyard flagstones scattered lightly with pale cream petals across the entire lower 45%."
        ),
        "props": [
            ("landmark", "floral-wedding-arch", "4x3", "upper-center courtyard garden", "a romantic curved wrought-iron and carved-wood wedding arch abundantly woven with silvery olive branches, warm cream garden roses, and terracotta blossoms"),
            ("seating", "white-draped-cafe-tables", "4x3", "midground courtyard terrace", "two intimate round café tables draped in flowing floor-length warm cream linen cloths, each topped with a tiny olive-sprig vase and brass candleholder"),
            ("detail", "vintage-vespa-tin-cans", "4x3", "midground courtyard corner", "a charming Mediterranean-blue vintage Italian scooter (Vespa) with cream saddle, festive cream wedding ribbons, and trailing tin cans"),
        ],
    },
    {
        "ch": 8,
        "slug": "piazza-delle-stelle",
        "name": "Piazza delle Stelle",
        "style_ref": "il-prato-del-tendone",
        "style_ref_label": "Il Prato del Tendone (`base`)",
        "night": True,
        "forbid": "any clock towers, café/bistro tables, candle lanterns on tables, or fireworks",
        "base_desc": (
            "an enchanting midnight-blue Italian festival piazza during La Notte Bianca: "
            "a deep starry twilight-indigo sky (#1E3250 to #2E5B88) in the upper 18%, warm sunlit-cream and ochre village facades illuminated by strings of glowing golden festoon bulbs (#E2A83E, #FAF3E3) "
            "casting cozy warm amber pools across the midground so dark foreground ink characters still stand out crisply, "
            "and calm, lantern-warmed stone cobblestones across the entire lower 45%."
        ),
        "props": [
            ("landmark", "illuminated-clock-tower", "1x1", "upper-center night piazza", "a grand historic Italian stone piazza clock tower with a warm glowing cream clock face, terracotta tiled spire, and soft golden festival uplighting"),
            ("seating", "lantern-bistro-tables", "4x3", "midground festival square", "two intimate wooden café tables with warm cream runners, small bentwood chairs, and glowing brass-and-glass tabletop candle lanterns"),
            ("detail", "rooftop-fireworks", "4x3", "upper twilight sky band", "joyful hand-painted gouache bursts of warm ochre-gold (#E2A83E), Tuscan terracotta (#C85A32), and warm cream (#FAF3E3) fireworks blooming softly"),
        ],
    },
]


SOUVENIRS = [
    ("ch1", "brass-morning-bell", "a vintage Italian polished brass morning service bell (#E2A83E) with a turned dark-oak handle (#C89B63), warm metallic highlights, and subtle clapper visible underneath"),
    ("ch2", "mini-juggling-pin", "a cheerful hand-painted wooden circus juggling club/pin striped in Tuscan terracotta (#C85A32), ochre gold (#E2A83E), and warm cream (#FAF3E3) with a little turned knob tip"),
    ("ch3", "vintage-brass-whistle", "a classic Italian railway conductor's antique brass whistle (#E2A83E) with a small ring loop and a short braided Tuscan-terracotta lanyard cord (#C85A32)"),
    ("ch4", "ceramic-olive-oil-cruet", "a traditional Italian majolica glazed ceramic olive-oil cruet bottle in warm cream (#FAF3E3) hand-painted with olive-leaf (#5B7A47) and terracotta (#C85A32) garlands and a cork stopper"),
    ("ch5", "brass-barometer", "a vintage round polished brass marine weather barometer (#E2A83E) with a warm cream dial face (#FAF3E3), delicate espresso-ink markings, brass bezel, and tiny wooden base stand"),
    ("ch6", "carved-wooden-boat", "a charming hand-carved miniature wooden Italian fishing gozzo boat (#C89B63) with a Mediterranean-blue hull stripe (#2E5B88), tiny terracotta trim, and furled cream canvas sail"),
    ("ch7", "silver-confetti-bowl", "a small scalloped pewter-silver Italian keepsake dish filled with pastel cream and ochre-gold sugared-almond confetti and a tiny tied olive-green ribbon"),
    ("ch8", "golden-piazza-key", "an ornate antique golden master key to the piazza (#E2A83E) featuring a decorative sunburst bow, engraved ward teeth, and a tiny terracotta silk tassel"),
]


POSTCARDS = [
    ("ch1", "piazza-del-sole", "Piazza del Sole", "sunlit Piazza del Sole in warm morning light—terracotta rooftops, wrought-iron balconies, potted lemon trees, and a carved stone village fountain overlooking rolling olive hills"),
    ("ch2", "il-prato-del-tendone", "Il Prato del Tendone", "breezy sunlit green meadow outside an Italian hill town featuring a terracotta-and-cream striped circus big-top tent, painted performer wagons, and fluttering festival bunting flags"),
    ("ch3", "piazzale-della-stazione", "Piazzale della Stazione", "the vintage arched limestone railway station square with its grand arched station clock, curved cast-iron benches, cypress trees, and crisp afternoon sunlight"),
    ("ch4", "la-terrazza-della-sagra", "La Terrazza della Sagra", "the golden-hour hilltop stone terrace overlooking Tuscan vineyards with long linen-draped feast tables, a carved wine fountain, and glowing paper lanterns under a grapevine pergola"),
    ("ch5", "il-portico-vecchio", "Il Portico Vecchio", "the cozy medieval stone arcade glowing warmly with brass lanterns and sheltered terracotta café umbrellas while soft silver-blue summer rain falls across the village outside"),
    ("ch6", "il-molo-del-porto", "Il Molo del Porto", "the sunny Italian harbor boardwalk with bobbing wooden fishing boats, striped blue-and-cream deck chairs, a terracotta-banded lighthouse, and sparkling Mediterranean blue water"),
    ("ch7", "il-giardino-degli-ulivi", "Il Giardino degli Ulivi", "the romantic limestone courtyard garden framed by ancient gnarled olive trees, a blooming floral wedding arch, cream-draped tables, and a ribbon-decorated blue vintage Vespa"),
    ("ch8", "piazza-delle-stelle", "Piazza delle Stelle", "the grand Golden Master Postcard of Piazza delle Stelle at midnight—an illuminated historic clock tower, glowing festoon bulbs, candlelit café tables, and warm golden fireworks bursting across a starry indigo sky"),
]


INFINITIVES = [
    ("mangiare", "to eat", "a crisp fork, rounded knife, and steaming round pasta plate"),
    ("bere", "to drink", "a tilted glass or classic espresso cup with two rising steam curls"),
    ("dormire", "to sleep", "a plump pillow beside a crescent moon and three tidy 'Z' letters"),
    ("pagare", "to pay", "two stacked round coins held over an open welcoming palm"),
    ("aprire", "to open", "a wooden shop door swung halfway open with a clean directional curve"),
    ("chiudere", "to close", "a sturdy classic padlock clicked shut with keyhole detail"),
    ("leggere", "to read", "an open hardcover storybook with gently curved pages and text lines"),
    ("correre", "to run", "a brisk tilted sneaker with three crisp horizontal speed lines behind it"),
]


ADJECTIVE_SEALS = [
    ("pieno", "full", "a cup brimming to the top with gentle liquid wave lines"),
    ("vuoto", "empty", "a tipped-over hollow glass outline completely empty inside"),
    ("aperto", "open", "an open cardboard parcel box with flaps folded outward"),
    ("chiuso", "closed", "a neatly sealed wrapped parcel bound with crossed twine"),
    ("dolce", "sweet", "a swirled wrapped bonbon candy flanked by two tiny four-point sparkles"),
    ("salato", "salty", "a tilted glass salt shaker sprinkling four crisp ink dots"),
    ("buono", "good", "a bold classic thumbs-up emblem with a small laurel arc"),
    ("cattivo", "bad", "a grumpy little zigzag storm cloud or sour lemon scowl"),
    ("fresco", "fresh", "a crisp basil leaf with two sparkling morning dewdrops"),
    ("pronto", "ready", "a gleaming service counter bell with two crisp chime arcs above it"),
    ("bagnato", "wet", "three crisp falling raindrops splashing lightly on a puddle arc"),
    ("asciutto", "dry", "a warm radiating sun above a crisp folded dry cloth"),
    ("pesante", "heavy", "a solid flat-bottomed iron weight pressing down on a base line"),
    ("leggero", "lightweight", "a graceful curved bird feather floating gently mid-air"),
    ("pulito", "clean", "two crisp shining four-point sparkle stars beside a gleaming curve"),
    ("lungo", "long", "a long horizontal double-ended ruler arrow spanning side to side"),
    ("corto", "short", "a compact short double-ended arrow tucked tightly in the center"),
    ("alto", "tall / high", "a tall upward-pointing arrow rising past a mountain peak"),
    ("basso", "short / low", "a low downward-pointing arrow resting just above a flat ground line"),
    ("vicino", "near", "two overlapping tight concentric circles / close pin and dot"),
    ("lontano", "far", "a tiny distant horizon peak reached by a long curving dotted path"),
    ("bello", "beautiful", "a blooming five-petal flower framed by two tiny four-point sparkles"),
    ("brutto", "ugly", "a comical tangled zigzag scribble beside a drooping wilted stem"),
    ("felice", "happy", "a joyful smiling sun face with warm cheerful rays"),
    ("triste", "sad", "a small teardrop falling beside a gentle downturned frown arc"),
    ("facile", "easy", "a breezy bold checkmark floating over a light feather"),
    ("difficile", "difficult", "an intricate knotted pretzel-tangle puzzle loop"),
    ("libero", "free / available", "an open birdcage door with a tiny bird soaring upward"),
]


def build_character_prompt(char: dict, mode: str) -> str:
    """Build pure copy-pasteable prompt text for a character portrait or expression."""
    lines: list[str] = []

    if mode == "neutral":
        if not char.get("is_anchor"):
            lines.append(CHARACTER_REF_FROM_NONNA)
            lines.append("")
        lines.append(CHARACTER_STYLE_CORE)
        if char.get("couple"):
            lines.append(
                "3:2 landscape double portrait framed waist-up, centered horizontally with ~12% clean empty margin on the left and right edges. "
                "Both torsos must extend cleanly all the way to the very bottom edge (0px bottom margin, no floating cut or vignette fade). "
                "Both heads completely level (0-degree tilt) at the exact same height, with both pairs of eyes aligned horizontally ~30% to 35% down from the top edge."
            )
        else:
            lines.append(CHARACTER_FRAMING_SOLO)
        lines.append(f"Subject: {char['desc']}")
        lines.append("Expression: warm, attentive, welcoming neutral ordering smile.")
        lines.append(
            f"Isolated on a {char['bg']} background. Keep the background completely clean and empty—no background scenery, no floor shadow, no text, no border, no frame."
        )
    elif mode in ("happy", "impatient"):
        lines.append(CHARACTER_REF_EXPRESSION)
        lines.append("")
        lines.append(CHARACTER_STYLE_CORE)
        lines.append(f"Character reminder: {char['name']}.")
        lines.append(f"New expression to render: {char[mode]}.")
        lines.append(
            f"Keep the {char['bg']} background completely clean and empty—no background scenery, no text, no border, no frame."
        )
    elif mode == "vip":
        lines.append(CHARACTER_REF_EXPRESSION)
        lines.append("")
        lines.append(CHARACTER_STYLE_CORE)
        lines.append(f"Character reminder: {char['name']} (Audio-Only VIP variant).")
        lines.append(f"Modification: {char['vip_note']}")
        lines.append(
            f"Keep the {char['bg']} background completely clean and empty—no background scenery, no text, no border, no frame."
        )

    return "\n".join(lines).strip() + "\n"


def build_vip_overlay_prompt() -> str:
    """Build prompt for standalone snap-on Audio-Only VIP sunglasses overlay."""
    return (
        "REFERENCE IMAGE INSTRUCTIONS: Use the attached reference image of Nonna Rosa purely to match espresso-ink line weight (#2C1E16), "
        "gouache highlight style, and horizontal eye width/alignment.\n\n"
        f"{CHARACTER_STYLE_CORE}\n"
        "Single isolated prop: a sleek pair of vintage Italian dark espresso-tinted sunglasses (#2C1E16 frames and opaque dark lenses with two crisp diagonal warm-cream shine streaks), "
        "viewed straight-on horizontally with 0-degree tilt, centered horizontally and positioned vertically at ~32% down from the top edge of a 1:1 canvas "
        "(so it aligns cleanly over a character's eye-line).\n"
        "Isolated on a solid flat pure white background. No face, no head, no skin, no text, no background scenery.\n"
    )


def build_piazza_base_prompt(piazza: dict) -> str:
    """Build prompt for a 9:16 Piazza base backdrop."""
    lines: list[str] = []
    if not piazza.get("is_anchor"):
        ref_name = (
            "Il Prato del Tendone"
            if piazza.get("style_ref") == "il-prato-del-tendone"
            else "Piazza del Sole"
        )
        lines.append(
            f"REFERENCE IMAGE INSTRUCTIONS: Use the attached reference image of {ref_name} ONLY as a watercolor-and-gouache brushwork, "
            "color-saturation, and lighting style swatch. Treat this as a BRAND-NEW blank canvas painted completely from scratch—"
            "do NOT edit, keep, copy, or reuse any buildings, framing walls, doors, shutters, balconies, lanterns, vines, hills, paths, "
            "trees, sky clouds, or cobblestone/ground patterns from the reference image. "
            "Match ONLY its soft painterly lineless watercolor-and-gouache texture (no heavy dark ink outlines on architecture), "
            "muted ~75-80% color saturation, subtle paper grain, camera perspective (horizon around ~50% down), "
            "and vertical safe-zone proportions (simple open sky in the top 15-20%, focal setting in the 20%-55% middle band, "
            "and calm uncluttered ground across the bottom 45%). Paint the completely new Italian setting described below."
        )
        lines.append("")

    lighting = (
        "Rich twilight/midnight-blue evening lighting illuminated by strings of glowing golden festoon bulbs and warm amber lanterns (#E2A83E, #FAF3E3) "
        "so the mid-ground facades stay warmly lit and bright enough for dark espresso-ink characters in front to read cleanly."
        if piazza["night"]
        else "Warm upper-left Mediterranean sunlight (~45 degrees) casting soft sunlit highlights and gentle atmospheric depth."
    )

    lines.append(
        "Vertical 9:16 mobile game environment background in cozy hand-painted Italian watercolor-and-gouache storybook style "
        "(soft painterly shapes with delicate muted edges, NO heavy dark ink outlines so foreground characters stand out cleanly), "
        f"subtle matte paper grain, and muted warm Mediterranean palette (~75-80% saturation: {PALETTE_SUMMARY})."
    )
    lines.append(lighting)
    lines.append(
        "COMPOSITION SAFE ZONES (strictly follow): "
        "(1) Keep the top 15-20% simple and open (sky or distant soft foliage) because a striped stall awning covers it. "
        "(2) Place all focal architecture inside the middle band (18% to 55% from the top, framed comfortably within the center 75% horizontally). "
        "(3) Keep the entire bottom 45% calm, open, uncluttered ground so foreground wooden counter and UI elements stand out cleanly."
    )
    lines.append(f"Setting: {piazza['base_desc']}")
    lines.append(
        f"IMPORTANT: Do NOT include {piazza['forbid']}—keep those spots open because unlockable decoration props will be layered separately later. "
        "No people, no animals, no text, no readable signs."
    )
    return "\n".join(lines).strip() + "\n"


def build_piazza_prop_prompt(
    piazza: dict,
    slot: str,
    prop_slug: str,
    aspect: str,
    placement: str,
    prop_desc: str,
) -> str:
    """Build prompt for an isolated Piazza decoration layer prop."""
    lighting = (
        "warm golden festival lantern lighting matching the attached night Piazza"
        if piazza["night"]
        else "warm upper-left sunlight (~45 degrees) matching the attached Piazza"
    )
    if prop_slug == "white-draped-cafe-tables":
        bg_phrase = "solid flat pale muted sage-gray (#D6DDD8) background (~12-15% clean sage-gray margin around all sides)"
    elif prop_slug == "rooftop-fireworks":
        bg_phrase = "solid flat deep twilight-indigo (#1E3250) background (~12-15% clean dark indigo margin around all sides)"
    else:
        bg_phrase = "solid flat pure white background (~12-15% clean white margin around all sides)"
    return (
        "REFERENCE IMAGE INSTRUCTIONS: Use the attached Piazza backdrop strictly as a visual style, color-harmony, camera-angle, and lighting anchor. "
        "Match its exact soft watercolor-and-gouache brushwork (delicate muted edges, NO heavy dark `#2C1E16` ink outlines), "
        "~75-80% Mediterranean saturation, subtle paper grain, and slight downward camera angle (~15 degrees). "
        "Generate ONLY the isolated prop described below—do NOT redraw any piazza buildings, sky, ground tiles, or cast floor shadows.\n\n"
        f"Isolated environment decoration prop ({slot} layer for {piazza['name']}): {prop_desc}. "
        f"Tuned to sit naturally in the {placement}, lit with {lighting}. "
        f"Crisp, clean silhouette centered generously on a {bg_phrase} for easy transparent cutout. "
        "No surrounding scenery, no cobblestone/grass ground patch underneath, no people, no text.\n"
    )


def build_souvenir_prompt(idx: int, name_slug: str, desc: str) -> str:
    """Build prompt for a 1:1 counter souvenir trinket."""
    if idx == 1:
        ref = (
            "REFERENCE IMAGE INSTRUCTIONS: Use the attached reference image of Nonna Rosa purely as a line-weight and gouache-shading anchor. "
            "Match its expressive espresso-ink outline (#2C1E16), warm matte gouache cel-shading, upper-left sunlight highlight, and subtle watercolor paper grain—"
            "generating ONLY the isolated countertop trinket object below (no character)."
        )
    else:
        ref = (
            "REFERENCE IMAGE INSTRUCTIONS: Use the attached reference image of the Brass Morning Bell souvenir strictly as a scale, perspective, and style anchor. "
            "Match its exact bold espresso-ink outline thickness (#2C1E16), warm gouache cel-shading, three-quarter tabletop angle, upper-left highlight, "
            "and subtle paper grain—completely replacing the bell with the new trinket described below."
        )
    return (
        f"{ref}\n\n"
        "Single isolated countertop souvenir game icon: "
        f"{desc}. "
        "Slight three-quarter front tabletop angle, centered cleanly on a solid flat pure white background with ~15% empty white margin around the silhouette. "
        "Bold chunky espresso-ink outline (#2C1E16) that stays crisp and readable even when scaled down to 44px on a wooden market counter, "
        "warm gouache cel-shading lit from the upper-left (~45 degrees), rich tactile surface detail, and subtle paper grain. "
        "Cozy mid-century Italian storybook style. No background scene, no drop shadow onto a gray floor, no text, no frame.\n"
    )


def build_postcard_prompt(ch: int, piazza_name: str, scene_desc: str) -> str:
    """Build prompt for a 4:3 Chapter Travel Postcard."""
    gold_note = (
        " Accent the warm cream scalloped border with delicate festive ochre-gold (#E2A83E) starburst corners for the grand Chapter 8 Golden Master Postcard."
        if ch == 8
        else ""
    )
    return (
        f"REFERENCE IMAGE INSTRUCTIONS: Use the attached reference image of {piazza_name} as the architectural, palette, and atmosphere anchor. "
        "Reinterpret that exact Italian setting into a horizontal 4:3 mid-century Italian vintage travel-poster postcard illustration.\n\n"
        f"Scene: {scene_desc}. "
        "Cozy hand-painted gouache travel-poster style with crisp warm espresso-ink accent details (#2C1E16), rich Mediterranean light from the upper-left, and vintage watercolor paper grain. "
        f"Framed neatly inside a crisp warm cream (#FAF3E3) scalloped vintage postcard border.{gold_note} "
        f"Across the top or bottom banner of the poster art, feature clean, bold, hand-lettered retro Italian travel-poster typography reading exactly: \"Saluti da {piazza_name}\". "
        "Warm nostalgic storybook charm, balanced poster composition.\n"
    )


def build_stamp_prompt(
    kind: str,
    word_it: str,
    meaning_en: str,
    visual_desc: str,
    is_first: bool,
    ref_kind: str = "first-stamp",
) -> str:
    """Build prompt for a 1:1 Buoni Azione infinitive or abstract adjective stamp."""
    if is_first:
        ref_block = ""
    elif ref_kind == "adj-seal-pieno":
        ref_block = (
            "REFERENCE IMAGE INSTRUCTIONS: Use the attached adjective-seal reference image (pieno) to match exact espresso-ink stroke thickness (#2C1E16), "
            "slightly distressed rounded rubber-stamp border style, and centered icon scale—completely replacing the interior symbol with the new icon below.\n\n"
        )
    else:
        ref_block = (
            "REFERENCE IMAGE INSTRUCTIONS: Use the attached stamp reference image purely to match exact espresso-ink stroke thickness (#2C1E16), "
            "monoline hand-drawn doodle simplicity, and centered icon scale—completely replacing the symbol with the new icon below.\n\n"
        )
    if kind == "infinitive":
        ending = (
            "Flat monochrome #2C1E16 ink only—no shading gradients, no background clutter, no words or text labels.\n"
            if word_it == "dormire"
            else "Flat monochrome #2C1E16 ink only—no shading gradients, no background clutter, no text, no letters.\n"
        )
        return (
            f"{ref_block}"
            f"Minimalist single-color espresso-ink (#2C1E16) hand-drawn stencil icon representing the Italian verb \"{word_it}\" ({meaning_en}): "
            f"{visual_desc}. "
            "Centered cleanly on a solid flat warm cream (#FAF3E3) background with ~15% clean margin around the icon. "
            "Clean bold monoline hand-drawn brush strokes matching AutoDraw doodle clarity, immediately recognizable at 48px icon size. "
            f"{ending}"
        )
    return (
        f"{ref_block}"
        f"Minimalist single-color espresso-ink (#2C1E16) rubber-stamp badge icon representing the Italian adjective \"{word_it}\" ({meaning_en}): "
        f"{visual_desc}. "
        "Enclosed inside a slightly distressed rounded rubber-stamp border in #2C1E16, "
        "centered cleanly on a solid flat warm cream (#FAF3E3) background with ~12% clean margin. "
        "Clean bold monoline hand-drawn icon strokes immediately readable at 48px stamp size. "
        "Flat ink stamp style—no shading gradients, no background clutter, no text, no letters.\n"
    )


def main() -> None:
    if OUT_DIR.exists():
        shutil.rmtree(OUT_DIR)

    for sub in ("characters", "piazzas", "souvenirs", "postcards", "stamps"):
        (OUT_DIR / sub).mkdir(parents=True, exist_ok=True)

    index_lines = [
        "# Banco Matto — Copy-Paste Asset Prompts Index",
        "",
        "Generated by `scripts/generate-asset-prompts.py`. Every `.txt` file contains **only** the raw prompt to copy-paste straight into Gemini (NanoBanana 3).",
        "Always select **Format: Image** and use the aspect ratio + reference image noted in the filename and tables below.",
        "",
        "## Recommended Generation Order",
        "1. **Anchor #1 (`characters/01_nonna-rosa_neutral_1x1_NO-REF.txt`)** — generate first with **no reference image** until you love the look.",
        "2. **Anchor #2 (`piazzas/01_ch1_piazza-del-sole_base_9x16_NO-REF.txt`)** — generate next with **no reference image** until the painterly style & safe zones look right.",
        "3. **Everything else** — attach the reference image named in the filename (`REF-...`) alongside the `.txt` prompt.",
        "",
    ]

    # 1. Characters
    index_lines.append("## 1. Characters (`characters/`)")
    index_lines.append("| File | Aspect Ratio | Attach Reference Image |")
    index_lines.append("| :--- | :---: | :--- |")

    c_num = 1
    for char in CHARACTERS:
        slug = char["slug"]
        aspect = char["aspect"]
        if char.get("is_anchor"):
            fname = f"{c_num:02d}_{slug}_neutral_{aspect}_NO-REF.txt"
            (OUT_DIR / "characters" / fname).write_text(build_character_prompt(char, "neutral"), encoding="utf-8")
            index_lines.append(f"| [{fname}](./characters/{fname}) | `{aspect.replace('x', ':')}` | None (Style Anchor #1) |")
            c_num += 1
        else:
            fname = f"{c_num:02d}_{slug}_neutral_{aspect}_REF-nonna-rosa-neutral.txt"
            (OUT_DIR / "characters" / fname).write_text(build_character_prompt(char, "neutral"), encoding="utf-8")
            index_lines.append(f"| [{fname}](./characters/{fname}) | `{aspect.replace('x', ':')}` | Nonna Rosa (`neutral`) |")
            c_num += 1

        for mood in ("happy", "impatient"):
            fname = f"{c_num:02d}_{slug}_{mood}_{aspect}_REF-{slug}-neutral.txt"
            (OUT_DIR / "characters" / fname).write_text(build_character_prompt(char, mood), encoding="utf-8")
            index_lines.append(f"| [{fname}](./characters/{fname}) | `{aspect.replace('x', ':')}` | {char['name']} (`neutral`) |")
            c_num += 1

        if char.get("has_vip"):
            fname = f"{c_num:02d}_{slug}_vip-shades_{aspect}_REF-{slug}-neutral.txt"
            (OUT_DIR / "characters" / fname).write_text(build_character_prompt(char, "vip"), encoding="utf-8")
            index_lines.append(f"| [{fname}](./characters/{fname}) | `{aspect.replace('x', ':')}` | {char['name']} (`neutral`) |")
            c_num += 1

    vip_overlay_fname = f"{c_num:02d}_vip-shades-overlay_1x1_REF-nonna-rosa-neutral.txt"
    (OUT_DIR / "characters" / vip_overlay_fname).write_text(build_vip_overlay_prompt(), encoding="utf-8")
    index_lines.append(f"| [{vip_overlay_fname}](./characters/{vip_overlay_fname}) | `1:1` | Nonna Rosa (`neutral`) |")
    index_lines.append("")

    # 2. Piazzas + 24 decoration props
    index_lines.append("## 2. Piazzas & Decoration Props (`piazzas/`)")
    index_lines.append("| File | Aspect Ratio | Attach Reference Image |")
    index_lines.append("| :--- | :---: | :--- |")

    p_num = 1
    for p in PIAZZAS:
        ch_tag = f"ch{p['ch']}"
        if p.get("is_anchor"):
            base_fname = f"{p_num:02d}_{ch_tag}_{p['slug']}_base_9x16_NO-REF.txt"
            ref_label = "None (Style Anchor #2)"
        else:
            style_ref = p.get("style_ref", "piazza-del-sole")
            base_fname = f"{p_num:02d}_{ch_tag}_{p['slug']}_base_9x16_REF-{style_ref}.txt"
            ref_label = p.get("style_ref_label", "Piazza del Sole (`base`)")
        (OUT_DIR / "piazzas" / base_fname).write_text(build_piazza_base_prompt(p), encoding="utf-8")
        index_lines.append(f"| [{base_fname}](./piazzas/{base_fname}) | `9:16` | {ref_label} |")
        p_num += 1

        for slot, prop_slug, aspect, placement, prop_desc in p["props"]:
            prop_fname = f"{p_num:02d}_{ch_tag}_{p['slug']}_{slot}_{prop_slug}_{aspect}_REF-{p['slug']}-base.txt"
            (OUT_DIR / "piazzas" / prop_fname).write_text(
                build_piazza_prop_prompt(p, slot, prop_slug, aspect, placement, prop_desc), encoding="utf-8"
            )
            index_lines.append(f"| [{prop_fname}](./piazzas/{prop_fname}) | `{aspect.replace('x', ':')}` | {p['name']} (`base`) |")
            p_num += 1
    index_lines.append("")

    # 3. Souvenirs
    index_lines.append("## 3. Chapter Souvenirs (`souvenirs/`)")
    index_lines.append("| File | Aspect Ratio | Attach Reference Image |")
    index_lines.append("| :--- | :---: | :--- |")

    for idx, (ch_tag, slug, desc) in enumerate(SOUVENIRS, start=1):
        ref_tag = "REF-nonna-rosa-neutral" if idx == 1 else "REF-brass-morning-bell"
        ref_human = "Nonna Rosa (`neutral`)" if idx == 1 else "Brass Morning Bell"
        fname = f"{idx:02d}_{ch_tag}_{slug}_1x1_{ref_tag}.txt"
        (OUT_DIR / "souvenirs" / fname).write_text(build_souvenir_prompt(idx, slug, desc), encoding="utf-8")
        index_lines.append(f"| [{fname}](./souvenirs/{fname}) | `1:1` | {ref_human} |")
    index_lines.append("")

    # 4. Postcards
    index_lines.append("## 4. Chapter Postcards (`postcards/`)")
    index_lines.append("| File | Aspect Ratio | Attach Reference Image |")
    index_lines.append("| :--- | :---: | :--- |")

    for idx, (ch_tag, p_slug, p_name, scene_desc) in enumerate(POSTCARDS, start=1):
        fname = f"{idx:02d}_{ch_tag}_{p_slug}_postcard_4x3_REF-{p_slug}-base.txt"
        (OUT_DIR / "postcards" / fname).write_text(build_postcard_prompt(idx, p_name, scene_desc), encoding="utf-8")
        index_lines.append(f"| [{fname}](./postcards/{fname}) | `4:3` | {p_name} (`base`) |")
    index_lines.append("")

    # 5. Stamps (Infinitives + Adjective Seals)
    index_lines.append("## 5. Action Tickets & Adjective Seals (`stamps/`)")
    index_lines.append("| File | Aspect Ratio | Attach Reference Image |")
    index_lines.append("| :--- | :---: | :--- |")

    s_num = 1
    for word_it, meaning_en, visual_desc in INFINITIVES:
        is_first = s_num == 1
        ref_tag = "NO-REF" if is_first else "REF-first-stamp"
        ref_human = "None (Stamp Anchor)" if is_first else "First Stamp (`mangiare`)"
        fname = f"{s_num:02d}_infinitive_{word_it}_1x1_{ref_tag}.txt"
        (OUT_DIR / "stamps" / fname).write_text(
            build_stamp_prompt("infinitive", word_it, meaning_en, visual_desc, is_first), encoding="utf-8"
        )
        index_lines.append(f"| [{fname}](./stamps/{fname}) | `1:1` | {ref_human} |")
        s_num += 1

    for word_it, meaning_en, visual_desc in ADJECTIVE_SEALS:
        is_first_seal = s_num == 9
        ref_tag = "REF-first-stamp" if is_first_seal else "REF-adj-seal-pieno"
        ref_human = "First Stamp (`mangiare`)" if is_first_seal else "First Adjective Seal (`pieno`)"
        ref_kind = "first-stamp" if is_first_seal else "adj-seal-pieno"
        fname = f"{s_num:02d}_adj-seal_{word_it}_1x1_{ref_tag}.txt"
        (OUT_DIR / "stamps" / fname).write_text(
            build_stamp_prompt("adjective", word_it, meaning_en, visual_desc, False, ref_kind=ref_kind),
            encoding="utf-8",
        )
        index_lines.append(f"| [{fname}](./stamps/{fname}) | `1:1` | {ref_human} |")
        s_num += 1

    (OUT_DIR / "README.md").write_text("\n".join(index_lines) + "\n", encoding="utf-8")

    total_files = sum(1 for p in OUT_DIR.rglob("*.txt"))
    print(f"Generated {total_files} prompt files + README.md in {OUT_DIR}")


if __name__ == "__main__":
    main()
