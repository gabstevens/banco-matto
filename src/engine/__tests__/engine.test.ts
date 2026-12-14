import { describe, expect, test } from 'bun:test';
import catalogJson from '../../data/catalog.json';
import wordDetailsJson from '../../data/wordDetails.json';
import {
  CATALOG,
  CATALOG_BY_ID,
  getWordDetail,
  INFINITIVE_CATALOG,
  isQuantityAllowed,
} from '../../data/vocab';
import { CAST_MEMBERS } from '../../data/cast';
import { buildWordRequestSrc } from '../audio';
import {
  ADJECTIVES,
  adjProgressKey,
  formatAdjectiveWrongPrefix,
  formatOrderFullItalian,
  formatOrderShortItalian,
  formatPrepSlotBilingual,
  formatQuantityWrongReaction,
  formatStampTooltip,
  formatUnwantedAdjectiveReaction,
  getOrderAudioClipId,
  inflectAdjective,
  pluralizeEnglish,
  QUANTITY_STAMPS,
} from '../../data/adjectives';
import { computeShiftAdjectives, getPrepSlotCapacity } from '../../data/shifts';
import { ECONOMY_CONFIG } from '../../data/economyConfig';
import { formatWrongReaction, withDefinite, withIndefinite } from '../italian';
import {
  filterRegisterWords,
  getAvailableRegisterCategories,
  getRegisterDisplayWords,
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
  generateCampaignShiftQueue,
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
  test('contains 78 nouns + 8 infinitives each with >=3 AutoDraw SVG variants and per-variant viewBoxes', () => {
    expect(catalog.length).toBe(78);
    expect(INFINITIVE_CATALOG.length).toBe(8);
    expect(CATALOG.length).toBe(86);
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

  test('provides complete A0/A1 bilingual dictionary entries for all 78 nouns, 8 infinitives, and 42 adjectives', () => {
    expect(Object.keys(wordDetails).length).toBe(90);
    for (const w of catalog) {
      const d = getWordDetail(w.id);
      expect(d).toBeDefined();
      expect(d!.kind).toBe('word');
      expect(d!.phoneticGuide.length).toBeGreaterThan(1);
      expect(d!.enDefinition.length).toBeGreaterThan(5);
      expect(d!.itDefinition.length).toBeGreaterThan(5);
      expect(d!.exampleSentences.length).toBeGreaterThanOrEqual(1);
      expect(d!.memoryHook.length).toBeGreaterThan(5);
      if (wordDetails[w.id]) {
        expect(d!.exampleSentences[0].audioClip).toBe(`/audio/examples/${w.id}_ex0.mp3`);
        expect(d!.photos.length).toBeGreaterThanOrEqual(1);
      }
    }
    for (const inf of INFINITIVE_CATALOG) {
      const d = getWordDetail(inf.id);
      expect(d).toBeDefined();
      expect(d!.kind).toBe('infinitive');
      expect(d!.phoneticGuide.length).toBeGreaterThan(1);
      expect(d!.exampleSentences.length).toBeGreaterThanOrEqual(1);
      expect(d!.memoryHook.length).toBeGreaterThan(5);
    }
    for (const adj of ADJECTIVES) {
      const key = adjProgressKey(adj.id);
      const d = getWordDetail(key);
      expect(d).toBeDefined();
      expect(d!.kind).toBe('adjective');
      expect(d!.phoneticGuide.length).toBeGreaterThan(1);
      expect(d!.enDefinition.length).toBeGreaterThan(5);
      expect(d!.itDefinition.length).toBeGreaterThan(5);
      expect(d!.exampleSentences.length).toBeGreaterThanOrEqual(1);
      expect(d!.memoryHook.length).toBeGreaterThan(5);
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

    expect(ADJECTIVES.length).toBe(42);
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
    expect(getOrderAudioClipId('fragola', 5)).toBe('fragola_pl5');

    expect(QUANTITY_STAMPS.map((q) => q.it)).toEqual([
      'due',
      'tre',
      'quattro',
      'cinque',
      'sei',
      'sette',
      'otto',
    ]);
    expect(pluralizeEnglish('apple')).toBe('apples');
    expect(pluralizeEnglish('strawberry')).toBe('strawberries');
    expect(pluralizeEnglish('sandwich')).toBe('sandwiches');
    expect(pluralizeEnglish('potato')).toBe('potatoes');
    expect(pluralizeEnglish('glasses')).toBe('glasses');

    expect(formatPrepSlotBilingual(byId['mela'], 1, 'rosso').combined).toBe(
      'la mela rossa • red apple',
    );
    expect(formatPrepSlotBilingual(byId['mela'], 2, 'rosso').combined).toBe(
      'due mele rosse • 2 red apples',
    );
    expect(formatPrepSlotBilingual(byId['ombrello'], 1).combined).toBe(
      "l'ombrello • umbrella",
    );
    expect(formatQuantityWrongReaction(1, 'f')).toBe('Ne vorrei solo una!');
    expect(formatQuantityWrongReaction(5, 'm')).toBe('Ne vorrei cinque!');
    expect(formatUnwantedAdjectiveReaction('f', false)).toBe('La vorrei normale!');
    expect(formatStampTooltip({ kind: 'quantity', quantity: 4 })).toBe('quattro • four');
    expect(formatStampTooltip({ kind: 'adjective', adjectiveId: 'rosso' })).toBe(
      'rosso / rossa • red',
    );
    expect(formatStampTooltip({ kind: 'adjective', adjectiveId: 'grande' })).toBe(
      'grande • big',
    );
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

  test('supports quantity 5 and live English register filtering without Italian spoilers', () => {
    expect(parseQuantityAndQuery('5 apples')).toMatchObject({
      quantity: 5,
      hasExplicitQty: true,
      term: 'apples',
    });
    expect(parseQuantityAndQuery('five books')).toMatchObject({
      quantity: 5,
      hasExplicitQty: true,
      term: 'books',
    });

    const all = filterRegisterWords('', catalog);
    expect(all.length).toBe(catalog.length);
    const appleFiltered = filterRegisterWords('apple', catalog);
    expect(appleFiltered[0]?.id).toBe('mela');
    const bunnyFiltered = filterRegisterWords('bunny', catalog);
    expect(bunnyFiltered[0]?.id).toBe('coniglio');
  });

  test('defaults Magic Register to unlocked words with category pills, while searching full catalog', () => {
    expect(getAvailableRegisterCategories(catalog, {})).toEqual([]);
    expect(
      getRegisterDisplayWords({
        query: '',
        category: 'all',
        catalog,
        progressMap: {},
      }),
    ).toEqual({ mode: 'unlocked', words: [] });

    // Non-empty search still discovers still-locked words across the full catalog
    const searchWhenEmpty = getRegisterDisplayWords({
      query: 'umbrella',
      category: 'all',
      catalog,
      progressMap: {},
    });
    expect(searchWhenEmpty.mode).toBe('search');
    expect(searchWhenEmpty.words[0]?.id).toBe('ombrello');

    const progressMap: Record<string, WordProgress> = {
      mela: createInitialProgress('mela'),
      pizza: createInitialProgress('pizza'),
      gatto: createInitialProgress('gatto'),
    };
    const cats = getAvailableRegisterCategories(catalog, progressMap);
    expect(cats).toEqual([
      { id: 'all', label: 'All', count: 3 },
      { id: 'food', label: 'Food', count: 2 },
      { id: 'animal', label: 'Animals', count: 1 },
    ]);

    const unlockedAll = getRegisterDisplayWords({
      query: '',
      category: 'all',
      catalog,
      progressMap,
    });
    expect(unlockedAll.mode).toBe('unlocked');
    expect(unlockedAll.words.map((w) => w.id)).toEqual(['mela', 'gatto', 'pizza']);

    const unlockedFood = getRegisterDisplayWords({
      query: '',
      category: 'food',
      catalog,
      progressMap,
    });
    expect(unlockedFood.words.map((w) => w.id)).toEqual(['mela', 'pizza']);
  });
});

describe('scheduler, stages & shift stars', () => {
  test('scales concurrent customer capacity across Ch. 1 campaign ramp to 3 ("Ora di Punta")', () => {
    expect(getMaxConcurrentCustomers(1, 0)).toBe(1);
    expect(getMaxConcurrentCustomers(4, 2)).toBe(1);
    expect(getMaxConcurrentCustomers(5, 0)).toBe(1);
    expect(getMaxConcurrentCustomers(5, 2)).toBe(2);
    expect(getMaxConcurrentCustomers(6, 0)).toBe(2);
    expect(getMaxConcurrentCustomers(6, 2)).toBe(3);
    expect(getMaxConcurrentCustomers(9, 0)).toBe(1);
    expect(getMaxConcurrentCustomers(9, 2)).toBe(2);
    expect(getMaxConcurrentCustomers(9, 3)).toBe(3);
  });

  test('computes shift stars accurately', () => {
    expect(computeShiftStars(8, 8, 0)).toBe(3);
    expect(computeShiftStars(8, 10, 2)).toBe(2);
    expect(computeShiftStars(5, 10, 5)).toBe(1);
  });

  test('generates quantity plurals (including x4) and adjective orders across unlocked shifts', () => {
    // Shift 2.2 (globalIndex 14) unlocks quantity x4
    const qtyShiftRes = generateCampaignShiftQueue({
      shiftNumber: 14,
      catalog: CATALOG,
      progressMap: {},
      mattoDailyWordId: 'pinguino',
      mattoDailyAlreadyClaimed: true,
    });
    expect(qtyShiftRes.unlockedQuantities).toEqual([2, 3, 4, 5]);
    expect(qtyShiftRes.orders.some((o) => o.quantity >= 4)).toBe(true);

    // Shift 1.9 (globalIndex 9) has x2-x3 quantities and 6 unlocked adjectives
    const adjShiftRes = generateCampaignShiftQueue({
      shiftNumber: 9,
      catalog: CATALOG,
      progressMap: {},
      mattoDailyWordId: 'pinguino',
      mattoDailyAlreadyClaimed: true,
    });
    expect(adjShiftRes.orders.some((o) => Boolean(o.adjectiveId))).toBe(true);
    expect(adjShiftRes.orders.some((o) => o.quantity > 1)).toBe(true);
  });

  test('grants extra beginner patience for Level 0 and Shift 1.1', () => {
    const matto = pickMattoWordOfTheDay(catalog, new Date('2026-12-05'));
    const queue = generateMarketDayQueue({
      catalog,
      progressMap: {},
      counterWordIds: DAY_1_STARTER_IDS,
      dayNumber: 1,
      mattoDailyWordId: matto.id,
      mattoDailyAlreadyClaimed: false,
    });
    expect(queue.length).toBe(12);
    expect(DAY_1_STARTER_IDS).toContain(queue[0].wordId);

    const lv0Order = { ...queue[0], levelAtArrival: 0 as const, isMattoDaily: false };
    const lv2Order = { ...queue[0], levelAtArrival: 2 as const, isMattoDaily: false };
    expect(computeInitialPatienceMs(lv0Order, true, 1)).toBeGreaterThan(
      computeInitialPatienceMs(lv2Order, true, 1),
    );
    expect(computeInitialPatienceMs(lv0Order, true, 1)).toBeGreaterThan(
      computeInitialPatienceMs(lv0Order, true, 3),
    );
  });

  test('introduces <= 2 new words on Shift 1.3 and enables Level 3 Audio VIPs at Shift 1.10+', () => {
    const progressMap: Record<string, WordProgress> = {};
    for (const id of [
      'caffe',
      'pane',
      'acqua',
      'mela',
      'latte',
      'pizza',
      'tazza',
      'tavolo',
      'sedia',
      'libro',
      'chiave',
      'ombrello',
      'vino',
      'torta',
      'gelato',
      'panino',
    ]) {
      progressMap[id] = {
        ...createInitialProgress(id),
        level: 3,
      };
    }
    for (const adj of ['rosso', 'grande', 'caldo', 'freddo', 'piccolo', 'verde']) {
      progressMap[adjProgressKey(adj)] = {
        ...createInitialProgress(adjProgressKey(adj)),
        level: 3,
      };
    }

    // Shift 1.2 has audio VIPs off
    const shift2 = generateCampaignShiftQueue({
      shiftNumber: 2,
      catalog,
      progressMap,
      mattoDailyWordId: 'pinguino',
      mattoDailyAlreadyClaimed: true,
    });
    expect(shift2.newlyUnlockedWordIds.length).toBe(2);
    expect(shift2.orders.every((o) => !o.isVipAudioOnly)).toBe(true);

    // Shift 1.10 (globalIndex 10) enables Audio VIPs across all-mastered words
    let foundVip = false;
    for (let attempt = 0; attempt < 5 && !foundVip; attempt++) {
      const shift10 = generateCampaignShiftQueue({
        shiftNumber: 10,
        catalog,
        progressMap,
        mattoDailyWordId: 'pinguino',
        mattoDailyAlreadyClaimed: true,
      });
      const vips = shift10.orders.filter((o) => o.isVipAudioOnly);
      if (vips.length > 0) {
        foundVip = true;
        for (const vip of vips) {
          expect(vip.appearance.eyewear).toBe('vip-shades');
        }
      }
    }
    expect(foundVip).toBe(true);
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

  test('scales prep slot capacity and guarantees shift adjective coverage (4-6 stamps)', () => {
    expect(getPrepSlotCapacity(1)).toBe(1);
    expect(getPrepSlotCapacity(2)).toBe(1);
    expect(getPrepSlotCapacity(3)).toBe(2);
    expect(getPrepSlotCapacity(8)).toBe(2);

    const adjs = computeShiftAdjectives(
      [
        {
          orderId: 'o1',
          wordId: 'mela',
          quantity: 1,
          adjectiveId: 'sporco',
          levelAtArrival: 0,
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
            voiceGender: 'f',
          },
        },
      ],
      6,
    );
    expect(adjs.length).toBeGreaterThanOrEqual(4);
    expect(adjs.length).toBeLessThanOrEqual(6);
    expect(adjs).toContain('sporco');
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
      shiftMode: 'customers',
      pendingComicBeatId: null,
      pendingPostComicAction: null,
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

  test('scales prep slots (1 in Shifts 1-2, 2 from Shift 3+), auto-routes conjures & enforces lockout', () => {
    useGameStore.getState().startShift(1, { skipComic: true });
    let st = useGameStore.getState();
    expect(st.prepSlots).toEqual([null]);
    // Right Adjective Drawer is locked on Shift 1.1 (unlocks on Shift 1.3)
    expect(st.shiftAdjectiveIds).toEqual([]);

    // First conjure auto-routes into Slot 1 (index 0)
    expect(useGameStore.getState().conjureWord('pizza')).toBe(true);
    st = useGameStore.getState();
    expect(st.prepSlots[0]?.wordId).toBe('pizza');
    expect(st.prepSlots[0]?.slotIndex).toBe(0);
    expect(st.prepSlots[0]?.isBoxed).toBe(false);
    expect(st.registerOpen).toBe(false);

    // Full-counter lockout on 1-slot tutorial shift
    useGameStore.getState().setRegisterOpen(true);
    expect(useGameStore.getState().conjureWord('mela')).toBe(false);
    st = useGameStore.getState();
    expect(st.prepSlots.length).toBe(1);
    expect(st.prepSlots[0]?.wordId).toBe('pizza');
    expect(st.liveAnnouncement).toContain('Counter full!');
    expect(st.registerOpen).toBe(true);

    // Shift 1.3 unlocks 2 prep slots + Right Adjective Drawer
    useGameStore.getState().startShift(3, { skipComic: true });
    st = useGameStore.getState();
    expect(st.prepSlots).toEqual([null, null]);
    expect(st.shiftAdjectiveIds).toContain('rosso');
    expect(st.shiftAdjectiveIds).toContain('grande');

    // Shift 1.9 scales shift-scoped adjective drawer to 4-6 stamps
    useGameStore.getState().startShift(9, { skipComic: true });
    st = useGameStore.getState();
    expect(st.shiftAdjectiveIds.length).toBeGreaterThanOrEqual(4);
    expect(st.shiftAdjectiveIds.length).toBeLessThanOrEqual(6);

    expect(useGameStore.getState().conjureWord('mela')).toBe(true);
    expect(useGameStore.getState().conjureWord('gatto')).toBe(true);
    st = useGameStore.getState();
    expect(st.prepSlots[0]?.wordId).toBe('mela');
    expect(st.prepSlots[1]?.wordId).toBe('gatto');

    // Full-counter lockout on 2-slot shift
    expect(useGameStore.getState().conjureWord('caffe')).toBe(false);
    expect(useGameStore.getState().liveAnnouncement).toContain('Counter full!');

    // Discarding Slot 1 preserves Slot 2 in place and routes next conjure back into Slot 1
    useGameStore.getState().discardPrepSlot(st.prepSlots[0]!.slotId);
    st = useGameStore.getState();
    expect(st.prepSlots[0]).toBeNull();
    expect(st.prepSlots[1]?.wordId).toBe('gatto');

    expect(useGameStore.getState().conjureWord('caffe')).toBe(true);
    st = useGameStore.getState();
    expect(st.prepSlots[0]?.wordId).toBe('caffe');
    expect(st.prepSlots[1]?.wordId).toBe('gatto');
  });

  test('stamps quantity & adjectives with agreement, wraps into kraft box, serves or discards', () => {
    useGameStore.setState({
      stallOpened: true,
      isPlayingShift: true,
      activeView: 'map',
      activeShiftNumber: 7,
      shiftMode: 'customers',
      pendingComicBeatId: null,
      pendingPostComicAction: null,
      modalPaused: false,
      daySummary: null,
      registerOpen: false,
      armedTool: null,
      progressMap: {},
      combo: 0,
      servedCountToday: 0,
      walkedOffCountToday: 0,
      totalOrdersToday: 2,
      pendingQueue: [],
      focusedOrderId: 'ord-mela',
      prepSlots: [
        {
          slotId: 'slot-mela-1',
          slotIndex: 0,
          wordId: 'mela',
          variantIndex: 0,
          quantity: 1,
          isBoxed: false,
          addedAt: 1,
          lastUsedAt: 1,
          isNewConjure: false,
        },
        {
          slotId: 'slot-caffe-2',
          slotIndex: 1,
          wordId: 'caffe',
          variantIndex: 0,
          quantity: 2,
          adjectiveId: 'caldo',
          isBoxed: true,
          addedAt: 2,
          lastUsedAt: 2,
          isNewConjure: false,
        },
      ],
      activeCustomers: [
        {
          order: {
            ...mkOrder('ord-mela', 'mela', 0, 2, 'rosso'),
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
            ...mkOrder('ord-caffe', 'caffe', 1, 2, 'caldo'),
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

    // Serving an unboxed slip triggers "Manca la scatola!"
    useGameStore.getState().deliverItem('slot-mela-1', 'ord-mela');
    let ordMela = useGameStore
      .getState()
      .activeCustomers.find((c) => c.order.orderId === 'ord-mela');
    expect(ordMela?.status).toBe('wrong');
    expect(ordMela?.reactionMessage).toBe('Manca la scatola!');
    expect(useGameStore.getState().prepSlots[0]?.slotId).toBe('slot-mela-1');

    // Arm quantity stamp (2), toggle cancel, re-arm, then stamp Slot 1 and auto-disarm
    useGameStore.getState().selectQuantityStamp(2);
    expect(useGameStore.getState().armedTool).toEqual({ kind: 'quantity', quantity: 2 });
    useGameStore.getState().selectQuantityStamp(2);
    expect(useGameStore.getState().armedTool).toBeNull();

    useGameStore.getState().selectQuantityStamp(3);
    useGameStore.getState().tapPrepSlot('slot-mela-1');
    expect(useGameStore.getState().prepSlots[0]?.quantity).toBe(3);
    expect(useGameStore.getState().armedTool).toBeNull();

    // Wrap slip into kraft box
    useGameStore.getState().wrapPrepSlot('slot-mela-1');
    expect(useGameStore.getState().prepSlots[0]?.isBoxed).toBe(true);

    // Wrong quantity check ("Ne vorrei due!")
    useGameStore.getState().deliverItem('slot-mela-1', 'ord-mela');
    ordMela = useGameStore
      .getState()
      .activeCustomers.find((c) => c.order.orderId === 'ord-mela');
    expect(ordMela?.reactionMessage).toBe('Ne vorrei due!');

    // Fix quantity to 2 -> still missing adjective ("Le vorrei rosse!")
    useGameStore.getState().selectQuantityStamp(2);
    useGameStore.getState().tapPrepSlot('slot-mela-1');
    useGameStore.getState().deliverItem('slot-mela-1', 'ord-mela');
    ordMela = useGameStore
      .getState()
      .activeCustomers.find((c) => c.order.orderId === 'ord-mela');
    expect(ordMela?.reactionMessage).toBe('Le vorrei rosse!');

    // Stamp adjective rosso -> auto-inflects in bilingual helper and disarms
    useGameStore.getState().selectAdjectiveStamp('rosso');
    useGameStore.getState().tapPrepSlot('slot-mela-1');
    expect(useGameStore.getState().prepSlots[0]?.adjectiveId).toBe('rosso');
    expect(useGameStore.getState().armedTool).toBeNull();

    // Serve complete sealed kraft box -> frees Slot 1 and updates noun + adj:* progress
    useGameStore.getState().deliverItem('slot-mela-1', 'ord-mela');
    let st = useGameStore.getState();
    expect(st.prepSlots[0]).toBeNull();
    expect(
      st.activeCustomers.find((c) => c.order.orderId === 'ord-mela')?.status,
    ).toBe('served');
    expect(st.progressMap['mela']?.timesCorrect).toBe(1);
    expect(st.progressMap[adjProgressKey('rosso')]?.timesCorrect).toBe(1);

    // Direct drag-and-drop stamp actions on Slot 2 toggle quantity & adjective modifiers
    useGameStore.getState().applyQuantityStampToSlot('slot-caffe-2', 4);
    expect(useGameStore.getState().prepSlots[1]?.quantity).toBe(4);
    useGameStore.getState().applyQuantityStampToSlot('slot-caffe-2', 4);
    expect(useGameStore.getState().prepSlots[1]?.quantity).toBe(1);

    useGameStore.getState().applyAdjectiveStampToSlot('slot-caffe-2', 'freddo');
    expect(useGameStore.getState().prepSlots[1]?.adjectiveId).toBe('freddo');
    useGameStore.getState().applyAdjectiveStampToSlot('slot-caffe-2', 'freddo');
    expect(useGameStore.getState().prepSlots[1]?.adjectiveId).toBeUndefined();

    // Discard boxed parcel in Slot 2 into Trash
    useGameStore.getState().discardPrepSlot('slot-caffe-2');
    expect(useGameStore.getState().prepSlots[1]).toBeNull();
  });

  test('allows delivering directly to a non-focused customer and handles walk-offs', () => {
    useGameStore.setState({
      stallOpened: true,
      isPlayingShift: true,
      activeView: 'map',
      activeShiftNumber: 2,
      shiftMode: 'customers',
      pendingComicBeatId: null,
      pendingPostComicAction: null,
      modalPaused: false,
      daySummary: null,
      registerOpen: false,
      armedTool: null,
      combo: 3,
      servedCountToday: 0,
      walkedOffCountToday: 0,
      totalOrdersToday: 2,
      pendingQueue: [],
      focusedOrderId: 'ord-1',
      prepSlots: [
        {
          slotId: 'slot-gatto',
          slotIndex: 0,
          wordId: 'gatto',
          variantIndex: 0,
          quantity: 1,
          isBoxed: true,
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
    expect(st.prepSlots[0]).toBeNull();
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

  test('separates full-screen Play Mode from 3-tab Hub and equips wood countertop finishes', async () => {
    useGameStore.setState({
      stallOpened: false,
      isPlayingShift: false,
      activeView: 'map',
      previousHubView: 'map',
      profile: {
        ...DEFAULT_PROFILE,
        coins: 250,
      },
      prepSlots: [null],
    });

    // Opening stall enters Map Hub (never auto-starts customer timer)
    useGameStore.getState().openStall();
    let st = useGameStore.getState();
    expect(st.stallOpened).toBe(true);
    expect(st.isPlayingShift).toBe(false);
    expect(st.activeView).toBe('map');

    // Buying & equipping Golden Olivewood countertop finish persists cleanly
    await useGameStore.getState().buyOrEquipUpgrade('wood-olive');
    st = useGameStore.getState();
    expect(st.profile.equippedWood).toBe('wood-olive');
    expect(st.profile.unlockedUpgrades).toContain('wood-olive');
    expect(st.profile.coins).toBe(250 - ECONOMY_CONFIG.stallUpgradePrices['wood-olive']);

    // Launching Shift 2 enters full-screen Play Mode and ticks customer timers
    useGameStore.getState().startShift(2, { skipComic: true });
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

  test('blocks quantity multipliers on uncountable nouns & occhiali across scheduler, conjure, and stamps', () => {
    for (const id of ['pane', 'latte', 'acqua', 'vino', 'uva', 'occhiali']) {
      expect(isQuantityAllowed(CATALOG_BY_ID[id])).toBe(false);
    }
    expect(isQuantityAllowed(CATALOG_BY_ID['caffe'])).toBe(true);
    expect(isQuantityAllowed(CATALOG_BY_ID['mela'])).toBe(true);

    // Campaign queues (e.g. Shift 1.2 & Shift 2.2 & Endless) never pair uncountables with qty > 1
    for (const shiftNum of [2, 9, 14, 40]) {
      const q = generateCampaignShiftQueue({
        shiftNumber: shiftNum,
        catalog: CATALOG,
        progressMap: {},
        mattoDailyWordId: 'pinguino',
        mattoDailyAlreadyClaimed: true,
      });
      for (const order of q.orders) {
        for (const it of order.items) {
          const w = CATALOG_BY_ID[it.wordId];
          if (!isQuantityAllowed(w)) {
            expect(it.quantity).toBe(1);
          }
        }
      }
    }

    // Direct typed conjure ("3 bread") strips quantity to 1, and quantity stamp bounces off
    useGameStore.setState({
      stallOpened: true,
      isPlayingShift: true,
      activeShiftNumber: 9,
      shiftMode: 'customers',
      pendingComicBeatId: null,
      modalPaused: false,
      daySummary: null,
      rejectedStampSlotId: null,
      rejectedStampSeq: 0,
      prepSlots: [null, null],
      activeCustomers: [],
    });
    expect(useGameStore.getState().conjureWord('pane', 3)).toBe(true);
    const paneSlot = useGameStore.getState().prepSlots[0]!;
    expect(paneSlot.quantity).toBe(1);

    useGameStore.getState().applyQuantityStampToSlot(paneSlot.slotId, 2);
    expect(useGameStore.getState().prepSlots[0]?.quantity).toBe(1);
    expect(useGameStore.getState().rejectedStampSlotId).toBe(paneSlot.slotId);
    expect(useGameStore.getState().rejectedStampSeq).toBe(1);

    expect(useGameStore.getState().conjureWord('latte', 2)).toBe(true);
    expect(useGameStore.getState().prepSlots[1]?.quantity).toBe(1);
  });

  test('routes character voice gender consistently for cast members and order audio clips', () => {
    for (const member of CAST_MEMBERS) {
      expect(member.fallbackAppearance.voiceGender).toBe(member.gender);
    }

    expect(buildWordRequestSrc('caffe_req', false, 'm')).toBe('/audio/words/caffe_req_m.mp3');
    expect(buildWordRequestSrc('caffe_req', true, 'm')).toBe('/audio/words/caffe_slow_m.mp3');
    expect(buildWordRequestSrc('caffe_req', false, 'f')).toBe('/audio/words/caffe_req_f.mp3');
    expect(buildWordRequestSrc('caffe_req', true, 'f')).toBe('/audio/words/caffe_slow_f.mp3');
    expect(buildWordRequestSrc('mela_pl2', false, 'f')).toBe('/audio/words/mela_pl2_f.mp3');
    expect(buildWordRequestSrc('mela_pl2', true, 'm')).toBe('/audio/words/mela_pl2_slow_m.mp3');
    expect(buildWordRequestSrc('mela_adj_rosso', false, 'm')).toBe('/audio/words/mela_adj_rosso_m.mp3');
    expect(buildWordRequestSrc('mela_adj_rosso', true, 'f')).toBe('/audio/words/mela_adj_rosso_slow_f.mp3');
    expect(buildWordRequestSrc('mangiare_m1_req', false, 'f')).toBe('/audio/words/mangiare_m1_req_f.mp3');
    expect(buildWordRequestSrc('mangiare_m1_req', true, 'm')).toBe('/audio/words/mangiare_m1_slow_m.mp3');
  });
});
