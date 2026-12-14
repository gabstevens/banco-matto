export type Gender = 'm' | 'f';
export type MasteryLevel = 0 | 1 | 2 | 3;
export type OrderQuantity = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type StampQuantity = 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type WordKind = 'noun' | 'infinitive';

export type ArmedTool =
  | { kind: 'quantity'; quantity: StampQuantity }
  | { kind: 'adjective'; adjectiveId: string }
  | { kind: 'wrap' }
  | { kind: 'discard' };

export interface VocabWord {
  id: string;
  kind?: WordKind;
  uncountable?: boolean;
  it: string;
  pluralIt: string;
  gender: Gender;
  articleIndef: string;
  articleDef: string;
  articleDefPl: string;
  en: string;
  synonyms: string[];
  quickdraw: string;
  category: string;
  tier: number;
  stage: number;
  matto: boolean;
  requestCarrier: string;
  voiceGender: Gender;
  modalFrames?: string[];
  stampAssetPath?: string;
  viewBox?: string;
  strokeWidth?: number;
  variantViewBoxes?: string[];
  variantStrokeWidths?: number[];
  stencils?: string[];
  variants: string[][];
}

export interface ExampleSentence {
  it: string;
  en: string;
  audioClip?: string;
}

export interface WordPhotoRef {
  url: string;
  attribution: string;
}

export interface WordDetailEntry {
  id: string;
  kind: 'word' | 'adjective' | 'infinitive';
  partOfSpeechIt: string;
  partOfSpeechEn: string;
  phoneticGuide: string;
  pronunciationTip?: string;
  enDefinition: string;
  itDefinition: string;
  exampleSentences: ExampleSentence[];
  memoryHook: string;
  photos: WordPhotoRef[];
}

export interface WordProgress {
  wordId: string;
  level: MasteryLevel;
  cleanStreak: number;
  timesCorrect: number;
  timesWrong: number;
  timesPeeked: number;
  lastSeenAt: number;
  nextReviewAt: number;
}

export type PiazzaSlot = 'landmark' | 'seating' | 'detail';
export type EquippedPiazzaDecorations = Partial<Record<PiazzaSlot, string>>;

export type EquipmentTrackId = 'espresso' | 'patience' | 'combo' | 'audio' | 'twists';
export type EquipmentLevel = 0 | 1 | 2 | 3;

export interface EquipmentTierSpec {
  id: string;
  trackId: EquipmentTrackId;
  tier: 1 | 2 | 3;
  nameIt: string;
  nameEn: string;
  shortEffect: string;
  description: string;
  unlockChapter: number;
  cost: number;
  swatch: string;
  accentSwatch?: string;
  imageAssetPath: string;
}

export interface EquipmentTrackSpec {
  id: EquipmentTrackId;
  nameIt: string;
  nameEn: string;
  categoryTag: string;
  tiers: [EquipmentTierSpec, EquipmentTierSpec, EquipmentTierSpec];
}

export interface PlayerProfile {
  id: string;
  coins: number;
  dayNumber: number;
  bestCombo: number;
  totalServed: number;
  unlockedUpgrades: string[];
  equippedAwning: string;
  equippedTiles: string;
  equippedWood: string;
  equippedWrap: string;
  equippedBell: string;
  equippedTrinket: string;
  equippedSouvenir: string;
  equipmentLevels: Record<EquipmentTrackId, EquipmentLevel>;
  lastMattoClaimedDate: string | null;
  shiftStars: Record<number, 1 | 2 | 3>;
  highestUnlockedShift: number;

  // Campaign & Piazza Progression
  unlockedWordIds: string[];
  unlockedPiazzas: string[];
  equippedPiazzaId: string;
  unlockedPiazzaDecorations: string[];
  equippedPiazzaDecorations: Record<string, EquippedPiazzaDecorations>;
  unlockedPostcards: number[];
  unlockedSouvenirs: string[];
  seenComicBeatIds: string[];
  endlessUnlocked: boolean;
  endlessRunsCompleted: number;
  endlessBestServed: number;
}

export interface CustomWordRecord {
  id: string;
  it: string;
  pluralIt: string;
  gender: Gender;
  articleIndef: string;
  articleDef: string;
  en: string;
  synonyms: string[];
  variants: string[][];
  createdAt: number;
}

export interface CustomAudioRecord {
  id: string;
  wordId: string;
  kind: 'req' | 'word';
  blob: Blob;
  updatedAt: number;
}

export interface PrepSlotItem {
  slotId: string;
  slotIndex: 0 | 1;
  wordId: string;
  variantIndex: number;
  quantity: OrderQuantity;
  adjectiveId?: string;
  isBoxed: boolean;
  addedAt: number;
  lastUsedAt: number;
  isNewConjure: boolean;
  isUnexpected?: boolean;
}

export type CounterItem = PrepSlotItem;

