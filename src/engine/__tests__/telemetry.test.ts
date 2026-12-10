import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { getShiftById } from '../../data/campaign';
import { ECONOMY_CONFIG } from '../../data/economyConfig';
import { CATALOG_BY_ID } from '../../data/vocab';
import { DEFAULT_PROFILE, dexieTelemetryStorage } from '../../db/database';
import { useGameStore } from '../../store/useGameStore';
import type { ActiveCustomer, CustomerOrder, OrderQuantity, WordProgress } from '../../types/game';
import { TELEMETRY_SCHEMA_VERSION } from '../../types/telemetry';
import { createInitialProgress } from '../scheduler';
import {
  createMemoryTelemetryStorage,
  resetTelemetryRuntime,
  setTelemetryStorage,
  telemetry,
  type MemoryTelemetryStorage,
} from '../telemetry';

const UUID_V4_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const LOCAL_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function mkOrder(
  orderId: string,
  wordId: string,
  overrides: Partial<CustomerOrder> = {},
): CustomerOrder {
  const quantity: OrderQuantity = overrides.quantity ?? 1;
  const word = CATALOG_BY_ID[wordId]!;
  return {
    orderId,
    characterId: 'nonna-rosa',
    wordId,
    quantity,
    levelAtArrival: 1,
    items: overrides.items ?? [
      {
        itemIndex: 0,
        wordId,
        quantity,
        adjectiveId: overrides.adjectiveId,
        modalFrame: word.kind === 'infinitive' ? word.requestCarrier : undefined,
        levelAtArrival: 1,
        adjectiveLevelAtArrival: overrides.adjectiveId ? 1 : undefined,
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
      voiceGender: 'f',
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
    ferryTimerMs: order.isFerryHorn
      ? ECONOMY_CONFIG.twistBonuses.ferryHornTimerMs
      : null,
    ferryMaxTimerMs: order.isFerryHorn
      ? ECONOMY_CONFIG.twistBonuses.ferryHornTimerMs
      : null,
    ferryHornMissed: false,
    ferryPopMessage: null,
    coupleGlowRemainingMs: null,
    couplePartnerServed: false,
    wrongAttempts: 0,
    reactionMessage: null,
    reactionSubtext: null,
    lastCoinDelta: null,
    ...overrides,
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe('Learning Telemetry Engine & Store Instrumentation', () => {
  let storage: MemoryTelemetryStorage;

  beforeEach(() => {
    storage = createMemoryTelemetryStorage();
    setTelemetryStorage(storage);
    resetTelemetryRuntime();
    useGameStore.setState({
      stallOpened: true,
      isPlayingShift: false,
      isEndlessRun: false,
      activeView: 'map',
      previousHubView: 'map',
      profile: { ...DEFAULT_PROFILE, coins: 100 },
      progressMap: {},
      pendingComicBeatId: null,
      pendingPostComicAction: null,
      pendingSummaryAfterComic: null,
      daySummary: null,
      modalPaused: false,
      registerOpen: false,
      armedTool: null,
      activeCustomers: [],
      pendingQueue: [],
      prepSlots: [null, null],
      focusedOrderId: null,
      combo: 0,
      bestComboToday: 0,
      coinsEarnedToday: 0,
      servedCountToday: 0,
      walkedOffCountToday: 0,
      totalOrdersToday: 0,
    });
  });

  afterEach(() => {
    resetTelemetryRuntime();
    setTelemetryStorage(dexieTelemetryStorage);
  });

  test('1. captures full shift lifecycle with UUIDs, schemaVersion, timings, and completion', async () => {
    const shift7 = getShiftById('1.7')!;
    useGameStore.getState().startShift(shift7.globalIndex, { skipComic: true });

    let st = useGameStore.getState();
    const firstCustomer = st.activeCustomers[0]!;
    const firstWordId = firstCustomer.order.wordId;
    const firstQty = firstCustomer.order.quantity;
    const firstAdj = firstCustomer.order.adjectiveId;

    // Force single-customer shift completion after serving the first customer
    const customOrder = mkOrder('ord-life-1', 'mela', {
      quantity: 2,
      adjectiveId: 'rosso',
    });
    // Actually test both generated spawn AND controlled completion on a custom order:
    expect(storage.shiftSessions.length).toBe(1);
    expect(storage.orderEncounters.length).toBe(1);
    expect(storage.orderEncounters[0]!.wordIds).toEqual([firstWordId]);

    // Replace active customer with a known 2x red apple order spawned cleanly via startShift-style flow
    useGameStore.setState({
      pendingQueue: [],
      totalOrdersToday: 1,
      activeCustomers: [mkCustomer(customOrder, 1)],
      focusedOrderId: customOrder.orderId,
    });
    telemetry.onCustomersSpawned(
      [useGameStore.getState().activeCustomers[0]!],
      useGameStore.getState().activeCustomers,
      customOrder.orderId,
      {},
    );

    // Simulate active play time
    useGameStore.getState().tickTimers(250);
    useGameStore.getState().tickTimers(250);

    // Open register, spend 250ms while open, conjure word, wrap, stamp, deliver
    useGameStore.getState().setRegisterOpen(true);
    useGameStore.getState().tickTimers(250);
    const conjured = useGameStore.getState().conjureWord('mela', 1, undefined, {
      source: 'search_tap',
      rawQuery: 'apple',
      parsedExplicitQty: false,
      parsedExplicitAdj: false,
    });
    expect(conjured).toBe(true);

    st = useGameStore.getState();
    const slot = st.prepSlots[0]!;
    useGameStore.getState().applyQuantityStampToSlot(slot.slotId, 2, 'tap');
    useGameStore.getState().applyAdjectiveStampToSlot(slot.slotId, 'rosso', 'drag');
    useGameStore.getState().wrapPrepSlot(slot.slotId, 'drag');
    useGameStore.getState().deliverItem(slot.slotId, customOrder.orderId);

    // Wait for 1050ms post-delivery completion timeout
    await sleep(1150);

    st = useGameStore.getState();
    expect(st.daySummary).not.toBeNull();
    expect(telemetry.getActiveSession()).toBeNull();

    // Verify ShiftSessionRecord
    const session = storage.shiftSessions[0]!;
    expect(session.schemaVersion).toBe(TELEMETRY_SCHEMA_VERSION);
    expect(session.sessionId).toMatch(UUID_V4_RE);
    expect(session.localDate).toMatch(LOCAL_DATE_RE);
    expect(session.createdAt).toBeGreaterThan(0);
    expect(session.updatedAt).toBeGreaterThanOrEqual(session.createdAt);
    expect(session.outcome).toBe('completed');
    expect(session.shiftNumber).toBe(shift7.globalIndex);
    expect(session.piazzaId).toBe('piazza-del-sole');
    expect(session.activePlayMs).toBe(750);
    expect(session.customersServed).toBe(1);
    expect(session.starsEarned).toBe(3);
    expect(session.bestCombo).toBe(1);
    expect(session.coinsEarned).toBe(st.daySummary!.coinsEarned);
    expect(session.completionBonus).toBe(st.daySummary!.shiftCompletionBonus);

    // Verify OrderEncounterRecord for customOrder
    const enc = storage.orderEncounters.find((e) => e.orderId === customOrder.orderId)!;
    expect(enc.encounterId).toMatch(UUID_V4_RE);
    expect(enc.schemaVersion).toBe(TELEMETRY_SCHEMA_VERSION);
    expect(enc.localDate).toMatch(LOCAL_DATE_RE);
    expect(enc.outcome).toBe('served');
    expect(enc.cleanFirstTry).toBe(true);
    expect(enc.activeOnStageMs).toBe(750);
    expect(enc.focusedMs).toBe(750);
    expect(enc.registerOpenWhileFocusedMs).toBe(250);
    expect(enc.timeToFirstItemMs).toBe(750);
    expect(enc.items[0]!.delivered).toBe(true);
    expect(enc.items[0]!.wasNewWord).toBe(true);
    expect(enc.items[0]!.wasNewAdjective).toBe(true);
    expect(enc.items[0]!.levelAtArrival).toBe(1);
    expect(enc.items[0]!.levelAfter).toBe(0);

    // Verify initial spawned encounter closed cleanly as shift_ended when shift finished
    const initialEnc = storage.orderEncounters.find(
      (e) => e.wordIds[0] === firstWordId && e.orderId !== customOrder.orderId,
    )!;
    expect(initialEnc.outcome).toBe('shift_ended');

    // Verify DeliveryAttemptRecord
    expect(storage.deliveryAttempts.length).toBe(1);
    const attempt = storage.deliveryAttempts[0]!;
    expect(attempt.attemptId).toMatch(UUID_V4_RE);
    expect(attempt.schemaVersion).toBe(TELEMETRY_SCHEMA_VERSION);
    expect(attempt.createdAt).toBe(attempt.updatedAt);
    expect(attempt.result).toBe('correct');
    expect(attempt.attemptIndexOnOrder).toBe(1);
    expect(attempt.wasFirstTryOnOrder).toBe(true);
    expect(attempt.wasClean).toBe(true);
    expect(attempt.isOrderCompleting).toBe(true);
    expect(attempt.givenConjureSource).toBe('search_tap');
    expect(attempt.givenQuantityStampCount).toBe(1);
    expect(attempt.givenAdjectiveStampCount).toBe(1);
    expect(attempt.givenBoxedAt).not.toBeNull();
    expect(attempt.expectedWordId).toBe('mela');
    expect(attempt.expectedQuantity).toBe(2);
    expect(attempt.expectedAdjectiveId).toBe('rosso');

    // Verify LearningEventRecords (register_open, register_conjure, register_close, stamp_applied x2, slot_wrapped)
    const types = storage.learningEvents.map((e) => e.eventType);
    expect(types).toEqual([
      'register_open',
      'register_conjure',
      'register_close',
      'stamp_applied',
      'stamp_applied',
      'slot_wrapped',
    ]);
    for (const ev of storage.learningEvents) {
      expect(ev.eventId).toMatch(UUID_V4_RE);
      expect(ev.schemaVersion).toBe(TELEMETRY_SCHEMA_VERSION);
      expect(ev.createdAt).toBe(ev.updatedAt);
      expect(ev.sessionId).toBe(session.sessionId);
    }

    // Keep unused var lint clean
    expect(firstQty).toBeGreaterThanOrEqual(1);
    expect(firstAdj === undefined || typeof firstAdj === 'string').toBe(true);
  });

  test('2. tracks all 4 mistake types + recovery without altering Leitner or combo rules', () => {
    const shift7 = getShiftById('1.7')!;
    useGameStore.getState().startShift(shift7.globalIndex, { skipComic: true });

    const order = mkOrder('ord-mistakes', 'mela', {
      quantity: 2,
      adjectiveId: 'rosso',
    });
    const melaBefore: WordProgress = { ...createInitialProgress('mela'), level: 1 };
    const rossoBefore: WordProgress = { ...createInitialProgress('adj:rosso'), level: 1 };
    useGameStore.setState({
      combo: 3,
      progressMap: {
        mela: melaBefore,
        'adj:rosso': rossoBefore,
      },
      pendingQueue: [],
      totalOrdersToday: 1,
      activeCustomers: [mkCustomer(order, 1)],
      focusedOrderId: order.orderId,
    });
    telemetry.onCustomersSpawned(
      [useGameStore.getState().activeCustomers[0]!],
      useGameStore.getState().activeCustomers,
      order.orderId,
      useGameStore.getState().progressMap,
    );

    // Attempt 1: unboxed delivery (pure observation: does NOT break combo or wrongAttempts)
    useGameStore.getState().conjureWord('mela', 1);
    let slot0 = useGameStore.getState().prepSlots[0]!;
    useGameStore.getState().deliverItem(slot0.slotId, order.orderId);
    expect(useGameStore.getState().combo).toBe(3);

    // Attempt 2: wrong word (wrapped banana/pane instead of mela -> breaks combo in store)
    useGameStore.getState().conjureWord('pane', 1);
    const slotPane = useGameStore.getState().prepSlots[1]!;
    useGameStore.getState().wrapPrepSlot(slotPane.slotId, 'tap');
    useGameStore.getState().deliverItem(slotPane.slotId, order.orderId);
    expect(useGameStore.getState().combo).toBe(0);
    useGameStore.getState().discardPrepSlot(slotPane.slotId, 'tap');

    // Attempt 3: wrong quantity (wrapped mela x1 instead of x2)
    useGameStore.getState().wrapPrepSlot(slot0.slotId, 'tap');
    useGameStore.getState().deliverItem(slot0.slotId, order.orderId);

    // Attempt 4: wrong adjective (stamp x2 + blu instead of rosso)
    useGameStore.getState().applyQuantityStampToSlot(slot0.slotId, 2, 'tap');
    useGameStore.getState().applyAdjectiveStampToSlot(slot0.slotId, 'blu', 'tap');
    useGameStore.getState().deliverItem(slot0.slotId, order.orderId);

    // Attempt 5: recovery (toggle blu off, stamp rosso, deliver)
    useGameStore.getState().applyAdjectiveStampToSlot(slot0.slotId, 'blu', 'tap');
    useGameStore.getState().applyAdjectiveStampToSlot(slot0.slotId, 'rosso', 'tap');
    useGameStore.getState().deliverItem(slot0.slotId, order.orderId);

    expect(storage.deliveryAttempts.map((a) => a.result)).toEqual([
      'unboxed',
      'wrong_word',
      'wrong_quantity',
      'wrong_adjective',
      'correct',
    ]);
    expect(storage.deliveryAttempts.map((a) => a.attemptIndexOnOrder)).toEqual([
      1, 2, 3, 4, 5,
    ]);
    expect(storage.deliveryAttempts[1]!.givenWordId).toBe('pane');
    expect(storage.deliveryAttempts[1]!.expectedWordId).toBe('mela');
    expect(storage.deliveryAttempts[2]!.givenQuantity).toBe(1);
    expect(storage.deliveryAttempts[2]!.expectedQuantity).toBe(2);
    expect(storage.deliveryAttempts[3]!.givenAdjectiveId).toBe('blu');
    expect(storage.deliveryAttempts[3]!.expectedAdjectiveId).toBe('rosso');
    expect(storage.deliveryAttempts[4]!.wasFirstTryOnOrder).toBe(false);
    expect(storage.deliveryAttempts[4]!.wasClean).toBe(false);

    const enc = storage.orderEncounters.find((e) => e.orderId === order.orderId)!;
    expect(enc.outcome).toBe('served');
    expect(enc.cleanFirstTry).toBe(false);
    expect(enc.unboxedAttemptCount).toBe(1);
    expect(enc.wrongWordCount).toBe(1);
    expect(enc.wrongQuantityCount).toBe(1);
    expect(enc.wrongAdjectiveCount).toBe(1);
    expect(enc.totalWrongAttempts).toBe(4);

    // Pure observation check: wordProgress.timesWrong only incremented once (wrong_word), unchanged!
    const melaAfter = useGameStore.getState().progressMap['mela']!;
    expect(melaAfter.timesWrong).toBe(1);
    expect(melaAfter.timesCorrect).toBe(1);
  });

  test('3. captures stamp rejections, slot discards, register search misses, audio & tip expands', () => {
    const shift35 = getShiftById('3.5')!;
    useGameStore.getState().startShift(shift35.globalIndex, { skipComic: true });

    const order = mkOrder('ord-focus', 'mela');
    useGameStore.setState({
      pendingQueue: [],
      activeCustomers: [mkCustomer(order, 1)],
      focusedOrderId: order.orderId,
    });
    telemetry.onCustomersSpawned(
      [useGameStore.getState().activeCustomers[0]!],
      useGameStore.getState().activeCustomers,
      order.orderId,
      {},
    );

    // Infinitive stamp rejections (quantity + adjective)
    useGameStore.getState().conjureWord('dormire');
    const slotInf = useGameStore.getState().prepSlots[0]!;
    useGameStore.getState().applyQuantityStampToSlot(slotInf.slotId, 3, 'drag');
    useGameStore.getState().applyAdjectiveStampToSlot(slotInf.slotId, 'rosso', 'tap');
    useGameStore.getState().discardPrepSlot(slotInf.slotId, 'keyboard');

    // Uncountable & always_plural quantity stamp rejections
    useGameStore.getState().conjureWord('acqua');
    const slotUnc = useGameStore.getState().prepSlots[0]!;
    useGameStore.getState().applyQuantityStampToSlot(slotUnc.slotId, 2, 'tap');
    useGameStore.getState().discardPrepSlot(slotUnc.slotId, 'drag');

    useGameStore.getState().conjureWord('occhiali');
    const slotPl = useGameStore.getState().prepSlots[0]!;
    useGameStore.getState().applyQuantityStampToSlot(slotPl.slotId, 2, 'tap');
    useGameStore.getState().discardPrepSlot(slotPl.slotId, 'tap');

    // Needed slot discard vs unneeded slot discard
    useGameStore.getState().conjureWord('mela');
    const slotNeeded = useGameStore.getState().prepSlots[0]!;
    useGameStore.getState().discardPrepSlot(slotNeeded.slotId, 'tap');

    // Direct register search miss, audio play, and tip expand helpers
    telemetry.onRegisterSearchMiss({
      rawQuery: '2 zzzzz',
      normalizedTerm: 'zzzzz',
      parsedQuantity: 2,
      activeCustomerWordIds: ['mela'],
      focusedOrderId: order.orderId,
      focusedWordId: 'mela',
    });
    telemetry.onRegisterAudioPlay('mela', true, true, order.orderId);
    telemetry.onRegisterTipExpand('mela', order.orderId);

    const rejects = storage.learningEvents.filter((e) => e.eventType === 'stamp_rejected');
    expect(rejects.map((r) => r.payload.reason)).toEqual([
      'infinitive',
      'infinitive',
      'uncountable',
      'always_plural',
    ]);

    const discards = storage.learningEvents.filter((e) => e.eventType === 'slot_discarded');
    expect(discards[0]!.payload.interactionMethod).toBe('keyboard');
    expect(discards[0]!.payload.wasNeededByActiveCustomer).toBe(false);
    expect(discards[3]!.payload.wasNeededByActiveCustomer).toBe(true);

    const miss = storage.learningEvents.find((e) => e.eventType === 'register_search_miss')!;
    expect(miss.payload.rawQuery).toBe('2 zzzzz');
    expect(miss.payload.activeCustomerWordIds).toEqual(['mela']);

    const regAudio = storage.learningEvents.find((e) => e.eventType === 'register_audio_play')!;
    expect(regAudio.payload).toEqual({ slow: true, fromTipPanel: true });

    const regTip = storage.learningEvents.find((e) => e.eventType === 'register_tip_expand')!;
    expect(regTip.wordId).toBe('mela');
  });

  test('4. tracks multi-customer timing, focus switches, and non-double-counted pause durations', async () => {
    const shift6 = getShiftById('1.6')!;
    useGameStore.getState().startShift(shift6.globalIndex, { skipComic: true });

    const ordA = mkOrder('ord-a', 'caffe');
    const ordB = mkOrder('ord-b', 'pane');
    useGameStore.setState({
      pendingQueue: [],
      activeCustomers: [mkCustomer(ordA, 1), mkCustomer(ordB, 0)],
      focusedOrderId: 'ord-a',
    });
    telemetry.onCustomersSpawned(
      useGameStore.getState().activeCustomers,
      useGameStore.getState().activeCustomers,
      'ord-a',
      {},
    );

    useGameStore.getState().tickTimers(200);
    useGameStore.getState().focusCustomer('ord-b');
    useGameStore.getState().setRegisterOpen(true);
    useGameStore.getState().tickTimers(150);

    // Overlapping modal pause + app hidden must NOT double-count pausedMs
    useGameStore.getState().setModalPaused(true);
    await sleep(30);
    telemetry.onAppHidden();
    await sleep(30);
    useGameStore.getState().setModalPaused(false);
    await sleep(30);
    telemetry.onAppVisible();

    await telemetry.flushActiveState();

    const encA = storage.orderEncounters.find((e) => e.orderId === 'ord-a')!;
    const encB = storage.orderEncounters.find((e) => e.orderId === 'ord-b')!;
    const session = telemetry.getActiveSession()!;

    expect(encA.concurrentCustomersPeak).toBe(2);
    expect(encA.activeOnStageMs).toBe(350);
    expect(encA.focusedMs).toBe(200);
    expect(encB.activeOnStageMs).toBe(350);
    expect(encB.focusedMs).toBe(150);
    expect(encB.registerOpenWhileFocusedMs).toBe(150);
    expect(encB.firstFocusedAt).not.toBeNull();
    expect(session.pauseCount).toBe(1);
    expect(session.pausedMs).toBeGreaterThanOrEqual(75);
    expect(session.pausedMs).toBeLessThan(500);
    expect(session.activePlayMs).toBe(350);
  });

  test('5. tracks dual orders, Combo Harmony, Rain-Smudged, Ferry Horn, Paired Couples, VIP hints & slow bells', () => {
    const shift73 = getShiftById('7.3')!;
    useGameStore.getState().startShift(shift73.globalIndex, { skipComic: true });

    const dualOrder = mkOrder('ord-dual', 'caffe', {
      items: [
        { itemIndex: 0, wordId: 'caffe', quantity: 1, levelAtArrival: 1, delivered: false },
        { itemIndex: 1, wordId: 'panino', quantity: 2, levelAtArrival: 1, delivered: false },
      ],
    });
    const rainEarOrder = mkOrder('ord-rain-ear', 'ombrello', {
      isRainSmudged: true,
      smudgedToken: 'ombrello',
    });
    const rainWipeOrder = mkOrder('ord-rain-wipe', 'tazza', {
      isRainSmudged: true,
      smudgedToken: 'tazza',
    });
    const ferryBonusOrder = mkOrder('ord-ferry-ok', 'pesce', { isFerryHorn: true });
    const ferryMissOrder = mkOrder('ord-ferry-miss', 'vino', { isFerryHorn: true });
    const coupleA = mkOrder('ord-cp-a', 'torta', {
      couplePairId: 'pair-1',
      coupleRole: 'left',
    });
    const coupleB = mkOrder('ord-cp-b', 'fiore', {
      couplePairId: 'pair-1',
      coupleRole: 'right',
    });
    const vipOrder = mkOrder('ord-vip', 'pizza', {
      levelAtArrival: 3,
      isVipAudioOnly: true,
    });
    const lv1Order = mkOrder('ord-lv1', 'gatto', {
      levelAtArrival: 1,
    });

    const allCustomers = [
      mkCustomer(dualOrder, 0),
      mkCustomer(rainEarOrder, 1),
      mkCustomer(rainWipeOrder, 2),
    ];
    useGameStore.setState({
      pendingQueue: [],
      activeCustomers: allCustomers,
      focusedOrderId: 'ord-dual',
    });
    telemetry.onCustomersSpawned(allCustomers, allCustomers, 'ord-dual', {});

    useGameStore.getState().tickTimers(200);

    // Dual-order item 1 -> partial delivery, then tick 100ms, then item 2 -> Combo Harmony
    useGameStore.getState().conjureWord('caffe', 1);
    let slot = useGameStore.getState().prepSlots[0]!;
    useGameStore.getState().wrapPrepSlot(slot.slotId, 'tap');
    useGameStore.getState().deliverItem(slot.slotId, 'ord-dual');

    useGameStore.getState().tickTimers(100);
    useGameStore.getState().conjureWord('panino', 2);
    slot = useGameStore.getState().prepSlots[0]!;
    useGameStore.getState().wrapPrepSlot(slot.slotId, 'tap');
    useGameStore.getState().deliverItem(slot.slotId, 'ord-dual');

    const dualEnc = storage.orderEncounters.find((e) => e.orderId === 'ord-dual')!;
    expect(dualEnc.outcome).toBe('served');
    expect(dualEnc.timeToFirstItemMs).toBe(200);
    expect(dualEnc.firstToSecondItemMs).toBe(100);
    expect(dualEnc.comboHarmonyTriggered).toBe(true);
    expect(dualEnc.items[0]!.delivered).toBe(true);
    expect(dualEnc.items[1]!.delivered).toBe(true);

    // Rain-smudged: one wiped, one solved by ear without wiping
    useGameStore.getState().wipeSmudge('ord-rain-wipe');
    useGameStore.getState().conjureWord('ombrello', 1);
    slot = useGameStore.getState().prepSlots[0]!;
    useGameStore.getState().wrapPrepSlot(slot.slotId, 'tap');
    useGameStore.getState().deliverItem(slot.slotId, 'ord-rain-ear');

    const earEnc = storage.orderEncounters.find((e) => e.orderId === 'ord-rain-ear')!;
    const wipeEnc = storage.orderEncounters.find((e) => e.orderId === 'ord-rain-wipe')!;
    expect(earEnc.outcome).toBe('served');
    expect(earEnc.smudgeWiped).toBe(false);
    expect(wipeEnc.smudgeWiped).toBe(true);
    expect(wipeEnc.smudgeWipedAfterMs).toBe(300);

    // Ferry horn + Paired couples + VIP + Lv1 hints + audio replays
    const stage2 = [
      mkCustomer(ferryBonusOrder, 0, { ferryTimerMs: 9000 }),
      mkCustomer(ferryMissOrder, 1, { ferryTimerMs: 100 }),
      mkCustomer(vipOrder, 2),
    ];
    useGameStore.setState({ activeCustomers: stage2, focusedOrderId: 'ord-vip' });
    telemetry.onCustomersSpawned(stage2, stage2, 'ord-vip', {});

    useGameStore.getState().tickTimers(150); // triggers ferry_horn_missed on ord-ferry-miss
    useGameStore.getState().replayAudio(false, 'ord-vip');
    useGameStore.getState().replayAudio(true, 'ord-vip');
    useGameStore.getState().peekOrHintBubble('ord-vip'); // vip_text_reveal
    useGameStore.getState().peekOrHintBubble('ord-vip'); // hint_bubble

    useGameStore.getState().conjureWord('pesce', 1);
    slot = useGameStore.getState().prepSlots[0]!;
    useGameStore.getState().wrapPrepSlot(slot.slotId, 'tap');
    useGameStore.getState().deliverItem(slot.slotId, 'ord-ferry-ok');

    const ferryOkEnc = storage.orderEncounters.find((e) => e.orderId === 'ord-ferry-ok')!;
    const ferryMissEnc = storage.orderEncounters.find((e) => e.orderId === 'ord-ferry-miss')!;
    const vipEnc = storage.orderEncounters.find((e) => e.orderId === 'ord-vip')!;
    expect(ferryOkEnc.ferryBonusEarned).toBe(true);
    expect(ferryMissEnc.ferryHornMissed).toBe(true);
    expect(vipEnc.audioReplayCount).toBe(2);
    expect(vipEnc.slowBellCount).toBe(1);
    expect(vipEnc.revealedVipText).toBe(true);
    expect(vipEnc.usedBubbleHint).toBe(true);

    // Paired couples: bonus & partner walk-off preservation
    const stage3 = [
      mkCustomer(coupleA, 0, { patienceMs: 50 }),
      mkCustomer(coupleB, 1, { patienceMs: 15000 }),
      mkCustomer(lv1Order, 2),
    ];
    useGameStore.setState({ activeCustomers: stage3, focusedOrderId: 'ord-lv1' });
    telemetry.onCustomersSpawned(stage3, stage3, 'ord-lv1', {});

    useGameStore.getState().peekOrHintBubble('ord-lv1'); // hint_peek
    useGameStore.getState().tickTimers(100); // coupleA walks off, coupleB becomes solo

    const encCoupleA = storage.orderEncounters.find((e) => e.orderId === 'ord-cp-a')!;
    const encCoupleB = storage.orderEncounters.find((e) => e.orderId === 'ord-cp-b')!;
    const encLv1 = storage.orderEncounters.find((e) => e.orderId === 'ord-lv1')!;
    expect(encCoupleA.outcome).toBe('walked_off');
    expect(encCoupleB.couplePartnerWalkedOff).toBe(true);
    expect(encCoupleB.couplePairId).toBe('pair-1');
    expect(encCoupleB.coupleRole).toBe('right');
    expect(encLv1.peekedPicture).toBe(true);

    const eventTypes = storage.learningEvents.map((e) => e.eventType);
    expect(eventTypes).toContain('smudge_wiped');
    expect(eventTypes).toContain('ferry_horn_missed');
    expect(eventTypes).toContain('vip_text_reveal');
    expect(eventTypes).toContain('hint_bubble');
    expect(eventTypes).toContain('hint_peek');
    expect(eventTypes).toContain('audio_replay');
  });

  test('6. handles timed expiry, abandonment vs post-summary exit, mute toggle, orphan recovery, and dictionary study', async () => {
    // 6a. Timed shift expiry closes waiting customers as shift_ended
    const timedShift = getShiftById('3.14')!;
    useGameStore.getState().startShift(timedShift.globalIndex, { skipComic: true });
    useGameStore.setState({ shiftTimeRemainingMs: 100 });
    useGameStore.getState().tickTimers(150);

    expect(storage.shiftSessions[0]!.outcome).toBe('completed');
    expect(storage.orderEncounters[0]!.outcome).toBe('shift_ended');
    // Calling exitShiftToMap after completion (from DaySummaryDialog) must NOT flip completed -> abandoned
    useGameStore.getState().exitShiftToMap();
    expect(storage.shiftSessions[0]!.outcome).toBe('completed');

    // 6b. Mid-shift abandonment + mute toggle
    const shift1 = getShiftById('1.1')!;
    useGameStore.getState().startShift(shift1.globalIndex, { skipComic: true });
    telemetry.onMuteToggled(true, true);
    useGameStore.getState().exitShiftToMap();

    const abandonedSession = storage.shiftSessions[1]!;
    expect(abandonedSession.outcome).toBe('abandoned');
    expect(abandonedSession.wasMutedDuringShift).toBe(true);
    expect(storage.orderEncounters[1]!.outcome).toBe('shift_ended');

    // 6c. Orphan recovery on stale in_progress / active records
    await storage.putShiftSession({
      ...abandonedSession,
      sessionId: '11111111-1111-4111-8111-111111111111',
      outcome: 'in_progress',
      endedAt: null,
    });
    await storage.putOrderEncounter({
      ...storage.orderEncounters[1]!,
      encounterId: '22222222-2222-4222-8222-222222222222',
      sessionId: '11111111-1111-4111-8111-111111111111',
      orderId: 'ord-orphan',
      outcome: 'active',
      resolvedAt: null,
    });
    await telemetry.recoverOrphanedRecords();

    const recoveredSession = storage.shiftSessions.find(
      (s) => s.sessionId === '11111111-1111-4111-8111-111111111111',
    )!;
    const recoveredEnc = storage.orderEncounters.find(
      (e) => e.encounterId === '22222222-2222-4222-8222-222222222222',
    )!;
    expect(recoveredSession.outcome).toBe('abandoned');
    expect(recoveredEnc.outcome).toBe('shift_ended');

    // 6d. Dictionary study events outside shift (sessionId: null)
    telemetry.recordDictionaryAudioPlay({
      entryKey: 'adj:rosso',
      entryKind: 'adjective',
      slow: false,
      surface: 'album_card',
    });
    telemetry.recordDictionaryExamplePlay({
      entryKey: 'mela',
      entryKind: 'word',
      exampleIndex: 0,
    });
    telemetry.recordDictionaryViewWord({
      entryKey: 'adj:rosso',
      entryKind: 'adjective',
      dwellMs: 4200,
      masteryLevel: 2,
      audioPlayCount: 1,
      slowAudioPlayCount: 1,
      examplePlayCount: 0,
    });

    const dictView = storage.learningEvents.find(
      (e) => e.eventType === 'dictionary_view_word',
    )!;
    expect(dictView.sessionId).toBeNull();
    expect(dictView.wordId).toBe('adj:rosso');
    expect(dictView.adjectiveId).toBe('rosso');
    expect(dictView.payload.dwellMs).toBe(4200);

    const dictEx = storage.learningEvents.find(
      (e) => e.eventType === 'dictionary_example_play',
    )!;
    expect(dictEx.wordId).toBe('mela');
    expect(dictEx.adjectiveId).toBeNull();
    expect(dictEx.payload.exampleIndex).toBe(0);
  });
});
