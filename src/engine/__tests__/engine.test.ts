import { describe, expect, test } from 'bun:test';
import catalogJson from '../../data/catalog.json';
import wordDetailsJson from '../../data/wordDetails.json';
import {
  ADJECTIVES,
  adjProgressKey,
  formatAdjectiveWrongPrefix,
  formatOrderFullItalian,
  formatOrderShortItalian,
  getOrderAudioClipId,
  inflectAdjective,
} from '../../data/adjectives';
import { formatWrongReaction, withDefinite, withIndefinite } from '../italian';
import {
  getSuggestions,
  normalizeEnglish,
  parseQuantityAndQuery,
  resolveExactOrBest,
} from '../matcher';
import { pickMattoWordOfTheDay } from '../mattoDaily';
import {
  computeInitialPatienceMs,
  computeProgressUpdate,
  computeShiftStars,
  createInitialProgress,
  DAY_1_STARTER_IDS,
  generateMarketDayQueue,
  getMaxConcurrentCustomers,
} from '../scheduler';
import { DEFAULT_PROFILE } from '../../db/database';
import { useGameStore } from '../../store/useGameStore';
import type {
  OrderQuantity,
  VocabWord,
  WordDetailEntry,
  WordProgress,
} from '../../types/game';

const catalog = catalogJson as VocabWord[];
const byId = Object.fromEntries(catalog.map((w) => [w.id, w]));
const wordDetails = wordDetailsJson as Record<string, WordDetailEntry>;

describe('AutoDraw catalog & dictionary integrity', () => {
  test('contains 76 curated words each with >=3 AutoDraw SVG variants and per-variant viewBoxes', () => {
    expect(catalog.length).toBe(76);
    for (const w of catalog) {
      expect(w.viewBox).toBeTruthy();
      expect(w.strokeWidth).toBeGreaterThan(0);
      expect(w.variants.length).toBeGreaterThanOrEqual(3);
      expect(w.stencils?.length).toBe(w.variants.length);
      expect(w.variantViewBoxes?.length).toBe(w.variants.length);
      for (const variant of w.variants) {
        expect(variant.length).toBeGreaterThan(0);
      }
    }
  });

  test('provides complete A0/A1 bilingual dictionary entries and photos for all 76 nouns + 14 adjectives', () => {
    expect(Object.keys(wordDetails).length).toBe(90);
    for (const w of catalog) {
      const d = wordDetails[w.id];
      expect(d).toBeDefined();
      expect(d.kind).toBe('word');
      expect(d.phoneticGuide.length).toBeGreaterThan(1);
      expect(d.enDefinition.length).toBeGreaterThan(5);
      expect(d.itDefinition.length).toBeGreaterThan(5);
      expect(d.exampleSentences.length).toBeGreaterThanOrEqual(1);
      expect(d.exampleSentences[0].audioClip).toBe(`/audio/examples/${w.id}_ex0.mp3`);
      expect(d.memoryHook.length).toBeGreaterThan(5);
      expect(d.photos.length).toBeGreaterThanOrEqual(1);
    }
    for (const adj of ADJECTIVES) {
      const key = adjProgressKey(adj.id);
      const d = wordDetails[key];
      expect(d).toBeDefined();
      expect(d.kind).toBe('adjective');
      expect(d.phoneticGuide.length).toBeGreaterThan(1);
      expect(d.enDefinition.length).toBeGreaterThan(5);
      expect(d.itDefinition.length).toBeGreaterThan(5);
      expect(d.exampleSentences.length).toBeGreaterThanOrEqual(1);
      expect(d.memoryHook.length).toBeGreaterThan(5);
    }
  });
});

