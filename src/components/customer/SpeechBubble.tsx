import {
  Check,
  Droplets,
  Eye,
  Heart,
  HelpCircle,
  Ship,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useRef } from 'react';
import {
  ADJECTIVES_BY_ID,
  formatOrderFullItalian,
  formatOrderShortItalian,
} from '../../data/adjectives';
import { genderAccent } from '../../engine/italian';
import { CATALOG_BY_ID } from '../../store/useGameStore';
import type { ActiveCustomer, OrderItemSpec, VocabWord } from '../../types/game';
import { AssetImage } from '../common/AssetImage';
import { AdjectiveBadge } from '../sketch/AdjectiveBadge';
import { QuickDrawSvg } from '../sketch/QuickDrawSvg';

interface SpeechBubbleProps {
  customer: ActiveCustomer;
  word: VocabWord;
  isFocused: boolean;
  totalCustomers: number;
  onSelectOrReplay: () => void;
  onPeekOrHint: () => void;
  onWipeSmudge: () => void;
}

function renderPhraseWithSmudge(
  phrase: string,
  smudgedToken: string | undefined,
  isSmudged: boolean,
) {
  if (!isSmudged || !smudgedToken) {
    return phrase;
  }

  const lowerPhrase = phrase.toLowerCase();
  const lowerToken = smudgedToken.toLowerCase();
  const idx = lowerPhrase.indexOf(lowerToken);
  if (idx < 0) {
    // Obscure longest non-trivial Italian word in the phrase
    const words = phrase.split(/(\s+)/);
    let targetWordIdx = -1;
    let bestLen = 0;
    words.forEach((part, i) => {
      const alpha = part.replace(/[^a-zàèéìòù]/gi, '');
      if (alpha.length > bestLen) {
        bestLen = alpha.length;
        targetWordIdx = i;
      }
    });
    return words.map((part, i) =>
      i === targetWordIdx ? (
        <span
          key={i}
          className="relative inline-block rounded px-1 bg-[#BBDDF2]/65 text-transparent select-none"
          aria-hidden="true"
        >
          <span className="blur-[5px] text-[#2E5B88]">{part}</span>
          <Droplets className="w-3.5 h-3.5 text-[#2E5B88] absolute inset-0 m-auto" />
        </span>
      ) : (
        <span key={i}>{part}</span>
      ),
    );
  }

  const before = phrase.slice(0, idx);
  const match = phrase.slice(idx, idx + smudgedToken.length);
  const after = phrase.slice(idx + smudgedToken.length);
  return (
    <>
      {before}
      <span
        className="relative inline-block rounded px-1 bg-[#BBDDF2]/70 select-none"
        aria-label="Smudged word — swipe horizontally to wipe"
      >
        <span className="blur-[5px] text-[#2E5B88]">{match}</span>
        <Droplets
          className="w-3.5 h-3.5 text-[#2E5B88] absolute inset-0 m-auto"
          aria-hidden="true"
        />
      </span>
      {after}
    </>
  );
}

