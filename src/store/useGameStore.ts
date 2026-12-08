import { create } from 'zustand';
import catalogJson from '../data/catalog.json';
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
  computeShiftAdjectives,
  getPrepSlotCapacity,
  getShiftConfig,
} from '../data/shifts';
import { STALL_UPGRADES } from '../data/upgrades';
import {
  DEFAULT_PROFILE,
  loadOrInitState,
  saveProfile,
  saveWordProgress,
} from '../db/database';
import { soundEngine } from '../engine/audio';
import { formatWrongReaction } from '../engine/italian';
import { getLocalDateKey, pickMattoWordOfTheDay } from '../engine/mattoDaily';
import {
  computeInitialPatienceMs,
  computeProgressUpdate,
  computeShiftStars,
  DAY_1_STARTER_IDS,
  generateMarketDayQueue,
  getMaxConcurrentCustomers,
} from '../engine/scheduler';
import type {
  ActiveCustomer,
  ArmedTool,
  CustomerOrder,
  DaySummary,
  DayWordResult,
  OrderQuantity,
  PlayerProfile,
  PrepSlotItem,
  StampQuantity,
  VocabWord,
  WordProgress,
} from '../types/game';

export const CATALOG: VocabWord[] = catalogJson as VocabWord[];
export const CATALOG_BY_ID: Record<string, VocabWord> = Object.fromEntries(
  CATALOG.map((w) => [w.id, w]),
);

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

interface GameState {
  hydrated: boolean;
  stallOpened: boolean;
  isPlayingShift: boolean;
  activeView: AppView;
  previousHubView: HubView;
  activeShiftNumber: number;
  profile: PlayerProfile;
  progressMap: Record<string, WordProgress>;

  mattoDailyWordId: string;
  pendingQueue: CustomerOrder[];
  activeCustomers: ActiveCustomer[];
  focusedOrderId: string | null;
  prepSlots: (PrepSlotItem | null)[];
  shiftAdjectiveIds: AdjectiveId[];
  armedTool: ArmedTool | null;

  totalOrdersToday: number;
  servedCountToday: number;
  walkedOffCountToday: number;
  spawnCooldownMs: number;
  modalPaused: boolean;

