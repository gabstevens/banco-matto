import type { PiazzaSlot, PlayerProfile } from '../types/game';
import { CHAPTERS } from './campaign';
import { ECONOMY_CONFIG } from './economyConfig';

export interface PiazzaGroundShadow {
  width?: string;
  height?: string;
  offsetX?: string;
  offsetY?: string;
  opacity?: number;
}

export interface PiazzaPropPiece {
  assetPath: string;
  anchorClassName?: string;
  groundShadow?: PiazzaGroundShadow;
  filter?: string;
  style: {
    left?: string;
    right?: string;
    top?: string;
    bottom?: string;
    width: string;
    transform?: string;
    zIndex?: number;
  };
}

export type PiazzaFallbackIconKind =
  | 'fountain'
  | 'trees'
  | 'cat'
  | 'tent'
  | 'wagons'
  | 'bunting'
  | 'clock'
  | 'bench'
  | 'arch'
  | 'tables'
  | 'lanterns'
  | 'well'
  | 'umbrella'
  | 'lighthouse'
  | 'chairs'
  | 'seagulls'
  | 'vespa'
  | 'fireworks'
  | 'generic';

export interface PiazzaDecorationSpec {
  id: string;
  piazzaId: string;
  slot: PiazzaSlot;
  nameIt: string;
  nameEn: string;
  description: string;
  cost: number;
  swatch: string;
  renderMode: 'anchored' | 'full-canvas';
  pieces: PiazzaPropPiece[];
  fallbackIcon: PiazzaFallbackIconKind;
  isPrimarySignature?: boolean;
}

export interface PiazzaSpec {
  id: string;
  chapterId: number;
  nameIt: string;
  nameEn: string;
  taglineEn: string;
  description: string;
  baseAssetPath: string;
  postcardAssetPath: string;
  souvenirId: string;
  isNight?: boolean;
  isRainy?: boolean;
  fallbackSkyTop: string;
  fallbackSkyBottom: string;
  fallbackGround: string;
  fallbackAccent: string;
  decorations: PiazzaDecorationSpec[];
}

function dec(
  piazzaId: string,
  slot: PiazzaSlot,
  slug: string,
  opts: {
    nameIt: string;
    nameEn: string;
    description: string;
    swatch: string;
    fallbackIcon: PiazzaFallbackIconKind;
    isPrimarySignature?: boolean;
    renderMode?: 'anchored' | 'full-canvas';
    pieces?: PiazzaPropPiece[];
  },
): PiazzaDecorationSpec {
  const id = `${piazzaId}_${slot}_${slug}`;
  return {
    id,
    piazzaId,
    slot,
    nameIt: opts.nameIt,
    nameEn: opts.nameEn,
    description: opts.description,
    cost: ECONOMY_CONFIG.piazzaDecorationPrices[id] ?? 100,
    swatch: opts.swatch,
    renderMode: opts.renderMode ?? 'anchored',
    fallbackIcon: opts.fallbackIcon,
    isPrimarySignature: opts.isPrimarySignature,
    pieces: opts.pieces ?? [
      {
        assetPath: `/assets/piazzas/${id}.webp`,
        style:
          slot === 'landmark'
            ? { left: '50%', top: '28%', width: '40%', transform: 'translateX(-50%)', zIndex: 2 }
            : slot === 'seating'
              ? { right: '4%', top: '41%', width: '32%', zIndex: 3 }
              : { left: '8%', top: '48%', width: '24%', zIndex: 4 },
      },
    ],
  };
}

