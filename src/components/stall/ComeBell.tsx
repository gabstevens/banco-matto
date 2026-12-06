import { motion } from 'motion/react';

interface ComeBellProps {
  ringing: boolean;
  onRingSlow: () => void;
}

export function ComeBell({ ringing, onRingSlow }: ComeBellProps) {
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
        {/* Walnut wood base */}
        <rect
          x="5"
          y="33"
          width="54"
          height="10"
          rx="4"
          fill="#5C3824"
          stroke="#3B2316"
          strokeWidth="2.4"
        />
        {/* Brass dome */}
        <path
          d="M11 33 C11 16, 20 10, 32 10 C44 10, 53 16, 53 33 Z"
          fill="url(#brassDome)"
          stroke="#3B2316"
          strokeWidth="2.4"
        />
        {/* Top plunger */}
        <rect x="28" y="4" width="8" height="4" rx="2" fill="#D49A3A" stroke="#3B2316" strokeWidth="2" />
        <line x1="32" y1="8" x2="32" y2="11" stroke="#3B2316" strokeWidth="2.4" />
        {/* Specular highlight */}
        <path d="M18 22 C19 16, 23 14, 27 13" fill="none" stroke="#FFF6D6" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
        {/* Engraved "Come?" */}
        <text
          x="32"
          y="27"
          textAnchor="middle"
          fontFamily="Nunito, sans-serif"
          fontWeight="900"
          fontSize="10.5"
          fill="#3B2316"
        >
          Come?
        </text>
        <defs>
          <linearGradient id="brassDome" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F5D376" />
            <stop offset="55%" stopColor="#D69B3A" />
            <stop offset="100%" stopColor="#A97422" />
          </linearGradient>
        </defs>
      </svg>
    </motion.button>
  );
}
