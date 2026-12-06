import type { VocabWord } from '../types/game';

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function pickMattoWordOfTheDay(
  catalog: VocabWord[],
  date: Date = new Date(),
): VocabWord {
  const mattoPool = catalog.filter((w) => w.matto);
  const pool = mattoPool.length > 0 ? mattoPool : catalog;
  const key = getLocalDateKey(date);
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const index = Math.abs(hash) % pool.length;
  return pool[index];
}
