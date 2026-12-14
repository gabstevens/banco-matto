import {
  ADJECTIVES,
  adjProgressKey,
  inflectAdjective,
  type AdjectiveId,
} from '../data/adjectives';
import { getShiftByGlobalIndex, type CampaignShiftConfig } from '../data/campaign';
import { CAST_BY_ID, getChapterCastPool } from '../data/cast';
import { ECONOMY_CONFIG } from '../data/economyConfig';
import { computeShiftAdjectives, getShiftConfig } from '../data/shifts';
import { isQuantityAllowed } from '../data/vocab';
import type {
  CustomerOrder,
  EndlessConfig,
  MasteryLevel,
  OrderItemSpec,
  OrderQuantity,
  ShiftFocus,
  ShiftMode,
  StampQuantity,
  VocabWord,
  WordProgress,
} from '../types/game';
import {
  computeCampaignUnlocksUpToShift,
  selectEndlessWordPool,
  selectShiftWordPool,
} from './wordSelector';

const LEITNER_INTERVAL_MS: Record<MasteryLevel, number> = {
  0: 2 * 60 * 1000,
  1: 15 * 60 * 1000,
  2: 2 * 60 * 60 * 1000,
  3: 24 * 60 * 60 * 1000,
};

export interface DeliveryOutcome {
  correctFirstTry: boolean;
  peekedPicture: boolean;
  usedBubbleHint: boolean;
  now?: number;
}

export function createInitialProgress(wordId: string, now = Date.now()): WordProgress {
  return {
    wordId,
    level: 0,
    cleanStreak: 0,
    timesCorrect: 0,
    timesWrong: 0,
    timesPeeked: 0,
    lastSeenAt: now,
    nextReviewAt: now + LEITNER_INTERVAL_MS[0],
  };
}

export function computeProgressUpdate(
  prev: WordProgress | undefined,
  wordId: string,
  outcome: DeliveryOutcome,
): { next: WordProgress; leveledUp: boolean } {
  const now = outcome.now ?? Date.now();
  const base = prev ?? createInitialProgress(wordId, now);
  let level: MasteryLevel = base.level;
  let cleanStreak = base.cleanStreak;

  const completelyClean =
    outcome.correctFirstTry && !outcome.peekedPicture && !outcome.usedBubbleHint;

  if (outcome.usedBubbleHint && level >= 2) {
    level = (level - 1) as MasteryLevel;
    cleanStreak = 0;
  } else if (outcome.peekedPicture || !outcome.correctFirstTry) {
    cleanStreak = 0;
  } else if (completelyClean) {
    cleanStreak += 1;
    if (level < 3 && cleanStreak >= 2) {
      level = (level + 1) as MasteryLevel;
      cleanStreak = 0;
    }
  }

  const next: WordProgress = {
    wordId,
    level,
    cleanStreak,
    timesCorrect: base.timesCorrect + 1,
    timesWrong: base.timesWrong + (outcome.correctFirstTry ? 0 : 1),
    timesPeeked: base.timesPeeked + (outcome.peekedPicture ? 1 : 0),
    lastSeenAt: now,
    nextReviewAt: now + LEITNER_INTERVAL_MS[level],
  };

  return {
    next,
    leveledUp: next.level > base.level,
  };
}

export const DAY_1_STARTER_IDS = ['caffe', 'pane', 'acqua', 'mela'];

export function getMaxConcurrentCustomers(
  shiftOrDayNumber: number,
  resolvedCount: number,
): 1 | 2 | 3 {
  const cfg = getShiftByGlobalIndex(shiftOrDayNumber);
  const { maxConcurrent } = cfg.mechanics;
  if (maxConcurrent <= 1) return 1;
  if (maxConcurrent === 2) {
    return resolvedCount >= 1 ? 2 : 1;
  }
  if (cfg.focus === 'ora_di_punta' || cfg.focus === 'ripasso_veloce') {
    return resolvedCount >= 1 ? 3 : 2;
  }
  if (cfg.globalIndex <= 12) {
    if (resolvedCount < 1) return 1;
    if (resolvedCount < 3) return 2;
    return 3;
  }
  return resolvedCount >= 1 ? 3 : 2;
}

