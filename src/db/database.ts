import Dexie, { type Table } from 'dexie';
import type {
  CustomAudioRecord,
  CustomWordRecord,
  PlayerProfile,
  WordProgress,
} from '../types/game';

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
};

class BancoMattoDB extends Dexie {
  wordProgress!: Table<WordProgress, string>;
  playerProfile!: Table<PlayerProfile, string>;
  customWords!: Table<CustomWordRecord, string>;
  customAudio!: Table<CustomAudioRecord, string>;

  constructor() {
    super('BancoMattoDB');
    this.version(1).stores({
      wordProgress: '&wordId, level, nextReviewAt, lastSeenAt',
      playerProfile: '&id',
      customWords: '&id, createdAt',
      customAudio: '&id, wordId',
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
