import { Star, Volume2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  ADJECTIVES,
  adjProgressKey,
  formatAdjectiveDictionaryLabel,
  type AdjectiveSpec,
} from '../../data/adjectives';
import { soundEngine } from '../../engine/audio';
import { genderAccent } from '../../engine/italian';
import { telemetry } from '../../engine/telemetry';
import { CATALOG } from '../../store/useGameStore';
import type { VocabWord, WordProgress } from '../../types/game';
import { AssetImage } from '../common/AssetImage';
import { WordDetailModal } from '../overlays/WordDetailModal';
import { AdjectiveBadge } from '../sketch/AdjectiveBadge';
import { QuickDrawSvg } from '../sketch/QuickDrawSvg';

interface DictionaryViewProps {
  progressMap: Record<string, WordProgress>;
  unlockedWordIds?: string[];
}

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'food', label: 'Food' },
  { id: 'azione', label: 'Actions' },
  { id: 'animal', label: 'Animals' },
  { id: 'home', label: 'Home' },
  { id: 'town', label: 'Travel' },
  { id: 'adjectives', label: 'Adjectives' },
  { id: 'matto', label: 'Matto' },
];

type AlbumEntry =
  | { kind: 'word'; word: VocabWord; orderRank: number; prog?: WordProgress; isUnlocked: boolean }
  | { kind: 'adjective'; adj: AdjectiveSpec; orderRank: number; prog?: WordProgress; isUnlocked: boolean };

