import { motion } from 'motion/react';
import { getBellTheme } from '../../data/upgrades';

interface ComeBellProps {
  ringing: boolean;
  equippedBell?: string;
  onRingSlow: () => void;
}

export function ComeBell({
  ringing,
  equippedBell = 'bell-brass',
  onRingSlow,
}: ComeBellProps) {
  const theme = getBellTheme(equippedBell);
  const gradId = `bellDome-${equippedBell}`;

  return (
    <motion.button
      type="button"
      onPointerDown={(e) => e.preventDefault()}
      onClick={onRingSlow}
      animate={ringing ? { rotate: [-6, 8, -5, 3, 0], scale: [1, 0.94, 1.04, 1] } : {}}
      transition={{ duration: 0.36 }}
      className="relative shrink-0 -mt-3 flex items-center justify-center active:scale-95 transition-transform"
      aria-label="Come? Replay Italian phrase slowly"
    >
      <svg viewBox="0 0 64 46" className="w-[54px] h-[38px] drop-shadow-sm" aria-hidden="true">
        {/* Base */}
        <rect
          x="5"
          y="33"
          width="54"
          height="10"
          rx="4"
          fill={theme.baseColor}
          stroke={theme.strokeColor}
          strokeWidth="2.4"
        />
        {/* Bell dome */}
        <path
          d="M11 33 C11 16, 20 10, 32 10 C44 10, 53 16, 53 33 Z"
          fill={`url(#${gradId})`}
          stroke={theme.strokeColor}
          strokeWidth="2.4"
        />
        {/* Top plunger */}
        <rect
          x="28"
          y="4"
          width="8"
          height="4"
          rx="2"
          fill={theme.plungerColor}
          stroke={theme.strokeColor}
          strokeWidth="2"
        />
        <line
          x1="32"
          y1="8"
          x2="32"
          y2="11"
          stroke={theme.strokeColor}
          strokeWidth="2.4"
        />
        {/* Specular highlight */}
        <path
          d="M18 22 C19 16, 23 14, 27 13"
          fill="none"
          stroke={theme.highlightColor}
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.72"
        />
        {/* Engraved "Come?" */}
        <text
          x="32"
          y="27"
          textAnchor="middle"
          fontFamily="Nunito, sans-serif"
          fontWeight="900"
          fontSize="10.5"
          fill={theme.textColor}
        >
          Come?
        </text>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={theme.domeTop} />
            <stop offset="55%" stopColor={theme.domeMid} />
            <stop offset="100%" stopColor={theme.domeBottom} />
          </linearGradient>
        </defs>
      </svg>
    </motion.button>
  );
}
