import { Flame, Lock, Play, Star } from 'lucide-react';
import type { ReactNode } from 'react';
import { MAP_SHIFTS } from '../../data/shifts';
import type { PlayerProfile } from '../../types/game';

interface MapViewProps {
  profile: PlayerProfile;
  activeShiftNumber: number;
  onStartShift: (shiftNumber: number) => void;
  updateBanner?: ReactNode;
}

const STAGE_LABEL: Record<1 | 2 | 3, string> = {
  1: 'Nouns',
  2: 'Plurals 2–4',
  3: 'Adjectives',
};

export function MapView({
  profile,
  activeShiftNumber,
  onStartShift,
  updateBanner,
}: MapViewProps) {
  const totalStars = Object.values(profile.shiftStars ?? {}).reduce(
    (sum, s) => sum + s,
    0,
  );
  const maxUnlock = Math.max(profile.highestUnlockedShift ?? 1, profile.dayNumber, 1);

  return (
    <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden bg-[#FBF2E1]/92">
      {/* Header banner */}
      <div className="shrink-0 px-4 py-3 border-b-2 border-[#DECAB0] bg-[#FFF8E7] flex items-center justify-between">
        <div>
          <h1 className="font-display font-bold text-xl text-[#3B2316] leading-tight">
            Piazza Level Map
          </h1>
          <p className="text-xs font-semibold text-[#7A5B47]">
            Tap any unlocked market shift to play
          </p>
        </div>
        <div className="inline-flex items-center gap-1 rounded-full bg-[#FFE9AC] border-2 border-[#3B2316] px-2.5 py-1 text-xs font-black text-[#3B2316] shrink-0">
          <Star className="w-3.5 h-3.5 fill-[#D49A3A] text-[#3B2316]" aria-hidden="true" />
          <span>
            {totalStars}/{MAP_SHIFTS.length * 3}
          </span>
        </div>
      </div>

      {updateBanner && (
        <div className="shrink-0 px-4 pt-3">{updateBanner}</div>
      )}

      {/* Winding Italian village path */}
      <div data-modal-scroll="" className="flex-1 min-h-0 px-4 pt-4 pb-6 space-y-3">
        {MAP_SHIFTS.map((shift, idx) => {
          const unlocked = shift.shiftNumber <= maxUnlock;
          const stars: number = profile.shiftStars?.[shift.shiftNumber] ?? 0;
          const isCurrent = shift.shiftNumber === activeShiftNumber;
          const isFrontier = shift.shiftNumber === maxUnlock && stars === 0;
          const indentClass =
            idx % 3 === 1 ? 'ml-4' : idx % 3 === 2 ? 'mr-4' : '';

          return (
            <div key={shift.shiftNumber} className={`relative ${indentClass}`}>
              <button
                type="button"
                disabled={!unlocked}
                onClick={() => onStartShift(shift.shiftNumber)}
                className={`w-full text-left rounded-2xl border-2 p-3 flex items-center justify-between gap-3 transition-transform active:scale-[0.98] ${
                  !unlocked
                    ? 'bg-[#EFE4D2]/80 border-[#CBB69D] opacity-75'
                    : isCurrent || isFrontier
                      ? 'bg-[#FFFDF5] border-[#C45D3E] shadow-md ring-2 ring-[#FFE08A]'
                      : 'bg-[#FFFDF5] border-[#3B2316]/75 shadow-sm'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-11 h-11 rounded-full border-2 flex items-center justify-center font-display font-bold text-base shrink-0 ${
                      !unlocked
                        ? 'bg-[#DFD2BE] border-[#A7937E] text-[#7A5B47]'
                        : stars > 0
                          ? 'bg-[#FFE08A] border-[#3B2316] text-[#3B2316]'
                          : 'bg-[#C45D3E] border-[#3B2316] text-white'
                    }`}
                  >
                    {unlocked ? shift.shiftNumber : <Lock className="w-4 h-4" aria-hidden="true" />}
                  </span>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-display font-bold text-sm text-[#3B2316] truncate">
                        {shift.title}
                      </span>
                      {shift.rushFromResolved <= 2 && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-[#C45D3E]/15 text-[#B24B2D] px-1.5 py-0.5 text-[10px] font-extrabold">
                          <Flame className="w-2.5 h-2.5" aria-hidden="true" />
                          Rush
                        </span>
                      )}
                      <span className="rounded-full bg-[#EFE1C6] text-[#5C3824] px-1.5 py-0.5 text-[10px] font-extrabold">
                        {STAGE_LABEL[shift.stage]}
                      </span>
                    </div>
                    <p className="text-[11.5px] font-semibold text-[#7A5B47] truncate mt-0.5">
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
                    <span className="inline-flex items-center gap-0.5 text-[10.5px] font-extrabold text-[#C45D3E]">
                      <Play className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                      Play
                    </span>
                  )}
                </div>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
