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

export interface PiazzaCompletionPerk {
  id: string;
  labelEn: string;
  shortBadge: string;
  kind:
    | 'all_tips_pct'
    | 'infinitive_flat'
    | 'harmony_window_ms'
    | 'adjective_flat'
    | 'patience_pct'
    | 'ferry_timer_ms'
    | 'couple_glow_ms';
  value: number;
}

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
  completionPerk: PiazzaCompletionPerk;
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
    completionPerk: {
      id: 'perk-piazza-del-sole',
      labelEn: '+5% All Order Tips',
      shortBadge: '+5% Tips',
      kind: 'all_tips_pct',
      value: 0.05,
    },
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
    completionPerk: {
      id: 'perk-il-prato-del-tendone',
      labelEn: '+2 C Action Tickets',
      shortBadge: '+2 C Action',
      kind: 'infinitive_flat',
      value: 2,
    },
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
      dec('il-prato-del-tendone', 'seating', 'painted-wagons', {
        nameIt: 'Carri Dipinti',
        nameEn: 'Painted Circus Wagons',
        description: 'Storybook wooden performer caravans parked along the meadow.',
        swatch: '#2E5B88',
        fallbackIcon: 'wagons',
        isPrimarySignature: true,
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
    completionPerk: {
      id: 'perk-piazzale-della-stazione',
      labelEn: '+1.5s Dual Speed Window',
      shortBadge: '+1.5s Speed',
      kind: 'harmony_window_ms',
      value: 1500,
    },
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
      dec('piazzale-della-stazione', 'seating', 'cast-iron-benches', {
        nameIt: 'Panchine in Ferro',
        nameEn: 'Cast-Iron Benches',
        description: 'Ornate station benches for travelers awaiting the regional train.',
        swatch: '#46545F',
        fallbackIcon: 'bench',
        isPrimarySignature: true,
      }),
      dec('piazzale-della-stazione', 'detail', 'station-cat', {
        nameIt: 'Gatto del Binario',
        nameEn: 'Station Tuxedo Cat',
        description: 'Dapper station cat inspecting every incoming suitcase.',
        swatch: '#2C1E16',
        fallbackIcon: 'cat',
        isPrimarySignature: true,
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
    completionPerk: {
      id: 'perk-la-terrazza-della-sagra',
      labelEn: '+2 C Adjective Orders',
      shortBadge: '+2 C Adj',
      kind: 'adjective_flat',
      value: 2,
    },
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
      dec('la-terrazza-della-sagra', 'seating', 'long-feast-tables', {
        nameIt: 'Tavoli della Festa',
        nameEn: 'Long Feast Tables',
        description: 'Checkered-linen banquet tables for the village dinner.',
        swatch: '#C85A32',
        fallbackIcon: 'tables',
        isPrimarySignature: true,
      }),
      dec('la-terrazza-della-sagra', 'detail', 'paper-lanterns', {
        nameIt: 'Lanterne di Carta',
        nameEn: 'Warm Paper Lanterns',
        description: 'Festive amber and terracotta lanterns strung overhead.',
        swatch: '#E2A83E',
        fallbackIcon: 'lanterns',
        isPrimarySignature: true,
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
    completionPerk: {
      id: 'perk-il-portico-vecchio',
      labelEn: '+6% Customer Patience',
      shortBadge: '+6% Patience',
      kind: 'patience_pct',
      value: 0.06,
    },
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
      dec('il-portico-vecchio', 'seating', 'covered-bistro-tables', {
        nameIt: 'Tavolini al Coperto',
        nameEn: 'Covered Bistro Tables',
        description: 'Cozy dry café tables tucked securely under the stone vault.',
        swatch: '#C85A32',
        fallbackIcon: 'tables',
        isPrimarySignature: true,
      }),
      dec('il-portico-vecchio', 'detail', 'brass-umbrella-stand', {
        nameIt: 'Portaombrelli',
        nameEn: 'Brass Umbrella Stand',
        description: 'Gleaming stand filled with brightly colored village umbrellas.',
        swatch: '#E2A83E',
        fallbackIcon: 'umbrella',
        isPrimarySignature: true,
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
    completionPerk: {
      id: 'perk-il-molo-del-porto',
      labelEn: '+2s Ferry Horn Timer',
      shortBadge: '+2s Ferry',
      kind: 'ferry_timer_ms',
      value: 2000,
    },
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
      dec('il-molo-del-porto', 'seating', 'deck-chairs', {
        nameIt: 'Sdraio Marinare',
        nameEn: 'Blue-and-White Deck Chairs',
        description: 'Striped coastal loungers overlooking the regatta finish line.',
        swatch: '#2E5B88',
        fallbackIcon: 'chairs',
        isPrimarySignature: true,
      }),
      dec('il-molo-del-porto', 'detail', 'pier-seagulls', {
        nameIt: 'Gabbiani del Molo',
        nameEn: 'Pier Seagulls',
        description: 'Curious harbor gulls eyeing crumbs on the wooden railing.',
        swatch: '#FAF3E3',
        fallbackIcon: 'seagulls',
        isPrimarySignature: true,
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
    completionPerk: {
      id: 'perk-il-giardino-degli-ulivi',
      labelEn: '+2s Paired Couple Glow',
      shortBadge: '+2s Pair',
      kind: 'couple_glow_ms',
      value: 2000,
    },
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
      dec('il-giardino-degli-ulivi', 'seating', 'white-draped-tables', {
        nameIt: 'Tavoli degli Sposi',
        nameEn: 'White-Draped Café Tables',
        description: 'Crisp linen reception tables with olive-sprig centerpieces.',
        swatch: '#FAF3E3',
        fallbackIcon: 'tables',
        isPrimarySignature: true,
      }),
      dec('il-giardino-degli-ulivi', 'detail', 'vintage-vespa', {
        nameIt: 'Vespa degli Sposi',
        nameEn: 'Vintage Vespa with Tin Cans',
        description: 'Cream vintage scooter trailing celebratory ribbons and tin cans.',
        swatch: '#E2A83E',
        fallbackIcon: 'vespa',
        isPrimarySignature: true,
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
    completionPerk: {
      id: 'perk-piazza-delle-stelle',
      labelEn: '+10% All Order Tips',
      shortBadge: '+10% Tips',
      kind: 'all_tips_pct',
      value: 0.1,
    },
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
      dec('piazza-delle-stelle', 'seating', 'lantern-bistro-tables', {
        nameIt: 'Tavoli sotto le Stelle',
        nameEn: 'Lantern Bistro Tables',
        description: 'Candlelit midnight café tables filled with returning friends.',
        swatch: '#E2A83E',
        fallbackIcon: 'tables',
        isPrimarySignature: true,
      }),
      dec('piazza-delle-stelle', 'detail', 'rooftop-fireworks', {
        nameIt: 'Fuochi d’Artificio',
        nameEn: 'Rooftop Fireworks',
        description: 'Gold and terracotta firework bursts sparkling above the rooftops.',
        swatch: '#E2A83E',
        fallbackIcon: 'fireworks',
        isPrimarySignature: true,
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