export const PIAZZAS: PiazzaSpec[] = [
  {
    id: 'piazza-del-sole',
    chapterId: 1,
    nameIt: 'Piazza del Sole',
    nameEn: 'Sunlit Cobblestone Square',
    taglineEn: 'Chapter 1 · Morning Village Square',
    description: 'Sunlit limestone arches, warm shutters, and morning cobblestones.',
    baseAssetPath: '/assets/piazzas/piazza-del-sole_base.webp',
    postcardAssetPath: '/assets/postcards/ch1_piazza-del-sole_postcard.webp',
    souvenirId: 'souvenir-ch1-bell',
    fallbackSkyTop: '#D9ECFA',
    fallbackSkyBottom: '#FAF0D9',
    fallbackGround: '#DEC69E',
    fallbackAccent: '#C85A32',
    decorations: [
      dec('piazza-del-sole', 'landmark', 'stone-fountain', {
        nameIt: 'Fontana di Pietra',
        nameEn: 'Carved Stone Fountain',
        description: 'Gurgling octagonal village fountain in the sunlit square.',
        swatch: '#9DB8C4',
        fallbackIcon: 'fountain',
        isPrimarySignature: true,
        pieces: [
          {
            assetPath: '/assets/piazzas/piazza-del-sole_landmark_stone-fountain.webp',
            groundShadow: { width: '96%', height: '16%', offsetX: '-4%', offsetY: '35%', opacity: 0.32 },
            filter: 'brightness(0.97) contrast(0.96) saturate(0.96)',
            style: { left: '55.5%', bottom: '39.2%', width: '24%', transform: 'translateX(-50%)', zIndex: 2 },
          },
        ],
      }),
      dec('piazza-del-sole', 'landmark', 'sun-sundial', {
        nameIt: 'Meridiana Antica',
        nameEn: 'Terracotta Sundial Pillar',
        description: 'Carved travertine sundial marking market hours.',
        swatch: '#E2A83E',
        fallbackIcon: 'clock',
        pieces: [
          {
            assetPath: '/assets/piazzas/piazza-del-sole_landmark_sun-sundial.webp',
            groundShadow: { width: '80%', height: '14%', offsetX: '-4%', offsetY: '35%', opacity: 0.28 },
            style: { left: '55.5%', bottom: '39.5%', width: '15%', transform: 'translateX(-50%)', zIndex: 2 },
          },
        ],
      }),
      dec('piazza-del-sole', 'seating', 'potted-lemon-trees', {
        nameIt: 'Limoni in Vaso',
        nameEn: 'Potted Lemon Trees',
        description: 'Pair of bright Sicilian lemon trees flanking your counter.',
        swatch: '#5B7A47',
        fallbackIcon: 'trees',
        isPrimarySignature: true,
        pieces: [
          {
            assetPath: '/assets/piazzas/piazza-del-sole_seating_potted-lemon-trees_left.webp',
            groundShadow: { width: '72%', height: '13%', offsetX: '-6%', offsetY: '36%', opacity: 0.32 },
            filter: 'brightness(0.97) contrast(0.96) saturate(0.96)',
            style: { left: '7.2%', bottom: '40.6%', width: '11%', zIndex: 3 },
          },
          {
            assetPath: '/assets/piazzas/piazza-del-sole_seating_potted-lemon-trees_right.webp',
            groundShadow: { width: '72%', height: '13%', offsetX: '-6%', offsetY: '36%', opacity: 0.34 },
            filter: 'brightness(0.91) contrast(0.95) saturate(0.9)',
            style: { right: '9.5%', bottom: '41.2%', width: '10.6%', zIndex: 3 },
          },
        ],
      }),
      dec('piazza-del-sole', 'seating', 'terracotta-bench', {
        nameIt: 'Panchina al Sole',
        nameEn: 'Sunlit Cafe Bench',
        description: 'Warm wrought-iron and oak resting bench for regulars.',
        swatch: '#C85A32',
        fallbackIcon: 'bench',
        pieces: [
          {
            assetPath: '/assets/piazzas/piazza-del-sole_seating_terracotta-bench.webp',
            groundShadow: { width: '90%', height: '24%', offsetX: '-4%', offsetY: '32%', opacity: 0.28 },
            style: { right: '8%', bottom: '40.5%', width: '18%', zIndex: 3 },
          },
        ],
      }),
      dec('piazza-del-sole', 'detail', 'sleeping-tabby-cat', {
        nameIt: 'Gatto Tigrato',
        nameEn: 'Sleeping Tabby Cat',
        description: 'Marmalade tabby curled peacefully beside the stall.',
        swatch: '#D98A42',
        fallbackIcon: 'cat',
        isPrimarySignature: true,
        pieces: [
          {
            assetPath: '/assets/piazzas/piazza-del-sole_detail_sleeping-tabby-cat.webp',
            groundShadow: { width: '96%', height: '28%', offsetX: '-4%', offsetY: '32%', opacity: 0.3 },
            filter: 'brightness(0.98) contrast(0.97) saturate(0.96)',
            style: { left: '22.2%', bottom: '40.5%', width: '6.8%', zIndex: 4 },
          },
        ],
      }),
      dec('piazza-del-sole', 'detail', 'flower-cart', {
        nameIt: 'Carretto di Fiori',
        nameEn: 'Geranium Window Cart',
        description: 'Wooden cart overflowing with red piazza geraniums.',
        swatch: '#C85A32',
        fallbackIcon: 'tables',
        pieces: [
          {
            assetPath: '/assets/piazzas/piazza-del-sole_detail_flower-cart.webp',
            groundShadow: { width: '90%', height: '24%', offsetX: '-4%', offsetY: '32%', opacity: 0.28 },
            style: { left: '17%', bottom: '40%', width: '16%', zIndex: 4 },
          },
        ],
      }),
    ],
  },
  {
    id: 'il-prato-del-tendone',
    chapterId: 2,
    nameIt: 'Il Prato del Tendone',
    nameEn: 'Meadow of the Big Top',
    taglineEn: 'Chapter 2 · Traveling Circus Meadow',
    description: 'Breezy Tuscan meadow beyond the village walls with cypress hills.',
    baseAssetPath: '/assets/piazzas/il-prato-del-tendone_base.webp',
    postcardAssetPath: '/assets/postcards/ch2_il-prato-del-tendone_postcard.webp',
    souvenirId: 'souvenir-ch2-pin',
    fallbackSkyTop: '#D6EBFA',
    fallbackSkyBottom: '#F7EBD2',
    fallbackGround: '#A2B878',
    fallbackAccent: '#C85A32',
    decorations: [
      dec('il-prato-del-tendone', 'landmark', 'striped-circus-tent', {
        nameIt: 'Tendone a Righe',
        nameEn: 'Striped Big-Top Tent',
        description: 'Capitana Tonia’s grand terracotta-and-cream circus tent.',
        swatch: '#C85A32',
        fallbackIcon: 'tent',
        isPrimarySignature: true,
        pieces: [
          {
            assetPath: '/assets/piazzas/il-prato-del-tendone_landmark_striped-circus-tent.webp',
            style: { left: '34%', top: '20%', width: '56%', transform: 'translateX(-50%)', zIndex: 2 },
          },
        ],
      }),
      dec('il-prato-del-tendone', 'landmark', 'juggling-arch', {
        nameIt: 'Arco del Circo',
        nameEn: 'Painted Circus Arch',
        description: 'Gilded wooden archway announcing tonight’s premiere.',
        swatch: '#E2A83E',
        fallbackIcon: 'arch',
      }),
      dec('il-prato-del-tendone', 'seating', 'painted-wagons', {
        nameIt: 'Carri Dipinti',
        nameEn: 'Painted Circus Wagons',
        description: 'Storybook wooden performer caravans parked along the meadow.',
        swatch: '#2E5B88',
        fallbackIcon: 'wagons',
        isPrimarySignature: true,
      }),
      dec('il-prato-del-tendone', 'seating', 'hay-bales', {
        nameIt: 'Balle di Fieno',
        nameEn: 'Meadow Straw Bales',
        description: 'Rustic straw bales dressed in striped picnic cloths.',
        swatch: '#E2A83E',
        fallbackIcon: 'bench',
      }),
      dec('il-prato-del-tendone', 'detail', 'bunting-flags', {
        nameIt: 'Bandierine',
        nameEn: 'Festive Bunting Flags',
        description: 'Pennant garlands fluttering in the meadow breeze.',
        swatch: '#E2A83E',
        fallbackIcon: 'bunting',
        isPrimarySignature: true,
        pieces: [
          {
            assetPath: '/assets/piazzas/il-prato-del-tendone_detail_bunting-flags.webp',
            style: { left: '50%', top: '12%', width: '92%', transform: 'translateX(-50%)', zIndex: 4 },
          },
        ],
      }),
      dec('il-prato-del-tendone', 'detail', 'popcorn-cart', {
        nameIt: 'Carretto Dolce',
        nameEn: 'Circus Treat Barrow',
        description: 'Brass-trimmed wooden handcart for intermission sweets.',
        swatch: '#C85A32',
        fallbackIcon: 'tables',
      }),
    ],
  },
  {
    id: 'piazzale-della-stazione',
    chapterId: 3,
    nameIt: 'Piazzale della Stazione',
    nameEn: 'Old Railway Square',
    taglineEn: 'Chapter 3 · Night Train Terminus',
    description: 'Arched stone railway facade and wrought-iron platform lamps.',
    baseAssetPath: '/assets/piazzas/piazzale-della-stazione_base.webp',
    postcardAssetPath: '/assets/postcards/ch3_piazzale-della-stazione_postcard.webp',
    souvenirId: 'souvenir-ch3-whistle',
    fallbackSkyTop: '#CEDAE8',
    fallbackSkyBottom: '#EFE2C9',
    fallbackGround: '#BFA98D',
    fallbackAccent: '#2E5B88',
    decorations: [
      dec('piazzale-della-stazione', 'landmark', 'arched-station-clock', {
        nameIt: 'Orologio della Stazione',
        nameEn: 'Arched Station Clock',
        description: 'Roman-numeral railway clock keeping the expresses on time.',
        swatch: '#2E5B88',
        fallbackIcon: 'clock',
        isPrimarySignature: true,
      }),
      dec('piazzale-della-stazione', 'landmark', 'departure-board', {
        nameIt: 'Tabellone Treni',
        nameEn: 'Vintage Departure Board',
        description: 'Click-flap timetable listing Florence, Rome, and Naples.',
        swatch: '#5C3824',
        fallbackIcon: 'arch',
      }),
      dec('piazzale-della-stazione', 'seating', 'cast-iron-benches', {
        nameIt: 'Panchine in Ferro',
        nameEn: 'Cast-Iron Benches',
        description: 'Ornate station benches for travelers awaiting the regional train.',
        swatch: '#46545F',
        fallbackIcon: 'bench',
        isPrimarySignature: true,
      }),
      dec('piazzale-della-stazione', 'seating', 'luggage-rack', {
        nameIt: 'Carrello Bagagli',
        nameEn: 'Brass Porter Trolley',
        description: 'Piled leather trunks ready for Platform 1.',
        swatch: '#8C583A',
        fallbackIcon: 'wagons',
      }),
      dec('piazzale-della-stazione', 'detail', 'station-cat', {
        nameIt: 'Gatto del Binario',
        nameEn: 'Station Tuxedo Cat',
        description: 'Dapper station cat inspecting every incoming suitcase.',
        swatch: '#2C1E16',
        fallbackIcon: 'cat',
        isPrimarySignature: true,
      }),
      dec('piazzale-della-stazione', 'detail', 'brass-lamppost', {
        nameIt: 'Lampione Storico',
        nameEn: 'Vintage Platform Lamp',
        description: 'Warm amber glass lantern glowing beside the awning.',
        swatch: '#E2A83E',
        fallbackIcon: 'lanterns',
      }),
    ],
  },
  {
    id: 'la-terrazza-della-sagra',
    chapterId: 4,
    nameIt: 'La Terrazza della Sagra',
    nameEn: 'Hilltop Feast Terrace',
    taglineEn: 'Chapter 4 · Summer Food Festival',
    description: 'Stone terrace overlooking golden vineyards and rolling olive hills.',
    baseAssetPath: '/assets/piazzas/la-terrazza-della-sagra_base.webp',
    postcardAssetPath: '/assets/postcards/ch4_la-terrazza-della-sagra_postcard.webp',
    souvenirId: 'souvenir-ch4-cruet',
    fallbackSkyTop: '#F3CFA0',
    fallbackSkyBottom: '#FAEBD0',
    fallbackGround: '#D4B68A',
    fallbackAccent: '#5B7A47',
    decorations: [
      dec('la-terrazza-della-sagra', 'landmark', 'stone-wine-fountain', {
        nameIt: 'Fontana della Sagra',
        nameEn: 'Stone Wine Fountain',
        description: 'Historic harvest fountain centered on the hilltop terrace.',
        swatch: '#8E4B52',
        fallbackIcon: 'fountain',
        isPrimarySignature: true,
      }),
      dec('la-terrazza-della-sagra', 'landmark', 'olive-press', {
        nameIt: 'Frantoio di Pietra',
        nameEn: 'Vintage Olive Mill',
        description: 'Carved millstone celebrating the village harvest.',
        swatch: '#5B7A47',
        fallbackIcon: 'arch',
      }),
      dec('la-terrazza-della-sagra', 'seating', 'long-feast-tables', {
        nameIt: 'Tavoli della Festa',
        nameEn: 'Long Feast Tables',
        description: 'Checkered-linen banquet tables for the village dinner.',
        swatch: '#C85A32',
        fallbackIcon: 'tables',
        isPrimarySignature: true,
      }),
      dec('la-terrazza-della-sagra', 'seating', 'vineyard-pergola', {
        nameIt: 'Pergolato d’Uva',
        nameEn: 'Vineyard Pergola',
        description: 'Sun-dappled grapevine trellis shading the terrace.',
        swatch: '#5B7A47',
        fallbackIcon: 'trees',
      }),
      dec('la-terrazza-della-sagra', 'detail', 'paper-lanterns', {
        nameIt: 'Lanterne di Carta',
        nameEn: 'Warm Paper Lanterns',
        description: 'Festive amber and terracotta lanterns strung overhead.',
        swatch: '#E2A83E',
        fallbackIcon: 'lanterns',
        isPrimarySignature: true,
      }),
      dec('la-terrazza-della-sagra', 'detail', 'herb-garland', {
        nameIt: 'Ghirlanda di Erbe',
        nameEn: 'Rosemary & Garlic Garlands',
        description: 'Chef Lorenza’s fragrant kitchen herbs along the rail.',
        swatch: '#5B7A47',
        fallbackIcon: 'bunting',
      }),
    ],
  },
  {
    id: 'il-portico-vecchio',
    chapterId: 5,
    nameIt: 'Il Portico Vecchio',
    nameEn: 'Sheltered Medieval Arcade',
    taglineEn: 'Chapter 5 · Storm-Sheltered Stone Portico',
    description: 'Vaulted medieval stone arches glowing warmly against the summer downpour.',
    baseAssetPath: '/assets/piazzas/il-portico-vecchio_base.webp',
    postcardAssetPath: '/assets/postcards/ch5_il-portico-vecchio_postcard.webp',
    souvenirId: 'souvenir-ch5-barometer',
    isRainy: true,
    fallbackSkyTop: '#6C8094',
    fallbackSkyBottom: '#B8C4CF',
    fallbackGround: '#9B8F82',
    fallbackAccent: '#2E5B88',
    decorations: [
      dec('il-portico-vecchio', 'landmark', 'carved-stone-well', {
        nameIt: 'Pozzo Medievale',
        nameEn: 'Carved Stone Well',
        description: 'Mossy limestone courtyard well catching rain outside the arches.',
        swatch: '#7B8A8B',
        fallbackIcon: 'well',
        isPrimarySignature: true,
      }),
      dec('il-portico-vecchio', 'landmark', 'brass-weathervane', {
        nameIt: 'Segnavento d’Ottone',
        nameEn: 'Zia Marta’s Weather Vane',
        description: 'Polished brass weathercock spinning atop the stone arch.',
        swatch: '#E2A83E',
        fallbackIcon: 'clock',
      }),
      dec('il-portico-vecchio', 'seating', 'covered-bistro-tables', {
        nameIt: 'Tavolini al Coperto',
        nameEn: 'Covered Bistro Tables',
        description: 'Cozy dry café tables tucked securely under the stone vault.',
        swatch: '#C85A32',
        fallbackIcon: 'tables',
        isPrimarySignature: true,
      }),
      dec('il-portico-vecchio', 'seating', 'stone-alcove-bench', {
        nameIt: 'Panca ad Arco',
        nameEn: 'Warm Stone Alcove Bench',
        description: 'Dry cushioned stone alcove where villagers wait out the storm.',
        swatch: '#8C6B43',
        fallbackIcon: 'bench',
      }),
      dec('il-portico-vecchio', 'detail', 'brass-umbrella-stand', {
        nameIt: 'Portaombrelli',
        nameEn: 'Brass Umbrella Stand',
        description: 'Gleaming stand filled with brightly colored village umbrellas.',
        swatch: '#E2A83E',
        fallbackIcon: 'umbrella',
        isPrimarySignature: true,
      }),
      dec('il-portico-vecchio', 'detail', 'wall-lanterns', {
        nameIt: 'Lanterne a Muro',
        nameEn: 'Glowing Sconce Lanterns',
        description: 'Warm amber wall lanterns chasing away the storm clouds.',
        swatch: '#E2A83E',
        fallbackIcon: 'lanterns',
      }),
    ],
  },
  {
    id: 'il-molo-del-porto',
    chapterId: 6,
    nameIt: 'Il Molo del Porto',
    nameEn: "Fishermen's Harbor Boardwalk",
    taglineEn: 'Chapter 6 · Regatta Harbor Pier',
    description: 'Sun-bleached timber boardwalk with bobbing painted wooden fishing boats.',
    baseAssetPath: '/assets/piazzas/il-molo-del-porto_base.webp',
    postcardAssetPath: '/assets/postcards/ch6_il-molo-del-porto_postcard.webp',
    souvenirId: 'souvenir-ch6-boat',
    fallbackSkyTop: '#B9E1F7',
    fallbackSkyBottom: '#EAF5FA',
    fallbackGround: '#C5A27B',
    fallbackAccent: '#2E5B88',
    decorations: [
      dec('il-molo-del-porto', 'landmark', 'striped-harbor-lighthouse', {
        nameIt: 'Faro del Porto',
        nameEn: 'Striped Harbor Lighthouse',
        description: 'Crisp blue-and-cream stone lighthouse guiding regatta boats home.',
        swatch: '#2E5B88',
        fallbackIcon: 'lighthouse',
        isPrimarySignature: true,
      }),
      dec('il-molo-del-porto', 'landmark', 'harbor-bell-post', {
        nameIt: 'Campana del Molo',
        nameEn: 'Regatta Bell & Buoy Post',
        description: 'Brass harbor bell marking ferry departures.',
        swatch: '#E2A83E',
        fallbackIcon: 'clock',
      }),
      dec('il-molo-del-porto', 'seating', 'deck-chairs', {
        nameIt: 'Sdraio Marinare',
        nameEn: 'Blue-and-White Deck Chairs',
        description: 'Striped coastal loungers overlooking the regatta finish line.',
        swatch: '#2E5B88',
        fallbackIcon: 'chairs',
        isPrimarySignature: true,
      }),
      dec('il-molo-del-porto', 'seating', 'rope-bollards', {
        nameIt: 'Bitte con Cime',
        nameEn: 'Mooring Bollards & Crates',
        description: 'Weathered timber mooring posts coiled with hemp rope.',
        swatch: '#8C583A',
        fallbackIcon: 'bench',
      }),
      dec('il-molo-del-porto', 'detail', 'pier-seagulls', {
        nameIt: 'Gabbiani del Molo',
        nameEn: 'Pier Seagulls',
        description: 'Curious harbor gulls eyeing crumbs on the wooden railing.',
        swatch: '#FAF3E3',
        fallbackIcon: 'seagulls',
        isPrimarySignature: true,
      }),
      dec('il-molo-del-porto', 'detail', 'fishing-nets', {
        nameIt: 'Reti dei Pescatori',
        nameEn: 'Drying Nets & Glass Floats',
        description: 'Turquoise glass floats and neatly draped fishermen’s nets.',
        swatch: '#4DA6D6',
        fallbackIcon: 'bunting',
      }),
    ],
  },
  {
    id: 'il-giardino-degli-ulivi',
    chapterId: 7,
    nameIt: 'Il Giardino degli Ulivi',
    nameEn: 'Olive Grove Courtyard',
    taglineEn: 'Chapter 7 · Piazza Wedding Courtyard',
    description: 'Romantic limestone garden framed by ancient silver-green olive trees.',
    baseAssetPath: '/assets/piazzas/il-giardino-degli-ulivi_base.webp',
    postcardAssetPath: '/assets/postcards/ch7_il-giardino-degli-ulivi_postcard.webp',
    souvenirId: 'souvenir-ch7-confetti',
    fallbackSkyTop: '#F7E0BC',
    fallbackSkyBottom: '#FBF2DE',
    fallbackGround: '#CBB894',
    fallbackAccent: '#5B7A47',
    decorations: [
      dec('il-giardino-degli-ulivi', 'landmark', 'floral-wedding-arch', {
        nameIt: 'Arco di Fiori',
        nameEn: 'Floral Wedding Arch',
        description: 'Olive branches, white roses, and lemon blossoms framing the altar.',
        swatch: '#5B7A47',
        fallbackIcon: 'arch',
        isPrimarySignature: true,
      }),
      dec('il-giardino-degli-ulivi', 'landmark', 'ancient-olive-tree', {
        nameIt: 'Ulivo Secolare',
        nameEn: 'Ancient Ribboned Olive Tree',
        description: 'Gnarled olive tree draped with cream satin wedding ribbons.',
        swatch: '#5B7A47',
        fallbackIcon: 'trees',
      }),
      dec('il-giardino-degli-ulivi', 'seating', 'white-draped-tables', {
        nameIt: 'Tavoli degli Sposi',
        nameEn: 'White-Draped Café Tables',
        description: 'Crisp linen reception tables with olive-sprig centerpieces.',
        swatch: '#FAF3E3',
        fallbackIcon: 'tables',
        isPrimarySignature: true,
      }),
      dec('il-giardino-degli-ulivi', 'seating', 'stone-courtyard-bench', {
        nameIt: 'Panca degli Ulivi',
        nameEn: 'Carved Garden Bench',
        description: 'Cushioned travertine bench nestled among potted olive saplings.',
        swatch: '#C5B89E',
        fallbackIcon: 'bench',
      }),
      dec('il-giardino-degli-ulivi', 'detail', 'vintage-vespa', {
        nameIt: 'Vespa degli Sposi',
        nameEn: 'Vintage Vespa with Tin Cans',
        description: 'Cream vintage scooter trailing celebratory ribbons and tin cans.',
        swatch: '#E2A83E',
        fallbackIcon: 'vespa',
        isPrimarySignature: true,
      }),
      dec('il-giardino-degli-ulivi', 'detail', 'fairy-lights', {
        nameIt: 'Lucine d’Oro',
        nameEn: 'Golden Reception String Lights',
        description: 'Warm twinkling strands draped across the courtyard.',
        swatch: '#E2A83E',
        fallbackIcon: 'lanterns',
      }),
    ],
  },
  {
    id: 'piazza-delle-stelle',
    chapterId: 8,
    nameIt: 'Piazza delle Stelle',
    nameEn: 'Starlit Midnight Festival Square',
    taglineEn: 'Chapter 8 · La Notte Bianca',
    description: 'Midnight-blue festival square glowing with golden festoon bulbs and rooftop fireworks.',
    baseAssetPath: '/assets/piazzas/piazza-delle-stelle_base.webp',
    postcardAssetPath: '/assets/postcards/ch8_piazza-delle-stelle_postcard.webp',
    souvenirId: 'souvenir-ch8-key',
    isNight: true,
    fallbackSkyTop: '#1A2D49',
    fallbackSkyBottom: '#2E5B88',
    fallbackGround: '#7B746D',
    fallbackAccent: '#E2A83E',
    decorations: [
      dec('piazza-delle-stelle', 'landmark', 'illuminated-clock-tower', {
        nameIt: 'Torre Illuminata',
        nameEn: 'Illuminated Clock Tower',
        description: 'Warmly lit stone bell tower chiming midnight for La Notte Bianca.',
        swatch: '#E2A83E',
        fallbackIcon: 'clock',
        isPrimarySignature: true,
      }),
      dec('piazza-delle-stelle', 'landmark', 'starlight-fountain', {
        nameIt: 'Fontana delle Stelle',
        nameEn: 'Lantern-Lit Piazza Fountain',
        description: 'Village fountain reflecting golden festival lights on the water.',
        swatch: '#2E5B88',
        fallbackIcon: 'fountain',
      }),
      dec('piazza-delle-stelle', 'seating', 'lantern-bistro-tables', {
        nameIt: 'Tavoli sotto le Stelle',
        nameEn: 'Lantern Bistro Tables',
        description: 'Candlelit midnight café tables filled with returning friends.',
        swatch: '#E2A83E',
        fallbackIcon: 'tables',
        isPrimarySignature: true,
      }),
      dec('piazza-delle-stelle', 'seating', 'velvet-festival-seating', {
        nameIt: 'Palchetto Acustico',
        nameEn: 'Acoustic Concert Benches',
        description: 'Cozy seating circle set up for Beppe’s candlelit concert.',
        swatch: '#C85A32',
        fallbackIcon: 'bench',
      }),
      dec('piazza-delle-stelle', 'detail', 'rooftop-fireworks', {
        nameIt: 'Fuochi d’Artificio',
        nameEn: 'Rooftop Fireworks',
        description: 'Gold and terracotta firework bursts sparkling above the rooftops.',
        swatch: '#E2A83E',
        fallbackIcon: 'fireworks',
        isPrimarySignature: true,
      }),
      dec('piazza-delle-stelle', 'detail', 'festoon-bulbs', {
        nameIt: 'Fili di Lampadine',
        nameEn: 'Festival Festoon Bulbs',
        description: 'Warm amber bulb garlands crisscrossing the night sky.',
        swatch: '#FAF3E3',
        fallbackIcon: 'bunting',
      }),
    ],
  },
];

