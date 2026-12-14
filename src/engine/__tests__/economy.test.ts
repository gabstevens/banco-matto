import { afterEach, describe, expect, test } from 'bun:test';
import { getShiftById } from '../../data/campaign';
import { ECONOMY_CONFIG } from '../../data/economyConfig';
import {
  ALL_EQUIPMENT_TIERS,
  DEFAULT_EQUIPMENT_LEVELS,
  EQUIPMENT_TRACKS,
} from '../../data/equipment';
import { ALL_PIAZZA_DECORATIONS, PIAZZAS } from '../../data/piazzas';
import { STALL_UPGRADES } from '../../data/upgrades';
import { CATALOG_BY_ID } from '../../data/vocab';
import { DEFAULT_PROFILE } from '../../db/database';
import { useGameStore } from '../../store/useGameStore';
import type { ActiveCustomer, CustomerOrder, OrderQuantity } from '../../types/game';
import {
  computeActivePerks,
  computeOrderPayout,
  computeShiftCompletionBonus,
  getShopAffordabilitySummary,
  isPiazzaCompleted,
  isUpgradeChapterUnlocked,
} from '../economy';
import { computeInitialPatienceMs } from '../scheduler';

function mkOrder(
  orderId: string,
  wordId: string,
  overrides: Partial<CustomerOrder> = {},
): CustomerOrder {
  const quantity: OrderQuantity = overrides.quantity ?? 1;
  const word = CATALOG_BY_ID[wordId]!;
  return {
    orderId,
    characterId: overrides.characterId ?? 'marco-il-postino',
    wordId,
    quantity,
    levelAtArrival: overrides.levelAtArrival ?? 1,
    items: overrides.items ?? [
      {
        itemIndex: 0,
        wordId,
        quantity,
        adjectiveId: overrides.adjectiveId,
        modalFrame: word.kind === 'infinitive' ? word.requestCarrier : undefined,
        levelAtArrival: overrides.levelAtArrival ?? 1,
        delivered: false,
      },
    ],
    isVipAudioOnly: false,
    isMattoDaily: false,
    appearance: {
      skin: '#EAC09E',
      hairStyle: 0,
      hairColor: '#2A1B14',
      outfitStyle: 0,
      outfitColor: '#C45D3E',
      hatStyle: 0,
      facialHair: 'none',
      eyewear: 'none',
      voiceGender: 'm',
    },
    ...overrides,
  };
}

function mkCustomer(
  order: CustomerOrder,
  lane: 0 | 1 | 2,
  overrides: Partial<ActiveCustomer> = {},
): ActiveCustomer {
  return {
    order,
    lane,
    patienceMs: 25000,
    maxPatienceMs: 25000,
    deliveredQty: 0,
    deliveredItemIndices: [],
    firstItemServedAt: null,
    status: 'waiting',
    peekedPicture: false,
    revealedVipText: false,
    usedBubbleHint: false,
    smudgeWiped: !order.isRainSmudged,
    ferryTimerMs: order.isFerryHorn ? ECONOMY_CONFIG.twistBonuses.ferryHornTimerMs : null,
    ferryMaxTimerMs: order.isFerryHorn ? ECONOMY_CONFIG.twistBonuses.ferryHornTimerMs : null,
    ferryHornMissed: false,
    ferryPopMessage: null,
    coupleGlowRemainingMs: null,
    couplePartnerServed: false,
    slowBellGraceUsed: false,
    wrongAttempts: 0,
    reactionMessage: null,
    reactionSubtext: null,
    lastCoinDelta: null,
    ...overrides,
  };
}