describe('italian grammar & Stage 2/3 helpers', () => {
  test('handles articles, elision, wrong-item reactions, plurals, and adjective agreement', () => {
    expect(withIndefinite(byId['astronave'])).toBe("un'astronave");
    expect(withDefinite(byId['ombrello'])).toBe("l'ombrello");
    expect(withIndefinite(byId['zaino'])).toBe('uno zaino');
    expect(withIndefinite(byId['uva'])).toBe("dell'uva");
    expect(withIndefinite(byId['occhiali'])).toBe('degli occhiali');

    const quip = formatWrongReaction(byId['gatto'], byId['pizza']);
    expect(quip).toContain('un gatto');

    expect(ADJECTIVES.length).toBe(14);
    expect(inflectAdjective('rosso', 'f')).toBe('rossa');
    expect(inflectAdjective('rosso', 'm')).toBe('rosso');
    expect(inflectAdjective('bianco', 'f', false)).toBe('bianca');
    expect(inflectAdjective('bianco', 'm', true)).toBe('bianchi');
    expect(inflectAdjective('bianco', 'f', true)).toBe('bianche');
    expect(inflectAdjective('vecchio', 'm', true)).toBe('vecchi');
    expect(inflectAdjective('vecchio', 'f', true)).toBe('vecchie');
    expect(inflectAdjective('sporco', 'm', true)).toBe('sporchi');
    expect(inflectAdjective('sporco', 'f', true)).toBe('sporche');
    expect(inflectAdjective('grande', 'm', true)).toBe('grandi');
    expect(inflectAdjective('blu', 'f', true)).toBe('blu');
    expect(inflectAdjective('caldo', 'f')).toBe('calda');
    expect(formatAdjectiveWrongPrefix('f', false)).toBe('La vorrei');
    expect(formatAdjectiveWrongPrefix('m', true)).toBe('Li vorrei');

    expect(formatOrderShortItalian(byId['fragola'], 2)).toBe('Due fragole!');
    expect(formatOrderShortItalian(byId['fragola'], 4)).toBe('Quattro fragole!');
    expect(formatOrderFullItalian(byId['fragola'], 4)).toBe('Vorrei quattro fragole!');
    expect(formatOrderFullItalian(byId['macchina'], 1, 'rosso')).toBe(
      'Vorrei una macchina rossa!',
    );
    expect(formatOrderShortItalian(byId['mela'], 2, 'rosso')).toBe('Due mele rosse!');
    expect(formatOrderFullItalian(byId['caffe'], 2, 'caldo')).toBe(
      'Vorrei due caffè caldi!',
    );
    expect(getOrderAudioClipId('fragola', 2)).toBe('fragola_pl2');
    expect(getOrderAudioClipId('fragola', 4)).toBe('fragola_pl4');
    expect(getOrderAudioClipId('caffe', 1, 'caldo')).toBe('caffe_adj_caldo');
    expect(getOrderAudioClipId('caffe', 2, 'caldo')).toBe('caffe_pl2_adj_caldo');
  });
});

