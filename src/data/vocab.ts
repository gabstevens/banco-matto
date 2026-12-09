import catalogJson from './catalog.json';
import { EXTRA_WORD_DETAILS } from './extraWordDetails';
import { INFINITIVES } from './infinitives';
import wordDetailsJson from './wordDetails.json';
import type { VocabWord, WordDetailEntry } from '../types/game';

export const NOUN_CATALOG: VocabWord[] = (catalogJson as VocabWord[]).map((w) => ({
  ...w,
  kind: 'noun',
}));

export const INFINITIVE_CATALOG: VocabWord[] = INFINITIVES;

export const CATALOG: VocabWord[] = [...NOUN_CATALOG, ...INFINITIVE_CATALOG];

export const CATALOG_BY_ID: Record<string, VocabWord> = Object.fromEntries(
  CATALOG.map((w) => [w.id, w]),
);

const BASE_WORD_DETAILS = wordDetailsJson as Record<string, WordDetailEntry>;

export const WORD_DETAILS_BY_ID: Record<string, WordDetailEntry> = {
  ...BASE_WORD_DETAILS,
  ...EXTRA_WORD_DETAILS,
};

export function getWordDetail(key: string): WordDetailEntry | undefined {
  return WORD_DETAILS_BY_ID[key];
}

export function isInfinitiveWord(word: Pick<VocabWord, 'kind'> | undefined): boolean {
  return word?.kind === 'infinitive';
}
