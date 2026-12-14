/**
 * Centralized Balancing & Economy Configuration.
 *
 * All star thresholds (`1–3★`), shift coin payouts, twist bonuses, passive equipment prices,
 * stall cosmetic prices, and Piazza decoration costs live here so balancing can be tuned in one place.
 */
export const ECONOMY_CONFIG = {
  starThresholds: {
    customerShifts: {
      threeStarMaxWalkoffs: 0,
      twoStarMinServedRatio: 0.78,
    },
    timedShifts: {
      ripasso_veloce: {
        star2MinServed: 8,
        star3MinServed: 13,
      },
      ora_di_punta_timed: {
        star2MinServed: 10,
        star3MinServed: 16,
      },
      endless_timed: {
        star2MinServed: 10,
        star3MinServed: 16,
      },
    },
  },

  orderPayouts: {
    baseOrderCoins: 5,
    masteryLevelBonus: 1,
    pluralBonus: 2,
    adjectiveBonus: 2,
    infinitiveBonus: 2,
    dualSecondItemBonus: 3,
    noPeekBonus: 2,
    vipAudioBonus: 6,
    rainNoWipeBonus: 5,
    quickServiceBonus: 1,
    nonnaQuickServiceBonus: 2,
    quickServicePatienceRatio: 0.6,
    comboPerStepBonus: 1,
    comboBonusCap: 5,
    mattoDailyMultiplier: 2.5,
  },

  twistBonuses: {
    comboHarmonyBonusCoins: 8,
    comboHarmonyWindowMs: 9000,
    ferryHornMultiplier: 2,
    ferryHornTimerMs: 16000,
    pairedCoupleBonusCoins: 14,
    pairedCoupleGlowMs: 10000,
    endlessTwistMultiplierStep: 0.25,
  },

  shiftCompletionBonus: {
    1: 15,
    2: 35,
    3: 75,
  } as Record<1 | 2 | 3, number>,

  chapterCompletionScaleStep: 0.18,
  oraDiPuntaCompletionMultiplier: 1.3,
  finaleBonusCoins: 90,

  stallUpgradePrices: {
    // Awnings (1 free + 10 paid)
    'awning-terracotta': 0,
    'awning-amalfi': 160,
    'awning-capri': 220,
    'awning-olive': 280,
    'awning-circo': 320,
    'awning-stazione': 480,
    'awning-sagra': 680,
    'awning-portico': 880,
    'awning-porto': 1120,
    'awning-nozze': 1420,
    'awning-stelle': 2400,

    // Ceramic Wall Tiles (1 free + 8 paid)
    'tiles-stucco': 0,
    'tiles-vietri': 200,
    'tiles-circo': 360,
    'tiles-stazione': 520,
    'tiles-sicily': 720,
    'tiles-portico': 920,
    'tiles-positano': 1180,
    'tiles-ulivi': 1480,
    'tiles-stelle': 2600,

    // Countertop Surfaces (1 free + 7 paid)
    'wood-walnut': 0,
    'wood-olive': 190,
    'wood-circo': 340,
    'wood-espresso': 500,
    'wood-pietra': 900,
    'wood-porto': 1150,
    'wood-marble': 1400,
    'wood-nero-oro': 2800,

    // Parcel Boxes & Wraps (1 free + 7 paid)
    'wrap-kraft': 0,
    'wrap-trattoria': 150,
    'wrap-circo': 290,
    'wrap-postale': 440,
    'wrap-sagra': 620,
    'wrap-porto': 1020,
    'wrap-nozze': 1340,
    'wrap-stelle': 2200,

    // Come? Counter Bells (1 free + 6 paid)
    'bell-brass': 0,
    'bell-copper': 170,
    'bell-circo': 310,
    'bell-silver': 460,
    'bell-majolica': 660,
    'bell-bronze': 1080,
    'bell-gold': 2400,

    // Countertop Trinkets (1 free + 7 paid)
    'trinket-none': 0,
    'trinket-basil': 130,
    'trinket-moka': 210,
    'trinket-lemons': 270,
    'trinket-espresso': 640,
    'trinket-lantern': 820,
    'trinket-bouquet': 1380,
    'trinket-trophy': 3600,

    // Chapter Finale Signature Souvenirs (awarded free at Chapter Finales)
    'souvenir-none': 0,
    'souvenir-ch1-bell': 0,
    'souvenir-ch2-pin': 0,
    'souvenir-ch3-whistle': 0,
    'souvenir-ch4-cruet': 0,
    'souvenir-ch5-barometer': 0,
    'souvenir-ch6-boat': 0,
    'souvenir-ch7-confetti': 0,
    'souvenir-ch8-key': 0,
  } as Record<string, number>,

  equipmentPrices: {
    'equip-espresso-1': 280,
    'equip-espresso-2': 840,
    'equip-espresso-3': 2100,

    'equip-patience-1': 260,
    'equip-patience-2': 1180,
    'equip-patience-3': 2750,

    'equip-combo-1': 520,
    'equip-combo-2': 1120,
    'equip-combo-3': 2000,

    'equip-audio-1': 480,
    'equip-audio-2': 1600,
    'equip-audio-3': 2650,

    'equip-twists-1': 780,
    'equip-twists-2': 2200,
    'equip-twists-3': 2850,
  } as Record<string, number>,

  piazzaDecorationPrices: {
    // Ch 1: Piazza del Sole
    'piazza-del-sole_landmark_stone-fountain': 240,
    'piazza-del-sole_seating_potted-lemon-trees': 200,
    'piazza-del-sole_detail_sleeping-tabby-cat': 160,

    // Ch 2: Il Prato del Tendone
    'il-prato-del-tendone_landmark_striped-circus-tent': 400,
    'il-prato-del-tendone_seating_painted-wagons': 340,
    'il-prato-del-tendone_detail_bunting-flags': 280,

    // Ch 3: Piazzale della Stazione
    'piazzale-della-stazione_landmark_arched-station-clock': 580,
    'piazzale-della-stazione_seating_cast-iron-benches': 500,
    'piazzale-della-stazione_detail_station-cat': 420,

    // Ch 4: La Terrazza della Sagra
    'la-terrazza-della-sagra_landmark_stone-wine-fountain': 780,
    'la-terrazza-della-sagra_seating_long-feast-tables': 680,
    'la-terrazza-della-sagra_detail_paper-lanterns': 580,

    // Ch 5: Il Portico Vecchio
    'il-portico-vecchio_landmark_carved-stone-well': 1000,
    'il-portico-vecchio_seating_covered-bistro-tables': 860,
    'il-portico-vecchio_detail_brass-umbrella-stand': 740,

    // Ch 6: Il Molo del Porto
    'il-molo-del-porto_landmark_striped-harbor-lighthouse': 1250,
    'il-molo-del-porto_seating_deck-chairs': 1080,
    'il-molo-del-porto_detail_pier-seagulls': 920,

    // Ch 7: Il Giardino degli Ulivi
    'il-giardino-degli-ulivi_landmark_floral-wedding-arch': 1550,
    'il-giardino-degli-ulivi_seating_white-draped-tables': 1340,
    'il-giardino-degli-ulivi_detail_vintage-vespa': 1150,

    // Ch 8: Piazza delle Stelle
    'piazza-delle-stelle_landmark_illuminated-clock-tower': 1950,
    'piazza-delle-stelle_seating_lantern-bistro-tables': 1700,
    'piazza-delle-stelle_detail_rooftop-fireworks': 1450,
  } as Record<string, number>,
} as const;
