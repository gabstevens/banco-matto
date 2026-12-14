import { create } from 'zustand';
import {
  ADJECTIVES_BY_ID,
  adjProgressKey,
  type AdjectiveId,
  formatAdjectiveWrongPrefix,
  formatOrderFullItalian,
  formatPrepSlotBilingual,
  formatQuantityWrongReaction,
  formatUnwantedAdjectiveReaction,
  getOrderAudioClipId,
  inflectAdjective,
} from '../data/adjectives';
import {
  getShiftByGlobalIndex,
  type ShiftMechanicsConfig,
} from '../data/campaign';
import { COMIC_BEAT_BY_SHIFT_ID, COMIC_BEATS_BY_ID } from '../data/comics';
import { ECONOMY_CONFIG } from '../data/economyConfig';
import { DEFAULT_EQUIPMENT_LEVELS } from '../data/equipment';
import {
  getPiazzaForChapter,
  getUnlockedPiazzaIdsForProfile,
  isChapterUnlockedForProfile,
  isPiazzaUnlockedForProfile,
  PIAZZA_DECORATIONS_BY_ID,
  resolveGameplayPiazzaId,
} from '../data/piazzas';
import { getPrepSlotCapacity } from '../data/shifts';
import { SOUVENIR_BY_CHAPTER, STALL_UPGRADES } from '../data/upgrades';
import { CATALOG, CATALOG_BY_ID, isQuantityAllowed } from '../data/vocab';
import {
  DEFAULT_PROFILE,
  loadOrInitState,
  saveProfile,
  saveWordProgress,
} from '../db/database';
import { soundEngine } from '../engine/audio';
import {
  type ActiveEconomyPerks,
  computeActivePerks,
  computeOrderPayout,
  computeShiftCompletionBonus,
  getEquipmentNextTier,
  isUpgradeChapterUnlocked,
} from '../engine/economy';
import { formatWrongReaction } from '../engine/italian';
import { getLocalDateKey, pickMattoWordOfTheDay } from '../engine/mattoDaily';
import {
  computeInitialPatienceMs,
  computeProgressUpdate,
  computeShiftStars,
  generateCampaignShiftQueue,
  generateEndlessQueue,
  generateTimedRefillOrders,
  getMaxConcurrentCustomers,
} from '../engine/scheduler';
import { telemetry } from '../engine/telemetry';
import { computeCampaignUnlocksUpToShift } from '../engine/wordSelector';
import type {
  ActiveCustomer,
  ArmedTool,
  CustomerOrder,
  DaySummary,
  DayWordResult,
  EndlessConfig,
  EquipmentTrackId,
  OrderItemSpec,
  OrderQuantity,
  PiazzaSlot,
  PlayerProfile,
  PrepSlotItem,
  ShiftMode,
  StampQuantity,
  WordProgress,
} from '../types/game';
import type {
  ConjureMeta,
  ExpectedItemSnapshot,
  InteractionMethod,
  StampRejectReason,
} from '../types/telemetry';

export { CATALOG, CATALOG_BY_ID };

const LANES: readonly (0 | 1 | 2)[] = [1, 0, 2];
const DEFAULT_SHIFT_ADJECTIVES: AdjectiveId[] = [
  'rosso',
  'grande',
  'caldo',
  'freddo',
  'rotto',
  'nuovo',
];
let slotSeq = 0;

export type BubbleStage = 'asking' | 'correct' | 'wrong';
export type HubView = 'banco' | 'map' | 'dictionary';
export type AppView = HubView | 'settings';

const DEFAULT_ENDLESS_CONFIG: EndlessConfig = {
  piazzaId: 'piazza-delle-stelle',
  mode: 'customers',
  twists: {
    rainSmudged: false,
    ferryHorn: false,
    pairedCouples: false,
    audioVips: true,
  },
};

interface GameState {
  hydrated: boolean;
  stallOpened: boolean;
  isPlayingShift: boolean;
  activeView: AppView;
  previousHubView: HubView;
  activeShiftNumber: number;
  activeShiftId: string;
  activeChapterId: number;
  shiftMode: ShiftMode;
  shiftTimeRemainingMs: number;
  shiftDurationMs: number;
  isEndlessRun: boolean;
  endlessConfig: EndlessConfig;
  activeMechanics: ShiftMechanicsConfig;
  unlockedShiftQuantities: StampQuantity[];
  profile: PlayerProfile;
  progressMap: Record<string, WordProgress>;

  mattoDailyWordId: string;
  pendingQueue: CustomerOrder[];
  activeCustomers: ActiveCustomer[];
  focusedOrderId: string | null;
  prepSlots: (PrepSlotItem | null)[];
  shiftAdjectiveIds: AdjectiveId[];
  armedTool: ArmedTool | null;
  rejectedStampSlotId: string | null;
  rejectedStampSeq: number;

  totalOrdersToday: number;
  servedCountToday: number;
  walkedOffCountToday: number;
  spawnCooldownMs: number;
  modalPaused: boolean;

  pendingComicBeatId: string | null;
  pendingPostComicAction: 'start-shift' | 'show-summary' | null;
  replayingComicBeatId: string | null;

  combo: number;
  bestComboToday: number;
  coinsEarnedToday: number;
  harmonyCountToday: number;
  coupleBonusCountToday: number;
  comboShieldUsedToday: boolean;
  harmonyBannerText: string | null;
  dayResults: DayWordResult[];
  pendingSummaryAfterComic: DaySummary | null;
  daySummary: DaySummary | null;

  registerOpen: boolean;
  bellRinging: boolean;
  liveAnnouncement: string;

  hydrate: () => Promise<void>;
  openStall: () => void;
  setActiveView: (view: AppView) => void;
  toggleSettings: () => void;
  setRegisterOpen: (open: boolean) => void;
  setModalPaused: (paused: boolean) => void;
  selectQuantityStamp: (quantity: StampQuantity) => void;
  selectAdjectiveStamp: (adjectiveId: AdjectiveId) => void;
  applyQuantityStampToSlot: (
    slotId: string,
    quantity: StampQuantity,
    interactionMethod?: InteractionMethod,
  ) => void;
  applyAdjectiveStampToSlot: (
    slotId: string,
    adjectiveId: string,
    interactionMethod?: InteractionMethod,
  ) => void;
  toggleWrapTool: () => void;
  toggleDiscardTool: () => void;
  clearArmedTool: () => void;
  tapPrepSlot: (slotId: string) => void;
  wrapPrepSlot: (slotId: string, interactionMethod?: InteractionMethod) => void;
  discardPrepSlot: (slotId: string, interactionMethod?: InteractionMethod) => void;
  focusCustomer: (orderId: string) => void;
  wipeSmudge: (orderId: string) => void;
  tickTimers: (dtMs: number) => void;
  replayAudio: (slow?: boolean, orderId?: string) => void;
  peekOrHintBubble: (orderId?: string) => void;
  conjureWord: (
    wordId: string,
    quantity?: OrderQuantity,
    adjectiveId?: string,
    meta?: ConjureMeta,
  ) => boolean;
  deliverItem: (slotId: string, targetOrderId?: string) => void;
  startShift: (shiftNumber: number, options?: { skipComic?: boolean }) => void;
  startEndlessRun: (config: EndlessConfig) => void;
  exitShiftToMap: () => void;
  startNextDay: () => void;
  buyOrEquipUpgrade: (upgradeId: string) => Promise<void>;
  buyEquipmentTier: (trackId: EquipmentTrackId) => Promise<void>;
  buyOrEquipPiazzaDecoration: (
    piazzaId: string,
    slot: PiazzaSlot,
    decorationId: string,
  ) => Promise<void>;
  dismissComicBeat: () => void;
  openComicBeatReplay: (beatId: string) => void;
  closeComicBeatReplay: () => void;
  dismissDaySummary: () => void;
}

function makePrepSlotItem(
  wordId: string,
  slotIndex: 0 | 1,
  quantity: OrderQuantity = 1,
  adjectiveId?: string,
  isUnexpected = false,
): PrepSlotItem {
  const now = Date.now();
  return {
    slotId: `slot-${wordId}-${now}-${++slotSeq}`,
    slotIndex,
    wordId,
    variantIndex: Math.floor(Math.random() * 3),
    quantity,
    ...(adjectiveId ? { adjectiveId } : {}),
    isBoxed: false,
    addedAt: now,
    lastUsedAt: now,
    isNewConjure: true,
    isUnexpected,
  };
}

function createEmptyPrepSlots(shiftNumber: number): (PrepSlotItem | null)[] {
  const cap = getPrepSlotCapacity(shiftNumber);
  return Array.from({ length: cap }, () => null);
}

function getNormalizedItems(order: CustomerOrder): OrderItemSpec[] {
  if (order.items && order.items.length > 0) return order.items;
  return [
    {
      itemIndex: 0,
      wordId: order.wordId,
      quantity: order.quantity,
      adjectiveId: order.adjectiveId,
      modalFrame: order.modalFrame,
      levelAtArrival: order.levelAtArrival,
      adjectiveLevelAtArrival: order.adjectiveLevelAtArrival,
      delivered: false,
    },
  ];
}

function createActiveCustomer(
  order: CustomerOrder,
  lane: 0 | 1 | 2,
  shiftNumber: number,
  perks?: ActiveEconomyPerks,
): ActiveCustomer {
  const maxPatienceMs = computeInitialPatienceMs(
    order,
    false,
    shiftNumber,
    1 + (perks?.patienceBonusPct ?? 0),
  );
  const ferryMax = order.isFerryHorn
    ? ECONOMY_CONFIG.twistBonuses.ferryHornTimerMs + (perks?.ferryTimerBonusMs ?? 0)
    : null;
  return {
    order,
    lane,
    patienceMs: maxPatienceMs,
    maxPatienceMs,
    deliveredQty: 0,
    deliveredItemIndices: [],
    firstItemServedAt: null,
    status: 'waiting',
    peekedPicture: false,
    revealedVipText: false,
    usedBubbleHint: false,
    smudgeWiped: !order.isRainSmudged,
    ferryTimerMs: ferryMax,
    ferryMaxTimerMs: ferryMax,
    ferryHornMissed: false,
    ferryPopMessage: null,
    coupleGlowRemainingMs: null,
    couplePartnerServed: false,
    slowBellGraceUsed: false,
    wrongAttempts: 0,
    reactionMessage: null,
    reactionSubtext: null,
    lastCoinDelta: null,
  };
}

function speakOrder(order: CustomerOrder, slow = false): void {
  const items = getNormalizedItems(order);
  const clips = items
    .map((it) => {
      const word = CATALOG_BY_ID[it.wordId];
      if (!word) return null;
      const modalIdx =
        word.kind === 'infinitive' && word.modalFrames && it.modalFrame
          ? Math.max(0, word.modalFrames.indexOf(it.modalFrame))
          : undefined;
      return {
        clipKey: getOrderAudioClipId(it.wordId, it.quantity, it.adjectiveId, modalIdx),
        fallbackText: formatOrderFullItalian(
          word,
          it.quantity,
          it.adjectiveId,
          it.modalFrame ?? order.modalFrame,
        ),
      };
    })
    .filter((c): c is { clipKey: string; fallbackText: string } => Boolean(c));

  void soundEngine.playOrderSequence(clips, slow, order.appearance.voiceGender);
}

function pickNextFocusId(customers: ActiveCustomer[]): string | null {
  const waiting = customers.filter(
    (c) => c.status === 'waiting' || c.status === 'wrong',
  );
  if (waiting.length === 0) return customers[0]?.order.orderId ?? null;
  waiting.sort(
    (a, b) => a.patienceMs / a.maxPatienceMs - b.patienceMs / b.maxPatienceMs,
  );
  return waiting[0].order.orderId;
}

