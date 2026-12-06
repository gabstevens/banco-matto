import {
  adjProgressKey,
  STAGE_2_PLURAL_IDS,
  STAGE_3_PAIRS,
  STAGE_3_PLURAL_ADJ_ORDERS,
} from '../data/adjectives';
import { generateCustomerAppearance } from '../data/customers';
import { getShiftConfig } from '../data/shifts';
import type {
  CustomerOrder,
  MasteryLevel,
  OrderQuantity,
  VocabWord,
  WordProgress,
} from '../types/game';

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

export const DAY_1_STARTER_IDS = ['pizza', 'mela', 'gatto', 'caffe'];

export function getMaxConcurrentCustomers(
  shiftOrDayNumber: number,
  resolvedCount: number,
): 1 | 2 | 3 {
  const cfg = getShiftConfig(shiftOrDayNumber);
  if (shiftOrDayNumber <= 1 && resolvedCount < 2) {
    return 1;
  }
  if (resolvedCount >= cfg.rushFromResolved) {
    return 3;
  }
  return 2;
}

export function isRushWave(shiftOrDayNumber: number, resolvedCount: number): boolean {
  return getMaxConcurrentCustomers(shiftOrDayNumber, resolvedCount) === 3;
}

export function computeInitialPatienceMs(
  order: CustomerOrder,
  isOnCounter: boolean,
  shiftNumber: number,
): number {
  let ms = isOnCounter ? 36000 : 46000;
  if (order.levelAtArrival === 0 || order.adjectiveLevelAtArrival === 0) ms += 18000;
  if (order.quantity > 1) ms += 5000 + order.quantity * 2500;
  if (order.adjectiveId) ms += 9000;
  if (order.isMattoDaily) ms += 12000;
  if (shiftNumber <= 1) ms = Math.round(ms * 1.35);
  return ms;
}

