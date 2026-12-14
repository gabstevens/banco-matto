import Dexie, { type Table } from 'dexie';
import { DEFAULT_EQUIPMENT_LEVELS } from '../data/equipment';
import { PIAZZA_DECORATIONS_BY_ID } from '../data/piazzas';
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
    'wrap-kraft',
    'bell-brass',
    'trinket-none',
    'souvenir-none',
  ],
  equippedAwning: 'awning-terracotta',
  equippedTiles: 'tiles-stucco',
  equippedWood: 'wood-walnut',
  equippedWrap: 'wrap-kraft',
  equippedBell: 'bell-brass',
  equippedTrinket: 'trinket-none',
  equippedSouvenir: 'souvenir-none',
  equipmentLevels: { ...DEFAULT_EQUIPMENT_LEVELS },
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
    const requiredStarters = ['wood-walnut', 'wrap-kraft', 'bell-brass', 'souvenir-none'];
    const missingStarters = requiredStarters.some(
      (id) => !(profile!.unlockedUpgrades ?? []).includes(id),
    );
    const hasLegacySouvenirInTrinket = Boolean(
      profile.equippedTrinket?.startsWith('souvenir-'),
    );
    const hasStalePiazzaDec = (profile.unlockedPiazzaDecorations ?? []).some(
      (id) => !PIAZZA_DECORATIONS_BY_ID[id],
    );
    const hasStaleEquippedDec = Object.values(
      profile.equippedPiazzaDecorations ?? {},
    ).some((slots) =>
      Object.values(slots ?? {}).some(
        (id) => Boolean(id && !PIAZZA_DECORATIONS_BY_ID[id]),
      ),
    );
    const needsBackfill =
      profile.shiftStars === undefined ||
      profile.highestUnlockedShift === undefined ||
      profile.equippedWood === undefined ||
      profile.equippedWrap === undefined ||
      profile.equippedBell === undefined ||
      profile.equippedSouvenir === undefined ||
      profile.equipmentLevels === undefined ||
      profile.unlockedPiazzas === undefined ||
      profile.equippedPiazzaId === undefined ||
      profile.unlockedWordIds === undefined ||
      profile.unlockedPiazzaDecorations === undefined ||
      profile.equippedPiazzaDecorations === undefined ||
      profile.unlockedPostcards === undefined ||
      profile.unlockedSouvenirs === undefined ||
      profile.seenComicBeatIds === undefined ||
      profile.endlessUnlocked === undefined ||
      missingStarters ||
      hasLegacySouvenirInTrinket ||
      hasStalePiazzaDec ||
      hasStaleEquippedDec;

    if (needsBackfill) {
      const cleanedUnlockedDecs = (profile.unlockedPiazzaDecorations ?? []).filter((id) =>
        Boolean(PIAZZA_DECORATIONS_BY_ID[id]),
      );
      const cleanedEquippedDecs = Object.fromEntries(
        Object.entries(profile.equippedPiazzaDecorations ?? {}).map(([piazzaId, slots]) => [
          piazzaId,
          Object.fromEntries(
            Object.entries(slots ?? {}).filter(
              ([, decId]) => Boolean(decId && PIAZZA_DECORATIONS_BY_ID[decId]),
            ),
          ),
        ]),
      );

      const migratedSouvenir = hasLegacySouvenirInTrinket
        ? profile.equippedTrinket
        : (profile.equippedSouvenir ?? 'souvenir-none');
      const migratedTrinket = hasLegacySouvenirInTrinket
        ? 'trinket-none'
        : (profile.equippedTrinket ?? 'trinket-none');

      profile = {
        ...DEFAULT_PROFILE,
        ...profile,
        unlockedUpgrades: Array.from(
          new Set([...(profile.unlockedUpgrades ?? []), ...requiredStarters]),
        ),
        equippedWood: profile.equippedWood ?? 'wood-walnut',
        equippedWrap: profile.equippedWrap ?? 'wrap-kraft',
        equippedBell: profile.equippedBell ?? 'bell-brass',
        equippedTrinket: migratedTrinket,
        equippedSouvenir: migratedSouvenir,
        equipmentLevels: {
          ...DEFAULT_EQUIPMENT_LEVELS,
          ...(profile.equipmentLevels ?? {}),
        },
        shiftStars: profile.shiftStars ?? {},
        highestUnlockedShift:
          profile.highestUnlockedShift ?? Math.max(1, profile.dayNumber),
        unlockedWordIds: profile.unlockedWordIds ?? [],
        unlockedPiazzas: Array.from(
          new Set(['piazza-del-sole', ...(profile.unlockedPiazzas ?? [])]),
        ),
        equippedPiazzaId: profile.equippedPiazzaId ?? 'piazza-del-sole',
        unlockedPiazzaDecorations: cleanedUnlockedDecs,
        equippedPiazzaDecorations: cleanedEquippedDecs,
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
