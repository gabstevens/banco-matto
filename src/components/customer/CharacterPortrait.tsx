import { motion, useReducedMotion } from 'motion/react';
import { CAST_BY_ID, getCharacterPortraitPath, type PortraitMood } from '../../data/cast';
import type { CustomerAppearance } from '../../types/game';
import { AssetImage } from '../common/AssetImage';
import { PaperDollSvg } from './PaperDollSvg';

interface CharacterPortraitProps {
  characterId: string;
  appearance: CustomerAppearance;
  mood: 'neutral' | 'happy' | 'surprised' | 'sad';
  isVipAudioOnly?: boolean;
  isDropHighlighted?: boolean;
  size?: 'stage' | 'lg' | 'md' | 'sm' | 'compact';
  animateMotion?: boolean;
}

const PORTRAIT_SIZE_CLASSES: Record<NonNullable<CharacterPortraitProps['size']>, string> = {
  stage: 'w-[clamp(142px,37vw,176px)] h-[clamp(142px,22.5dvh,180px)]',
  lg: 'w-[clamp(104px,28vw,128px)] h-[clamp(104px,14.5dvh,128px)]',
  md: 'w-[clamp(90px,24vw,112px)] h-[clamp(90px,13dvh,112px)]',
  sm: 'w-[clamp(78px,22vw,98px)] h-[clamp(78px,11.5dvh,98px)]',
  compact: 'w-[64px] h-[64px]',
};

export function CharacterPortrait({
  characterId,
  appearance,
  mood,
  isVipAudioOnly = false,
  isDropHighlighted = false,
  size = 'lg',
  animateMotion = true,
}: CharacterPortraitProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const member = CAST_BY_ID[characterId];
  const portraitMood: PortraitMood =
    mood === 'happy'
      ? 'happy'
      : mood === 'sad' || mood === 'surprised'
        ? 'impatient'
        : isVipAudioOnly
          ? 'vip-shades'
          : 'neutral';

  const src = getCharacterPortraitPath(characterId, portraitMood);
  const needsSvgVipOverlay =
    isVipAudioOnly && portraitMood === 'vip-shades' && !member?.hasDedicatedVipShades;
  const isCouple = Boolean(member?.isCouplePortrait);

  const fallbackEl = (
    <PaperDollSvg
      appearance={{
        ...appearance,
        eyewear: isVipAudioOnly ? 'vip-shades' : appearance.eyewear,
      }}
      mood={mood}
      isDropHighlighted={isDropHighlighted}
      size={size}
    />
  );

  const hoverScale = isDropHighlighted ? 1.07 : 1;

  const portraitBody = (
    <div
      className={`relative flex items-end justify-center ${
        isCouple && size === 'stage'
          ? 'w-[clamp(178px,48vw,224px)] h-[clamp(138px,21dvh,174px)]'
          : isCouple && size !== 'compact'
            ? 'w-[clamp(112px,30vw,144px)] h-[clamp(96px,13.5dvh,120px)]'
            : PORTRAIT_SIZE_CLASSES[size]
      }`}
    >
      <AssetImage
        src={src}
        alt={member?.nameIt ?? 'Customer'}
        decoding="async"
        className="w-full h-full object-contain object-bottom drop-shadow-[0_2px_3px_rgba(59,35,22,0.22)]"
        fallback={fallbackEl}
      />

      {/* Eye-line VIP Sunglasses overlay (aligned to ~38-42% eye band per ART_STYLE_GUIDE) */}
      {needsSvgVipOverlay && (
        <svg
          viewBox="0 0 100 100"
          className="pointer-events-none absolute inset-0 w-full h-full"
          aria-hidden="true"
        >
          <g transform="translate(0, -1)">
            <rect
              x="29"
              y="35"
              width="18"
              height="11"
              rx="3.5"
              fill="#231B18"
              stroke="#2C1E16"
              strokeWidth="2"
            />
            <rect
              x="53"
              y="35"
              width="18"
              height="11"
              rx="3.5"
              fill="#231B18"
              stroke="#2C1E16"
              strokeWidth="2"
            />
            <path
              d="M47 39h6M24 38l5 1M71 39l5-1"
              stroke="#2C1E16"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M32 38h6M56 38h6"
              stroke="#FAF3E3"
              strokeWidth="1.4"
              strokeLinecap="round"
              opacity="0.6"
            />
          </g>
        </svg>
      )}
    </div>
  );

  if (!animateMotion) {
    return (
      <div
        className="relative flex items-end justify-center select-none pointer-events-none shrink-0 origin-bottom"
        style={{ transformOrigin: 'bottom center' }}
      >
        {portraitBody}
      </div>
    );
  }

  return (
    <motion.div
      className="relative flex items-end justify-center select-none pointer-events-none shrink-0 overflow-hidden origin-bottom"
      style={{ transformOrigin: 'bottom center' }}
      animate={
        prefersReducedMotion
          ? {
              scaleX: hoverScale,
              scaleY: hoverScale,
              y: 0,
            }
          : mood === 'happy'
            ? {
                scaleX: [hoverScale, 0.97 * hoverScale, 1.02 * hoverScale, hoverScale],
                scaleY: [hoverScale, 1.06 * hoverScale, 0.98 * hoverScale, hoverScale],
                y: 0,
              }
            : mood === 'sad'
              ? {
                  scaleX: hoverScale,
                  scaleY: 0.96 * hoverScale,
                  y: 3,
                }
              : {
                  scaleX: hoverScale,
                  scaleY: [hoverScale, 1.018 * hoverScale, hoverScale],
                  y: 0,
                }
      }
      transition={
        prefersReducedMotion
          ? { duration: 0.12 }
          : {
              scaleY: {
                repeat: mood === 'happy' ? 1 : mood === 'sad' ? 0 : Infinity,
                duration: mood === 'happy' ? 0.35 : mood === 'sad' ? 0.25 : 2.8,
                ease: 'easeInOut',
              },
              scaleX: {
                repeat: mood === 'happy' ? 1 : 0,
                duration: mood === 'happy' ? 0.35 : 0.16,
                ease: 'easeInOut',
              },
              y: { duration: 0.25, ease: 'easeInOut' },
            }
      }
    >
      {portraitBody}
    </motion.div>
  );
}
