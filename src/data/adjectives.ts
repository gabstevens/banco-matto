import type { Gender, OrderQuantity, VocabWord } from '../types/game';

export type AdjectiveId =
  | 'rosso'
  | 'blu'
  | 'verde'
  | 'giallo'
  | 'nero'
  | 'bianco'
  | 'grande'
  | 'piccolo'
  | 'caldo'
  | 'freddo'
  | 'rotto'
  | 'sporco'
  | 'nuovo'
  | 'vecchio';

export type AdjectiveCategory = 'color' | 'size' | 'temperature' | 'condition';

export type AdjectiveEffect =
  | 'steam'
  | 'frost'
  | 'crack'
  | 'smudge'
  | 'sparkle'
  | 'sepia';

export const ADJ_PROGRESS_PREFIX = 'adj:';

export function adjProgressKey(adjId: string): string {
  return `${ADJ_PROGRESS_PREFIX}${adjId}`;
}

export interface AdjectiveSpec {
  id: AdjectiveId;
  category: AdjectiveCategory;
  ms: string;
  fs: string;
  mp: string;
  fp: string;
  en: string;
  synonyms: string[];
  inkColor?: string;
  paperTint?: string;
  swatch: string;
  scale?: number;
  effect?: AdjectiveEffect;
}

export const ADJECTIVES: AdjectiveSpec[] = [
  {
    id: 'rosso',
    category: 'color',
    ms: 'rosso',
    fs: 'rossa',
    mp: 'rossi',
    fp: 'rosse',
    en: 'red',
    synonyms: ['crimson', 'scarlet'],
    inkColor: '#B83025',
    paperTint: 'rgba(212, 73, 58, 0.14)',
    swatch: '#D4493A',
  },
  {
    id: 'blu',
    category: 'color',
    ms: 'blu',
    fs: 'blu',
    mp: 'blu',
    fp: 'blu',
    en: 'blue',
    synonyms: ['navy', 'azure'],
    inkColor: '#1F5B8C',
    paperTint: 'rgba(58, 124, 165, 0.15)',
    swatch: '#3A7CA5',
  },
  {
    id: 'verde',
    category: 'color',
    ms: 'verde',
    fs: 'verde',
    mp: 'verdi',
    fp: 'verdi',
    en: 'green',
    synonyms: ['emerald', 'lime'],
    inkColor: '#256B34',
    paperTint: 'rgba(79, 148, 88, 0.16)',
    swatch: '#4F9458',
  },
  {
    id: 'giallo',
    category: 'color',
    ms: 'giallo',
    fs: 'gialla',
    mp: 'gialli',
    fp: 'gialle',
    en: 'yellow',
    synonyms: ['gold', 'golden', 'sunny'],
    inkColor: '#A87206',
    paperTint: 'rgba(242, 196, 48, 0.24)',
    swatch: '#E5B024',
  },
  {
    id: 'nero',
    category: 'color',
    ms: 'nero',
    fs: 'nera',
    mp: 'neri',
    fp: 'nere',
    en: 'black',
    synonyms: ['dark', 'ebony', 'charcoal'],
    inkColor: '#111111',
    paperTint: 'rgba(30, 26, 24, 0.16)',
    swatch: '#22201E',
  },
  {
    id: 'bianco',
    category: 'color',
    ms: 'bianco',
    fs: 'bianca',
    mp: 'bianchi',
    fp: 'bianche',
    en: 'white',
    synonyms: ['snowy', 'ivory', 'pale'],
    inkColor: '#5B6470',
    paperTint: '#FFFFFF',
    swatch: '#FFFFFF',
  },
  {
    id: 'grande',
    category: 'size',
    ms: 'grande',
    fs: 'grande',
    mp: 'grandi',
    fp: 'grandi',
    en: 'big',
    synonyms: ['large', 'huge', 'giant', 'tall', 'jumbo'],
    swatch: '#6E5494',
    scale: 1.35,
  },
  {
    id: 'piccolo',
    category: 'size',
    ms: 'piccolo',
    fs: 'piccola',
    mp: 'piccoli',
    fp: 'piccole',
    en: 'small',
    synonyms: ['little', 'tiny', 'mini', 'miniature', 'short'],
    swatch: '#4C7C8A',
    scale: 0.6,
  },
  {
    id: 'caldo',
    category: 'temperature',
    ms: 'caldo',
    fs: 'calda',
    mp: 'caldi',
    fp: 'calde',
    en: 'hot',
    synonyms: ['warm', 'steaming', 'toasty', 'boiling'],
    swatch: '#E06D3B',
    effect: 'steam',
  },
  {
    id: 'freddo',
    category: 'temperature',
    ms: 'freddo',
    fs: 'fredda',
    mp: 'freddi',
    fp: 'fredde',
    en: 'cold',
    synonyms: ['icy', 'chilly', 'frozen', 'cool', 'frosty'],
    paperTint: 'rgba(147, 213, 245, 0.2)',
    swatch: '#4DA6D6',
    effect: 'frost',
  },
  {
    id: 'rotto',
    category: 'condition',
    ms: 'rotto',
    fs: 'rotta',
    mp: 'rotti',
    fp: 'rotte',
    en: 'broken',
    synonyms: ['cracked', 'shattered', 'damaged', 'busted'],
    swatch: '#A3523B',
    effect: 'crack',
  },
  {
    id: 'sporco',
    category: 'condition',
    ms: 'sporco',
    fs: 'sporca',
    mp: 'sporchi',
    fp: 'sporche',
    en: 'dirty',
    synonyms: ['muddy', 'messy', 'filthy', 'stained', 'grimy'],
    swatch: '#7A5B3E',
    effect: 'smudge',
  },
  {
    id: 'nuovo',
    category: 'condition',
    ms: 'nuovo',
    fs: 'nuova',
    mp: 'nuovi',
    fp: 'nuove',
    en: 'new',
    synonyms: ['fresh', 'shiny', 'sparkly', 'brand new'],
    swatch: '#D49A3A',
    effect: 'sparkle',
  },
  {
    id: 'vecchio',
    category: 'condition',
    ms: 'vecchio',
    fs: 'vecchia',
    mp: 'vecchi',
    fp: 'vecchie',
    en: 'old',
    synonyms: ['aged', 'vintage', 'ancient', 'antique', 'worn'],
    inkColor: '#5E452C',
    paperTint: '#E4CEA8',
    swatch: '#8C6B43',
    effect: 'sepia',
  },
];

