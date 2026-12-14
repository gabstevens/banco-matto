import { STALL_UPGRADES } from '../../data/upgrades';
import { AssetImage } from '../common/AssetImage';

interface CounterTrinketProps {
  equippedTrinket: string;
  equippedSouvenir?: string;
}

export function SouvenirSvgFallback({ id }: { id: string }) {
  switch (id) {
    case 'souvenir-ch1-bell':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-xs">
          <rect x="21" y="6" width="6" height="12" rx="2.5" fill="#8C583A" stroke="#2C1D16" strokeWidth="1.8" />
          <path d="M14 34c1-10 4-16 10-16s9 6 10 16l4 4H10z" fill="#E2A83E" stroke="#2C1D16" strokeWidth="2" />
          <circle cx="24" cy="40" r="2.6" fill="#B57A14" stroke="#2C1D16" strokeWidth="1.6" />
        </svg>
      );
    case 'souvenir-ch2-pin':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-xs">
          <path d="M21 10a3 3 0 1 1 6 0c0 4 4 10 4 20c0 7-3 12-7 12s-7-5-7-12c0-10 4-16 4-20z" fill="#FAF3E3" stroke="#2C1D16" strokeWidth="2" />
          <path d="M18.5 22h11M18 28h12" stroke="#C85A32" strokeWidth="3" />
        </svg>
      );
    case 'souvenir-ch3-whistle':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-xs">
          <circle cx="19" cy="27" r="9" fill="#E2A83E" stroke="#2C1D16" strokeWidth="2" />
          <path d="M24 20h15v8H27z" fill="#D49A3A" stroke="#2C1D16" strokeWidth="2" />
          <circle cx="19" cy="27" r="3" fill="#5C3824" />
        </svg>
      );
    case 'souvenir-ch4-cruet':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-xs">
          <path d="M19 14h10l5 16c0 7-4 11-10 11s-10-4-10-11z" fill="#FAF3E3" stroke="#2C1D16" strokeWidth="2" />
          <path d="M16 29h16" stroke="#5B7A47" strokeWidth="3.5" />
          <path d="M29 19c6 0 7 9 3 13" fill="none" stroke="#2C1D16" strokeWidth="2.2" />
          <rect x="21" y="9" width="6" height="5" rx="1.5" fill="#C89B63" stroke="#2C1D16" strokeWidth="1.8" />
        </svg>
      );
    case 'souvenir-ch5-barometer':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-xs">
          <circle cx="24" cy="25" r="14" fill="#E2A83E" stroke="#2C1D16" strokeWidth="2.2" />
          <circle cx="24" cy="25" r="10" fill="#FAF3E3" stroke="#2C1D16" strokeWidth="1.6" />
          <path d="M24 25l6-5" stroke="#C85A32" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="24" cy="25" r="2" fill="#2C1D16" />
        </svg>
      );
    case 'souvenir-ch6-boat':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-xs">
          <path d="M24 10v19M24 11l11 14H24z" fill="#FAF3E3" stroke="#2C1D16" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M10 31h28l-5 9H15z" fill="#2E5B88" stroke="#2C1D16" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'souvenir-ch7-confetti':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-xs">
          <path d="M10 25h28c-2 10-7 15-14 15s-12-5-14-15z" fill="#CBD5E1" stroke="#2C1D16" strokeWidth="2" />
          <circle cx="19" cy="22" r="3" fill="#FAF3E3" stroke="#2C1D16" strokeWidth="1.4" />
          <circle cx="25" cy="20" r="3" fill="#FFE08A" stroke="#2C1D16" strokeWidth="1.4" />
          <circle cx="29" cy="23" r="3" fill="#FAF3E3" stroke="#2C1D16" strokeWidth="1.4" />
        </svg>
      );
    case 'souvenir-ch8-key':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-xs">
          <circle cx="16" cy="24" r="7.5" fill="#E2A83E" stroke="#2C1D16" strokeWidth="2" />
          <circle cx="16" cy="24" r="3" fill="#FAF3E3" stroke="#2C1D16" strokeWidth="1.6" />
          <path d="M23.5 24h16M33 24v6M38 24v5" stroke="#E2A83E" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M23.5 24h16M33 24v6M38 24v5" stroke="#2C1D16" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    default:
      return null;
  }
}