export interface CustomerAppearance {
  skin: string;
  hairStyle: number;
  hairColor: string;
  outfitStyle: number;
  outfitColor: string;
  hatStyle: number;
  facialHair: 'none' | 'moustache';
  eyewear: 'none' | 'vip-shades';
  voiceGender: Gender;
}

export interface OrderItemSpec {
  itemIndex: 0 | 1;
  wordId: string;
  quantity: OrderQuantity;
  adjectiveId?: string;
  modalFrame?: string;
  levelAtArrival: MasteryLevel;
  adjectiveLevelAtArrival?: MasteryLevel;
  delivered: boolean;
}

export interface CustomerOrder {
  orderId: string;
  characterId: string;
  wordId: string;
  quantity: OrderQuantity;
  adjectiveId?: string;
  modalFrame?: string;
  levelAtArrival: MasteryLevel;
  adjectiveLevelAtArrival?: MasteryLevel;
  items: OrderItemSpec[];
  isVipAudioOnly: boolean;
  isMattoDaily: boolean;
  isRainSmudged?: boolean;
  smudgedToken?: string;
  isFerryHorn?: boolean;
  couplePairId?: string;
  coupleRole?: 'left' | 'right';
  parrotEchoWord?: string;
  appearance: CustomerAppearance;
}

export type ActiveCustomerStatus = 'waiting' | 'served' | 'wrong' | 'walked-off';

export interface ActiveCustomer {
  order: CustomerOrder;
  lane: 0 | 1 | 2;
  patienceMs: number;
  maxPatienceMs: number;
  deliveredQty: number;
  deliveredItemIndices: number[];
  firstItemServedAt: number | null;
  comboHarmonyTriggered?: boolean;
  status: ActiveCustomerStatus;
  peekedPicture: boolean;
  revealedVipText: boolean;
  usedBubbleHint: boolean;
  smudgeWiped: boolean;
  ferryTimerMs: number | null;
  ferryMaxTimerMs: number | null;
  ferryHornMissed: boolean;
  ferryPopMessage: string | null;
  coupleGlowRemainingMs: number | null;
  couplePartnerServed: boolean;
  coupleBonusTriggered?: boolean;
  slowBellGraceUsed?: boolean;
  wrongAttempts: number;
  reactionMessage: string | null;
  reactionSubtext: string | null;
  lastCoinDelta: number | null;
}

export interface MatchSuggestion {
  wordId: string;
  matchedTerm: string;
  canonicalEn: string;
  score: number;
  matchType: 'exact' | 'prefix' | 'word' | 'fuzzy';
}

export type UpgradeSlot =
  | 'awning'
  | 'tiles'
  | 'wood'
  | 'wrap'
  | 'bell'
  | 'trinket'
  | 'souvenir';

export type TryOnPreview =
  | { kind: 'banco'; slot: UpgradeSlot; upgradeId: string }
  | { kind: 'piazza'; piazzaId: string; slot: PiazzaSlot; decorationId: string };

export interface StallUpgrade {
  id: string;
  slot: UpgradeSlot;
  nameIt: string;
  nameEn: string;
  cost: number;
  description: string;
  swatch: string;
  accentSwatch?: string;
  unlockChapter?: number;
  isPrestige?: boolean;
  chapterFinaleReward?: number;
  imageAssetPath?: string;
}

export type ShiftFocus =
  | 'tutorial'
  | 'standard'
  | 'ripasso'
  | 'ripasso_veloce'
  | 'ora_di_punta'
  | 'finale'
  | 'endless';

export type ShiftMode = 'customers' | 'timed';

export interface DayWordResult {
  wordId: string;
  coinsEarned: number;
  newLevel: MasteryLevel;
  leveledUp: boolean;
  wasNew: boolean;
  wasMattoDaily: boolean;
}

export interface DaySummary {
  dayNumber: number;
  shiftNumber: number;
  shiftId: string;
  chapterId: number;
  shiftFocus: ShiftFocus;
  shiftMode: ShiftMode;
  isEndless?: boolean;
  starsEarned: 1 | 2 | 3;
  customersServed: number;
  walkedOffCount: number;
  totalCustomers: number;
  coinsEarned: number;
  shiftCompletionBonus: number;
  bestComboToday: number;
  harmonyCount: number;
  coupleBonusCount: number;
  unlockedPiazzaId?: string;
  awardedPostcardChapter?: number;
  awardedSouvenirId?: string;
  unlockedEndless?: boolean;
  comboShieldUsed?: boolean;
  results: DayWordResult[];
}

export interface EndlessTwistsConfig {
  rainSmudged: boolean;
  ferryHorn: boolean;
  pairedCouples: boolean;
  audioVips: boolean;
}

export interface EndlessConfig {
  piazzaId: string;
  mode: ShiftMode;
  twists: EndlessTwistsConfig;
}
