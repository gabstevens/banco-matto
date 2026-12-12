import { Sparkles, Volume2 } from 'lucide-react';
import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { CATALOG_BY_ID } from '../../store/useGameStore';
import { assetUrl } from '../../utils/assetUrl';
import { QuickDrawSvg } from '../sketch/QuickDrawSvg';

interface OpenStallSplashProps {
  dayNumber: number;
  mattoWordId: string;
  version?: string;
  updateBanner?: ReactNode;
  onOpenStall: () => void;
}

export function OpenStallSplash({
  dayNumber,
  mattoWordId,
  version,
  updateBanner,
  onOpenStall,
}: OpenStallSplashProps) {
  const mattoWord = CATALOG_BY_ID[mattoWordId];

  return (
    <div
      className="fixed inset-x-0 top-0 z-50 flex flex-col items-center px-5 pt-[max(1rem,calc(env(safe-area-inset-top)*1.45))] pb-[max(1rem,calc(env(safe-area-inset-bottom)*0.65))] overflow-hidden bg-[#F6E8D2]"
      style={{ height: 'var(--app-height)' }}
    >
      {/* Sunlit piazza market illustration backdrop */}
      <img
        src={assetUrl('/images/piazza-bg.webp')}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="absolute inset-0 w-full h-full object-cover object-center opacity-50"
      />
      <div
        className="absolute inset-0 bg-[#F6E8D2]/55 backdrop-blur-[1.5px]"
        aria-hidden="true"
      />

      {/* Striped canopy extending cleanly behind iOS status bar */}
      <div
        className="absolute top-0 inset-x-0 border-b-2 border-[#3B2316]"
        style={{
          height: 'calc(1rem + env(safe-area-inset-top) * 1.4)',
          backgroundImage:
            'repeating-linear-gradient(90deg, #C45D3E 0px, #C45D3E 28px, #FFF8E7 28px, #FFF8E7 56px)',
        }}
        aria-hidden="true"
      />

      <div data-modal-scroll="" className="relative z-10 w-full max-w-[380px] my-auto">
        {updateBanner && <div className="mb-3">{updateBanner}</div>}

        <motion.div
          initial={{ opacity: 0, y: 14, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.35 }}
          className="w-full rounded-3xl bg-[#FFFDF5]/96 border-2 border-[#3B2316] p-5 shadow-2xl text-center"
        >
        <img
          src={assetUrl('/icons/icon-rounded.png')}
          alt="Banco Matto cat shopkeeper"
          draggable={false}
          className="w-20 h-20 mx-auto mb-2.5 drop-shadow-md select-none"
        />
        <p className="text-xs font-extrabold uppercase tracking-widest text-[#C45D3E] mb-1">
          Italian Market · Day {dayNumber}
        </p>
        <h1 className="font-sign text-[clamp(2.1rem,8.5vw,2.75rem)] text-[#3B2316] leading-tight">
          Banco Matto
        </h1>
        <p className="mt-2 text-sm font-semibold text-[#5C3824] leading-relaxed">
          Serve quirky Piazza customers! Look up English words in the{' '}
          <strong>Magic Register</strong>, stamp numbers and adjectives onto slips,
          pack them in boxes, and serve!
        </p>

        {mattoWord && (
          <div className="mt-4 rounded-2xl bg-[#FFF3EB] border-2 border-[#C45D3E]/45 p-3 flex items-center gap-3 text-left">
            <div className="w-12 h-12 rounded-xl bg-[#FDF6E3] border border-[#3B2316]/30 p-1 shrink-0">
              <QuickDrawSvg wordId={mattoWord.id} variantIndex={0} strokeWidth={3.2} />
            </div>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#C45D3E]">
                <Sparkles className="w-3 h-3" aria-hidden="true" />
                Matto Word of the Day (×3)
              </span>
              <p className="font-display font-bold text-base text-[#3B2316] truncate">
                {mattoWord.articleDef}
                {mattoWord.it}
              </p>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onOpenStall}
          autoFocus
          className="mt-5 w-full rounded-2xl bg-[#C45D3E] hover:bg-[#B24B2D] border-2 border-[#3B2316] text-white font-display font-bold text-lg py-3.5 px-5 shadow-[0_3px_0_#3B2316] active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-2"
        >
          <Volume2 className="w-5 h-5" aria-hidden="true" />
          <span>Open the Banco</span>
        </button>

        <p className="mt-2.5 text-[11px] font-semibold text-[#7A5B47]">
          Tap to open the awning & enable Italian voice audio
        </p>
        {version && (
          <p className="mt-1 text-[10px] font-bold text-[#9C826C]">
            v{version}
          </p>
        )}
        </motion.div>
      </div>
    </div>
  );
}