export const ADJECTIVES_BY_ID: Record<string, AdjectiveSpec> = Object.fromEntries(
  ADJECTIVES.map((a) => [a.id, a]),
);

export const STAGE_2_PLURAL_IDS = [
  'pizza',
  'mela',
  'gatto',
  'cane',
  'ombrello',
  'chiave',
  'libro',
  'fragola',
  'banana',
  'chitarra',
  'torta',
  'gelato',
  'biscotto',
  'carota',
  'fungo',
  'pera',
  'patata',
  'panino',
  'ciambella',
  'tazza',
  'macchina',
  'cappello',
  'scarpa',
  'fiore',
];

export interface Stage3Pair {
  wordId: string;
  adjectiveId: AdjectiveId;
}

export const STAGE_3_PAIRS: Stage3Pair[] = [
  // Temperature: caldo
  { wordId: 'caffe', adjectiveId: 'caldo' },
  { wordId: 'pizza', adjectiveId: 'caldo' },
  { wordId: 'pane', adjectiveId: 'caldo' },
  { wordId: 'torta', adjectiveId: 'caldo' },
  { wordId: 'panino', adjectiveId: 'caldo' },
  { wordId: 'tazza', adjectiveId: 'caldo' },
  // Temperature: freddo
  { wordId: 'gelato', adjectiveId: 'freddo' },
  { wordId: 'vino', adjectiveId: 'freddo' },
  { wordId: 'pizza', adjectiveId: 'freddo' },
  { wordId: 'caffe', adjectiveId: 'freddo' },
  { wordId: 'torta', adjectiveId: 'freddo' },
  // Colors: rosso, blu, giallo, verde
  { wordId: 'macchina', adjectiveId: 'rosso' },
  { wordId: 'macchina', adjectiveId: 'blu' },
  { wordId: 'macchina', adjectiveId: 'giallo' },
  { wordId: 'macchina', adjectiveId: 'verde' },
  { wordId: 'ombrello', adjectiveId: 'rosso' },
  { wordId: 'ombrello', adjectiveId: 'blu' },
  { wordId: 'ombrello', adjectiveId: 'giallo' },
  { wordId: 'ombrello', adjectiveId: 'verde' },
  { wordId: 'mela', adjectiveId: 'rosso' },
  { wordId: 'mela', adjectiveId: 'verde' },
  { wordId: 'cappello', adjectiveId: 'rosso' },
  { wordId: 'cappello', adjectiveId: 'blu' },
  { wordId: 'cappello', adjectiveId: 'giallo' },
  { wordId: 'scarpa', adjectiveId: 'rosso' },
  { wordId: 'scarpa', adjectiveId: 'blu' },
  { wordId: 'fiore', adjectiveId: 'rosso' },
  { wordId: 'fiore', adjectiveId: 'giallo' },
  { wordId: 'libro', adjectiveId: 'rosso' },
  { wordId: 'libro', adjectiveId: 'blu' },
  { wordId: 'tazza', adjectiveId: 'rosso' },
  { wordId: 'tazza', adjectiveId: 'blu' },
  { wordId: 'casa', adjectiveId: 'rosso' },
  { wordId: 'casa', adjectiveId: 'giallo' },
  { wordId: 'bicicletta', adjectiveId: 'rosso' },
  { wordId: 'bicicletta', adjectiveId: 'blu' },
  { wordId: 'bicicletta', adjectiveId: 'verde' },
  // Colors: nero, bianco
  { wordId: 'gatto', adjectiveId: 'nero' },
  { wordId: 'cappello', adjectiveId: 'nero' },
  { wordId: 'scarpa', adjectiveId: 'nero' },
  { wordId: 'giacca', adjectiveId: 'nero' },
  { wordId: 'cane', adjectiveId: 'nero' },
  { wordId: 'tazza', adjectiveId: 'bianco' },
  { wordId: 'casa', adjectiveId: 'bianco' },
  { wordId: 'coniglio', adjectiveId: 'bianco' },
  { wordId: 'nuvola', adjectiveId: 'bianco' },
  { wordId: 'gatto', adjectiveId: 'bianco' },
  // Size: grande, piccolo
  { wordId: 'pizza', adjectiveId: 'grande' },
  { wordId: 'casa', adjectiveId: 'grande' },
  { wordId: 'albero', adjectiveId: 'grande' },
  { wordId: 'gatto', adjectiveId: 'grande' },
  { wordId: 'torta', adjectiveId: 'grande' },
  { wordId: 'rana', adjectiveId: 'piccolo' },
  { wordId: 'uccello', adjectiveId: 'piccolo' },
  { wordId: 'cane', adjectiveId: 'piccolo' },
  { wordId: 'fiore', adjectiveId: 'piccolo' },
  { wordId: 'tazza', adjectiveId: 'piccolo' },
  // Condition: rotto, sporco, nuovo, vecchio
  { wordId: 'ombrello', adjectiveId: 'rotto' },
  { wordId: 'orologio', adjectiveId: 'rotto' },
  { wordId: 'sedia', adjectiveId: 'rotto' },
  { wordId: 'tazza', adjectiveId: 'rotto' },
  { wordId: 'telefono', adjectiveId: 'rotto' },
  { wordId: 'scarpa', adjectiveId: 'sporco' },
  { wordId: 'macchina', adjectiveId: 'sporco' },
  { wordId: 'calzino', adjectiveId: 'sporco' },
  { wordId: 'giacca', adjectiveId: 'sporco' },
  { wordId: 'tavolo', adjectiveId: 'sporco' },
  { wordId: 'macchina', adjectiveId: 'nuovo' },
  { wordId: 'scarpa', adjectiveId: 'nuovo' },
  { wordId: 'telefono', adjectiveId: 'nuovo' },
  { wordId: 'bicicletta', adjectiveId: 'nuovo' },
  { wordId: 'zaino', adjectiveId: 'nuovo' },
  { wordId: 'libro', adjectiveId: 'vecchio' },
  { wordId: 'casa', adjectiveId: 'vecchio' },
  { wordId: 'orologio', adjectiveId: 'vecchio' },
  { wordId: 'cappello', adjectiveId: 'vecchio' },
  { wordId: 'chitarra', adjectiveId: 'vecchio' },
];

