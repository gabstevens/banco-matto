import type {
  EquipmentLevel,
  EquipmentTierSpec,
  EquipmentTrackId,
  EquipmentTrackSpec,
} from '../types/game';
import { ECONOMY_CONFIG } from './economyConfig';

export const DEFAULT_EQUIPMENT_LEVELS: Record<EquipmentTrackId, EquipmentLevel> = {
  espresso: 0,
  patience: 0,
  combo: 0,
  audio: 0,
  twists: 0,
};

function tier(
  trackId: EquipmentTrackId,
  t: 1 | 2 | 3,
  opts: Omit<EquipmentTierSpec, 'id' | 'trackId' | 'tier' | 'cost' | 'imageAssetPath'>,
): EquipmentTierSpec {
  const id = `equip-${trackId}-${t}`;
  return {
    id,
    trackId,
    tier: t,
    cost: ECONOMY_CONFIG.equipmentPrices[id] ?? 0,
    imageAssetPath: `/assets/equipment/${id}.webp`,
    ...opts,
  };
}

export const EQUIPMENT_TRACKS: EquipmentTrackSpec[] = [
  {
    id: 'espresso',
    nameIt: 'Barattolo & Espresso',
    nameEn: 'Tip Jar & Espresso Bar',
    categoryTag: 'Clean Tips',
    tiers: [
      tier('espresso', 1, {
        nameIt: 'Barattolo delle Mance',
        nameEn: 'Ceramic Tip Jar',
        shortEffect: '+15% Clean Order Tips',
        description: 'Hand-painted counter tip jar: +15% coins on clean (no-peek, first-try) orders.',
        unlockChapter: 1,
        swatch: '#C45D3E',
        accentSwatch: '#FFE08A',
      }),
      tier('espresso', 2, {
        nameIt: 'Angolo Moka',
        nameEn: 'Artisan Moka Bar',
        shortEffect: '+30% Clean Order Tips',
        description: 'Warm espresso aroma charms regulars: +30% coins on clean (no-peek, first-try) orders.',
        unlockChapter: 3,
        swatch: '#7B848C',
        accentSwatch: '#D49A3A',
      }),
      tier('espresso', 3, {
        nameIt: 'Macchina da Bar',
        nameEn: 'Brass Espresso Bar',
        shortEffect: '+45% Clean Order Tips',
        description: 'Gleaming piazza espresso bar: +45% coins on clean (no-peek, first-try) orders.',
        unlockChapter: 6,
        swatch: '#C9963B',
        accentSwatch: '#5C3824',
      }),
    ],
  },
  {
    id: 'patience',
    nameIt: 'Ombra & Sedute',
    nameEn: 'Cozy Shade & Seating',
    categoryTag: 'Patience',
    tiers: [
      tier('patience', 1, {
        nameIt: 'Sgabelli di Paglia',
        nameEn: 'Woven Stools',
        shortEffect: '+10% Customer Patience',
        description: 'Comfortable waiting stools beside your stall: +10% customer patience.',
        unlockChapter: 1,
        swatch: '#D9A76A',
        accentSwatch: '#8C583A',
      }),
      tier('patience', 2, {
        nameIt: 'Cuscini del Banco',
        nameEn: 'Piazza Cushions',
        shortEffect: '+20% Customer Patience',
        description: 'Soft linen cushions for regulars in line: +20% customer patience.',
        unlockChapter: 4,
        swatch: '#5B7A47',
        accentSwatch: '#FAF3E3',
      }),
      tier('patience', 3, {
        nameIt: 'Ventagli del Cortile',
        nameEn: 'Courtyard Fans',
        shortEffect: '+30% Patience · Slower Lookup',
        description: 'Breezy courtyard comfort: +30% patience and gentler timer drain while searching.',
        unlockChapter: 7,
        swatch: '#3A7CA5',
        accentSwatch: '#FFE9AC',
      }),
    ],
  },
  {
    id: 'combo',
    nameIt: 'Registro & Combo',
    nameEn: 'Combo Stamp & Ledger',
    categoryTag: 'Combos',
    tiers: [
      tier('combo', 1, {
        nameIt: 'Tampone di Velluto',
        nameEn: 'Velvet Ink Pad',
        shortEffect: 'Combo Cap ×7 · +2 C/step',
        description: 'Crisp double-inked stamp pad raises combo cap to ×7 and grants +2 C per combo step.',
        unlockChapter: 2,
        swatch: '#B23B26',
        accentSwatch: '#FFF8E7',
      }),
      tier('combo', 2, {
        nameIt: 'Campanella Armonica',
        nameEn: 'Harmonic Chime',
        shortEffect: 'Cap ×9 · +3 C/step · +2s Speed',
        description: 'Raises combo cap to ×9 (+3 C/step) and adds +2s to Dual-Order Speed Bonus windows.',
        unlockChapter: 4,
        swatch: '#D49A3A',
        accentSwatch: '#528A48',
      }),
      tier('combo', 3, {
        nameIt: 'Libro Mastro',
        nameEn: 'Master Ledger',
        shortEffect: 'Cap ×12 · +4 C/step · 1st Mistake Shield',
        description: 'Cap ×12 (+4 C/step), +3.5s Speed window, and preserves half your combo on your 1st wrong-word slip each shift.',
        unlockChapter: 6,
        swatch: '#3B2316',
        accentSwatch: '#E2A83E',
      }),
    ],
  },
  {
    id: 'audio',
    nameIt: 'Ascolto & Riparo',
    nameEn: 'Listening Ear & Canopy',
    categoryTag: 'Ear & Weather',
    tiers: [
      tier('audio', 1, {
        nameIt: 'Cornetto Acustico',
        nameEn: 'Brass Ear Horn',
        shortEffect: '+50% VIP · +12 C Rain-by-Ear',
        description: 'Audio-Only VIP bonuses increase +50%, and Rain-Smudged orders solved by ear without wiping pay +12 C.',
        unlockChapter: 2,
        swatch: '#D49A3A',
        accentSwatch: '#2E5B88',
      }),
      tier('audio', 2, {
        nameIt: 'Tela Cerata',
        nameEn: 'Storm Waxed Canvas',
        shortEffect: '+75% VIP · +18 C Rain · +2s Bell',
        description: 'Audio VIP +75%, Rain-by-Ear +18 C, and ringing the slow Come? bell grants +2s patience once per customer.',
        unlockChapter: 5,
        swatch: '#3F5D73',
        accentSwatch: '#E2A83E',
      }),
      tier('audio', 3, {
        nameIt: 'Fonografo di Piazza',
        nameEn: 'Piazza Phonograph',
        shortEffect: '+100% VIP · +24 C Rain · +3s Bell',
        description: 'Doubles Audio VIP bonuses (+100%), Rain-by-Ear +24 C, and slow Come? bell grants +3s patience once per customer.',
        unlockChapter: 7,
        swatch: '#8C583A',
        accentSwatch: '#FFE08A',
      }),
    ],
  },
  {
    id: 'twists',
    nameIt: 'Spago & Regata',
    nameEn: 'Express Wrap & Regatta Timer',
    categoryTag: 'Twists',
    tiers: [
      tier('twists', 1, {
        nameIt: 'Spago Dorato',
        nameEn: 'Golden Twine',
        shortEffect: '+50% Dual & Action Bonus',
        description: 'Quick parcel tying boosts Dual 2nd-item and Action Ticket coin bonuses by +50%.',
        unlockChapter: 3,
        swatch: '#E2A83E',
        accentSwatch: '#C45D3E',
      }),
      tier('twists', 2, {
        nameIt: 'Orologio del Porto',
        nameEn: 'Harbor Pocket Watch',
        shortEffect: '+4s Ferry · +50% Speed Bonus',
        description: 'Includes Golden Twine, adds +4s to Ferry Horn timers, and boosts Dual Speed Bonus coins by +50%.',
        unlockChapter: 6,
        swatch: '#2E5B88',
        accentSwatch: '#FFE08A',
      }),
      tier('twists', 3, {
        nameIt: 'Nastro da Festa',
        nameEn: 'Festival Ribbon',
        shortEffect: '+6s Ferry · +4s Pair · +50% Pair',
        description: 'Includes all lower tiers, extends Ferry (+6s) and Couple glow (+4s), and boosts Pair Bonus coins by +50%.',
        unlockChapter: 7,
        swatch: '#C85A32',
        accentSwatch: '#FAF3E3',
      }),
    ],
  },
];

export const ALL_EQUIPMENT_TIERS: EquipmentTierSpec[] = EQUIPMENT_TRACKS.flatMap(
  (t) => t.tiers,
);

export const EQUIPMENT_TRACK_BY_ID: Record<EquipmentTrackId, EquipmentTrackSpec> =
  Object.fromEntries(EQUIPMENT_TRACKS.map((t) => [t.id, t])) as Record<
    EquipmentTrackId,
    EquipmentTrackSpec
  >;

export const EQUIPMENT_TIER_BY_ID: Record<string, EquipmentTierSpec> = Object.fromEntries(
  ALL_EQUIPMENT_TIERS.map((tierSpec) => [tierSpec.id, tierSpec]),
);