export function computeShiftStars(
  servedCount: number,
  totalCustomers: number,
  walkedOffCount: number,
): 1 | 2 | 3 {
  if (walkedOffCount === 0 && servedCount >= totalCustomers) return 3;
  if (totalCustomers > 0 && servedCount / totalCustomers >= 0.78) return 2;
  return 1;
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

function makeOrder(
  word: VocabWord,
  progressMap: Record<string, WordProgress>,
  mattoDailyWordId: string,
  mattoDailyAlreadyClaimed: boolean,
  idx: number,
  quantity: OrderQuantity = 1,
  adjectiveId?: string,
): CustomerOrder {
  const prog = progressMap[word.id];
  const level: MasteryLevel = prog?.level ?? 0;
  const adjectiveLevelAtArrival: MasteryLevel | undefined = adjectiveId
    ? (progressMap[adjProgressKey(adjectiveId)]?.level ?? 0)
    : undefined;
  const isVipAudioOnly =
    level === 3 &&
    quantity === 1 &&
    (!adjectiveId || adjectiveLevelAtArrival === 3);
  return {
    orderId: `ord-${Date.now()}-${idx}-${word.id}`,
    wordId: word.id,
    quantity,
    adjectiveId,
    levelAtArrival: level,
    ...(adjectiveLevelAtArrival !== undefined ? { adjectiveLevelAtArrival } : {}),
    isVipAudioOnly,
    isMattoDaily: word.id === mattoDailyWordId && !mattoDailyAlreadyClaimed,
    appearance: generateCustomerAppearance(word.voiceGender, isVipAudioOnly, idx + 1),
  };
}

function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Generates a Market Shift queue weighted toward:
 * - ~50% counter items (fast tactile flow)
 * - ~30% due/seen off-counter reviews (Magic Register recall)
 * - ~20% brand-new words (capped strictly at 2 new words per shift)
 * Plus Stage 2 plural multiples and Stage 3 color/hot adjectives when unlocked.
 */
export function generateMarketDayQueue(input: QueueBuildInput): CustomerOrder[] {
  const {
    catalog,
    progressMap,
    counterWordIds,
    dayNumber,
    mattoDailyWordId,
    mattoDailyAlreadyClaimed,
    now = Date.now(),
  } = input;

  const shiftCfg = getShiftConfig(dayNumber);
  const stage = input.stage ?? shiftCfg.stage;
  const totalCustomers = input.customerCount ?? shiftCfg.customerCount;
  const byId = new Map(catalog.map((w) => [w.id, w]));

  // Friendly Shift 1 onboarding arc
  if (dayNumber === 1 && Object.keys(progressMap).length === 0) {
    const day1Ids = [
      'pizza',
      'gatto',
      'ombrello',
      'mela',
      'chiave',
      'caffe',
      'ombrello',
      mattoDailyWordId && byId.has(mattoDailyWordId) ? mattoDailyWordId : 'fragola',
    ];
    return day1Ids
      .map((id) => byId.get(id))
      .filter((w): w is VocabWord => Boolean(w))
      .map((w, idx) =>
        makeOrder(w, progressMap, mattoDailyWordId, mattoDailyAlreadyClaimed, idx),
      );
  }

  const counterSet = new Set(counterWordIds);
  const seenWords = catalog.filter((w) => Boolean(progressMap[w.id]));
  const unseenWords = catalog
    .filter((w) => !progressMap[w.id])
    .sort((a, b) => a.tier - b.tier || (a.matto === b.matto ? 0 : a.matto ? 1 : -1));

  // New words budget: max 2 per shift
  const pickedNewIds: string[] = [];
  if (!mattoDailyAlreadyClaimed && !progressMap[mattoDailyWordId]) {
    pickedNewIds.push(mattoDailyWordId);
  }
  for (const cand of unseenWords) {
    if (pickedNewIds.length >= 2) break;
    if (!pickedNewIds.includes(cand.id)) {
      pickedNewIds.push(cand.id);
    }
  }

  const reviewCandidates = seenWords
    .filter((w) => !counterSet.has(w.id))
    .sort((a, b) => {
      const pa = progressMap[a.id];
      const pb = progressMap[b.id];
      const aDue = pa.nextReviewAt <= now ? 0 : 1;
      const bDue = pb.nextReviewAt <= now ? 0 : 1;
      if (aDue !== bDue) return aDue - bDue;
      return pa.nextReviewAt - pb.nextReviewAt;
    });

  const counterCandidates = counterWordIds
    .map((id) => byId.get(id))
    .filter((w): w is VocabWord => Boolean(w));

  const chosenSpecs: Array<{
    word: VocabWord;
    quantity: OrderQuantity;
    adjectiveId?: string;
  }> = [];
  const simulatedCounter = new Set(counterWordIds);
  let newUsed = 0;
  const newAdjsUsed = new Set<string>();
  let pluralIdx = 0;
  let usedPluralAdj = false;
  const PLURAL_QTYS: readonly OrderQuantity[] = [2, 3, 4];

  const mattoSlot = !mattoDailyAlreadyClaimed ? Math.min(totalCustomers - 1, 5) : -1;
  const pluralSlots =
    stage === 2
      ? new Set([1, 4, 7])
      : stage >= 3
        ? new Set([2, 6])
        : new Set<number>();
  const adjSlots = stage >= 3 ? new Set([1, 4, 8]) : new Set<number>();

  for (let i = 0; i < totalCustomers; i++) {
    const prevId = chosenSpecs[i - 1]?.word.id;
    let picked: VocabWord | undefined;
    let quantity: OrderQuantity = 1;
    let adjectiveId: string | undefined;

    if (i === mattoSlot && byId.has(mattoDailyWordId) && prevId !== mattoDailyWordId) {
      picked = byId.get(mattoDailyWordId);
      if (picked && !progressMap[picked.id]) newUsed += 1;
    } else if (adjSlots.has(i)) {
      const validPairs = STAGE_3_PAIRS.filter(
        (p) => p.wordId !== prevId && byId.has(p.wordId),
      );
      let pool = validPairs;
      if (newAdjsUsed.size < 2) {
        const unseenNew = validPairs.filter(
          (p) =>
            !progressMap[adjProgressKey(p.adjectiveId)] &&
            !newAdjsUsed.has(p.adjectiveId),
        );
        if (unseenNew.length > 0) pool = unseenNew;
      } else {
        const seenOrIntroduced = validPairs.filter(
          (p) =>
            Boolean(progressMap[adjProgressKey(p.adjectiveId)]) ||
            newAdjsUsed.has(p.adjectiveId),
        );
        if (seenOrIntroduced.length > 0) pool = seenOrIntroduced;
      }
      const pair = pickRandom(pool.length > 0 ? pool : STAGE_3_PAIRS);
      picked = byId.get(pair.wordId);
      adjectiveId = pair.adjectiveId;
      if (!progressMap[adjProgressKey(pair.adjectiveId)]) {
        newAdjsUsed.add(pair.adjectiveId);
      }
      if (picked && !progressMap[picked.id] && newUsed < 2) newUsed += 1;
    } else if (pluralSlots.has(i)) {
      if (dayNumber >= 7 && !usedPluralAdj) {
        const validPlAdj = STAGE_3_PLURAL_ADJ_ORDERS.filter(
          (o) =>
            o.wordId !== prevId &&
            byId.has(o.wordId) &&
            (Boolean(progressMap[adjProgressKey(o.adjectiveId)]) ||
              newAdjsUsed.has(o.adjectiveId) ||
              newAdjsUsed.size < 2),
        );
        const plAdj = pickRandom(
          validPlAdj.length > 0 ? validPlAdj : STAGE_3_PLURAL_ADJ_ORDERS,
        );
        picked = byId.get(plAdj.wordId);
        quantity = plAdj.quantity;
        adjectiveId = plAdj.adjectiveId;
        if (!progressMap[adjProgressKey(plAdj.adjectiveId)]) {
          newAdjsUsed.add(plAdj.adjectiveId);
        }
        usedPluralAdj = true;
        pluralIdx++;
      } else {
        const pluralPool = STAGE_2_PLURAL_IDS.filter(
          (id) => id !== prevId && byId.has(id),
        );
        const pid = pickRandom(
          pluralPool.length > 0 ? pluralPool : STAGE_2_PLURAL_IDS,
        );
        picked = byId.get(pid);
        quantity =
          stage === 2 ? PLURAL_QTYS[pluralIdx++ % 3] : pickRandom(PLURAL_QTYS);
      }
      if (picked && !progressMap[picked.id] && newUsed < 2) newUsed += 1;
    } else {
      const roll = Math.random();
      const wantCounter = i === 0 || roll < 0.5;
      const wantReview = !wantCounter && roll < 0.82;

      if (wantCounter) {
        const pool = Array.from(simulatedCounter)
          .map((id) => byId.get(id))
          .filter((w): w is VocabWord => Boolean(w))
          .filter((w) => w.id !== prevId);
        if (pool.length > 0) picked = pickRandom(pool);
      }

      if (!picked && wantReview) {
        const duePool = reviewCandidates.filter(
          (w) => w.id !== prevId && !chosenSpecs.some((c) => c.word.id === w.id),
        );
        if (duePool.length > 0) {
          picked = duePool[0];
        } else {
          const fallbackSeen = seenWords.filter((w) => w.id !== prevId);
          if (fallbackSeen.length > 0) picked = pickRandom(fallbackSeen);
        }
      }

      if (!picked && newUsed < 2) {
        const nextNewId = pickedNewIds.find(
          (id) => id !== prevId && !chosenSpecs.some((c) => c.word.id === id),
        );
        if (nextNewId) {
          picked = byId.get(nextNewId);
          newUsed += 1;
        }
      }

      if (!picked) {
        const fallback = [
          ...reviewCandidates,
          ...counterCandidates,
          ...seenWords,
          ...catalog,
        ].filter((w) => w.id !== prevId);
        picked = pickRandom(fallback.slice(0, Math.max(1, Math.min(8, fallback.length))));
      }
    }

    if (picked) {
      chosenSpecs.push({ word: picked, quantity, adjectiveId });
      simulatedCounter.add(picked.id);
      if (simulatedCounter.size > 6) {
        const first = simulatedCounter.values().next().value;
        if (first && first !== picked.id) simulatedCounter.delete(first);
      }
    }
  }

  return chosenSpecs.map((spec, idx) =>
    makeOrder(
      spec.word,
      progressMap,
      mattoDailyWordId,
      mattoDailyAlreadyClaimed,
      idx,
      spec.quantity,
      spec.adjectiveId,
    ),
  );
}
