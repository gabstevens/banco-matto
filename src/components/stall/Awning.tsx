import { Clock, Pause, Settings, Volume2, VolumeX } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useEffect } from 'react';
import type { AppView, HubView } from '../../store/useGameStore';
import type { ShiftMode } from '../../types/game';

interface AwningProps {
  equippedAwning: string;
  isPlayingShift: boolean;
  shiftNumber: number;
  shiftId?: string;
  shiftMode?: ShiftMode;
  shiftTimeRemainingMs?: number;
  isEndlessRun?: boolean;
  coins: number;
  combo: number;
  customerStep: number;
  totalCustomers: number;
  isRush: boolean;
  rushLabel?: string;
  compact?: boolean;
  activeView: AppView;
  hasUpdateAvailable?: boolean;
  onSelectView: (view: HubView) => void;
  onToggleSettings: () => void;
  onPauseShift: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

export const AWNING_PALETTES: Record<
  string,
  { main: string; stripe: string; trim: string }
> = {
  'awning-terracotta': { main: '#C45D3E', stripe: '#FFF8E7', trim: '#9D4227' },
  'awning-amalfi': { main: '#C98A14', stripe: '#FFFDF4', trim: '#A16C09' },
  'awning-capri': { main: '#3A7CA5', stripe: '#F7FBFE', trim: '#275978' },
  'awning-olive': { main: '#4F774B', stripe: '#FAF5E8', trim: '#385735' },
  'awning-circo': { main: '#9B2D30', stripe: '#FFEBC1', trim: '#701D20' },
  'awning-stazione': { main: '#3D5467', stripe: '#F5EAD5', trim: '#273847' },
  'awning-sagra': { main: '#7E2E42', stripe: '#FBF0D9', trim: '#591D2C' },
  'awning-portico': { main: '#2C4257', stripe: '#F8E7C8', trim: '#1C2D3D' },
  'awning-porto': { main: '#1E466E', stripe: '#FFFDF7', trim: '#13304D' },
  'awning-nozze': { main: '#6B8562', stripe: '#FFFBF2', trim: '#4D6346' },
  'awning-stelle': { main: '#1B2D4B', stripe: '#F2C96B', trim: '#101D33' },
};

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function Awning({
  equippedAwning,
  isPlayingShift,
  shiftNumber,
  shiftId,
  shiftMode = 'customers',
  shiftTimeRemainingMs = 0,
  isEndlessRun = false,
  coins,
  combo,
  customerStep,
  totalCustomers,
  isRush,
  rushLabel = 'Rush Hour!',
  compact = false,
  activeView,
  hasUpdateAvailable = false,
  onSelectView,
  onToggleSettings,
  onPauseShift,
  muted,
  onToggleMute,
}: AwningProps) {
  const palette =
    AWNING_PALETTES[equippedAwning] ?? AWNING_PALETTES['awning-terracotta'];

  useEffect(() => {
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', palette.main);
    }
    const splitBg = `linear-gradient(180deg, ${palette.main} 0%, ${palette.main} 35%, #5E3A24 35%, #5E3A24 100%)`;
    document.documentElement.style.backgroundColor = '#5E3A24';
    document.documentElement.style.backgroundImage = splitBg;
  }, [palette.main]);

  const badgeCode = isEndlessRun ? '∞' : (shiftId ?? `S${shiftNumber}`);
  const isTimed = shiftMode === 'timed';
  const lowTime = isTimed && shiftTimeRemainingMs <= 20_000;

