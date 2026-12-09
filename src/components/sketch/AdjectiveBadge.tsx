import {
  Anchor,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  Compass,
  Droplets,
  Feather,
  Flame,
  Frown,
  KeyRound,
  Lock,
  Maximize2,
  Minimize2,
  PackageCheck,
  ScrollText,
  Smile,
  Snowflake,
  Sparkles,
  Sun,
  ThumbsDown,
  ThumbsUp,
  Unlock,
  Weight,
  XCircle,
} from 'lucide-react';
import { ADJECTIVES_BY_ID } from '../../data/adjectives';
import { AssetImage } from '../common/AssetImage';

interface AdjectiveBadgeProps {
  adjectiveId: string;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md', string> = {
  xs: 'w-4 h-4',
  sm: 'w-5 h-5',
  md: 'w-7 h-7',
};

function renderSealFallbackIcon(id: string, color: string) {
  const props = { className: 'w-[76%] h-[76%]', strokeWidth: 2.3, style: { color } };
  switch (id) {
    case 'pieno':
      return (
        <svg viewBox="0 0 24 24" className="w-[80%] h-[80%]" fill="none">
          <path d="M6 6h12l-1.5 13h-9z" stroke={color} strokeWidth="2" fill="none" />
          <path d="M6.8 10h10.4L16.5 19h-9z" fill={color} opacity="0.72" />
        </svg>
      );
    case 'vuoto':
      return (
        <svg viewBox="0 0 24 24" className="w-[80%] h-[80%]" fill="none">
          <path d="M6 6h12l-1.5 13h-9z" stroke={color} strokeWidth="2" strokeDasharray="3 2" />
        </svg>
      );
    case 'aperto':
      return <Unlock {...props} />;
    case 'chiuso':
      return <Lock {...props} />;
    case 'dolce':
      return (
        <svg viewBox="0 0 24 24" className="w-[80%] h-[80%]" fill="none">
          <path d="M5 12h14v7H5z" fill="#FCE2EC" stroke={color} strokeWidth="2" />
          <path d="M5 12c2-4 12-4 14 0" fill={color} opacity="0.45" stroke={color} strokeWidth="1.8" />
          <circle cx="12" cy="7" r="2" fill={color} />
        </svg>
      );
    case 'salato':
      return (
        <svg viewBox="0 0 24 24" className="w-[80%] h-[80%]" fill="none">
          <rect x="8" y="8" width="8" height="12" rx="2" stroke={color} strokeWidth="2" fill="#EEF3F7" />
          <path d="M9 8V5h6v3" stroke={color} strokeWidth="2" />
          <circle cx="11" cy="14" r="1" fill={color} />
          <circle cx="13.5" cy="16.5" r="1" fill={color} />
        </svg>
      );
    case 'buono':
      return <ThumbsUp {...props} />;
    case 'cattivo':
      return <ThumbsDown {...props} />;
    case 'fresco':
      return <Sparkles {...props} />;
    case 'pronto':
      return <CheckCircle2 {...props} />;
    case 'bagnato':
      return <Droplets {...props} />;
    case 'asciutto':
      return <Sun {...props} />;
    case 'pesante':
      return <Weight {...props} />;
    case 'leggero':
      return <Feather {...props} />;
    case 'pulito':
      return <PackageCheck {...props} />;
    case 'lungo':
      return (
        <svg viewBox="0 0 24 24" className="w-[80%] h-[80%]" fill="none">
          <path d="M3 12h18M6 9l-3 3 3 3M18 9l3 3-3 3" stroke={color} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'corto':
      return (
        <svg viewBox="0 0 24 24" className="w-[80%] h-[80%]" fill="none">
          <path d="M8 12h8M10 9l-2 3 2 3M14 9l2 3-2 3" stroke={color} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'alto':
      return <ArrowUp {...props} />;
    case 'basso':
      return <ArrowDown {...props} />;
    case 'vicino':
      return <Anchor {...props} />;
    case 'lontano':
      return <Compass {...props} />;
    case 'bello':
      return <Sparkles {...props} />;
    case 'brutto':
      return <XCircle {...props} />;
    case 'felice':
      return <Smile {...props} />;
    case 'triste':
      return <Frown {...props} />;
    case 'facile':
      return <CheckCircle2 {...props} />;
    case 'difficile':
      return <ArrowUpDown {...props} />;
    case 'libero':
      return <KeyRound {...props} />;
    default:
      return <Sparkles {...props} />;
  }
}

export function AdjectiveBadge({
  adjectiveId,
  size = 'sm',
  className = '',
}: AdjectiveBadgeProps) {
  const spec = ADJECTIVES_BY_ID[adjectiveId];
  if (!spec) return null;

  const boxClass = `inline-flex items-center justify-center shrink-0 ${SIZE_CLASSES[size]} ${className}`;

  if (spec.category === 'color') {
    return (
      <span className={boxClass} aria-hidden="true">
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <path
            d="M12 2.5C12 2.5 5.5 10.2 5.5 14.6a6.5 6.5 0 0 0 13 0C18.5 10.2 12 2.5 12 2.5Z"
            fill={spec.swatch}
            stroke="#3B2316"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle
            cx="10"
            cy="14.5"
            r="1.4"
            fill={spec.id === 'bianco' ? '#CBD5E1' : '#FFFFFF'}
            opacity="0.7"
          />
        </svg>
      </span>
    );
  }

  if (spec.id === 'grande') {
    return (
      <span className={boxClass} aria-hidden="true">
        <Maximize2 className="w-full h-full text-[#6E5494]" strokeWidth={2.5} />
      </span>
    );
  }

  if (spec.id === 'piccolo') {
    return (
      <span className={boxClass} aria-hidden="true">
        <Minimize2 className="w-full h-full text-[#4C7C8A]" strokeWidth={2.5} />
      </span>
    );
  }

  if (spec.id === 'caldo') {
    return (
      <span className={boxClass} aria-hidden="true">
        <Flame
          className="w-full h-full text-[#E06D3B] fill-[#F59E56]"
          strokeWidth={2.2}
        />
      </span>
    );
  }

  if (spec.id === 'freddo') {
    return (
      <span className={boxClass} aria-hidden="true">
        <Snowflake className="w-full h-full text-[#3A8EC2]" strokeWidth={2.4} />
      </span>
    );
  }

  if (spec.id === 'rotto') {
    return (
      <span className={boxClass} aria-hidden="true">
        <svg viewBox="0 0 24 24" className="w-full h-full" fill="none">
          <rect
            x="3"
            y="4"
            width="18"
            height="16"
            rx="3.5"
            fill="#FFFDF5"
            stroke="#3B2316"
            strokeWidth="1.8"
          />
          <path
            d="M13.5 4.5 L10 10 L14 12.5 L9.5 19.5"
            stroke="#A3523B"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M11 10.5 L7.5 12"
            stroke="#A3523B"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </svg>
      </span>
    );
  }

  if (spec.id === 'sporco') {
    return (
      <span className={boxClass} aria-hidden="true">
        <svg viewBox="0 0 24 24" className="w-full h-full">
          <circle cx="9.5" cy="13.5" r="4.6" fill="#7A5B3E" opacity="0.92" />
          <circle cx="15.2" cy="10.2" r="3.4" fill="#63472E" opacity="0.92" />
          <circle cx="15.8" cy="16.4" r="2.3" fill="#8C6B4B" opacity="0.88" />
          <circle cx="6.2" cy="8.2" r="1.7" fill="#7A5B3E" opacity="0.82" />
        </svg>
      </span>
    );
  }

  if (spec.id === 'nuovo') {
    return (
      <span className={boxClass} aria-hidden="true">
        <Sparkles
          className="w-full h-full text-[#C48216] fill-[#FFE08A]"
          strokeWidth={2.2}
        />
      </span>
    );
  }

  if (spec.id === 'vecchio') {
    return (
      <span className={boxClass} aria-hidden="true">
        <ScrollText
          className="w-full h-full text-[#7A5B3E] fill-[#EAD6B4]"
          strokeWidth={2.2}
        />
      </span>
    );
  }

  // Abstract / Non-visual Seal Stamp Badges
  const sealColor = spec.inkColor ?? spec.swatch ?? '#2C1E16';
  const sealFallback = (
    <span
      className="w-full h-full rounded-md border-[1.6px] border-dashed flex items-center justify-center bg-[#FAF3E3]"
      style={{ borderColor: sealColor }}
    >
      {renderSealFallbackIcon(spec.id, sealColor)}
    </span>
  );

  return (
    <span className={boxClass} aria-hidden="true">
      {spec.sealAssetPath ? (
        <AssetImage
          src={spec.sealAssetPath}
          alt=""
          className="w-full h-full object-contain"
          fallback={sealFallback}
        />
      ) : (
        sealFallback
      )}
    </span>
  );
}
