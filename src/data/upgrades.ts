import type { StallUpgrade } from '../types/game';

export const STALL_UPGRADES: StallUpgrade[] = [
  // Awnings
  {
    id: 'awning-terracotta',
    slot: 'awning',
    nameIt: 'Tenda Terracotta',
    nameEn: 'Classic Terracotta Awning',
    cost: 0,
    description: 'Sun-baked Roman stripes over the market counter.',
    swatch: '#C45D3E',
    accentSwatch: '#FFF8EC',
  },
  {
    id: 'awning-amalfi',
    slot: 'awning',
    nameIt: 'Tenda Limoni d’Amalfi',
    nameEn: 'Amalfi Lemon Canopy',
    cost: 60,
    description: 'Cheerful sunny citrus stripes with golden trim.',
    swatch: '#E0A11B',
    accentSwatch: '#FFFDF2',
  },
  {
    id: 'awning-capri',
    slot: 'awning',
    nameIt: 'Tenda Azzurra di Capri',
    nameEn: 'Capri Coastal Awning',
    cost: 90,
    description: 'Breezy Mediterranean sky blue and cream linen.',
    swatch: '#3A7CA5',
    accentSwatch: '#F7FBFE',
  },
  {
    id: 'awning-olive',
    slot: 'awning',
    nameIt: 'Tenda Ulivo Toscano',
    nameEn: 'Tuscan Olive Canopy',
    cost: 130,
    description: 'Rustic olive grove green with warm linen stripes.',
    swatch: '#4F774B',
    accentSwatch: '#FAF5E8',
  },

  // Ceramic Wall Tiles
  {
    id: 'tiles-stucco',
    slot: 'tiles',
    nameIt: 'Maioliche Classiche',
    nameEn: 'Classic Piazza Majolica',
    cost: 0,
    description: 'Traditional hand-painted terracotta and cobalt floral tiles.',
    swatch: '#C8603C',
    accentSwatch: '#3A7298',
  },
  {
    id: 'tiles-vietri',
    slot: 'tiles',
    nameIt: 'Ceramiche di Vietri',
    nameEn: 'Vietri Sun Tiles',
    cost: 75,
    description: 'Hand-painted golden marigold ceramic tilework.',
    swatch: '#F3D27A',
    accentSwatch: '#C45D3E',
  },
  {
    id: 'tiles-positano',
    slot: 'tiles',
    nameIt: 'Maioliche di Positano',
    nameEn: 'Positano Majolica',
    cost: 110,
    description: 'Classic cobalt & sea-glass coastal ceramic patterns.',
    swatch: '#D4E9F4',
    accentSwatch: '#2B6285',
  },
  {
    id: 'tiles-sicily',
    slot: 'tiles',
    nameIt: 'Mosaico Siciliano',
    nameEn: 'Sicilian Citrus Mosaic',
    cost: 150,
    description: 'Rich emerald, terracotta, and cream geometric tiles.',
    swatch: '#DCEAD7',
    accentSwatch: '#B84A32',
  },

  // Wood & Marble Countertop Finishes
  {
    id: 'wood-walnut',
    slot: 'wood',
    nameIt: 'Noce Classico',
    nameEn: 'Classic Walnut',
    cost: 0,
    description: 'Warm seasoned Italian walnut grain behind the piazza stall.',
    swatch: '#8C583A',
    accentSwatch: '#5E3A24',
  },
  {
    id: 'wood-olive',
    slot: 'wood',
    nameIt: 'Ulivo Chiaro',
    nameEn: 'Golden Olivewood',
    cost: 70,
    description: 'Sun-warmed golden honey olivewood planks.',
    swatch: '#C58E4C',
    accentSwatch: '#8D5B2B',
  },
  {
    id: 'wood-espresso',
    slot: 'wood',
    nameIt: 'Rovere Scuro',
    nameEn: 'Dark Espresso Oak',
    cost: 105,
    description: 'Deep roasted espresso bar oak with brass accents.',
    swatch: '#543220',
    accentSwatch: '#351D11',
  },
  {
    id: 'wood-marble',
    slot: 'wood',
    nameIt: 'Marmo di Carrara',
    nameEn: 'Carrara Marble',
    cost: 160,
    description: 'Cool luminous Tuscan white veined marble countertop.',
    swatch: '#EFECE6',
    accentSwatch: '#C6C0B6',
  },

  // Countertop Trinkets
  {
    id: 'trinket-none',
    slot: 'trinket',
    nameIt: 'Banco Libero',
    nameEn: 'Tidy Counter',
    cost: 0,
    description: 'Clean oak wood surface ready for paper slips.',
    swatch: '#8C583A',
  },
  {
    id: 'trinket-basil',
    slot: 'trinket',
    nameIt: 'Vaso di Basilico',
    nameEn: 'Potted Sweet Basil',
    cost: 50,
    description: 'Fragrant terracotta pot of fresh Italian basil.',
    swatch: '#4E8447',
    accentSwatch: '#C45D3E',
  },
  {
    id: 'trinket-moka',
    slot: 'trinket',
    nameIt: 'Moka Napoletana',
    nameEn: 'Stovetop Moka Pot',
    cost: 85,
    description: 'Polished aluminum moka pot whistling softly.',
    swatch: '#7B848C',
    accentSwatch: '#2C1D16',
  },
  {
    id: 'trinket-lemons',
    slot: 'trinket',
    nameIt: 'Cesto di Limoni',
    nameEn: 'Basket of Lemons',
    cost: 115,
    description: 'Woven basket overflowing with sunny southern lemons.',
    swatch: '#ECC233',
    accentSwatch: '#9E6E3B',
  },
  {
    id: 'trinket-espresso',
    slot: 'trinket',
    nameIt: 'Macchina Espresso',
    nameEn: 'Brass Espresso Machine',
    cost: 180,
    description: 'Gleaming vintage brass bar espresso machine.',
    swatch: '#C9963B',
    accentSwatch: '#5C3A24',
  },
];