export function isRushWave(shiftOrDayNumber: number, resolvedCount: number): boolean {
  const cfg = getShiftByGlobalIndex(shiftOrDayNumber);
  return (
    cfg.focus === 'ora_di_punta' ||
    getMaxConcurrentCustomers(shiftOrDayNumber, resolvedCount) === 3
  );
}

export function computeInitialPatienceMs(
  order: Pick<
    CustomerOrder,
    'levelAtArrival' | 'adjectiveLevelAtArrival' | 'quantity' | 'adjectiveId' | 'isMattoDaily' | 'items'
  >,
  isOnCounter: boolean,
  shiftNumber: number,
  patienceMultiplier = 1,
): number {
  let ms = isOnCounter ? 38000 : 48000;
  if (order.levelAtArrival === 0 || order.adjectiveLevelAtArrival === 0) ms += 18000;
  if (order.quantity > 1) ms += 5000 + Math.min(order.quantity, 8) * 2200;
  if (order.adjectiveId) ms += 9000;
  if (order.items && order.items.length > 1) ms += 18000;
  if (order.isMattoDaily) ms += 12000;
  if (shiftNumber <= 2) ms = Math.round(ms * 1.35);
  else if (shiftNumber <= 6) ms = Math.round(ms * 1.15);
  return Math.round(ms * patienceMultiplier);
}

export function computeShiftStars(
  servedCount: number,
  totalCustomers: number,
  walkedOffCount: number,
  options?: {
    mode?: ShiftMode;
    focus?: ShiftFocus;
    isEndless?: boolean;
  },
): 1 | 2 | 3 {
  if (options?.mode === 'timed') {
    const thresholds = options.isEndless
      ? ECONOMY_CONFIG.starThresholds.timedShifts.endless_timed
      : options.focus === 'ripasso_veloce'
        ? ECONOMY_CONFIG.starThresholds.timedShifts.ripasso_veloce
        : ECONOMY_CONFIG.starThresholds.timedShifts.ora_di_punta_timed;
    if (servedCount >= thresholds.star3MinServed) return 3;
    if (servedCount >= thresholds.star2MinServed) return 2;
    return 1;
  }

  const { threeStarMaxWalkoffs, twoStarMinServedRatio } =
    ECONOMY_CONFIG.starThresholds.customerShifts;
  if (walkedOffCount <= threeStarMaxWalkoffs && servedCount >= totalCustomers) return 3;
  if (totalCustomers > 0 && servedCount / totalCustomers >= twoStarMinServedRatio) return 2;
  return 1;
}

let orderSeq = 0;

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function buildOrderItem(
  itemIndex: 0 | 1,
  word: VocabWord,
  progressMap: Record<string, WordProgress>,
  quantity: OrderQuantity,
  adjectiveId?: string,
  modalFrameIdx = 0,
): OrderItemSpec {
  const prog = progressMap[word.id];
  const level: MasteryLevel = prog?.level ?? 0;
  const isInfinitive = word.kind === 'infinitive';
  const resolvedQty: OrderQuantity = isQuantityAllowed(word) ? quantity : 1;
  const resolvedAdj = isInfinitive ? undefined : adjectiveId;
  const adjLevel: MasteryLevel | undefined = resolvedAdj
    ? (progressMap[adjProgressKey(resolvedAdj)]?.level ?? 0)
    : undefined;
  const modalFrame = isInfinitive
    ? (word.modalFrames?.[modalFrameIdx % (word.modalFrames?.length || 1)] ??
      word.requestCarrier)
    : undefined;

  return {
    itemIndex,
    wordId: word.id,
    quantity: resolvedQty,
    ...(resolvedAdj ? { adjectiveId: resolvedAdj } : {}),
    ...(modalFrame ? { modalFrame } : {}),
    levelAtArrival: level,
    ...(adjLevel !== undefined ? { adjectiveLevelAtArrival: adjLevel } : {}),
    delivered: false,
  };
}

