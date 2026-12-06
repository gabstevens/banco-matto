import { Eye, HelpCircle, Sparkles, Volume2 } from 'lucide-react';
import { motion } from 'motion/react';
import {
  ADJECTIVES_BY_ID,
  formatOrderFullItalian,
  formatOrderShortItalian,
} from '../../data/adjectives';
import { genderAccent } from '../../engine/italian';
import type { ActiveCustomer, VocabWord } from '../../types/game';
import { AdjectiveBadge } from '../sketch/AdjectiveBadge';
import { QuickDrawSvg } from '../sketch/QuickDrawSvg';

interface SpeechBubbleProps {
  customer: ActiveCustomer;
  word: VocabWord;
  isFocused: boolean;
  totalCustomers: number;
  onSelectOrReplay: () => void;
  onPeekOrHint: () => void;
}

export function SpeechBubble({
  customer,
  word,
  isFocused,
  totalCustomers,
  onSelectOrReplay,
  onPeekOrHint,
}: SpeechBubbleProps) {
  const {
    order,
    status,
    deliveredQty,
    peekedPicture,
    revealedVipText,
    usedBubbleHint,
    reactionMessage,
  } = customer;

  const theme = genderAccent(word.gender);
  const level = order.levelAtArrival;
  const adjLevel = order.adjectiveLevelAtArrival;
  const adjSpec = order.adjectiveId ? ADJECTIVES_BY_ID[order.adjectiveId] : undefined;

  const isCorrect = status === 'served';
  const isWrong = status === 'wrong';
  const isWalkedOff = status === 'walked-off';
  const isAsking = status === 'waiting' || status === 'wrong';

  const phraseText =
    totalCustomers >= 2 || order.quantity > 1 || order.adjectiveId
      ? formatOrderShortItalian(word, order.quantity, order.adjectiveId)
      : formatOrderFullItalian(word, order.quantity, order.adjectiveId);

  const showText = !isAsking || !order.isVipAudioOnly || revealedVipText;

  const showClearSketch =
    isCorrect ||
    level === 0 ||
    (level === 1 && peekedPicture) ||
    (level >= 2 && usedBubbleHint);

  const showFrostedSketch = isAsking && level === 1 && !peekedPicture;

  const showClearAdjBadge =
    Boolean(adjSpec) &&
    (isCorrect ||
      adjLevel === 0 ||
      (adjLevel === 1 && peekedPicture) ||
      ((adjLevel ?? 0) >= 2 && usedBubbleHint));

  const showFrostedAdjBadge =
    isAsking && Boolean(adjSpec) && adjLevel === 1 && !peekedPicture;

  const showHintTrigger =
    isFocused &&
    isAsking &&
    (((level === 2 || adjLevel === 2) && !usedBubbleHint) ||
      (order.isVipAudioOnly && (!revealedVipText || !usedBubbleHint)));

  const borderColor = isCorrect
    ? '#528A48'
    : isWalkedOff
      ? '#C45D3E'
      : isWrong
        ? '#D48A3A'
        : theme.border;

  const bgColor = isCorrect
    ? '#F3FAEE'
    : isWalkedOff
      ? '#FFF3EB'
      : '#FFFDF5';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6, scale: 0.94 }}
      animate={{
        opacity: isFocused ? 1 : 0.84,
        y: 0,
        scale: isFocused ? 1 : 0.95,
      }}
      transition={{ duration: 0.18 }}
      className="relative w-full"
    >
      {/* Matto x3 badge tucked over bubble top when active */}
      {order.isMattoDaily && isAsking && (
        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-0.5 rounded-full bg-[#C45D3E] border border-[#3B2316] text-white px-2 py-0.5 text-[9px] font-black shadow-xs whitespace-nowrap">
          <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
          Matto ×3
        </span>
      )}

      <div
        onPointerDown={(e) => e.preventDefault()}
        onClick={onSelectOrReplay}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectOrReplay();
          }
        }}
        aria-label={
          isFocused
            ? `Replay audio: ${formatOrderFullItalian(word, order.quantity, order.adjectiveId)}`
            : `Switch to customer asking for ${word.it}`
        }
        className={`relative w-full rounded-2xl px-2.5 py-2 shadow-md cursor-pointer select-none transition-all ${
          isFocused ? 'ring-1 ring-black/5' : 'backdrop-blur-[2px]'
        }`}
        style={{
          backgroundColor: isFocused ? bgColor : 'rgba(255, 253, 245, 0.82)',
          border: `2.5px solid ${borderColor}`,
          boxShadow: isFocused
            ? `0 5px 14px ${theme.glow}`
            : '0 2px 6px rgba(59,35,22,0.12)',
        }}
      >
        <div className="flex items-center justify-center gap-1.5 min-h-[34px]">
          {isWrong && reactionMessage ? (
            <p className="text-[11px] font-extrabold text-[#B24B2D] text-center leading-tight">
              {reactionMessage}
            </p>
          ) : isWalkedOff ? (
            <p className="text-[11px] font-extrabold text-[#A8482B] text-center leading-tight">
              Torno dopo!
            </p>
          ) : isCorrect ? (
            <p className="text-xs font-extrabold text-[#2D5B26] text-center leading-tight">
              {formatOrderShortItalian(word, order.quantity, order.adjectiveId).replace(/!$/, '')} ✓
            </p>
          ) : (
            <>
              {showText ? (
                <span
                  className={`font-display font-bold leading-tight text-center ${
                    totalCustomers >= 3
                      ? 'text-[12.5px]'
                      : totalCustomers === 2
                        ? 'text-[14.5px]'
                        : 'text-[clamp(1rem,4vw,1.2rem)]'
                  } ${isFocused ? 'text-[#3B2316]' : 'text-[#6A5549]'}`}
                >
                  {phraseText}
                  {order.quantity > 1 && (
                    <motion.span
                      key={deliveredQty}
                      initial={{ scale: 1.35 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                      className={`ml-1.5 inline-flex items-center rounded-full border border-[#3B2316] px-1.5 py-0 text-[10px] font-black text-[#3B2316] align-middle ${
                        deliveredQty > 0 ? 'bg-[#FFE08A]' : 'bg-[#F4E3C5]'
                      }`}
                    >
                      {deliveredQty}/{order.quantity}
                    </motion.span>
                  )}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 py-0.5">
                  <Volume2
                    className="w-5 h-5 text-[#4B89B2] shrink-0"
                    aria-hidden="true"
                  />
                  <span className="font-display font-bold text-sm text-[#3B2316]">
                    ???
                  </span>
                </span>
              )}

              {/* Sketch hint inside the bubble (Level 0 clear / Level 1 frosted peek) */}
              {(showClearSketch || showFrostedSketch) && (
                <span className="relative shrink-0 w-8 h-8 rounded-lg bg-[#FAF3E3] border border-[#3B2316]/15 p-0.5 flex items-center justify-center overflow-hidden">
                  <span
                    className={`w-full h-full block transition-all duration-300 ${
                      showFrostedSketch ? 'blur-[5px] opacity-45 scale-90' : ''
                    }`}
                  >
                    <QuickDrawSvg
                      wordId={word.id}
                      variantIndex={0}
                      strokeWidth={3.4}
                      adjectiveId={showClearAdjBadge ? order.adjectiveId : undefined}
                    />
                  </span>

                  {showFrostedSketch && isFocused && (
                    <button
                      type="button"
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={(e) => {
                        e.stopPropagation();
                        onPeekOrHint();
                      }}
                      className="absolute inset-0 flex items-center justify-center bg-[#FFF8E7]/55 text-[#3B2316]"
                      aria-label="Peek at blurred sketch hint"
                    >
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </span>
              )}

              {/* Visual adjective badge inside the bubble (Lv0 clear / Lv1 frosted peek) */}
              {adjSpec && (showClearAdjBadge || showFrostedAdjBadge) && (
                <span
                  className="relative shrink-0 w-7 h-7 rounded-lg bg-[#FAF3E3] border border-[#3B2316]/15 p-0.5 flex items-center justify-center overflow-hidden"
                  title={showClearAdjBadge ? adjSpec.en : undefined}
                >
                  <span
                    className={`flex items-center justify-center transition-all duration-300 ${
                      showFrostedAdjBadge ? 'blur-[4px] opacity-45 scale-90' : ''
                    }`}
                  >
                    <AdjectiveBadge adjectiveId={adjSpec.id} size="xs" />
                  </span>

                  {showFrostedAdjBadge && isFocused && (
                    <button
                      type="button"
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={(e) => {
                        e.stopPropagation();
                        onPeekOrHint();
                      }}
                      className="absolute inset-0 flex items-center justify-center bg-[#FFF8E7]/55 text-[#3B2316]"
                      aria-label="Peek at blurred modifier hint"
                    >
                      <Eye className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                </span>
              )}
            </>
          )}
        </div>

        {/* Gentle Lv2 / Lv3 hint link */}
        {showHintTrigger && (
          <div className="mt-0.5 flex justify-center">
            <button
              type="button"
              onPointerDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation();
                onPeekOrHint();
              }}
              className="inline-flex items-center gap-0.5 text-[10px] font-extrabold text-[#7A5B47] underline underline-offset-2 hover:text-[#3B2316]"
            >
              <HelpCircle className="w-2.5 h-2.5" aria-hidden="true" />
              {order.isVipAudioOnly && !revealedVipText ? 'Show text' : 'Peek hint'}
            </button>
          </div>
        )}

        {/* Speech bubble pointer tail */}
        <div
          className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45"
          style={{
            backgroundColor: isFocused ? bgColor : 'rgba(255, 253, 245, 0.92)',
            borderRight: `2.5px solid ${borderColor}`,
            borderBottom: `2.5px solid ${borderColor}`,
          }}
          aria-hidden="true"
        />
      </div>
    </motion.div>
  );
}
