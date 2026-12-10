import type {
  EndlessTwistsConfig,
  MasteryLevel,
  OrderQuantity,
  ShiftFocus,
  ShiftMode,
  StampQuantity,
  WordKind,
} from './game';

export const TELEMETRY_SCHEMA_VERSION = 1 as const;

export type ShiftSessionOutcome = 'in_progress' | 'completed' | 'abandoned';
export type OrderEncounterOutcome = 'active' | 'served' | 'walked_off' | 'shift_ended';
export type DeliveryResultKind =
  | 'correct'
  | 'wrong_word'
  | 'wrong_quantity'
  | 'wrong_adjective'
  | 'unboxed';

export type ConjureSource =
  | 'typed_submit'
  | 'search_tap'
  | 'unlocked_browse'
  | 'category_browse'
  | 'direct';

export type InteractionMethod = 'drag' | 'tap' | 'keyboard';
export type StampRejectReason = 'infinitive' | 'uncountable' | 'always_plural';

export interface ConjureMeta {
  source?: ConjureSource;
  rawQuery?: string;
  selectedCategory?: string;
  parsedExplicitQty?: boolean;
  parsedExplicitAdj?: boolean;
}

export interface ShiftSessionRecord {
  schemaVersion: 1;
  sessionId: string;
  localDate: string;
  startedAt: number;
  endedAt: number | null;
  createdAt: number;
  updatedAt: number;
  appVersion: string;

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

  audioMutedAtStart: boolean;
  wasMutedDuringShift: boolean;

  activePlayMs: number;
  pausedMs: number;
  pauseCount: number;

  outcome: ShiftSessionOutcome;
  starsEarned: 1 | 2 | 3 | null;
  customersServed: number;
  customersWalkedOff: number;
  totalCustomers: number;
  coinsEarned: number;
  completionBonus: number;
  bestCombo: number;
  harmonyCount: number;
  coupleBonusCount: number;

  wrongDeliveryCount: number;
  wrongWordCount: number;
  wrongQuantityCount: number;
  wrongAdjectiveCount: number;
  unboxedAttemptCount: number;
  hintsUsedCount: number;
  audioReplayCount: number;
  slowBellCount: number;
}

export interface EncounterItemRecord {
  itemIndex: 0 | 1;
  wordId: string;
  wordKind: WordKind;
  wordCategory: string;
  quantity: OrderQuantity;
  adjectiveId?: string;
  modalFrame?: string;
  levelAtArrival: MasteryLevel;
  adjectiveLevelAtArrival?: MasteryLevel;
  wasNewWord: boolean;
  wasNewAdjective?: boolean;

  delivered: boolean;
  deliveredAt: number | null;
  activeOnStageAtDeliveryMs: number | null;
  focusedAtDeliveryMs: number | null;
  levelAfter: MasteryLevel | null;
  adjectiveLevelAfter: MasteryLevel | null;
  leveledUp: boolean;
  adjectiveLeveledUp: boolean;
  coinsEarned: number;
}

export interface OrderEncounterRecord {
  schemaVersion: 1;
  encounterId: string;
  sessionId: string;
  orderId: string;
  localDate: string;
  createdAt: number;
  updatedAt: number;

  shiftNumber: number;
  chapterId: number;
  isEndless: boolean;
  characterId: string;
  lane: 0 | 1 | 2;
  concurrentCustomersAtArrival: number;
  concurrentCustomersPeak: number;

  items: EncounterItemRecord[];
  wordIds: string[];
  adjectiveIds: string[];
  isDualOrder: boolean;
  isVipAudioOnly: boolean;
  isMattoDaily: boolean;
  isRainSmudged: boolean;
  smudgedToken?: string;
  isFerryHorn: boolean;
  couplePairId?: string;
  coupleRole?: 'left' | 'right';
  couplePartnerWalkedOff: boolean;
  hasParrotEcho: boolean;

  arrivedAt: number;
  firstFocusedAt: number | null;
  firstItemServedAt: number | null;
  resolvedAt: number | null;
  activeOnStageMs: number;
  focusedMs: number;
  registerOpenWhileFocusedMs: number;
  timeToFirstItemMs: number | null;
  firstToSecondItemMs: number | null;

  patienceMaxMs: number;
  patienceRemainingMs: number;
  patienceRemainingRatio: number;

  outcome: OrderEncounterOutcome;
  cleanFirstTry: boolean;
  wrongWordCount: number;
  wrongQuantityCount: number;
  wrongAdjectiveCount: number;
  unboxedAttemptCount: number;
  totalWrongAttempts: number;
  coinsEarned: number;
  comboAfter: number | null;

