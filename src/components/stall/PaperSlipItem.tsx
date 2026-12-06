import { motion } from 'motion/react';
import { ADJECTIVES_BY_ID } from '../../data/adjectives';
import { CATALOG_BY_ID } from '../../store/useGameStore';
import type { CounterItem } from '../../types/game';
import { QuickDrawSvg } from '../sketch/QuickDrawSvg';

interface PaperSlipItemProps {
  item: CounterItem;
  index: number;
  isBeingDragged: boolean;
  brushArmed?: boolean;
  compactHeight?: boolean;
  onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => void;
}

const SLIP_TILTS = [-2.8, 2.2, -1.5, 2.5, -2.1, 1.8];

export function PaperSlipItem({
  item,
  index,
  isBeingDragged,
  brushArmed = false,
  compactHeight = false,
  onPointerDown,
}: PaperSlipItemProps) {
  const word = CATALOG_BY_ID[item.wordId];
  if (!word) return null;

  const tilt = SLIP_TILTS[index % SLIP_TILTS.length];
  const adjSpec = item.adjectiveId ? ADJECTIVES_BY_ID[item.adjectiveId] : undefined;

  const slipStyle: React.CSSProperties | undefined = adjSpec?.paperTint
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
      initial={item.isNewConjure ? { scale: 0.72, opacity: 0, y: 12 } : false}
      animate={{
        scale: isBeingDragged ? 0.92 : 1,
        opacity: isBeingDragged ? 0.3 : 1,
        y: 0,
        rotate: tilt,
      }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 360, damping: 24 }}
      style={slipStyle}
      className={`drag-slip paper-slip-card relative overflow-hidden flex items-center justify-center rounded-md border-[1.5px] p-1.5 w-full ${
        compactHeight ? 'h-[clamp(58px,8.8dvh,74px)]' : 'h-[clamp(66px,10dvh,84px)]'
      } ${
        brushArmed
          ? 'border-[#C45D3E] ring-2 ring-[#FFE08A] animate-pulse'
          : adjSpec?.id === 'bianco'
            ? 'border-[#94A3B8]'
            : item.isUnexpected
              ? 'border-[#D48A3A] ring-2 ring-[#FFE08A]/70'
              : 'border-[#3B2316]/60'
      } ${isBeingDragged ? 'is-dragging' : ''}`}
      aria-label={
        brushArmed
          ? `Apply modifier to ${word.en}`
          : `${adjSpec ? `${adjSpec.en} ` : ''}${word.en}. Drag to customer to serve, or tap to duplicate`
      }
    >
      <div className="w-full h-full flex items-center justify-center p-0.5">
        <QuickDrawSvg
          wordId={item.wordId}
          variantIndex={item.variantIndex}
          animate={item.isNewConjure}
          strokeWidth={3.1}
          adjectiveId={item.adjectiveId}
        />
      </div>
    </motion.button>
  );
}
