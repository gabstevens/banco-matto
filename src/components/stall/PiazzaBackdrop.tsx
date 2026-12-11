import {
  PIAZZA_DECORATIONS_BY_ID,
  PIAZZAS_BY_ID,
  type PiazzaFallbackIconKind,
} from '../../data/piazzas';
import type { EquippedPiazzaDecorations } from '../../types/game';
import { AssetImage } from '../common/AssetImage';

interface PiazzaBackdropProps {
  piazzaId: string;
  equippedDecorations?: EquippedPiazzaDecorations;
  progressRatio?: number;
  focalY?: number;
  className?: string;
}

function PiazzaBaseFallback({ piazzaId }: { piazzaId: string }) {
  const p = PIAZZAS_BY_ID[piazzaId] ?? PIAZZAS_BY_ID['piazza-del-sole'];
  return (
    <svg
      viewBox="0 0 360 640"
      preserveAspectRatio="xMidYMid slice"
      className="w-full h-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`sky-${p.id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.fallbackSkyTop} />
          <stop offset="55%" stopColor={p.fallbackSkyBottom} />
          <stop offset="100%" stopColor={p.fallbackGround} />
        </linearGradient>
      </defs>
      <rect width="360" height="640" fill={`url(#sky-${p.id})`} />
      {/* Distant Tuscan rolling hills */}
      <path
        d="M0 240 Q90 205 185 235 T360 225 L360 360 L0 360 Z"
        fill={p.isNight ? '#243C5E' : '#B7C79B'}
        opacity="0.7"
      />
      {/* Midground Italian silhouettes (lineless gouache style) */}
      <rect x="20" y="180" width="76" height="150" rx="4" fill={p.isNight ? '#2E4366' : '#EED6B0'} />
      <path d="M14 182 L58 152 L102 182 Z" fill={p.fallbackAccent} opacity="0.85" />
      <rect x="262" y="172" width="84" height="158" rx="4" fill={p.isNight ? '#293D5C' : '#E7CA9E'} />
      <path d="M256 174 L304 146 L352 174 Z" fill={p.fallbackAccent} opacity="0.82" />
      {/* Calm cobblestone / ground zone in bottom 45% */}
      <path
        d="M0 325 Q180 308 360 325 L360 640 L0 640 Z"
        fill={p.fallbackGround}
      />
      {/* Stars for night piazza */}
      {p.isNight && (
        <g fill="#FFE08A" opacity="0.85">
          <circle cx="65" cy="70" r="2" />
          <circle cx="145" cy="48" r="2.5" />
          <circle cx="225" cy="82" r="2" />
          <circle cx="295" cy="55" r="2.5" />
          <circle cx="185" cy="110" r="1.8" />
        </g>
      )}
    </svg>
  );
}