  combo: number;
  bestComboToday: number;
  coinsEarnedToday: number;
  dayResults: DayWordResult[];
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
  applyQuantityStampToSlot: (slotId: string, quantity: StampQuantity) => void;
  applyAdjectiveStampToSlot: (slotId: string, adjectiveId: string) => void;
  toggleWrapTool: () => void;
  toggleDiscardTool: () => void;
  clearArmedTool: () => void;
  tapPrepSlot: (slotId: string) => void;
  wrapPrepSlot: (slotId: string) => void;
  discardPrepSlot: (slotId: string) => void;
  focusCustomer: (orderId: string) => void;
  tickTimers: (dtMs: number) => void;
  replayAudio: (slow?: boolean, orderId?: string) => void;
  peekOrHintBubble: (orderId?: string) => void;
  conjureWord: (wordId: string, quantity?: OrderQuantity, adjectiveId?: string) => boolean;
  deliverItem: (slotId: string, targetOrderId?: string) => void;
  startShift: (shiftNumber: number) => void;
  exitShiftToMap: () => void;
  startNextDay: () => void;
  buyOrEquipUpgrade: (upgradeId: string) => Promise<void>;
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

function getScheduleSeedWordIds(progressMap: Record<string, WordProgress>): string[] {
  const seenIds = Object.keys(progressMap).filter((id) => Boolean(CATALOG_BY_ID[id]));
  return seenIds.length >= 4 ? seenIds.slice(0, 4) : DAY_1_STARTER_IDS;
}

function createActiveCustomer(
  order: CustomerOrder,
  lane: 0 | 1 | 2,
  shiftNumber: number,
): ActiveCustomer {
  const maxPatienceMs = computeInitialPatienceMs(order, false, shiftNumber);
  return {
    order,
    lane,
    patienceMs: maxPatienceMs,
    maxPatienceMs,
    deliveredQty: 0,
    status: 'waiting',
    peekedPicture: false,
    revealedVipText: false,
    usedBubbleHint: false,
    wrongAttempts: 0,
    reactionMessage: null,
    reactionSubtext: null,
    lastCoinDelta: null,
  };
}

function speakOrder(order: CustomerOrder, slow = false): void {
  const word = CATALOG_BY_ID[order.wordId];
  if (!word) return;
  const clipId = getOrderAudioClipId(order.wordId, order.quantity, order.adjectiveId);
  const fallback = formatOrderFullItalian(word, order.quantity, order.adjectiveId);
  soundEngine.playWordRequest(clipId, slow, fallback);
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

function pickNextOrderFromQueue(
  pendingQueue: CustomerOrder[],
  activeCustomers: ActiveCustomer[],
): { picked: CustomerOrder; remaining: CustomerOrder[] } | null {
  if (pendingQueue.length === 0) return null;
  const activeWords = new Set(activeCustomers.map((c) => c.order.wordId));
  let idx = pendingQueue.findIndex((o) => !activeWords.has(o.wordId));
  if (idx < 0) idx = 0;
  const picked = pendingQueue[idx];
  const remaining = [
    ...pendingQueue.slice(0, idx),
    ...pendingQueue.slice(idx + 1),
  ];
  return { picked, remaining };
}

function finalizeShiftSummary(state: GameState): DaySummary {
  const starsEarned = computeShiftStars(
    state.servedCountToday,
    state.totalOrdersToday,
    state.walkedOffCountToday,
  );
  const shiftNum = state.activeShiftNumber;
  const prevStars = state.profile.shiftStars?.[shiftNum] ?? 0;
  const nextShiftStars = {
    ...(state.profile.shiftStars ?? {}),
    [shiftNum]: Math.max(prevStars, starsEarned) as 1 | 2 | 3,
  };
  const nextHighest = Math.max(
    state.profile.highestUnlockedShift ?? 1,
    shiftNum + 1,
  );
  const updatedProfile: PlayerProfile = {
    ...state.profile,
    shiftStars: nextShiftStars,
    highestUnlockedShift: nextHighest,
  };
  void saveProfile(updatedProfile);

  return {
    dayNumber: state.profile.dayNumber,
    shiftNumber: shiftNum,
    starsEarned,
    customersServed: state.servedCountToday,
    walkedOffCount: state.walkedOffCountToday,
    totalCustomers: state.totalOrdersToday,
    coinsEarned: state.coinsEarnedToday,
    bestComboToday: state.bestComboToday,
    results: state.dayResults,
  };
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

export const useGameStore = create<GameState>((set, get) => ({
  hydrated: false,
  stallOpened: false,
  isPlayingShift: false,
  activeView: 'map',
  previousHubView: 'map',
  activeShiftNumber: 1,
  profile: DEFAULT_PROFILE,
  progressMap: {},

  mattoDailyWordId: pickMattoWordOfTheDay(CATALOG).id,
  pendingQueue: [],
  activeCustomers: [],
  focusedOrderId: null,
  prepSlots: [null],
  shiftAdjectiveIds: DEFAULT_SHIFT_ADJECTIVES,
  armedTool: null,

  totalOrdersToday: 0,
  servedCountToday: 0,
  walkedOffCountToday: 0,
  spawnCooldownMs: 3600,
  modalPaused: false,

  combo: 0,
  bestComboToday: 0,
  coinsEarnedToday: 0,
  dayResults: [],
  daySummary: null,

  registerOpen: false,
  bellRinging: false,
  liveAnnouncement: '',

  hydrate: async () => {
    const { profile, progressMap } = await loadOrInitState();
    const todayKey = getLocalDateKey();
    const mattoWord = pickMattoWordOfTheDay(CATALOG);
    const mattoClaimed = profile.lastMattoClaimedDate === todayKey;
    const shiftNum = profile.highestUnlockedShift || profile.dayNumber || 1;
    const shiftCfg = getShiftConfig(shiftNum);

    const fullQueue = generateMarketDayQueue({
      catalog: CATALOG,
      progressMap,
      counterWordIds: getScheduleSeedWordIds(progressMap),
      dayNumber: shiftNum,
      stage: shiftCfg.stage,
      customerCount: shiftCfg.customerCount,
      mattoDailyWordId: mattoWord.id,
      mattoDailyAlreadyClaimed: mattoClaimed,
    });

    const first = fullQueue[0];
    const initialActive = first
      ? [createActiveCustomer(first, 1, shiftNum)]
      : [];

    set({
      hydrated: true,
      activeShiftNumber: shiftNum,
      profile,
      progressMap,
      mattoDailyWordId: mattoWord.id,
      prepSlots: createEmptyPrepSlots(shiftNum),
      shiftAdjectiveIds: computeShiftAdjectives(fullQueue, shiftNum),
      armedTool: null,
      pendingQueue: fullQueue.slice(1),
      activeCustomers: initialActive,
      focusedOrderId: first?.orderId ?? null,
      totalOrdersToday: fullQueue.length,
      servedCountToday: 0,
      walkedOffCountToday: 0,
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
    set({ registerOpen: open, armedTool: null });
  },

  setModalPaused: (paused) => {
    set({ modalPaused: paused });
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

  applyQuantityStampToSlot: (slotId, quantity) => {
    const state = get();
    const slotIdx = state.prepSlots.findIndex((s) => s?.slotId === slotId);
    if (slotIdx < 0) return;
    const item = state.prepSlots[slotIdx];
    if (!item) return;

    const word = CATALOG_BY_ID[item.wordId];
    if (!word) return;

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

    soundEngine.playModifierStamp();
    set({
      prepSlots: nextSlots,
      armedTool: null,
      liveAnnouncement: `Stamped ${phrase}.`,
    });
  },

  applyAdjectiveStampToSlot: (slotId, adjectiveId) => {
    if (!ADJECTIVES_BY_ID[adjectiveId]) return;
    const state = get();
    const slotIdx = state.prepSlots.findIndex((s) => s?.slotId === slotId);
    if (slotIdx < 0) return;
    const item = state.prepSlots[slotIdx];
    if (!item) return;

    const word = CATALOG_BY_ID[item.wordId];
    if (!word) return;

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
      state.wrapPrepSlot(slotId);
      return;
    }
    if (tool.kind === 'discard') {
      state.discardPrepSlot(slotId);
      return;
    }
    if (tool.kind === 'quantity') {
      state.applyQuantityStampToSlot(slotId, tool.quantity);
      return;
    }
    state.applyAdjectiveStampToSlot(slotId, tool.adjectiveId);
  },

  wrapPrepSlot: (slotId) => {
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

    const nextSlots = [...state.prepSlots];
    nextSlots[slotIdx] = {
      ...item,
      isBoxed: true,
      lastUsedAt: Date.now(),
      isNewConjure: false,
    };

    soundEngine.playBoxWrap();
    set({
      prepSlots: nextSlots,
      armedTool: null,
      liveAnnouncement: `Packed ${word ? word.en : 'order'} in a box.`,
    });
  },

  discardPrepSlot: (slotId) => {
    const state = get();
    const slotIdx = state.prepSlots.findIndex((s) => s?.slotId === slotId);
    if (slotIdx < 0) return;
    const item = state.prepSlots[slotIdx];
    if (!item) return;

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
    set({ focusedOrderId: orderId });
    speakOrder(target.order, false);
  },

  tickTimers: (rawDtMs) => {
    const dtMs = Math.min(250, Math.max(0, rawDtMs));
    if (dtMs <= 0) return;

    const state = get();
    if (
      !state.stallOpened ||
      !state.isPlayingShift ||
      state.modalPaused ||
      state.daySummary
    ) {
      return;
    }

    const resolvedCount = state.servedCountToday + state.walkedOffCountToday;
    const maxConcurrent = getMaxConcurrentCustomers(
      state.activeShiftNumber,
      resolvedCount,
    );

    let nextCustomers = state.activeCustomers;
    let nextPending = state.pendingQueue;
    let nextFocusedId = state.focusedOrderId;
    let nextSpawnCooldown = state.spawnCooldownMs;
    let nextCombo = state.combo;
    let nextWalkedOffCount = state.walkedOffCountToday;
    const newlyWalkedOff: ActiveCustomer[] = [];
    let changed = false;

    if (nextCustomers.length > 0) {
      nextCustomers = nextCustomers.map((c) => {
        if (c.status !== 'waiting' && c.status !== 'wrong') return c;
        const drainRate = state.registerOpen
          ? c.order.levelAtArrival === 0 || c.order.adjectiveLevelAtArrival === 0
            ? 0
            : 0.16
          : 1.0;
        if (drainRate === 0) return c;

        const nextPatience = Math.max(0, c.patienceMs - dtMs * drainRate);
        changed = true;
        if (nextPatience <= 0) {
          const walked: ActiveCustomer = {
            ...c,
            patienceMs: 0,
            status: 'walked-off',
            reactionMessage: 'Pazienza, torno dopo!',
            reactionSubtext: 'They’ll swing by again later!',
          };
          newlyWalkedOff.push(walked);
          return walked;
        }
        return { ...c, patienceMs: nextPatience };
      });
    }

    if (newlyWalkedOff.length > 0) {
      nextCombo = 0;
      nextWalkedOffCount += newlyWalkedOff.length;
      soundEngine.playWalkOff();
      const firstWalk = newlyWalkedOff[0];
      setTimeout(() => {
        soundEngine.playReaction('walkoff', firstWalk.order.appearance.voiceGender);
      }, 150);
    }

    if (nextPending.length > 0 && nextCustomers.length < maxConcurrent) {
      if (nextCustomers.length === 0) {
        const pickedRes = pickNextOrderFromQueue(nextPending, nextCustomers);
        if (pickedRes) {
          const lane = chooseFreeLane(nextCustomers);
          const newcomer = createActiveCustomer(
            pickedRes.picked,
            lane,
            state.activeShiftNumber,
          );
          nextCustomers = [...nextCustomers, newcomer];
          nextPending = pickedRes.remaining;
          nextFocusedId = newcomer.order.orderId;
          nextSpawnCooldown = maxConcurrent >= 3 ? 3800 : 4800;
          changed = true;
          soundEngine.playCustomerArrive();
          if (!state.registerOpen) {
            setTimeout(() => speakOrder(newcomer.order, false), 220);
          }
        }
      } else if (!state.registerOpen) {
        nextSpawnCooldown -= dtMs;
        changed = true;
        if (nextSpawnCooldown <= 0) {
          const pickedRes = pickNextOrderFromQueue(nextPending, nextCustomers);
          if (pickedRes) {
            const lane = chooseFreeLane(nextCustomers);
            const newcomer = createActiveCustomer(
              pickedRes.picked,
              lane,
              state.activeShiftNumber,
            );
            nextCustomers = [...nextCustomers, newcomer];
            nextPending = pickedRes.remaining;
            nextSpawnCooldown = maxConcurrent >= 3 ? 4000 : 5200;
            soundEngine.playCustomerArrive();
          }
        }
      }
    }

    if (!changed && newlyWalkedOff.length === 0) return;

    set({
      activeCustomers: nextCustomers,
      pendingQueue: nextPending,
      focusedOrderId: nextFocusedId,
      spawnCooldownMs: nextSpawnCooldown,
      combo: nextCombo,
      walkedOffCountToday: nextWalkedOffCount,
      ...(newlyWalkedOff.length > 0
        ? { liveAnnouncement: 'A customer got tired of waiting and left playfully.' }
        : {}),
    });

    for (const walked of newlyWalkedOff) {
      const walkedId = walked.order.orderId;
      setTimeout(() => {
        const curr = get();
        const stillThere = curr.activeCustomers.some(
          (c) => c.order.orderId === walkedId && c.status === 'walked-off',
        );
        if (!stillThere) return;

        let remainingActive = curr.activeCustomers.filter(
          (c) => c.order.orderId !== walkedId,
        );
        let remainingPending = curr.pendingQueue;
        let focusId = curr.focusedOrderId;

        if (remainingActive.length === 0 && remainingPending.length > 0) {
          const pickedRes = pickNextOrderFromQueue(remainingPending, remainingActive);
          if (pickedRes) {
            const newcomer = createActiveCustomer(
              pickedRes.picked,
              1,
              curr.activeShiftNumber,
            );
            remainingActive = [newcomer];
            remainingPending = pickedRes.remaining;
            focusId = newcomer.order.orderId;
            soundEngine.playCustomerArrive();
            if (!curr.registerOpen) {
              setTimeout(() => speakOrder(newcomer.order, false), 260);
            }
          }
        } else if (
          focusId === walkedId ||
          !remainingActive.some((c) => c.order.orderId === focusId)
        ) {
          focusId = pickNextFocusId(remainingActive);
          const nextFocus = remainingActive.find((c) => c.order.orderId === focusId);
          if (nextFocus && !curr.registerOpen) {
            setTimeout(() => speakOrder(nextFocus.order, false), 260);
          }
        }

        if (remainingActive.length === 0 && remainingPending.length === 0) {
          soundEngine.playDayComplete();
          const summary = finalizeShiftSummary(curr);
          const updatedProfile = {
            ...curr.profile,
            shiftStars: {
              ...(curr.profile.shiftStars ?? {}),
              [summary.shiftNumber]: Math.max(
                curr.profile.shiftStars?.[summary.shiftNumber] ?? 0,
                summary.starsEarned,
              ) as 1 | 2 | 3,
            },
            highestUnlockedShift: Math.max(
              curr.profile.highestUnlockedShift ?? 1,
              summary.shiftNumber + 1,
            ),
          };
          set({
            profile: updatedProfile,
            activeCustomers: [],
            pendingQueue: [],
            focusedOrderId: null,
            daySummary: summary,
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

    if (slow) {
      soundEngine.playBell();
      set({ bellRinging: true });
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

    if ((wordLevel === 1 || adjLevel === 1) && !customer.peekedPicture) {
      updated = { ...customer, peekedPicture: true };
      announcement = 'Hint peeked.';
    } else if ((wordLevel === 2 || adjLevel === 2) && !customer.usedBubbleHint) {
      updated = { ...customer, usedBubbleHint: true, peekedPicture: true };
      announcement = 'Visual hint revealed.';
    } else if (customer.order.isVipAudioOnly) {
      if (!customer.revealedVipText) {
        updated = { ...customer, revealedVipText: true };
        announcement = 'Italian phrase revealed.';
      } else if (!customer.usedBubbleHint) {
        updated = { ...customer, usedBubbleHint: true, peekedPicture: true };
        announcement = 'Visual hint revealed.';
      }
    }

    if (!updated) return;
    set({
      activeCustomers: state.activeCustomers.map((c) =>
        c.order.orderId === targetId ? updated : c,
      ),
      liveAnnouncement: announcement,
    });
  },

  conjureWord: (wordId, quantity = 1, adjectiveId) => {
    const state = get();
    const word = CATALOG_BY_ID[wordId];
    if (!word) return false;

    const firstEmptyIdx = state.prepSlots.findIndex((s) => s === null);
    if (firstEmptyIdx === -1) {
      soundEngine.playCounterThud();
      set({
        liveAnnouncement: 'Banco pieno! Consegna o butta un ordine.',
      });
      return false;
    }

    const targetQty = Math.max(1, Math.min(5, quantity)) as OrderQuantity;
    const neededWords = new Set(
      state.activeCustomers
        .filter((c) => c.status === 'waiting' || c.status === 'wrong')
        .map((c) => c.order.wordId),
    );
    const isTarget = neededWords.has(wordId);

    const nextSlots = [...state.prepSlots];
    nextSlots[firstEmptyIdx] = makePrepSlotItem(
      wordId,
      firstEmptyIdx as 0 | 1,
      targetQty,
      adjectiveId,
      !isTarget,
    );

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

    const requestedWord = CATALOG_BY_ID[customer.order.wordId];
    const deliveredWord = CATALOG_BY_ID[deliveredSlot.wordId];
    if (!requestedWord || !deliveredWord) return;

    const orderId = customer.order.orderId;

    // 1. Must be wrapped in a box first
    if (!deliveredSlot.isBoxed) {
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

    // 2. Wrong base item -> gentle humorous reaction
    if (deliveredWord.id !== requestedWord.id) {
      soundEngine.playWrong();
      const wrongPhraseKey = customer.wrongAttempts % 2 === 0 ? 'wrong_1' : 'wrong_2';
      setTimeout(() => {
        soundEngine.playReaction(wrongPhraseKey, customer.order.appearance.voiceGender);
      }, 150);

      set({
        combo: 0,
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
        liveAnnouncement: `Wrong item: ${deliveredWord.en}. Customer asked for ${requestedWord.it}.`,
      });
      scheduleClearWrongReaction(get, set, orderId);
      return;
    }

    // 3. Quantity stamp check
    if (deliveredSlot.quantity !== customer.order.quantity) {
      soundEngine.playWrong();
      const qtyMsg = formatQuantityWrongReaction(
        customer.order.quantity,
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

    // 4. Adjective stamp check (missing, wrong, or unwanted modifier)
    const expectedAdj = customer.order.adjectiveId ?? undefined;
    const actualAdj = deliveredSlot.adjectiveId ?? undefined;
    if (expectedAdj !== actualAdj) {
      soundEngine.playWrong();
      const isPl = customer.order.quantity > 1;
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

    // 5. Complete order & free the prep slot!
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
      },
    );

    const nextCombo = correctFirstTry ? state.combo + 1 : 1;
    const baseCoins =
      10 +
      customer.order.levelAtArrival * 4 +
      (customer.order.quantity > 1 ? 4 : 0) +
      (customer.order.adjectiveId ? 5 : 0);
    const noPeekBonus =
      (customer.order.levelAtArrival >= 1 ||
        (customer.order.adjectiveLevelAtArrival ?? 0) >= 1) &&
      !customer.peekedPicture &&
      !customer.usedBubbleHint
        ? 5
        : 0;
    const comboBonus = Math.min(nextCombo - 1, 5) * 2;
    const rawCoins = baseCoins + noPeekBonus + comboBonus;
    const coinsEarned = customer.order.isMattoDaily ? rawCoins * 3 : rawCoins;

    if (customer.order.quantity > 1) {
      soundEngine.playMultiItemChime(customer.order.quantity, customer.order.quantity);
      setTimeout(() => soundEngine.playCoin(nextCombo), 95);
    } else {
      soundEngine.playCoin(nextCombo);
    }

    const reactionChoices = customer.order.isMattoDaily
      ? (['matto'] as const)
      : (['grazie', 'perfetto', 'bravo'] as const);
    const chosenReaction =
      reactionChoices[(state.servedCountToday + customer.lane) % reactionChoices.length];
    const reactionTextMap = {
      grazie: 'Grazie mille!',
      perfetto: 'Perfetto!',
      bravo: 'Bellissimo, grazie!',
      matto: 'Che meraviglia! Proprio quello!',
    };

    setTimeout(() => {
      soundEngine.playReaction(chosenReaction, customer.order.appearance.voiceGender);
    }, 180);

    const todayKey = getLocalDateKey();
    const updatedProfile: PlayerProfile = {
      ...state.profile,
      coins: state.profile.coins + coinsEarned,
      bestCombo: Math.max(state.profile.bestCombo, nextCombo),
      totalServed: state.profile.totalServed + 1,
      lastMattoClaimedDate: customer.order.isMattoDaily
        ? todayKey
        : state.profile.lastMattoClaimedDate,
    };

    const adjKey = customer.order.adjectiveId
      ? adjProgressKey(customer.order.adjectiveId)
      : null;
    const adjResult = adjKey
      ? computeProgressUpdate(state.progressMap[adjKey], adjKey, {
          correctFirstTry,
          peekedPicture: customer.peekedPicture,
          usedBubbleHint: customer.usedBubbleHint,
        })
      : null;

    const updatedProgressMap: Record<string, WordProgress> = {
      ...state.progressMap,
      [requestedWord.id]: nextProgress,
      ...(adjKey && adjResult ? { [adjKey]: adjResult.next } : {}),
    };

    const nextSlots = [...state.prepSlots];
    nextSlots[slotIdx] = null;

    const wordResult: DayWordResult = {
      wordId: requestedWord.id,
      coinsEarned,
      newLevel: nextProgress.level,
      leveledUp,
      wasNew,
      wasMattoDaily: customer.order.isMattoDaily,
    };

    const nextDayResults = [...state.dayResults, wordResult];
    const nextCoinsToday = state.coinsEarnedToday + coinsEarned;
    const nextBestToday = Math.max(state.bestComboToday, nextCombo);
    const nextServedToday = state.servedCountToday + 1;

    void saveProfile(updatedProfile);
    void saveWordProgress(nextProgress);
    if (adjResult) {
      void saveWordProgress(adjResult.next);
    }

    set({
      profile: updatedProfile,
      progressMap: updatedProgressMap,
      prepSlots: nextSlots,
      armedTool: null,
      combo: nextCombo,
      bestComboToday: nextBestToday,
      coinsEarnedToday: nextCoinsToday,
      servedCountToday: nextServedToday,
      dayResults: nextDayResults,
      activeCustomers: state.activeCustomers.map((c) =>
        c.order.orderId === orderId
          ? {
              ...c,
              deliveredQty: customer.order.quantity,
              status: 'served',
              lastCoinDelta: coinsEarned,
              reactionMessage: reactionTextMap[chosenReaction],
              reactionSubtext: `${requestedWord.articleDef}${requestedWord.it} = ${requestedWord.en}${leveledUp ? ` · Lv ${nextProgress.level}!` : ''}`,
            }
          : c,
      ),
      liveAnnouncement: `Delivered ${requestedWord.en}! Earned ${coinsEarned} coins.`,
    });

    setTimeout(() => {
      const curr = get();
      const stillPresent = curr.activeCustomers.some(
        (c) => c.order.orderId === orderId && c.status === 'served',
      );
      if (!stillPresent) return;

      let remainingActive = curr.activeCustomers.filter(
        (c) => c.order.orderId !== orderId,
      );
      let remainingPending = curr.pendingQueue;
      let focusId = curr.focusedOrderId;

      if (remainingActive.length === 0 && remainingPending.length > 0) {
        const pickedRes = pickNextOrderFromQueue(remainingPending, remainingActive);
        if (pickedRes) {
          const newcomer = createActiveCustomer(
            pickedRes.picked,
            1,
            curr.activeShiftNumber,
          );
          remainingActive = [newcomer];
          remainingPending = pickedRes.remaining;
          focusId = newcomer.order.orderId;
          soundEngine.playCustomerArrive();
          if (!curr.registerOpen) {
            setTimeout(() => speakOrder(newcomer.order, false), 260);
          }
        }
      } else if (
        focusId === orderId ||
        !remainingActive.some((c) => c.order.orderId === focusId)
      ) {
        focusId = pickNextFocusId(remainingActive);
        const nextFocus = remainingActive.find((c) => c.order.orderId === focusId);
        if (nextFocus && !curr.registerOpen) {
          setTimeout(() => speakOrder(nextFocus.order, false), 260);
        }
      }

      if (remainingActive.length === 0 && remainingPending.length === 0) {
        soundEngine.playDayComplete();
        const summary = finalizeShiftSummary(curr);
        const updatedProf = {
          ...curr.profile,
          shiftStars: {
            ...(curr.profile.shiftStars ?? {}),
            [summary.shiftNumber]: Math.max(
              curr.profile.shiftStars?.[summary.shiftNumber] ?? 0,
              summary.starsEarned,
            ) as 1 | 2 | 3,
          },
          highestUnlockedShift: Math.max(
            curr.profile.highestUnlockedShift ?? 1,
            summary.shiftNumber + 1,
          ),
        };
        set({
          profile: updatedProf,
          activeCustomers: [],
          pendingQueue: [],
          focusedOrderId: null,
          daySummary: summary,
        });
      } else {
        set({
          activeCustomers: remainingActive,
          pendingQueue: remainingPending,
          focusedOrderId: focusId,
        });
      }
    }, 1050);
  },

  startShift: (shiftNumber) => {
    const state = get();
    const todayKey = getLocalDateKey();
    const mattoWord = pickMattoWordOfTheDay(CATALOG);
    const mattoClaimed = state.profile.lastMattoClaimedDate === todayKey;
    const shiftCfg = getShiftConfig(shiftNumber);

    const updatedProfile: PlayerProfile = {
      ...state.profile,
      dayNumber: Math.max(state.profile.dayNumber, shiftNumber),
    };
    void saveProfile(updatedProfile);

    const fullQueue = generateMarketDayQueue({
      catalog: CATALOG,
      progressMap: state.progressMap,
      counterWordIds: getScheduleSeedWordIds(state.progressMap),
      dayNumber: shiftNumber,
      stage: shiftCfg.stage,
      customerCount: shiftCfg.customerCount,
      mattoDailyWordId: mattoWord.id,
      mattoDailyAlreadyClaimed: mattoClaimed,
    });

    const first = fullQueue[0];
    const initialActive = first
      ? [createActiveCustomer(first, 1, shiftNumber)]
      : [];

    set({
      isPlayingShift: true,
      activeView: 'map',
      modalPaused: false,
      registerOpen: false,
      activeShiftNumber: shiftNumber,
      profile: updatedProfile,
      mattoDailyWordId: mattoWord.id,
      prepSlots: createEmptyPrepSlots(shiftNumber),
      shiftAdjectiveIds: computeShiftAdjectives(fullQueue, shiftNumber),
      armedTool: null,
      pendingQueue: fullQueue.slice(1),
      activeCustomers: initialActive,
      focusedOrderId: first?.orderId ?? null,
      totalOrdersToday: fullQueue.length,
      servedCountToday: 0,
      walkedOffCountToday: 0,
      spawnCooldownMs: 3400,
      bestComboToday: 0,
      coinsEarnedToday: 0,
      dayResults: [],
      daySummary: null,
    });

    if (first && state.stallOpened) {
      setTimeout(() => speakOrder(first, false), 320);
    }
  },

  exitShiftToMap: () => {
    set({
      isPlayingShift: false,
      activeView: 'map',
      previousHubView: 'map',
      modalPaused: false,
      registerOpen: false,
      armedTool: null,
      daySummary: null,
      activeCustomers: [],
      pendingQueue: [],
      focusedOrderId: null,
    });
  },

  startNextDay: () => {
    const nextShift = get().activeShiftNumber + 1;
    get().startShift(nextShift);
  },

  dismissDaySummary: () => {
    get().startNextDay();
  },

  buyOrEquipUpgrade: async (upgradeId) => {
    const state = get();
    const upgrade = STALL_UPGRADES.find((u) => u.id === upgradeId);
    if (!upgrade) return;

    const isUnlocked = state.profile.unlockedUpgrades.includes(upgradeId);
    if (!isUnlocked && state.profile.coins < upgrade.cost) {
      soundEngine.playWrong();
      return;
    }

    let nextProfile: PlayerProfile = { ...state.profile };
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
    if (upgrade.slot === 'trinket') nextProfile.equippedTrinket = upgradeId;

    await saveProfile(nextProfile);
    set({ profile: nextProfile });
  },
}));