export interface Stage3PluralAdjOrder {
  wordId: string;
  quantity: 2 | 3;
  adjectiveId: AdjectiveId;
}

export const STAGE_3_PLURAL_ADJ_ORDERS: Stage3PluralAdjOrder[] = [
  { wordId: 'caffe', quantity: 2, adjectiveId: 'caldo' },
  { wordId: 'mela', quantity: 2, adjectiveId: 'rosso' },
  { wordId: 'mela', quantity: 3, adjectiveId: 'verde' },
  { wordId: 'gelato', quantity: 2, adjectiveId: 'freddo' },
  { wordId: 'scarpa', quantity: 2, adjectiveId: 'sporco' },
  { wordId: 'libro', quantity: 2, adjectiveId: 'vecchio' },
  { wordId: 'gatto', quantity: 2, adjectiveId: 'nero' },
  { wordId: 'fiore', quantity: 3, adjectiveId: 'giallo' },
  { wordId: 'tazza', quantity: 2, adjectiveId: 'bianco' },
  { wordId: 'pizza', quantity: 2, adjectiveId: 'caldo' },
];

export const ITALIAN_NUMBERS: Record<OrderQuantity, string> = {
  1: 'uno',
  2: 'due',
  3: 'tre',
  4: 'quattro',
  5: 'cinque',
};