export const PIAZZAS_BY_ID: Record<string, PiazzaSpec> = Object.fromEntries(
  PIAZZAS.map((p) => [p.id, p]),
);

export const PIAZZA_BY_CHAPTER: Record<number, PiazzaSpec> = Object.fromEntries(
  PIAZZAS.map((p) => [p.chapterId, p]),
);

export const ALL_PIAZZA_DECORATIONS: PiazzaDecorationSpec[] = PIAZZAS.flatMap(
  (p) => p.decorations,
);

export const PIAZZA_DECORATIONS_BY_ID: Record<string, PiazzaDecorationSpec> =
  Object.fromEntries(ALL_PIAZZA_DECORATIONS.map((d) => [d.id, d]));

export function getPiazzaForChapter(chapterId: number): PiazzaSpec {
  return PIAZZA_BY_CHAPTER[chapterId] ?? PIAZZAS[0];
}

export function getEffectiveMaxUnlockedShift(
  profile: Pick<PlayerProfile, 'highestUnlockedShift' | 'dayNumber'>,
): number {
  return Math.max(
    1,
    Math.min(160, Math.max(profile.highestUnlockedShift ?? 1, profile.dayNumber ?? 1)),
  );
}

export function isChapterUnlockedForProfile(
  chapterId: number,
  profile: Pick<PlayerProfile, 'highestUnlockedShift' | 'dayNumber'>,
): boolean {
  const ch = CHAPTERS.find((c) => c.id === chapterId);
  if (!ch) return false;
  return getEffectiveMaxUnlockedShift(profile) >= ch.startGlobalIndex;
}

export function isPiazzaUnlockedForProfile(
  piazzaId: string,
  profile: Pick<PlayerProfile, 'highestUnlockedShift' | 'dayNumber'>,
): boolean {
  const piazza = PIAZZAS_BY_ID[piazzaId];
  return Boolean(piazza && isChapterUnlockedForProfile(piazza.chapterId, profile));
}

export function getUnlockedPiazzaIdsForProfile(
  profile: Pick<PlayerProfile, 'highestUnlockedShift' | 'dayNumber'>,
): string[] {
  const maxShift = getEffectiveMaxUnlockedShift(profile);
  return CHAPTERS.filter((ch) => maxShift >= ch.startGlobalIndex).map((ch) => ch.piazzaId);
}

export function resolveGameplayPiazzaId(params: {
  isEndlessRun: boolean;
  endlessPiazzaId?: string;
  chapterId: number;
}): string {
  if (
    params.isEndlessRun &&
    params.endlessPiazzaId &&
    PIAZZAS_BY_ID[params.endlessPiazzaId]
  ) {
    return params.endlessPiazzaId;
  }
  return getPiazzaForChapter(params.chapterId).id;
}