describe('matcher (Magic Register)', () => {
  test('returns no chips under 2 normalized characters or bare quantity/adjective prefixes', () => {
    expect(getSuggestions('', catalog)).toEqual([]);
    expect(getSuggestions('u', catalog)).toEqual([]);
    expect(getSuggestions('a ', catalog)).toEqual([]);
    expect(getSuggestions('3 ', catalog)).toEqual([]);
    expect(getSuggestions('red ', catalog)).toEqual([]);
    expect(parseQuantityAndQuery('3 ')).toEqual({
      quantity: 3,
      hasExplicitQty: true,
      hasExplicitAdj: false,
      term: '',
    });
    expect(parseQuantityAndQuery('red ')).toEqual({
      quantity: 1,
      hasExplicitQty: false,
      adjectiveId: 'rosso',
      hasExplicitAdj: true,
      matchedAdjLabel: 'red',
      term: '',
    });
  });

  test('matches leading quantities, English plurals, and plural typos', () => {
    expect(parseQuantityAndQuery('3 strawberries')).toEqual({
      quantity: 3,
      hasExplicitQty: true,
      hasExplicitAdj: false,
      term: 'strawberries',
    });
    expect(parseQuantityAndQuery('three books')).toEqual({
      quantity: 3,
      hasExplicitQty: true,
      hasExplicitAdj: false,
      term: 'books',
    });
    expect(resolveExactOrBest('3 strawberries', catalog)?.wordId).toBe('fragola');
    expect(resolveExactOrBest('three books', catalog)?.wordId).toBe('libro');
    expect(resolveExactOrBest('2 apples', catalog)?.wordId).toBe('mela');
    expect(resolveExactOrBest('4 cookies', catalog)?.wordId).toBe('biscotto');
    expect(resolveExactOrBest('2 sandwiches', catalog)?.wordId).toBe('panino');
    expect(resolveExactOrBest('3 strawberies', catalog)?.wordId).toBe('fragola');
    expect(resolveExactOrBest('glasses', catalog)?.wordId).toBe('occhiali');
  });

  test('matches English adjective phrases with synonyms, plurals, and non-ice-splitting safety', () => {
    expect(parseQuantityAndQuery('red apple')).toMatchObject({
      quantity: 1,
      adjectiveId: 'rosso',
      term: 'apple',
    });
    expect(resolveExactOrBest('red apple', catalog)?.wordId).toBe('mela');

    expect(parseQuantityAndQuery('big cat')).toMatchObject({
      adjectiveId: 'grande',
      term: 'cat',
    });
    expect(parseQuantityAndQuery('large cat')).toMatchObject({
      adjectiveId: 'grande',
      term: 'cat',
    });
    expect(resolveExactOrBest('large cat', catalog)?.wordId).toBe('gatto');

    expect(parseQuantityAndQuery('2 hot coffees')).toMatchObject({
      quantity: 2,
      adjectiveId: 'caldo',
      term: 'coffees',
    });
    expect(resolveExactOrBest('2 hot coffees', catalog)?.wordId).toBe('caffe');

    expect(parseQuantityAndQuery('three red apples')).toMatchObject({
      quantity: 3,
      adjectiveId: 'rosso',
      term: 'apples',
    });
    expect(resolveExactOrBest('three red apples', catalog)?.wordId).toBe('mela');

    expect(parseQuantityAndQuery('broken umbrella')).toMatchObject({
      adjectiveId: 'rotto',
      term: 'umbrella',
    });
    expect(resolveExactOrBest('broken umbrella', catalog)?.wordId).toBe('ombrello');

    expect(parseQuantityAndQuery('cold ice cream')).toMatchObject({
      adjectiveId: 'freddo',
      term: 'ice cream',
    });
    expect(resolveExactOrBest('cold ice cream', catalog)?.wordId).toBe('gelato');

    // Critical check: "ice cream" must NOT be split by "freddo"
    expect(parseQuantityAndQuery('ice cream')).toMatchObject({
      hasExplicitAdj: false,
      term: 'ice cream',
    });
    expect(resolveExactOrBest('ice cream', catalog)?.wordId).toBe('gelato');

    expect(parseQuantityAndQuery('brand new car')).toMatchObject({
      adjectiveId: 'nuovo',
      term: 'car',
    });
    expect(resolveExactOrBest('brand new car', catalog)?.wordId).toBe('macchina');

    expect(parseQuantityAndQuery('brokn chair')).toMatchObject({
      adjectiveId: 'rotto',
      term: 'chair',
    });
    expect(resolveExactOrBest('brokn chair', catalog)?.wordId).toBe('sedia');
  });

  test('matches synonyms and strips leading articles', () => {
    const sofa = getSuggestions('sofa', catalog);
    expect(sofa[0]?.wordId).toBe('divano');
    expect(sofa[0]?.matchedTerm).toBe('sofa');

    const bunny = getSuggestions('bunny', catalog);
    expect(bunny[0]?.wordId).toBe('coniglio');

    const ufo = getSuggestions('ufo', catalog);
    expect(ufo[0]?.wordId).toBe('astronave');

    const articleStripped = resolveExactOrBest('an umbrella', catalog);
    expect(articleStripped?.wordId).toBe('ombrello');
  });

  test('forgives minor mobile typos', () => {
    expect(resolveExactOrBest('umbrlela', catalog)?.wordId).toBe('ombrello');
    expect(resolveExactOrBest('pengiun', catalog)?.wordId).toBe('pinguino');
  });
});