function PiazzaPropFallback({ kind, swatch }: { kind: PiazzaFallbackIconKind; swatch: string }) {
  switch (kind) {
    case 'fountain':
    case 'well':
      return (
        <svg viewBox="0 0 120 110" className="w-full h-auto drop-shadow-sm" aria-hidden="true">
          <ellipse cx="60" cy="88" rx="44" ry="14" fill="#D4C2A6" />
          <ellipse cx="60" cy="83" rx="35" ry="9" fill="#89B4C4" opacity="0.85" />
          <rect x="52" y="45" width="16" height="38" rx="4" fill="#C7B293" />
          <ellipse cx="60" cy="46" rx="22" ry="7" fill="#D8C6AA" />
          <path d="M54 34 Q60 18 66 34" stroke="#A6D4E5" strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'trees':
      return (
        <svg viewBox="0 0 100 120" className="w-full h-auto drop-shadow-sm" aria-hidden="true">
          <path d="M32 82 L68 82 L62 112 L38 112 Z" fill="#C85A32" />
          <rect x="47" y="54" width="6" height="30" fill="#7D5436" />
          <circle cx="50" cy="40" r="26" fill={swatch || '#5B7A47'} />
          <circle cx="38" cy="36" r="4" fill="#E2A83E" />
          <circle cx="58" cy="44" r="4" fill="#E2A83E" />
          <circle cx="50" cy="26" r="4" fill="#E2A83E" />
        </svg>
      );
    case 'tent':
      return (
        <svg viewBox="0 0 140 110" className="w-full h-auto drop-shadow-sm" aria-hidden="true">
          <path d="M70 14 L18 58 L122 58 Z" fill="#C85A32" />
          <path d="M70 14 L44 58 L70 58 Z" fill="#FAF3E3" opacity="0.9" />
          <path d="M70 14 L96 58 L70 58 Z" fill="#FAF3E3" opacity="0.9" />
          <rect x="24" y="58" width="92" height="42" fill="#FAF3E3" />
          <path d="M56 100 L56 68 Q70 60 84 68 L84 100 Z" fill="#5C3824" />
        </svg>
      );
    case 'arch':
      return (
        <svg viewBox="0 0 130 110" className="w-full h-auto drop-shadow-sm" aria-hidden="true">
          <path d="M22 102 V48 A43 40 0 0 1 108 48 V102" fill="none" stroke={swatch} strokeWidth="14" strokeLinecap="round" />
          <circle cx="32" cy="32" r="7" fill="#FAF3E3" />
          <circle cx="65" cy="18" r="8" fill="#E2A83E" />
          <circle cx="98" cy="32" r="7" fill="#FAF3E3" />
        </svg>
      );
    case 'lighthouse':
      return (
        <svg viewBox="0 0 90 130" className="w-full h-auto drop-shadow-sm" aria-hidden="true">
          <path d="M28 118 L36 32 H54 L62 118 Z" fill="#FAF3E3" />
          <path d="M33 65 H57 L59 83 H31 Z" fill="#2E5B88" />
          <rect x="34" y="20" width="22" height="14" rx="2" fill="#E2A83E" />
          <path d="M30 20 L45 8 L60 20 Z" fill="#C85A32" />
        </svg>
      );
    case 'clock':
      return (
        <svg viewBox="0 0 100 120" className="w-full h-auto drop-shadow-sm" aria-hidden="true">
          <rect x="30" y="24" width="40" height="88" rx="4" fill="#B8A387" />
          <circle cx="50" cy="48" r="15" fill="#FAF3E3" />
          <path d="M50 48 V39 M50 48 L57 52" stroke="#2C1E16" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'tables':
    case 'chairs':
    case 'bench':
    case 'wagons':
      return (
        <svg viewBox="0 0 120 80" className="w-full h-auto drop-shadow-sm" aria-hidden="true">
          <rect x="18" y="34" width="84" height="14" rx="4" fill={swatch} />
          <rect x="26" y="48" width="8" height="24" fill="#6E462B" />
          <rect x="86" y="48" width="8" height="24" fill="#6E462B" />
        </svg>
      );
    case 'bunting':
    case 'lanterns':
    case 'fireworks':
      return (
        <svg viewBox="0 0 160 60" className="w-full h-auto drop-shadow-sm" aria-hidden="true">
          <path d="M8 12 Q80 34 152 12" stroke="#5C3824" strokeWidth="2" fill="none" />
          {[28, 54, 80, 106, 132].map((cx, i) => (
            <circle
              key={cx}
              cx={cx}
              cy={22 + (i % 2) * 3}
              r="7"
              fill={i % 2 === 0 ? '#E2A83E' : '#C85A32'}
            />
          ))}
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 90 80" className="w-full h-auto drop-shadow-sm" aria-hidden="true">
          <ellipse cx="45" cy="46" rx="28" ry="20" fill={swatch} opacity="0.88" />
          <circle cx="34" cy="36" r="8" fill="#FAF3E3" opacity="0.7" />
        </svg>
      );
  }
}

export function PiazzaBackdrop({
  piazzaId,
  equippedDecorations = {},
  progressRatio = 0,
  focalY = 0.38,
  className = '',
}: PiazzaBackdropProps) {
  const piazza = PIAZZAS_BY_ID[piazzaId] ?? PIAZZAS_BY_ID['piazza-del-sole'];

  const slotOrder = ['landmark', 'seating', 'detail'] as const;
  const activeDecorations = slotOrder
    .map((slot) => equippedDecorations[slot])
    .filter((id): id is string => Boolean(id))
    .map((id) => PIAZZA_DECORATIONS_BY_ID[id])
    .filter((d) => Boolean(d && d.piazzaId === piazza.id));

  const daylightWash = piazza.isNight
    ? 'linear-gradient(180deg, rgba(20, 32, 54, 0.14) 0%, rgba(28, 42, 72, 0.08) 100%)'
    : progressRatio < 0.45
      ? 'linear-gradient(180deg, rgba(255, 250, 238, 0.06) 0%, rgba(255, 245, 224, 0.12) 100%)'
      : progressRatio < 0.8
        ? 'linear-gradient(180deg, rgba(255, 240, 212, 0.12) 0%, rgba(250, 226, 188, 0.18) 100%)'
        : 'linear-gradient(180deg, rgba(242, 168, 108, 0.22) 0%, rgba(235, 148, 92, 0.2) 100%)';

  const focalPct = `${Math.round(focalY * 1000) / 10}%`;

  return (
    <div
      className={`pointer-events-none relative w-full h-full overflow-hidden select-none ${className}`}
      style={{ containerType: 'size' }}
      aria-hidden="true"
    >
      {/* Locked 9:16 stage so backdrop and anchored props scale & crop identically across all aspect ratios */}
      <div
        className="absolute left-1/2 pointer-events-none"
        style={{
          width: 'max(100cqw, calc(100cqh * 9 / 16))',
          height: 'max(100cqh, calc(100cqw * 16 / 9))',
          top: focalPct,
          transform: `translate(-50%, -${focalPct})`,
        }}
      >
        <AssetImage
          src={piazza.baseAssetPath}
          alt=""
          className="w-full h-full object-cover"
          fallback={<PiazzaBaseFallback piazzaId={piazza.id} />}
        />

        {/* Equipped 3 Piazza decoration layers (landmark, seating, detail) */}
        {activeDecorations.map((dec) => {
          if (dec.renderMode === 'full-canvas' && dec.pieces[0]) {
            return (
              <AssetImage
                key={dec.id}
                src={dec.pieces[0].assetPath}
                alt=""
                className="absolute inset-0 w-full h-full object-cover"
                fallback={null}
              />
            );
          }

          return dec.pieces.map((piece, idx) => (
            <div
              key={`${dec.id}-${idx}`}
              className="absolute pointer-events-none"
              style={piece.style}
            >
              {piece.groundShadow && (
                <div
                  className="pointer-events-none absolute left-1/2 bottom-0"
                  style={{
                    width: piece.groundShadow.width ?? '96%',
                    height: piece.groundShadow.height ?? '18%',
                    transform: `translate(calc(-50% + ${piece.groundShadow.offsetX ?? '-4%'}), ${piece.groundShadow.offsetY ?? '35%'})`,
                    background: `radial-gradient(ellipse at center, rgba(58, 42, 34, ${piece.groundShadow.opacity ?? 0.32}) 0%, rgba(58, 42, 34, ${(piece.groundShadow.opacity ?? 0.32) * 0.45}) 52%, transparent 76%)`,
                  }}
                />
              )}
              <AssetImage
                src={piece.assetPath}
                alt=""
                className={`relative w-full h-auto object-contain ${
                  piece.groundShadow
                    ? ''
                    : 'drop-shadow-[0_3px_6px_rgba(44,30,22,0.18)]'
                }`}
                style={piece.filter ? { filter: piece.filter } : undefined}
                fallback={<PiazzaPropFallback kind={dec.fallbackIcon} swatch={dec.swatch} />}
              />
            </div>
          ));
        })}
      </div>

      {/* Daylight / night / storm atmosphere wash */}
      <div
        className="absolute inset-0 transition-colors duration-700"
        style={{ background: daylightWash }}
      />

      {/* Subtle rain mist overlay on Il Portico Vecchio */}
      {piazza.isRainy && (
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              'repeating-linear-gradient(108deg, transparent 0px, transparent 14px, rgba(215, 236, 250, 0.5) 14px, rgba(215, 236, 250, 0.5) 15.5px)',
          }}
        />
      )}
    </div>
  );
}