export function SpeechBubble({
  customer,
  word,
  isFocused,
  totalCustomers,
  onSelectOrReplay,
  onPeekOrHint,
  onWipeSmudge,
}: SpeechBubbleProps) {
  const {
    order,
    status,
    peekedPicture,
    revealedVipText,
    usedBubbleHint,
    smudgeWiped,
    ferryTimerMs,
    ferryMaxTimerMs,
    ferryHornMissed,
    ferryPopMessage,
    couplePartnerServed,
    coupleGlowRemainingMs,
    comboHarmonyTriggered,
    coupleBonusTriggered,
    deliveredItemIndices = [],
    reactionMessage,
  } = customer;

  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const swipedJustNowRef = useRef(false);

  const items: OrderItemSpec[] =
    order.items && order.items.length > 0
      ? order.items
      : [
          {
            itemIndex: 0,
            wordId: order.wordId,
            quantity: order.quantity,
            adjectiveId: order.adjectiveId,
            modalFrame: order.modalFrame,
            levelAtArrival: order.levelAtArrival,
            adjectiveLevelAtArrival: order.adjectiveLevelAtArrival,
            delivered: false,
          },
        ];

  const isDualOrder = items.length > 1;
  const isInfinitive = word.kind === 'infinitive';
  const theme = genderAccent(word.gender);
  const level = order.levelAtArrival;
  const adjLevel = order.adjectiveLevelAtArrival;
  const adjSpec = order.adjectiveId ? ADJECTIVES_BY_ID[order.adjectiveId] : undefined;

  const isCorrect = status === 'served';
  const isWrong = status === 'wrong';
  const isWalkedOff = status === 'walked-off';
  const isAsking = status === 'waiting' || status === 'wrong';

  const isSmudgeActive = Boolean(order.isRainSmudged && !smudgeWiped && isAsking);
  const isCoupleGlow =
    isAsking && couplePartnerServed && (coupleGlowRemainingMs ?? 0) > 0;
  const isFerryActive = Boolean(order.isFerryHorn && !ferryHornMissed && isAsking);

  const phraseText =
    totalCustomers >= 2 || order.quantity > 1 || order.adjectiveId || isInfinitive
      ? formatOrderShortItalian(word, order.quantity, order.adjectiveId, order.modalFrame)
      : formatOrderFullItalian(word, order.quantity, order.adjectiveId, order.modalFrame);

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
        : isCoupleGlow
          ? '#E2A83E'
          : isFerryActive
            ? '#2E5B88'
            : isInfinitive
              ? '#C85A32'
              : theme.border;

  const bgColor = isCorrect
    ? '#F3FAEE'
    : isWalkedOff
      ? '#FFF3EB'
      : isCoupleGlow
        ? '#FFF9E3'
        : '#FFFDF5';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6, scale: 0.94 }}
      animate={{
        opacity: isFocused ? 1 : 0.88,
        y: 0,
        scale: isFocused ? 1 : 0.95,
      }}
      transition={{ duration: 0.18 }}
      className="relative w-full"
    >
      {/* Top Status Badges: Matto ×3 / Ferry 2× / Couple Glow / Couple Link */}
      <div className="absolute -top-2.5 inset-x-0 z-20 flex items-center justify-center gap-1 pointer-events-none">
        {order.isMattoDaily && isAsking && (
          <span className="inline-flex items-center gap-0.5 rounded-full bg-[#C45D3E] border border-[#3B2316] text-white px-2 py-0.5 text-[9px] font-black shadow-xs whitespace-nowrap">
            <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
            Matto ×3
          </span>
        )}
        {isFerryActive && (
          <span className="inline-flex items-center gap-1 rounded-full bg-[#2E5B88] border border-[#3B2316] text-[#FFF8E7] px-2 py-0.5 text-[9px] font-black shadow-xs whitespace-nowrap">
            <Ship className="w-2.5 h-2.5" aria-hidden="true" />
            2×{' '}
            {ferryTimerMs !== null
              ? `${Math.ceil(ferryTimerMs / 1000)}s`
              : ''}
          </span>
        )}
        {order.couplePairId && isAsking && (
          <span
            className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[9px] font-black shadow-xs whitespace-nowrap ${
              isCoupleGlow
                ? 'bg-[#FFE08A] border-[#C85A32] text-[#3B2316] animate-pulse'
                : 'bg-[#FBE6EC] border-[#C85A32]/65 text-[#9A3E2B]'
            }`}
          >
            <Heart className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
            {isCoupleGlow && coupleGlowRemainingMs
              ? `Bonus ${Math.ceil(coupleGlowRemainingMs / 1000)}s!`
              : 'Pair'}
          </span>
        )}
        {isAsking && isInfinitive && !order.isMattoDaily && !isFerryActive && (
          <span className="inline-flex items-center rounded-full bg-[#FAF3E3] border border-[#C85A32] text-[#A34525] px-1.5 py-0 text-[8.5px] font-black uppercase tracking-wider shadow-xs">
            action
          </span>
        )}
      </div>

      {/* Rain-Smudged Wipe Handler + Focus/Replay Tap */}
      <div
        onPointerDown={(e) => {
          if (isSmudgeActive) {
            swipeStartRef.current = { x: e.clientX, y: e.clientY };
            swipedJustNowRef.current = false;
          } else {
            e.preventDefault();
          }
        }}
        onPointerMove={(e) => {
          if (!isSmudgeActive || !swipeStartRef.current) return;
          const dx = Math.abs(e.clientX - swipeStartRef.current.x);
          const dy = Math.abs(e.clientY - swipeStartRef.current.y);
          if (dx >= 26 && dx >= dy * 1.1) {
            swipeStartRef.current = null;
            swipedJustNowRef.current = true;
            onWipeSmudge();
          }
        }}
        onPointerUp={() => {
          swipeStartRef.current = null;
        }}
        onPointerCancel={() => {
          swipeStartRef.current = null;
        }}
        onClick={() => {
          if (swipedJustNowRef.current) {
            swipedJustNowRef.current = false;
            return;
          }
          onSelectOrReplay();
        }}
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
            ? `Replay audio: ${formatOrderFullItalian(word, order.quantity, order.adjectiveId, order.modalFrame)}`
            : `Switch to customer asking for ${word.it}`
        }
        className={`relative w-full rounded-2xl px-2.5 py-2 shadow-md cursor-pointer select-none transition-all ${
          isFocused ? 'ring-1 ring-black/5' : 'backdrop-blur-[2px]'
        } ${isCoupleGlow ? 'ring-2 ring-[#E2A83E]' : ''}`}
        style={{
          backgroundColor: isFocused ? bgColor : 'rgba(255, 253, 245, 0.85)',
          border: `2.5px solid ${borderColor}`,
          boxShadow: isCoupleGlow
            ? '0 0 18px rgba(226, 168, 62, 0.65)'
            : isFocused
              ? `0 5px 14px ${theme.glow}`
              : '0 2px 6px rgba(59,35,22,0.12)',
          touchAction: isSmudgeActive ? 'pan-y' : undefined,
          overscrollBehaviorX: isSmudgeActive ? 'none' : undefined,
        }}
      >
        {/* Ferry shrinking bar across top edge */}
        {isFerryActive && ferryTimerMs !== null && ferryMaxTimerMs && (
          <div
            aria-hidden="true"
            className="absolute inset-x-2 top-0.5 h-1 rounded-full bg-[#D9ECFA] overflow-hidden"
          >
            <div
              className="h-full bg-[#2E5B88] transition-[width] duration-100"
              style={{ width: `${Math.round((ferryTimerMs / ferryMaxTimerMs) * 100)}%` }}
            />
          </div>
        )}

        <div className="flex flex-col items-center justify-center gap-1 min-h-[34px]">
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
              {comboHarmonyTriggered
                ? `${reactionMessage ?? 'Al volo!'} ✓`
                : coupleBonusTriggered
                  ? 'Evviva! ×2 ✓'
                  : `${formatOrderShortItalian(word, order.quantity, order.adjectiveId, order.modalFrame).replace(/!$/, '')} ✓`}
            </p>
          ) : isDualOrder ? (
            /* Dual-Item Order layout */
            <div className="w-full space-y-1">
              {items.map((it) => {
                const itWord = CATALOG_BY_ID[it.wordId];
                if (!itWord) return null;
                const done = deliveredIndicesIncludes(deliveredItemIndices, it.itemIndex);
                const itemPhrase = formatOrderShortItalian(
                  itWord,
                  it.quantity,
                  it.adjectiveId,
                  it.modalFrame,
                );
                const itAdj = it.adjectiveId ? ADJECTIVES_BY_ID[it.adjectiveId] : undefined;
                const showItemSketch =
                  done || it.levelAtArrival === 0 || (it.levelAtArrival === 1 && peekedPicture);

                return (
                  <div
                    key={it.itemIndex}
                    className={`flex items-center justify-between gap-1 rounded-lg px-1.5 py-0.5 border ${
                      done
                        ? 'bg-[#F3FAEE] border-[#528A48]/50 text-[#2D5B26] opacity-75 line-through'
                        : 'bg-[#FAF3E3]/70 border-[#3B2316]/12'
                    }`}
                  >
                    <span
                      className={`font-display font-bold leading-tight truncate ${
                        totalCustomers >= 3 ? 'text-[11px]' : 'text-[12.5px]'
                      } ${isFocused ? 'text-[#3B2316]' : 'text-[#6A5549]'}`}
                    >
                      {showText
                        ? renderPhraseWithSmudge(itemPhrase, order.smudgedToken, isSmudgeActive)
                        : '???'}
                    </span>

                    <div className="flex items-center gap-0.5 shrink-0">
                      {done ? (
                        <Check className="w-3.5 h-3.5 text-[#528A48]" aria-hidden="true" />
                      ) : (
                        <>
                          {showItemSketch && (
                            <span className="w-5 h-5 rounded bg-white/80 p-0.5 inline-flex items-center justify-center">
                              <QuickDrawSvg
                                wordId={itWord.id}
                                variantIndex={0}
                                strokeWidth={3.2}
                                adjectiveId={
                                  itAdj?.renderMode === 'visual' ? it.adjectiveId : undefined
                                }
                              />
                            </span>
                          )}
                          {itAdj && (it.adjectiveLevelAtArrival === 0 || peekedPicture) && (
                            <AdjectiveBadge adjectiveId={itAdj.id} size="xs" />
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* Single-Item or Action Ticket Order */
            <div className="flex items-center justify-center gap-1.5 w-full">
              {showText ? (
                <span
                  className={`font-display font-bold leading-tight text-center ${
                    totalCustomers >= 3
                      ? 'text-[12px]'
                      : totalCustomers === 2
                        ? 'text-[14px]'
                        : 'text-[clamp(0.95rem,3.8vw,1.15rem)]'
                  } ${isFocused ? 'text-[#3B2316]' : 'text-[#6A5549]'}`}
                >
                  {renderPhraseWithSmudge(phraseText, order.smudgedToken, isSmudgeActive)}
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

              {(showClearSketch || showFrostedSketch) && (
                <span className="relative shrink-0 w-8 h-8 rounded-lg bg-[#FAF3E3] border border-[#3B2316]/15 p-0.5 flex items-center justify-center overflow-hidden">
                  <span
                    className={`w-full h-full flex items-center justify-center transition-all duration-300 ${
                      showFrostedSketch ? 'blur-[5px] opacity-45 scale-90' : ''
                    }`}
                  >
                    {isInfinitive && word.stampAssetPath ? (
                      <AssetImage
                        src={word.stampAssetPath}
                        alt=""
                        className="w-full h-full object-contain"
                        fallback={
                          <QuickDrawSvg wordId={word.id} variantIndex={0} strokeWidth={3.4} />
                        }
                      />
                    ) : (
                      <QuickDrawSvg
                        wordId={word.id}
                        variantIndex={0}
                        strokeWidth={3.4}
                        adjectiveId={
                          showClearAdjBadge && adjSpec?.renderMode === 'visual'
                            ? order.adjectiveId
                            : undefined
                        }
                      />
                    )}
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
            </div>
          )}

          {/* Rain-smudge swipe hint + accessible wipe button (WCAG 2.5.1) */}
          {isSmudgeActive && (
            <div className="flex items-center justify-center gap-1.5 pt-0.5">
              <span className="text-[9.5px] font-extrabold text-[#2E5B88]">
                Swipe bubble to wipe
              </span>
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onWipeSmudge();
                }}
                className="min-w-[24px] min-h-[24px] rounded-full bg-[#D9ECFA] border border-[#2E5B88] text-[#2E5B88] px-1.5 py-0.5 text-[9.5px] font-black inline-flex items-center gap-0.5 active:scale-95"
                aria-label="Wipe rain droplets off speech bubble"
              >
                <Droplets className="w-2.5 h-2.5" aria-hidden="true" />
                <span>Wipe</span>
              </button>
            </div>
          )}

          {/* Ferry missed gentle message */}
          {ferryHornMissed && ferryPopMessage && isAsking && (
            <p className="text-[9.5px] font-bold text-[#2E5B88] text-center leading-tight">
              ⛴ {ferryPopMessage}
            </p>
          )}

          {/* Capitan Salvo's green parrot echo chip */}
          {order.parrotEchoWord && isAsking && showText && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF5E6] border border-[#5B7A47]/45 px-1.5 py-0 text-[9px] font-extrabold text-[#3E5C2F]">
              🦜 “{order.parrotEchoWord}!”
            </span>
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

function deliveredIndicesIncludes(list: number[], idx: number): boolean {
  return list.includes(idx);
}
