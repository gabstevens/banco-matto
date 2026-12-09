/**
 * Centralized Balancing & Economy Configuration (Placeholder Values — Easy to Tune).
 *
 * All star thresholds (`1–3★`), shift coin payouts, twist bonuses, stall upgrade prices,
 * and Piazza decoration costs live here so balancing can be tuned in one place.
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
    baseOrderCoins: 10,
    masteryLevelBonus: 4,
    pluralBonus: 4,
    adjectiveBonus: 5,
    infinitiveBonus: 6,
    dualSecondItemBonus: 6,
    noPeekBonus: 5,
    comboPerStepBonus: 2,
    comboBonusCap: 5,
    mattoDailyMultiplier: 3,
  },

  twistBonuses: {
    comboHarmonyBonusCoins: 12,
    comboHarmonyWindowMs: 9000,
    ferryHornMultiplier: 2,
    ferryHornTimerMs: 16000,
    pairedCoupleBonusCoins: 18,
    pairedCoupleGlowMs: 10000,
    endlessTwistMultiplierStep: 0.25,
  },

  shiftCompletionBonus: {
    1: 10,
    2: 20,
    3: 35,
  } as Record<1 | 2 | 3, number>,

  oraDiPuntaCompletionMultiplier: 1.25,
  finaleBonusCoins: 40,

  stallUpgradePrices: {
    'awning-terracotta': 0,
    'awning-amalfi': 60,
    'awning-capri': 90,
    'awning-olive': 130,

    'tiles-stucco': 0,
    'tiles-vietri': 75,
    'tiles-positano': 110,
    'tiles-sicily': 150,

    'wood-walnut': 0,
    'wood-olive': 70,
    'wood-espresso': 105,
    'wood-marble': 160,

    'trinket-none': 0,
    'trinket-basil': 50,
    'trinket-moka': 85,
    'trinket-lemons': 115,
    'trinket-espresso': 180,

    // Chapter Finale Signature Souvenirs (awarded free at Chapter Finales)
    'souvenir-ch1-bell': 0,
    'souvenir-ch2-pin': 0,
    'souvenir-ch3-whistle': 0,
    'souvenir-ch4-cruet': 0,
    'souvenir-ch5-barometer': 0,
    'souvenir-ch6-boat': 0,
    'souvenir-ch7-confetti': 0,
    'souvenir-ch8-key': 0,
  } as Record<string, number>,

  piazzaDecorationPrices: {
    // Ch 1: Piazza del Sole
    'piazza-del-sole_landmark_stone-fountain': 80,
    'piazza-del-sole_landmark_sun-sundial': 120,
    'piazza-del-sole_seating_potted-lemon-trees': 65,
    'piazza-del-sole_seating_terracotta-bench': 95,
    'piazza-del-sole_detail_sleeping-tabby-cat': 55,
    'piazza-del-sole_detail_flower-cart': 90,

    // Ch 2: Il Prato del Tendone
    'il-prato-del-tendone_landmark_striped-circus-tent': 100,
    'il-prato-del-tendone_landmark_juggling-arch': 135,
    'il-prato-del-tendone_seating_painted-wagons': 85,
    'il-prato-del-tendone_seating_hay-bales': 110,
    'il-prato-del-tendone_detail_bunting-flags': 70,
    'il-prato-del-tendone_detail_popcorn-cart': 105,

    // Ch 3: Piazzale della Stazione
    'piazzale-della-stazione_landmark_arched-station-clock': 115,
    'piazzale-della-stazione_landmark_departure-board': 150,
    'piazzale-della-stazione_seating_cast-iron-benches': 95,
    'piazzale-della-stazione_seating_luggage-rack': 125,
    'piazzale-della-stazione_detail_station-cat': 80,
    'piazzale-della-stazione_detail_brass-lamppost': 120,

    // Ch 4: La Terrazza della Sagra
    'la-terrazza-della-sagra_landmark_stone-wine-fountain': 130,
    'la-terrazza-della-sagra_landmark_olive-press': 165,
    'la-terrazza-della-sagra_seating_long-feast-tables': 110,
    'la-terrazza-della-sagra_seating_vineyard-pergola': 145,
    'la-terrazza-della-sagra_detail_paper-lanterns': 95,
    'la-terrazza-della-sagra_detail_herb-garland': 130,

    // Ch 5: Il Portico Vecchio
    'il-portico-vecchio_landmark_carved-stone-well': 145,
    'il-portico-vecchio_landmark_brass-weathervane': 180,
    'il-portico-vecchio_seating_covered-bistro-tables': 125,
    'il-portico-vecchio_seating_stone-alcove-bench': 155,
    'il-portico-vecchio_detail_brass-umbrella-stand': 105,
    'il-portico-vecchio_detail_wall-lanterns': 140,

    // Ch 6: Il Molo del Porto
    'il-molo-del-porto_landmark_striped-harbor-lighthouse': 160,
    'il-molo-del-porto_landmark_harbor-bell-post': 195,
    'il-molo-del-porto_seating_deck-chairs': 135,
    'il-molo-del-porto_seating_rope-bollards': 165,
    'il-molo-del-porto_detail_pier-seagulls': 115,
    'il-molo-del-porto_detail_fishing-nets': 150,

    // Ch 7: Il Giardino degli Ulivi
    'il-giardino-degli-ulivi_landmark_floral-wedding-arch': 175,
    'il-giardino-degli-ulivi_landmark_ancient-olive-tree': 210,
    'il-giardino-degli-ulivi_seating_white-draped-tables': 150,
    'il-giardino-degli-ulivi_seating_stone-courtyard-bench': 180,
    'il-giardino-degli-ulivi_detail_vintage-vespa': 130,
    'il-giardino-degli-ulivi_detail_fairy-lights': 170,

    // Ch 8: Piazza delle Stelle
    'piazza-delle-stelle_landmark_illuminated-clock-tower': 195,
    'piazza-delle-stelle_landmark_starlight-fountain': 240,
    'piazza-delle-stelle_seating_lantern-bistro-tables': 165,
    'piazza-delle-stelle_seating_velvet-festival-seating': 205,
    'piazza-delle-stelle_detail_rooftop-fireworks': 145,
    'piazza-delle-stelle_detail_festoon-bulbs': 190,
  } as Record<string, number>,
} as const;
