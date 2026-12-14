interface MajolicaFriezeProps {
  equippedTiles: string;
}

type TileMotif = 'rosette' | 'harlequin' | 'arches' | 'botanical' | 'waves' | 'stars';

interface TileTheme {
  bg: string;
  petal: string;
  diamond: string;
  center: string;
  rim: string;
  motif: TileMotif;
}

const TILE_THEMES: Record<string, TileTheme> = {
  'tiles-stucco': {
    bg: '#FDF7E7',
    petal: '#C8603C',
    diamond: '#3A7298',
    center: '#E5A932',
    rim: '#4E7B52',
    motif: 'rosette',
  },
  'tiles-vietri': {
    bg: '#FFF8DE',
    petal: '#E5A932',
    diamond: '#C8603C',
    center: '#3A7298',
    rim: '#A16C09',
    motif: 'rosette',
  },
  'tiles-circo': {
    bg: '#FFF5E0',
    petal: '#B84438',
    diamond: '#2E5B88',
    center: '#F2C34B',
    rim: '#3B2316',
    motif: 'harlequin',
  },
  'tiles-stazione': {
    bg: '#F3EFE4',
    petal: '#3D5B78',
    diamond: '#E2A83E',
    center: '#C45D3E',
    rim: '#273A4E',
    motif: 'arches',
  },
  'tiles-sicily': {
    bg: '#FBF7E9',
    petal: '#4E7B52',
    diamond: '#C8603C',
    center: '#ECC233',
    rim: '#3B2316',
    motif: 'botanical',
  },
  'tiles-portico': {
    bg: '#EAE4D8',
    petal: '#5E6E7E',
    diamond: '#E2A83E',
    center: '#C8603C',
    rim: '#37424D',
    motif: 'arches',
  },
  'tiles-positano': {
    bg: '#F2F8FC',
    petal: '#2E6A94',
    diamond: '#569BC0',
    center: '#E8B84B',
    rim: '#1E4663',
    motif: 'waves',
  },
  'tiles-ulivi': {
    bg: '#FBF8F0',
    petal: '#5B7A47',
    diamond: '#A8B87E',
    center: '#E2A83E',
    rim: '#3D5430',
    motif: 'botanical',
  },
  'tiles-stelle': {
    bg: '#1B2D4B',
    petal: '#2C4670',
    diamond: '#F2C96B',
    center: '#FFF3C4',
    rim: '#D49A3A',
    motif: 'stars',
  },
};