export function DictionaryView({
  progressMap,
  unlockedWordIds = [],
}: DictionaryViewProps) {
  const [filter, setFilter] = useState('all');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const unlockedSet = useMemo(() => new Set(unlockedWordIds), [unlockedWordIds]);

  const discoveredWords = CATALOG.filter(
    (w) => Boolean(progressMap[w.id]) || unlockedSet.has(w.id),
  ).length;
  const discoveredAdjs = ADJECTIVES.filter((a) =>
    Boolean(progressMap[adjProgressKey(a.id)]),
  ).length;
  const discoveredCount = discoveredWords + discoveredAdjs;
  const totalCount = CATALOG.length + ADJECTIVES.length;

  const entries = useMemo(() => {
    const items: AlbumEntry[] = [];

    if (filter !== 'adjectives') {
      const words =
        filter === 'all'
          ? CATALOG
          : filter === 'matto'
            ? CATALOG.filter((w) => w.matto)
            : CATALOG.filter((w) => w.category === filter);

      for (const word of words) {
        const prog = progressMap[word.id];
        items.push({
          kind: 'word',
          word,
          orderRank: word.kind === 'infinitive' ? 50 + word.tier : word.tier,
          prog,
          isUnlocked: Boolean(prog) || unlockedSet.has(word.id),
        });
      }
    }

    if (filter === 'all' || filter === 'adjectives') {
      ADJECTIVES.forEach((adj, idx) => {
        const prog = progressMap[adjProgressKey(adj.id)];
        items.push({
          kind: 'adjective',
          adj,
          orderRank: 100 + idx,
          prog,
          isUnlocked: Boolean(prog),
        });
      });
    }

    return items.sort((a, b) => {
      if (a.isUnlocked !== b.isUnlocked) return a.isUnlocked ? -1 : 1;
      const lvlDiff = (b.prog?.level ?? -1) - (a.prog?.level ?? -1);
      if (lvlDiff !== 0) return lvlDiff;
      return a.orderRank - b.orderRank;
    });
  }, [filter, progressMap, unlockedSet]);

  return (
    <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden bg-[#FBF2E1]/94">
      <div className="shrink-0 px-4 pt-3 pb-2 border-b-2 border-[#DECAB0] bg-[#FFF8E7]">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display font-bold text-xl text-[#3B2316] leading-tight">
              Vocabulary Album
            </h1>
            <p className="text-xs font-semibold text-[#7A5B47]">
              {discoveredCount} / {totalCount} stamps · Tap card for dictionary
            </p>
          </div>
        </div>

        <div className="chip-scroller mt-2.5 pb-0.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`rounded-full px-3 py-1 text-xs font-extrabold border transition-transform active:scale-95 ${
                filter === f.id
                  ? 'bg-[#3B2316] text-[#FFF8E7] border-[#3B2316]'
                  : 'bg-[#FFFDF5] text-[#5C3824] border-[#CBB69D]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div data-modal-scroll="" className="flex-1 min-h-0 p-3 pb-6">
        <div className="grid grid-cols-2 gap-2.5">
          {entries.map((entry) => {
            if (entry.kind === 'adjective') {
              const { adj, prog, isUnlocked } = entry;
              const entryKey = adjProgressKey(adj.id);
              if (!isUnlocked) {
                return (
                  <div
                    key={entryKey}
                    className="rounded-2xl bg-[#EFE4D2]/75 border-2 border-dashed border-[#CBB69D] p-2.5 flex flex-col items-center justify-center text-center min-h-[76px]"
                  >
                    <span className="font-display font-bold text-xs text-[#9C826C]">
                      ???
                    </span>
                    <span className="text-[10px] font-bold text-[#9C826C] uppercase tracking-wider mt-0.5">
                      Adjective
                    </span>
                  </div>
                );
              }

              const label = formatAdjectiveDictionaryLabel(adj);
              return (
                <div
                  key={entryKey}
                  className="relative rounded-2xl border-2 flex items-center shadow-xs bg-[#F8F1FA] border-[#9B72AA] transition-transform focus-within:ring-2 focus-within:ring-[#3B2316]"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedKey(entryKey)}
                    className="flex-1 min-w-0 p-2 pr-8 flex items-center gap-2 text-left active:scale-[0.98]"
                    aria-label={`Open dictionary details for ${label} (${adj.en})`}
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#FAF3E3] border border-[#3B2316]/20 p-1 shrink-0 flex items-center justify-center">
                      <AdjectiveBadge adjectiveId={adj.id} size="md" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block font-display font-bold text-xs text-[#3B2316] truncate">
                        {label}
                      </span>
                      <p className="text-[11px] font-semibold text-[#6E4F3D] truncate">
                        {adj.en}
                      </p>
                      <div className="flex items-center gap-1 mt-0.5">
                        {!prog || prog.level === 0 ? (
                          <span className="rounded-full bg-[#FFE08A] text-[#5C3824] px-1.5 py-0 text-[9px] font-extrabold">
                            New
                          </span>
                        ) : (
                          <span
                            className="flex items-center gap-0.5"
                            aria-label={`Level ${prog.level} of 3`}
                          >
                            {[0, 1, 2].map((starIdx) => (
                              <Star
                                key={starIdx}
                                className={`w-2.5 h-2.5 ${
                                  starIdx < prog.level
                                    ? 'fill-[#E5A932] text-[#3B2316]'
                                    : 'text-[#CBB69D]'
                                }`}
                                aria-hidden="true"
                              />
                            ))}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      telemetry.recordDictionaryAudioPlay({
                        entryKey,
                        entryKind: 'adjective',
                        slow: false,
                        surface: 'album_card',
                      });
                      soundEngine.playAdjectiveSolo(adj.id, label);
                    }}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/80 hover:bg-white border border-[#9B72AA]/45 text-[#5C3824] flex items-center justify-center active:scale-90 transition-transform"
                    aria-label={`Hear ${label}`}
                  >
                    <Volume2 className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              );
            }

            const { word: w, prog, isUnlocked } = entry;
            const isInfinitive = w.kind === 'infinitive';
            const theme = isInfinitive
              ? { bg: '#FFF7E8', border: '#C85A32' }
              : genderAccent(w.gender);

            if (!isUnlocked) {
              return (
                <div
                  key={w.id}
                  className="rounded-2xl bg-[#EFE4D2]/75 border-2 border-dashed border-[#CBB69D] p-2.5 flex flex-col items-center justify-center text-center min-h-[76px]"
                >
                  <span className="font-display font-bold text-xs text-[#9C826C]">
                    ???
                  </span>
                  <span className="text-[10px] font-bold text-[#9C826C] uppercase tracking-wider mt-0.5">
                    {isInfinitive ? 'action' : w.category === 'town' ? 'travel' : w.category}
                  </span>
                </div>
              );
            }

            return (
              <div
                key={w.id}
                className="relative rounded-2xl border-2 flex items-center shadow-xs transition-transform focus-within:ring-2 focus-within:ring-[#3B2316]"
                style={{ backgroundColor: theme.bg, borderColor: theme.border }}
              >
                <button
                  type="button"
                  onClick={() => setSelectedKey(w.id)}
                  className="flex-1 min-w-0 p-2 pr-8 flex items-center gap-2 text-left active:scale-[0.98]"
                  aria-label={`Open dictionary details for ${isInfinitive ? w.it : `${w.articleDef}${w.it}`} (${w.en})`}
                >
                  <div className="w-11 h-11 rounded-xl bg-[#FAF3E3] border border-[#3B2316]/20 p-1 shrink-0 flex items-center justify-center">
                    {isInfinitive && w.stampAssetPath ? (
                      <AssetImage
                        src={w.stampAssetPath}
                        alt=""
                        className="w-full h-full object-contain"
                        fallback={<QuickDrawSvg wordId={w.id} variantIndex={0} />}
                      />
                    ) : (
                      <QuickDrawSvg wordId={w.id} variantIndex={0} />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="block font-display font-bold text-xs text-[#3B2316] truncate">
                      {isInfinitive ? w.it : `${w.articleDef}${w.it}`}
                    </span>
                    <p className="text-[11px] font-semibold text-[#6E4F3D] truncate">
                      {w.en}
                    </p>
                    <div className="flex items-center gap-1 mt-0.5">
                      {isInfinitive && (
                        <span className="rounded-full bg-[#C85A32]/15 text-[#9A3E20] px-1.5 py-0 text-[8.5px] font-black uppercase">
                          action
                        </span>
                      )}
                      {!prog || prog.level === 0 ? (
                        <span className="rounded-full bg-[#FFE08A] text-[#5C3824] px-1.5 py-0 text-[9px] font-extrabold">
                          New
                        </span>
                      ) : (
                        <span
                          className="flex items-center gap-0.5"
                          aria-label={`Level ${prog.level} of 3`}
                        >
                          {[0, 1, 2].map((starIdx) => (
                            <Star
                              key={starIdx}
                              className={`w-2.5 h-2.5 ${
                                starIdx < prog.level
                                  ? 'fill-[#E5A932] text-[#3B2316]'
                                  : 'text-[#CBB69D]'
                              }`}
                              aria-hidden="true"
                            />
                          ))}
                        </span>
                      )}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    telemetry.recordDictionaryAudioPlay({
                      entryKey: w.id,
                      entryKind: isInfinitive ? 'infinitive' : 'word',
                      slow: false,
                      surface: 'album_card',
                    });
                    soundEngine.playWordSolo(
                      w.id,
                      isInfinitive ? w.it : `${w.articleDef}${w.it}`,
                    );
                  }}
                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-white/80 hover:bg-white border border-[#3B2316]/25 text-[#5C3824] flex items-center justify-center active:scale-90 transition-transform"
                  aria-label={`Hear ${isInfinitive ? w.it : `${w.articleDef}${w.it}`}`}
                >
                  <Volume2 className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      <WordDetailModal
        selectedKey={selectedKey}
        progressMap={progressMap}
        onClose={() => setSelectedKey(null)}
      />
    </div>
  );
}
