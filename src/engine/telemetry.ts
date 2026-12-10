import { adjProgressKey } from '../data/adjectives';
import { CATALOG_BY_ID } from '../data/vocab';
import { dexieTelemetryStorage } from '../db/database';
import type {
  ActiveCustomer,
  DaySummary,
  EndlessTwistsConfig,
  MasteryLevel,
  OrderItemSpec,
  OrderQuantity,
  PrepSlotItem,
  ShiftFocus,
  ShiftMode,
  StampQuantity,
  WordProgress,
} from '../types/game';
import {
  TELEMETRY_SCHEMA_VERSION,
  type ConjureMeta,
  type ConjureSource,
  type DeliveryAttemptRecord,
  type DeliveryResultKind,
  type EncounterItemRecord,
  type ExpectedItemSnapshot,
  type InteractionMethod,
  type LearningEventRecord,
  type LearningEventType,
  type OrderEncounterRecord,
  type ShiftSessionRecord,
  type StampRejectReason,
  type TelemetryStorage,
} from '../types/telemetry';
import { getLocalDateKey } from './mattoDaily';
import { APP_VERSION } from './version';

const CHECKPOINT_INTERVAL_MS = 5000;

interface PrepSlotMeta {
  wordId: string;
  conjureSource: ConjureSource;
  modifiersTypedQty: boolean;
  modifiersTypedAdj: boolean;
  quantityStampCount: number;
  adjectiveStampCount: number;
  addedAt: number;
  boxedAt: number | null;
}

interface RegisterVisit {
  openedAt: number;
  conjuredInVisit: boolean;
  searchMissCount: number;
}

export interface StartShiftTelemetryInput {
  shiftNumber: number;
  shiftId: string;
  chapterId: number;
  piazzaId: string;
  shiftFocus: ShiftFocus;
  shiftMode: ShiftMode;
  isEndless: boolean;
  endlessTwists?: EndlessTwistsConfig;
  shiftDurationMs: number;
  shiftAdjectiveIds: string[];
  unlockedQuantities: StampQuantity[];
  totalCustomers: number;
  audioMutedAtStart: boolean;
}

export interface DeliveryAttemptTelemetryInput {
  customer: ActiveCustomer;
  slot: PrepSlotItem;
  wasFocusedCustomer: boolean;
  expectedItems: ExpectedItemSnapshot[];
  matchedItem: ExpectedItemSnapshot | null;
  result: DeliveryResultKind;
  isOrderCompleting: boolean;
  coinsEarned: number;
  comboAfter: number;
  masteryBefore: MasteryLevel | null;
  masteryAfter: MasteryLevel | null;
  leveledUp: boolean;
  adjectiveMasteryBefore: MasteryLevel | null;
  adjectiveMasteryAfter: MasteryLevel | null;
  adjectiveLeveledUp: boolean;
  comboHarmonyTriggered: boolean;
  coupleBonusTriggered: boolean;
  ferryBonusEarned: boolean;
}

export function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function cloneShiftSession(record: ShiftSessionRecord): ShiftSessionRecord {
  return {
    ...record,
    shiftAdjectiveIds: [...record.shiftAdjectiveIds],
    unlockedQuantities: [...record.unlockedQuantities],
    ...(record.endlessTwists ? { endlessTwists: { ...record.endlessTwists } } : {}),
  };
}

function cloneOrderEncounter(record: OrderEncounterRecord): OrderEncounterRecord {
  return {
    ...record,
    items: record.items.map((item) => ({ ...item })),
    wordIds: [...record.wordIds],
    adjectiveIds: [...record.adjectiveIds],
  };
}

function cloneDeliveryAttempt(record: DeliveryAttemptRecord): DeliveryAttemptRecord {
  return {
    ...record,
    expectedItems: record.expectedItems.map((item) => ({ ...item })),
    expectedWordIds: [...record.expectedWordIds],
  };
}

function cloneLearningEvent(record: LearningEventRecord): LearningEventRecord {
  return {
    ...record,
    payload: { ...record.payload },
  };
}

export interface MemoryTelemetryStorage extends TelemetryStorage {
  shiftSessions: ShiftSessionRecord[];
  orderEncounters: OrderEncounterRecord[];
  deliveryAttempts: DeliveryAttemptRecord[];
  learningEvents: LearningEventRecord[];
  clear: () => void;
}

export function createMemoryTelemetryStorage(): MemoryTelemetryStorage {
  const shiftSessions: ShiftSessionRecord[] = [];
  const orderEncounters: OrderEncounterRecord[] = [];
  const deliveryAttempts: DeliveryAttemptRecord[] = [];
  const learningEvents: LearningEventRecord[] = [];

  const upsert = <T>(
    arr: T[],
    item: T,
    getId: (entry: T) => string,
  ): void => {
    const id = getId(item);
    const idx = arr.findIndex((existing) => getId(existing) === id);
    if (idx >= 0) {
      arr[idx] = item;
    } else {
      arr.push(item);
    }
  };

  return {
    shiftSessions,
    orderEncounters,
    deliveryAttempts,
    learningEvents,
    clear() {
      shiftSessions.length = 0;
      orderEncounters.length = 0;
      deliveryAttempts.length = 0;
      learningEvents.length = 0;
    },
    async putShiftSession(record: ShiftSessionRecord) {
      upsert(shiftSessions, cloneShiftSession(record), (r) => r.sessionId);
    },
    async putOrderEncounter(record: OrderEncounterRecord) {
      upsert(orderEncounters, cloneOrderEncounter(record), (r) => r.encounterId);
    },
    async putDeliveryAttempt(record: DeliveryAttemptRecord) {
      deliveryAttempts.push(cloneDeliveryAttempt(record));
    },
    async putLearningEvent(record: LearningEventRecord) {
      learningEvents.push(cloneLearningEvent(record));
    },
    async getInProgressSessions() {
      return shiftSessions
        .filter((s) => s.outcome === 'in_progress')
        .map(cloneShiftSession);
    },
    async getActiveEncounters() {
      return orderEncounters
        .filter((e) => e.outcome === 'active')
        .map(cloneOrderEncounter);
    },
  };
}

