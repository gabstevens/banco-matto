import type { Gender, VocabWord } from '../types/game';

export function withIndefinite(word: Pick<VocabWord, 'articleIndef' | 'it'>): string {
  return `${word.articleIndef}${word.it}`;
}

export function withDefinite(word: Pick<VocabWord, 'articleDef' | 'it'>): string {
  return `${word.articleDef}${word.it}`;
}

export function formatWrongReaction(
  delivered: Pick<VocabWord, 'articleIndef' | 'it' | 'en'>,
  requested: Pick<VocabWord, 'articleIndef' | 'it' | 'id'>,
): string {
  const deliveredPhrase = withIndefinite(delivered);
  const requestedPhrase = withIndefinite(requested);
  const templates = [
    `Mamma mia, questo è ${deliveredPhrase}!`,
    `Haha, non è ${requestedPhrase} — è ${deliveredPhrase}!`,
    `Aspetta! Mi hai dato ${deliveredPhrase}!`,
  ];
  const idx = (delivered.it.length + requested.it.length) % templates.length;
  return templates[idx];
}

export interface GenderTheme {
  labelIt: string;
  border: string;
  bg: string;
  pillBg: string;
  pillText: string;
  glow: string;
}

export function genderAccent(gender: Gender): GenderTheme {
  if (gender === 'm') {
    return {
      labelIt: 'm.',
      border: '#4D8AB0',
      bg: '#F1F8FC',
      pillBg: '#DCEEF9',
      pillText: '#235B7D',
      glow: 'rgba(77, 138, 176, 0.22)',
    };
  }
  return {
    labelIt: 'f.',
    border: '#C86446',
    bg: '#FFF4EF',
    pillBg: '#FCE2D7',
    pillText: '#963F26',
    glow: 'rgba(200, 100, 70, 0.22)',
  };
}