export function TrinketSvgFallback({ id }: { id: string }) {
  switch (id) {
    case 'trinket-basil':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-xs">
          <path d="M13 26h22l-3 17H16z" fill="#C45D3E" stroke="#2C1D16" strokeWidth="2" />
          <rect x="11" y="23" width="26" height="5" rx="2" fill="#D56C4B" stroke="#2C1D16" strokeWidth="2" />
          <ellipse cx="18" cy="17" rx="7" ry="5" transform="rotate(-25 18 17)" fill="#4E8447" stroke="#2C1D16" strokeWidth="1.8" />
          <ellipse cx="30" cy="17" rx="7" ry="5" transform="rotate(25 30 17)" fill="#5B9852" stroke="#2C1D16" strokeWidth="1.8" />
          <ellipse cx="24" cy="12" rx="5.5" ry="7" fill="#63A359" stroke="#2C1D16" strokeWidth="1.8" />
        </svg>
      );
    case 'trinket-moka':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-xs">
          <path d="M16 42h16l-2-13H18z" fill="#AEB7BF" stroke="#2C1D16" strokeWidth="2" />
          <path d="M18 29h12l3-15H15z" fill="#CBD3DA" stroke="#2C1D16" strokeWidth="2" />
          <path d="M15 14h18l-9-5z" fill="#9AA3AB" stroke="#2C1D16" strokeWidth="2" />
          <circle cx="24" cy="7.5" r="2.2" fill="#2C1D16" />
          <path d="M32 18c5 0 5 8 1 10" fill="none" stroke="#2C1D16" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'trinket-lemons':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-xs">
          <ellipse cx="18" cy="24" rx="7" ry="5.5" fill="#F2C83B" stroke="#2C1D16" strokeWidth="1.8" />
          <ellipse cx="29" cy="23" rx="7" ry="5.5" fill="#ECC233" stroke="#2C1D16" strokeWidth="1.8" />
          <ellipse cx="24" cy="18" rx="6.5" ry="5" fill="#F7D654" stroke="#2C1D16" strokeWidth="1.8" />
          <path d="M10 26h28l-4 15H14z" fill="#B57E46" stroke="#2C1D16" strokeWidth="2" />
        </svg>
      );
    case 'trinket-espresso':
      return (
        <svg viewBox="0 0 52 52" className="w-full h-full drop-shadow-xs">
          <rect x="8" y="14" width="32" height="30" rx="5" fill="#D49A3A" stroke="#2C1D16" strokeWidth="2.2" />
          <rect x="13" y="25" width="22" height="14" rx="2" fill="#FFF2DC" stroke="#2C1D16" strokeWidth="1.8" />
          <rect x="19" y="18" width="10" height="7" fill="#5C3824" stroke="#2C1D16" strokeWidth="1.8" />
          <path d="M29 22h11" stroke="#2C1D16" strokeWidth="2.6" strokeLinecap="round" />
          <rect x="14" y="32" width="8" height="6" rx="1.5" fill="#FFFDF7" stroke="#2C1D16" strokeWidth="1.5" />
        </svg>
      );
    case 'trinket-lantern':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-xs">
          <path d="M19 10a5 5 0 0 1 10 0" fill="none" stroke="#2C1D16" strokeWidth="2" />
          <path d="M15 15h18l-2-4H17z" fill="#C9963B" stroke="#2C1D16" strokeWidth="2" />
          <rect x="15" y="15" width="18" height="21" rx="2" fill="#FFE694" stroke="#2C1D16" strokeWidth="2" />
          <path d="M24 20c2.5 3.2 2.5 6.8 0 8.5c-2.5-1.7-2.5-5.3 0-8.5z" fill="#E67E22" />
          <rect x="13" y="36" width="22" height="5" rx="2" fill="#8C583A" stroke="#2C1D16" strokeWidth="2" />
        </svg>
      );
    case 'trinket-bouquet':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-xs">
          <path d="M16 25h16l-2.5 17h-11z" fill="#D56C4B" stroke="#2C1D16" strokeWidth="2" />
          <ellipse cx="16" cy="18" rx="6" ry="3.5" transform="rotate(-35 16 18)" fill="#5B7A47" stroke="#2C1D16" strokeWidth="1.6" />
          <ellipse cx="32" cy="18" rx="6" ry="3.5" transform="rotate(35 32 18)" fill="#5B7A47" stroke="#2C1D16" strokeWidth="1.6" />
          <circle cx="20" cy="15" r="5" fill="#FFFDF5" stroke="#2C1D16" strokeWidth="1.7" />
          <circle cx="28" cy="16" r="4.8" fill="#FCE7E1" stroke="#2C1D16" strokeWidth="1.7" />
          <circle cx="24" cy="11" r="5" fill="#FFF8E7" stroke="#2C1D16" strokeWidth="1.7" />
        </svg>
      );
    case 'trinket-trophy':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-xs">
          <path d="M15 11h18v10c0 5.5-4 10-9 10s-9-4.5-9-10z" fill="#F2C96B" stroke="#2C1D16" strokeWidth="2" />
          <path d="M15 14h-4c0 5 2 7 4 7M33 14h4c0 5-2 7-4 7" fill="none" stroke="#2C1D16" strokeWidth="2" strokeLinecap="round" />
          <rect x="21" y="31" width="6" height="6" fill="#D49A3A" stroke="#2C1D16" strokeWidth="1.8" />
          <rect x="15" y="37" width="18" height="5" rx="1.5" fill="#1B2D4B" stroke="#2C1D16" strokeWidth="2" />
          <polygon points="24,15 25.4,18.5 29,18.8 26.2,21 27,24.5 24,22.5 21,24.5 21.8,21 19,18.8 22.6,18.5" fill="#FFF8E7" />
        </svg>
      );
    default:
      return null;
  }
}