export function MajolicaFrieze({ equippedTiles }: MajolicaFriezeProps) {
  const t = TILE_THEMES[equippedTiles] ?? TILE_THEMES['tiles-stucco'];
  const patternId = `majolica-${equippedTiles}`;

  return (
    <div
      className="relative w-full h-9 sm:h-10 border-b-2 border-[#3B2316] overflow-hidden select-none shrink-0"
      aria-hidden="true"
    >
      <svg className="w-full h-full" preserveAspectRatio="none">
        <defs>
          <pattern
            id={patternId}
            width="40"
            height="40"
            patternUnits="userSpaceOnUse"
          >
            <rect width="40" height="40" fill={t.bg} />

            {t.motif === 'rosette' && (
              <>
                <circle cx="0" cy="0" r="10" fill={t.petal} opacity="0.88" />
                <circle cx="40" cy="0" r="10" fill={t.petal} opacity="0.88" />
                <circle cx="0" cy="40" r="10" fill={t.petal} opacity="0.88" />
                <circle cx="40" cy="40" r="10" fill={t.petal} opacity="0.88" />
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
              </>
            )}

            {t.motif === 'harlequin' && (
              <>
                <polygon points="20,2 38,20 20,38 2,20" fill={t.petal} opacity="0.9" stroke={t.rim} strokeWidth="1" />
                <polygon points="20,10 30,20 20,30 10,20" fill={t.diamond} stroke={t.rim} strokeWidth="0.9" />
                <circle cx="20" cy="20" r="3.8" fill={t.center} stroke={t.rim} strokeWidth="0.9" />
                <circle cx="0" cy="0" r="5" fill={t.center} />
                <circle cx="40" cy="0" r="5" fill={t.center} />
                <circle cx="0" cy="40" r="5" fill={t.center} />
                <circle cx="40" cy="40" r="5" fill={t.center} />
              </>
            )}

            {t.motif === 'arches' && (
              <>
                <path
                  d="M4 38 V18 A16 16 0 0 1 36 18 V38 Z"
                  fill={t.petal}
                  opacity="0.9"
                  stroke={t.rim}
                  strokeWidth="1.1"
                />
                <path
                  d="M11 38 V20 A9 9 0 0 1 29 20 V38 Z"
                  fill={t.bg}
                  stroke={t.diamond}
                  strokeWidth="1.4"
                />
                <circle cx="20" cy="18" r="3.5" fill={t.diamond} stroke={t.rim} strokeWidth="0.9" />
                <circle cx="6" cy="6" r="2.2" fill={t.center} />
                <circle cx="34" cy="6" r="2.2" fill={t.center} />
              </>
            )}

            {t.motif === 'botanical' && (
              <>
                <ellipse cx="20" cy="10" rx="4.2" ry="7.5" fill={t.petal} stroke={t.rim} strokeWidth="0.8" />
                <ellipse cx="20" cy="30" rx="4.2" ry="7.5" fill={t.petal} stroke={t.rim} strokeWidth="0.8" />
                <ellipse cx="10" cy="20" rx="7.5" ry="4.2" fill={t.diamond} stroke={t.rim} strokeWidth="0.8" />
                <ellipse cx="30" cy="20" rx="7.5" ry="4.2" fill={t.diamond} stroke={t.rim} strokeWidth="0.8" />
                <circle cx="20" cy="20" r="4.5" fill={t.center} stroke={t.rim} strokeWidth="1" />
                <circle cx="6" cy="6" r="2.3" fill={t.petal} opacity="0.7" />
                <circle cx="34" cy="6" r="2.3" fill={t.petal} opacity="0.7" />
                <circle cx="6" cy="34" r="2.3" fill={t.petal} opacity="0.7" />
                <circle cx="34" cy="34" r="2.3" fill={t.petal} opacity="0.7" />
              </>
            )}

            {t.motif === 'waves' && (
              <>
                <path d="M0 14 Q10 4 20 14 T40 14 V26 Q30 16 20 26 T0 26 Z" fill={t.petal} opacity="0.88" />
                <path d="M0 28 Q10 18 20 28 T40 28 V40 H0 Z" fill={t.diamond} opacity="0.85" />
                <circle cx="10" cy="9" r="2.2" fill={t.center} />
                <circle cx="30" cy="9" r="2.2" fill={t.center} />
                <circle cx="20" cy="21" r="2.2" fill={t.bg} />
              </>
            )}

            {t.motif === 'stars' && (
              <>
                <path
                  d="M20 4 L23.8 16.2 L36 20 L23.8 23.8 L20 36 L16.2 23.8 L4 20 L16.2 16.2 Z"
                  fill={t.diamond}
                  stroke={t.rim}
                  strokeWidth="0.8"
                />
                <circle cx="20" cy="20" r="3.4" fill={t.center} />
                <circle cx="6" cy="6" r="1.8" fill={t.center} opacity="0.85" />
                <circle cx="34" cy="6" r="1.8" fill={t.center} opacity="0.85" />
                <circle cx="6" cy="34" r="1.8" fill={t.center} opacity="0.85" />
                <circle cx="34" cy="34" r="1.8" fill={t.center} opacity="0.85" />
              </>
            )}

            <rect
              x="0.5"
              y="0.5"
              width="39"
              height="39"
              fill="none"
              stroke={t.motif === 'stars' ? '#D49A3A' : '#3B2316'}
              strokeOpacity="0.28"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
}