function normalizeItemsForTelemetry(customer: ActiveCustomer): OrderItemSpec[] {
  const order = customer.order;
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

export class LearningTelemetry {
  private storage: TelemetryStorage = dexieTelemetryStorage;
  private activeSession: ShiftSessionRecord | null = null;
  private activeEncounters = new Map<string, OrderEncounterRecord>();
  private attemptCounts = new Map<string, number>();
  private firstItemStageMs = new Map<string, number>();
  private prepSlotMeta = new Map<string, PrepSlotMeta>();
  private registerVisit: RegisterVisit | null = null;
  private isModalPaused = false;
  private isAppHidden = false;
  private effectivePauseStartedAt: number | null = null;
  private lastCheckpointAt = 0;
  private dirty = false;

  setStorage(storage: TelemetryStorage): void {
    this.storage = storage;
  }

  resetRuntime(): void {
    this.activeSession = null;
    this.activeEncounters.clear();
    this.attemptCounts.clear();
    this.firstItemStageMs.clear();
    this.prepSlotMeta.clear();
    this.registerVisit = null;
    this.isModalPaused = false;
    this.isAppHidden = false;
    this.effectivePauseStartedAt = null;
    this.lastCheckpointAt = 0;
    this.dirty = false;
  }

  getActiveSession(): ShiftSessionRecord | null {
    return this.activeSession ? cloneShiftSession(this.activeSession) : null;
  }

  async recoverOrphanedRecords(): Promise<void> {
    const now = Date.now();
    const [sessions, encounters] = await Promise.all([
      this.storage.getInProgressSessions(),
      this.storage.getActiveEncounters(),
    ]);

    const tasks: Promise<void>[] = [];
    for (const session of sessions) {
      if (this.activeSession && session.sessionId === this.activeSession.sessionId) {
        continue;
      }
      tasks.push(
        this.storage.putShiftSession({
          ...session,
          outcome: 'abandoned',
          endedAt: session.endedAt ?? session.updatedAt,
          updatedAt: now,
        }),
      );
    }

    for (const encounter of encounters) {
      const active = this.activeEncounters.get(encounter.orderId);
      if (active && active.encounterId === encounter.encounterId) {
        continue;
      }
      tasks.push(
        this.storage.putOrderEncounter({
          ...encounter,
          outcome: 'shift_ended',
          resolvedAt: encounter.resolvedAt ?? encounter.updatedAt,
          cleanFirstTry: false,
          updatedAt: now,
        }),
      );
    }

    if (tasks.length > 0) {
      await Promise.all(tasks);
    }
  }

  startShiftSession(input: StartShiftTelemetryInput): void {
    if (this.activeSession) {
      this.abandonShiftSession();
    }

    const now = Date.now();
    const session: ShiftSessionRecord = {
      schemaVersion: TELEMETRY_SCHEMA_VERSION,
      sessionId: generateUuid(),
      localDate: getLocalDateKey(new Date(now)),
      startedAt: now,
      endedAt: null,
      createdAt: now,
      updatedAt: now,
      appVersion: APP_VERSION,

      shiftNumber: input.shiftNumber,
      shiftId: input.shiftId,
      chapterId: input.chapterId,
      piazzaId: input.piazzaId,
      shiftFocus: input.shiftFocus,
      shiftMode: input.shiftMode,
      isEndless: input.isEndless,
      ...(input.endlessTwists ? { endlessTwists: { ...input.endlessTwists } } : {}),
      shiftDurationMs: input.shiftDurationMs,
      shiftAdjectiveIds: [...input.shiftAdjectiveIds],
      unlockedQuantities: [...input.unlockedQuantities],

      audioMutedAtStart: input.audioMutedAtStart,
      wasMutedDuringShift: input.audioMutedAtStart,

      activePlayMs: 0,
      pausedMs: 0,
      pauseCount: 0,

      outcome: 'in_progress',
      starsEarned: null,
      customersServed: 0,
      customersWalkedOff: 0,
      totalCustomers: input.totalCustomers,
      coinsEarned: 0,
      completionBonus: 0,
      bestCombo: 0,
      harmonyCount: 0,
      coupleBonusCount: 0,

      wrongDeliveryCount: 0,
      wrongWordCount: 0,
      wrongQuantityCount: 0,
      wrongAdjectiveCount: 0,
      unboxedAttemptCount: 0,
      hintsUsedCount: 0,
      audioReplayCount: 0,
      slowBellCount: 0,
    };

    this.activeSession = session;
    this.activeEncounters.clear();
    this.attemptCounts.clear();
    this.firstItemStageMs.clear();
    this.prepSlotMeta.clear();
    this.registerVisit = null;
    this.isModalPaused = false;
    this.isAppHidden = false;
    this.effectivePauseStartedAt = null;
    this.lastCheckpointAt = now;
    this.dirty = false;

    void this.storage.putShiftSession(cloneShiftSession(session));
  }

  onCustomersSpawned(
    spawned: ActiveCustomer[],
    allActiveCustomers: ActiveCustomer[],
    focusedOrderId: string | null,
    progressMap: Record<string, WordProgress>,
  ): void {
    if (!this.activeSession || spawned.length === 0) return;

    const now = Date.now();
    const activeWaitingCount = allActiveCustomers.filter(
      (c) => c.status === 'waiting' || c.status === 'wrong',
    ).length;
    const concurrentCount = Math.max(1, activeWaitingCount);

    for (const c of allActiveCustomers) {
      const existing = this.activeEncounters.get(c.order.orderId);
      if (!existing) continue;
      let changed = false;
      if (concurrentCount > existing.concurrentCustomersPeak) {
        existing.concurrentCustomersPeak = concurrentCount;
        changed = true;
      }
      if (existing.lane !== c.lane) {
        existing.lane = c.lane;
        changed = true;
      }
      if (changed) {
        existing.updatedAt = now;
        void this.storage.putOrderEncounter(cloneOrderEncounter(existing));
      }
    }

    for (const customer of spawned) {
      const order = customer.order;
      if (this.activeEncounters.has(order.orderId)) continue;

      const rawItems = normalizeItemsForTelemetry(customer);
      const items: EncounterItemRecord[] = rawItems.map((it) => {
        const word = CATALOG_BY_ID[it.wordId];
        return {
          itemIndex: it.itemIndex,
          wordId: it.wordId,
          wordKind: word?.kind ?? 'noun',
          wordCategory: word?.category ?? 'unknown',
          quantity: it.quantity,
          ...(it.adjectiveId ? { adjectiveId: it.adjectiveId } : {}),
          ...(it.modalFrame ? { modalFrame: it.modalFrame } : {}),
          levelAtArrival: it.levelAtArrival,
          ...(it.adjectiveLevelAtArrival !== undefined
            ? { adjectiveLevelAtArrival: it.adjectiveLevelAtArrival }
            : {}),
          wasNewWord: !progressMap[it.wordId],
          ...(it.adjectiveId
            ? { wasNewAdjective: !progressMap[adjProgressKey(it.adjectiveId)] }
            : {}),
          delivered: false,
          deliveredAt: null,
          activeOnStageAtDeliveryMs: null,
          focusedAtDeliveryMs: null,
          levelAfter: null,
          adjectiveLevelAfter: null,
          leveledUp: false,
          adjectiveLeveledUp: false,
          coinsEarned: 0,
        };
      });

      const encounter: OrderEncounterRecord = {
        schemaVersion: TELEMETRY_SCHEMA_VERSION,
        encounterId: generateUuid(),
        sessionId: this.activeSession.sessionId,
        orderId: order.orderId,
        localDate: getLocalDateKey(new Date(now)),
        createdAt: now,
        updatedAt: now,

        shiftNumber: this.activeSession.shiftNumber,
        chapterId: this.activeSession.chapterId,
        isEndless: this.activeSession.isEndless,
        characterId: order.characterId,
        lane: customer.lane,
        concurrentCustomersAtArrival: concurrentCount,
        concurrentCustomersPeak: concurrentCount,

        items,
        wordIds: Array.from(new Set(items.map((it) => it.wordId))),
        adjectiveIds: Array.from(
          new Set(
            items
              .map((it) => it.adjectiveId)
              .filter((adjId): adjId is string => Boolean(adjId)),
          ),
        ),
        isDualOrder: items.length > 1,
        isVipAudioOnly: Boolean(order.isVipAudioOnly),
        isMattoDaily: Boolean(order.isMattoDaily),
        isRainSmudged: Boolean(order.isRainSmudged),
        ...(order.smudgedToken ? { smudgedToken: order.smudgedToken } : {}),
        isFerryHorn: Boolean(order.isFerryHorn),
        ...(order.couplePairId ? { couplePairId: order.couplePairId } : {}),
        ...(order.coupleRole ? { coupleRole: order.coupleRole } : {}),
        couplePartnerWalkedOff: false,
        hasParrotEcho: Boolean(order.parrotEchoWord),

        arrivedAt: now,
        firstFocusedAt: order.orderId === focusedOrderId ? now : null,
        firstItemServedAt: null,
        resolvedAt: null,
        activeOnStageMs: 0,
        focusedMs: 0,
        registerOpenWhileFocusedMs: 0,
        timeToFirstItemMs: null,
        firstToSecondItemMs: null,

        patienceMaxMs: customer.maxPatienceMs,
        patienceRemainingMs: customer.patienceMs,
        patienceRemainingRatio:
          customer.maxPatienceMs > 0 ? customer.patienceMs / customer.maxPatienceMs : 0,

        outcome: 'active',
        cleanFirstTry: false,
        wrongWordCount: 0,
        wrongQuantityCount: 0,
        wrongAdjectiveCount: 0,
        unboxedAttemptCount: 0,
        totalWrongAttempts: 0,
        coinsEarned: 0,
        comboAfter: null,

        audioReplayCount: 0,
        slowBellCount: 0,
        peekedPicture: Boolean(customer.peekedPicture),
        usedBubbleHint: Boolean(customer.usedBubbleHint),
        revealedVipText: Boolean(customer.revealedVipText),
        smudgeWiped: !order.isRainSmudged || Boolean(customer.smudgeWiped),
        smudgeWipedAfterMs: null,
        ferryHornMissed: Boolean(customer.ferryHornMissed),
        ferryBonusEarned: false,
        comboHarmonyTriggered: false,
        coupleBonusTriggered: false,
      };

      this.activeEncounters.set(order.orderId, encounter);
      this.attemptCounts.set(order.orderId, 0);
      void this.storage.putOrderEncounter(cloneOrderEncounter(encounter));
    }
  }

  onTick(
    dtMs: number,
    ctx: {
      focusedOrderId: string | null;
      registerOpen: boolean;
      activeCustomers: ActiveCustomer[];
    },
  ): void {
    if (!this.activeSession || dtMs <= 0) return;

    const now = Date.now();
    this.activeSession.activePlayMs += dtMs;
    this.activeSession.updatedAt = now;

    for (const c of ctx.activeCustomers) {
      if (c.status !== 'waiting' && c.status !== 'wrong') continue;
      const enc = this.activeEncounters.get(c.order.orderId);
      if (!enc) continue;

      enc.activeOnStageMs += dtMs;
      enc.patienceRemainingMs = c.patienceMs;
      enc.patienceRemainingRatio =
        c.maxPatienceMs > 0 ? c.patienceMs / c.maxPatienceMs : 0;
      enc.lane = c.lane;
      if (c.order.orderId === ctx.focusedOrderId) {
        if (enc.firstFocusedAt === null) {
          enc.firstFocusedAt = now;
        }
        enc.focusedMs += dtMs;
        if (ctx.registerOpen) {
          enc.registerOpenWhileFocusedMs += dtMs;
        }
      }
      enc.updatedAt = now;
    }

    this.dirty = true;
    if (now - this.lastCheckpointAt >= CHECKPOINT_INTERVAL_MS) {
      void this.flushActiveState(true);
    }
  }

  onFocusChanged(orderId: string | null): void {
    if (!this.activeSession || !orderId) return;
    const enc = this.activeEncounters.get(orderId);
    if (!enc) return;
    if (enc.firstFocusedAt === null) {
      const now = Date.now();
      enc.firstFocusedAt = now;
      enc.updatedAt = now;
      void this.storage.putOrderEncounter(cloneOrderEncounter(enc));
    }
  }

  onAudioReplay(
    orderId: string,
    slow: boolean,
    trigger: 'bubble_tap' | 'portrait_tap' | 'slow_bell',
  ): void {
    if (!this.activeSession) return;
    const now = Date.now();
    const enc = this.activeEncounters.get(orderId) ?? null;

    this.activeSession.audioReplayCount += 1;
    if (slow) {
      this.activeSession.slowBellCount += 1;
    }
    this.activeSession.updatedAt = now;
    void this.storage.putShiftSession(cloneShiftSession(this.activeSession));

    if (enc) {
      enc.audioReplayCount += 1;
      if (slow) {
        enc.slowBellCount += 1;
      }
      enc.updatedAt = now;
      void this.storage.putOrderEncounter(cloneOrderEncounter(enc));
    }

    this.emitEvent('audio_replay', {
      timestamp: now,
      encounterId: enc?.encounterId ?? null,
      orderId,
      wordId: enc?.items[0]?.wordId ?? null,
      adjectiveId: enc?.items[0]?.adjectiveId ?? null,
      payload: {
        slow,
        trigger,
        isVipAudioOnly: enc?.isVipAudioOnly ?? false,
        activeOnStageMs: enc?.activeOnStageMs ?? 0,
      },
    });
  }

  onHintUsed(
    orderId: string,
    kind: 'hint_peek' | 'hint_bubble' | 'vip_text_reveal',
    updatedCustomer: ActiveCustomer,
  ): void {
    if (!this.activeSession) return;
    const now = Date.now();
    const enc = this.activeEncounters.get(orderId) ?? null;

    this.activeSession.hintsUsedCount += 1;
    this.activeSession.updatedAt = now;
    void this.storage.putShiftSession(cloneShiftSession(this.activeSession));

    if (enc) {
      enc.peekedPicture = updatedCustomer.peekedPicture;
      enc.usedBubbleHint = updatedCustomer.usedBubbleHint;
      enc.revealedVipText = updatedCustomer.revealedVipText;
      enc.updatedAt = now;
      void this.storage.putOrderEncounter(cloneOrderEncounter(enc));
    }

    this.emitEvent(kind, {
      timestamp: now,
      encounterId: enc?.encounterId ?? null,
      orderId,
      wordId: updatedCustomer.order.wordId,
      adjectiveId: updatedCustomer.order.adjectiveId ?? null,
      payload: {
        levelAtArrival: updatedCustomer.order.levelAtArrival,
        adjectiveLevelAtArrival: updatedCustomer.order.adjectiveLevelAtArrival ?? null,
        isVipAudioOnly: updatedCustomer.order.isVipAudioOnly,
        activeOnStageMs: enc?.activeOnStageMs ?? 0,
      },
    });
  }

  onSmudgeWiped(orderId: string): void {
    if (!this.activeSession) return;
    const now = Date.now();
    const enc = this.activeEncounters.get(orderId) ?? null;

    if (enc) {
      enc.smudgeWiped = true;
      enc.smudgeWipedAfterMs = enc.activeOnStageMs;
      enc.updatedAt = now;
      void this.storage.putOrderEncounter(cloneOrderEncounter(enc));
    }

    this.emitEvent('smudge_wiped', {
      timestamp: now,
      encounterId: enc?.encounterId ?? null,
      orderId,
      wordId: enc?.items[0]?.wordId ?? null,
      adjectiveId: enc?.items[0]?.adjectiveId ?? null,
      payload: {
        smudgedToken: enc?.smudgedToken ?? null,
        smudgeWipedAfterMs: enc?.smudgeWipedAfterMs ?? 0,
      },
    });
  }

  onFerryHornMissed(orderId: string): void {
    if (!this.activeSession) return;
    const now = Date.now();
    const enc = this.activeEncounters.get(orderId) ?? null;

    if (enc) {
      enc.ferryHornMissed = true;
      enc.updatedAt = now;
      void this.storage.putOrderEncounter(cloneOrderEncounter(enc));
    }

    this.emitEvent('ferry_horn_missed', {
      timestamp: now,
      encounterId: enc?.encounterId ?? null,
      orderId,
      wordId: enc?.items[0]?.wordId ?? null,
      adjectiveId: enc?.items[0]?.adjectiveId ?? null,
      payload: {
        activeOnStageMs: enc?.activeOnStageMs ?? 0,
      },
    });
  }

  onCustomerWalkedOff(customer: ActiveCustomer): void {
    if (!this.activeSession) return;
    const now = Date.now();
    const orderId = customer.order.orderId;
    const enc = this.activeEncounters.get(orderId);

    this.activeSession.customersWalkedOff += 1;
    this.activeSession.updatedAt = now;
    void this.storage.putShiftSession(cloneShiftSession(this.activeSession));

    if (enc) {
      enc.outcome = 'walked_off';
      enc.resolvedAt = now;
      enc.patienceRemainingMs = 0;
      enc.patienceRemainingRatio = 0;
      enc.cleanFirstTry = false;
      enc.updatedAt = now;
      this.activeEncounters.delete(orderId);
      void this.storage.putOrderEncounter(cloneOrderEncounter(enc));
    }
  }

  onCouplePartnerWalkedOff(survivingOrderIds: string[]): void {
    if (!this.activeSession || survivingOrderIds.length === 0) return;
    const now = Date.now();
    for (const orderId of survivingOrderIds) {
      const enc = this.activeEncounters.get(orderId);
      if (!enc) continue;
      enc.couplePartnerWalkedOff = true;
      enc.updatedAt = now;
      void this.storage.putOrderEncounter(cloneOrderEncounter(enc));
    }
  }

  onRegisterOpen(ctx: {
    focusedOrderId: string | null;
    activeCustomerCount: number;
    isCounterFull: boolean;
  }): void {
    if (!this.activeSession) return;
    const now = Date.now();
    if (!this.registerVisit) {
      this.registerVisit = {
        openedAt: now,
        conjuredInVisit: false,
        searchMissCount: 0,
      };
    }

    const enc = ctx.focusedOrderId
      ? this.activeEncounters.get(ctx.focusedOrderId) ?? null
      : null;

    this.emitEvent('register_open', {
      timestamp: now,
      encounterId: enc?.encounterId ?? null,
      orderId: ctx.focusedOrderId,
      wordId: enc?.items[0]?.wordId ?? null,
      adjectiveId: enc?.items[0]?.adjectiveId ?? null,
      payload: {
        activeCustomerCount: ctx.activeCustomerCount,
        isCounterFull: ctx.isCounterFull,
      },
    });
  }

  onRegisterClose(reason: 'manual' | 'conjured' | 'shift_ended' = 'manual'): void {
    if (!this.activeSession || !this.registerVisit) return;
    const now = Date.now();
    this.closeRegisterVisitIfOpen(now, reason);
  }

  onRegisterConjure(input: {
    slot: PrepSlotItem;
    meta?: ConjureMeta;
    wasNeededByActiveCustomer: boolean;
    matchedFocusedCustomer: boolean;
    focusedOrderId: string | null;
    closedRegister: boolean;
  }): void {
    if (!this.activeSession) return;
    const now = Date.now();
    const source: ConjureSource = input.meta?.source ?? 'direct';
    const modifiersTypedQty = Boolean(input.meta?.parsedExplicitQty && input.slot.quantity > 1);
    const modifiersTypedAdj = Boolean(input.meta?.parsedExplicitAdj && input.slot.adjectiveId);

    this.prepSlotMeta.set(input.slot.slotId, {
      wordId: input.slot.wordId,
      conjureSource: source,
      modifiersTypedQty,
      modifiersTypedAdj,
      quantityStampCount: 0,
      adjectiveStampCount: 0,
      addedAt: input.slot.addedAt,
      boxedAt: null,
    });

    let openDurationMs: number | null = null;
    if (this.registerVisit) {
      this.registerVisit.conjuredInVisit = true;
      openDurationMs = Math.max(0, now - this.registerVisit.openedAt);
    }

    const focusedEnc = input.focusedOrderId
      ? this.activeEncounters.get(input.focusedOrderId) ?? null
      : null;

    this.emitEvent('register_conjure', {
      timestamp: now,
      encounterId: focusedEnc?.encounterId ?? null,
      orderId: input.focusedOrderId,
      wordId: input.slot.wordId,
      adjectiveId: input.slot.adjectiveId ?? null,
      payload: {
        slotId: input.slot.slotId,
        slotIndex: input.slot.slotIndex,
        quantity: input.slot.quantity,
        source,
        rawQuery: input.meta?.rawQuery ?? null,
        selectedCategory: input.meta?.selectedCategory ?? null,
        parsedExplicitQty: Boolean(input.meta?.parsedExplicitQty),
        parsedExplicitAdj: Boolean(input.meta?.parsedExplicitAdj),
        wasNeededByActiveCustomer: input.wasNeededByActiveCustomer,
        matchedFocusedCustomer: input.matchedFocusedCustomer,
        openDurationMs,
      },
    });

    if (input.closedRegister && this.registerVisit) {
      this.closeRegisterVisitIfOpen(now, 'conjured');
    }
  }

  onRegisterSearchMiss(input: {
    rawQuery: string;
    normalizedTerm: string;
    parsedQuantity: OrderQuantity;
    parsedAdjectiveId?: string;
    activeCustomerWordIds: string[];
    focusedOrderId: string | null;
    focusedWordId: string | null;
  }): void {
    if (!this.activeSession) return;
    const now = Date.now();
    if (this.registerVisit) {
      this.registerVisit.searchMissCount += 1;
    }

    const enc = input.focusedOrderId
      ? this.activeEncounters.get(input.focusedOrderId) ?? null
      : null;

    this.emitEvent('register_search_miss', {
      timestamp: now,
      encounterId: enc?.encounterId ?? null,
      orderId: input.focusedOrderId,
      wordId: input.focusedWordId,
      adjectiveId: input.parsedAdjectiveId ?? null,
      payload: {
        rawQuery: input.rawQuery,
        normalizedTerm: input.normalizedTerm,
        parsedQuantity: input.parsedQuantity,
        parsedAdjectiveId: input.parsedAdjectiveId ?? null,
        activeCustomerWordIds: input.activeCustomerWordIds,
        focusedWordId: input.focusedWordId,
      },
    });
  }

  onRegisterAudioPlay(
    wordId: string,
    slow: boolean,
    fromTipPanel: boolean,
    focusedOrderId: string | null,
  ): void {
    if (!this.activeSession) return;
    const now = Date.now();
    const enc = focusedOrderId ? this.activeEncounters.get(focusedOrderId) ?? null : null;

    this.emitEvent('register_audio_play', {
      timestamp: now,
      encounterId: enc?.encounterId ?? null,
      orderId: focusedOrderId,
      wordId,
      adjectiveId: null,
      payload: {
        slow,
        fromTipPanel,
      },
    });
  }

  onRegisterTipExpand(wordId: string, focusedOrderId: string | null): void {
    if (!this.activeSession) return;
    const now = Date.now();
    const enc = focusedOrderId ? this.activeEncounters.get(focusedOrderId) ?? null : null;

    this.emitEvent('register_tip_expand', {
      timestamp: now,
      encounterId: enc?.encounterId ?? null,
      orderId: focusedOrderId,
      wordId,
      adjectiveId: null,
      payload: {},
    });
  }

  onStampApplied(input: {
    stampKind: 'quantity' | 'adjective';
    quantity?: StampQuantity;
    adjectiveId?: string;
    action: 'set' | 'cleared';
    resultingQuantity: OrderQuantity;
    resultingAdjectiveId?: string;
    interactionMethod: InteractionMethod;
    slotId: string;
    wordId: string;
  }): void {
    if (!this.activeSession) return;
    const now = Date.now();
    const meta = this.prepSlotMeta.get(input.slotId);
    if (meta) {
      if (input.stampKind === 'quantity') {
        meta.quantityStampCount += 1;
      } else {
        meta.adjectiveStampCount += 1;
      }
    }

    this.emitEvent('stamp_applied', {
      timestamp: now,
      encounterId: null,
      orderId: null,
      wordId: input.wordId,
      adjectiveId: input.adjectiveId ?? null,
      payload: {
        stampKind: input.stampKind,
        quantity: input.quantity ?? null,
        adjectiveId: input.adjectiveId ?? null,
        action: input.action,
        resultingQuantity: input.resultingQuantity,
        resultingAdjectiveId: input.resultingAdjectiveId ?? null,
        interactionMethod: input.interactionMethod,
        slotId: input.slotId,
      },
    });
  }

  onStampRejected(input: {
    stampKind: 'quantity' | 'adjective';
    quantity?: StampQuantity;
    adjectiveId?: string;
    reason: StampRejectReason;
    interactionMethod: InteractionMethod;
    slotId: string;
    wordId: string;
  }): void {
    if (!this.activeSession) return;
    const now = Date.now();

    this.emitEvent('stamp_rejected', {
      timestamp: now,
      encounterId: null,
      orderId: null,
      wordId: input.wordId,
      adjectiveId: input.adjectiveId ?? null,
      payload: {
        stampKind: input.stampKind,
        quantity: input.quantity ?? null,
        adjectiveId: input.adjectiveId ?? null,
        reason: input.reason,
        interactionMethod: input.interactionMethod,
        slotId: input.slotId,
      },
    });
  }

  onSlotWrapped(slot: PrepSlotItem, interactionMethod: InteractionMethod): void {
    if (!this.activeSession) return;
    const now = Date.now();
    const meta = this.prepSlotMeta.get(slot.slotId);
    if (meta) {
      meta.boxedAt = now;
    }

    this.emitEvent('slot_wrapped', {
      timestamp: now,
      encounterId: null,
      orderId: null,
      wordId: slot.wordId,
      adjectiveId: slot.adjectiveId ?? null,
      payload: {
        slotId: slot.slotId,
        slotIndex: slot.slotIndex,
        quantity: slot.quantity,
        interactionMethod,
        slotAgeMs: Math.max(0, now - (meta?.addedAt ?? slot.addedAt)),
      },
    });
  }

  onSlotDiscarded(
    slot: PrepSlotItem,
    wasNeededByActiveCustomer: boolean,
    interactionMethod: InteractionMethod,
  ): void {
    if (!this.activeSession) return;
    const now = Date.now();
    const meta = this.prepSlotMeta.get(slot.slotId);
    this.prepSlotMeta.delete(slot.slotId);

    this.emitEvent('slot_discarded', {
      timestamp: now,
      encounterId: null,
      orderId: null,
      wordId: slot.wordId,
      adjectiveId: slot.adjectiveId ?? null,
      payload: {
        slotId: slot.slotId,
        slotIndex: slot.slotIndex,
        quantity: slot.quantity,
        isBoxed: slot.isBoxed,
        wasNeededByActiveCustomer,
        interactionMethod,
        slotAgeMs: Math.max(0, now - (meta?.addedAt ?? slot.addedAt)),
      },
    });
  }

  onDeliveryAttempt(input: DeliveryAttemptTelemetryInput): void {
    if (!this.activeSession) return;
    const { customer, slot, result } = input;
    const orderId = customer.order.orderId;
    const enc = this.activeEncounters.get(orderId);
    if (!enc) return;

    const now = Date.now();
    const priorAttempts = this.attemptCounts.get(orderId) ?? 0;
    const attemptIndexOnOrder = priorAttempts + 1;
    this.attemptCounts.set(orderId, attemptIndexOnOrder);

    const slotMeta = this.prepSlotMeta.get(slot.slotId);
    const wasFirstTryOnOrder = result === 'correct' && enc.totalWrongAttempts === 0;
    const wasClean =
      wasFirstTryOnOrder &&
      !customer.peekedPicture &&
      !customer.usedBubbleHint &&
      !customer.revealedVipText;

    const primaryExpected = input.matchedItem ?? input.expectedItems[0];
    const patienceRatio =
      customer.maxPatienceMs > 0 ? customer.patienceMs / customer.maxPatienceMs : 0;

    const attempt: DeliveryAttemptRecord = {
      schemaVersion: TELEMETRY_SCHEMA_VERSION,
      attemptId: generateUuid(),
      sessionId: this.activeSession.sessionId,
      encounterId: enc.encounterId,
      orderId,
      localDate: getLocalDateKey(new Date(now)),
      timestamp: now,
      createdAt: now,
      updatedAt: now,

      shiftNumber: this.activeSession.shiftNumber,
      chapterId: this.activeSession.chapterId,
      isEndless: this.activeSession.isEndless,
      characterId: customer.order.characterId,
      isDualOrder: enc.isDualOrder,
      isVipAudioOnly: enc.isVipAudioOnly,
      isRainSmudged: enc.isRainSmudged,
      smudgeWasWiped: customer.smudgeWiped,
      isFerryHorn: enc.isFerryHorn,
      isMattoDaily: enc.isMattoDaily,
      wasFocusedCustomer: input.wasFocusedCustomer,

      attemptIndexOnOrder,
      activeOnStageMs: enc.activeOnStageMs,
      focusedMs: enc.focusedMs,
      patienceRemainingMs: customer.patienceMs,
      patienceRemainingRatio: patienceRatio,

      expectedItems: input.expectedItems.map((it) => ({ ...it })),
      expectedWordIds: input.expectedItems.map((it) => it.wordId),
      matchedItemIndex: input.matchedItem ? input.matchedItem.itemIndex : null,
      expectedWordId: primaryExpected?.wordId ?? customer.order.wordId,
      expectedQuantity: primaryExpected?.quantity ?? customer.order.quantity,
      ...(primaryExpected?.adjectiveId
        ? { expectedAdjectiveId: primaryExpected.adjectiveId }
        : {}),

      givenWordId: slot.wordId,
      givenWordKind: CATALOG_BY_ID[slot.wordId]?.kind ?? 'noun',
      givenQuantity: slot.quantity,
      ...(slot.adjectiveId ? { givenAdjectiveId: slot.adjectiveId } : {}),
      givenIsBoxed: slot.isBoxed,
      givenSlotAgeMs: Math.max(0, now - (slotMeta?.addedAt ?? slot.addedAt)),
      givenConjureSource: slotMeta?.conjureSource ?? 'direct',
      givenModifiersTypedQty: slotMeta?.modifiersTypedQty ?? false,
      givenModifiersTypedAdj: slotMeta?.modifiersTypedAdj ?? false,
      givenQuantityStampCount: slotMeta?.quantityStampCount ?? 0,
      givenAdjectiveStampCount: slotMeta?.adjectiveStampCount ?? 0,
      givenBoxedAt: slotMeta?.boxedAt ?? null,

      result,
      wasFirstTryOnOrder,
      wasClean,
      isOrderCompleting: input.isOrderCompleting,
      coinsEarned: input.coinsEarned,
      comboAfter: input.comboAfter,
      masteryBefore: input.masteryBefore,
      masteryAfter: input.masteryAfter,
      leveledUp: input.leveledUp,
      adjectiveMasteryBefore: input.adjectiveMasteryBefore,
      adjectiveMasteryAfter: input.adjectiveMasteryAfter,
      adjectiveLeveledUp: input.adjectiveLeveledUp,
      peekedPicture: customer.peekedPicture,
      usedBubbleHint: customer.usedBubbleHint,
      revealedVipText: customer.revealedVipText,
    };

    void this.storage.putDeliveryAttempt(attempt);

    if (result !== 'correct') {
      enc.totalWrongAttempts += 1;
      if (result === 'unboxed') {
        enc.unboxedAttemptCount += 1;
        this.activeSession.unboxedAttemptCount += 1;
      } else if (result === 'wrong_word') {
        enc.wrongWordCount += 1;
        this.activeSession.wrongWordCount += 1;
      } else if (result === 'wrong_quantity') {
        enc.wrongQuantityCount += 1;
        this.activeSession.wrongQuantityCount += 1;
      } else if (result === 'wrong_adjective') {
        enc.wrongAdjectiveCount += 1;
        this.activeSession.wrongAdjectiveCount += 1;
      }
      this.activeSession.wrongDeliveryCount += 1;
      this.activeSession.updatedAt = now;
      enc.updatedAt = now;

      void this.storage.putOrderEncounter(cloneOrderEncounter(enc));
      void this.storage.putShiftSession(cloneShiftSession(this.activeSession));
      return;
    }

    // Correct item delivery
    this.prepSlotMeta.delete(slot.slotId);

    const itemRec = enc.items.find(
      (it) => it.itemIndex === input.matchedItem?.itemIndex && !it.delivered,
    );
    if (itemRec) {
      itemRec.delivered = true;
      itemRec.deliveredAt = now;
      itemRec.activeOnStageAtDeliveryMs = enc.activeOnStageMs;
      itemRec.focusedAtDeliveryMs = enc.focusedMs;
      itemRec.levelAfter = input.masteryAfter;
      itemRec.adjectiveLevelAfter = input.adjectiveMasteryAfter;
      itemRec.leveledUp = input.leveledUp;
      itemRec.adjectiveLeveledUp = input.adjectiveLeveledUp;
      itemRec.coinsEarned = input.coinsEarned;
    }

    enc.coinsEarned += input.coinsEarned;
    enc.patienceRemainingMs = customer.patienceMs;
    enc.patienceRemainingRatio = patienceRatio;

    if (enc.firstItemServedAt === null) {
      enc.firstItemServedAt = now;
      enc.timeToFirstItemMs = enc.activeOnStageMs;
      this.firstItemStageMs.set(orderId, enc.activeOnStageMs);
    } else if (enc.isDualOrder && enc.firstToSecondItemMs === null) {
      const firstMs = this.firstItemStageMs.get(orderId) ?? enc.activeOnStageMs;
      enc.firstToSecondItemMs = Math.max(0, enc.activeOnStageMs - firstMs);
    }

    this.activeSession.coinsEarned += input.coinsEarned;
    this.activeSession.updatedAt = now;

    if (input.isOrderCompleting) {
      enc.outcome = 'served';
      enc.resolvedAt = now;
      enc.cleanFirstTry =
        enc.totalWrongAttempts === 0 &&
        !enc.peekedPicture &&
        !enc.usedBubbleHint &&
        !enc.revealedVipText;
      enc.comboAfter = input.comboAfter;
      enc.comboHarmonyTriggered = input.comboHarmonyTriggered;
      enc.coupleBonusTriggered = input.coupleBonusTriggered;
      enc.ferryBonusEarned = input.ferryBonusEarned;
      enc.updatedAt = now;

      this.activeEncounters.delete(orderId);
      this.firstItemStageMs.delete(orderId);

      this.activeSession.customersServed += 1;
      this.activeSession.bestCombo = Math.max(
        this.activeSession.bestCombo,
        input.comboAfter,
      );
      if (input.comboHarmonyTriggered) {
        this.activeSession.harmonyCount += 1;
      }
      if (input.coupleBonusTriggered) {
        this.activeSession.coupleBonusCount += 1;
      }
    } else {
      enc.updatedAt = now;
    }

    void this.storage.putOrderEncounter(cloneOrderEncounter(enc));
    void this.storage.putShiftSession(cloneShiftSession(this.activeSession));
  }

  completeShiftSession(summary: DaySummary): void {
    if (!this.activeSession) return;
    const now = Date.now();
    this.settlePauseTimer(now);
    this.closeRegisterVisitIfOpen(now, 'shift_ended');

    for (const enc of this.activeEncounters.values()) {
      enc.outcome = 'shift_ended';
      enc.resolvedAt = now;
      enc.cleanFirstTry = false;
      enc.updatedAt = now;
      void this.storage.putOrderEncounter(cloneOrderEncounter(enc));
    }

    const session = this.activeSession;
    session.outcome = 'completed';
    session.endedAt = now;
    session.updatedAt = now;
    session.starsEarned = summary.starsEarned;
    session.customersServed = summary.customersServed;
    session.customersWalkedOff = summary.walkedOffCount;
    session.totalCustomers = summary.totalCustomers;
    session.coinsEarned = summary.coinsEarned;
    session.completionBonus = summary.shiftCompletionBonus;
    session.bestCombo = summary.bestComboToday;
    session.harmonyCount = summary.harmonyCount;
    session.coupleBonusCount = summary.coupleBonusCount;

    void this.storage.putShiftSession(cloneShiftSession(session));

    this.activeSession = null;
    this.activeEncounters.clear();
    this.attemptCounts.clear();
    this.firstItemStageMs.clear();
    this.prepSlotMeta.clear();
    this.dirty = false;
  }

  abandonShiftSession(): void {
    if (!this.activeSession) return;
    const now = Date.now();
    this.settlePauseTimer(now);
    this.closeRegisterVisitIfOpen(now, 'shift_ended');

    for (const enc of this.activeEncounters.values()) {
      enc.outcome = 'shift_ended';
      enc.resolvedAt = now;
      enc.cleanFirstTry = false;
      enc.updatedAt = now;
      void this.storage.putOrderEncounter(cloneOrderEncounter(enc));
    }

    const session = this.activeSession;
    session.outcome = 'abandoned';
    session.endedAt = now;
    session.updatedAt = now;

    void this.storage.putShiftSession(cloneShiftSession(session));

    this.activeSession = null;
    this.activeEncounters.clear();
    this.attemptCounts.clear();
    this.firstItemStageMs.clear();
    this.prepSlotMeta.clear();
    this.dirty = false;
  }

  onModalPausedChanged(paused: boolean, isShiftPlayablePause = true): void {
    if (!this.activeSession) return;
    const now = Date.now();
    if (paused && !this.isModalPaused && isShiftPlayablePause) {
      this.activeSession.pauseCount += 1;
      this.activeSession.updatedAt = now;
      this.dirty = true;
    }
    this.isModalPaused = paused;
    this.updatePauseState(now);
    if (paused) {
      void this.flushActiveState();
    }
  }

  onAppHidden(): void {
    this.isAppHidden = true;
    const now = Date.now();
    this.updatePauseState(now);
    if (this.activeSession) {
      void this.flushActiveState();
    }
  }

  onAppVisible(): void {
    this.isAppHidden = false;
    this.updatePauseState(Date.now());
  }

  async flushActiveState(onlyIfDirty = false): Promise<void> {
    if (!this.activeSession) return;
    if (onlyIfDirty && !this.dirty) return;
    const now = Date.now();
    this.lastCheckpointAt = now;
    this.dirty = false;

    const writes: Promise<void>[] = [
      this.storage.putShiftSession(cloneShiftSession(this.activeSession)),
    ];
    for (const enc of this.activeEncounters.values()) {
      writes.push(this.storage.putOrderEncounter(cloneOrderEncounter(enc)));
    }
    await Promise.all(writes);
  }

  onMuteToggled(muted: boolean, isPlayingShift: boolean): void {
    const now = Date.now();
    if (this.activeSession && muted) {
      this.activeSession.wasMutedDuringShift = true;
      this.activeSession.updatedAt = now;
      void this.storage.putShiftSession(cloneShiftSession(this.activeSession));
    }

    this.emitEvent('audio_mute_toggled', {
      timestamp: now,
      encounterId: null,
      orderId: null,
      wordId: null,
      adjectiveId: null,
      payload: {
        muted,
        duringShift: isPlayingShift,
      },
    });
  }

  recordDictionaryViewWord(input: {
    entryKey: string;
    entryKind: 'word' | 'adjective' | 'infinitive';
    dwellMs: number;
    masteryLevel: MasteryLevel;
    audioPlayCount: number;
    slowAudioPlayCount: number;
    examplePlayCount: number;
  }): void {
    const now = Date.now();
    const { wordId, adjectiveId } = resolveDictionaryIds(
      input.entryKey,
      input.entryKind,
    );

    this.emitEvent('dictionary_view_word', {
      timestamp: now,
      encounterId: null,
      orderId: null,
      wordId,
      adjectiveId,
      payload: {
        entryKind: input.entryKind,
        dwellMs: Math.max(0, input.dwellMs),
        masteryLevel: input.masteryLevel,
        audioPlayCount: input.audioPlayCount,
        slowAudioPlayCount: input.slowAudioPlayCount,
        examplePlayCount: input.examplePlayCount,
      },
    });
  }

  recordDictionaryAudioPlay(input: {
    entryKey: string;
    entryKind: 'word' | 'adjective' | 'infinitive';
    slow: boolean;
    surface: 'album_card' | 'detail_modal';
  }): void {
    const now = Date.now();
    const { wordId, adjectiveId } = resolveDictionaryIds(
      input.entryKey,
      input.entryKind,
    );

    this.emitEvent('dictionary_audio_play', {
      timestamp: now,
      encounterId: null,
      orderId: null,
      wordId,
      adjectiveId,
      payload: {
        entryKind: input.entryKind,
        slow: input.slow,
        surface: input.surface,
      },
    });
  }

  recordDictionaryExamplePlay(input: {
    entryKey: string;
    entryKind?: 'word' | 'adjective' | 'infinitive';
    exampleIndex: number;
  }): void {
    const now = Date.now();
    const entryKind =
      input.entryKind ??
      (input.entryKey.startsWith('adj:')
        ? 'adjective'
        : CATALOG_BY_ID[input.entryKey]?.kind === 'infinitive'
          ? 'infinitive'
          : 'word');
    const { wordId, adjectiveId } = resolveDictionaryIds(input.entryKey, entryKind);

    this.emitEvent('dictionary_example_play', {
      timestamp: now,
      encounterId: null,
      orderId: null,
      wordId,
      adjectiveId,
      payload: {
        exampleIndex: input.exampleIndex,
      },
    });
  }

  private updatePauseState(now: number): void {
    const shouldBePaused = this.isModalPaused || this.isAppHidden;
    if (shouldBePaused && this.effectivePauseStartedAt === null) {
      if (this.activeSession) {
        this.effectivePauseStartedAt = now;
      }
      return;
    }

    if (!shouldBePaused && this.effectivePauseStartedAt !== null) {
      if (this.activeSession) {
        this.activeSession.pausedMs += Math.max(0, now - this.effectivePauseStartedAt);
        this.activeSession.updatedAt = now;
        this.dirty = true;
      }
      this.effectivePauseStartedAt = null;
    }
  }

  private settlePauseTimer(now: number): void {
    if (this.activeSession && this.effectivePauseStartedAt !== null) {
      this.activeSession.pausedMs += Math.max(0, now - this.effectivePauseStartedAt);
      this.activeSession.updatedAt = now;
    }
    this.effectivePauseStartedAt = null;
    this.isModalPaused = false;
    this.isAppHidden = false;
  }

  private closeRegisterVisitIfOpen(
    now: number,
    reason: 'manual' | 'conjured' | 'shift_ended',
  ): void {
    if (!this.activeSession || !this.registerVisit) return;
    const visit = this.registerVisit;
    this.registerVisit = null;

    this.emitEvent('register_close', {
      timestamp: now,
      encounterId: null,
      orderId: null,
      wordId: null,
      adjectiveId: null,
      payload: {
        reason,
        openDurationMs: Math.max(0, now - visit.openedAt),
        conjuredInVisit: visit.conjuredInVisit,
        searchMissCountInVisit: visit.searchMissCount,
      },
    });
  }

  private emitEvent(
    eventType: LearningEventType,
    input: {
      timestamp: number;
      encounterId: string | null;
      orderId: string | null;
      wordId: string | null;
      adjectiveId: string | null;
      payload: Record<string, unknown>;
    },
  ): void {
    const record: LearningEventRecord = {
      schemaVersion: TELEMETRY_SCHEMA_VERSION,
      eventId: generateUuid(),
      eventType,
      timestamp: input.timestamp,
      createdAt: input.timestamp,
      updatedAt: input.timestamp,
      localDate: getLocalDateKey(new Date(input.timestamp)),
      sessionId: this.activeSession?.sessionId ?? null,
      encounterId: input.encounterId,
      orderId: input.orderId,
      wordId: input.wordId,
      adjectiveId: input.adjectiveId,
      payload: input.payload,
    };
    void this.storage.putLearningEvent(record);
  }
}

function resolveDictionaryIds(
  entryKey: string,
  entryKind: 'word' | 'adjective' | 'infinitive',
): { wordId: string; adjectiveId: string | null } {
  if (entryKind === 'adjective') {
    const rawAdjId = entryKey.startsWith('adj:') ? entryKey.slice(4) : entryKey;
    return {
      wordId: entryKey.startsWith('adj:') ? entryKey : adjProgressKey(rawAdjId),
      adjectiveId: rawAdjId,
    };
  }
  return {
    wordId: entryKey,
    adjectiveId: null,
  };
}

export const telemetry = new LearningTelemetry();

export function setTelemetryStorage(storage: TelemetryStorage): void {
  telemetry.setStorage(storage);
}

export function resetTelemetryRuntime(): void {
  telemetry.resetRuntime();
}
