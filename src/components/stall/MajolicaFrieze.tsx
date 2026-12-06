interface MajolicaFriezeProps {
  equippedTiles: string;
}

interface TileTheme {
  bg: string;
  petal: string;
  diamond: string;
  center: string;
  rim: string;
}

const TILE_THEMES: Record<string, TileTheme> = {
  // Default classic Amalfi/Roman terracotta & cobalt floral tiles matching the mockup
  'tiles-stucco': {
    bg: '#FDF7E7',
    petal: '#C8603C',
    diamond: '#3A7298',
    center: '#E5A932',
    rim: '#4E7B52',
  },
  'tiles-vietri': {
    bg: '#FFF8DE',
    petal: '#E5A932',
    diamond: '#C8603C',
    center: '#3A7298',
    rim: '#A16C09',
  },
  'tiles-positano': {
    bg: '#F2F8FC',
    petal: '#2E6A94',
    diamond: '#569BC0',
    center: '#E8B84B',
    rim: '#1E4663',
  },
  'tiles-sicily': {
    bg: '#FBF7E9',
    petal: '#4E7B52',
    diamond: '#C8603C',
    center: '#ECC233',
    rim: '#3B2316',
  },
};

export function MajolicaFrieze({ equippedTiles }: MajolicaFriezeProps) {
  const t = TILE_THEMES[equippedTiles] ?? TILE_THEMES['tiles-stucco'];

  return (
    <div
      className="relative w-full h-9 sm:h-10 border-b-2 border-[#3B2316] overflow-hidden select-none shrink-0"
      aria-hidden="true"
    >
      <svg className="w-full h-full" preserveAspectRatio="none">
        <defs>
          <pattern
            id={`majolica-${equippedTiles}`}
            width="40"
            height="40"
            patternUnits="userSpaceOnUse"
          >
            <rect width="40" height="40" fill={t.bg} />
            {/* Corner terracotta/floral quarter-medallions */}
            <circle cx="0" cy="0" r="10" fill={t.petal} opacity="0.88" />
            <circle cx="40" cy="0" r="10" fill={t.petal} opacity="0.88" />
            <circle cx="0" cy="40" r="10" fill={t.petal} opacity="0.88" />
            <circle cx="40" cy="40" r="10" fill={t.petal} opacity="0.88" />
            {/* Central star / flower rosette */}
            <path
              d="M20 7 L24 16 L33 20 L24 24 L20 33 L16 24 L7 20 L16 16 Z"
              fill={t.diamond}
              stroke="#3B2316"
              strokeWidth="1"
            />
            <path
              d="M13 13 L20 17 L27 13 L23 20 L27 27 L20 23 L13 27 L17 20 Z"
              fill={t.petal}
              opacity="0.9"
            />
            <circle cx="20" cy="20" r="4" fill={t.center} stroke="#3B2316" strokeWidth="1" />
            <circle cx="20" cy="4" r="1.6" fill={t.rim} />
            <circle cx="20" cy="36" r="1.6" fill={t.rim} />
            <circle cx="4" cy="20" r="1.6" fill={t.rim} />
            <circle cx="36" cy="20" r="1.6" fill={t.rim} />
            <rect
              x="0.5"
              y="0.5"
              width="39"
              height="39"
              fill="none"
              stroke="#3B2316"
              strokeOpacity="0.28"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#majolica-${equippedTiles})`} />
      </svg>
    </div>
  );
}
