import Dexie, { type Table } from 'dexie';
import type {
  CustomAudioRecord,
  CustomWordRecord,
  PlayerProfile,
  WordProgress,
} from '../types/game';
import type {
  DeliveryAttemptRecord,
  LearningEventRecord,
  OrderEncounterRecord,
  ShiftSessionRecord,
  TelemetryStorage,
} from '../types/telemetry';

export const DEFAULT_PROFILE: PlayerProfile = {
  id: 'player',
  coins: 0,
  dayNumber: 1,
  bestCombo: 0,
  totalServed: 0,
  unlockedUpgrades: [
    'awning-terracotta',
    'tiles-stucco',
    'wood-walnut',
    'trinket-none',
  ],
  equippedAwning: 'awning-terracotta',
  equippedTiles: 'tiles-stucco',
  equippedWood: 'wood-walnut',
  equippedTrinket: 'trinket-none',
  lastMattoClaimedDate: null,
  shiftStars: {},
  highestUnlockedShift: 1,

  unlockedWordIds: [],
  unlockedPiazzas: ['piazza-del-sole'],
  equippedPiazzaId: 'piazza-del-sole',
  unlockedPiazzaDecorations: [],
  equippedPiazzaDecorations: {},
  unlockedPostcards: [],
  unlockedSouvenirs: [],
  seenComicBeatIds: [],
  endlessUnlocked: false,
  endlessRunsCompleted: 0,
  endlessBestServed: 0,
};

class BancoMattoDB extends Dexie {
  wordProgress!: Table<WordProgress, string>;
  playerProfile!: Table<PlayerProfile, string>;
  customWords!: Table<CustomWordRecord, string>;
  customAudio!: Table<CustomAudioRecord, string>;
  shiftSessions!: Table<ShiftSessionRecord, string>;
  orderEncounters!: Table<OrderEncounterRecord, string>;
  deliveryAttempts!: Table<DeliveryAttemptRecord, string>;
  learningEvents!: Table<LearningEventRecord, string>;

  constructor() {
    super('BancoMattoDB');
    this.version(1).stores({
      wordProgress: '&wordId, level, nextReviewAt, lastSeenAt',
      playerProfile: '&id',
      customWords: '&id, createdAt',
      customAudio: '&id, wordId',
    });
    this.version(2).stores({
      wordProgress: '&wordId, level, nextReviewAt, lastSeenAt',
      playerProfile: '&id',
      customWords: '&id, createdAt',
      customAudio: '&id, wordId',
      shiftSessions:
        '&sessionId, localDate, startedAt, outcome, shiftNumber, chapterId, shiftFocus, updatedAt',
      orderEncounters:
        '&encounterId, sessionId, orderId, localDate, arrivedAt, outcome, *wordIds, *adjectiveIds, updatedAt',
      deliveryAttempts:
        '&attemptId, sessionId, encounterId, orderId, localDate, timestamp, result, expectedWordId, givenWordId, *expectedWordIds, updatedAt',
      learningEvents:
        '&eventId, sessionId, encounterId, localDate, timestamp, eventType, wordId, adjectiveId, updatedAt',
    });
  }
}

export const db = new BancoMattoDB();