export const ENGLISH_NUMBERS: Record<OrderQuantity, string> = {
  1: 'one',
  2: 'two',
  3: 'three',
  4: 'four',
  5: 'five',
};

export const QUANTITY_STAMPS = [
  { quantity: 2 as const, it: 'due', badge: '×2' },
  { quantity: 3 as const, it: 'tre', badge: '×3' },
  { quantity: 4 as const, it: 'quattro', badge: '×4' },
  { quantity: 5 as const, it: 'cinque', badge: '×5' },
] as const;

export function formatStampTooltip(
  stamp:
    | { kind: 'quantity'; quantity: OrderQuantity }
    | { kind: 'adjective'; adjectiveId: string },
): string {
  if (stamp.kind === 'quantity') {
    return `${ITALIAN_NUMBERS[stamp.quantity]} • ${ENGLISH_NUMBERS[stamp.quantity]}`;
  }
  const spec = ADJECTIVES_BY_ID[stamp.adjectiveId];
  if (!spec) return stamp.adjectiveId;
  return `${formatAdjectiveDictionaryLabel(spec)} • ${spec.en}`;
}

export function pluralizeEnglish(en: string): string {
  const lower = en.trim().toLowerCase();
  if (lower === 'grapes' || lower === 'glasses' || lower === 'fish') {
    return en;
  }
  if (lower === 'potato') return 'potatoes';
  if (lower === 'octopus') return 'octopuses';
  if (/(?:ch|sh|x)$/i.test(lower)) return `${en}es`;
  if (/[^aeiou]y$/i.test(lower)) return `${en.slice(0, -1)}ies`;
  return `${en}s`;
}

export function formatPrepSlotBilingual(
  word: Pick<VocabWord, 'id' | 'articleDef' | 'it' | 'pluralIt' | 'gender' | 'en'>,
  quantity: OrderQuantity = 1,
  adjectiveId?: string,
): { it: string; en: string; combined: string } {
  const adjSpec = adjectiveId ? ADJECTIVES_BY_ID[adjectiveId] : undefined;
  const isPlural = quantity > 1 || word.id === 'occhiali';
  const adjIt = adjSpec ? inflectAdjective(adjSpec.id, word.gender, isPlural) : '';
  const adjEn = adjSpec ? adjSpec.en : '';

  if (quantity === 1) {
    const it = `${word.articleDef}${word.it}${adjIt ? ` ${adjIt}` : ''}`;
    const en = `${adjEn ? `${adjEn} ` : ''}${word.en}`;
    return { it, en, combined: `${it} • ${en}` };
  }

  const it = `${ITALIAN_NUMBERS[quantity]} ${word.pluralIt}${adjIt ? ` ${adjIt}` : ''}`;
  const en = `${quantity} ${adjEn ? `${adjEn} ` : ''}${pluralizeEnglish(word.en)}`;
  return { it, en, combined: `${it} • ${en}` };
}