function pickCharacterForOrder(
  chapterId: number,
  options: {
    forceGuestChance?: number;
    preferBulk?: boolean;
    preferDual?: boolean;
    preferVip?: boolean;
    isEndless?: boolean;
    idx: number;
  },
): string {
  const pool = getChapterCastPool(chapterId, Boolean(options.isEndless));
  const guest = pool.find((id) => !CAST_BY_ID[id]?.isRegular);

  if (options.preferVip) {
    return options.idx % 2 === 0 ? 'la-professoressa-conti' : 'marco-il-postino';
  }
  if (options.preferBulk && Math.random() < 0.6) {
    return 'la-sindaca-bernardi';
  }
  if (options.preferDual && Math.random() < 0.5) {
    return guest && CAST_BY_ID[guest]?.prefersDualOrders ? guest : 'beppe-e-pippo';
  }
  if (guest && Math.random() < (options.forceGuestChance ?? 0.28)) {
    return guest;
  }
  return pool[(options.idx + Math.floor(Math.random() * pool.length)) % pool.length];
}

function makeOrderFromItems(input: {
  items: OrderItemSpec[];
  characterId: string;
  catalogById: Map<string, VocabWord>;
  mattoDailyWordId: string;
  mattoDailyAlreadyClaimed: boolean;
  allowVipAudio: boolean;
  isRainSmudged?: boolean;
  isFerryHorn?: boolean;
  couplePairId?: string;
  coupleRole?: 'left' | 'right';
}): CustomerOrder {
  const primary = input.items[0];
  const primaryWord = input.catalogById.get(primary.wordId)!;
  const charSpec = CAST_BY_ID[input.characterId] ?? CAST_BY_ID['nonna-rosa'];

  const allItemsMastered = input.items.every(
    (it) =>
      it.levelAtArrival === 3 &&
      it.quantity === 1 &&
      (!it.adjectiveId || it.adjectiveLevelAtArrival === 3),
  );
  const vipBoost = charSpec.prefersVipAudio ? 0.85 : 0.45;
  const isVipAudioOnly =
    input.allowVipAudio &&
    input.items.length === 1 &&
    allItemsMastered &&
    !input.isRainSmudged &&
    Math.random() < vipBoost;

  let smudgedToken: string | undefined;
  if (input.isRainSmudged) {
    const isPl = primary.quantity > 1 || primaryWord.id === 'occhiali';
    if (primary.adjectiveId && Math.random() < 0.45) {
      smudgedToken = inflectAdjective(primary.adjectiveId, primaryWord.gender, isPl);
    } else {
      smudgedToken = isPl ? primaryWord.pluralIt : primaryWord.it;
    }
  }

  const parrotEchoWord = charSpec.parrotEcho
    ? primaryWord.it
    : undefined;

  return {
    orderId: `ord-${Date.now()}-${++orderSeq}-${primaryWord.id}`,
    characterId: charSpec.id,
    wordId: primary.wordId,
    quantity: primary.quantity,
    adjectiveId: primary.adjectiveId,
    modalFrame: primary.modalFrame,
    levelAtArrival: primary.levelAtArrival,
    adjectiveLevelAtArrival: primary.adjectiveLevelAtArrival,
    items: input.items,
    isVipAudioOnly,
    isMattoDaily:
      !input.couplePairId &&
      input.items.some((it) => it.wordId === input.mattoDailyWordId) &&
      !input.mattoDailyAlreadyClaimed,
    ...(input.isRainSmudged ? { isRainSmudged: true, smudgedToken } : {}),
    ...(input.isFerryHorn ? { isFerryHorn: true } : {}),
    ...(input.couplePairId
      ? { couplePairId: input.couplePairId, coupleRole: input.coupleRole }
      : {}),
    ...(parrotEchoWord ? { parrotEchoWord } : {}),
    appearance: {
      ...charSpec.fallbackAppearance,
      eyewear: isVipAudioOnly ? 'vip-shades' : 'none',
    },
  };
}

export interface ShiftQueueGenerationResult {
  orders: CustomerOrder[];
  shiftAdjectiveIds: AdjectiveId[];
  unlockedQuantities: StampQuantity[];
  newlyUnlockedWordIds: string[];
  unlockedWordIds: string[];
}

export interface CampaignQueueBuildInput {
  shiftNumber: number;
  catalog: VocabWord[];
  progressMap: Record<string, WordProgress>;
  unlockedWordIds?: string[];
  mattoDailyWordId: string;
  mattoDailyAlreadyClaimed: boolean;
  now?: number;
}

