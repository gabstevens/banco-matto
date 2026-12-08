import { motion, AnimatePresence } from 'motion/react';
import { CATALOG_BY_ID } from '../../store/useGameStore';
import type { ActiveCustomer } from '../../types/game';
import { PaperDollSvg } from './PaperDollSvg';
import { SpeechBubble } from './SpeechBubble';

interface CustomerQueueStageProps {
  activeCustomers: ActiveCustomer[];
  focusedOrderId: string | null;
  hoveredOrderId: string | null;
  registerOpen: boolean;
  isKeyboardOpen?: boolean;
  onFocusCustomer: (orderId: string) => void;
  onReplayAudio: (slow?: boolean, orderId?: string) => void;
  onPeekOrHint: (orderId?: string) => void;
  registerDropRef: (orderId: string, el: HTMLElement | null) => void;
}

export function CustomerQueueStage({
  activeCustomers,
  focusedOrderId,
  hoveredOrderId,
  registerOpen,
  isKeyboardOpen = false,
  onFocusCustomer,
  onReplayAudio,
  onPeekOrHint,
  registerDropRef,
}: CustomerQueueStageProps) {
  const ordered = [...activeCustomers].sort((a, b) => a.lane - b.lane);
  const focusedCustomer =
    ordered.find((c) => c.order.orderId === focusedOrderId) ?? ordered[0];

  const dollSize: 'lg' | 'md' | 'sm' | 'compact' = registerOpen
    ? 'compact'
    : ordered.length >= 3
      ? 'sm'
      : ordered.length === 2
        ? 'md'
        : 'lg';

  return (
    <main
      className={`relative z-10 min-h-0 flex flex-col justify-end px-2.5 sm:px-3.5 pt-1 pb-0 ${
        registerOpen ? 'shrink-0' : 'flex-1'
      }`}
    >
      {/* 1–3 Side-by-Side Customers standing right behind the counter */}
      <div className="w-full flex items-end justify-center gap-1.5 sm:gap-2 min-h-0">
        {ordered.map((c) => {
          const word = CATALOG_BY_ID[c.order.wordId];
          if (!word) return null;

          const isFocused = focusedCustomer?.order.orderId === c.order.orderId;
          const isDropHovered = hoveredOrderId === c.order.orderId;

          const mood =
            c.status === 'served'
              ? 'happy'
              : c.status === 'wrong'
                ? 'surprised'
                : c.status === 'walked-off'
                  ? 'sad'
                  : 'neutral';

          return (
            <motion.div
              key={c.order.orderId}
              layout
              initial={{ opacity: 0, y: 12, scale: 0.92 }}
              animate={{
                opacity: c.status === 'walked-off' ? 0.65 : 1,
                y: 0,
                scale: isDropHovered ? 1.04 : 1,
              }}
              transition={{ type: 'spring', stiffness: 320, damping: 26 }}
              ref={(el) => registerDropRef(c.order.orderId, el)}
              className={`relative flex flex-col items-center justify-end rounded-t-2xl px-1 pt-1 transition-colors ${
                ordered.length === 1
                  ? 'w-full max-w-[230px]'
                  : ordered.length === 2
                    ? 'flex-1 max-w-[180px]'
                    : 'flex-1 min-w-0'
              } ${
                isDropHovered
                  ? 'bg-[#FFE08A]/45 ring-3 ring-[#D49A3A] shadow-md'
                  : ''
              }`}
            >
              {/* Per-customer Speech Bubble positioned cleanly above head */}
              <div className="w-full mb-1.5">
                <SpeechBubble
                  customer={c}
                  word={word}
                  isFocused={isFocused}
                  totalCustomers={ordered.length}
                  onSelectOrReplay={() => {
                    if (isFocused) {
                      onReplayAudio(false, c.order.orderId);
                    } else {
                      onFocusCustomer(c.order.orderId);
                    }
                  }}
                  onPeekOrHint={() => onPeekOrHint(c.order.orderId)}
                />
              </div>

              {/* Floating storybook "Grazie!" & "+10" pop */}
              <AnimatePresence>
                {c.status === 'served' && c.reactionMessage && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.85 }}
                    animate={{ opacity: 1, y: -12, scale: 1 }}
                    exit={{ opacity: 0, y: -22 }}
                    transition={{ duration: 0.35 }}
                    className="pointer-events-none absolute bottom-12 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center whitespace-nowrap"
                  >
                    <span className="font-sign text-lg sm:text-xl text-[#FFE08A] storybook-stroke leading-none">
                      {c.reactionMessage.split(' ')[0]}
                    </span>
                    {c.lastCoinDelta !== null && (
                      <span className="mt-0.5 rounded-full bg-[#FFE08A] border-2 border-[#3B2316] text-[#3B2316] px-2 py-0.5 text-[11px] font-black shadow-sm">
                        +{c.lastCoinDelta}
                      </span>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Clickable paper-doll standing behind the counter (hidden when mobile keyboard is open) */}
              {!(registerOpen && isKeyboardOpen) && (
                <button
                  type="button"
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => onFocusCustomer(c.order.orderId)}
                  className="flex flex-col items-center focus-visible:rounded-xl"
                  aria-label={
                    isFocused
                      ? `Active customer asking for ${word.it}`
                      : `Focus customer asking for ${word.it}`
                  }
                >
                  <PaperDollSvg
                    appearance={c.order.appearance}
                    mood={mood}
                    isDropHighlighted={isDropHovered}
                    size={dollSize}
                  />
                </button>
              )}
            </motion.div>
          );
        })}
      </div>
    </main>
  );
}