export function formatQuantityWrongReaction(
  expectedQty: OrderQuantity,
  gender: Gender,
): string {
  if (expectedQty === 1) {
    return gender === 'f' ? 'Ne vorrei solo una!' : 'Ne vorrei solo uno!';
  }
  return `Ne vorrei ${ITALIAN_NUMBERS[expectedQty]}!`;
}

export function formatUnwantedAdjectiveReaction(
  gender: Gender,
  plural: boolean,
): string {
  if (plural) return gender === 'f' ? 'Le vorrei normali!' : 'Li vorrei normali!';
  return gender === 'f' ? 'La vorrei normale!' : 'Lo vorrei normale!';
}

export function inflectAdjective(
  adjId: string,
  gender: Gender,
  plural = false,
): string {
  const spec = ADJECTIVES_BY_ID[adjId];
  if (!spec) return '';
  if (plural) return gender === 'f' ? spec.fp : spec.mp;
  return gender === 'f' ? spec.fs : spec.ms;
}

export function formatAdjectiveWrongPrefix(
  gender: Gender,
  plural = false,
): string {
  if (plural) return gender === 'f' ? 'Le vorrei' : 'Li vorrei';
  return gender === 'f' ? 'La vorrei' : 'Lo vorrei';
}

export function formatAdjectiveDictionaryLabel(spec: AdjectiveSpec): string {
  return spec.ms === spec.fs ? spec.ms : `${spec.ms} / ${spec.fs}`;
}

export function formatOrderShortItalian(
  word: Pick<VocabWord, 'articleIndef' | 'it' | 'pluralIt' | 'gender'>,
  quantity: OrderQuantity = 1,
  adjectiveId?: string,
): string {
  if (quantity > 1) {
    const numRaw = ITALIAN_NUMBERS[quantity];
    const numWord = numRaw.charAt(0).toUpperCase() + numRaw.slice(1);
    if (adjectiveId) {
      return `${numWord} ${word.pluralIt} ${inflectAdjective(adjectiveId, word.gender, true)}!`;
    }
    return `${numWord} ${word.pluralIt}!`;
  }
  const base = `${word.articleIndef}${word.it}`;
  const cap = base.charAt(0).toUpperCase() + base.slice(1);
  if (adjectiveId) {
    return `${cap} ${inflectAdjective(adjectiveId, word.gender, false)}!`;
  }
  return `${cap}!`;
}

export function formatOrderFullItalian(
  word: Pick<VocabWord, 'articleIndef' | 'it' | 'pluralIt' | 'gender' | 'requestCarrier'>,
  quantity: OrderQuantity = 1,
  adjectiveId?: string,
): string {
  if (quantity > 1) {
    const numWord = ITALIAN_NUMBERS[quantity];
    if (adjectiveId) {
      return `Vorrei ${numWord} ${word.pluralIt} ${inflectAdjective(adjectiveId, word.gender, true)}!`;
    }
    return `Vorrei ${numWord} ${word.pluralIt}!`;
  }
  if (adjectiveId) {
    return `Vorrei ${word.articleIndef}${word.it} ${inflectAdjective(adjectiveId, word.gender, false)}!`;
  }
  return word.requestCarrier;
}

export function getOrderAudioClipId(
  wordId: string,
  quantity: OrderQuantity = 1,
  adjectiveId?: string,
): string {
  if (quantity > 1 && adjectiveId) return `${wordId}_pl${quantity}_adj_${adjectiveId}`;
  if (quantity === 2) return `${wordId}_pl2`;
  if (quantity === 3) return `${wordId}_pl3`;
  if (quantity === 4) return `${wordId}_pl4`;
  if (quantity === 5) return `${wordId}_pl5`;
  if (adjectiveId) return `${wordId}_adj_${adjectiveId}`;
  return `${wordId}_req`;
}
