import { Map as MapIcon, Star, Store, Sun } from 'lucide-react';
import { CATALOG_BY_ID } from '../../store/useGameStore';
import type { DaySummary } from '../../types/game';
import { QuickDrawSvg } from '../sketch/QuickDrawSvg';
import { ModalDialog } from './ModalDialog';

interface DaySummaryDialogProps {
  summary: DaySummary | null;
  onStartNextDay: () => void;
  onOpenBanco: () => void;
  onOpenMap: () => void;
}

export function DaySummaryDialog({
  summary,
  onStartNextDay,
  onOpenBanco,
  onOpenMap,
}: DaySummaryDialogProps) {
  const uniqueWords = summary
    ? Array.from(
        new Map(summary.results.map((r) => [r.wordId, r])).values(),
      )
    : [];

  return (
    <ModalDialog
      open={Boolean(summary)}
      onClose={onStartNextDay}
      labelledBy="day-summary-title"
      closedByAny={false}
    >
      {summary && (
        <div className="flex flex-col max-h-[84dvh] bg-[#FFF8EE]">
          <div className="shrink-0 bg-gradient-to-r from-[#C45D3E] to-[#DF8B49] px-5 py-4 text-white flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-white/90">
                <Sun className="w-4 h-4" aria-hidden="true" />
                <span>End of Shift</span>
              </div>
              <h1 id="day-summary-title" className="font-display font-bold text-2xl mt-0.5">
                Shift {summary.shiftNumber} Complete!
              </h1>
            </div>
            <div className="flex items-center gap-0.5" aria-label={`${summary.starsEarned} of 3 stars`}>
              {[1, 2, 3].map((n) => (
                <Star
                  key={n}
                  className={`w-6 h-6 ${
                    n <= summary.starsEarned
                      ? 'fill-[#FFE08A] text-[#3B2316]'
                      : 'text-white/40'
                  }`}
                  aria-hidden="true"
                />
              ))}
            </div>
          </div>

          <div data-modal-scroll="" className="flex-1 min-h-0 p-4 space-y-4">
            {/* Stat pills */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl bg-[#FFFDF7] border border-[#DECAB0] p-2.5">
                <p className="text-[11px] font-bold text-[#7A5B47]">Served</p>
                <p className="font-display font-bold text-xl text-[#2C1D16]">
                  {summary.customersServed}/{summary.totalCustomers}
                </p>
              </div>
              <div className="rounded-2xl bg-[#FFFDF7] border border-[#DECAB0] p-2.5">
                <p className="text-[11px] font-bold text-[#7A5B47]">Earned</p>
                <p className="font-display font-bold text-xl text-[#B87A14]">
                  +{summary.coinsEarned}
                </p>
              </div>
              <div className="rounded-2xl bg-[#FFFDF7] border border-[#DECAB0] p-2.5">
                <p className="text-[11px] font-bold text-[#7A5B47]">Best Combo</p>
                <p className="font-display font-bold text-xl text-[#C45D3E]">
                  ×{summary.bestComboToday}
                </p>
              </div>
            </div>

            {summary.walkedOffCount > 0 && (
              <p className="text-xs font-semibold text-[#7A5B47] bg-[#FFF3EB] border border-[#EBC7B8] rounded-xl px-3 py-2 text-center">
                {summary.walkedOffCount} {summary.walkedOffCount === 1 ? 'customer' : 'customers'} left early (“Pazienza, torno dopo!”) — they’ll swing by again!
              </p>
            )}

            {/* Today's words */}
            <div>
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#7A5B47] mb-2">
                Words Practiced Today
              </h2>
              <div className="grid grid-cols-2 gap-2">
                {uniqueWords.map((res) => {
                  const word = CATALOG_BY_ID[res.wordId];
                  if (!word) return null;
                  return (
                    <div
                      key={res.wordId}
                      className="flex items-center gap-2 rounded-xl bg-[#FFFDF7] border border-[#DECAB0] p-2"
                    >
                      <div className="w-9 h-9 shrink-0">
                        <QuickDrawSvg wordId={word.id} variantIndex={0} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-display font-bold text-xs text-[#2C1D16] truncate">
                          {word.articleDef}
                          {word.it}
                        </p>
                        <p className="text-[11px] text-[#7A5B47] truncate">
                          {word.en} · Lv {res.newLevel}
                          {res.leveledUp ? ' ↑' : ''}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="shrink-0 p-4 pt-2 border-t border-[#E8D5BC] flex items-center gap-2 bg-[#FFF8EE]">
            <button
              type="button"
              onClick={onOpenMap}
              className="rounded-2xl bg-[#FFFDF7] border-2 border-[#3B2316]/40 text-[#5C3824] font-extrabold text-xs py-3 px-2.5 inline-flex items-center justify-center gap-1 active:scale-95 transition-transform"
              aria-label="Open Level Map"
            >
              <MapIcon className="w-4 h-4" aria-hidden="true" />
              <span>Map</span>
            </button>
            <button
              type="button"
              onClick={onOpenBanco}
              className="rounded-2xl bg-[#FFFDF7] border-2 border-[#D49A3A] text-[#5C3824] font-extrabold text-xs py-3 px-3 inline-flex items-center justify-center gap-1 active:scale-95 transition-transform"
              aria-label="Customize Banco Stall"
            >
              <Store className="w-4 h-4" aria-hidden="true" />
              <span>Banco</span>
            </button>
            <button
              type="button"
              onClick={onStartNextDay}
              autoFocus
              className="flex-1 rounded-2xl bg-[#C45D3E] hover:bg-[#B24B2D] text-white font-display font-bold text-base py-3 px-3 active:scale-95 transition-transform"
            >
              Shift {summary.shiftNumber + 1} →
            </button>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