  return (
    <header className="relative z-20 shrink-0 select-none">
      {/* Striped Mediterranean fabric canopy extending behind iPhone status bar */}
      <div
        className="w-full px-2.5 pb-1.5"
        style={{
          backgroundColor: palette.main,
          paddingTop: compact
            ? 'max(0.45rem, calc(env(safe-area-inset-top) * 1.42))'
            : 'max(0.5rem, calc(env(safe-area-inset-top) * 1.52))',
          backgroundImage: `repeating-linear-gradient(90deg, ${palette.main} 0px, ${palette.main} 28px, ${palette.stripe} 28px, ${palette.stripe} 56px)`,
        }}
      >
        {/* Cream rounded Signboard Banner pinned onto the awning */}
        <div className="flex items-center justify-between gap-1 rounded-2xl bg-[#FFF8E7]/97 border-2 border-[#3B2316] px-2 py-1 shadow-[0_3px_0_rgba(59,35,22,0.28)]">
          {/* Left: Pause (Play Mode) + Coin pill + Shift step / Timer (Play Mode) */}
          <div className="flex items-center gap-1 shrink-0">
            {isPlayingShift ? (
              <>
                <button
                  type="button"
                  onClick={onPauseShift}
                  className="w-7 h-7 rounded-full bg-[#F4E3C5] hover:bg-[#EAD4AE] border border-[#3B2316] text-[#3B2316] flex items-center justify-center active:scale-95 transition-transform"
                  aria-label="Pause shift"
                  title="Pause shift"
                >
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <span className="flex items-center gap-1 rounded-full bg-[#FFE9AC] border-2 border-[#3B2316] px-2 py-0.5 text-xs font-black text-[#3B2316]">
                  <span
                    aria-hidden="true"
                    className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#E5A932] border border-[#3B2316] text-[9px] font-black text-[#3B2316]"
                  >
                    C
                  </span>
                  <span>{coins}</span>
                </span>
                {isTimed ? (
                  <span
                    className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[10px] font-black whitespace-nowrap ${
                      lowTime
                        ? 'bg-[#FFE1D6] border-[#C45D3E] text-[#B23B26] animate-pulse'
                        : 'bg-[#F1E2C6] border-[#3B2316]/30 text-[#3B2316]'
                    }`}
                  >
                    <Clock className="w-2.5 h-2.5" aria-hidden="true" />
                    <span>{formatClock(shiftTimeRemainingMs)}</span>
                    <span className="text-[#7A5B47]">·{customerStep}</span>
                  </span>
                ) : (
                  <span className="hidden min-[360px]:inline-block rounded-full bg-[#F1E2C6] border border-[#3B2316]/30 px-1.5 py-0.5 text-[10px] font-extrabold text-[#5C3824] whitespace-nowrap">
                    {badgeCode}·{Math.min(customerStep + 1, Math.max(1, totalCustomers))}/
                    {totalCustomers}
                  </span>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => onSelectView('banco')}
                className="flex items-center gap-1 rounded-full bg-[#FFE9AC] hover:bg-[#FFE08A] border-2 border-[#3B2316] px-2 py-0.5 text-xs font-black text-[#3B2316] active:scale-95 transition-transform"
                aria-label={`Coins: ${coins}. Open Banco Studio`}
              >
                <span
                  aria-hidden="true"
                  className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#E5A932] border border-[#3B2316] text-[9px] font-black text-[#3B2316]"
                >
                  C
                </span>
                <span>{coins}</span>
              </button>
            )}
          </div>

          {/* Center: Hand-lettered Banco Matto Sign */}
          {isPlayingShift ? (
            <span className="font-sign text-[clamp(0.95rem,4vw,1.25rem)] text-[#3B2316] leading-none tracking-tight truncate px-1">
              Banco Matto
            </span>
          ) : (
            <button
              type="button"
              onClick={() => onSelectView('map')}
              className="font-sign text-[clamp(1rem,4.3vw,1.3rem)] text-[#3B2316] leading-none tracking-tight truncate px-1"
              aria-label="Go to Journey"
            >
              Banco Matto
            </button>
          )}

          {/* Right: Play Mode combo + mute OR Hub Mode mute + Settings */}
          <div className="flex items-center gap-1 shrink-0">
            {isPlayingShift && combo >= 2 && (
              <span className="rounded-full bg-[#FFE08A] border border-[#3B2316] px-1.5 py-0.5 text-[10px] font-black text-[#3B2316] shadow-xs whitespace-nowrap">
                ×{combo}!
              </span>
            )}
            <button
              type="button"
              onClick={onToggleMute}
              className="w-7 h-7 rounded-full bg-[#F4E3C5] hover:bg-[#EAD4AE] border border-[#3B2316] text-[#3B2316] flex items-center justify-center active:scale-95 transition-transform"
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              title={muted ? 'Unmute audio' : 'Mute audio'}
            >
              {muted ? (
                <VolumeX className="w-3.5 h-3.5 text-[#C45D3E]" aria-hidden="true" />
              ) : (
                <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
            {!isPlayingShift && (
              <button
                type="button"
                onClick={onToggleSettings}
                className={`relative w-7 h-7 rounded-full border border-[#3B2316] flex items-center justify-center active:scale-95 transition-transform ${
                  activeView === 'settings'
                    ? 'bg-[#C45D3E] text-white'
                    : 'bg-[#F4E3C5] hover:bg-[#EAD4AE] text-[#3B2316]'
                }`}
                aria-label="Settings and updates"
                title="Settings"
              >
                <Settings className="w-3.5 h-3.5" aria-hidden="true" />
                {hasUpdateAvailable && activeView !== 'settings' && (
                  <span
                    className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#C45D3E] border border-[#FFF8E7]"
                    aria-label="Update available"
                  />
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Bold scalloped cloth awning valance (Play Mode and Banco view) */}
      {!compact && (isPlayingShift || activeView === 'banco') && (
        <div className="relative h-4 w-full overflow-hidden -mt-0.5">
          <svg
            viewBox="0 0 360 22"
            preserveAspectRatio="none"
            className="w-full h-full drop-shadow-[0_2px_2px_rgba(59,35,22,0.28)]"
            aria-hidden="true"
          >
            {Array.from({ length: 10 }).map((_, idx) => {
              const x = idx * 36;
              const fill = idx % 2 === 0 ? palette.main : palette.stripe;
              return (
                <path
                  key={idx}
                  d={`M${x},0 H${x + 36} V9 Q${x + 18},22 ${x},9 Z`}
                  fill={fill}
                  stroke="#3B2316"
                  strokeWidth="1.4"
                />
              );
            })}
          </svg>
        </div>
      )}

      {/* Floating hand-lettered rush banner */}
      <AnimatePresence>
        {isRush && !compact && isPlayingShift && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            className="pointer-events-none flex justify-center -mt-1"
          >
            <span className="font-sign text-[clamp(1.05rem,4.4vw,1.35rem)] text-[#FFD368] storybook-stroke tracking-wide leading-none">
              {rushLabel}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