describe('scheduler, stages & shift stars', () => {
  test('scales concurrent customer capacity from 1 to 3 ("Ora di Punta")', () => {
    expect(getMaxConcurrentCustomers(1, 0)).toBe(1);
    expect(getMaxConcurrentCustomers(1, 2)).toBe(2);
    expect(getMaxConcurrentCustomers(1, 5)).toBe(3);
    expect(getMaxConcurrentCustomers(2, 0)).toBe(2);
    expect(getMaxConcurrentCustomers(2, 3)).toBe(3);
    expect(getMaxConcurrentCustomers(3, 1)).toBe(3);
  });

  test('computes shift stars accurately', () => {
    expect(computeShiftStars(8, 8, 0)).toBe(3);
    expect(computeShiftStars(8, 10, 2)).toBe(2);
    expect(computeShiftStars(5, 10, 5)).toBe(1);
  });

  test('generates Stage 2 plurals and Stage 3 adjective orders', () => {
    const stage2Queue = generateMarketDayQueue({
      catalog,
      progressMap: {},
      counterWordIds: DAY_1_STARTER_IDS,
      dayNumber: 4,
      stage: 2,
      customerCount: 9,
      mattoDailyWordId: 'pinguino',
      mattoDailyAlreadyClaimed: true,
    });
    expect(stage2Queue.some((o) => o.quantity === 2)).toBe(true);
    expect(stage2Queue.some((o) => o.quantity === 3)).toBe(true);
    expect(stage2Queue.some((o) => o.quantity === 4)).toBe(true);

    const stage3Queue = generateMarketDayQueue({
      catalog,
      progressMap: {},
      counterWordIds: DAY_1_STARTER_IDS,
      dayNumber: 6,
      stage: 3,
      customerCount: 10,
      mattoDailyWordId: 'pinguino',
      mattoDailyAlreadyClaimed: true,
    });
    expect(stage3Queue.some((o) => Boolean(o.adjectiveId))).toBe(true);
    expect(stage3Queue.some((o) => o.quantity > 1)).toBe(true);
  });

  test('grants extra beginner patience for Level 0 and Shift 1', () => {
    const matto = pickMattoWordOfTheDay(catalog, new Date('2026-12-05'));
    const queue = generateMarketDayQueue({
      catalog,
      progressMap: {},
      counterWordIds: DAY_1_STARTER_IDS,
      dayNumber: 1,
      mattoDailyWordId: matto.id,
      mattoDailyAlreadyClaimed: false,
    });
    expect(queue.length).toBe(8);
    expect(DAY_1_STARTER_IDS).toContain(queue[0].wordId);

    const lv0Order = { ...queue[0], levelAtArrival: 0 as const, isMattoDaily: false };
    const lv2Order = { ...queue[0], levelAtArrival: 2 as const, isMattoDaily: false };
    expect(computeInitialPatienceMs(lv0Order, true, 1)).toBeGreaterThan(
      computeInitialPatienceMs(lv2Order, true, 1),
    );
    expect(computeInitialPatienceMs(lv0Order, true, 1)).toBeGreaterThan(
      computeInitialPatienceMs(lv0Order, true, 2),
    );
  });

  test('caps new words at max 2 per shift on Shift 2+ and flags Level 3 VIP audio-only', () => {
    const progressMap: Record<string, WordProgress> = {};
    for (const id of ['pizza', 'mela', 'gatto', 'caffe', 'ombrello', 'chiave']) {
      progressMap[id] = {
        ...createInitialProgress(id),
        level: id === 'pizza' ? 3 : 1,
      };
    }

    const queue = generateMarketDayQueue({
      catalog,
      progressMap,
      counterWordIds: ['pizza', 'mela', 'gatto', 'ombrello'],
      dayNumber: 2,
      mattoDailyWordId: 'pinguino',
      mattoDailyAlreadyClaimed: false,
    });

    const unseenInQueue = new Set(
      queue.map((q) => q.wordId).filter((id) => !progressMap[id]),
    );
    expect(unseenInQueue.size).toBeLessThanOrEqual(2);

    const pizzaOrder = queue.find((q) => q.wordId === 'pizza');
    if (pizzaOrder) {
      expect(pizzaOrder.isVipAudioOnly).toBe(true);
      expect(pizzaOrder.appearance.eyewear).toBe('vip-shades');
    }
  });

  test('Leitner transitions advance on clean streak and step back gently on hints', () => {
    let prog = createInitialProgress('mela');
    ({ next: prog } = computeProgressUpdate(prog, 'mela', {
      correctFirstTry: true,
      peekedPicture: false,
      usedBubbleHint: false,
    }));
    expect(prog.level).toBe(0);
    ({ next: prog } = computeProgressUpdate(prog, 'mela', {
      correctFirstTry: true,
      peekedPicture: false,
      usedBubbleHint: false,
    }));
    expect(prog.level).toBe(1);

    ({ next: prog } = computeProgressUpdate(prog, 'mela', {
      correctFirstTry: true,
      peekedPicture: true,
      usedBubbleHint: false,
    }));
    expect(prog.level).toBe(1);
    expect(prog.cleanStreak).toBe(0);

    const lv2: WordProgress = { ...prog, level: 2, cleanStreak: 1 };
    const { next: steppedBack } = computeProgressUpdate(lv2, 'mela', {
      correctFirstTry: true,
      peekedPicture: true,
      usedBubbleHint: true,
    });
    expect(steppedBack.level).toBe(1);
  });

  test('normalizeEnglish strips punctuation and articles', () => {
    expect(normalizeEnglish(' The  Coffee-Cup ')).toBe('coffee cup');
  });
});

