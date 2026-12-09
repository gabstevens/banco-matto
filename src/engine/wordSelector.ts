import type { AdjectiveId } from '../data/adjectives';
import {
  ALL_SHIFTS,
  getShiftByGlobalIndex,
  type CampaignShiftConfig,
} from '../data/campaign';
import type { OrderQuantity, StampQuantity, VocabWord, WordProgress } from '../types/game';

export interface CampaignUnlocksSnapshot {
  unlockedWordIds: string[];
  unlockedNounIds: string[];
  unlockedInfinitiveIds: string[];
  newlyUnlockedWordIds: string[];
  newlyUnlockedNounIds: string[];
  newlyUnlockedInfinitiveIds: string[];
  recentWordIds: string[];
  earlierWordIds: string[];
  unlockedAdjectives: AdjectiveId[];
  unlockedQuantities: StampQuantity[];
  maxQuantity: OrderQuantity;
}

/**
 * Deterministically walks shifts 1..globalShiftIndex using the ordered catalog
 * (no hardcoded chapterId/shiftId on words), honoring optional pinnedUnlocks
 * and auto-pulling remaining quotas from the top of the priority-ordered catalog.
 */
export function computeCampaignUnlocksUpToShift(
  globalShiftIndex: number,
  catalog: VocabWord[],
  extraUnlockedIds: string[] = [],
): CampaignUnlocksSnapshot {
  const targetShift = getShiftByGlobalIndex(globalShiftIndex);
  const nouns = catalog.filter((w) => w.kind !== 'infinitive');
  const byId = new Map(catalog.map((w) => [w.id, w]));

  const unlockedNouns: string[] = [];
  const unlockedNounsSet = new Set<string>();
  const unlockedInfinitives: string[] = [];
  const unlockedInfinitivesSet = new Set<string>();
  const unlockedAdjectives: AdjectiveId[] = [];
  const unlockedAdjSet = new Set<AdjectiveId>();
  const unlockedQtySet = new Set<StampQuantity>();

  let prevNounCount = 0;
  let prevInfCount = 0;
  let nounCursor = 0;

  for (const shift of ALL_SHIFTS) {
    if (shift.globalIndex > targetShift.globalIndex) break;

    if (shift.globalIndex === targetShift.globalIndex) {
      prevNounCount = unlockedNouns.length;
      prevInfCount = unlockedInfinitives.length;
    }

    let addedNounsThisShift = 0;
    for (const pinnedId of shift.pinnedWordUnlocks) {
      const w = byId.get(pinnedId);
      if (w && w.kind !== 'infinitive' && !unlockedNounsSet.has(pinnedId)) {
        unlockedNounsSet.add(pinnedId);
        unlockedNouns.push(pinnedId);
        addedNounsThisShift++;
      }
    }

    while (addedNounsThisShift < shift.newNounQuota && nounCursor < nouns.length) {
      const cand = nouns[nounCursor++];
      if (!unlockedNounsSet.has(cand.id)) {
        unlockedNounsSet.add(cand.id);
        unlockedNouns.push(cand.id);
        addedNounsThisShift++;
      }
    }

    for (const infId of shift.newInfinitives) {
      if (byId.has(infId) && !unlockedInfinitivesSet.has(infId)) {
        unlockedInfinitivesSet.add(infId);
        unlockedInfinitives.push(infId);
      }
    }

    for (const adjId of shift.newAdjectives) {
      if (!unlockedAdjSet.has(adjId)) {
        unlockedAdjSet.add(adjId);
        unlockedAdjectives.push(adjId);
      }
    }

    for (const q of shift.newQuantities) {
      if (q >= 2 && q <= 8) {
        unlockedQtySet.add(q as StampQuantity);
      }
    }
  }

  const newlyUnlockedNounIds = unlockedNouns.slice(prevNounCount);
  const newlyUnlockedInfinitiveIds = unlockedInfinitives.slice(prevInfCount);
  const newlyUnlockedWordIds = [...newlyUnlockedNounIds, ...newlyUnlockedInfinitiveIds];

  const campaignWordIds = [...unlockedNouns, ...unlockedInfinitives];
  const recentWindowSize = Math.min(
    campaignWordIds.length,
    Math.max(6, Math.round(campaignWordIds.length * 0.25)),
  );
  const splitIdx = Math.max(0, campaignWordIds.length - recentWindowSize);
  const recentWordIds = campaignWordIds.slice(splitIdx);
  const earlierCampaignWordIds = campaignWordIds.slice(0, splitIdx);

  // Merge any extra unlocked words (e.g. discovered via Magic Register search or Endless mode)
  const extraAddedIds: string[] = [];
  for (const extraId of extraUnlockedIds) {
    const w = byId.get(extraId);
    if (!w) continue;
    if (w.kind === 'infinitive') {
      if (!unlockedInfinitivesSet.has(extraId)) {
        unlockedInfinitivesSet.add(extraId);
        unlockedInfinitives.push(extraId);
        extraAddedIds.push(extraId);
      }
    } else if (!unlockedNounsSet.has(extraId)) {
      unlockedNounsSet.add(extraId);
      unlockedNouns.push(extraId);
      extraAddedIds.push(extraId);
    }
  }

  const unlockedWordIds = [...unlockedNouns, ...unlockedInfinitives];
  const earlierWordIds = [...extraAddedIds, ...earlierCampaignWordIds];

  const unlockedQuantities = Array.from(unlockedQtySet).sort(
    (a, b) => a - b,
  ) as StampQuantity[];

  return {
    unlockedWordIds,
    unlockedNounIds: unlockedNouns,
    unlockedInfinitiveIds: unlockedInfinitives,
    newlyUnlockedWordIds,
    newlyUnlockedNounIds,
    newlyUnlockedInfinitiveIds,
    recentWordIds,
    earlierWordIds,
    unlockedAdjectives,
    unlockedQuantities,
    maxQuantity: targetShift.mechanics.maxQuantity,
  };
}