function chooseFreeLane(customers: ActiveCustomer[]): 0 | 1 | 2 {
  const taken = new Set(customers.map((c) => c.lane));
  for (const lane of LANES) {
    if (!taken.has(lane)) return lane;
  }
  return 0;
}

/**
 * Spawns either a Paired Couple (2 adjacent free lanes, sliding a middle-lane
 * solo customer to an edge lane if needed) or a single solo customer.
 */
function spawnNextCustomers(
  pendingQueue: CustomerOrder[],
  activeCustomers: ActiveCustomer[],
  maxConcurrent: number,
  shiftNumber: number,
  perks?: ActiveEconomyPerks,
): {
  spawned: ActiveCustomer[];
  adjustedActive: ActiveCustomer[];
  remainingQueue: CustomerOrder[];
} {
  if (pendingQueue.length === 0 || activeCustomers.length >= maxConcurrent) {
    return { spawned: [], adjustedActive: activeCustomers, remainingQueue: pendingQueue };
  }

  const head = pendingQueue[0];
  if (head.couplePairId) {
    const partnerIdx = pendingQueue.findIndex(
      (o, idx) => idx > 0 && o.couplePairId === head.couplePairId,
    );

    if (partnerIdx > 0 && maxConcurrent >= 2 && activeCustomers.length <= 1) {
      const partnerA = head;
      const partnerB = pendingQueue[partnerIdx];
      const remainingQueue = pendingQueue.filter(
        (_, idx) => idx !== 0 && idx !== partnerIdx,
      );

      let adjustedActive = [...activeCustomers];
      let lanes: [0 | 1 | 2, 0 | 1 | 2] = [0, 1];

      if (adjustedActive.length === 1) {
        const solo = adjustedActive[0];
        if (solo.lane === 1) {
          // Slide solo middle-lane customer to edge lane 0 so lanes 1 & 2 open adjacent
          adjustedActive = [{ ...solo, lane: 0 }];
          lanes = [1, 2];
        } else if (solo.lane === 0) {
          lanes = [1, 2];
        } else {
          lanes = [0, 1];
        }
      }

      return {
        spawned: [
          createActiveCustomer(partnerA, lanes[0], shiftNumber, perks),
          createActiveCustomer(partnerB, lanes[1], shiftNumber, perks),
        ],
        adjustedActive,
        remainingQueue,
      };
    }

    // Cannot fit a couple yet — look ahead for a solo order so the counter doesn't stall
    const activeWords = new Set(activeCustomers.map((c) => c.order.wordId));
    let soloIdx = pendingQueue.findIndex(
      (o) => !o.couplePairId && !activeWords.has(o.wordId),
    );
    if (soloIdx < 0) soloIdx = pendingQueue.findIndex((o) => !o.couplePairId);
    if (soloIdx >= 0) {
      const picked = pendingQueue[soloIdx];
      const remainingQueue = [
        ...pendingQueue.slice(0, soloIdx),
        ...pendingQueue.slice(soloIdx + 1),
      ];
      const lane = chooseFreeLane(activeCustomers);
      return {
        spawned: [createActiveCustomer(picked, lane, shiftNumber, perks)],
        adjustedActive: activeCustomers,
        remainingQueue,
      };
    }
    return { spawned: [], adjustedActive: activeCustomers, remainingQueue: pendingQueue };
  }

  // Solo order: prefer a word not currently on stage
  const activeWords = new Set(activeCustomers.map((c) => c.order.wordId));
  let idx = pendingQueue.findIndex((o) => !o.couplePairId && !activeWords.has(o.wordId));
  if (idx < 0) idx = pendingQueue.findIndex((o) => !o.couplePairId);
  if (idx < 0) {
    return { spawned: [], adjustedActive: activeCustomers, remainingQueue: pendingQueue };
  }
  const picked = pendingQueue[idx];
  const remainingQueue = [
    ...pendingQueue.slice(0, idx),
    ...pendingQueue.slice(idx + 1),
  ];
  const lane = chooseFreeLane(activeCustomers);
  return {
    spawned: [createActiveCustomer(picked, lane, shiftNumber, perks)],
    adjustedActive: activeCustomers,
    remainingQueue,
  };
}

function completeShiftAndBuildSummary(state: GameState): {
  updatedProfile: PlayerProfile;
  summary: DaySummary;
  finaleComicBeatId: string | null;
} {
  const shiftCfg = getShiftByGlobalIndex(state.activeShiftNumber);
  const starsEarned = computeShiftStars(
    state.servedCountToday,
    state.totalOrdersToday,
    state.walkedOffCountToday,
    {
      mode: state.shiftMode,
      focus: state.isEndlessRun ? 'endless' : shiftCfg.focus,
      isEndless: state.isEndlessRun,
    },
  );

  const completionBonus = computeShiftCompletionBonus({
    starsEarned,
    chapterId: shiftCfg.chapterId,
    focus: state.isEndlessRun ? 'endless' : shiftCfg.focus,
    isFinale: shiftCfg.isFinale,
    isEndless: state.isEndlessRun,
  });

  let nextProfile: PlayerProfile = {
    ...state.profile,
    coins: state.profile.coins + completionBonus,
  };

  let unlockedPiazzaId: string | undefined;
  let awardedPostcardChapter: number | undefined;
  let awardedSouvenirId: string | undefined;
  let unlockedEndless: boolean | undefined;
  let finaleComicBeatId: string | null = null;

  if (state.isEndlessRun) {
    nextProfile = {
      ...nextProfile,
      endlessRunsCompleted: (nextProfile.endlessRunsCompleted ?? 0) + 1,
      endlessBestServed: Math.max(
        nextProfile.endlessBestServed ?? 0,
        state.servedCountToday,
      ),
    };
  } else {
    const shiftNum = state.activeShiftNumber;
    const prevStars = nextProfile.shiftStars?.[shiftNum] ?? 0;
    const nextShiftStars = {
      ...(nextProfile.shiftStars ?? {}),
      [shiftNum]: Math.max(prevStars, starsEarned) as 1 | 2 | 3,
    };
    const nextHighest = Math.min(
      160,
      Math.max(nextProfile.highestUnlockedShift ?? 1, shiftNum + 1),
    );
    const syncedUnlockedPiazzas = getUnlockedPiazzaIdsForProfile({
      highestUnlockedShift: nextHighest,
      dayNumber: nextProfile.dayNumber,
    });
    nextProfile = {
      ...nextProfile,
      shiftStars: nextShiftStars,
      highestUnlockedShift: nextHighest,
      unlockedPiazzas: syncedUnlockedPiazzas,
    };

    if (shiftCfg.isFinale) {
      const chId = shiftCfg.chapterId;
      if (chId < 8) {
        const nextChapterPiazza = getPiazzaForChapter(chId + 1);
        if (
          !state.profile.unlockedPiazzas.includes(nextChapterPiazza.id) &&
          syncedUnlockedPiazzas.includes(nextChapterPiazza.id)
        ) {
          unlockedPiazzaId = nextChapterPiazza.id;
        }
      }
      if (!nextProfile.unlockedPostcards.includes(chId)) {
        nextProfile.unlockedPostcards = [...nextProfile.unlockedPostcards, chId];
        awardedPostcardChapter = chId;
      }
      const souvenir = SOUVENIR_BY_CHAPTER[chId];
      if (souvenir) {
        if (!nextProfile.unlockedSouvenirs.includes(souvenir.id)) {
          nextProfile.unlockedSouvenirs = [...nextProfile.unlockedSouvenirs, souvenir.id];
          awardedSouvenirId = souvenir.id;
        }
        if (!nextProfile.unlockedUpgrades.includes(souvenir.id)) {
          nextProfile.unlockedUpgrades = [...nextProfile.unlockedUpgrades, souvenir.id];
        }
      }
      if (chId >= 8 && !nextProfile.endlessUnlocked) {
        nextProfile.endlessUnlocked = true;
        unlockedEndless = true;
      }

      const beat = COMIC_BEAT_BY_SHIFT_ID[shiftCfg.id];
      if (
        beat &&
        beat.kind === 'finale' &&
        !nextProfile.seenComicBeatIds.includes(beat.id)
      ) {
        finaleComicBeatId = beat.id;
      }
    }
  }

  void saveProfile(nextProfile);

  const summary: DaySummary = {
    dayNumber: nextProfile.dayNumber,
    shiftNumber: state.activeShiftNumber,
    shiftId: state.isEndlessRun ? '∞' : shiftCfg.id,
    chapterId: shiftCfg.chapterId,
    shiftFocus: state.isEndlessRun ? 'endless' : shiftCfg.focus,
    shiftMode: state.shiftMode,
    isEndless: state.isEndlessRun,
    starsEarned,
    customersServed: state.servedCountToday,
    walkedOffCount: state.walkedOffCountToday,
    totalCustomers:
      state.shiftMode === 'timed'
        ? state.servedCountToday + state.walkedOffCountToday
        : state.totalOrdersToday,
    coinsEarned: state.coinsEarnedToday + completionBonus,
    shiftCompletionBonus: completionBonus,
    bestComboToday: state.bestComboToday,
    harmonyCount: state.harmonyCountToday,
    coupleBonusCount: state.coupleBonusCountToday,
    unlockedPiazzaId,
    awardedPostcardChapter,
    awardedSouvenirId,
    unlockedEndless,
    comboShieldUsed: state.comboShieldUsedToday,
    results: state.dayResults,
  };

  telemetry.completeShiftSession(summary);

  return { updatedProfile: nextProfile, summary, finaleComicBeatId };
}

function scheduleClearWrongReaction(
  get: () => GameState,
  set: (partial: Partial<GameState>) => void,
  orderId: string,
): void {
  setTimeout(() => {
    const curr = get();
    const stillWrong = curr.activeCustomers.find(
      (c) => c.order.orderId === orderId && c.status === 'wrong',
    );
    if (!stillWrong) return;
    set({
      activeCustomers: curr.activeCustomers.map((c) =>
        c.order.orderId === orderId
          ? { ...c, status: 'waiting', reactionMessage: null, reactionSubtext: null }
          : c,
      ),
    });
  }, 1800);
}

const initialShift1 = getShiftByGlobalIndex(1);