describe('Economy catalog & pricing integrity', () => {
  test('matches exact paid item counts, sinks, and ECONOMY_CONFIG lookup keys', () => {
    const paidBanco = STALL_UPGRADES.filter(
      (u) => u.chapterFinaleReward === undefined && u.cost > 0,
    );
    const paidBancoCost = paidBanco.reduce((s, u) => s + u.cost, 0);
    const equipCost = ALL_EQUIPMENT_TIERS.reduce((s, t) => s + t.cost, 0);
    const piazzaCost = ALL_PIAZZA_DECORATIONS.reduce((s, d) => s + d.cost, 0);

    expect(ALL_PIAZZA_DECORATIONS.length).toBe(24);
    expect(piazzaCost).toBe(20150);

    expect(paidBanco.length).toBe(45);
    expect(paidBancoCost).toBe(41410);

    expect(EQUIPMENT_TRACKS.length).toBe(5);
    expect(ALL_EQUIPMENT_TIERS.length).toBe(15);
    expect(equipCost).toBe(21610);

    expect(paidBanco.length + ALL_EQUIPMENT_TIERS.length + ALL_PIAZZA_DECORATIONS.length).toBe(84);
    expect(paidBancoCost + equipCost + piazzaCost).toBe(83170);

    for (const u of STALL_UPGRADES) {
      expect(ECONOMY_CONFIG.stallUpgradePrices[u.id]).toBe(u.cost);
    }
    for (const tier of ALL_EQUIPMENT_TIERS) {
      expect(ECONOMY_CONFIG.equipmentPrices[tier.id]).toBe(tier.cost);
    }
    for (const dec of ALL_PIAZZA_DECORATIONS) {
      expect(ECONOMY_CONFIG.piazzaDecorationPrices[dec.id]).toBe(dec.cost);
    }
  });
});