function masterySortScore(
  wordId: string,
  progressMap: Record<string, WordProgress>,
  now: number,
): number {
  const prog = progressMap[wordId];
  if (!prog) return -1000;
  const dueBonus = prog.nextReviewAt <= now ? -120 : 0;
  return prog.level * 100 + prog.timesCorrect * 5 - prog.timesWrong * 12 + dueBonus;
}

export interface ShiftWordPoolResult {
  unlocks: CampaignUnlocksSnapshot;
  selectedWordIds: string[];
}

/**
 * Selects words for a campaign shift:
 * - Newly unlocked words appear 2-3x inside their intro shift
 * - Blends ~70% recently unlocked words with ~30% earlier words weighted by lowest mastery
 */
export function selectShiftWordPool(input: {
  shiftConfig: CampaignShiftConfig;
  catalog: VocabWord[];
  progressMap: Record<string, WordProgress>;
  extraUnlockedIds?: string[];
  targetSlots: number;
  now?: number;
}): ShiftWordPoolResult {
  const {
    shiftConfig,
    catalog,
    progressMap,
    extraUnlockedIds = [],
    targetSlots,
    now = Date.now(),
  } = input;

  const unlocks = computeCampaignUnlocksUpToShift(
    shiftConfig.globalIndex,
    catalog,
    extraUnlockedIds,
  );

  const selected: string[] = [];

  // 1. Guarantee each newly unlocked item appears 2-3x inside its intro shift
  for (const newId of unlocks.newlyUnlockedWordIds) {
    if (selected.length < targetSlots) selected.push(newId);
  }
  for (const newId of unlocks.newlyUnlockedWordIds) {
    if (selected.length < targetSlots) selected.push(newId);
  }
  if (shiftConfig.globalIndex <= 3) {
    for (const newId of unlocks.newlyUnlockedWordIds) {
      if (selected.length < targetSlots) selected.push(newId);
    }
  }

  const recentSet = new Set(unlocks.recentWordIds);
  const recentPool = [...unlocks.recentWordIds].sort(
    (a, b) => masterySortScore(a, progressMap, now) - masterySortScore(b, progressMap, now),
  );
  const earlierPool = [...unlocks.earlierWordIds].sort(
    (a, b) => masterySortScore(a, progressMap, now) - masterySortScore(b, progressMap, now),
  );

  let recentCursor = 0;
  let earlierCursor = 0;

  while (selected.length < targetSlots) {
    const remaining = targetSlots - selected.length;
    const recentTarget = Math.round(targetSlots * 0.7);
    const currentRecentCount = selected.filter((id) => recentSet.has(id)).length;
    const wantEarlier =
      earlierPool.length > 0 &&
      (currentRecentCount >= recentTarget ||
        (selected.length % 10 === 2 || selected.length % 10 === 6 || selected.length % 10 === 9));

    let nextId: string | undefined;
    if (wantEarlier && earlierPool.length > 0) {
      nextId = earlierPool[earlierCursor % earlierPool.length];
      earlierCursor++;
    } else if (recentPool.length > 0) {
      nextId = recentPool[recentCursor % recentPool.length];
      recentCursor++;
    } else if (earlierPool.length > 0) {
      nextId = earlierPool[earlierCursor % earlierPool.length];
      earlierCursor++;
    } else if (unlocks.unlockedWordIds.length > 0) {
      nextId = unlocks.unlockedWordIds[selected.length % unlocks.unlockedWordIds.length];
    } else if (catalog.length > 0) {
      nextId = catalog[selected.length % catalog.length].id;
    }

    if (!nextId) break;
    // Avoid back-to-back identical word when alternatives exist
    if (
      remaining > 1 &&
      selected[selected.length - 1] === nextId &&
      unlocks.unlockedWordIds.length > 1
    ) {
      const alt =
        recentPool.find((id) => id !== nextId) ??
        earlierPool.find((id) => id !== nextId) ??
        nextId;
      selected.push(alt);
    } else {
      selected.push(nextId);
    }
  }

  return {
    unlocks,
    selectedWordIds: selected,
  };
}