export function CounterTrinket({
  equippedTrinket,
  equippedSouvenir = 'souvenir-none',
}: CounterTrinketProps) {
  const showTrinket = Boolean(equippedTrinket && equippedTrinket !== 'trinket-none');
  const showSouvenir = Boolean(equippedSouvenir && equippedSouvenir !== 'souvenir-none');
  if (!showTrinket && !showSouvenir) return null;

  const trinketSpec = showTrinket
    ? STALL_UPGRADES.find((u) => u.id === equippedTrinket)
    : undefined;
  const souvenirSpec = showSouvenir
    ? STALL_UPGRADES.find((u) => u.id === equippedSouvenir)
    : undefined;

  return (
    <div
      className="pointer-events-none select-none flex items-end gap-1 shrink-0"
      aria-hidden="true"
    >
      {souvenirSpec && (
        <div className="w-8 h-8 -mt-1.5 flex items-end justify-center shrink-0">
          {souvenirSpec.imageAssetPath ? (
            <AssetImage
              src={souvenirSpec.imageAssetPath}
              alt={souvenirSpec.nameEn}
              className="w-full h-full object-contain drop-shadow-xs"
              fallback={<SouvenirSvgFallback id={souvenirSpec.id} />}
            />
          ) : (
            <SouvenirSvgFallback id={souvenirSpec.id} />
          )}
        </div>
      )}

      {showTrinket && (
        <div className="w-9 h-9 sm:w-10 sm:h-10 -mt-1.5 flex items-end justify-center shrink-0">
          {trinketSpec?.imageAssetPath ? (
            <AssetImage
              src={trinketSpec.imageAssetPath}
              alt={trinketSpec.nameEn}
              className="w-full h-full object-contain drop-shadow-xs"
              fallback={
                trinketSpec.chapterFinaleReward !== undefined ? (
                  <SouvenirSvgFallback id={trinketSpec.id} />
                ) : (
                  <TrinketSvgFallback id={equippedTrinket} />
                )
              }
            />
          ) : (
            <TrinketSvgFallback id={equippedTrinket} />
          )}
        </div>
      )}
    </div>
  );
}