describe('Passive Stall Equipment & Piazza Completion Perks', () => {
  afterEach(() => {
    useGameStore.setState({
      stallOpened: false,
      isPlayingShift: false,
      isEndlessRun: false,
      activeView: 'map',
      previousHubView: 'map',
      combo: 0,
      comboShieldUsedToday: false,
      coinsEarnedToday: 0,
      servedCountToday: 0,
      walkedOffCountToday: 0,
      pendingComicBeatId: null,
      pendingPostComicAction: null,
      modalPaused: false,
      daySummary: null,
      registerOpen: false,
      activeCustomers: [],
      pendingQueue: [],
      prepSlots: [null],
      profile: { ...DEFAULT_PROFILE },
    });
  });

  test('enforces chapter locks and sequential tier upgrades, and equips new cosmetic slots cleanly', async () => {
    useGameStore.setState({
      stallOpened: true,
      profile: {
        ...DEFAULT_PROFILE,
        coins: 5000,
        highestUnlockedShift: 1, // Chapter 1
        dayNumber: 1,
        unlockedSouvenirs: ['souvenir-ch1-bell'],
        unlockedUpgrades: [...DEFAULT_PROFILE.unlockedUpgrades, 'souvenir-ch1-bell'],
      },
    });

    // Cannot buy Ch. 3 espresso Tier 2 directly while on Ch. 1 (first buy is Ch. 1 Tier 1)
    await useGameStore.getState().buyEquipmentTier('espresso');
    let st = useGameStore.getState();
    expect(st.profile.equipmentLevels.espresso).toBe(1);
    expect(st.profile.coins).toBe(5000 - ECONOMY_CONFIG.equipmentPrices['equip-espresso-1']);

    // Next tier for espresso requires Ch. 3 -> blocked at Shift 1
    const coinsBeforeBlockedEquip = st.profile.coins;
    await useGameStore.getState().buyEquipmentTier('espresso');
    st = useGameStore.getState();
    expect(st.profile.equipmentLevels.espresso).toBe(1);
    expect(st.profile.coins).toBe(coinsBeforeBlockedEquip);

    // Chapter-locked Banco cosmetic (Ch. 2 awning) cannot be bought at Shift 1
    await useGameStore.getState().buyOrEquipUpgrade('awning-circo');
    st = useGameStore.getState();
    expect(st.profile.equippedAwning).toBe('awning-terracotta');
    expect(st.profile.coins).toBe(coinsBeforeBlockedEquip);

    // New cosmetic slots (wrap, bell, trinket, souvenir) equip independently
    await useGameStore.getState().buyOrEquipUpgrade('wrap-trattoria');
    await useGameStore.getState().buyOrEquipUpgrade('bell-copper');
    await useGameStore.getState().buyOrEquipUpgrade('trinket-basil');
    await useGameStore.getState().buyOrEquipUpgrade('souvenir-ch1-bell');
    st = useGameStore.getState();
    expect(st.profile.equippedWrap).toBe('wrap-trattoria');
    expect(st.profile.equippedBell).toBe('bell-copper');
    expect(st.profile.equippedTrinket).toBe('trinket-basil');
    expect(st.profile.equippedSouvenir).toBe('souvenir-ch1-bell');

    // Advancing to Ch. 3 (Shift 29) unlocks espresso Tier 2
    useGameStore.getState().startShift(29, { skipComic: true });
    await useGameStore.getState().buyEquipmentTier('espresso');
    st = useGameStore.getState();
    expect(st.profile.equipmentLevels.espresso).toBe(2);
    expect(isUpgradeChapterUnlocked(STALL_UPGRADES.find((u) => u.id === 'awning-stazione')!, st.profile)).toBe(true);
  });

  test('activates Piazza 3/3 completion perks across all chapters only when all 3 pieces are owned', () => {
    const ch1Decs = PIAZZAS[0].decorations.map((d) => d.id);
    const ch8Decs = PIAZZAS[7].decorations.map((d) => d.id);

    // Partial ownership (2/3) does NOT activate perk
    expect(isPiazzaCompleted('piazza-del-sole', ch1Decs.slice(0, 2))).toBe(false);
    const partialPerks = computeActivePerks({
      equipmentLevels: DEFAULT_EQUIPMENT_LEVELS,
      unlockedPiazzaDecorations: ch1Decs.slice(0, 2),
    });
    expect(partialPerks.allOrderTipPct).toBe(0);
    expect(partialPerks.completedPiazzaIds).toEqual([]);

    // Full ownership of Ch.1 (+5%) + Ch.8 (+10%) stacks to +15%
    expect(isPiazzaCompleted('piazza-del-sole', ch1Decs)).toBe(true);
    const fullPerks = computeActivePerks({
      equipmentLevels: { ...DEFAULT_EQUIPMENT_LEVELS, espresso: 2 },
      unlockedPiazzaDecorations: [...ch1Decs, ...ch8Decs],
    });
    expect(fullPerks.allOrderTipPct).toBeCloseTo(0.15);
    expect(fullPerks.cleanOrderTipPct).toBeCloseTo(0.3);
    expect(fullPerks.completedPiazzaIds).toEqual(['piazza-del-sole', 'piazza-delle-stelle']);
  });

  test('applies espresso clean tips, audio VIP / rain-by-ear, Nonna quick service & Ferry 2x parity', () => {
    const basePerks = computeActivePerks({
      equipmentLevels: DEFAULT_EQUIPMENT_LEVELS,
      unlockedPiazzaDecorations: [],
    });
    const espressoPerks = computeActivePerks({
      equipmentLevels: { ...DEFAULT_EQUIPMENT_LEVELS, espresso: 3, audio: 3 },
      unlockedPiazzaDecorations: [],
    });

    // Clean order gets +45% from Espresso T3; peeked order does not
    const cleanBase = computeOrderPayout({
      levelAtArrival: 1,
      quantity: 1,
      hasAdjective: false,
      wordKind: 'noun',
      itemIndex: 0,
      isOrderComplete: true,
      nextCombo: 1,
      correctFirstTry: true,
      peekedPicture: false,
      usedBubbleHint: false,
      isVipAudioOnly: false,
      revealedVipText: false,
      isRainSmudged: false,
      smudgeWiped: true,
      patienceRatio: 0.4,
      characterId: 'marco-il-postino',
      isMattoDailyMatch: false,
      comboHarmonyTriggered: false,
      coupleBonusTriggered: false,
      ferryBonusEarned: false,
      isEndlessRun: false,
      enabledEndlessTwistsCount: 0,
      perks: basePerks,
    });
    const cleanEspresso = computeOrderPayout({
      levelAtArrival: 1,
      quantity: 1,
      hasAdjective: false,
      wordKind: 'noun',
      itemIndex: 0,
      isOrderComplete: true,
      nextCombo: 1,
      correctFirstTry: true,
      peekedPicture: false,
      usedBubbleHint: false,
      isVipAudioOnly: false,
      revealedVipText: false,
      isRainSmudged: false,
      smudgeWiped: true,
      patienceRatio: 0.4,
      characterId: 'marco-il-postino',
      isMattoDailyMatch: false,
      comboHarmonyTriggered: false,
      coupleBonusTriggered: false,
      ferryBonusEarned: false,
      isEndlessRun: false,
      enabledEndlessTwistsCount: 0,
      perks: espressoPerks,
    });
    const peekedEspresso = computeOrderPayout({
      levelAtArrival: 1,
      quantity: 1,
      hasAdjective: false,
      wordKind: 'noun',
      itemIndex: 0,
      isOrderComplete: true,
      nextCombo: 1,
      correctFirstTry: true,
      peekedPicture: true,
      usedBubbleHint: false,
      isVipAudioOnly: false,
      revealedVipText: false,
      isRainSmudged: false,
      smudgeWiped: true,
      patienceRatio: 0.4,
      characterId: 'marco-il-postino',
      isMattoDailyMatch: false,
      comboHarmonyTriggered: false,
      coupleBonusTriggered: false,
      ferryBonusEarned: false,
      isEndlessRun: false,
      enabledEndlessTwistsCount: 0,
      perks: espressoPerks,
    });
    expect(cleanBase).toBe(8); // 5 + 1 mastery + 2 noPeek
    expect(cleanEspresso).toBe(Math.round(8 * 1.45)); // 12
    expect(peekedEspresso).toBe(6); // no noPeek & no cleanOrderTipPct

    // Audio VIP + Rain-by-Ear bonuses only award when text not revealed / smudge not wiped
    const vipEarCoins = computeOrderPayout({
      levelAtArrival: 3,
      quantity: 1,
      hasAdjective: false,
      wordKind: 'noun',
      itemIndex: 0,
      isOrderComplete: true,
      nextCombo: 1,
      correctFirstTry: true,
      peekedPicture: false,
      usedBubbleHint: false,
      isVipAudioOnly: true,
      revealedVipText: false,
      isRainSmudged: true,
      smudgeWiped: false,
      patienceRatio: 0.7,
      characterId: 'nonna-rosa',
      isMattoDailyMatch: false,
      comboHarmonyTriggered: false,
      coupleBonusTriggered: false,
      ferryBonusEarned: true,
      isEndlessRun: false,
      enabledEndlessTwistsCount: 0,
      perks: espressoPerks,
    });
    const vipRevealedCoins = computeOrderPayout({
      levelAtArrival: 3,
      quantity: 1,
      hasAdjective: false,
      wordKind: 'noun',
      itemIndex: 0,
      isOrderComplete: true,
      nextCombo: 1,
      correctFirstTry: true,
      peekedPicture: false,
      usedBubbleHint: false,
      isVipAudioOnly: true,
      revealedVipText: true,
      isRainSmudged: true,
      smudgeWiped: true,
      patienceRatio: 0.7,
      characterId: 'nonna-rosa',
      isMattoDailyMatch: false,
      comboHarmonyTriggered: false,
      coupleBonusTriggered: false,
      ferryBonusEarned: true,
      isEndlessRun: false,
      enabledEndlessTwistsCount: 0,
      perks: espressoPerks,
    });
    expect(vipEarCoins % 2).toBe(0);
    expect(vipEarCoins).toBeGreaterThan(vipRevealedCoins * 2);

    // Chapter-scaled completion bonuses
    expect(
      computeShiftCompletionBonus({
        starsEarned: 3,
        chapterId: 1,
        focus: 'standard',
        isFinale: false,
        isEndless: false,
      }),
    ).toBe(75);
    expect(
      computeShiftCompletionBonus({
        starsEarned: 3,
        chapterId: 8,
        focus: 'ora_di_punta',
        isFinale: true,
        isEndless: false,
      }),
    ).toBe(Math.round(Math.round(75 * 2.26) * 1.3) + Math.round(90 * 2.26));
  });

  test('wires Patience T3 drain, Combo T3 half-combo shield, Slow Bell grace, and Twists timers in store', () => {
    const ch7Shift = getShiftById('7.4')!;

    // Patience multiplier increases computeInitialPatienceMs
    const sampleOrder = mkOrder('ord-p', 'caffe');
    const baseMs = computeInitialPatienceMs(sampleOrder, false, 10, 1);
    const boostedMs = computeInitialPatienceMs(sampleOrder, false, 10, 1.3);
    expect(boostedMs).toBe(Math.round(baseMs * 1.3));

    // Store test: Patience T3 drain (0.12), Slow Bell +3s once/customer, Combo T3 1st mistake shield
    useGameStore.setState({
      stallOpened: true,
      isPlayingShift: true,
      activeView: 'map',
      activeShiftNumber: ch7Shift.globalIndex,
      activeMechanics: ch7Shift.mechanics,
      shiftMode: 'customers',
      pendingComicBeatId: null,
      pendingPostComicAction: null,
      modalPaused: false,
      daySummary: null,
      registerOpen: true,
      armedTool: null,
      combo: 6,
      comboShieldUsedToday: false,
      coinsEarnedToday: 0,
      servedCountToday: 0,
      walkedOffCountToday: 0,
      totalOrdersToday: 3,
      pendingQueue: [],
      focusedOrderId: 'ord-a',
      profile: {
        ...DEFAULT_PROFILE,
        equipmentLevels: {
          espresso: 0,
          patience: 3,
          combo: 3,
          audio: 3,
          twists: 3,
        },
      },
      prepSlots: [
        {
          slotId: 'slot-wrong-1',
          slotIndex: 0,
          wordId: 'pane',
          variantIndex: 0,
          quantity: 1,
          isBoxed: true,
          addedAt: 1,
          lastUsedAt: 1,
          isNewConjure: false,
        },
        {
          slotId: 'slot-wrong-2',
          slotIndex: 1,
          wordId: 'latte',
          variantIndex: 0,
          quantity: 1,
          isBoxed: true,
          addedAt: 2,
          lastUsedAt: 2,
          isNewConjure: false,
        },
      ],
      activeCustomers: [
        mkCustomer(mkOrder('ord-a', 'caffe', { levelAtArrival: 2 }), 1, {
          patienceMs: 10000,
          maxPatienceMs: 25000,
        }),
      ],
    });

    // Patience T3 register drain rate is 0.12 (10000 - 250*0.12 = 9970)
    useGameStore.getState().tickTimers(250);
    expect(useGameStore.getState().activeCustomers[0].patienceMs).toBe(9970);

    // Slow Bell grants +3000ms once per customer (audio T3), second slow ring does not add again
    useGameStore.getState().replayAudio(true, 'ord-a');
    expect(useGameStore.getState().activeCustomers[0].patienceMs).toBe(12970);
    expect(useGameStore.getState().activeCustomers[0].slowBellGraceUsed).toBe(true);
    useGameStore.getState().replayAudio(true, 'ord-a');
    expect(useGameStore.getState().activeCustomers[0].patienceMs).toBe(12970);

    // Combo T3 Mistake Shield preserves half combo (6 -> 3) on 1st wrong word, resets to 0 on 2nd
    useGameStore.getState().deliverItem('slot-wrong-1', 'ord-a');
    let st = useGameStore.getState();
    expect(st.combo).toBe(3);
    expect(st.comboShieldUsedToday).toBe(true);

    useGameStore.getState().deliverItem('slot-wrong-2', 'ord-a');
    st = useGameStore.getState();
    expect(st.combo).toBe(0);
  });

  test('computes shop affordability summary excluding chapter-locked items', () => {
    const ch1Empty = getShopAffordabilitySummary({
      ...DEFAULT_PROFILE,
      coins: 140,
      highestUnlockedShift: 1,
    });
    // Cheapest Ch.1 item is trinket-basil (130 C); next goal is wrap-trattoria (150 C -> 10 C needed)
    expect(ch1Empty.affordableCount).toBe(1);
    expect(ch1Empty.cheapestAffordable?.id).toBe('trinket-basil');
    expect(ch1Empty.nextGoal?.id).toBe('wrap-trattoria');
    expect(ch1Empty.nextGoal?.coinsNeeded).toBe(10);

    // With 0 coins at Ch.1, affordableCount is 0 and nextGoal is trinket-basil (130 C)
    const ch1Zero = getShopAffordabilitySummary({
      ...DEFAULT_PROFILE,
      coins: 0,
      highestUnlockedShift: 1,
    });
    expect(ch1Zero.affordableCount).toBe(0);
    expect(ch1Zero.nextGoal?.id).toBe('trinket-basil');
    expect(ch1Zero.nextGoal?.coinsNeeded).toBe(130);
  });
});
