import { ADJECTIVES, type AdjectiveId } from '../data/adjectives';
import { CATALOG } from '../data/vocab';
import type {
  MatchSuggestion,
  OrderQuantity,
  VocabWord,
  WordProgress,
} from '../types/game';

export interface ParsedRegisterQuery {
  quantity: OrderQuantity;
  hasExplicitQty: boolean;
  adjectiveId?: AdjectiveId;
  hasExplicitAdj: boolean;
  matchedAdjLabel?: string;
  term: string;
}

const WORD_QUANTITIES: Record<string, OrderQuantity> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
};

const WORD_QTY_REGEX = /^(one|two|three|four|five|six|seven|eight)\s+(.*)$/;
const WORD_QTY_TRAIL_REGEX = /^(one|two|three|four|five|six|seven|eight)\s+$/;
const WORD_QTY_HEAD_REGEX = /^(one|two|three|four|five|six|seven|eight)/;

interface AdjTermEntry {
  adjectiveId: AdjectiveId;
  canonicalEn: string;
  term: string;
  isCanonical: boolean;
}

const ADJECTIVE_ENTRIES: AdjTermEntry[] = ADJECTIVES.flatMap((spec) => [
  {
    adjectiveId: spec.id,
    canonicalEn: spec.en,
    term: spec.en,
    isCanonical: true,
  },
  ...spec.synonyms.map((syn) => ({
    adjectiveId: spec.id,
    canonicalEn: spec.en,
    term: syn.toLowerCase(),
    isCanonical: false,
  })),
]);

const SINGLE_WORD_ADJ_ENTRIES = ADJECTIVE_ENTRIES.filter((e) => !e.term.includes(' '));
const MULTI_WORD_ADJ_ENTRIES = ADJECTIVE_ENTRIES.filter((e) => e.term.includes(' ')).sort(
  (a, b) => b.term.length - a.term.length,
);

const CATALOG_EXACT_TERMS: Set<string> = (() => {
  const set = new Set<string>();
  for (const w of CATALOG) {
    set.add(w.en.toLowerCase());
    for (const syn of w.synonyms) {
      set.add(syn.toLowerCase());
    }
  }
  return set;
})();

const IRREGULAR_PLURALS: Record<string, string> = {
  mice: 'mouse',
  geese: 'goose',
  octopi: 'octopus',
  cacti: 'cactus',
  fungi: 'fungus',
  feet: 'foot',
  teeth: 'tooth',
  men: 'man',
  women: 'woman',
  children: 'child',
  knives: 'knife',
  leaves: 'leaf',
  loaves: 'loaf',
  wolves: 'wolf',
  scarves: 'scarf',
};

export function normalizeEnglish(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^(a|an|the)\s+/i, '');
}

function extractLeadingAdjective(
  phrase: string,
  endsWithSpace: boolean,
): { adjectiveId: AdjectiveId; matchedAdjLabel: string; rest: string } | null {
  if (!phrase) return null;

  // 1. Multi-word adjective synonyms (e.g. "brand new car", "brand new ")
  for (const entry of MULTI_WORD_ADJ_ENTRIES) {
    if (phrase.startsWith(`${entry.term} `)) {
      return {
        adjectiveId: entry.adjectiveId,
        matchedAdjLabel: entry.canonicalEn,
        rest: phrase.slice(entry.term.length + 1).trimStart(),
      };
    }
    if (endsWithSpace && phrase === entry.term) {
      return {
        adjectiveId: entry.adjectiveId,
        matchedAdjLabel: entry.canonicalEn,
        rest: '',
      };
    }
  }

  // 2. Single-word adjective (exact or bare trailing-space)
  const spaceIdx = phrase.indexOf(' ');
  const firstWord = spaceIdx >= 0 ? phrase.slice(0, spaceIdx) : phrase;
  const remainder = spaceIdx >= 0 ? phrase.slice(spaceIdx + 1).trimStart() : '';

  if (spaceIdx >= 0 || endsWithSpace) {
    const exact = SINGLE_WORD_ADJ_ENTRIES.find((e) => e.term === firstWord);
    if (exact) {
      return {
        adjectiveId: exact.adjectiveId,
        matchedAdjLabel: exact.canonicalEn,
        rest: remainder,
      };
    }
  }

  // 3. Conservative fuzzy adjective match (only with a following noun word, len >= 4, non-noun)
  if (
    spaceIdx >= 0 &&
    remainder.length > 0 &&
    firstWord.length >= 4 &&
    !CATALOG_EXACT_TERMS.has(firstWord)
  ) {
    let best: AdjTermEntry | null = null;
    for (const entry of SINGLE_WORD_ADJ_ENTRIES) {
      if (entry.term.length < 4) continue;
      if (Math.abs(entry.term.length - firstWord.length) > 1) continue;
      if (damerauLevenshtein(firstWord, entry.term) <= 1) {
        best = entry;
        if (entry.isCanonical) break;
      }
    }
    if (best) {
      return {
        adjectiveId: best.adjectiveId,
        matchedAdjLabel: best.canonicalEn,
        rest: remainder,
      };
    }
  }

  return null;
}