export interface EndlessWordPoolResult {
  newlyDrippedBonusIds: string[];
  selectedWordIds: string[];
}

/**
 * Endless Mode (*Mercato Infinito*):
 * Unlocks 2-3 still-locked bonus catalog words per run (until catalog is exhausted),
 * blended with lowest-mastery and overdue (`nextReviewAt <= now`) words across the catalog.
 */
export function selectEndlessWordPool(input: {
  catalog: VocabWord[];
  progressMap: Record<string, WordProgress>;
  unlockedWordIds: string[];
  targetSlots: number;
  dripBonusCount?: number;
  now?: number;
}): EndlessWordPoolResult {
  const {
    catalog,
    progressMap,
    unlockedWordIds,
    targetSlots,
    dripBonusCount = 3,
    now = Date.now(),
  } = input;
  const unlockedSet = new Set([
    ...unlockedWordIds,
    ...Object.keys(progressMap).filter((k) => !k.startsWith('adj:')),
  ]);

  const lockedBonus = catalog.filter((w) => !unlockedSet.has(w.id));
  const newlyDrippedBonusIds =
    dripBonusCount > 0 ? lockedBonus.slice(0, dripBonusCount).map((w) => w.id) : [];

  const reviewPool = catalog
    .filter((w) => unlockedSet.has(w.id))
    .map((w) => w.id)
    .sort((a, b) => masterySortScore(a, progressMap, now) - masterySortScore(b, progressMap, now));

  const selected: string[] = [];
  for (const bonusId of newlyDrippedBonusIds) {
    if (selected.length < targetSlots) selected.push(bonusId);
    if (selected.length < targetSlots) selected.push(bonusId);
  }

  let cursor = 0;
  const fallbackPool = reviewPool.length > 0 ? reviewPool : catalog.map((w) => w.id);
  while (selected.length < targetSlots && fallbackPool.length > 0) {
    const idx = cursor < fallbackPool.length ? cursor : cursor % fallbackPool.length;
    selected.push(fallbackPool[idx]);
    cursor++;
  }

  return {
    newlyDrippedBonusIds,
    selectedWordIds: selected,
  };
}