function chooseOrderQuantity(
  unlockedQuantities: StampQuantity[],
  preferredHigh = false,
): OrderQuantity {
  if (unlockedQuantities.length === 0) return 1;
  if (preferredHigh) {
    const high = unlockedQuantities.filter((q) => q >= 3);
    if (high.length > 0) return pickRandom(high);
  }
  return pickRandom(unlockedQuantities);
}

/**
 * Full campaign shift queue generator implementing the Shift Word Selector,
 * 4-6 shift-scoped adjectives, Buoni Azione infinitives, Dual-Item Orders,
 * and Chapter Twists (Rain-Smudged, Ferry Horn, Paired Couples, Audio VIPs).
 */
export function generateCampaignShiftQueue(
  input: CampaignQueueBuildInput,
): ShiftQueueGenerationResult {
  const {
    shiftNumber,
    catalog,
    progressMap,
    unlockedWordIds = [],
    mattoDailyWordId,
    mattoDailyAlreadyClaimed,
    now = Date.now(),
  } = input;

  const shiftCfg = getShiftByGlobalIndex(shiftNumber);
  const byId = new Map(catalog.map((w) => [w.id, w]));
  const totalCustomers = shiftCfg.customerCount;

  const { unlocks, selectedWordIds } = selectShiftWordPool({
    shiftConfig: shiftCfg,
    catalog,
    progressMap,
    extraUnlockedIds: shiftNumber >= 160 ? unlockedWordIds : [],
    targetSlots: totalCustomers + 4,
    now,
  });

  // Shift 1.1 onboarding script (only caffe, pane, acqua, 1 prep slot, 0 stamps)
  if (shiftCfg.globalIndex === 1) {
    const day1Sequence = ['caffe', 'pane', 'acqua', 'caffe', 'acqua', 'pane', 'caffe', 'pane', 'acqua', 'caffe', 'pane', 'acqua'];
    const orders: CustomerOrder[] = [];
    for (let i = 0; i < totalCustomers; i++) {
      const wid = day1Sequence[i % day1Sequence.length];
      const word = byId.get(wid) ?? catalog[0];
      const charId = i === 0 ? 'nonna-rosa' : i === 1 ? 'marco-il-postino' : pickCharacterForOrder(1, { idx: i });
      orders.push(
        makeOrderFromItems({
          items: [buildOrderItem(0, word, progressMap, 1)],
          characterId: charId,
          catalogById: byId,
          mattoDailyWordId,
          mattoDailyAlreadyClaimed,
          allowVipAudio: false,
        }),
      );
    }
    return {
      orders,
      shiftAdjectiveIds: [],
      unlockedQuantities: [],
      newlyUnlockedWordIds: unlocks.newlyUnlockedWordIds,
      unlockedWordIds: unlocks.unlockedWordIds,
    };
  }

  // Determine the 4-6 adjective subset for this shift BEFORE constructing orders
  const shiftAdjectives: AdjectiveId[] = shiftCfg.mechanics.allowAdjectiveDrawer
    ? computeShiftAdjectives([], shiftCfg.globalIndex, unlocks.unlockedAdjectives)
    : [];

  const orders: CustomerOrder[] = [];
  let coupleCounter = 0;
  let wordCursor = 0;

  const nextWord = (avoidId?: string): VocabWord => {
    for (let attempt = 0; attempt < 5; attempt++) {
      const wid = selectedWordIds[(wordCursor + attempt) % selectedWordIds.length];
      const w = byId.get(wid);
      if (w && w.id !== avoidId) {
        wordCursor += attempt + 1;
        return w;
      }
    }
    const fallback = byId.get(selectedWordIds[wordCursor % selectedWordIds.length]) ?? catalog[0];
    wordCursor++;
    return fallback;
  };

  let i = 0;
  while (orders.length < totalCustomers) {
    const canPairCouple =
      shiftCfg.mechanics.enablePairedCouples &&
      orders.length + 1 < totalCustomers &&
      i > 0 &&
      i % 5 === 2;

    if (canPairCouple) {
      const pairId = `couple-${Date.now()}-${++coupleCounter}`;
      const wLeft = nextWord();
      const wRight = nextWord(wLeft.id);
      const qtyLeft =
        isQuantityAllowed(wLeft) &&
        shiftCfg.mechanics.allowQuantityDrawer &&
        Math.random() < 0.35
          ? chooseOrderQuantity(unlocks.unlockedQuantities)
          : 1;
      const adjLeft =
        wLeft.kind !== 'infinitive' &&
        shiftAdjectives.length > 0 &&
        Math.random() < 0.45
          ? pickRandom(shiftAdjectives)
          : undefined;
      const qtyRight =
        isQuantityAllowed(wRight) &&
        shiftCfg.mechanics.allowQuantityDrawer &&
        Math.random() < 0.35
          ? chooseOrderQuantity(unlocks.unlockedQuantities)
          : 1;
      const adjRight =
        wRight.kind !== 'infinitive' &&
        shiftAdjectives.length > 0 &&
        Math.random() < 0.45
          ? pickRandom(shiftAdjectives)
          : undefined;

      const isWeddingPair = shiftCfg.chapterId === 7 && coupleCounter === 1;
      orders.push(
        makeOrderFromItems({
          items: [buildOrderItem(0, wLeft, progressMap, qtyLeft, adjLeft, i)],
          characterId: isWeddingPair ? 'sofia-e-luca' : pickCharacterForOrder(shiftCfg.chapterId, { idx: i }),
          catalogById: byId,
          mattoDailyWordId,
          mattoDailyAlreadyClaimed,
          allowVipAudio: false,
          couplePairId: pairId,
          coupleRole: 'left',
        }),
        makeOrderFromItems({
          items: [buildOrderItem(0, wRight, progressMap, qtyRight, adjRight, i + 1)],
          characterId: pickCharacterForOrder(shiftCfg.chapterId, { idx: i + 1 }),
          catalogById: byId,
          mattoDailyWordId,
          mattoDailyAlreadyClaimed,
          allowVipAudio: false,
          couplePairId: pairId,
          coupleRole: 'right',
        }),
      );
      i += 2;
      continue;
    }

    const word1 = nextWord(orders[orders.length - 1]?.wordId);
    const isInf1 = word1.kind === 'infinitive';
    const allowQty1 = isQuantityAllowed(word1);

    // Ensure new Shift 1.2 / 2.2 / 3.2 numbers and new Shift adjectives appear nicely
    const forceNewQty =
      shiftCfg.newQuantities.length > 0 && i % 2 === 1 && allowQty1;
    const forceNewAdj =
      shiftCfg.newAdjectives.length > 0 && i % 2 === 1 && !isInf1;

    let qty1: OrderQuantity = 1;
    if (allowQty1 && shiftCfg.mechanics.allowQuantityDrawer) {
      if (forceNewQty) {
        qty1 = shiftCfg.newQuantities[i % shiftCfg.newQuantities.length];
      } else if (Math.random() < (shiftCfg.globalIndex === 2 ? 0.55 : 0.32)) {
        qty1 = chooseOrderQuantity(unlocks.unlockedQuantities);
      }
    }

    let adj1: string | undefined;
    if (!isInf1 && shiftAdjectives.length > 0) {
      if (forceNewAdj) {
        adj1 = shiftCfg.newAdjectives[i % shiftCfg.newAdjectives.length];
      } else if (Math.random() < 0.36) {
        adj1 = pickRandom(shiftAdjectives);
      }
    }

    const item1 = buildOrderItem(0, word1, progressMap, qty1, adj1, i);
    const items: OrderItemSpec[] = [item1];

    // Dual-Item Order (Shift 3.4+)
    const wantDual =
      shiftCfg.mechanics.enableDualOrders &&
      !isInf1 &&
      i > 0 &&
      Math.random() < (shiftCfg.mechanics.enableComboHarmony ? 0.34 : 0.24);

    if (wantDual) {
      const word2 = nextWord(word1.id);
      const isInf2 = word2.kind === 'infinitive';
      const qty2: OrderQuantity =
        isQuantityAllowed(word2) &&
        shiftCfg.mechanics.allowQuantityDrawer &&
        Math.random() < 0.28
          ? chooseOrderQuantity(unlocks.unlockedQuantities)
          : 1;
      const adj2: string | undefined =
        !isInf2 && shiftAdjectives.length > 0 && Math.random() < 0.32
          ? pickRandom(shiftAdjectives)
          : undefined;
      items.push(buildOrderItem(1, word2, progressMap, qty2, adj2, i + 1));
    }

    const isRainSmudged =
      shiftCfg.mechanics.enableRainSmudged &&
      !isInf1 &&
      i > 0 &&
      Math.random() < 0.34;

    const isFerryHorn =
      shiftCfg.mechanics.enableFerryHorn &&
      !isRainSmudged &&
      Math.random() < 0.32;

    const charId = pickCharacterForOrder(shiftCfg.chapterId, {
      idx: i,
      preferBulk: qty1 >= 3,
      preferDual: items.length > 1,
      preferVip: shiftCfg.mechanics.enableAudioVips && item1.levelAtArrival === 3 && i % 5 === 3,
      forceGuestChance: shiftCfg.chapterId >= 2 ? 0.3 : 0,
    });

    orders.push(
      makeOrderFromItems({
        items,
        characterId: charId,
        catalogById: byId,
        mattoDailyWordId,
        mattoDailyAlreadyClaimed,
        allowVipAudio: shiftCfg.mechanics.enableAudioVips,
        isRainSmudged,
        isFerryHorn,
      }),
    );
    i++;
  }

  // Guarantee at least one plural order on shifts with the quantity drawer unlocked
  if (
    shiftCfg.mechanics.allowQuantityDrawer &&
    unlocks.unlockedQuantities.length > 0 &&
    !orders.some((o) => o.quantity > 1)
  ) {
    const candidateIdx = orders.findIndex((o) => {
      const w = byId.get(o.wordId);
      return !o.isRainSmudged && !o.isVipAudioOnly && isQuantityAllowed(w);
    });
    const fallbackIdx =
      candidateIdx >= 0
        ? candidateIdx
        : orders.findIndex((o) => isQuantityAllowed(byId.get(o.wordId)));
    if (fallbackIdx >= 0) {
      const target = orders[fallbackIdx];
      const w = byId.get(target.wordId)!;
      const qty: OrderQuantity =
        shiftCfg.newQuantities.length > 0
          ? shiftCfg.newQuantities[0]
          : chooseOrderQuantity(unlocks.unlockedQuantities);
      const updatedItems = target.items.map((it, idx) =>
        idx === 0 ? { ...it, quantity: qty } : it,
      );
      orders[fallbackIdx] = {
        ...target,
        quantity: qty,
        isVipAudioOnly: false,
        items: updatedItems,
        ...(target.isRainSmudged
          ? {
              smudgedToken: target.adjectiveId
                ? inflectAdjective(target.adjectiveId, w.gender, true)
                : w.pluralIt,
            }
          : {}),
      };
    }
  }

  return {
    orders,
    shiftAdjectiveIds: shiftAdjectives,
    unlockedQuantities: unlocks.unlockedQuantities,
    newlyUnlockedWordIds: unlocks.newlyUnlockedWordIds,
    unlockedWordIds: unlocks.unlockedWordIds,
  };
}

