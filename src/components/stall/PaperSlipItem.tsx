import { motion } from 'motion/react';
import { ADJECTIVES_BY_ID, inflectAdjective } from '../../data/adjectives';
import { getWrapTheme } from '../../data/upgrades';
import { CATALOG_BY_ID } from '../../store/useGameStore';
import type { OrderQuantity, PrepSlotItem } from '../../types/game';
import { AssetImage } from '../common/AssetImage';
import { AdjectiveBadge } from '../sketch/AdjectiveBadge';
import { QuickDrawSvg } from '../sketch/QuickDrawSvg';

interface PrepSlotParcelContentProps {
  wordId: string;
  variantIndex: number;
  quantity: OrderQuantity;
  adjectiveId?: string;
  isBoxed: boolean;
  equippedWrap?: string;
  animateSketch?: boolean;
  dropHoverLabel?: 'Box!' | 'Stamp!' | null;
}

export function PrepSlotParcelContent({
  wordId,
  variantIndex,
  quantity,
  adjectiveId,
  isBoxed,
  equippedWrap = 'wrap-kraft',
  animateSketch = false,
  dropHoverLabel = null,
}: PrepSlotParcelContentProps) {
  const word = CATALOG_BY_ID[wordId];
  if (!word) return null;

  const isInfinitive = word.kind === 'infinitive';
  const adjSpec =
    !isInfinitive && adjectiveId ? ADJECTIVES_BY_ID[adjectiveId] : undefined;
  const isPlural = !isInfinitive && (quantity > 1 || word.id === 'occhiali');
  const inflectedAdj = adjSpec
    ? inflectAdjective(adjSpec.id, word.gender, isPlural)
    : '';
  const stencilAdjId =
    adjSpec && adjSpec.renderMode === 'visual' ? adjectiveId : undefined;

  const sketchFallback = (
    <QuickDrawSvg
      wordId={wordId}
      variantIndex={variantIndex}
      animate={animateSketch}
      strokeWidth={isBoxed ? 3.1 : 3.2}
      adjectiveId={stencilAdjId}
    />
  );

  const visualContent =
    isInfinitive && word.stampAssetPath ? (
      <AssetImage
        src={word.stampAssetPath}
        alt=""
        className="w-[82%] h-[82%] object-contain"
        fallback={sketchFallback}
      />
    ) : (
      sketchFallback
    );

  const wrapTheme = getWrapTheme(equippedWrap);

  return (
    <>
      {isBoxed ? (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-3.5 border-b border-dashed"
            style={{
              backgroundColor: wrapTheme.tapeBg,
              borderColor: wrapTheme.ribbonBorder,
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-2 border-x"
            style={{
              backgroundColor: wrapTheme.ribbonBg,
              borderColor: wrapTheme.ribbonBorder,
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-1.5 border-y"
            style={{
              backgroundColor: wrapTheme.ribbonBg,
              borderColor: wrapTheme.ribbonBorder,
            }}
          />

          <div
            className="relative z-10 w-[82%] h-[74%] rounded-lg border p-1.5 flex items-center justify-center shadow-xs"
            style={{
              backgroundColor: wrapTheme.innerBg,
              borderColor: wrapTheme.innerBorder,
            }}
          >
            {visualContent}
          </div>
        </>
      ) : (
        <div className="relative z-10 w-full h-full flex items-center justify-center p-1.5">
          {visualContent}
        </div>
      )}

      {/* Action Ticket notched header tag */}
      {isInfinitive && !isBoxed && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 z-20 rounded-full bg-[#C85A32]/15 border border-[#C85A32]/45 px-1.5 py-0 text-[8px] font-black uppercase tracking-wider text-[#9A3E20]"
        >
          action
        </span>
      )}

      {/* Top-left quantity ink-stamp badge (when quantity > 1) */}
      {!isInfinitive && quantity > 1 && (
        <span
          aria-hidden="true"
          className="ink-stamp-badge pointer-events-none absolute top-1 left-1 z-20 -rotate-6 rounded-md bg-[#FFF8EB]/95 border-[1.5px] border-[#B23B26] px-1.5 py-0.5 text-[11px] font-black leading-none text-[#B23B26]"
        >
          ×{quantity}
        </span>
      )}

      {/* Bottom-right inflected adjective ink-stamp badge (visual or abstract seal) */}
      {adjSpec && inflectedAdj && (
        <span
          aria-hidden="true"
          className={`ink-stamp-badge pointer-events-none absolute bottom-1 right-1 z-20 rotate-2 max-w-[92%] inline-flex items-center gap-0.5 rounded-md border-[1.5px] px-1 py-0.5 text-[9.5px] font-black leading-none ${
            adjSpec.renderMode === 'seal' ? 'bg-[#FAF3E3] shadow-xs' : 'bg-[#FFFDF7]/95'
          }`}
          style={{
            borderColor: adjSpec.inkColor ?? adjSpec.swatch,
            color: adjSpec.inkColor ?? '#3B2316',
          }}
        >
          <AdjectiveBadge adjectiveId={adjSpec.id} size="xs" />
          <span className="truncate">{inflectedAdj}</span>
        </span>
      )}

      {dropHoverLabel && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-2 top-1/2 -translate-y-1/2 z-30 rounded-full bg-[#3B2316]/90 border border-[#FFE08A] py-0.5 text-center text-[10px] font-black text-[#FFE08A] shadow-md"
        >
          {dropHoverLabel}
        </span>
      )}
    </>
  );
}

interface PaperSlipItemProps {
  item: PrepSlotItem;
  index: number;
  isBeingDragged: boolean;
  equippedWrap?: string;
  isToolTarget?: boolean;
  isStampRejected?: boolean;
  rejectedSeq?: number;
  dropHoverLabel?: 'Box!' | 'Stamp!' | null;
  tooltipActive?: boolean;
  onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onKeyboardActivate?: () => void;
  onKeyboardDiscard?: () => void;
  onKeyboardEscape?: () => void;
}

const SLIP_TILTS = [-1.4, 1.3];

export function PaperSlipItem({
  item,
  index,
  isBeingDragged,
  equippedWrap = 'wrap-kraft',
  isToolTarget = false,
  isStampRejected = false,
  rejectedSeq = 0,
  dropHoverLabel = null,
  tooltipActive = false,
  onPointerDown,
  onKeyboardActivate,
  onKeyboardDiscard,
  onKeyboardEscape,
}: PaperSlipItemProps) {
  const word = CATALOG_BY_ID[item.wordId];
  if (!word) return null;

  const isInfinitive = word.kind === 'infinitive';
  const tilt = item.isBoxed ? 0 : SLIP_TILTS[index % SLIP_TILTS.length];
  const adjSpec =
    !isInfinitive && item.adjectiveId ? ADJECTIVES_BY_ID[item.adjectiveId] : undefined;
  const isPlural = !isInfinitive && (item.quantity > 1 || word.id === 'occhiali');
  const inflectedAdj = adjSpec
    ? inflectAdjective(adjSpec.id, word.gender, isPlural)
    : '';

  const wrapTheme = getWrapTheme(equippedWrap);
  const slipStyle: React.CSSProperties | undefined = item.isBoxed
    ? {
        background: wrapTheme.boxBg,
        ...(!dropHoverLabel && !isToolTarget
          ? { borderColor: wrapTheme.borderColor }
          : {}),
      }
    : adjSpec?.renderMode === 'visual' && adjSpec.paperTint
      ? adjSpec.id === 'bianco'
        ? { background: '#FFFFFF' }
        : adjSpec.id === 'vecchio'
          ? { background: 'linear-gradient(165deg, #F0DDBB 0%, #DDBE8E 100%)' }
          : {
              backgroundImage: `linear-gradient(${adjSpec.paperTint}, ${adjSpec.paperTint}), linear-gradient(165deg, #FFFDF7 0%, #F7ECCD 100%)`,
            }
      : undefined;

  return (
    <motion.button
      type="button"
      onPointerDown={onPointerDown}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onKeyboardActivate?.();
        } else if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          onKeyboardDiscard?.();
        } else if (e.key === 'Escape') {
          onKeyboardEscape?.();
        }
      }}
      aria-describedby={tooltipActive ? 'workbench-bilingual-tooltip' : undefined}
      initial={item.isNewConjure ? { scale: 0.72, opacity: 0, y: 12 } : false}
      animate={{
        scale: isBeingDragged ? 0.92 : dropHoverLabel ? 1.04 : 1,
        opacity: isBeingDragged ? 0.3 : 1,
        y: 0,
        rotate: tilt,
        x: isStampRejected && rejectedSeq > 0 ? [0, -6, 6, -4, 4, 0] : 0,
      }}
      whileTap={{ scale: 0.97 }}
      transition={{
        type: 'spring',
        stiffness: 360,
        damping: 24,
        x: { duration: 0.32 },
      }}
      style={slipStyle}
      className={`drag-slip relative overflow-hidden flex items-center justify-center rounded-xl border-2 p-1.5 w-full h-full ${
        item.isBoxed
          ? 'kraft-box-card'
          : isInfinitive
            ? 'action-ticket-card border-dashed'
            : 'paper-slip-card'
      } ${
        dropHoverLabel
          ? 'border-[#FFE08A] ring-3 ring-[#C45D3E]'
          : isToolTarget
            ? 'border-[#C45D3E] ring-2 ring-[#FFE08A]'
            : item.isBoxed
              ? 'border-[#3B2316]'
              : isInfinitive
                ? 'border-[#C85A32]'
                : adjSpec?.id === 'bianco'
                  ? 'border-[#94A3B8]'
                  : 'border-[#3B2316]/70'
      } ${isBeingDragged ? 'is-dragging' : ''}`}
      aria-label={`Slot ${item.slotIndex + 1}: ${isInfinitive ? `Action ticket ${word.it} (${word.en})` : `${item.quantity > 1 ? `${item.quantity} ` : ''}${inflectedAdj ? `${inflectedAdj} ` : ''}${word.en}`}${item.isBoxed ? ', sealed in a box, drag to customer to serve' : ', unboxed slip, hold for bilingual hint or drag a box to pack'}`}
    >
      <PrepSlotParcelContent
        wordId={item.wordId}
        variantIndex={item.variantIndex}
        quantity={item.quantity}
        adjectiveId={item.adjectiveId}
        isBoxed={item.isBoxed}
        equippedWrap={equippedWrap}
        animateSketch={item.isNewConjure}
        dropHoverLabel={dropHoverLabel}
      />
    </motion.button>
  );
}