export function parseQuantityAndQuery(rawInput: string): ParsedRegisterQuery {
  const rawLower = rawInput.toLowerCase();
  const endsWithSpace = /\s$/.test(rawLower);
  const cleaned = rawLower
    .trim()
    .replace(/['’]/g, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ');

  if (!cleaned) {
    return {
      quantity: 1,
      hasExplicitQty: false,
      hasExplicitAdj: false,
      term: '',
    };
  }

  let quantity: OrderQuantity = 1;
  let hasExplicitQty = false;
  let remainder = cleaned;

  const digitMatch = /^(\d+)\s*[x×]?\s+(.*)$/.exec(cleaned);
  if (digitMatch) {
    quantity = Math.max(1, Math.min(8, Number(digitMatch[1]))) as OrderQuantity;
    hasExplicitQty = true;
    remainder = digitMatch[2];
  } else {
    const digitOnly = /^(\d+)\s*[x×]?$/.exec(cleaned);
    if (digitOnly) {
      quantity = Math.max(1, Math.min(8, Number(digitOnly[1]))) as OrderQuantity;
      return {
        quantity,
        hasExplicitQty: true,
        hasExplicitAdj: false,
        term: '',
      };
    }
    const wordMatch = WORD_QTY_REGEX.exec(cleaned);
    if (wordMatch) {
      quantity = WORD_QUANTITIES[wordMatch[1]];
      hasExplicitQty = true;
      remainder = wordMatch[2];
    } else if (WORD_QTY_TRAIL_REGEX.test(rawLower.trimStart())) {
      const m = WORD_QTY_HEAD_REGEX.exec(rawLower.trimStart())!;
      quantity = WORD_QUANTITIES[m[1]];
      return {
        quantity,
        hasExplicitQty: true,
        hasExplicitAdj: false,
        term: '',
      };
    }
  }

  const withoutLeadingArticle = remainder.replace(/^(a|an|the)\s+/i, '');
  const adjMatch = extractLeadingAdjective(withoutLeadingArticle, endsWithSpace);
  if (adjMatch) {
    return {
      quantity,
      hasExplicitQty,
      adjectiveId: adjMatch.adjectiveId,
      hasExplicitAdj: true,
      matchedAdjLabel: adjMatch.matchedAdjLabel,
      term: normalizeEnglish(adjMatch.rest),
    };
  }

  return {
    quantity,
    hasExplicitQty,
    hasExplicitAdj: false,
    term: normalizeEnglish(remainder),
  };
}

function addWordSingulars(word: string, out: Set<string>): void {
  out.add(word);
  if (IRREGULAR_PLURALS[word]) {
    out.add(IRREGULAR_PLURALS[word]);
  }
  if (word.length >= 4 && word.endsWith('ies')) {
    out.add(`${word.slice(0, -3)}y`);
  }
  if (word.length >= 4 && word.endsWith('es')) {
    out.add(word.slice(0, -2));
  }
  if (word.length >= 3 && word.endsWith('s') && !word.endsWith('ss')) {
    out.add(word.slice(0, -1));
  }
}

export function englishSingularCandidates(normTerm: string): string[] {
  const out = new Set<string>([normTerm]);
  addWordSingulars(normTerm, out);

  if (normTerm.includes(' ')) {
    const parts = normTerm.split(' ');
    const last = parts[parts.length - 1];
    const prefix = parts.slice(0, -1).join(' ');
    const tailSet = new Set<string>();
    addWordSingulars(last, tailSet);
    for (const tail of tailSet) {
      out.add(`${prefix} ${tail}`);
    }
  }

  return Array.from(out);
}

/** Optimal string alignment (Damerau-Levenshtein) distance for typo tolerance. */
export function damerauLevenshtein(a: string, b: string): number {
  const la = a.length;
  const lb = b.length;
  if (la === 0) return lb;
  if (lb === 0) return la;

  const dp: number[][] = Array.from({ length: la + 1 }, () =>
    new Array<number>(lb + 1).fill(0),
  );
  for (let i = 0; i <= la; i++) dp[i][0] = i;
  for (let j = 0; j <= lb; j++) dp[0][j] = j;

  for (let i = 1; i <= la; i++) {
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
    }
  }
  return dp[la][lb];
}

