import {
  AlertTriangle,
  Info,
  Lock,
  Search,
  Sparkles,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { getWordDetail } from '../../data/vocab';
import { soundEngine } from '../../engine/audio';
import {
  getAvailableRegisterCategories,
  getRegisterDisplayWords,
  parseQuantityAndQuery,
  resolveExactOrBest,
} from '../../engine/matcher';
import { telemetry } from '../../engine/telemetry';
import { CATALOG, useGameStore } from '../../store/useGameStore';
import type {
  OrderQuantity,
  PrepSlotItem,
  WordProgress,
} from '../../types/game';
import type { ConjureMeta, ConjureSource } from '../../types/telemetry';

interface MagicRegisterDockProps {
  isKeyboardOpen: boolean;
  prepSlots: (PrepSlotItem | null)[];
  isCounterFull: boolean;
  progressMap: Record<string, WordProgress>;
  unlockedWordIds?: string[];
  onClose: () => void;
  onConjure: (
    wordId: string,
    quantity?: OrderQuantity,
    adjectiveId?: string,
    meta?: ConjureMeta,
  ) => boolean;
}

function capitalizeWord(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export const MagicRegisterDock = memo(function MagicRegisterDock({
  isKeyboardOpen,
  prepSlots,
  isCounterFull,
  progressMap,
  unlockedWordIds = [],
  onClose,
  onConjure,
}: MagicRegisterDockProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [nudge, setNudge] = useState(false);
  const [expandedInfoId, setExpandedInfoId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const unlockedCount = useMemo(() => {
    const unlockedSet = new Set(unlockedWordIds);
    return CATALOG.filter((w) => Boolean(progressMap[w.id]) || unlockedSet.has(w.id)).length;
  }, [progressMap, unlockedWordIds]);

  const categories = useMemo(
    () => getAvailableRegisterCategories(CATALOG, progressMap, unlockedWordIds),
    [progressMap, unlockedWordIds],
  );
  const activeCategory = categories.some((c) => c.id === selectedCategory)
    ? selectedCategory
    : 'all';

  const parsed = useMemo(() => parseQuantityAndQuery(query), [query]);
  const { mode, words: displayedWords } = useMemo(
    () =>
      getRegisterDisplayWords({
        query,
        category: activeCategory,
        catalog: CATALOG,
        progressMap,
        unlockedWordIds,
      }),
    [query, activeCategory, progressMap, unlockedWordIds],
  );

  const nextEmptyIdx = prepSlots.findIndex((s) => s === null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
  }, [query, activeCategory]);

  const handleConjureRow = (wordId: string, viaSubmit = false) => {
    if (isCounterFull) {
      soundEngine.playCounterThud();
      setNudge(true);
      setTimeout(() => setNudge(false), 380);
      return;
    }
    const chosenQty = parsed.quantity;
    const chosenAdj = parsed.adjectiveId;
    const trimmedQuery = query.trim();
    const source: ConjureSource = viaSubmit
      ? 'typed_submit'
      : mode === 'search'
        ? 'search_tap'
        : activeCategory !== 'all'
          ? 'category_browse'
          : 'unlocked_browse';
    const meta: ConjureMeta = {
      source,
      ...(trimmedQuery ? { rawQuery: trimmedQuery } : {}),
      ...(mode === 'unlocked' ? { selectedCategory: activeCategory } : {}),
      parsedExplicitQty: parsed.hasExplicitQty,
      parsedExplicitAdj: parsed.hasExplicitAdj,
    };
    const ok = onConjure(wordId, chosenQty, chosenAdj, meta);
    if (ok) {
      setQuery('');
      setSelectedCategory('all');
      setNudge(false);
      setExpandedInfoId(null);
      inputRef.current?.blur();
    }
  };

  const handleClose = () => {
    inputRef.current?.blur();
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isCounterFull) {
      soundEngine.playCounterThud();
      setNudge(true);
      setTimeout(() => setNudge(false), 380);
      return;
    }
    if (query.trim().length === 0) return;

    const match = resolveExactOrBest(query, CATALOG);
    if (match) {
      handleConjureRow(match.wordId, true);
    } else if (displayedWords.length === 1) {
      handleConjureRow(displayedWords[0].id, true);
    } else {
      const storeState = useGameStore.getState();
      const waitingCustomers = storeState.activeCustomers.filter(
        (c) => c.status === 'waiting' || c.status === 'wrong',
      );
      const activeCustomerWordIds = Array.from(
        new Set(
          waitingCustomers.flatMap((c) =>
            c.order.items && c.order.items.length > 0
              ? c.order.items.map((it) => it.wordId)
              : [c.order.wordId],
          ),
        ),
      );
      const focusedCustomer = waitingCustomers.find(
        (c) => c.order.orderId === storeState.focusedOrderId,
      );
      telemetry.onRegisterSearchMiss({
        rawQuery: query.trim(),
        normalizedTerm: parsed.term,
        parsedQuantity: parsed.quantity,
        parsedAdjectiveId: parsed.adjectiveId,
        activeCustomerWordIds,
        focusedOrderId: storeState.focusedOrderId,
        focusedWordId: focusedCustomer?.order.wordId ?? null,
      });
      soundEngine.playWrong();
      setNudge(true);
      setTimeout(() => setNudge(false), 380);
    }
  };

  return (
    <section
      aria-label="Magic Register English Word Drawer"
      className={`flex-1 min-h-0 flex flex-col overflow-hidden z-30 bg-[#3B2316] text-[#FFF8EE] border-t-2 border-[#D49A3A] px-3 pt-2 shadow-2xl ${
        isKeyboardOpen
          ? 'pb-2'
          : 'pb-[max(0.55rem,calc(env(safe-area-inset-bottom)*0.6))]'
      }`}
    >
      <div className="shrink-0 flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="w-4 h-4 text-[#FFE08A] shrink-0" aria-hidden="true" />
          <h2 className="font-display font-bold text-sm text-[#FFF8EE] truncate">
            Magic Register
          </h2>
          <div className="flex items-center gap-1 ml-1">
            {prepSlots.map((slot, idx) => (
              <span
                key={idx}
                className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-black leading-none border ${
                  slot
                    ? 'bg-[#C45D3E]/30 border-[#C45D3E] text-[#FFD3C4]'
                    : idx === nextEmptyIdx
                      ? 'bg-[#68A84F]/25 border-[#68A84F] text-[#D7F5C9]'
                      : 'bg-[#543726] border-[#855C45] text-[#D6C1A6]'
                }`}
              >
                S{idx + 1} {slot ? '●' : '○'}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={handleClose}
          className="shrink-0 w-8 h-8 rounded-xl bg-[#543726] hover:bg-[#664431] text-[#E9D5B5] flex items-center justify-center active:scale-95 transition-transform"
          aria-label="Close Magic Register"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="shrink-0 relative flex items-center mb-1.5">
        <Search
          className="pointer-events-none absolute left-3 w-4 h-4 text-[#9D8574]"
          aria-hidden="true"
        />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => {
            soundEngine.playTypeTick();
            setQuery(e.target.value);
          }}
          placeholder="Search words or actions (e.g. to sleep, coffee)…"
          enterKeyHint="search"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Search English vocabulary words"
          className={`w-full h-10 rounded-xl bg-[#FFFDF7] text-[#2C1D16] placeholder-[#9D8574] pl-9 pr-9 text-base font-bold border-2 transition-transform [&::-webkit-search-cancel-button]:hidden ${
            nudge ? 'border-[#E06A4B] -translate-x-1' : 'border-[#D49A3A]'
          }`}
        />
        {query.length > 0 && (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setQuery('')}
            className="absolute right-2 w-6 h-6 rounded-full bg-[#EFE1C6] text-[#5C3824] flex items-center justify-center active:scale-90"
            aria-label="Clear search query"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </form>

      {categories.length > 0 && (
        <div
          className="shrink-0 chip-scroller pb-1 mb-1.5"
          role="group"
          aria-label="Filter unlocked words by category"
        >
          {categories.map((cat) => {
            const isActive =
              query.trim().length === 0 && activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  soundEngine.playPickup();
                  setQuery('');
                  setSelectedCategory((prev) =>
                    cat.id !== 'all' && prev === cat.id ? 'all' : cat.id,
                  );
                  inputRef.current?.blur();
                }}
                aria-pressed={isActive}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap transition-transform active:scale-95 ${
                  isActive
                    ? 'bg-[#FFE08A] text-[#2C1D16] border-[#D49A3A] shadow-xs'
                    : 'bg-[#543726] text-[#F4E6D2] border-[#855C45] hover:bg-[#64422E]'
                }`}
              >
                <span>{cat.label}</span>
                <span
                  className={`text-[9.5px] font-black ${
                    isActive ? 'text-[#5C3824]' : 'text-[#D6C1A6]'
                  }`}
                >
                  {cat.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {isCounterFull && (
        <div
          role="status"
          className={`shrink-0 mb-2 rounded-xl bg-[#5C291C] border-2 border-[#E06D4B] px-3 py-2 flex items-center gap-2 transition-transform ${
            nudge ? '-translate-x-1' : ''
          }`}
        >
          <AlertTriangle
            className="w-4 h-4 text-[#FFE08A] shrink-0"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-xs font-black text-[#FFE08A] leading-tight">
              Banco pieno! Consegna o butta un ordine
            </p>
            <p className="text-[10.5px] font-semibold text-[#F4D9C6] leading-tight mt-0.5">
              Counter full! Serve or discard an order · Audio & tips still work
            </p>
          </div>
        </div>
      )}

      <div
        ref={listRef}
        data-modal-scroll=""
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-y-contain pr-0.5"
        role="region"
        aria-label={
          mode === 'search' ? 'Search results' : 'Unlocked vocabulary words'
        }
      >
        <div className="space-y-1.5 pb-4">
        {displayedWords.length === 0 ? (
          <div className="rounded-xl bg-[#4B2E1E] border border-[#744D36] px-3 py-5 text-center space-y-2.5">
            {mode === 'unlocked' && unlockedCount === 0 ? (
              <>
                <p className="text-xs font-bold text-[#E9D5B5] leading-relaxed">
                  No unlocked words yet — tap the search bar above to look up a
                  new English word!
                </p>
                <button
                  type="button"
                  onClick={() =>
                    inputRef.current?.focus({ preventScroll: true })
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE08A] border border-[#D49A3A] px-3.5 py-1.5 text-xs font-black text-[#2C1D16] active:scale-95 transition-transform"
                >
                  <Search className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Search a word</span>
                </button>
              </>
            ) : mode === 'unlocked' ? (
              <p className="text-xs font-bold text-[#E9D5B5]">
                No unlocked words in this category yet.
              </p>
            ) : (
              <p className="text-xs font-bold text-[#E9D5B5]">
                No matching English word for “{query}”.
              </p>
            )}
          </div>
        ) : (
          displayedWords.map((word) => {
            const prog = progressMap[word.id];
            const isUnlocked = Boolean(prog) || unlockedWordIds.includes(word.id);
            const level = prog?.level ?? 0;
            const detail = getWordDetail(word.id);
            const isInfoOpen = expandedInfoId === word.id;
            const isInfinitive = word.kind === 'infinitive';

            return (
              <div
                key={word.id}
                className="rounded-xl bg-[#4B2E1E] border border-[#744D36] overflow-hidden"
              >
                <div className="flex items-center gap-1.5 p-1.5">
                  <button
                    type="button"
                    disabled={isCounterFull}
                    onClick={() => handleConjureRow(word.id)}
                    aria-label={
                      isCounterFull
                        ? `${word.en} (counter full)`
                        : `Print ${word.en} into prep slot ${nextEmptyIdx + 1}`
                    }
                    className={`flex-1 min-w-0 rounded-lg px-2 py-1.5 text-left flex items-center justify-between gap-2 transition-colors ${
                      isCounterFull
                        ? 'opacity-55 cursor-not-allowed'
                        : 'hover:bg-[#5A3825] active:scale-[0.99]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-display font-bold text-sm text-[#FFF8E7] truncate">
                          {isInfinitive ? word.en : capitalizeWord(word.en)}
                        </span>
                        {isInfinitive && (
                          <span className="shrink-0 rounded-full bg-[#E2A83E]/25 border border-[#E2A83E] px-1.5 py-0 text-[9px] font-black uppercase tracking-wider text-[#FFE08A]">
                            azione
                          </span>
                        )}
                        {isUnlocked ? (
                          <span
                            className="inline-flex items-center gap-0.5 shrink-0"
                            aria-label={`Mastery ${level} of 3 stars`}
                          >
                            {[0, 1, 2].map((starIdx) => (
                              <Star
                                key={starIdx}
                                className={`w-3 h-3 ${
                                  starIdx < level
                                    ? 'fill-[#E5A932] text-[#FFE08A]'
                                    : 'text-[#8E6A52]'
                                }`}
                                aria-hidden="true"
                              />
                            ))}
                          </span>
                        ) : (
                          <span className="shrink-0 rounded-full bg-[#C45D3E]/30 border border-[#E06D4B] px-1.5 py-0 text-[9px] font-black text-[#FFD3C4] leading-tight">
                            New
                          </span>
                        )}
                      </div>
                      {word.synonyms.length > 0 && (
                        <p className="text-[10.5px] font-semibold text-[#D6C1A6] truncate">
                          {word.synonyms.join(', ')}
                        </p>
                      )}
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black inline-flex items-center gap-1 ${
                        isCounterFull
                          ? 'bg-[#3B2316] text-[#B89A82]'
                          : 'bg-[#FFE08A] text-[#2C1D16]'
                      }`}
                    >
                      {isCounterFull ? (
                        <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                      ) : (
                        <span>+ S{nextEmptyIdx + 1}</span>
                      )}
                    </span>
                  </button>

                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      telemetry.onRegisterAudioPlay(
                        word.id,
                        false,
                        false,
                        useGameStore.getState().focusedOrderId,
                      );
                      soundEngine.playWordSolo(
                        word.id,
                        isInfinitive ? word.it : `${word.articleDef}${word.it}`,
                      );
                    }}
                    className="shrink-0 w-9 h-9 rounded-lg bg-[#5E3B27] hover:bg-[#704730] border border-[#8E654C] text-[#FFE08A] flex items-center justify-center active:scale-90 transition-transform"
                    aria-label={`Hear Italian audio for ${word.en}`}
                    title="Hear Italian pronunciation"
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      if (expandedInfoId !== word.id) {
                        telemetry.onRegisterTipExpand(
                          word.id,
                          useGameStore.getState().focusedOrderId,
                        );
                      }
                      setExpandedInfoId((prev) =>
                        prev === word.id ? null : word.id,
                      );
                    }}
                    aria-expanded={isInfoOpen}
                    className={`shrink-0 w-9 h-9 rounded-lg border flex items-center justify-center active:scale-90 transition-transform ${
                      isInfoOpen
                        ? 'bg-[#FFE08A] border-[#D49A3A] text-[#2C1D16]'
                        : 'bg-[#5E3B27] hover:bg-[#704730] border-[#8E654C] text-[#FFF8E7]'
                    }`}
                    aria-label={`Grammar and pronunciation tip for ${word.en}`}
                    title="Grammar & pronunciation tip"
                  >
                    <Info className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {isInfoOpen && (
                  <div className="border-t border-[#744D36] bg-[#311C11] px-3 py-2 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="block font-display font-bold text-xs text-[#FFE08A]">
                          {isInfinitive
                            ? `${word.it} · ${word.en}`
                            : word.uncountable
                              ? `${word.articleDef}${word.it} · uncountable (${word.articleIndef}${word.it})`
                              : word.id === 'occhiali'
                                ? `${word.articleDef}${word.pluralIt} · always plural`
                                : `${word.articleDef}${word.it} → ${word.articleDefPl}${word.pluralIt}`}
                        </span>
                        {detail && (
                          <span className="block text-[10px] font-bold text-[#D6C1A6]">
                            {detail.partOfSpeechIt} · [{detail.phoneticGuide}]
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          telemetry.onRegisterAudioPlay(
                            word.id,
                            true,
                            true,
                            useGameStore.getState().focusedOrderId,
                          );
                          soundEngine.playWordSolo(
                            word.id,
                            isInfinitive ? word.it : `${word.articleDef}${word.it}`,
                            true,
                          );
                        }}
                        className="shrink-0 rounded-full bg-[#543726] border border-[#8E654C] px-2 py-1 text-[10px] font-extrabold text-[#FFE08A] inline-flex items-center gap-1 active:scale-95"
                      >
                        <Volume2 className="w-3 h-3" aria-hidden="true" />
                        <span>0.72×</span>
                      </button>
                    </div>
                    {detail?.pronunciationTip && (
                      <p className="text-[11px] font-semibold text-[#F4E6D2] leading-snug">
                        {detail.pronunciationTip}
                      </p>
                    )}
                    {detail?.memoryHook && (
                      <p className="text-[10.5px] font-semibold text-[#D6C1A6] italic leading-snug">
                        Tip: {detail.memoryHook}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
        </div>
      </div>
    </section>
  );
});
