import type { StallUpgrade } from '../types/game';
import { ECONOMY_CONFIG } from './economyConfig';

export const STALL_UPGRADES: StallUpgrade[] = [
  // Awnings
  {
    id: 'awning-terracotta',
    slot: 'awning',
    nameIt: 'Tenda Terracotta',
    nameEn: 'Classic Terracotta Awning',
    cost: ECONOMY_CONFIG.stallUpgradePrices['awning-terracotta'],
    description: 'Sun-baked Roman stripes over the market counter.',
    swatch: '#C45D3E',
    accentSwatch: '#FFF8EC',
  },
  {
    id: 'awning-amalfi',
    slot: 'awning',
    nameIt: 'Tenda Limoni d’Amalfi',
    nameEn: 'Amalfi Lemon Canopy',
    cost: ECONOMY_CONFIG.stallUpgradePrices['awning-amalfi'],
    description: 'Cheerful sunny citrus stripes with golden trim.',
    swatch: '#E0A11B',
    accentSwatch: '#FFFDF2',
  },
  {
    id: 'awning-capri',
    slot: 'awning',
    nameIt: 'Tenda Azzurra di Capri',
    nameEn: 'Capri Coastal Awning',
    cost: ECONOMY_CONFIG.stallUpgradePrices['awning-capri'],
    description: 'Breezy Mediterranean sky blue and cream linen.',
    swatch: '#3A7CA5',
    accentSwatch: '#F7FBFE',
  },
  {
    id: 'awning-olive',
    slot: 'awning',
    nameIt: 'Tenda Ulivo Toscano',
    nameEn: 'Tuscan Olive Canopy',
    cost: ECONOMY_CONFIG.stallUpgradePrices['awning-olive'],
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
    cost: ECONOMY_CONFIG.stallUpgradePrices['tiles-stucco'],
    description: 'Traditional hand-painted terracotta and cobalt floral tiles.',
    swatch: '#C8603C',
    accentSwatch: '#3A7298',
  },
  {
    id: 'tiles-vietri',
    slot: 'tiles',
    nameIt: 'Ceramiche di Vietri',
    nameEn: 'Vietri Sun Tiles',
    cost: ECONOMY_CONFIG.stallUpgradePrices['tiles-vietri'],
    description: 'Hand-painted golden marigold ceramic tilework.',
    swatch: '#F3D27A',
    accentSwatch: '#C45D3E',
  },
  {
    id: 'tiles-positano',
    slot: 'tiles',
    nameIt: 'Maioliche di Positano',
    nameEn: 'Positano Majolica',
    cost: ECONOMY_CONFIG.stallUpgradePrices['tiles-positano'],
    description: 'Classic cobalt & sea-glass coastal ceramic patterns.',
    swatch: '#D4E9F4',
    accentSwatch: '#2B6285',
  },
  {
    id: 'tiles-sicily',
    slot: 'tiles',
    nameIt: 'Mosaico Siciliano',
    nameEn: 'Sicilian Citrus Mosaic',
    cost: ECONOMY_CONFIG.stallUpgradePrices['tiles-sicily'],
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
    cost: ECONOMY_CONFIG.stallUpgradePrices['wood-walnut'],
    description: 'Warm seasoned Italian walnut grain behind the piazza stall.',
    swatch: '#8C583A',
    accentSwatch: '#5E3A24',
  },
  {
    id: 'wood-olive',
    slot: 'wood',
    nameIt: 'Ulivo Chiaro',
    nameEn: 'Golden Olivewood',
    cost: ECONOMY_CONFIG.stallUpgradePrices['wood-olive'],
    description: 'Sun-warmed golden honey olivewood planks.',
    swatch: '#C58E4C',
    accentSwatch: '#8D5B2B',
  },
  {
    id: 'wood-espresso',
    slot: 'wood',
    nameIt: 'Rovere Scuro',
    nameEn: 'Dark Espresso Oak',
    cost: ECONOMY_CONFIG.stallUpgradePrices['wood-espresso'],
    description: 'Deep roasted espresso bar oak with brass accents.',
    swatch: '#543220',
    accentSwatch: '#351D11',
  },
  {
    id: 'wood-marble',
    slot: 'wood',
    nameIt: 'Marmo di Carrara',
    nameEn: 'Carrara Marble',
    cost: ECONOMY_CONFIG.stallUpgradePrices['wood-marble'],
    description: 'Cool luminous Tuscan white veined marble countertop.',
    swatch: '#EFECE6',
    accentSwatch: '#C6C0B6',
  },

  // Countertop Trinkets (Shop + 8 Chapter Finale Signature Souvenirs)
  {
    id: 'trinket-none',
    slot: 'trinket',
    nameIt: 'Banco Libero',
    nameEn: 'Tidy Counter',
    cost: ECONOMY_CONFIG.stallUpgradePrices['trinket-none'],
    description: 'Clean oak wood surface ready for paper slips.',
    swatch: '#8C583A',
  },
  {
    id: 'trinket-basil',
    slot: 'trinket',
    nameIt: 'Vaso di Basilico',
    nameEn: 'Potted Sweet Basil',
    cost: ECONOMY_CONFIG.stallUpgradePrices['trinket-basil'],
    description: 'Fragrant terracotta pot of fresh Italian basil.',
    swatch: '#4E8447',
    accentSwatch: '#C45D3E',
  },
  {
    id: 'trinket-moka',
    slot: 'trinket',
    nameIt: 'Moka Napoletana',
    nameEn: 'Stovetop Moka Pot',
    cost: ECONOMY_CONFIG.stallUpgradePrices['trinket-moka'],
    description: 'Polished aluminum moka pot whistling softly.',
    swatch: '#7B848C',
    accentSwatch: '#2C1D16',
  },
  {
    id: 'trinket-lemons',
    slot: 'trinket',
    nameIt: 'Cesto di Limoni',
    nameEn: 'Basket of Lemons',
    cost: ECONOMY_CONFIG.stallUpgradePrices['trinket-lemons'],
    description: 'Woven basket overflowing with sunny southern lemons.',
    swatch: '#ECC233',
    accentSwatch: '#9E6E3B',
  },
  {
    id: 'trinket-espresso',
    slot: 'trinket',
    nameIt: 'Macchina Espresso',
    nameEn: 'Brass Espresso Machine',
    cost: ECONOMY_CONFIG.stallUpgradePrices['trinket-espresso'],
    description: 'Gleaming vintage brass bar espresso machine.',
    swatch: '#C9963B',
    accentSwatch: '#5C3A24',
  },

  // 8 Chapter Finale Signature Souvenirs (unlocked free upon clearing Ch. 1–8 Finales)
  {
    id: 'souvenir-ch1-bell',
    slot: 'trinket',
    nameIt: 'Campanella del Mattino',
    nameEn: 'Brass Morning Bell',
    cost: 0,
    description: 'Ch. 1 Finale Souvenir · Nonna Rosa’s welcoming brass market bell.',
    swatch: '#E2A83E',
    accentSwatch: '#8C583A',
    chapterFinaleReward: 1,
    imageAssetPath: '/assets/souvenirs/ch1_brass-morning-bell.webp',
  },
  {
    id: 'souvenir-ch2-pin',
    slot: 'trinket',
    nameIt: 'Birillo del Circo',
    nameEn: 'Mini Juggling Pin',
    cost: 0,
    description: 'Ch. 2 Finale Souvenir · Striped circus pin from Capitana Tonia.',
    swatch: '#C85A32',
    accentSwatch: '#FAF3E3',
    chapterFinaleReward: 2,
    imageAssetPath: '/assets/souvenirs/ch2_mini-juggling-pin.webp',
  },
  {
    id: 'souvenir-ch3-whistle',
    slot: 'trinket',
    nameIt: 'Fischietto d’Ottone',
    nameEn: 'Vintage Brass Whistle',
    cost: 0,
    description: 'Ch. 3 Finale Souvenir · Classic station conductor whistle from Elena.',
    swatch: '#D49A3A',
    accentSwatch: '#2E5B88',
    chapterFinaleReward: 3,
    imageAssetPath: '/assets/souvenirs/ch3_vintage-brass-whistle.webp',
  },
  {
    id: 'souvenir-ch4-cruet',
    slot: 'trinket',
    nameIt: 'Oliera in Ceramica',
    nameEn: 'Ceramic Olive Oil Cruet',
    cost: 0,
    description: 'Ch. 4 Finale Souvenir · Hand-painted olive oil cruet from Chef Lorenza.',
    swatch: '#5B7A47',
    accentSwatch: '#FAF3E3',
    chapterFinaleReward: 4,
    imageAssetPath: '/assets/souvenirs/ch4_ceramic-olive-oil-cruet.webp',
  },
  {
    id: 'souvenir-ch5-barometer',
    slot: 'trinket',
    nameIt: 'Barometro d’Ottone',
    nameEn: 'Brass Barometer',
    cost: 0,
    description: 'Ch. 5 Finale Souvenir · Zia Marta’s polished brass storm barometer.',
    swatch: '#C9963B',
    accentSwatch: '#2E5B88',
    chapterFinaleReward: 5,
    imageAssetPath: '/assets/souvenirs/ch5_brass-barometer.webp',
  },
  {
    id: 'souvenir-ch6-boat',
    slot: 'trinket',
    nameIt: 'Barchetta di Legno',
    nameEn: 'Carved Wooden Boat',
    cost: 0,
    description: 'Ch. 6 Finale Souvenir · Tiny harbor boat gifted by Capitan Salvo.',
    swatch: '#2E5B88',
    accentSwatch: '#C89B63',
    chapterFinaleReward: 6,
    imageAssetPath: '/assets/souvenirs/ch6_carved-wooden-boat.webp',
  },
  {
    id: 'souvenir-ch7-confetti',
    slot: 'trinket',
    nameIt: 'Ciotola dei Confetti',
    nameEn: 'Silver Confetti Bowl',
    cost: 0,
    description: 'Ch. 7 Finale Souvenir · Wedding confetti keepsake from Sofia & Luca.',
    swatch: '#CBD5E1',
    accentSwatch: '#FAF3E3',
    chapterFinaleReward: 7,
    imageAssetPath: '/assets/souvenirs/ch7_silver-confetti-bowl.webp',
  },
  {
    id: 'souvenir-ch8-key',
    slot: 'trinket',
    nameIt: 'Chiave d’Oro',
    nameEn: 'Golden Piazza Key',
    cost: 0,
    description: 'Ch. 8 Finale Souvenir · Master shopkeeper key to Piazza delle Stelle.',
    swatch: '#E2A83E',
    accentSwatch: '#FFE08A',
    chapterFinaleReward: 8,
    imageAssetPath: '/assets/souvenirs/ch8_golden-piazza-key.webp',
  },
];

export const SOUVENIR_BY_CHAPTER: Record<number, StallUpgrade> = Object.fromEntries(
  STALL_UPGRADES.filter((u) => u.chapterFinaleReward !== undefined).map((u) => [
    u.chapterFinaleReward!,
    u,
  ]),
);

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