interface SearchEntry {
  wordId: string;
  canonicalEn: string;
  term: string;
  norm: string;
  isCanonical: boolean;
}

function buildSearchIndex(catalog: VocabWord[]): SearchEntry[] {
  const entries: SearchEntry[] = [];
  for (const w of catalog) {
    entries.push({
      wordId: w.id,
      canonicalEn: w.en,
      term: w.en,
      norm: normalizeEnglish(w.en),
      isCanonical: true,
    });
    for (const syn of w.synonyms) {
      const norm = normalizeEnglish(syn);
      if (norm && norm !== normalizeEnglish(w.en)) {
        entries.push({
          wordId: w.id,
          canonicalEn: w.en,
          term: syn,
          norm,
          isCanonical: false,
        });
      }
    }
  }
  return entries;
}

/**
 * Returns text-only suggestions (no icons, no Italian text) once the player
 * has typed at least 2 normalized English word characters (ignoring leading qty).
 */
export function getSuggestions(
  rawQuery: string,
  catalog: VocabWord[],
  limit = 5,
): MatchSuggestion[] {
  const { term } = parseQuantityAndQuery(rawQuery);
  if (term.length < 2) {
    return [];
  }

  const queries = englishSingularCandidates(term).filter((q) => q.length >= 2);
  const index = buildSearchIndex(catalog);
  const bestPerWord = new Map<string, MatchSuggestion>();

  for (const entry of index) {
    let bestScore = -1;
    let bestType: MatchSuggestion['matchType'] | null = null;

    for (const query of queries) {
      let score = -1;
      let matchType: MatchSuggestion['matchType'] | null = null;
      const literalBonus = query === term ? 5 : 0;

      if (entry.norm === query) {
        score = 1000 + (entry.isCanonical ? 20 : 0) + literalBonus;
        matchType = 'exact';
      } else if (entry.norm.startsWith(query)) {
        score =
          800 - (entry.norm.length - query.length) * 3 + (entry.isCanonical ? 15 : 0) + literalBonus;
        matchType = 'prefix';
      } else {
        const subWords = entry.norm.split(' ');
        if (subWords.some((sw) => sw.startsWith(query))) {
          score = 650 - entry.norm.length + (entry.isCanonical ? 10 : 0) + literalBonus;
          matchType = 'word';
        } else if (query.length >= 3) {
          const maxDist = query.length >= 6 ? 2 : 1;
          let minDist = damerauLevenshtein(query, entry.norm);
          for (const sw of subWords) {
            if (Math.abs(sw.length - query.length) <= maxDist) {
              minDist = Math.min(minDist, damerauLevenshtein(query, sw));
            }
          }
          if (minDist <= maxDist) {
            score =
              500 - minDist * 90 - Math.abs(entry.norm.length - query.length) * 4 + literalBonus;
            matchType = 'fuzzy';
          }
        }
      }

      if (matchType && score > bestScore) {
        bestScore = score;
        bestType = matchType;
      }
    }

    if (bestType && bestScore > 0) {
      const candidate: MatchSuggestion = {
        wordId: entry.wordId,
        matchedTerm: entry.term,
        canonicalEn: entry.canonicalEn,
        score: bestScore,
        matchType: bestType,
      };
      const existing = bestPerWord.get(entry.wordId);
      if (!existing || candidate.score > existing.score) {
        bestPerWord.set(entry.wordId, candidate);
      }
    }
  }

  return Array.from(bestPerWord.values())
    .sort((a, b) => b.score - a.score || a.matchedTerm.localeCompare(b.matchedTerm))
    .slice(0, limit);
}

export function resolveExactOrBest(
  rawQuery: string,
  catalog: VocabWord[],
): MatchSuggestion | null {
  const { term } = parseQuantityAndQuery(rawQuery);
  const suggestions = getSuggestions(rawQuery, catalog, 3);
  if (suggestions.length === 0) return null;
  const top = suggestions[0];
  if (top.matchType === 'exact') return top;
  if (top.matchType === 'prefix' && suggestions.length === 1) return top;
  if (top.matchType === 'prefix' && term.length >= 3) return top;
  if (top.matchType === 'fuzzy' && top.score >= 400) return top;
  return null;
}