export async function loadOrInitState(): Promise<{
  profile: PlayerProfile;
  progressMap: Record<string, WordProgress>;
}> {
  let profile = await db.playerProfile.get('player');
  if (!profile) {
    profile = { ...DEFAULT_PROFILE };
    await db.playerProfile.put(profile);
  } else {
    // Graceful backfill for existing IndexedDB profiles
    const hasWoodDefault = profile.unlockedUpgrades?.includes('wood-walnut');
    const needsBackfill =
      profile.shiftStars === undefined ||
      profile.highestUnlockedShift === undefined ||
      profile.equippedWood === undefined ||
      profile.unlockedPiazzas === undefined ||
      profile.equippedPiazzaId === undefined ||
      profile.unlockedWordIds === undefined ||
      profile.unlockedPiazzaDecorations === undefined ||
      profile.equippedPiazzaDecorations === undefined ||
      profile.unlockedPostcards === undefined ||
      profile.unlockedSouvenirs === undefined ||
      profile.seenComicBeatIds === undefined ||
      profile.endlessUnlocked === undefined ||
      !hasWoodDefault;

    if (needsBackfill) {
      profile = {
        ...DEFAULT_PROFILE,
        ...profile,
        unlockedUpgrades: Array.from(
          new Set([...(profile.unlockedUpgrades ?? []), 'wood-walnut']),
        ),
        equippedWood: profile.equippedWood ?? 'wood-walnut',
        shiftStars: profile.shiftStars ?? {},
        highestUnlockedShift:
          profile.highestUnlockedShift ?? Math.max(1, profile.dayNumber),
        unlockedWordIds: profile.unlockedWordIds ?? [],
        unlockedPiazzas: Array.from(
          new Set(['piazza-del-sole', ...(profile.unlockedPiazzas ?? [])]),
        ),
        equippedPiazzaId: profile.equippedPiazzaId ?? 'piazza-del-sole',
        unlockedPiazzaDecorations: profile.unlockedPiazzaDecorations ?? [],
        equippedPiazzaDecorations: profile.equippedPiazzaDecorations ?? {},
        unlockedPostcards: profile.unlockedPostcards ?? [],
        unlockedSouvenirs: profile.unlockedSouvenirs ?? [],
        seenComicBeatIds: profile.seenComicBeatIds ?? [],
        endlessUnlocked: profile.endlessUnlocked ?? false,
        endlessRunsCompleted: profile.endlessRunsCompleted ?? 0,
        endlessBestServed: profile.endlessBestServed ?? 0,
      };
      await db.playerProfile.put(profile);
    }
  }

  const rows = await db.wordProgress.toArray();
  const progressMap: Record<string, WordProgress> = {};
  for (const row of rows) {
    progressMap[row.wordId] = row;
  }
  return { profile, progressMap };
}

export async function saveProfile(profile: PlayerProfile): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  await db.playerProfile.put(profile);
}

export async function saveWordProgress(progress: WordProgress): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  await db.wordProgress.put(progress);
}

export const dexieTelemetryStorage: TelemetryStorage = {
  async putShiftSession(record: ShiftSessionRecord): Promise<void> {
    if (typeof indexedDB === 'undefined') return;
    try {
      await db.shiftSessions.put(record);
    } catch (err) {
      console.warn('Failed to persist shift session telemetry', err);
    }
  },
  async putOrderEncounter(record: OrderEncounterRecord): Promise<void> {
    if (typeof indexedDB === 'undefined') return;
    try {
      await db.orderEncounters.put(record);
    } catch (err) {
      console.warn('Failed to persist order encounter telemetry', err);
    }
  },
  async putDeliveryAttempt(record: DeliveryAttemptRecord): Promise<void> {
    if (typeof indexedDB === 'undefined') return;
    try {
      await db.deliveryAttempts.put(record);
    } catch (err) {
      console.warn('Failed to persist delivery attempt telemetry', err);
    }
  },
  async putLearningEvent(record: LearningEventRecord): Promise<void> {
    if (typeof indexedDB === 'undefined') return;
    try {
      await db.learningEvents.put(record);
    } catch (err) {
      console.warn('Failed to persist learning event telemetry', err);
    }
  },
  async getInProgressSessions(): Promise<ShiftSessionRecord[]> {
    if (typeof indexedDB === 'undefined') return [];
    try {
      return await db.shiftSessions.where('outcome').equals('in_progress').toArray();
    } catch (err) {
      console.warn('Failed to load in-progress telemetry sessions', err);
      return [];
    }
  },
  async getActiveEncounters(): Promise<OrderEncounterRecord[]> {
    if (typeof indexedDB === 'undefined') return [];
    try {
      return await db.orderEncounters.where('outcome').equals('active').toArray();
    } catch (err) {
      console.warn('Failed to load active telemetry encounters', err);
      return [];
    }
  },
};