/**
 * Generates a refill batch for timed shifts (`ripasso_veloce`, `ora_di_punta` timed,
 * and Endless timed runs) strictly locked to the shift's existing `shiftAdjectiveIds`.
 */
export function generateTimedRefillOrders(input: {
  shiftNumber: number;
  isEndless?: boolean;
  endlessConfig?: EndlessConfig;
  catalog: VocabWord[];
  progressMap: Record<string, WordProgress>;
  unlockedWordIds: string[];
  shiftAdjectiveIds: AdjectiveId[];
  unlockedQuantities: StampQuantity[];
  mattoDailyWordId: string;
  mattoDailyAlreadyClaimed: boolean;
  count?: number;
  now?: number;
}): CustomerOrder[] {
  const {
    shiftNumber,
    isEndless = false,
    endlessConfig,
    catalog,
    progressMap,
    unlockedWordIds,
    shiftAdjectiveIds,
    unlockedQuantities,
    mattoDailyWordId,
    mattoDailyAlreadyClaimed,
    count = 8,
    now = Date.now(),
  } = input;

  const shiftCfg: CampaignShiftConfig = getShiftByGlobalIndex(
    isEndless ? 160 : shiftNumber,
  );
  const byId = new Map(catalog.map((w) => [w.id, w]));

  const pool = isEndless
    ? selectEndlessWordPool({
        catalog,
        progressMap,
        unlockedWordIds,
        targetSlots: count + 4,
        dripBonusCount: 0,
        now,
      }).selectedWordIds
    : selectShiftWordPool({
        shiftConfig: shiftCfg,
        catalog,
        progressMap,
        extraUnlockedIds: [],
        targetSlots: count + 4,
        now,
      }).selectedWordIds;

  const enableRain = isEndless
    ? Boolean(endlessConfig?.twists.rainSmudged)
    : shiftCfg.mechanics.enableRainSmudged;
  const enableFerry = isEndless
    ? Boolean(endlessConfig?.twists.ferryHorn)
    : shiftCfg.mechanics.enableFerryHorn;
  const enableCouples = isEndless
    ? Boolean(endlessConfig?.twists.pairedCouples)
    : shiftCfg.mechanics.enablePairedCouples;
  const enableVip = isEndless
    ? Boolean(endlessConfig?.twists.audioVips)
    : shiftCfg.mechanics.enableAudioVips;

  const orders: CustomerOrder[] = [];
  let coupleCounter = 0;

  for (let i = 0; i < count; i++) {
    const wid1 = pool[i % pool.length];
    const w1 = byId.get(wid1) ?? catalog[0];
    const isInf1 = w1.kind === 'infinitive';

    const qty1: OrderQuantity =
      isQuantityAllowed(w1) && unlockedQuantities.length > 0 && Math.random() < 0.32
        ? chooseOrderQuantity(unlockedQuantities)
        : 1;
    const adj1: string | undefined =
      !isInf1 && shiftAdjectiveIds.length > 0 && Math.random() < 0.36
        ? pickRandom(shiftAdjectiveIds)
        : undefined;

    const item1 = buildOrderItem(0, w1, progressMap, qty1, adj1, i);
    const items: OrderItemSpec[] = [item1];

    if (shiftCfg.mechanics.enableDualOrders && !isInf1 && Math.random() < 0.3) {
      const wid2 = pool[(i + 1) % pool.length];
      const w2 = byId.get(wid2) ?? catalog[0];
      if (w2.id !== w1.id) {
        const isInf2 = w2.kind === 'infinitive';
        const qty2: OrderQuantity =
          isQuantityAllowed(w2) && unlockedQuantities.length > 0 && Math.random() < 0.25
            ? chooseOrderQuantity(unlockedQuantities)
            : 1;
        const adj2: string | undefined =
          !isInf2 && shiftAdjectiveIds.length > 0 && Math.random() < 0.25
            ? pickRandom(shiftAdjectiveIds)
            : undefined;
        items.push(buildOrderItem(1, w2, progressMap, qty2, adj2, i + 1));
      }
    }

    const canCouple = enableCouples && i % 5 === 2 && orders.length + 1 < count;
    if (canCouple) {
      const pairId = `couple-refill-${Date.now()}-${++coupleCounter}`;
      const widRight = pool[(i + 2) % pool.length];
      const wRight = byId.get(widRight) ?? catalog[0];
      orders.push(
        makeOrderFromItems({
          items: [item1],
          characterId: pickCharacterForOrder(shiftCfg.chapterId, { idx: i, isEndless }),
          catalogById: byId,
          mattoDailyWordId,
          mattoDailyAlreadyClaimed,
          allowVipAudio: false,
          couplePairId: pairId,
          coupleRole: 'left',
        }),
        makeOrderFromItems({
          items: [buildOrderItem(0, wRight, progressMap, 1, undefined, i + 1)],
          characterId: pickCharacterForOrder(shiftCfg.chapterId, { idx: i + 1, isEndless }),
          catalogById: byId,
          mattoDailyWordId,
          mattoDailyAlreadyClaimed,
          allowVipAudio: false,
          couplePairId: pairId,
          coupleRole: 'right',
        }),
      );
      i++;
      continue;
    }

    orders.push(
      makeOrderFromItems({
        items,
        characterId: pickCharacterForOrder(shiftCfg.chapterId, { idx: i, isEndless }),
        catalogById: byId,
        mattoDailyWordId,
        mattoDailyAlreadyClaimed,
        allowVipAudio: enableVip,
        isRainSmudged: enableRain && !isInf1 && Math.random() < 0.3,
        isFerryHorn: enableFerry && Math.random() < 0.3,
      }),
    );
  }

  return orders;
}