export function filterRegisterWords(
  rawQuery: string,
  catalog: VocabWord[],
): VocabWord[] {
  const { term } = parseQuantityAndQuery(rawQuery);
  const byId = new Map(catalog.map((w) => [w.id, w]));

  if (!term) {
    return [...catalog].sort((a, b) => a.en.localeCompare(b.en));
  }

  const matchesSubstring = (word: VocabWord): boolean => {
    const normEn = normalizeEnglish(word.en);
    if (normEn.includes(term)) return true;
    return word.synonyms.some((syn) => normalizeEnglish(syn).includes(term));
  };

  if (term.length === 1) {
    const prefixMatches: VocabWord[] = [];
    const substringMatches: VocabWord[] = [];
    for (const word of catalog) {
      const normEn = normalizeEnglish(word.en);
      const hasPrefix =
        normEn.startsWith(term) ||
        word.synonyms.some((syn) => normalizeEnglish(syn).startsWith(term));
      if (hasPrefix) {
        prefixMatches.push(word);
      } else if (matchesSubstring(word)) {
        substringMatches.push(word);
      }
    }
    prefixMatches.sort((a, b) => a.en.localeCompare(b.en));
    substringMatches.sort((a, b) => a.en.localeCompare(b.en));
    return [...prefixMatches, ...substringMatches];
  }

  const rankedIds = new Set<string>();
  const ordered: VocabWord[] = [];
  for (const sug of getSuggestions(rawQuery, catalog, catalog.length)) {
    const w = byId.get(sug.wordId);
    if (w && !rankedIds.has(w.id)) {
      rankedIds.add(w.id);
      ordered.push(w);
    }
  }

  const extra = catalog
    .filter((w) => !rankedIds.has(w.id) && matchesSubstring(w))
    .sort((a, b) => a.en.localeCompare(b.en));

  return [...ordered, ...extra];
}

export const REGISTER_CATEGORY_META: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'food', label: 'Food' },
  { id: 'azione', label: 'Actions' },
  { id: 'animal', label: 'Animals' },
  { id: 'home', label: 'Home' },
  { id: 'everyday', label: 'Everyday' },
  { id: 'clothing', label: 'Clothing' },
  { id: 'nature', label: 'Nature' },
  { id: 'town', label: 'Travel' },
  { id: 'music', label: 'Music' },
  { id: 'matto', label: 'Matto' },
];

export interface RegisterCategoryPill {
  id: string;
  label: string;
  count: number;
}

export function getAvailableRegisterCategories(
  catalog: VocabWord[],
  progressMap: Record<string, WordProgress>,
  unlockedWordIds?: string[],
): RegisterCategoryPill[] {
  const unlockedSet = new Set(unlockedWordIds ?? []);
  const counts = new Map<string, number>();
  let totalUnlocked = 0;

  for (const w of catalog) {
    if (!progressMap[w.id] && !unlockedSet.has(w.id)) continue;
    totalUnlocked += 1;
    counts.set(w.category, (counts.get(w.category) ?? 0) + 1);
  }

  if (totalUnlocked === 0) return [];

  const result: RegisterCategoryPill[] = [
    { id: 'all', label: 'All', count: totalUnlocked },
  ];
  const seen = new Set<string>();

  for (const meta of REGISTER_CATEGORY_META) {
    const count = counts.get(meta.id) ?? 0;
    if (count > 0) {
      result.push({ id: meta.id, label: meta.label, count });
      seen.add(meta.id);
    }
  }

  for (const [cat, count] of counts) {
    if (!seen.has(cat) && count > 0) {
      result.push({
        id: cat,
        label: cat.charAt(0).toUpperCase() + cat.slice(1),
        count,
      });
    }
  }

  return result;
}

export function getRegisterDisplayWords(input: {
  query: string;
  category: string;
  catalog: VocabWord[];
  progressMap: Record<string, WordProgress>;
  unlockedWordIds?: string[];
}): { mode: 'unlocked' | 'search'; words: VocabWord[] } {
  const { query, category, catalog, progressMap, unlockedWordIds } = input;
  const unlockedSet = new Set(unlockedWordIds ?? []);
  if (query.trim().length > 0) {
    return {
      mode: 'search',
      words: filterRegisterWords(query, catalog),
    };
  }

  const words = catalog
    .filter(
      (w) =>
        (Boolean(progressMap[w.id]) || unlockedSet.has(w.id)) &&
        (category === 'all' || w.category === category),
    )
    .sort((a, b) => a.en.localeCompare(b.en));

  return {
    mode: 'unlocked',
    words,
  };
}
