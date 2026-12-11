import {
  Award,
  BookOpen,
  Clock,
  Flame,
  Infinity as InfinityIcon,
  Lock,
  Play,
  Sparkles,
  Star,
} from 'lucide-react';
import { type ReactNode, useMemo, useState } from 'react';
import {
  ALL_SHIFTS,
  CHAPTERS,
  getChapterById,
  getChapterShifts,
  getShiftByGlobalIndex,
} from '../../data/campaign';
import { CAST_BY_ID } from '../../data/cast';
import { COMIC_BEATS_BY_ID } from '../../data/comics';
import { ECONOMY_CONFIG } from '../../data/economyConfig';
import {
  getEffectiveMaxUnlockedShift,
  getPiazzaForChapter,
  isPiazzaUnlockedForProfile,
  PIAZZAS,
} from '../../data/piazzas';
import { CATALOG } from '../../data/vocab';
import type { EndlessConfig, PlayerProfile } from '../../types/game';
import { AssetImage } from '../common/AssetImage';
import { CharacterPortrait } from '../customer/CharacterPortrait';
import { PostcardRecapModal } from '../overlays/PostcardRecapModal';

interface MapViewProps {
  profile: PlayerProfile;
  activeShiftNumber: number;
  endlessConfig: EndlessConfig;
  onStartShift: (shiftNumber: number) => void;
  onStartEndlessRun: (config: EndlessConfig) => void;
  onReplayComicBeat: (beatId: string) => void;
  updateBanner?: ReactNode;
}

