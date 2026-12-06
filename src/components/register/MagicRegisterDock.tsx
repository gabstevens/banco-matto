import { Sparkles, X, CornerDownLeft } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { soundEngine } from '../../engine/audio';
import {
  getSuggestions,
  parseQuantityAndQuery,
  resolveExactOrBest,
} from '../../engine/matcher';
import { CATALOG } from '../../store/useGameStore';
import type { OrderQuantity } from '../../types/game';
import { AdjectiveBadge } from '../sketch/AdjectiveBadge';

interface MagicRegisterDockProps {
  open: boolean;
  isKeyboardOpen: boolean;
  skirtBg?: string;
  onOpenChange: (open: boolean) => void;
  onConjure: (wordId: string, quantity?: OrderQuantity, adjectiveId?: string) => void;
}

export function MagicRegisterDock({
  open,
  isKeyboardOpen,
  skirtBg = '#5E3A24',
  onOpenChange,
  onConjure,
}: MagicRegisterDockProps) {
  const [query, setQuery] = useState('');
  const [nudge, setNudge] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const parsed = useMemo(() => parseQuantityAndQuery(query), [query]);

  const suggestions = useMemo(
    () => getSuggestions(query, CATALOG, 6),
    [query],
  );

  useEffect(() => {
    if (!open) {
      setQuery('');
      setNudge(false);
    }
  }, [open]);

  const handleOpenClick = () => {
    soundEngine.playPickup();
    flushSync(() => onOpenChange(true));
    inputRef.current?.focus({ preventScroll: true });
  };

  const handleConfirm = (wordId: string) => {
    const chosenQty = parsed.quantity;
    const chosenAdj = parsed.adjectiveId;
    setQuery('');
    setNudge(false);
    inputRef.current?.blur();
    onConjure(wordId, chosenQty, chosenAdj);
  };

  const handleClose = () => {
    inputRef.current?.blur();
    onOpenChange(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const match = resolveExactOrBest(query, CATALOG);
    if (match) {
      handleConfirm(match.wordId);
    } else {
      soundEngine.playWrong();
      setNudge(true);
      setTimeout(() => setNudge(false), 380);
    }
  };

  if (!open) {
    return (
      <div
        className="shrink-0 px-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-0.5 z-20"
        style={{ backgroundColor: skirtBg }}
      >
        <button
          type="button"
          onClick={handleOpenClick}
          className="w-full flex items-center justify-between gap-3 rounded-2xl bg-[#3B2316] hover:bg-[#4B2E1F] text-[#FFF8E7] px-3.5 py-2.5 shadow-lg border-2 border-[#D49A3A] active:scale-[0.99] transition-transform"
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-[#D49A3A] text-[#2C1D16] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="text-left min-w-0">
              <span className="block font-display font-bold text-sm leading-tight">
                Magic Register
              </span>
              <span className="block text-[11px] text-[#E9D5B5] truncate">
                Not on the counter? Type English (e.g. red apple, 3 strawberries)…
              </span>
            </span>
          </span>
          <span className="shrink-0 rounded-full bg-[#D49A3A]/20 border border-[#D49A3A]/50 px-2.5 py-1 text-[11px] font-extrabold text-[#FFE08A]">
            Type
          </span>
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label="Magic Register English Conjurer"
      className={`shrink-0 z-30 bg-[#3B2316] text-[#FFF8EE] border-t-2 border-[#D49A3A] px-3 pt-2 shadow-2xl ${
        isKeyboardOpen ? 'pb-2' : 'pb-[max(0.65rem,env(safe-area-inset-bottom))]'
      }`}
    >
      {/* Top row: text-only suggestion chips (shows ×N when quantity prefix typed) */}
      <div className="min-h-[36px] mb-2 flex items-center gap-2">
        <div className="flex-1 min-w-0">
          {suggestions.length > 0 ? (
            <div
              className="chip-scroller w-full"
              role="region"
              aria-label="Matching English words"
            >
              {suggestions.map((sug, idx) => (
                <button
                  key={sug.wordId}
                  type="button"
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => handleConfirm(sug.wordId)}
                  className={`inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-extrabold whitespace-nowrap transition-transform active:scale-95 ${
                    idx === 0
                      ? 'bg-[#FFE08A] text-[#2C1D16] border border-[#D49A3A]'
                      : 'bg-[#543726] text-[#FFF8EE] border border-[#855C45]'
                  }`}
                >
                  {parsed.quantity > 1 && (
                    <span className="font-black mr-1">{parsed.quantity}×</span>
                  )}
                  {parsed.adjectiveId && (
                    <span className="inline-flex items-center gap-1 mr-1">
                      <AdjectiveBadge adjectiveId={parsed.adjectiveId} size="xs" />
                      <span>{parsed.matchedAdjLabel}</span>
                    </span>
                  )}
                  <span>{sug.matchedTerm}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-[11px] font-semibold text-[#D6C1A6] truncate px-1">
              {parsed.term.length < 2
                ? parsed.hasExplicitQty && parsed.matchedAdjLabel
                  ? `Keep typing English noun (×${parsed.quantity} ${parsed.matchedAdjLabel})…`
                  : parsed.matchedAdjLabel
                    ? `Keep typing English noun (${parsed.matchedAdjLabel})…`
                    : parsed.hasExplicitQty
                      ? `Keep typing English word (×${parsed.quantity})…`
                      : 'Type English (e.g. umbrella, 3 strawberries, red apple)…'
                : 'No matching English word yet!'}
            </p>
          )}
        </div>
      </div>

      {/* Input row */}
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <button
          type="button"
          onPointerDown={(e) => e.preventDefault()}
          onClick={handleClose}
          className="shrink-0 w-10 h-10 rounded-xl bg-[#543726] text-[#E9D5B5] flex items-center justify-center active:scale-95 transition-transform"
          aria-label="Close Magic Register"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            soundEngine.playTypeTick();
            setQuery(e.target.value);
          }}
          placeholder="e.g. umbrella, 3 strawberries, red apple"
          enterKeyHint="go"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Type an English word to conjure onto the counter"
          className={`flex-1 min-w-0 h-10 rounded-xl bg-[#FFFDF7] text-[#2C1D16] placeholder-[#9D8574] px-3 text-base font-bold border-2 transition-transform ${
            nudge ? 'border-[#E06A4B] -translate-x-1' : 'border-[#D49A3A]'
          }`}
        />

        <button
          type="submit"
          onPointerDown={(e) => e.preventDefault()}
          disabled={suggestions.length === 0}
          className="shrink-0 h-10 px-3.5 rounded-xl bg-[#C45D3E] disabled:bg-[#5E473C] disabled:text-[#A99282] text-white font-extrabold text-xs inline-flex items-center gap-1 active:scale-95 transition-transform"
          aria-label="Conjure top English match"
        >
          <span>Conjure</span>
          <CornerDownLeft className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
