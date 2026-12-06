import {
  Flame,
  Maximize2,
  Minimize2,
  ScrollText,
  Snowflake,
  Sparkles,
} from 'lucide-react';
import { ADJECTIVES_BY_ID } from '../../data/adjectives';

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
          {/* Watercolor paint droplet / ink pot splash */}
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

  // vecchio: aged parchment scroll
  return (
    <span className={boxClass} aria-hidden="true">
      <ScrollText
        className="w-full h-full text-[#7A5B3E] fill-[#EAD6B4]"
        strokeWidth={2.2}
      />
    </span>
  );
}