export function MapView({
  profile,
  activeShiftNumber,
  endlessConfig: initialEndlessConfig,
  onStartShift,
  onStartEndlessRun,
  onReplayComicBeat,
  updateBanner,
}: MapViewProps) {
  const initialChapter = getShiftByGlobalIndex(
    Math.max(1, Math.min(160, activeShiftNumber || profile.highestUnlockedShift || 1)),
  ).chapterId;

  const [selectedTab, setSelectedTab] = useState<number | 'endless'>(initialChapter);
  const [postcardChapterId, setPostcardChapterId] = useState<number | null>(null);
  const [endlessDraft, setEndlessDraft] = useState<EndlessConfig>(initialEndlessConfig);

  const totalStars = Object.values(profile.shiftStars ?? {}).reduce(
    (sum, s) => sum + s,
    0,
  );
  const effectiveMaxUnlock = getEffectiveMaxUnlockedShift(profile);
  const isEndlessUnlocked =
    Boolean(profile.endlessUnlocked) || Boolean(profile.shiftStars?.[160]);

  const unlockedSet = useMemo(
    () => new Set(profile.unlockedWordIds ?? []),
    [profile.unlockedWordIds],
  );
  const remainingBonusWordsCount = useMemo(
    () => CATALOG.filter((w) => !unlockedSet.has(w.id)).length,
    [unlockedSet],
  );

  const activeChapter =
    typeof selectedTab === 'number' ? getChapterById(selectedTab) : undefined;
  const activeShifts = useMemo(
    () => (activeChapter ? getChapterShifts(activeChapter.id) : []),
    [activeChapter],
  );
  const activePiazza = activeChapter
    ? getPiazzaForChapter(activeChapter.id)
    : undefined;
  const activeGuest = activeChapter?.guestCharacterId
    ? CAST_BY_ID[activeChapter.guestCharacterId]
    : CAST_BY_ID['nonna-rosa'];

  const chapterStars = activeShifts.reduce(
    (acc, s) => acc + (profile.shiftStars?.[s.globalIndex] ?? 0),
    0,
  );
  const hasPostcard =
    activeChapter !== undefined &&
    (profile.unlockedPostcards.includes(activeChapter.id) ||
      Boolean(profile.shiftStars?.[activeChapter.endGlobalIndex]));

  const enabledTwistCount = Object.values(endlessDraft.twists).filter(Boolean).length;
  const endlessMultiplier = (
    1 +
    enabledTwistCount * ECONOMY_CONFIG.twistBonuses.endlessTwistMultiplierStep
  ).toFixed(2);

  return (
    <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden bg-[#FBF2E1]/92">
      {/* Header banner */}
      <div className="shrink-0 px-4 pt-2.5 pb-2 border-b-2 border-[#DECAB0] bg-[#FFF8E7] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="font-display font-bold text-xl text-[#3B2316] leading-tight">
              Journey
            </h1>
            <p className="text-xs font-semibold text-[#7A5B47]">
              8 Chapters · {ALL_SHIFTS.length} Shifts · {effectiveMaxUnlock}/160 unlocked
            </p>
          </div>
          <div className="inline-flex items-center gap-1 rounded-full bg-[#FFE9AC] border-2 border-[#3B2316] px-2.5 py-1 text-xs font-black text-[#3B2316] shrink-0">
            <Star className="w-3.5 h-3.5 fill-[#D49A3A] text-[#3B2316]" aria-hidden="true" />
            <span>
              {totalStars}/{ALL_SHIFTS.length * 3}
            </span>
          </div>
        </div>

        {/* Horizontal 8-Chapter + Open Market Strip */}
        <div className="chip-scroller pb-0.5" role="tablist" aria-label="Chapters and Open Market">
          {CHAPTERS.map((ch) => {
            const chUnlocked = effectiveMaxUnlock >= ch.startGlobalIndex;
            const selected = selectedTab === ch.id;
            const chCleared = Boolean(profile.shiftStars?.[ch.endGlobalIndex]);
            return (
              <button
                key={ch.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setSelectedTab(ch.id)}
                className={`rounded-xl border-2 px-2.5 py-1 text-xs font-extrabold inline-flex items-center gap-1 transition-transform active:scale-95 ${
                  selected
                    ? 'bg-[#3B2316] text-[#FFF8E7] border-[#3B2316]'
                    : chUnlocked
                      ? 'bg-[#FFFDF5] text-[#3B2316] border-[#CBB69D]'
                      : 'bg-[#EFE4D2] text-[#8C7460] border-[#D7C6B0]'
                }`}
              >
                {!chUnlocked && <Lock className="w-3 h-3" aria-hidden="true" />}
                {chCleared && (
                  <Star
                    className={`w-3 h-3 ${
                      selected ? 'fill-[#FFE08A] text-[#FFE08A]' : 'fill-[#E5A932] text-[#3B2316]'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span>Ch.{ch.id}</span>
              </button>
            );
          })}

          <button
            type="button"
            role="tab"
            aria-selected={selectedTab === 'endless'}
            onClick={() => setSelectedTab('endless')}
            className={`rounded-xl border-2 px-2.5 py-1 text-xs font-extrabold inline-flex items-center gap-1 transition-transform active:scale-95 ${
              selectedTab === 'endless'
                ? 'bg-[#C45D3E] text-white border-[#3B2316]'
                : isEndlessUnlocked
                  ? 'bg-[#FFF5D6] text-[#3B2316] border-[#D49A3A]'
                  : 'bg-[#EFE4D2] text-[#8C7460] border-[#D7C6B0]'
            }`}
          >
            {!isEndlessUnlocked && <Lock className="w-3 h-3" aria-hidden="true" />}
            <InfinityIcon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Open Market</span>
          </button>
        </div>
      </div>

      {updateBanner && <div className="shrink-0 px-4 pt-3">{updateBanner}</div>}

      {/* BODY: Chapter View OR Open Market */}
      {selectedTab === 'endless' ? (
        <div data-modal-scroll="" className="flex-1 min-h-0 px-4 pt-4 pb-6 space-y-3.5">
          <div className="rounded-2xl border-2 border-[#3B2316] bg-gradient-to-br from-[#23395B] to-[#365B88] text-[#FFF8E7] p-4 shadow-md">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-[#FFE08A]">
                  <InfinityIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  Post-Campaign Arena
                </span>
                <h2 className="font-display font-bold text-xl leading-tight">
                  Open Market
                </h2>
              </div>
              <span className="rounded-full bg-[#FFE08A] text-[#3B2316] px-2.5 py-0.5 text-xs font-black">
                {endlessMultiplier}× Coins
              </span>
            </div>
            <p className="text-xs text-[#DCEAF7] mt-1 leading-relaxed">
              Drill spaced-repetition mastery at any unlocked Location and drip-unlock{' '}
              {remainingBonusWordsCount > 0
                ? `${remainingBonusWordsCount} remaining bonus catalog words (2–3 per run).`
                : 'the entire vocabulary catalog!'}
            </p>
            <div className="mt-2.5 flex items-center gap-2 text-[10.5px] font-bold text-[#FFE08A]">
              <span>Runs: {profile.endlessRunsCompleted}</span>
              <span>·</span>
              <span>Best Served: {profile.endlessBestServed}</span>
            </div>
          </div>

          {!isEndlessUnlocked ? (
            <div className="rounded-2xl border-2 border-dashed border-[#CBB69D] bg-[#FFFDF7] p-4 text-center space-y-2">
              <Lock className="w-7 h-7 text-[#9C826C] mx-auto" aria-hidden="true" />
              <p className="font-display font-bold text-base text-[#3B2316]">
                Complete Chapter 8 (Shift 8.24) to Unlock
              </p>
              <p className="text-xs font-semibold text-[#7A5B47]">
                Earn the Golden Piazza Key at La Notte Bianca to unlock Open Market across all Locations!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Location Backdrop Picker */}
              <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#DECAB0] p-3 space-y-2">
                <span className="block text-[10.5px] font-extrabold uppercase tracking-wider text-[#7A5B47]">
                  Choose Location
                </span>
                <div className="chip-scroller pb-0.5">
                  {PIAZZAS.filter((p) => isPiazzaUnlockedForProfile(p.id, profile)).map((p) => {
                    const active = endlessDraft.piazzaId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setEndlessDraft((d) => ({ ...d, piazzaId: p.id }))}
                        className={`rounded-xl border-2 px-2.5 py-1.5 text-xs font-extrabold whitespace-nowrap ${
                          active
                            ? 'bg-[#3B2316] text-[#FFF8E7] border-[#3B2316]'
                            : 'bg-[#FAF3E3] text-[#3B2316] border-[#CBB69D]'
                        }`}
                      >
                        {p.nameIt}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Shift Mode Toggle */}
              <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#DECAB0] p-3 space-y-2">
                <span className="block text-[10.5px] font-extrabold uppercase tracking-wider text-[#7A5B47]">
                  Shift Format
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setEndlessDraft((d) => ({ ...d, mode: 'customers' }))}
                    className={`rounded-xl border-2 p-2 text-left ${
                      endlessDraft.mode === 'customers'
                        ? 'bg-[#FFF5D6] border-[#C45D3E]'
                        : 'bg-[#FAF3E3] border-[#DECAB0]'
                    }`}
                  >
                    <p className="font-display font-bold text-xs text-[#3B2316]">
                      14 Customers
                    </p>
                    <p className="text-[10px] font-semibold text-[#7A5B47]">
                      Relaxed untimed practice
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEndlessDraft((d) => ({ ...d, mode: 'timed' }))}
                    className={`rounded-xl border-2 p-2 text-left ${
                      endlessDraft.mode === 'timed'
                        ? 'bg-[#FFF5D6] border-[#C45D3E]'
                        : 'bg-[#FAF3E3] border-[#DECAB0]'
                    }`}
                  >
                    <p className="font-display font-bold text-xs text-[#3B2316]">
                      2.5m Rush Hour
                    </p>
                    <p className="text-[10px] font-semibold text-[#7A5B47]">
                      Timed sprint + bonus coins
                    </p>
                  </button>
                </div>
              </div>

              {/* Rotating Chapter Twists */}
              <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#DECAB0] p-3 space-y-2">
                <span className="block text-[10.5px] font-extrabold uppercase tracking-wider text-[#7A5B47]">
                  Active Twists (+0.25× coins each)
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['rainSmudged', 'Rain-Smudged'],
                      ['ferryHorn', 'Ferry Horn 2×'],
                      ['pairedCouples', 'Paired Orders'],
                      ['audioVips', 'Audio VIPs'],
                    ] as const
                  ).map(([key, label]) => {
                    const on = endlessDraft.twists[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          setEndlessDraft((d) => ({
                            ...d,
                            twists: { ...d.twists, [key]: !on },
                          }))
                        }
                        aria-pressed={on}
                        className={`rounded-xl border-2 px-2.5 py-2 text-xs font-extrabold text-left transition-colors ${
                          on
                            ? 'bg-[#FFE9AC] border-[#3B2316] text-[#3B2316]'
                            : 'bg-[#FAF3E3] border-[#DECAB0] text-[#7A5B47]'
                        }`}
                      >
                        {on ? '✓ ' : ''}
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onStartEndlessRun(endlessDraft)}
                className="w-full rounded-2xl bg-[#C45D3E] hover:bg-[#B24B2D] border-2 border-[#3B2316] text-white font-display font-bold text-base py-3 px-4 shadow-[0_3px_0_#3B2316] inline-flex items-center justify-center gap-2 active:translate-y-0.5 transition-all"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Start Open Market Shift →</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        /* CHAPTER SHIFT PATH */
        activeChapter &&
        activePiazza && (
          <div data-modal-scroll="" className="flex-1 min-h-0 px-4 pt-3 pb-6 space-y-3">
            {/* Chapter Hero + Clickable Postcard */}
            <div className="rounded-2xl border-2 border-[#3B2316] bg-[#FFFDF7] p-3 shadow-sm flex items-center gap-3">
              <div className="w-14 h-14 rounded-xl bg-[#FAF3E3] border border-[#DECAB0] overflow-hidden shrink-0 flex items-end justify-center">
                <CharacterPortrait
                  characterId={activeGuest.id}
                  appearance={activeGuest.fallbackAppearance}
                  mood="happy"
                  size="compact"
                />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-black uppercase tracking-wider text-[#C45D3E]">
                  Chapter {activeChapter.id} · {activePiazza.nameIt}
                </p>
                <h2 className="font-display font-bold text-base text-[#3B2316] truncate">
                  {activeChapter.nameEn}
                </h2>
                <p className="text-[11px] font-semibold text-[#7A5B47] truncate">
                  {chapterStars}/{activeShifts.length * 3}★
                </p>
              </div>

              {/* Clickable Chapter Postcard */}
              <button
                type="button"
                disabled={!hasPostcard}
                onClick={() => setPostcardChapterId(activeChapter.id)}
                className={`shrink-0 w-16 h-12 rounded-xl border-2 overflow-hidden relative flex items-center justify-center transition-transform ${
                  hasPostcard
                    ? 'border-[#3B2316] shadow-xs active:scale-95 bg-[#FAF3E3]'
                    : 'border-dashed border-[#CBB69D] bg-[#EFE4D2] opacity-70'
                }`}
                aria-label={
                  hasPostcard
                    ? `Open Chapter ${activeChapter.id} Postcard and story recap`
                    : `Chapter ${activeChapter.id} Postcard locked until Shift ${activeChapter.id}.${activeChapter.shiftCount}`
                }
              >
                {hasPostcard ? (
                  <AssetImage
                    src={activePiazza.postcardAssetPath}
                    alt={`Ch.${activeChapter.id} Postcard`}
                    className="w-full h-full object-cover"
                    fallback={<Award className="w-5 h-5 text-[#C45D3E]" aria-hidden="true" />}
                  />
                ) : (
                  <Lock className="w-4 h-4 text-[#8C7460]" aria-hidden="true" />
                )}
              </button>
            </div>

            {/* Winding Shift Nodes */}
            <div className="space-y-2.5">
              {activeShifts.map((shift, idx) => {
                const unlocked = shift.globalIndex <= effectiveMaxUnlock;
                const stars: number = profile.shiftStars?.[shift.globalIndex] ?? 0;
                const isCurrent = shift.globalIndex === activeShiftNumber;
                const isFrontier = shift.globalIndex === effectiveMaxUnlock && stars === 0;
                const indentClass =
                  idx % 3 === 1 ? 'ml-3' : idx % 3 === 2 ? 'mr-3' : '';

                const newCountText =
                  shift.newNounQuota +
                    shift.newAdjectives.length +
                    shift.newQuantities.length +
                    shift.newInfinitives.length >
                  0
                    ? `+${shift.newNounQuota + shift.newAdjectives.length + shift.newQuantities.length + shift.newInfinitives.length} new`
                    : null;

                const beat = shift.comicBeatId
                  ? COMIC_BEATS_BY_ID[shift.comicBeatId]
                  : undefined;
                const canWatchStory = Boolean(
                  beat &&
                    unlocked &&
                    (beat.kind !== 'finale' ||
                      stars > 0 ||
                      profile.seenComicBeatIds.includes(beat.id)),
                );
                const hasSeenStory = Boolean(
                  beat && profile.seenComicBeatIds.includes(beat.id),
                );

                return (
                  <div
                    key={shift.globalIndex}
                    className={`relative ${indentClass} ${
                      canWatchStory ? 'flex items-stretch gap-1.5' : ''
                    }`}
                  >
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onStartShift(shift.globalIndex)}
                      className={`${
                        canWatchStory ? 'flex-1 min-w-0' : 'w-full'
                      } text-left rounded-2xl border-2 p-2.5 flex items-center justify-between gap-2.5 transition-transform active:scale-[0.98] ${
                        !unlocked
                          ? 'bg-[#EFE4D2]/80 border-[#CBB69D] opacity-75'
                          : isCurrent || isFrontier
                            ? 'bg-[#FFFDF5] border-[#C45D3E] shadow-md ring-2 ring-[#FFE08A]'
                            : 'bg-[#FFFDF5] border-[#3B2316]/75 shadow-sm'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-10 h-10 rounded-full border-2 flex items-center justify-center font-display font-bold text-xs shrink-0 ${
                            !unlocked
                              ? 'bg-[#DFD2BE] border-[#A7937E] text-[#7A5B47]'
                              : shift.isFinale
                                ? 'bg-[#E2A83E] border-[#3B2316] text-[#3B2316]'
                                : stars > 0
                                  ? 'bg-[#FFE08A] border-[#3B2316] text-[#3B2316]'
                                  : 'bg-[#C45D3E] border-[#3B2316] text-white'
                          }`}
                        >
                          {unlocked ? (
                            shift.id
                          ) : (
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </span>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1 flex-wrap">
                            <span className="font-display font-bold text-sm text-[#3B2316] truncate">
                              {shift.title}
                            </span>

                            {shift.focus === 'ora_di_punta' && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#C45D3E]/15 text-[#B24B2D] px-1.5 py-0 text-[9.5px] font-extrabold">
                                <Flame className="w-2.5 h-2.5" aria-hidden="true" />
                                {shift.mode === 'timed'
                                  ? `${shift.durationSeconds / 60}m`
                                  : `Wave ${shift.customerCount}`}
                              </span>
                            )}

                            {shift.focus === 'ripasso_veloce' && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#2E5B88]/15 text-[#2E5B88] px-1.5 py-0 text-[9.5px] font-extrabold">
                                <Clock className="w-2.5 h-2.5" aria-hidden="true" />
                                2:00
                              </span>
                            )}

                            {shift.focus === 'ripasso' && (
                              <span className="rounded-full bg-[#EBF5E6] text-[#3E5C2F] px-1.5 py-0 text-[9.5px] font-extrabold">
                                Review
                              </span>
                            )}

                            {shift.isFinale && (
                              <span className="inline-flex items-center gap-0.5 rounded-full bg-[#FFE9AC] text-[#7A4B0E] px-1.5 py-0 text-[9.5px] font-black">
                                <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                                Finale
                              </span>
                            )}

                            {newCountText && (
                              <span className="rounded-full bg-[#EFE1C6] text-[#5C3824] px-1.5 py-0 text-[9.5px] font-extrabold">
                                {newCountText}
                              </span>
                            )}

                            {shift.comicBeatId && !canWatchStory && (
                              <span
                                className="inline-flex items-center rounded-full bg-[#FBE6EC] text-[#9A3E2B] px-1.5 py-0 text-[9.5px] font-extrabold"
                                title="Story beat"
                              >
                                <BookOpen className="w-2.5 h-2.5" aria-hidden="true" />
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-semibold text-[#7A5B47] truncate mt-0.5">
                            {shift.subtitle}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <div className="flex items-center gap-0.5" aria-label={`${stars} of 3 stars`}>
                          {[1, 2, 3].map((n) => (
                            <Star
                              key={n}
                              className={`w-3.5 h-3.5 ${
                                n <= stars
                                  ? 'fill-[#E5A932] text-[#3B2316]'
                                  : 'text-[#CDBB9F]'
                              }`}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        {unlocked && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#C45D3E]">
                            <Play className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                            Play
                          </span>
                        )}
                      </div>
                    </button>

                    {canWatchStory && beat && (
                      <button
                        type="button"
                        onClick={() => onReplayComicBeat(beat.id)}
                        className="relative w-12 shrink-0 rounded-2xl border-2 border-[#3B2316] bg-[#FFF5DF] hover:bg-[#FFE9B8] flex flex-col items-center justify-center gap-0.5 shadow-sm active:scale-95 transition-transform"
                        aria-label={`Watch story vignette: ${beat.titleEn}`}
                        title={`Story: ${beat.titleEn}`}
                      >
                        {!hasSeenStory && (
                          <span
                            aria-hidden="true"
                            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#E2A83E] border border-[#3B2316]"
                          />
                        )}
                        <BookOpen className="w-4 h-4 text-[#C45D3E]" aria-hidden="true" />
                        <span className="text-[9px] font-black uppercase tracking-tight text-[#3B2316]">
                          Story
                        </span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )
      )}

      <PostcardRecapModal
        chapterId={postcardChapterId}
        onClose={() => setPostcardChapterId(null)}
        onReplayComic={(beatId) => {
          setPostcardChapterId(null);
          onReplayComicBeat(beatId);
        }}
      />
    </div>
  );
}