/**
 * Generates an Endless Mode (*Mercato Infinito*) shift queue.
 */
export function generateEndlessQueue(input: {
  endlessConfig: EndlessConfig;
  catalog: VocabWord[];
  progressMap: Record<string, WordProgress>;
  unlockedWordIds: string[];
  mattoDailyWordId: string;
  mattoDailyAlreadyClaimed: boolean;
  customerCount?: number;
  now?: number;
}): {
  orders: CustomerOrder[];
  shiftAdjectiveIds: AdjectiveId[];
  unlockedQuantities: StampQuantity[];
  newlyDrippedBonusIds: string[];
} {
  const {
    endlessConfig,
    catalog,
    progressMap,
    unlockedWordIds,
    mattoDailyWordId,
    mattoDailyAlreadyClaimed,
    customerCount = endlessConfig.mode === 'timed' ? 20 : 14,
    now = Date.now(),
  } = input;

  const unlocks = computeCampaignUnlocksUpToShift(160, catalog, unlockedWordIds);
  const allAdjIds = ADJECTIVES.map((a) => a.id);
  const shuffledAdjs = [...allAdjIds].sort(() => Math.random() - 0.5);
  const shiftAdjectiveIds = shuffledAdjs.slice(0, 6);

  const { newlyDrippedBonusIds, selectedWordIds } = selectEndlessWordPool({
    catalog,
    progressMap,
    unlockedWordIds: unlocks.unlockedWordIds,
    targetSlots: customerCount + 4,
    now,
  });

  const orders = generateTimedRefillOrders({
    shiftNumber: 160,
    isEndless: true,
    endlessConfig,
    catalog,
    progressMap,
    unlockedWordIds: [...unlocks.unlockedWordIds, ...newlyDrippedBonusIds],
    shiftAdjectiveIds,
    unlockedQuantities: [2, 3, 4, 5, 6, 7, 8],
    mattoDailyWordId,
    mattoDailyAlreadyClaimed,
    count: customerCount,
    now,
  });

  // Ensure dripped bonus words are included early
  const byId = new Map(catalog.map((w) => [w.id, w]));
  newlyDrippedBonusIds.forEach((bonusId, idx) => {
    const w = byId.get(bonusId);
    if (w && orders[idx] && !orders[idx].couplePairId) {
      orders[idx] = makeOrderFromItems({
        items: [buildOrderItem(0, w, progressMap, 1)],
        characterId: pickCharacterForOrder(8, { idx, isEndless: true }),
        catalogById: byId,
        mattoDailyWordId,
        mattoDailyAlreadyClaimed,
        allowVipAudio: false,
      });
    }
  });

  void selectedWordIds;

  return {
    orders,
    shiftAdjectiveIds,
    unlockedQuantities: [2, 3, 4, 5, 6, 7, 8],
    newlyDrippedBonusIds,
  };
}

export interface QueueBuildInput {
  catalog: VocabWord[];
  progressMap: Record<string, WordProgress>;
  counterWordIds: string[];
  dayNumber: number;
  mattoDailyWordId: string;
  mattoDailyAlreadyClaimed: boolean;
  stage?: 1 | 2 | 3;
  customerCount?: number;
  now?: number;
}

/**
 * Legacy-compatible queue wrapper used by existing callers and tests.
 */
export function generateMarketDayQueue(input: QueueBuildInput): CustomerOrder[] {
  const {
    catalog,
    progressMap,
    dayNumber,
    mattoDailyWordId,
    mattoDailyAlreadyClaimed,
    customerCount,
    now,
  } = input;

  const res = generateCampaignShiftQueue({
    shiftNumber: dayNumber,
    catalog,
    progressMap,
    unlockedWordIds: Object.keys(progressMap).filter((k) => !k.startsWith('adj:')),
    mattoDailyWordId,
    mattoDailyAlreadyClaimed,
    now,
  });

  if (customerCount && customerCount < res.orders.length) {
    return res.orders.slice(0, customerCount);
  }
  const shiftCfg = getShiftConfig(dayNumber);
  void shiftCfg;
  return res.orders;
}