export const useGameStore = create<GameState>((set, get) => ({
  hydrated: false,
  stallOpened: false,
  isPlayingShift: false,
  activeView: 'map',
  previousHubView: 'map',
  activeShiftNumber: 1,
  activeShiftId: initialShift1.id,
  activeChapterId: 1,
  shiftMode: 'customers',
  shiftTimeRemainingMs: 0,
  shiftDurationMs: 0,
  isEndlessRun: false,
  endlessConfig: DEFAULT_ENDLESS_CONFIG,
  activeMechanics: initialShift1.mechanics,
  unlockedShiftQuantities: [],
  profile: DEFAULT_PROFILE,
  progressMap: {},

  mattoDailyWordId: pickMattoWordOfTheDay(CATALOG).id,
  pendingQueue: [],
  activeCustomers: [],
  focusedOrderId: null,
  prepSlots: [null],
  shiftAdjectiveIds: DEFAULT_SHIFT_ADJECTIVES,
  armedTool: null,
  rejectedStampSlotId: null,
  rejectedStampSeq: 0,

  totalOrdersToday: 0,
  servedCountToday: 0,
  walkedOffCountToday: 0,
  spawnCooldownMs: 3600,
  modalPaused: false,

  pendingComicBeatId: null,
  pendingPostComicAction: null,
  replayingComicBeatId: null,

  combo: 0,
  bestComboToday: 0,
  coinsEarnedToday: 0,
  harmonyCountToday: 0,
  coupleBonusCountToday: 0,
  comboShieldUsedToday: false,
  harmonyBannerText: null,
  dayResults: [],
  pendingSummaryAfterComic: null,
  daySummary: null,

  registerOpen: false,
  bellRinging: false,
  liveAnnouncement: '',

  hydrate: async () => {
    const { profile, progressMap } = await loadOrInitState();
    void telemetry.recoverOrphanedRecords();
    const todayKey = getLocalDateKey();
    const mattoWord = pickMattoWordOfTheDay(CATALOG);
    const mattoClaimed = profile.lastMattoClaimedDate === todayKey;
    const shiftNum = Math.max(
      1,
      Math.min(160, profile.highestUnlockedShift || profile.dayNumber || 1),
    );
    const shiftCfg = getShiftByGlobalIndex(shiftNum);

    const {
      orders,
      shiftAdjectiveIds,
      unlockedQuantities,
      unlockedWordIds,
    } = generateCampaignShiftQueue({
      shiftNumber: shiftNum,
      catalog: CATALOG,
      progressMap,
      unlockedWordIds: profile.unlockedWordIds,
      mattoDailyWordId: mattoWord.id,
      mattoDailyAlreadyClaimed: mattoClaimed,
    });

    const mergedUnlocked = Array.from(
      new Set([...(profile.unlockedWordIds ?? []), ...unlockedWordIds]),
    );
    const syncedUnlockedPiazzas = getUnlockedPiazzaIdsForProfile(profile);
    const wordsChanged = mergedUnlocked.length !== (profile.unlockedWordIds?.length ?? 0);
    const piazzasChanged =
      syncedUnlockedPiazzas.length !== (profile.unlockedPiazzas?.length ?? 0) ||
      syncedUnlockedPiazzas.some((id, idx) => profile.unlockedPiazzas?.[idx] !== id);
    const syncedProfile =
      wordsChanged || piazzasChanged
        ? {
            ...profile,
            unlockedWordIds: mergedUnlocked,
            unlockedPiazzas: syncedUnlockedPiazzas,
          }
        : profile;

    const perks = computeActivePerks(syncedProfile);
    const first = orders[0];
    const initialActive = first
      ? [createActiveCustomer(first, 1, shiftNum, perks)]
      : [];

    set({
      hydrated: true,
      activeShiftNumber: shiftNum,
      activeShiftId: shiftCfg.id,
      activeChapterId: shiftCfg.chapterId,
      shiftMode: shiftCfg.mode,
      shiftTimeRemainingMs: shiftCfg.durationSeconds * 1000,
      shiftDurationMs: shiftCfg.durationSeconds * 1000,
      activeMechanics: shiftCfg.mechanics,
      unlockedShiftQuantities: unlockedQuantities,
      profile: syncedProfile,
      progressMap,
      mattoDailyWordId: mattoWord.id,
      prepSlots: createEmptyPrepSlots(shiftNum),
      shiftAdjectiveIds,
      armedTool: null,
      pendingQueue: orders.slice(1),
      activeCustomers: initialActive,
      focusedOrderId: first?.orderId ?? null,
      totalOrdersToday: orders.length,
      servedCountToday: 0,
      walkedOffCountToday: 0,
      comboShieldUsedToday: false,
      spawnCooldownMs: 3600,
    });
  },

  openStall: () => {
    soundEngine.unlock();
    set({
      stallOpened: true,
      isPlayingShift: false,
      activeView: 'map',
      previousHubView: 'map',
    });
  },

  setActiveView: (view) => {
    set((st) => ({
      activeView: view,
      previousHubView: view === 'settings' ? st.previousHubView : view,
      registerOpen: false,
      armedTool: null,
    }));
  },

  toggleSettings: () => {
    set((st) => ({
      activeView: st.activeView === 'settings' ? st.previousHubView : 'settings',
      previousHubView:
        st.activeView === 'settings' ? st.previousHubView : st.activeView,
      registerOpen: false,
      armedTool: null,
    }));
  },

  setRegisterOpen: (open) => {
    const state = get();
    set({ registerOpen: open, armedTool: null });
    if (!state.isPlayingShift || open === state.registerOpen) return;
    if (open) {
      telemetry.onRegisterOpen({
        focusedOrderId: state.focusedOrderId,
        activeCustomerCount: state.activeCustomers.filter(
          (c) => c.status === 'waiting' || c.status === 'wrong',
        ).length,
        isCounterFull: state.prepSlots.every((s) => s !== null),
      });
    } else {
      telemetry.onRegisterClose('manual');
    }
  },

  setModalPaused: (paused) => {
    const state = get();
    set({ modalPaused: paused });
    if (
      state.isPlayingShift &&
      !state.pendingComicBeatId &&
      !state.daySummary &&
      paused !== state.modalPaused
    ) {
      telemetry.onModalPausedChanged(paused, true);
    }
  },

  selectQuantityStamp: (quantity) => {
    soundEngine.playPickup();
    set((st) => {
      const same =
        st.armedTool?.kind === 'quantity' && st.armedTool.quantity === quantity;
      return {
        armedTool: same ? null : { kind: 'quantity', quantity },
      };
    });
  },

  selectAdjectiveStamp: (adjectiveId) => {
    soundEngine.playPickup();
    set((st) => {
      const same =
        st.armedTool?.kind === 'adjective' &&
        st.armedTool.adjectiveId === adjectiveId;
      return {
        armedTool: same ? null : { kind: 'adjective', adjectiveId },
      };
    });
  },

  toggleWrapTool: () => {
    soundEngine.playPickup();
    set((st) => ({
      armedTool: st.armedTool?.kind === 'wrap' ? null : { kind: 'wrap' },
    }));
  },

  toggleDiscardTool: () => {
    soundEngine.playPickup();
    set((st) => ({
      armedTool: st.armedTool?.kind === 'discard' ? null : { kind: 'discard' },
    }));
  },

  clearArmedTool: () => {
    set({ armedTool: null });
  },

  applyQuantityStampToSlot: (slotId, quantity, interactionMethod = 'tap') => {
    const state = get();
    const slotIdx = state.prepSlots.findIndex((s) => s?.slotId === slotId);
    if (slotIdx < 0) return;
    const item = state.prepSlots[slotIdx];
    if (!item) return;

    const word = CATALOG_BY_ID[item.wordId];
    if (!word) return;

    if (!isQuantityAllowed(word)) {
      soundEngine.playInvalidStamp();
      const rejectReason: StampRejectReason =
        word.kind === 'infinitive'
          ? 'infinitive'
          : word.uncountable
            ? 'uncountable'
            : 'always_plural';
      telemetry.onStampRejected({
        stampKind: 'quantity',
        quantity,
        reason: rejectReason,
        interactionMethod,
        slotId,
        wordId: word.id,
      });
      const reason =
        word.kind === 'infinitive'
          ? `${word.it} is an Action Ticket — it does not take quantity stamps.`
          : word.uncountable
            ? `${word.it} is uncountable in Italian — it does not take quantity stamps.`
            : `${word.it} is always plural — it does not take quantity stamps.`;
      set({
        armedTool: null,
        rejectedStampSlotId: slotId,
        rejectedStampSeq: state.rejectedStampSeq + 1,
        liveAnnouncement: reason,
      });
      return;
    }

    const nextQty: OrderQuantity = item.quantity === quantity ? 1 : quantity;
    const nextItem: PrepSlotItem = {
      ...item,
      quantity: nextQty,
      lastUsedAt: Date.now(),
      isNewConjure: false,
    };

    const nextSlots = [...state.prepSlots];
    nextSlots[slotIdx] = nextItem;
    const phrase = formatPrepSlotBilingual(
      word,
      nextItem.quantity,
      nextItem.adjectiveId,
    ).combined;

    telemetry.onStampApplied({
      stampKind: 'quantity',
      quantity,
      action: item.quantity === quantity ? 'cleared' : 'set',
      resultingQuantity: nextQty,
      resultingAdjectiveId: nextItem.adjectiveId,
      interactionMethod,
      slotId,
      wordId: word.id,
    });

    soundEngine.playModifierStamp();
    set({
      prepSlots: nextSlots,
      armedTool: null,
      liveAnnouncement: `Stamped ${phrase}.`,
    });
  },

  applyAdjectiveStampToSlot: (slotId, adjectiveId, interactionMethod = 'tap') => {
    if (!ADJECTIVES_BY_ID[adjectiveId]) return;
    const state = get();
    const slotIdx = state.prepSlots.findIndex((s) => s?.slotId === slotId);
    if (slotIdx < 0) return;
    const item = state.prepSlots[slotIdx];
    if (!item) return;

    const word = CATALOG_BY_ID[item.wordId];
    if (!word) return;

    if (word.kind === 'infinitive') {
      soundEngine.playInvalidStamp();
      telemetry.onStampRejected({
        stampKind: 'adjective',
        adjectiveId,
        reason: 'infinitive',
        interactionMethod,
        slotId,
        wordId: word.id,
      });
      set({
        armedTool: null,
        rejectedStampSlotId: slotId,
        rejectedStampSeq: state.rejectedStampSeq + 1,
        liveAnnouncement: `${word.it} is an Action Ticket — it does not take adjective stamps.`,
      });
      return;
    }

    const nextAdj = item.adjectiveId === adjectiveId ? undefined : adjectiveId;
    const nextItem: PrepSlotItem = {
      ...item,
      adjectiveId: nextAdj,
      lastUsedAt: Date.now(),
      isNewConjure: false,
    };

    const nextSlots = [...state.prepSlots];
    nextSlots[slotIdx] = nextItem;
    const phrase = formatPrepSlotBilingual(
      word,
      nextItem.quantity,
      nextItem.adjectiveId,
    ).combined;

    telemetry.onStampApplied({
      stampKind: 'adjective',
      adjectiveId,
      action: item.adjectiveId === adjectiveId ? 'cleared' : 'set',
      resultingQuantity: nextItem.quantity,
      resultingAdjectiveId: nextAdj,
      interactionMethod,
      slotId,
      wordId: word.id,
    });

    soundEngine.playModifierStamp();
    set({
      prepSlots: nextSlots,
      armedTool: null,
      liveAnnouncement: `Stamped ${phrase}.`,
    });
  },

  tapPrepSlot: (slotId) => {
    const state = get();
    const tool = state.armedTool;
    if (!tool) return;

    if (tool.kind === 'wrap') {
      state.wrapPrepSlot(slotId, 'tap');
      return;
    }
    if (tool.kind === 'discard') {
      state.discardPrepSlot(slotId, 'tap');
      return;
    }
    if (tool.kind === 'quantity') {
      state.applyQuantityStampToSlot(slotId, tool.quantity, 'tap');
      return;
    }
    state.applyAdjectiveStampToSlot(slotId, tool.adjectiveId, 'tap');
  },

  wrapPrepSlot: (slotId, interactionMethod = 'tap') => {
    const state = get();
    const slotIdx = state.prepSlots.findIndex((s) => s?.slotId === slotId);
    if (slotIdx < 0) return;
    const item = state.prepSlots[slotIdx];
    if (!item) return;

    const word = CATALOG_BY_ID[item.wordId];
    if (item.isBoxed) {
      soundEngine.playCounterThud();
      set({
        armedTool: null,
        liveAnnouncement: `${word ? word.en : 'Order'} is already boxed.`,
      });
      return;
    }

    const wrappedItem: PrepSlotItem = {
      ...item,
      isBoxed: true,
      lastUsedAt: Date.now(),
      isNewConjure: false,
    };
    const nextSlots = [...state.prepSlots];
    nextSlots[slotIdx] = wrappedItem;

    telemetry.onSlotWrapped(wrappedItem, interactionMethod);

    soundEngine.playBoxWrap();
    set({
      prepSlots: nextSlots,
      armedTool: null,
      liveAnnouncement: `Packed ${word ? word.en : 'order'} in a box.`,
    });
  },

  discardPrepSlot: (slotId, interactionMethod = 'tap') => {
    const state = get();
    const slotIdx = state.prepSlots.findIndex((s) => s?.slotId === slotId);
    if (slotIdx < 0) return;
    const item = state.prepSlots[slotIdx];
    if (!item) return;

    const wasNeededByActiveCustomer = state.activeCustomers.some(
      (c) =>
        (c.status === 'waiting' || c.status === 'wrong') &&
        getNormalizedItems(c.order).some(
          (it) =>
            !(c.deliveredItemIndices ?? []).includes(it.itemIndex) &&
            it.wordId === item.wordId,
        ),
    );
    telemetry.onSlotDiscarded(item, wasNeededByActiveCustomer, interactionMethod);

    const word = CATALOG_BY_ID[item.wordId];
    const nextSlots = [...state.prepSlots];
    nextSlots[slotIdx] = null;

    soundEngine.playDiscard();
    set({
      prepSlots: nextSlots,
      armedTool: null,
      liveAnnouncement: `Discarded ${word ? word.en : 'order'} in the trash.`,
    });
  },

  focusCustomer: (orderId) => {
    const state = get();
    const target = state.activeCustomers.find((c) => c.order.orderId === orderId);
    if (!target || target.status === 'served' || target.status === 'walked-off') {
      return;
    }
    const wasAlreadyFocused = state.focusedOrderId === orderId;
    set({ focusedOrderId: orderId });
    if (wasAlreadyFocused) {
      telemetry.onAudioReplay(orderId, false, 'portrait_tap');
    } else {
      telemetry.onFocusChanged(orderId);
    }
    speakOrder(target.order, false);
  },

  wipeSmudge: (orderId) => {
    const state = get();
    const target = state.activeCustomers.find((c) => c.order.orderId === orderId);
    if (!target || !target.order.isRainSmudged || target.smudgeWiped) return;
    telemetry.onSmudgeWiped(orderId);
    soundEngine.playRainWipe();
    set({
      activeCustomers: state.activeCustomers.map((c) =>
        c.order.orderId === orderId ? { ...c, smudgeWiped: true } : c,
      ),
      liveAnnouncement: 'Wiped rain droplets off the speech bubble.',
    });
  },

  tickTimers: (rawDtMs) => {
    const dtMs = Math.min(250, Math.max(0, rawDtMs));
    if (dtMs <= 0) return;

    const state = get();
    if (
      !state.stallOpened ||
      !state.isPlayingShift ||
      state.modalPaused ||
      state.pendingComicBeatId ||
      state.daySummary
    ) {
      return;
    }

    // 1. Timed shift clock countdown
    let nextTimeRemaining = state.shiftTimeRemainingMs;
    if (state.shiftMode === 'timed') {
      nextTimeRemaining = Math.max(0, state.shiftTimeRemainingMs - dtMs);
      if (nextTimeRemaining <= 0) {
        telemetry.onTick(dtMs, {
          focusedOrderId: state.focusedOrderId,
          registerOpen: state.registerOpen,
          activeCustomers: state.activeCustomers,
        });
        soundEngine.playDayComplete();
        const { updatedProfile, summary, finaleComicBeatId } =
          completeShiftAndBuildSummary(state);
        set({
          profile: updatedProfile,
          shiftTimeRemainingMs: 0,
          activeCustomers: [],
          pendingQueue: [],
          focusedOrderId: null,
          pendingComicBeatId: finaleComicBeatId,
          pendingPostComicAction: finaleComicBeatId ? 'show-summary' : null,
          pendingSummaryAfterComic: finaleComicBeatId ? summary : null,
          daySummary: finaleComicBeatId ? null : summary,
          modalPaused: Boolean(finaleComicBeatId),
        });
        return;
      }
    }

    const perks = computeActivePerks(state.profile);
    const resolvedCount = state.servedCountToday + state.walkedOffCountToday;
    const maxConcurrent = state.isEndlessRun
      ? 3
      : getMaxConcurrentCustomers(state.activeShiftNumber, resolvedCount);

    let nextCustomers = state.activeCustomers;
    let nextPending = state.pendingQueue;
    let nextFocusedId = state.focusedOrderId;
    let nextSpawnCooldown = state.spawnCooldownMs;
    let nextCombo = state.combo;
    let nextWalkedOffCount = state.walkedOffCountToday;
    const newlyWalkedOff: ActiveCustomer[] = [];
    const ferryBlewOrderIds: string[] = [];
    const survivingCoupleOrderIds: string[] = [];
    let spawnedInTick: ActiveCustomer[] = [];
    let ferryHornJustBlew = false;
    let changed = nextTimeRemaining !== state.shiftTimeRemainingMs;

    // Refill timed queue smoothly when running low
    if (state.shiftMode === 'timed' && nextPending.length < 4) {
      const refill = generateTimedRefillOrders({
        shiftNumber: state.activeShiftNumber,
        isEndless: state.isEndlessRun,
        endlessConfig: state.endlessConfig,
        catalog: CATALOG,
        progressMap: state.progressMap,
        unlockedWordIds: state.profile.unlockedWordIds ?? [],
        shiftAdjectiveIds: state.shiftAdjectiveIds,
        unlockedQuantities: state.unlockedShiftQuantities,
        mattoDailyWordId: state.mattoDailyWordId,
        mattoDailyAlreadyClaimed:
          state.profile.lastMattoClaimedDate === getLocalDateKey(),
        count: 8,
      });
      nextPending = [...nextPending, ...refill];
      changed = true;
    }

    if (nextCustomers.length > 0) {
      nextCustomers = nextCustomers.map((c) => {
        if (c.status !== 'waiting' && c.status !== 'wrong') return c;
        const drainRate = state.registerOpen
          ? c.order.levelAtArrival === 0 || c.order.adjectiveLevelAtArrival === 0
            ? 0
            : perks.registerDrainRate
          : 1.0;

        let nextFerryTimer = c.ferryTimerMs;
        let nextFerryMissed = c.ferryHornMissed;
        let nextFerryPop = c.ferryPopMessage;
        if (
          c.order.isFerryHorn &&
          !c.ferryHornMissed &&
          nextFerryTimer !== null &&
          !state.registerOpen
        ) {
          nextFerryTimer = Math.max(0, nextFerryTimer - dtMs);
          changed = true;
          if (nextFerryTimer <= 0) {
            nextFerryMissed = true;
            nextFerryPop = 'Ho perso il traghetto... prendo il prossimo!';
            ferryHornJustBlew = true;
            ferryBlewOrderIds.push(c.order.orderId);
          }
        }

        let nextCoupleGlow = c.coupleGlowRemainingMs;
        let nextCoupleServed = c.couplePartnerServed;
        if (nextCoupleServed && nextCoupleGlow !== null) {
          nextCoupleGlow = Math.max(0, nextCoupleGlow - dtMs);
          if (nextCoupleGlow <= 0) {
            nextCoupleGlow = 0;
          }
          changed = true;
        }

        if (drainRate === 0) {
          return {
            ...c,
            ferryTimerMs: nextFerryTimer,
            ferryHornMissed: nextFerryMissed,
            ferryPopMessage: nextFerryPop,
            coupleGlowRemainingMs: nextCoupleGlow,
            couplePartnerServed: nextCoupleServed,
          };
        }

        const nextPatience = Math.max(0, c.patienceMs - dtMs * drainRate);
        changed = true;
        if (nextPatience <= 0) {
          const walked: ActiveCustomer = {
            ...c,
            patienceMs: 0,
            status: 'walked-off',
            ferryTimerMs: nextFerryTimer,
            ferryHornMissed: nextFerryMissed,
            ferryPopMessage: nextFerryPop,
            coupleGlowRemainingMs: null,
            couplePartnerServed: false,
            reactionMessage: 'Pazienza, torno dopo!',
            reactionSubtext: 'They’ll swing by again later!',
          };
          newlyWalkedOff.push(walked);
          return walked;
        }

        return {
          ...c,
          patienceMs: nextPatience,
          ferryTimerMs: nextFerryTimer,
          ferryHornMissed: nextFerryMissed,
          ferryPopMessage: nextFerryPop,
          coupleGlowRemainingMs: nextCoupleGlow,
          couplePartnerServed: nextCoupleServed,
        };
      });
    }

    if (ferryHornJustBlew) {
      soundEngine.playFerryHorn();
    }

    if (ferryBlewOrderIds.length > 0) {
      const blewSet = new Set(ferryBlewOrderIds);
      setTimeout(() => {
        const curr = get();
        set({
          activeCustomers: curr.activeCustomers.map((c) =>
            blewSet.has(c.order.orderId) ? { ...c, ferryPopMessage: null } : c,
          ),
        });
      }, 2600);
    }

    if (newlyWalkedOff.length > 0) {
      nextCombo = 0;
      nextWalkedOffCount += newlyWalkedOff.length;
      soundEngine.playWalkOff();
      const firstWalk = newlyWalkedOff[0];
      setTimeout(() => {
        soundEngine.playReaction('walkoff', firstWalk.order.appearance.voiceGender);
      }, 150);

      // Graceful solo fallback for any surviving partner of a walked-off couple
      const brokenPairIds = new Set(
        newlyWalkedOff
          .map((w) => w.order.couplePairId)
          .filter((id): id is string => Boolean(id)),
      );
      if (brokenPairIds.size > 0) {
        nextCustomers = nextCustomers.map((c) => {
          if (
            c.status !== 'walked-off' &&
            c.order.couplePairId &&
            brokenPairIds.has(c.order.couplePairId)
          ) {
            survivingCoupleOrderIds.push(c.order.orderId);
            return {
              ...c,
              couplePartnerServed: false,
              coupleGlowRemainingMs: null,
              order: {
                ...c.order,
                couplePairId: undefined,
                coupleRole: undefined,
              },
            };
          }
          return c;
        });
      }
    }

    telemetry.onTick(dtMs, {
      focusedOrderId: nextFocusedId,
      registerOpen: state.registerOpen,
      activeCustomers: nextCustomers,
    });

    for (const orderId of ferryBlewOrderIds) {
      telemetry.onFerryHornMissed(orderId);
    }
    for (const walked of newlyWalkedOff) {
      telemetry.onCustomerWalkedOff(walked);
    }
    if (survivingCoupleOrderIds.length > 0) {
      telemetry.onCouplePartnerWalkedOff(survivingCoupleOrderIds);
    }

    // Spawn incoming customer(s)
    if (nextPending.length > 0 && nextCustomers.length < maxConcurrent) {
      if (nextCustomers.length === 0) {
        const res = spawnNextCustomers(
          nextPending,
          nextCustomers,
          maxConcurrent,
          state.activeShiftNumber,
          perks,
        );
        if (res.spawned.length > 0) {
          spawnedInTick = res.spawned;
          nextCustomers = [...res.adjustedActive, ...res.spawned];
          nextPending = res.remainingQueue;
          nextFocusedId = res.spawned[0].order.orderId;
          nextSpawnCooldown = maxConcurrent >= 3 ? 3400 : 4500;
          changed = true;
          soundEngine.playCustomerArrive();
          if (!state.registerOpen) {
            setTimeout(() => speakOrder(res.spawned[0].order, false), 220);
          }
        }
      } else if (!state.registerOpen) {
        nextSpawnCooldown -= dtMs;
        changed = true;
        if (nextSpawnCooldown <= 0) {
          const res = spawnNextCustomers(
            nextPending,
            nextCustomers,
            maxConcurrent,
            state.activeShiftNumber,
            perks,
          );
          if (res.spawned.length > 0) {
            spawnedInTick = res.spawned;
            nextCustomers = [...res.adjustedActive, ...res.spawned];
            nextPending = res.remainingQueue;
            nextSpawnCooldown = maxConcurrent >= 3 ? 3600 : 4800;
            soundEngine.playCustomerArrive();
          } else {
            nextSpawnCooldown = 900;
          }
        }
      }
    }

    if (spawnedInTick.length > 0) {
      telemetry.onCustomersSpawned(
        spawnedInTick,
        nextCustomers,
        nextFocusedId,
        state.progressMap,
      );
    }

    if (!changed && newlyWalkedOff.length === 0) return;

    set({
      shiftTimeRemainingMs: nextTimeRemaining,
      activeCustomers: nextCustomers,
      pendingQueue: nextPending,
      focusedOrderId: nextFocusedId,
      spawnCooldownMs: nextSpawnCooldown,
      combo: nextCombo,
      walkedOffCountToday: nextWalkedOffCount,
      ...(newlyWalkedOff.length > 0
        ? { liveAnnouncement: 'A customer got tired of waiting and left playfully.' }
        : ferryHornJustBlew
          ? { liveAnnouncement: 'Ferry horn blew — customer stays in line as regular!' }
          : {}),
    });

    for (const walked of newlyWalkedOff) {
      const walkedId = walked.order.orderId;
      setTimeout(() => {
        const curr = get();
        const stillThere = curr.activeCustomers.some(
          (c) => c.order.orderId === walkedId && c.status === 'walked-off',
        );
        if (!stillThere || curr.daySummary || curr.pendingComicBeatId) return;

        let remainingActive = curr.activeCustomers.filter(
          (c) => c.order.orderId !== walkedId,
        );
        let remainingPending = curr.pendingQueue;
        let focusId = curr.focusedOrderId;
        const prevFocusId = curr.focusedOrderId;

        if (remainingActive.length === 0 && remainingPending.length > 0) {
          const res = spawnNextCustomers(
            remainingPending,
            remainingActive,
            curr.isEndlessRun
              ? 3
              : getMaxConcurrentCustomers(
                  curr.activeShiftNumber,
                  curr.servedCountToday + curr.walkedOffCountToday,
                ),
            curr.activeShiftNumber,
            computeActivePerks(curr.profile),
          );
          if (res.spawned.length > 0) {
            remainingActive = [...res.adjustedActive, ...res.spawned];
            remainingPending = res.remainingQueue;
            focusId = res.spawned[0].order.orderId;
            telemetry.onCustomersSpawned(
              res.spawned,
              remainingActive,
              focusId,
              curr.progressMap,
            );
            soundEngine.playCustomerArrive();
            if (!curr.registerOpen) {
              setTimeout(() => speakOrder(res.spawned[0].order, false), 260);
            }
          }
        } else if (
          focusId === walkedId ||
          !remainingActive.some((c) => c.order.orderId === focusId)
        ) {
          focusId = pickNextFocusId(remainingActive);
          if (focusId && focusId !== prevFocusId) {
            telemetry.onFocusChanged(focusId);
          }
          const nextFocus = remainingActive.find((c) => c.order.orderId === focusId);
          if (nextFocus && !curr.registerOpen) {
            setTimeout(() => speakOrder(nextFocus.order, false), 260);
          }
        }

        if (
          curr.shiftMode === 'customers' &&
          remainingActive.length === 0 &&
          remainingPending.length === 0
        ) {
          soundEngine.playDayComplete();
          const { updatedProfile, summary, finaleComicBeatId } =
            completeShiftAndBuildSummary(curr);
          set({
            profile: updatedProfile,
            activeCustomers: [],
            pendingQueue: [],
            focusedOrderId: null,
            pendingComicBeatId: finaleComicBeatId,
            pendingPostComicAction: finaleComicBeatId ? 'show-summary' : null,
            pendingSummaryAfterComic: finaleComicBeatId ? summary : null,
            daySummary: finaleComicBeatId ? null : summary,
            modalPaused: Boolean(finaleComicBeatId),
          });
        } else {
          set({
            activeCustomers: remainingActive,
            pendingQueue: remainingPending,
            focusedOrderId: focusId,
          });
        }
      }, 1400);
    }
  },

  replayAudio: (slow = false, orderId) => {
    const state = get();
    const targetId = orderId ?? state.focusedOrderId;
    const customer = state.activeCustomers.find((c) => c.order.orderId === targetId);
    if (!customer) return;
    telemetry.onAudioReplay(
      customer.order.orderId,
      slow,
      slow ? 'slow_bell' : 'bubble_tap',
    );
    if (slow) {
      const perks = computeActivePerks(state.profile);
      const canGrantBellGrace =
        perks.slowBellGraceMs > 0 &&
        !customer.slowBellGraceUsed &&
        (customer.status === 'waiting' || customer.status === 'wrong');
      soundEngine.playBell();
      set({
        bellRinging: true,
        ...(canGrantBellGrace
          ? {
              activeCustomers: state.activeCustomers.map((c) =>
                c.order.orderId === customer.order.orderId
                  ? {
                      ...c,
                      patienceMs: Math.min(
                        c.maxPatienceMs,
                        c.patienceMs + perks.slowBellGraceMs,
                      ),
                      slowBellGraceUsed: true,
                    }
                  : c,
              ),
            }
          : {}),
      });
      setTimeout(() => set({ bellRinging: false }), 420);
      setTimeout(() => speakOrder(customer.order, true), 240);
    } else {
      speakOrder(customer.order, false);
    }
  },

  peekOrHintBubble: (orderId) => {
    const state = get();
    const targetId = orderId ?? state.focusedOrderId;
    const customer = state.activeCustomers.find((c) => c.order.orderId === targetId);
    if (!customer || customer.status === 'served' || customer.status === 'walked-off') {
      return;
    }

    const wordLevel = customer.order.levelAtArrival;
    const adjLevel = customer.order.adjectiveLevelAtArrival;
    let updated: ActiveCustomer | null = null;
    let announcement = '';
    let hintKind: 'hint_peek' | 'hint_bubble' | 'vip_text_reveal' | null = null;

    if ((wordLevel === 1 || adjLevel === 1) && !customer.peekedPicture) {
      updated = { ...customer, peekedPicture: true };
      announcement = 'Hint peeked.';
      hintKind = 'hint_peek';
    } else if ((wordLevel === 2 || adjLevel === 2) && !customer.usedBubbleHint) {
      updated = { ...customer, usedBubbleHint: true, peekedPicture: true };
      announcement = 'Visual hint revealed.';
      hintKind = 'hint_bubble';
    } else if (customer.order.isVipAudioOnly) {
      if (!customer.revealedVipText) {
        updated = { ...customer, revealedVipText: true };
        announcement = 'Italian phrase revealed.';
        hintKind = 'vip_text_reveal';
      } else if (!customer.usedBubbleHint) {
        updated = { ...customer, usedBubbleHint: true, peekedPicture: true };
        announcement = 'Visual hint revealed.';
        hintKind = 'hint_bubble';
      }
    }

    if (!updated || !hintKind) return;
    telemetry.onHintUsed(customer.order.orderId, hintKind, updated);
    set({
      activeCustomers: state.activeCustomers.map((c) =>
        c.order.orderId === targetId ? updated : c,
      ),
      liveAnnouncement: announcement,
    });
  },

  conjureWord: (wordId, quantity = 1, adjectiveId, meta) => {
    const state = get();
    const word = CATALOG_BY_ID[wordId];
    if (!word) return false;

    const firstEmptyIdx = state.prepSlots.findIndex((s) => s === null);
    if (firstEmptyIdx === -1) {
      soundEngine.playCounterThud();
      set({
        liveAnnouncement: 'Counter full! Serve or discard an order.',
      });
      return false;
    }

    const isInfinitive = word.kind === 'infinitive';
    const targetQty: OrderQuantity = !isQuantityAllowed(word)
      ? 1
      : (Math.max(1, Math.min(8, quantity)) as OrderQuantity);
    const targetAdj = isInfinitive ? undefined : adjectiveId;

    const neededWords = new Set(
      state.activeCustomers
        .filter((c) => c.status === 'waiting' || c.status === 'wrong')
        .flatMap((c) => getNormalizedItems(c.order).map((it) => it.wordId)),
    );
    const isTarget = neededWords.has(wordId);

    const focusedCustomer = state.activeCustomers.find(
      (c) =>
        c.order.orderId === state.focusedOrderId &&
        (c.status === 'waiting' || c.status === 'wrong'),
    );
    const matchedFocusedCustomer = Boolean(
      focusedCustomer &&
        getNormalizedItems(focusedCustomer.order).some((it) => it.wordId === wordId),
    );

    const createdSlot = makePrepSlotItem(
      wordId,
      firstEmptyIdx as 0 | 1,
      targetQty,
      targetAdj,
      !isTarget,
    );
    const nextSlots = [...state.prepSlots];
    nextSlots[firstEmptyIdx] = createdSlot;

    telemetry.onRegisterConjure({
      slot: createdSlot,
      meta,
      wasNeededByActiveCustomer: isTarget,
      matchedFocusedCustomer,
      focusedOrderId: state.focusedOrderId,
      closedRegister: state.registerOpen,
    });

    soundEngine.playConjure();
    set({
      prepSlots: nextSlots,
      registerOpen: false,
      armedTool: null,
      liveAnnouncement: `Conjured ${targetQty > 1 ? `${targetQty}× ` : ''}${word.en} into Slot ${firstEmptyIdx + 1}.`,
    });
    return true;
  },

  deliverItem: (slotId, targetOrderId) => {
    const state = get();

    const resolvedId = targetOrderId ?? state.focusedOrderId;
    const customer = state.activeCustomers.find((c) => c.order.orderId === resolvedId);
    if (
      !customer ||
      customer.status === 'served' ||
      customer.status === 'walked-off'
    ) {
      return;
    }

    const slotIdx = state.prepSlots.findIndex((s) => s?.slotId === slotId);
    const deliveredSlot = slotIdx >= 0 ? state.prepSlots[slotIdx] : null;
    if (!deliveredSlot) return;

    const items = getNormalizedItems(customer.order);
    const deliveredIndices = customer.deliveredItemIndices ?? [];
    const undelivered = items.filter((it) => !deliveredIndices.includes(it.itemIndex));
    if (undelivered.length === 0) return;

    const deliveredWord = CATALOG_BY_ID[deliveredSlot.wordId];
    if (!deliveredWord) return;

    const orderId = customer.order.orderId;
    const expectedItemsSnapshot: ExpectedItemSnapshot[] = undelivered.map((it) => ({
      itemIndex: it.itemIndex,
      wordId: it.wordId,
      wordKind: CATALOG_BY_ID[it.wordId]?.kind ?? 'noun',
      quantity: it.quantity,
      ...(it.adjectiveId ? { adjectiveId: it.adjectiveId } : {}),
      levelAtArrival: it.levelAtArrival,
      ...(it.adjectiveLevelAtArrival !== undefined
        ? { adjectiveLevelAtArrival: it.adjectiveLevelAtArrival }
        : {}),
    }));
    const wasFocusedCustomer = customer.order.orderId === state.focusedOrderId;

    // 1. Must be wrapped in a box first
    if (!deliveredSlot.isBoxed) {
      const unboxedMatch =
        expectedItemsSnapshot.find((it) => it.wordId === deliveredSlot.wordId) ?? null;
      telemetry.onDeliveryAttempt({
        customer,
        slot: deliveredSlot,
        wasFocusedCustomer,
        expectedItems: expectedItemsSnapshot,
        matchedItem: unboxedMatch,
        result: 'unboxed',
        isOrderCompleting: false,
        coinsEarned: 0,
        comboAfter: state.combo,
        masteryBefore: null,
        masteryAfter: null,
        leveledUp: false,
        adjectiveMasteryBefore: null,
        adjectiveMasteryAfter: null,
        adjectiveLeveledUp: false,
        comboHarmonyTriggered: false,
        coupleBonusTriggered: false,
        ferryBonusEarned: false,
      });
      soundEngine.playWrong();
      set({
        activeCustomers: state.activeCustomers.map((c) =>
          c.order.orderId === orderId
            ? {
                ...c,
                status: 'wrong',
                reactionMessage: 'Manca la scatola!',
                reactionSubtext: 'Drag a box onto the slip first!',
              }
            : c,
        ),
        liveAnnouncement: 'Manca la scatola! Pack the slip in a box first.',
      });
      scheduleClearWrongReaction(get, set, orderId);
      return;
    }

    const perks = computeActivePerks(state.profile);

    // 2. Match base item among undelivered items
    const wordMatches = undelivered.filter((it) => it.wordId === deliveredWord.id);
    if (wordMatches.length === 0) {
      const requestedWord = CATALOG_BY_ID[undelivered[0].wordId];
      if (!requestedWord) return;
      const shieldTriggered =
        perks.comboMistakeShield && !state.comboShieldUsedToday && state.combo >= 2;
      const comboAfterWrong = shieldTriggered ? Math.floor(state.combo / 2) : 0;
      telemetry.onDeliveryAttempt({
        customer,
        slot: deliveredSlot,
        wasFocusedCustomer,
        expectedItems: expectedItemsSnapshot,
        matchedItem: null,
        result: 'wrong_word',
        isOrderCompleting: false,
        coinsEarned: 0,
        comboAfter: comboAfterWrong,
        masteryBefore: null,
        masteryAfter: null,
        leveledUp: false,
        adjectiveMasteryBefore: null,
        adjectiveMasteryAfter: null,
        adjectiveLeveledUp: false,
        comboHarmonyTriggered: false,
        coupleBonusTriggered: false,
        ferryBonusEarned: false,
      });
      soundEngine.playWrong();
      const wrongPhraseKey = customer.wrongAttempts % 2 === 0 ? 'wrong_1' : 'wrong_2';
      setTimeout(() => {
        soundEngine.playReaction(wrongPhraseKey, customer.order.appearance.voiceGender);
      }, 150);

      set({
        combo: comboAfterWrong,
        ...(shieldTriggered ? { comboShieldUsedToday: true } : {}),
        activeCustomers: state.activeCustomers.map((c) =>
          c.order.orderId === orderId
            ? {
                ...c,
                status: 'wrong',
                wrongAttempts: c.wrongAttempts + 1,
                reactionMessage: formatWrongReaction(deliveredWord, requestedWord),
                reactionSubtext: `That’s ${deliveredWord.en} (${deliveredWord.articleDef}${deliveredWord.it})!`,
              }
            : c,
        ),
        liveAnnouncement: `Wrong item: ${deliveredWord.en}. Customer asked for ${requestedWord.it}.${shieldTriggered ? ' Master Ledger protected half your combo!' : ''}`,
      });
      scheduleClearWrongReaction(get, set, orderId);
      return;
    }

    const matchedItem =
      wordMatches.find(
        (it) =>
          it.quantity === deliveredSlot.quantity &&
          (it.adjectiveId ?? undefined) === (deliveredSlot.adjectiveId ?? undefined),
      ) ?? wordMatches[0];
    const requestedWord = CATALOG_BY_ID[matchedItem.wordId]!;
    const matchedSnapshot =
      expectedItemsSnapshot.find((it) => it.itemIndex === matchedItem.itemIndex) ??
      expectedItemsSnapshot[0];

    // 3. Quantity check (skipped for infinitives which always expect 1)
    if (deliveredSlot.quantity !== matchedItem.quantity) {
      telemetry.onDeliveryAttempt({
        customer,
        slot: deliveredSlot,
        wasFocusedCustomer,
        expectedItems: expectedItemsSnapshot,
        matchedItem: matchedSnapshot,
        result: 'wrong_quantity',
        isOrderCompleting: false,
        coinsEarned: 0,
        comboAfter: state.combo,
        masteryBefore: matchedItem.levelAtArrival,
        masteryAfter: matchedItem.levelAtArrival,
        leveledUp: false,
        adjectiveMasteryBefore: matchedItem.adjectiveLevelAtArrival ?? null,
        adjectiveMasteryAfter: matchedItem.adjectiveLevelAtArrival ?? null,
        adjectiveLeveledUp: false,
        comboHarmonyTriggered: false,
        coupleBonusTriggered: false,
        ferryBonusEarned: false,
      });
      soundEngine.playWrong();
      const qtyMsg = formatQuantityWrongReaction(
        matchedItem.quantity,
        requestedWord.gender,
      );
      set({
        activeCustomers: state.activeCustomers.map((c) =>
          c.order.orderId === orderId
            ? {
                ...c,
                status: 'wrong',
                reactionMessage: qtyMsg,
                reactionSubtext: 'Use the quantity stamps on the left rack!',
              }
            : c,
        ),
        liveAnnouncement: qtyMsg,
      });
      scheduleClearWrongReaction(get, set, orderId);
      return;
    }

    // 4. Adjective stamp check
    const expectedAdj = matchedItem.adjectiveId ?? undefined;
    const actualAdj = deliveredSlot.adjectiveId ?? undefined;
    if (expectedAdj !== actualAdj) {
      telemetry.onDeliveryAttempt({
        customer,
        slot: deliveredSlot,
        wasFocusedCustomer,
        expectedItems: expectedItemsSnapshot,
        matchedItem: matchedSnapshot,
        result: 'wrong_adjective',
        isOrderCompleting: false,
        coinsEarned: 0,
        comboAfter: state.combo,
        masteryBefore: matchedItem.levelAtArrival,
        masteryAfter: matchedItem.levelAtArrival,
        leveledUp: false,
        adjectiveMasteryBefore: matchedItem.adjectiveLevelAtArrival ?? null,
        adjectiveMasteryAfter: matchedItem.adjectiveLevelAtArrival ?? null,
        adjectiveLeveledUp: false,
        comboHarmonyTriggered: false,
        coupleBonusTriggered: false,
        ferryBonusEarned: false,
      });
      soundEngine.playWrong();
      const isPl = matchedItem.quantity > 1;
      const reactionMessage = expectedAdj
        ? `${formatAdjectiveWrongPrefix(requestedWord.gender, isPl)} ${inflectAdjective(expectedAdj, requestedWord.gender, isPl)}!`
        : formatUnwantedAdjectiveReaction(requestedWord.gender, isPl);
      const reactionSubtext = expectedAdj
        ? 'Tap an adjective stamp on the right rack, then tap the slot!'
        : 'Tap that adjective stamp again to clear it!';

      set({
        activeCustomers: state.activeCustomers.map((c) =>
          c.order.orderId === orderId
            ? {
                ...c,
                status: 'wrong',
                reactionMessage,
                reactionSubtext,
              }
            : c,
        ),
        liveAnnouncement: reactionMessage,
      });
      scheduleClearWrongReaction(get, set, orderId);
      return;
    }

    // 5. Complete this item & free the prep slot!
    const now = Date.now();
    const correctFirstTry = customer.wrongAttempts === 0;
    const prevProgress = state.progressMap[requestedWord.id];
    const wasNew = !prevProgress;

    const { next: nextProgress, leveledUp } = computeProgressUpdate(
      prevProgress,
      requestedWord.id,
      {
        correctFirstTry,
        peekedPicture: customer.peekedPicture,
        usedBubbleHint: customer.usedBubbleHint,
        now,
      },
    );

    const adjKey = matchedItem.adjectiveId
      ? adjProgressKey(matchedItem.adjectiveId)
      : null;
    const adjResult = adjKey
      ? computeProgressUpdate(state.progressMap[adjKey], adjKey, {
          correctFirstTry,
          peekedPicture: customer.peekedPicture,
          usedBubbleHint: customer.usedBubbleHint,
          now,
        })
      : null;

    const updatedProgressMap: Record<string, WordProgress> = {
      ...state.progressMap,
      [requestedWord.id]: nextProgress,
      ...(adjKey && adjResult ? { [adjKey]: adjResult.next } : {}),
    };

    const nextDeliveredIndices = [...deliveredIndices, matchedItem.itemIndex];
    const isOrderComplete = nextDeliveredIndices.length >= items.length;
    const nextSlots = [...state.prepSlots];
    nextSlots[slotIdx] = null;

    const nextCombo = isOrderComplete
      ? correctFirstTry
        ? state.combo + 1
        : 1
      : state.combo;

    const harmonyWindowMs =
      ECONOMY_CONFIG.twistBonuses.comboHarmonyWindowMs + perks.harmonyWindowBonusMs;
    const comboHarmonyTriggered = Boolean(
      isOrderComplete &&
        items.length > 1 &&
        state.activeMechanics.enableComboHarmony &&
        customer.firstItemServedAt !== null &&
        now - customer.firstItemServedAt <= harmonyWindowMs,
    );

    const coupleBonusTriggered = Boolean(
      isOrderComplete &&
        customer.order.couplePairId &&
        customer.couplePartnerServed &&
        (customer.coupleGlowRemainingMs ?? 0) > 0,
    );

    const ferryBonusEarned = Boolean(
      isOrderComplete && customer.order.isFerryHorn && !customer.ferryHornMissed,
    );
    const isMattoDailyMatch =
      customer.order.isMattoDaily && matchedItem.wordId === state.mattoDailyWordId;
    const enabledEndlessTwistsCount = state.isEndlessRun
      ? Object.values(state.endlessConfig.twists).filter(Boolean).length
      : 0;

    const coinsEarned = computeOrderPayout({
      levelAtArrival: matchedItem.levelAtArrival,
      adjectiveLevelAtArrival: matchedItem.adjectiveLevelAtArrival,
      quantity: matchedItem.quantity,
      hasAdjective: Boolean(matchedItem.adjectiveId),
      wordKind: requestedWord.kind ?? 'noun',
      itemIndex: matchedItem.itemIndex,
      isOrderComplete,
      nextCombo,
      correctFirstTry,
      peekedPicture: customer.peekedPicture,
      usedBubbleHint: customer.usedBubbleHint,
      isVipAudioOnly: customer.order.isVipAudioOnly,
      revealedVipText: customer.revealedVipText,
      isRainSmudged: Boolean(customer.order.isRainSmudged),
      smudgeWiped: customer.smudgeWiped,
      patienceRatio: customer.patienceMs / Math.max(1, customer.maxPatienceMs),
      characterId: customer.order.characterId,
      isMattoDailyMatch,
      comboHarmonyTriggered,
      coupleBonusTriggered,
      ferryBonusEarned,
      isEndlessRun: state.isEndlessRun,
      enabledEndlessTwistsCount,
      perks,
    });
    const todayKey = getLocalDateKey();
    const updatedProfile: PlayerProfile = {
      ...state.profile,
      coins: state.profile.coins + coinsEarned,
      bestCombo: Math.max(state.profile.bestCombo, nextCombo),
      totalServed: state.profile.totalServed + (isOrderComplete ? 1 : 0),
      lastMattoClaimedDate: customer.order.isMattoDaily
        ? todayKey
        : state.profile.lastMattoClaimedDate,
      unlockedWordIds: Array.from(
        new Set([...(state.profile.unlockedWordIds ?? []), requestedWord.id]),
      ),
    };

    const wordResult: DayWordResult = {
      wordId: requestedWord.id,
      coinsEarned,
      newLevel: nextProgress.level,
      leveledUp,
      wasNew,
      wasMattoDaily: customer.order.isMattoDaily,
    };

    void saveProfile(updatedProfile);
    void saveWordProgress(nextProgress);
    if (adjResult) {
      void saveWordProgress(adjResult.next);
    }

    telemetry.onDeliveryAttempt({
      customer,
      slot: deliveredSlot,
      wasFocusedCustomer,
      expectedItems: expectedItemsSnapshot,
      matchedItem: matchedSnapshot,
      result: 'correct',
      isOrderCompleting: isOrderComplete,
      coinsEarned,
      comboAfter: nextCombo,
      masteryBefore: matchedItem.levelAtArrival,
      masteryAfter: nextProgress.level,
      leveledUp,
      adjectiveMasteryBefore: matchedItem.adjectiveLevelAtArrival ?? null,
      adjectiveMasteryAfter: adjResult ? adjResult.next.level : null,
      adjectiveLeveledUp: adjResult ? adjResult.leveledUp : false,
      comboHarmonyTriggered,
      coupleBonusTriggered,
      ferryBonusEarned,
    });

    if (!isOrderComplete) {
      // Partial delivery on Dual-Item Order: keep customer on stage & start Harmony window
      soundEngine.playCoin(Math.max(1, state.combo));
      set({
        profile: updatedProfile,
        progressMap: updatedProgressMap,
        prepSlots: nextSlots,
        armedTool: null,
        coinsEarnedToday: state.coinsEarnedToday + coinsEarned,
        dayResults: [...state.dayResults, wordResult],
        activeCustomers: state.activeCustomers.map((c) =>
          c.order.orderId === orderId
            ? {
                ...c,
                deliveredItemIndices: nextDeliveredIndices,
                firstItemServedAt: now,
                patienceMs: Math.min(c.maxPatienceMs, c.patienceMs + 6000),
                lastCoinDelta: coinsEarned,
                status: 'waiting',
              }
            : c,
        ),
        liveAnnouncement: `Delivered ${requestedWord.en} (1 of 2)! Serve the second item quickly for a Speed Bonus!`,
      });
      return;
    }

    // Full Order Complete!
    if (comboHarmonyTriggered) {
      soundEngine.playComboHarmony();
    } else if (coupleBonusTriggered) {
      soundEngine.playCelebration();
    } else if (matchedItem.quantity > 1) {
      soundEngine.playMultiItemChime(
        Math.min(matchedItem.quantity, 4),
        Math.min(matchedItem.quantity, 4),
      );
      setTimeout(() => soundEngine.playCoin(nextCombo), 95);
    } else {
      soundEngine.playCoin(nextCombo);
    }

    const reactionChoices = customer.order.isMattoDaily
      ? (['matto'] as const)
      : (['grazie', 'perfetto', 'bravo'] as const);
    const chosenReaction =
      reactionChoices[(state.servedCountToday + customer.lane) % reactionChoices.length];
    const dualSpeedExclamations = ['Al volo!', 'Che velocità!', 'Doppietta!'] as const;
    const pairBannerExclamations = ['Doppia festa!', 'Tutti insieme!', 'Gran festa!'] as const;
    const dualExclamation =
      dualSpeedExclamations[(state.harmonyCountToday + customer.lane) % dualSpeedExclamations.length];
    const pairExclamation =
      pairBannerExclamations[(state.coupleBonusCountToday + customer.lane) % pairBannerExclamations.length];
    const reactionTextMap = {
      grazie: 'Grazie mille!',
      perfetto: 'Perfetto!',
      bravo: 'Bellissimo, grazie!',
      matto: 'Che meraviglia! Proprio quello!',
    };

    setTimeout(() => {
      soundEngine.playReaction(chosenReaction, customer.order.appearance.voiceGender);
    }, 180);

    const nextDayResults = [...state.dayResults, wordResult];
    const nextCoinsToday = state.coinsEarnedToday + coinsEarned;
    const nextBestToday = Math.max(state.bestComboToday, nextCombo);
    const nextServedToday = state.servedCountToday + 1;
    const nextHarmonyCount = state.harmonyCountToday + (comboHarmonyTriggered ? 1 : 0);
    const nextCoupleCount = state.coupleBonusCountToday + (coupleBonusTriggered ? 1 : 0);

    const pairId = customer.order.couplePairId;

    set({
      profile: updatedProfile,
      progressMap: updatedProgressMap,
      prepSlots: nextSlots,
      armedTool: null,
      combo: nextCombo,
      bestComboToday: nextBestToday,
      coinsEarnedToday: nextCoinsToday,
      servedCountToday: nextServedToday,
      harmonyCountToday: nextHarmonyCount,
      coupleBonusCountToday: nextCoupleCount,
      harmonyBannerText: comboHarmonyTriggered
        ? dualExclamation
        : coupleBonusTriggered
          ? pairExclamation
          : null,
      dayResults: nextDayResults,
      activeCustomers: state.activeCustomers.map((c) => {
        if (c.order.orderId === orderId) {
          return {
            ...c,
            deliveredQty: matchedItem.quantity,
            deliveredItemIndices: nextDeliveredIndices,
            comboHarmonyTriggered,
            coupleBonusTriggered,
            status: 'served',
            lastCoinDelta: coinsEarned,
            reactionMessage: comboHarmonyTriggered
              ? dualExclamation
              : reactionTextMap[chosenReaction],
            reactionSubtext: `${requestedWord.articleDef}${requestedWord.it} = ${requestedWord.en}${leveledUp ? ` · Lv ${nextProgress.level}!` : ''}`,
          };
        }
        // Trigger ~10s golden glow on the paired couple partner
        if (
          pairId &&
          c.order.couplePairId === pairId &&
          c.status !== 'served' &&
          c.status !== 'walked-off'
        ) {
          return {
            ...c,
            couplePartnerServed: true,
            coupleGlowRemainingMs:
              ECONOMY_CONFIG.twistBonuses.pairedCoupleGlowMs + perks.coupleGlowBonusMs,
          };
        }
        return c;
      }),
      liveAnnouncement: `Delivered ${requestedWord.en}! Earned ${coinsEarned} coins.`,
    });

    setTimeout(() => {
      const curr = get();
      const stillPresent = curr.activeCustomers.some(
        (c) => c.order.orderId === orderId && c.status === 'served',
      );
      if (!stillPresent || curr.daySummary || curr.pendingComicBeatId) return;

      let remainingActive = curr.activeCustomers.filter(
        (c) => c.order.orderId !== orderId,
      );
      let remainingPending = curr.pendingQueue;
      let focusId = curr.focusedOrderId;
      const prevFocusId = curr.focusedOrderId;

      if (remainingActive.length === 0 && remainingPending.length > 0) {
        const res = spawnNextCustomers(
          remainingPending,
          remainingActive,
          curr.isEndlessRun
            ? 3
            : getMaxConcurrentCustomers(
                curr.activeShiftNumber,
                curr.servedCountToday + curr.walkedOffCountToday,
              ),
          curr.activeShiftNumber,
          computeActivePerks(curr.profile),
        );
        if (res.spawned.length > 0) {
          remainingActive = [...res.adjustedActive, ...res.spawned];
          remainingPending = res.remainingQueue;
          focusId = res.spawned[0].order.orderId;
          telemetry.onCustomersSpawned(
            res.spawned,
            remainingActive,
            focusId,
            curr.progressMap,
          );
          soundEngine.playCustomerArrive();
          if (!curr.registerOpen) {
            setTimeout(() => speakOrder(res.spawned[0].order, false), 260);
          }
        }
      } else if (
        focusId === orderId ||
        !remainingActive.some((c) => c.order.orderId === focusId)
      ) {
        focusId = pickNextFocusId(remainingActive);
        if (focusId && focusId !== prevFocusId) {
          telemetry.onFocusChanged(focusId);
        }
        const nextFocus = remainingActive.find((c) => c.order.orderId === focusId);
        if (nextFocus && !curr.registerOpen) {
          setTimeout(() => speakOrder(nextFocus.order, false), 260);
        }
      }

      if (
        curr.shiftMode === 'customers' &&
        remainingActive.length === 0 &&
        remainingPending.length === 0
      ) {
        soundEngine.playDayComplete();
        const { updatedProfile: finalProf, summary, finaleComicBeatId } =
          completeShiftAndBuildSummary(curr);
        set({
          profile: finalProf,
          activeCustomers: [],
          pendingQueue: [],
          focusedOrderId: null,
          harmonyBannerText: null,
          pendingComicBeatId: finaleComicBeatId,
          pendingPostComicAction: finaleComicBeatId ? 'show-summary' : null,
          pendingSummaryAfterComic: finaleComicBeatId ? summary : null,
          daySummary: finaleComicBeatId ? null : summary,
          modalPaused: Boolean(finaleComicBeatId),
        });
      } else {
        set({
          activeCustomers: remainingActive,
          pendingQueue: remainingPending,
          focusedOrderId: focusId,
          harmonyBannerText: null,
        });
      }
    }, 1050);
  },

  startShift: (shiftNumber, options) => {
    soundEngine.unlock();
    const state = get();
    const clampedShift = Math.max(1, Math.min(160, shiftNumber));
    const shiftCfg = getShiftByGlobalIndex(clampedShift);
    const todayKey = getLocalDateKey();
    const mattoWord = pickMattoWordOfTheDay(CATALOG);
    const mattoClaimed = state.profile.lastMattoClaimedDate === todayKey;

    const {
      orders,
      shiftAdjectiveIds,
      unlockedQuantities,
      unlockedWordIds,
    } = generateCampaignShiftQueue({
      shiftNumber: clampedShift,
      catalog: CATALOG,
      progressMap: state.progressMap,
      unlockedWordIds: state.profile.unlockedWordIds,
      mattoDailyWordId: mattoWord.id,
      mattoDailyAlreadyClaimed: mattoClaimed,
    });

    const nextHighestShift = Math.max(
      state.profile.highestUnlockedShift ?? 1,
      clampedShift,
    );
    const nextDayNumber = Math.max(state.profile.dayNumber, clampedShift);
    const nextUnlockedPiazzas = getUnlockedPiazzaIdsForProfile({
      highestUnlockedShift: nextHighestShift,
      dayNumber: nextDayNumber,
    });

    const updatedProfile: PlayerProfile = {
      ...state.profile,
      dayNumber: nextDayNumber,
      highestUnlockedShift: nextHighestShift,
      unlockedWordIds: Array.from(
        new Set([...(state.profile.unlockedWordIds ?? []), ...unlockedWordIds]),
      ),
      unlockedPiazzas: nextUnlockedPiazzas,
    };
    void saveProfile(updatedProfile);

    // Trigger Start/Turn 2-panel comic beat if unseen
    const beat = shiftCfg.comicBeatId
      ? COMIC_BEATS_BY_ID[shiftCfg.comicBeatId]
      : undefined;
    const shouldShowStartComic = Boolean(
      !options?.skipComic &&
        state.stallOpened &&
        beat &&
        beat.kind !== 'finale' &&
        !updatedProfile.seenComicBeatIds.includes(beat.id),
    );

    const perks = computeActivePerks(updatedProfile);
    const first = orders[0];
    const initialActive = first
      ? [createActiveCustomer(first, 1, clampedShift, perks)]
      : [];

    const durationMs = shiftCfg.durationSeconds * 1000;
    const piazzaId = resolveGameplayPiazzaId({
      isEndlessRun: false,
      chapterId: shiftCfg.chapterId,
    });

    telemetry.startShiftSession({
      shiftNumber: clampedShift,
      shiftId: shiftCfg.id,
      chapterId: shiftCfg.chapterId,
      piazzaId,
      shiftFocus: shiftCfg.focus,
      shiftMode: shiftCfg.mode,
      isEndless: false,
      shiftDurationMs: durationMs,
      shiftAdjectiveIds,
      unlockedQuantities,
      totalCustomers: orders.length,
      audioMutedAtStart: soundEngine.isMuted(),
    });
    telemetry.onCustomersSpawned(
      initialActive,
      initialActive,
      first?.orderId ?? null,
      state.progressMap,
    );

    set({
      isPlayingShift: true,
      isEndlessRun: false,
      activeView: 'map',
      modalPaused: shouldShowStartComic,
      pendingComicBeatId: shouldShowStartComic ? beat!.id : null,
      pendingPostComicAction: shouldShowStartComic ? 'start-shift' : null,
      pendingSummaryAfterComic: null,
      registerOpen: false,
      activeShiftNumber: clampedShift,
      activeShiftId: shiftCfg.id,
      activeChapterId: shiftCfg.chapterId,
      shiftMode: shiftCfg.mode,
      shiftTimeRemainingMs: durationMs,
      shiftDurationMs: durationMs,
      activeMechanics: shiftCfg.mechanics,
      unlockedShiftQuantities: unlockedQuantities,
      profile: updatedProfile,
      mattoDailyWordId: mattoWord.id,
      prepSlots: createEmptyPrepSlots(clampedShift),
      shiftAdjectiveIds,
      armedTool: null,
      rejectedStampSlotId: null,
      pendingQueue: orders.slice(1),
      activeCustomers: initialActive,
      focusedOrderId: first?.orderId ?? null,
      totalOrdersToday: orders.length,
      servedCountToday: 0,
      walkedOffCountToday: 0,
      spawnCooldownMs: 3400,
      combo: 0,
      bestComboToday: 0,
      coinsEarnedToday: 0,
      harmonyCountToday: 0,
      coupleBonusCountToday: 0,
      comboShieldUsedToday: false,
      harmonyBannerText: null,
      dayResults: [],
      daySummary: null,
    });

    if (first && state.stallOpened && !shouldShowStartComic) {
      setTimeout(() => speakOrder(first, false), 320);
    }
  },

  startEndlessRun: (config) => {
    const state = get();
    const todayKey = getLocalDateKey();
    const mattoWord = pickMattoWordOfTheDay(CATALOG);
    const mattoClaimed = state.profile.lastMattoClaimedDate === todayKey;

    const {
      orders,
      shiftAdjectiveIds,
      unlockedQuantities,
      newlyDrippedBonusIds,
    } = generateEndlessQueue({
      endlessConfig: config,
      catalog: CATALOG,
      progressMap: state.progressMap,
      unlockedWordIds: state.profile.unlockedWordIds,
      mattoDailyWordId: mattoWord.id,
      mattoDailyAlreadyClaimed: mattoClaimed,
    });

    const shift160 = getShiftByGlobalIndex(160);
    const mechanics: ShiftMechanicsConfig = {
      ...shift160.mechanics,
      enableAudioVips: config.twists.audioVips,
      enableRainSmudged: config.twists.rainSmudged,
      enableFerryHorn: config.twists.ferryHorn,
      enablePairedCouples: config.twists.pairedCouples,
    };

    const updatedProfile: PlayerProfile = {
      ...state.profile,
      unlockedWordIds: Array.from(
        new Set([...(state.profile.unlockedWordIds ?? []), ...newlyDrippedBonusIds]),
      ),
    };
    void saveProfile(updatedProfile);

    const perks = computeActivePerks(updatedProfile);
    const first = orders[0];
    const initialActive = first ? [createActiveCustomer(first, 1, 160, perks)] : [];
    const durationMs = config.mode === 'timed' ? 150_000 : 0;
    const piazzaId = resolveGameplayPiazzaId({
      isEndlessRun: true,
      endlessPiazzaId: config.piazzaId,
      chapterId: 8,
    });

    telemetry.startShiftSession({
      shiftNumber: 160,
      shiftId: '∞',
      chapterId: 8,
      piazzaId,
      shiftFocus: 'endless',
      shiftMode: config.mode,
      isEndless: true,
      endlessTwists: config.twists,
      shiftDurationMs: durationMs,
      shiftAdjectiveIds,
      unlockedQuantities,
      totalCustomers: orders.length,
      audioMutedAtStart: soundEngine.isMuted(),
    });
    telemetry.onCustomersSpawned(
      initialActive,
      initialActive,
      first?.orderId ?? null,
      state.progressMap,
    );

    set({
      isPlayingShift: true,
      isEndlessRun: true,
      endlessConfig: config,
      activeView: 'map',
      modalPaused: false,
      pendingComicBeatId: null,
      pendingPostComicAction: null,
      pendingSummaryAfterComic: null,
      registerOpen: false,
      activeShiftNumber: 160,
      activeShiftId: '∞',
      activeChapterId: 8,
      shiftMode: config.mode,
      shiftTimeRemainingMs: durationMs,
      shiftDurationMs: durationMs,
      activeMechanics: mechanics,
      unlockedShiftQuantities: unlockedQuantities,
      profile: updatedProfile,
      mattoDailyWordId: mattoWord.id,
      prepSlots: [null, null],
      shiftAdjectiveIds,
      armedTool: null,
      rejectedStampSlotId: null,
      pendingQueue: orders.slice(1),
      activeCustomers: initialActive,
      focusedOrderId: first?.orderId ?? null,
      totalOrdersToday: orders.length,
      servedCountToday: 0,
      walkedOffCountToday: 0,
      spawnCooldownMs: 3200,
      combo: 0,
      bestComboToday: 0,
      coinsEarnedToday: 0,
      harmonyCountToday: 0,
      coupleBonusCountToday: 0,
      comboShieldUsedToday: false,
      harmonyBannerText: null,
      dayResults: [],
      daySummary: null,
    });

    if (first && state.stallOpened) {
      setTimeout(() => speakOrder(first, false), 320);
    }
  },

  exitShiftToMap: () => {
    telemetry.abandonShiftSession();
    set({
      isPlayingShift: false,
      isEndlessRun: false,
      activeView: 'map',
      previousHubView: 'map',
      modalPaused: false,
      pendingComicBeatId: null,
      pendingPostComicAction: null,
      pendingSummaryAfterComic: null,
      registerOpen: false,
      armedTool: null,
      daySummary: null,
      activeCustomers: [],
      pendingQueue: [],
      focusedOrderId: null,
      harmonyBannerText: null,
    });
  },

  startNextDay: () => {
    const state = get();
    if (state.isEndlessRun) {
      state.startEndlessRun(state.endlessConfig);
      return;
    }
    const nextShift = Math.min(160, state.activeShiftNumber + 1);
    state.startShift(nextShift);
  },

  dismissDaySummary: () => {
    get().startNextDay();
  },

  buyOrEquipUpgrade: async (upgradeId) => {
    const state = get();
    const upgrade = STALL_UPGRADES.find((u) => u.id === upgradeId);
    if (!upgrade) return;

    const isSouvenir = upgrade.chapterFinaleReward !== undefined;
    const isUnlocked =
      state.profile.unlockedUpgrades.includes(upgradeId) ||
      (isSouvenir && state.profile.unlockedSouvenirs.includes(upgradeId));

    if (isSouvenir && !isUnlocked) {
      soundEngine.playWrong();
      return;
    }

    if (!isUnlocked && !isUpgradeChapterUnlocked(upgrade, state.profile)) {
      soundEngine.playWrong();
      return;
    }

    if (!isUnlocked && state.profile.coins < upgrade.cost) {
      soundEngine.playWrong();
      return;
    }

    const nextProfile: PlayerProfile = { ...state.profile };
    if (!isUnlocked) {
      nextProfile.coins -= upgrade.cost;
      nextProfile.unlockedUpgrades = [...nextProfile.unlockedUpgrades, upgradeId];
      soundEngine.playCoin(3);
    } else {
      soundEngine.playPickup();
    }

    if (upgrade.slot === 'awning') nextProfile.equippedAwning = upgradeId;
    if (upgrade.slot === 'tiles') nextProfile.equippedTiles = upgradeId;
    if (upgrade.slot === 'wood') nextProfile.equippedWood = upgradeId;
    if (upgrade.slot === 'wrap') nextProfile.equippedWrap = upgradeId;
    if (upgrade.slot === 'bell') nextProfile.equippedBell = upgradeId;
    if (upgrade.slot === 'trinket') nextProfile.equippedTrinket = upgradeId;
    if (upgrade.slot === 'souvenir') nextProfile.equippedSouvenir = upgradeId;

    await saveProfile(nextProfile);
    set({ profile: nextProfile });
  },

  buyEquipmentTier: async (trackId) => {
    const state = get();
    const nextTier = getEquipmentNextTier(trackId, state.profile);
    if (!nextTier) {
      soundEngine.playWrong();
      return;
    }
    if (!isChapterUnlockedForProfile(nextTier.unlockChapter, state.profile)) {
      soundEngine.playWrong();
      return;
    }
    if (state.profile.coins < nextTier.cost) {
      soundEngine.playWrong();
      return;
    }

    const nextProfile: PlayerProfile = {
      ...state.profile,
      coins: state.profile.coins - nextTier.cost,
      equipmentLevels: {
        ...DEFAULT_EQUIPMENT_LEVELS,
        ...(state.profile.equipmentLevels ?? {}),
        [trackId]: nextTier.tier,
      },
    };
    soundEngine.playCoin(3);
    await saveProfile(nextProfile);
    set({ profile: nextProfile });
  },

  buyOrEquipPiazzaDecoration: async (piazzaId, slot, decorationId) => {
    const state = get();
    if (!isPiazzaUnlockedForProfile(piazzaId, state.profile)) {
      soundEngine.playWrong();
      return;
    }
    const dec = PIAZZA_DECORATIONS_BY_ID[decorationId];
    if (!dec || dec.piazzaId !== piazzaId || dec.slot !== slot) return;

    const isUnlocked = state.profile.unlockedPiazzaDecorations.includes(decorationId);
    const currentEquipped = state.profile.equippedPiazzaDecorations?.[piazzaId]?.[slot];

    if (!isUnlocked && state.profile.coins < dec.cost) {
      soundEngine.playWrong();
      return;
    }

    const nextProfile: PlayerProfile = {
      ...state.profile,
      equippedPiazzaDecorations: {
        ...state.profile.equippedPiazzaDecorations,
      },
    };

    if (!isUnlocked) {
      nextProfile.coins -= dec.cost;
      nextProfile.unlockedPiazzaDecorations = [
        ...nextProfile.unlockedPiazzaDecorations,
        decorationId,
      ];
      soundEngine.playCoin(3);
    } else {
      soundEngine.playPickup();
    }

    const prevSlotMap = nextProfile.equippedPiazzaDecorations[piazzaId] ?? {};
    const nextVal = currentEquipped === decorationId ? undefined : decorationId;
    nextProfile.equippedPiazzaDecorations[piazzaId] = {
      ...prevSlotMap,
      [slot]: nextVal,
    };

    await saveProfile(nextProfile);
    set({ profile: nextProfile });
  },

  dismissComicBeat: () => {
    soundEngine.stopVoice();
    const state = get();
    const beatId = state.pendingComicBeatId;
    if (!beatId) return;

    const nextSeen = state.profile.seenComicBeatIds.includes(beatId)
      ? state.profile.seenComicBeatIds
      : [...state.profile.seenComicBeatIds, beatId];
    const updatedProfile: PlayerProfile = {
      ...state.profile,
      seenComicBeatIds: nextSeen,
    };
    void saveProfile(updatedProfile);

    const action = state.pendingPostComicAction;
    const pendingSum = state.pendingSummaryAfterComic;

    set({
      profile: updatedProfile,
      pendingComicBeatId: null,
      pendingPostComicAction: null,
      pendingSummaryAfterComic: null,
      modalPaused: false,
      ...(action === 'show-summary' && pendingSum
        ? { daySummary: pendingSum }
        : {}),
    });

    if (action === 'start-shift' && state.activeCustomers[0]) {
      setTimeout(() => speakOrder(state.activeCustomers[0].order, false), 240);
    }
  },

  openComicBeatReplay: (beatId) => {
    if (!COMIC_BEATS_BY_ID[beatId]) return;
    soundEngine.unlock();
    soundEngine.playPickup();
    set({ replayingComicBeatId: beatId });
  },

  closeComicBeatReplay: () => {
    soundEngine.stopVoice();
    set({ replayingComicBeatId: null });
  },
}));

export function getUnlockedSnapshotForProfile(
  profile: PlayerProfile,
): ReturnType<typeof computeCampaignUnlocksUpToShift> {
  return computeCampaignUnlocksUpToShift(
    Math.max(1, profile.highestUnlockedShift ?? 1),
    CATALOG,
    profile.unlockedWordIds ?? [],
  );
}