export interface WoodThemePalette {
  ledgeBg: string;
  trayBg: string;
  skirtBg: string;
  borderColor: string;
  hintText: string;
  badgeText: string;
}

const WOOD_GRAIN_STRIPES =
  'repeating-linear-gradient(90deg, rgba(59, 35, 22, 0.045) 0px, rgba(59, 35, 22, 0.045) 2.5px, transparent 2.5px, transparent 42px)';

export const WOOD_THEMES: Record<string, WoodThemePalette> = {
  'wood-walnut': {
    ledgeBg: `${WOOD_GRAIN_STRIPES}, linear-gradient(180deg, #B87B4B 0%, #9E6236 62%, #7D4A26 100%)`,
    trayBg: `${WOOD_GRAIN_STRIPES}, linear-gradient(180deg, #AA6D3E 0%, #8B532C 78%, #6D3F1E 100%)`,
    skirtBg: '#5E3A24',
    borderColor: '#3B2316',
    hintText: '#EFE1C6',
    badgeText: '#FFF8E7',
  },
  'wood-olive': {
    ledgeBg: `${WOOD_GRAIN_STRIPES}, linear-gradient(180deg, #DFAC67 0%, #C58E4C 62%, #9F6B2F 100%)`,
    trayBg: `${WOOD_GRAIN_STRIPES}, linear-gradient(180deg, #D29B56 0%, #B47B3A 78%, #8F5C24 100%)`,
    skirtBg: '#7A4C1F',
    borderColor: '#3B2316',
    hintText: '#FFF4DC',
    badgeText: '#FFF8E7',
  },
  'wood-espresso': {
    ledgeBg: `${WOOD_GRAIN_STRIPES}, linear-gradient(180deg, #6E452F 0%, #543220 62%, #3E2315 100%)`,
    trayBg: `${WOOD_GRAIN_STRIPES}, linear-gradient(180deg, #633D29 0%, #4A2C1B 78%, #341D11 100%)`,
    skirtBg: '#2B170D',
    borderColor: '#1E0F08',
    hintText: '#E9D5B5',
    badgeText: '#FFF8E7',
  },
  'wood-marble': {
    ledgeBg:
      'repeating-linear-gradient(125deg, rgba(168, 162, 152, 0.14) 0px, rgba(168, 162, 152, 0.14) 2px, transparent 2px, transparent 34px), linear-gradient(180deg, #FAF8F4 0%, #EAE5DC 65%, #D5CFC4 100%)',
    trayBg:
      'repeating-linear-gradient(125deg, rgba(168, 162, 152, 0.12) 0px, rgba(168, 162, 152, 0.12) 2px, transparent 2px, transparent 30px), linear-gradient(180deg, #F5F2EC 0%, #E3DDD3 78%, #CBC4B8 100%)',
    skirtBg: '#B8B0A2',
    borderColor: '#4A433B',
    hintText: '#3B2316',
    badgeText: '#3B2316',
  },
};

export function getWoodTheme(equippedWood: string): WoodThemePalette {
  return WOOD_THEMES[equippedWood] ?? WOOD_THEMES['wood-walnut'];
}