  audioReplayCount: number;
  slowBellCount: number;
  peekedPicture: boolean;
  usedBubbleHint: boolean;
  revealedVipText: boolean;
  smudgeWiped: boolean;
  smudgeWipedAfterMs: number | null;
  ferryHornMissed: boolean;
  ferryBonusEarned: boolean;
  comboHarmonyTriggered: boolean;
  coupleBonusTriggered: boolean;
}

export interface ExpectedItemSnapshot {
  itemIndex: 0 | 1;
  wordId: string;
  wordKind: WordKind;
  quantity: OrderQuantity;
  adjectiveId?: string;
  levelAtArrival: MasteryLevel;
  adjectiveLevelAtArrival?: MasteryLevel;
}

export interface DeliveryAttemptRecord {
  schemaVersion: 1;
  attemptId: string;
  sessionId: string;
  encounterId: string;
  orderId: string;
  localDate: string;
  timestamp: number;
  createdAt: number;
  updatedAt: number;

  shiftNumber: number;
  chapterId: number;
  isEndless: boolean;
  characterId: string;
  isDualOrder: boolean;
  isVipAudioOnly: boolean;
  isRainSmudged: boolean;
  smudgeWasWiped: boolean;
  isFerryHorn: boolean;
  isMattoDaily: boolean;
  wasFocusedCustomer: boolean;

  attemptIndexOnOrder: number;
  activeOnStageMs: number;
  focusedMs: number;
  patienceRemainingMs: number;
  patienceRemainingRatio: number;

  expectedItems: ExpectedItemSnapshot[];
  expectedWordIds: string[];
  matchedItemIndex: 0 | 1 | null;
  expectedWordId: string;
  expectedQuantity: OrderQuantity;
  expectedAdjectiveId?: string;

  givenWordId: string;
  givenWordKind: WordKind;
  givenQuantity: OrderQuantity;
  givenAdjectiveId?: string;
  givenIsBoxed: boolean;
  givenSlotAgeMs: number;
  givenConjureSource: ConjureSource;
  givenModifiersTypedQty: boolean;
  givenModifiersTypedAdj: boolean;
  givenQuantityStampCount: number;
  givenAdjectiveStampCount: number;
  givenBoxedAt: number | null;

  result: DeliveryResultKind;
  wasFirstTryOnOrder: boolean;
  wasClean: boolean;
  isOrderCompleting: boolean;
  coinsEarned: number;
  comboAfter: number;
  masteryBefore: MasteryLevel | null;
  masteryAfter: MasteryLevel | null;
  leveledUp: boolean;
  adjectiveMasteryBefore: MasteryLevel | null;
  adjectiveMasteryAfter: MasteryLevel | null;
  adjectiveLeveledUp: boolean;
  peekedPicture: boolean;
  usedBubbleHint: boolean;
  revealedVipText: boolean;
}

export type LearningEventType =
  | 'register_open'
  | 'register_close'
  | 'register_conjure'
  | 'register_search_miss'
  | 'register_audio_play'
  | 'register_tip_expand'
  | 'stamp_applied'
  | 'stamp_rejected'
  | 'slot_wrapped'
  | 'slot_discarded'
  | 'audio_replay'
  | 'hint_peek'
  | 'hint_bubble'
  | 'vip_text_reveal'
  | 'smudge_wiped'
  | 'ferry_horn_missed'
  | 'audio_mute_toggled'
  | 'dictionary_view_word'
  | 'dictionary_audio_play'
  | 'dictionary_example_play';

export interface LearningEventRecord {
  schemaVersion: 1;
  eventId: string;
  eventType: LearningEventType;
  timestamp: number;
  createdAt: number;
  updatedAt: number;
  localDate: string;
  sessionId: string | null;
  encounterId: string | null;
  orderId: string | null;
  wordId: string | null;
  adjectiveId: string | null;
  payload: Record<string, unknown>;
}

export interface TelemetryStorage {
  putShiftSession(record: ShiftSessionRecord): Promise<void>;
  putOrderEncounter(record: OrderEncounterRecord): Promise<void>;
  putDeliveryAttempt(record: DeliveryAttemptRecord): Promise<void>;
  putLearningEvent(record: LearningEventRecord): Promise<void>;
  getInProgressSessions(): Promise<ShiftSessionRecord[]>;
  getActiveEncounters(): Promise<OrderEncounterRecord[]>;
}
