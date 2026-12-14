import { Award, Gift, Infinity as InfinityIcon, Map as MapIcon, Sparkles, Star, Store, Sun } from 'lucide-react';
import { getShiftByGlobalIndex } from '../../data/campaign';
import { PIAZZAS_BY_ID } from '../../data/piazzas';
import { STALL_UPGRADES } from '../../data/upgrades';
import { getShopAffordabilitySummary } from '../../engine/economy';
import { CATALOG_BY_ID } from '../../store/useGameStore';
import type { DaySummary, PlayerProfile } from '../../types/game';
import { QuickDrawSvg } from '../sketch/QuickDrawSvg';
import { ModalDialog } from './ModalDialog';

interface DaySummaryDialogProps {
  summary: DaySummary | null;
  profile?: PlayerProfile;
  onStartNextDay: () => void;
  onOpenBanco: () => void;
  onOpenMap: () => void;
}

export function DaySummaryDialog({
  summary,
  profile,
  onStartNextDay,
  onOpenBanco,
  onOpenMap,
}: DaySummaryDialogProps) {
  const shopSummary = profile ? getShopAffordabilitySummary(profile) : null;
  const uniqueWords = summary
    ? Array.from(new Map(summary.results.map((r) => [r.wordId, r])).values())
    : [];

  const unlockedPiazza = summary?.unlockedPiazzaId
    ? PIAZZAS_BY_ID[summary.unlockedPiazzaId]
    : undefined;
  const awardedSouvenir = summary?.awardedSouvenirId
    ? STALL_UPGRADES.find((u) => u.id === summary.awardedSouvenirId)
    : undefined;
  const nextShiftCfg =
    summary && !summary.isEndless && summary.shiftNumber < 160
      ? getShiftByGlobalIndex(summary.shiftNumber + 1)
      : undefined;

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
                <span>
                  {summary.isEndless
                    ? 'Open Market'
                    : summary.shiftFocus === 'finale'
                      ? `Chapter ${summary.chapterId} Finale`
                      : 'End of Shift'}
                </span>
              </div>
              <h1 id="day-summary-title" className="font-display font-bold text-2xl mt-0.5">
                {summary.isEndless
                  ? 'Open Market Shift Complete!'
                  : `Shift ${summary.shiftId} Complete!`}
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

          <div data-modal-scroll="" className="flex-1 min-h-0 p-4 space-y-3.5">
            {shopSummary &&
              (shopSummary.affordableCount > 0 ? (
                <button
                  type="button"
                  onClick={onOpenBanco}
                  className="w-full rounded-xl bg-[#FFF5D6] hover:bg-[#FFEBB3] border border-[#D49A3A] px-3 py-2 text-xs font-extrabold text-[#5C3824] flex items-center justify-between gap-2 transition-colors active:scale-[0.99]"
                >
                  <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                    <Store className="w-3.5 h-3.5 text-[#C45D3E] shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      {shopSummary.affordableCount}{' '}
                      {shopSummary.affordableCount === 1 ? 'item' : 'items'} ready to buy in Banco!
                    </span>
                  </span>
                  <span className="shrink-0 text-[#C45D3E]">Shop →</span>
                </button>
              ) : shopSummary.nextGoal && shopSummary.nextGoal.coinsNeeded <= 250 ? (
                <div className="rounded-xl bg-[#FFFDF7] border border-[#DECAB0] px-3 py-1.5 text-[11px] font-bold text-[#7A5B47] text-center">
                  {shopSummary.nextGoal.coinsNeeded} C away from{' '}
                  <strong className="text-[#3B2316]">{shopSummary.nextGoal.nameEn}</strong>
                </div>
              ) : null)}

            {/* Stat pills */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl bg-[#FFFDF7] border border-[#DECAB0] p-2.5">
                <p className="text-[11px] font-bold text-[#7A5B47]">Served</p>
                <p className="font-display font-bold text-xl text-[#2C1D16]">
                  {summary.shiftMode === 'timed'
                    ? summary.customersServed
                    : `${summary.customersServed}/${summary.totalCustomers}`}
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

            {(summary.harmonyCount > 0 || summary.coupleBonusCount > 0 || summary.shiftCompletionBonus > 0) && (
              <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10.5px] font-extrabold">
                <span className="rounded-full bg-[#FFE9AC] border border-[#D49A3A] text-[#5C3824] px-2.5 py-0.5">
                  ★ Bonus +{summary.shiftCompletionBonus} C
                </span>
                {summary.harmonyCount > 0 && (
                  <span className="rounded-full bg-[#F3FAEE] border border-[#528A48] text-[#2D5B26] px-2.5 py-0.5">
                    ✨ Speed Bonus ×{summary.harmonyCount}
                  </span>
                )}
                {summary.coupleBonusCount > 0 && (
                  <span className="rounded-full bg-[#FBE6EC] border border-[#C85A32] text-[#9A3E2B] px-2.5 py-0.5">
                    ❤ Pair Bonus ×{summary.coupleBonusCount}
                  </span>
                )}
              </div>
            )}

            {/* Chapter Finale Rewards Banner */}
            {(summary.awardedPostcardChapter || awardedSouvenir || unlockedPiazza || (summary.shiftFocus === 'finale' && summary.chapterId < 8) || summary.unlockedEndless) && (
              <div className="rounded-2xl bg-gradient-to-br from-[#FFF5D6] to-[#FDE8C8] border-2 border-[#D49A3A] p-3 space-y-2 shadow-xs">
                <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-[#9A5B14]">
                  <Gift className="w-4 h-4" aria-hidden="true" />
                  <span>Chapter Finale Rewards!</span>
                </div>
                {summary.awardedPostcardChapter && (
                  <p className="text-xs font-bold text-[#3B2316] flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-[#C45D3E] shrink-0" aria-hidden="true" />
                    <span>
                      Unlocked Chapter {summary.awardedPostcardChapter} Postcard in Journey!
                    </span>
                  </p>
                )}
                {awardedSouvenir && (
                  <p className="text-xs font-bold text-[#3B2316] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#B87A14] shrink-0" aria-hidden="true" />
                    <span>
                      Free Signature Souvenir: {awardedSouvenir.nameEn} (check Banco → Souvenirs)!
                    </span>
                  </p>
                )}
                {unlockedPiazza ? (
                  <p className="text-xs font-bold text-[#3B2316] flex items-center gap-1.5">
                    <MapIcon className="w-3.5 h-3.5 text-[#2E5B88] shrink-0" aria-hidden="true" />
                    <span>
                      Unlocked Chapter {summary.chapterId + 1} &amp;{' '}
                      {unlockedPiazza.nameIt} (now customizable in Banco)!
                    </span>
                  </p>
                ) : (
                  summary.shiftFocus === 'finale' &&
                  summary.chapterId < 8 && (
                    <p className="text-xs font-bold text-[#3B2316] flex items-center gap-1.5">
                      <MapIcon className="w-3.5 h-3.5 text-[#2E5B88] shrink-0" aria-hidden="true" />
                      <span>
                        Chapter {summary.chapterId + 1} is unlocked in Journey!
                      </span>
                    </p>
                  )
                )}
                {summary.unlockedEndless && (
                  <p className="text-xs font-bold text-[#3B2316] flex items-center gap-1.5">
                    <InfinityIcon className="w-3.5 h-3.5 text-[#C45D3E] shrink-0" aria-hidden="true" />
                    <span><strong>Open Market</strong> unlocked!</span>
                  </p>
                )}
              </div>
            )}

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
                  const isInf = word.kind === 'infinitive';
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
                          {isInf ? word.it : `${word.articleDef}${word.it}`}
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
              aria-label="Open Journey"
            >
              <MapIcon className="w-4 h-4" aria-hidden="true" />
              <span>Journey</span>
            </button>
            <button
              type="button"
              onClick={onOpenBanco}
              className="relative rounded-2xl bg-[#FFFDF7] border-2 border-[#D49A3A] text-[#5C3824] font-extrabold text-xs py-3 px-3 inline-flex items-center justify-center gap-1 active:scale-95 transition-transform"
              aria-label="Customize Banco Stall"
            >
              <Store className="w-4 h-4" aria-hidden="true" />
              <span>Banco</span>
              {shopSummary && shopSummary.affordableCount > 0 && (
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-[#E5A932] border border-[#3B2316]"
                />
              )}
            </button>
            <button
              type="button"
              onClick={!summary.isEndless && !nextShiftCfg ? onOpenMap : onStartNextDay}
              autoFocus
              className="flex-1 rounded-2xl bg-[#C45D3E] hover:bg-[#B24B2D] text-white font-display font-bold text-base py-3 px-3 active:scale-95 transition-transform"
            >
              {summary.isEndless
                ? 'Play Again →'
                : nextShiftCfg
                  ? `Shift ${nextShiftCfg.id} →`
                  : 'Journey →'}
            </button>
          </div>
        </div>
      )}
    </ModalDialog>
  );
}