describe('multi-customer store triage, Stage 2/3 & typing grace', () => {
  const mkOrder = (
    id: string,
    wordId: string,
    level: 0 | 1 | 2 | 3 = 0,
    quantity: OrderQuantity = 1,
    adjectiveId?: string,
  ) => ({
    orderId: id,
    wordId,
    quantity,
    adjectiveId,
    levelAtArrival: level,
    isVipAudioOnly: level === 3 && quantity === 1 && !adjectiveId,
    isMattoDaily: false,
    appearance: {
      skin: '#EAC09E',
      hairStyle: 0,
      hairColor: '#2A1B14',
      outfitStyle: 0,
      outfitColor: '#C45D3E',
      hatStyle: 0,
      facialHair: 'none' as const,
      eyewear: 'none' as const,
      voiceGender: 'f' as const,
    },
  });

  test('pauses Level 0 patience while typing and slows Level 1+', () => {
    useGameStore.setState({
      stallOpened: true,
      isPlayingShift: true,
      activeView: 'map',
      activeShiftNumber: 2,
      modalPaused: false,
      daySummary: null,
      registerOpen: true,
      combo: 2,
      servedCountToday: 2,
      walkedOffCountToday: 0,
      pendingQueue: [],
      focusedOrderId: 'ord-a',
      activeCustomers: [
        {
          order: mkOrder('ord-a', 'pizza', 0),
          lane: 1,
          patienceMs: 10000,
          maxPatienceMs: 10000,
          deliveredQty: 0,
          status: 'waiting',
          peekedPicture: false,
          revealedVipText: false,
          usedBubbleHint: false,
          wrongAttempts: 0,
          reactionMessage: null,
          reactionSubtext: null,
          lastCoinDelta: null,
        },
        {
          order: mkOrder('ord-b', 'gatto', 2),
          lane: 0,
          patienceMs: 10000,
          maxPatienceMs: 10000,
          deliveredQty: 0,
          status: 'waiting',
          peekedPicture: false,
          revealedVipText: false,
          usedBubbleHint: false,
          wrongAttempts: 0,
          reactionMessage: null,
          reactionSubtext: null,
          lastCoinDelta: null,
        },
      ],
    });

    useGameStore.getState().tickTimers(250);
    const after = useGameStore.getState().activeCustomers;
    expect(after[0].patienceMs).toBe(10000);
    expect(after[1].patienceMs).toBe(10000 - 250 * 0.16);
  });

  test('supports tap-to-duplicate, multi-conjure, one-by-one plural delivery & Stage 3 brush modifiers', () => {
    useGameStore.setState({
      stallOpened: true,
      isPlayingShift: true,
      activeView: 'map',
      activeShiftNumber: 6,
      modalPaused: false,
      daySummary: null,
      registerOpen: false,
      selectedBrushAdjectiveId: 'rosso',
      combo: 0,
      servedCountToday: 0,
      walkedOffCountToday: 0,
      totalOrdersToday: 2,
      pendingQueue: [],
      focusedOrderId: 'ord-pl',
      counterItems: [
        {
          slotId: 'slot-fragola-1',
          wordId: 'fragola',
          variantIndex: 0,
          addedAt: 1,
          lastUsedAt: 1,
          isNewConjure: false,
        },
        {
          slotId: 'slot-macchina',
          wordId: 'macchina',
          variantIndex: 0,
          addedAt: 1,
          lastUsedAt: 1,
          isNewConjure: false,
        },
        {
          slotId: 'slot-gatto',
          wordId: 'gatto',
          variantIndex: 0,
          addedAt: 2,
          lastUsedAt: 2,
          isNewConjure: false,
        },
        {
          slotId: 'slot-cane',
          wordId: 'cane',
          variantIndex: 0,
          addedAt: 3,
          lastUsedAt: 3,
          isNewConjure: false,
        },
        {
          slotId: 'slot-pane',
          wordId: 'pane',
          variantIndex: 0,
          addedAt: 4,
          lastUsedAt: 4,
          isNewConjure: false,
        },
        {
          slotId: 'slot-pizza',
          wordId: 'pizza',
          variantIndex: 0,
          addedAt: 5,
          lastUsedAt: 5,
          isNewConjure: false,
        },
      ],
      activeCustomers: [
        {
          order: mkOrder('ord-pl', 'fragola', 0, 3),
          lane: 1,
          patienceMs: 15000,
          maxPatienceMs: 15000,
          deliveredQty: 0,
          status: 'waiting',
          peekedPicture: false,
          revealedVipText: false,
          usedBubbleHint: false,
          wrongAttempts: 0,
          reactionMessage: null,
          reactionSubtext: null,
          lastCoinDelta: null,
        },
        {
          order: mkOrder('ord-adj', 'macchina', 0, 1, 'rosso'),
          lane: 0,
          patienceMs: 15000,
          maxPatienceMs: 15000,
          deliveredQty: 0,
          status: 'waiting',
          peekedPicture: false,
          revealedVipText: false,
          usedBubbleHint: false,
          wrongAttempts: 0,
          reactionMessage: null,
          reactionSubtext: null,
          lastCoinDelta: null,
        },
      ],
    });

    // Tapping counter slip with brush armed paints macchina rosso (does not duplicate)
    useGameStore.getState().tapCounterItem('slot-macchina');
    expect(
      useGameStore.getState().counterItems.find((c) => c.slotId === 'slot-macchina')
        ?.adjectiveId,
    ).toBe('rosso');
    expect(useGameStore.getState().selectedBrushAdjectiveId).toBeNull();

    // Deliver painted red car directly to ord-adj
    useGameStore.getState().deliverItem('slot-macchina', 'ord-adj');
    expect(
      useGameStore.getState().activeCustomers.find((c) => c.order.orderId === 'ord-adj')
        ?.status,
    ).toBe('served');

    // Tapping fragola slip without brush duplicates it (evicting an unneeded slip at 6 slots), up to 4 max
    useGameStore.getState().tapCounterItem('slot-fragola-1');
    expect(
      useGameStore.getState().counterItems.filter((c) => c.wordId === 'fragola').length,
    ).toBe(2);
    expect(useGameStore.getState().counterItems.length).toBe(6);

    // Conjuring 3 strawberries guarantees 3 separate fragola slips on the counter
    useGameStore.getState().conjureWord('fragola', 3);
    const fragSlots = useGameStore
      .getState()
      .counterItems.filter((c) => c.wordId === 'fragola');
    expect(fragSlots.length).toBe(3);

    // Also test max 4 duplicate cap
    useGameStore.getState().tapCounterItem('slot-fragola-1');
    useGameStore.getState().tapCounterItem('slot-fragola-1');
    expect(
      useGameStore.getState().counterItems.filter((c) => c.wordId === 'fragola').length,
    ).toBe(4);

    // One-by-one delivery: 0/3 -> 1/3 -> 2/3 -> 3/3 consumes duplicates and keeps last copy
    const initialFragIds = useGameStore
      .getState()
      .counterItems.filter((c) => c.wordId === 'fragola')
      .map((c) => c.slotId);
    useGameStore.getState().deliverItem(initialFragIds[0], 'ord-pl');
    expect(
      useGameStore.getState().activeCustomers.find((c) => c.order.orderId === 'ord-pl')
        ?.deliveredQty,
    ).toBe(1);
    expect(
      useGameStore.getState().counterItems.filter((c) => c.wordId === 'fragola').length,
    ).toBe(3);

    useGameStore.getState().deliverItem(initialFragIds[1], 'ord-pl');
    expect(
      useGameStore.getState().activeCustomers.find((c) => c.order.orderId === 'ord-pl')
        ?.deliveredQty,
    ).toBe(2);

    useGameStore.getState().deliverItem(initialFragIds[2], 'ord-pl');
    expect(
      useGameStore.getState().activeCustomers.find((c) => c.order.orderId === 'ord-pl')
        ?.status,
    ).toBe('served');
  });

  test('allows delivering directly to a non-focused customer and handles walk-offs', () => {
    useGameStore.setState({
      stallOpened: true,
      isPlayingShift: true,
      activeView: 'map',
      activeShiftNumber: 2,
      modalPaused: false,
      daySummary: null,
      registerOpen: false,
      selectedBrushAdjectiveId: null,
      combo: 3,
      servedCountToday: 0,
      walkedOffCountToday: 0,
      totalOrdersToday: 2,
      pendingQueue: [],
      focusedOrderId: 'ord-1',
      counterItems: [
        {
          slotId: 'slot-gatto',
          wordId: 'gatto',
          variantIndex: 0,
          addedAt: 1,
          lastUsedAt: 1,
          isNewConjure: false,
        },
      ],
      activeCustomers: [
        {
          order: mkOrder('ord-1', 'pizza', 1),
          lane: 1,
          patienceMs: 100,
          maxPatienceMs: 10000,
          deliveredQty: 0,
          status: 'waiting',
          peekedPicture: false,
          revealedVipText: false,
          usedBubbleHint: false,
          wrongAttempts: 0,
          reactionMessage: null,
          reactionSubtext: null,
          lastCoinDelta: null,
        },
        {
          order: mkOrder('ord-2', 'gatto', 1),
          lane: 0,
          patienceMs: 8000,
          maxPatienceMs: 10000,
          deliveredQty: 0,
          status: 'waiting',
          peekedPicture: false,
          revealedVipText: false,
          usedBubbleHint: false,
          wrongAttempts: 0,
          reactionMessage: null,
          reactionSubtext: null,
          lastCoinDelta: null,
        },
      ],
    });

    useGameStore.getState().deliverItem('slot-gatto', 'ord-2');
    let st = useGameStore.getState();
    const ord2 = st.activeCustomers.find((c) => c.order.orderId === 'ord-2');
    expect(ord2?.status).toBe('served');
    expect(st.combo).toBe(4);
    expect(st.servedCountToday).toBe(1);

    useGameStore.getState().tickTimers(200);
    st = useGameStore.getState();
    const ord1 = st.activeCustomers.find((c) => c.order.orderId === 'ord-1');
    expect(ord1?.status).toBe('walked-off');
    expect(ord1?.reactionMessage).toBe('Pazienza, torno dopo!');
    expect(st.combo).toBe(0);
    expect(st.walkedOffCountToday).toBe(1);
  });

  test('conjures slips with adjectives applied, enforces plural adjective agreements, and persists adj:* progress', () => {
    useGameStore.setState({
      stallOpened: true,
      isPlayingShift: true,
      activeView: 'map',
      activeShiftNumber: 7,
      modalPaused: false,
      daySummary: null,
      registerOpen: true,
      selectedBrushAdjectiveId: null,
      progressMap: {},
      combo: 0,
      servedCountToday: 0,
      walkedOffCountToday: 0,
      totalOrdersToday: 2,
      pendingQueue: [],
      focusedOrderId: 'ord-3a',
      counterItems: [
        {
          slotId: 'slot-plain-mela',
          wordId: 'mela',
          variantIndex: 0,
          addedAt: 1,
          lastUsedAt: 1,
          isNewConjure: false,
        },
        {
          slotId: 'slot-plain-caffe',
          wordId: 'caffe',
          variantIndex: 0,
          addedAt: 2,
          lastUsedAt: 2,
          isNewConjure: false,
        },
      ],
      activeCustomers: [
        {
          order: {
            ...mkOrder('ord-3a', 'mela', 0, 1, 'rosso'),
            adjectiveLevelAtArrival: 0,
          },
          lane: 1,
          patienceMs: 20000,
          maxPatienceMs: 20000,
          deliveredQty: 0,
          status: 'waiting',
          peekedPicture: false,
          revealedVipText: false,
          usedBubbleHint: false,
          wrongAttempts: 0,
          reactionMessage: null,
          reactionSubtext: null,
          lastCoinDelta: null,
        },
        {
          order: {
            ...mkOrder('ord-3b', 'caffe', 1, 2, 'caldo'),
            adjectiveLevelAtArrival: 0,
          },
          lane: 0,
          patienceMs: 20000,
          maxPatienceMs: 20000,
          deliveredQty: 0,
          status: 'waiting',
          peekedPicture: false,
          revealedVipText: false,
          usedBubbleHint: false,
          wrongAttempts: 0,
          reactionMessage: null,
          reactionSubtext: null,
          lastCoinDelta: null,
        },
      ],
    });

    // Conjuring "red apple" applies rosso modifier immediately onto mela slip
    useGameStore.getState().conjureWord('mela', 1, 'rosso');
    const redApple = useGameStore
      .getState()
      .counterItems.find((c) => c.wordId === 'mela');
    expect(redApple?.adjectiveId).toBe('rosso');

    // Deliver red apple -> persists BOTH mela and adj:rosso in progressMap
    useGameStore.getState().deliverItem(redApple!.slotId, 'ord-3a');
    const afterApple = useGameStore.getState();
    expect(afterApple.progressMap['mela']?.timesCorrect).toBe(1);
    expect(afterApple.progressMap[adjProgressKey('rosso')]?.timesCorrect).toBe(1);

    // Wrong modifier on plural coffee order ("Due caffè caldi!") uses plural prefix "Li vorrei caldi!"
    useGameStore.getState().deliverItem('slot-plain-caffe', 'ord-3b');
    const wrongCaffe = useGameStore
      .getState()
      .activeCustomers.find((c) => c.order.orderId === 'ord-3b');
    expect(wrongCaffe?.status).toBe('wrong');
    expect(wrongCaffe?.reactionMessage).toBe('Li vorrei caldi!');

    // Conjure "2 hot coffees" -> spawns 2 caffe slips both marked caldo
    useGameStore.getState().conjureWord('caffe', 2, 'caldo');
    const hotCaffes = useGameStore
      .getState()
      .counterItems.filter((c) => c.wordId === 'caffe');
    expect(hotCaffes.length).toBe(2);
    expect(hotCaffes.every((c) => c.adjectiveId === 'caldo')).toBe(true);

    // Deliver 1/2 then 2/2 -> serves order and persists adj:caldo
    useGameStore.getState().deliverItem(hotCaffes[0].slotId, 'ord-3b');
    expect(
      useGameStore
        .getState()
        .activeCustomers.find((c) => c.order.orderId === 'ord-3b')?.deliveredQty,
    ).toBe(1);
    useGameStore.getState().deliverItem(hotCaffes[1].slotId, 'ord-3b');
    const finalState = useGameStore.getState();
    expect(
      finalState.activeCustomers.find((c) => c.order.orderId === 'ord-3b')?.status,
    ).toBe('served');
    expect(finalState.progressMap[adjProgressKey('caldo')]?.timesCorrect).toBe(1);
  });

  test('separates full-screen Play Mode from 3-tab Hub and equips wood countertop finishes', async () => {
    useGameStore.setState({
      stallOpened: false,
      isPlayingShift: false,
      activeView: 'map',
      previousHubView: 'map',
      profile: {
        ...DEFAULT_PROFILE,
        coins: 200,
      },
      counterItems: [
        {
          slotId: 'slot-hub-pizza',
          wordId: 'pizza',
          variantIndex: 0,
          addedAt: 1,
          lastUsedAt: 1,
          isNewConjure: false,
        },
      ],
    });

    // Opening stall enters Map Hub (never auto-starts customer timer)
    useGameStore.getState().openStall();
    let st = useGameStore.getState();
    expect(st.stallOpened).toBe(true);
    expect(st.isPlayingShift).toBe(false);
    expect(st.activeView).toBe('map');

    // Buying & equipping Carrara Marble countertop finish persists cleanly
    await useGameStore.getState().buyOrEquipUpgrade('wood-marble');
    st = useGameStore.getState();
    expect(st.profile.equippedWood).toBe('wood-marble');
    expect(st.profile.unlockedUpgrades).toContain('wood-marble');
    expect(st.profile.coins).toBe(40);

    // Launching Shift 2 enters full-screen Play Mode and ticks customer timers
    useGameStore.getState().startShift(2);
    st = useGameStore.getState();
    expect(st.isPlayingShift).toBe(true);
    expect(st.activeShiftNumber).toBe(2);
    expect(st.activeCustomers.length).toBeGreaterThanOrEqual(1);
    const startPatience = st.activeCustomers[0].patienceMs;

    useGameStore.getState().tickTimers(200);
    expect(useGameStore.getState().activeCustomers[0].patienceMs).toBeLessThan(
      startPatience,
    );

    // Exiting Play Mode returns cleanly to Map Hub and halts timer drain
    useGameStore.getState().exitShiftToMap();
    st = useGameStore.getState();
    expect(st.isPlayingShift).toBe(false);
    expect(st.activeView).toBe('map');
    expect(st.activeCustomers.length).toBe(0);
    useGameStore.getState().tickTimers(200);
    expect(useGameStore.getState().isPlayingShift).toBe(false);
  });
});
