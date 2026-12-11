import { motion } from 'motion/react';
import type { CustomerAppearance } from '../../types/game';

interface PaperDollSvgProps {
  appearance: CustomerAppearance;
  mood: 'neutral' | 'happy' | 'surprised' | 'sad';
  isDropHighlighted?: boolean;
  size?: 'stage' | 'lg' | 'md' | 'sm' | 'compact';
}

const SIZE_CLASSES: Record<NonNullable<PaperDollSvgProps['size']>, string> = {
  stage: 'w-[clamp(134px,35vw,166px)] h-[clamp(140px,22dvh,176px)]',
  lg: 'w-[clamp(96px,26vw,118px)] h-[clamp(102px,14dvh,128px)]',
  md: 'w-[clamp(86px,23vw,106px)] h-[clamp(92px,12.5dvh,114px)]',
  sm: 'w-[clamp(74px,21vw,94px)] h-[clamp(80px,11dvh,102px)]',
  compact: 'w-[62px] h-[68px]',
};

export function PaperDollSvg({
  appearance,
  mood,
  isDropHighlighted = false,
  size = 'lg',
}: PaperDollSvgProps) {
  const {
    skin,
    hairStyle,
    hairColor,
    outfitStyle,
    outfitColor,
    hatStyle,
    facialHair,
    eyewear,
    voiceGender,
  } = appearance;

  const hoverScale = isDropHighlighted ? 1.07 : 1;

  return (
    <motion.div
      className="relative flex items-end justify-center select-none pointer-events-none shrink-0 overflow-hidden origin-bottom"
      style={{ transformOrigin: 'bottom center' }}
      animate={
        mood === 'happy'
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
      transition={{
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
      }}
    >
      <svg
        viewBox="0 0 120 130"
        className={`drop-shadow-[0_2px_3px_rgba(59,35,22,0.22)] transition-all duration-150 ${SIZE_CLASSES[size]}`}
        aria-hidden="true"
      >
        {/* Back hair for longer styles */}
        {voiceGender === 'f' && hairStyle === 0 && (
          <path
            d="M25 56c0-28 70-28 70 0v42H25z"
            fill={hairColor}
            stroke="#3B2316"
            strokeWidth="2.6"
          />
        )}
        {voiceGender === 'f' && hairStyle === 1 && (
          <g fill={hairColor} stroke="#3B2316" strokeWidth="2.6">
            <circle cx="27" cy="46" r="11" />
            <circle cx="93" cy="46" r="11" />
          </g>
        )}
        {voiceGender === 'f' && hairStyle === 2 && (
          <circle cx="60" cy="22" r="12" fill={hairColor} stroke="#3B2316" strokeWidth="2.6" />
        )}

        {/* Outfit torso */}
        <path
          d="M19 132c2-25 16-36 41-36s39 11 41 36z"
          fill={outfitColor}
          stroke="#3B2316"
          strokeWidth="2.8"
        />

        {/* Outfit style 0: Floral Tourist Shirt + Camera */}
        {outfitStyle === 0 && (
          <g>
            <path d="M48 97l12 12 12-12" fill="none" stroke="#3B2316" strokeWidth="2.2" />
            <circle cx="34" cy="116" r="4" fill="#F2C83B" opacity="0.85" />
            <circle cx="86" cy="115" r="4" fill="#F2C83B" opacity="0.85" />
            <path d="M46 98l4 18M74 98l-4 18" stroke="#3B2316" strokeWidth="2.4" />
            <rect x="49" y="114" width="22" height="14" rx="3" fill="#4A4542" stroke="#3B2316" strokeWidth="2" />
            <circle cx="60" cy="121" r="4.2" fill="#89A7B8" stroke="#3B2316" strokeWidth="1.6" />
          </g>
        )}

        {/* Outfit style 1: Chef Coat */}
        {outfitStyle === 1 && (
          <g>
            <path d="M48 98l12 10 12-10" fill="none" stroke="#3B2316" strokeWidth="2.2" />
            <path d="M60 108v22" stroke="#3B2316" strokeWidth="2" />
            <circle cx="52" cy="116" r="2" fill="#3B2316" />
            <circle cx="68" cy="116" r="2" fill="#3B2316" />
            <circle cx="52" cy="124" r="2" fill="#3B2316" />
            <circle cx="68" cy="124" r="2" fill="#3B2316" />
          </g>
        )}

        {/* Outfit style 2: Coastal Stripes */}
        {outfitStyle === 2 && (
          <path d="M31 114h58M27 124h66" stroke="#FFF8E7" strokeWidth="3.8" strokeLinecap="round" opacity="0.9" />
        )}

        {/* Outfit style 3: Market Apron */}
        {outfitStyle === 3 && (
          <path d="M41 104h38v28H41z" fill="#FFFDF5" stroke="#3B2316" strokeWidth="2.2" />
        )}

        {/* Outfit style 4: Sleeveless V-neck (great for VIP sunglasses) */}
        {outfitStyle === 4 && (
          <path d="M47 96l13 18 13-18" fill={skin} stroke="#3B2316" strokeWidth="2.2" />
        )}

        {/* Outfit style 5: Warm Collar Scarf */}
        {outfitStyle === 5 && (
          <path d="M44 96c6 12 26 12 32 0l-8 17H52z" fill="#FFE08A" stroke="#3B2316" strokeWidth="2.2" />
        )}

        {/* Neck */}
        <rect x="52" y="81" width="16" height="17" rx="6" fill={skin} stroke="#3B2316" strokeWidth="2.6" />

        {/* Ears */}
        <circle cx="31" cy="59" r="6" fill={skin} stroke="#3B2316" strokeWidth="2.5" />
        <circle cx="89" cy="59" r="6" fill={skin} stroke="#3B2316" strokeWidth="2.5" />

        {/* Head */}
        <rect
          x="32"
          y="27"
          width="56"
          height="59"
          rx="26"
          fill={skin}
          stroke="#3B2316"
          strokeWidth="2.8"
        />

        {/* Rosy cheeks & gentle nose */}
        <ellipse cx="42" cy="64" rx="4.5" ry="2.8" fill="#E97D6B" opacity="0.38" />
        <ellipse cx="78" cy="64" rx="4.5" ry="2.8" fill="#E97D6B" opacity="0.38" />
        <path d="M59 58v5c0 1.5 2 2 3.2 1.2" fill="none" stroke="#3B2316" strokeWidth="1.9" strokeLinecap="round" opacity="0.55" />

        {/* Front hair */}
        {hairStyle === 0 && (
          <path
            d="M31 50c0-20 14-28 29-28s29 8 29 28c-8-10-18-13-29-13s-21 3-29 13z"
            fill={hairColor}
            stroke="#3B2316"
            strokeWidth="2.6"
          />
        )}
        {hairStyle === 1 && (
          <path
            d="M32 49c2-18 15-26 28-26s26 8 28 26c-12-5-20-12-28-12s-16 7-28 12z"
            fill={hairColor}
            stroke="#3B2316"
            strokeWidth="2.6"
          />
        )}
        {hairStyle === 2 && (
          <path
            d="M32 48c2-19 15-25 28-25s26 6 28 25c-11-9-45-9-56 0z"
            fill={hairColor}
            stroke="#3B2316"
            strokeWidth="2.6"
          />
        )}
        {hairStyle === 3 && (
          <path
            d="M32 50c0-18 11-27 28-27s28 9 28 27c-7-8-12-6-18-11c-8 6-22 6-38 11z"
            fill={hairColor}
            stroke="#3B2316"
            strokeWidth="2.6"
          />
        )}

        {/* Eyebrows */}
        {eyewear !== 'vip-shades' && (
          <g stroke="#3B2316" strokeWidth="2" strokeLinecap="round" opacity="0.75">
            <path d="M43 47c2.5-1.5 5.5-1.5 8 0" fill="none" />
            <path d="M69 47c2.5-1.5 5.5-1.5 8 0" fill="none" />
          </g>
        )}

        {/* Eyes or VIP dark sunglasses */}
        {eyewear === 'vip-shades' ? (
          <g>
            <rect x="36" y="48" width="21" height="13" rx="4.5" fill="#231B18" stroke="#3B2316" strokeWidth="2.3" />
            <rect x="63" y="48" width="21" height="13" rx="4.5" fill="#231B18" stroke="#3B2316" strokeWidth="2.3" />
            <path d="M57 53h6M32 52l4 1M84 53l4-1" stroke="#3B2316" strokeWidth="2.3" strokeLinecap="round" />
            <path d="M40 51l5 0M67 51l5 0" stroke="#FFF8E7" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
          </g>
        ) : (
          <g>
            {mood === 'happy' ? (
              <>
                <path d="M43 55c2-3 6-3 8 0" fill="none" stroke="#3B2316" strokeWidth="2.5" strokeLinecap="round" />
                <path d="M69 55c2-3 6-3 8 0" fill="none" stroke="#3B2316" strokeWidth="2.5" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx="47" cy="55" r="3.1" fill="#3B2316" />
                <circle cx="73" cy="55" r="3.1" fill="#3B2316" />
                <circle cx="48" cy="53.8" r="1" fill="#FFFDF7" />
                <circle cx="74" cy="53.8" r="1" fill="#FFFDF7" />
              </>
            )}
          </g>
        )}

        {/* Optional friendly moustache */}
        {facialHair === 'moustache' && (
          <path
            d="M49 69c3-4 8-3 11 0c3-3 8-4 11 0c-3 3-8 2-11 0c-3 2-8 3-11 0z"
            fill={hairColor}
            stroke="#3B2316"
            strokeWidth="1.6"
          />
        )}

        {/* Mouth */}
        {mood === 'happy' && (
          <path d="M51 70c4 6 14 6 18 0z" fill="#C45D3E" stroke="#3B2316" strokeWidth="2.2" />
        )}
        {mood === 'surprised' && (
          <ellipse cx="60" cy="72" rx="4.2" ry="5.2" fill="#C45D3E" stroke="#3B2316" strokeWidth="2.2" />
        )}
        {mood === 'sad' && (
          <path d="M53 74c4-4 10-4 14 0" fill="none" stroke="#3B2316" strokeWidth="2.3" strokeLinecap="round" />
        )}
        {mood === 'neutral' && (
          <path d="M53 71c4 3.8 10 3.8 14 0" fill="none" stroke="#3B2316" strokeWidth="2.3" strokeLinecap="round" />
        )}

        {/* Hats */}
        {hatStyle === 1 && (
          /* Woven straw sunhat with crimson ribbon */
          <g>
            <ellipse cx="60" cy="27" rx="37" ry="6.5" fill="#E8C670" stroke="#3B2316" strokeWidth="2.3" />
            <path d="M40 26c2-12 38-12 40 0z" fill="#F2D78B" stroke="#3B2316" strokeWidth="2.3" />
            <path d="M41 24h38" stroke="#C45D3E" strokeWidth="3.2" />
          </g>
        )}
        {hatStyle === 2 && (
          /* Puffy Italian Chef Toque */
          <g>
            <path
              d="M39 29h42v-8c8-2 10-13 1-16c-3-6-15-7-22-3c-7-4-19-3-22 3c-9 3-7 14 1 16z"
              fill="#FFFDF8"
              stroke="#3B2316"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <path d="M41 26h38" stroke="#3B2316" strokeWidth="1.8" />
          </g>
        )}
        {hatStyle === 3 && (
          /* Stylish piazza beret/fedora */
          <g>
            <ellipse cx="60" cy="26" rx="34" ry="6.5" fill="#4B3429" stroke="#3B2316" strokeWidth="2.3" />
            <path d="M40 26c3-13 37-13 40 0z" fill="#634537" stroke="#3B2316" strokeWidth="2.3" />
          </g>
        )}
      </svg>
    </motion.div>
  );
}
