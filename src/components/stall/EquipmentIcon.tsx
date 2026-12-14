import { EQUIPMENT_TIER_BY_ID } from '../../data/equipment';
import { AssetImage } from '../common/AssetImage';

interface EquipmentIconProps {
  tierId: string;
  className?: string;
}

export function EquipmentSvgFallback({ id }: { id: string }) {
  switch (id) {
    case 'equip-espresso-1':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <rect x="14" y="18" width="20" height="22" rx="4" fill="#F2D7A7" stroke="#3B2316" strokeWidth="2" />
          <path d="M16 18l2-5h12l2 5" fill="#C45D3E" stroke="#3B2316" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="24" cy="29" r="5" fill="#E5A932" stroke="#3B2316" strokeWidth="1.8" />
          <text x="24" y="31.5" textAnchor="middle" fontSize="7" fontWeight="900" fill="#3B2316">C</text>
        </svg>
      );
    case 'equip-espresso-2':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <path d="M14 40h16l-2-12H16z" fill="#AEB7BF" stroke="#3B2316" strokeWidth="2" />
          <path d="M16 28h12l3-13H13z" fill="#CFD7DF" stroke="#3B2316" strokeWidth="2" />
          <path d="M13 15h18l-9-5z" fill="#8B96A1" stroke="#3B2316" strokeWidth="2" />
          <path d="M29 19c4 0 4 7 1 9" fill="none" stroke="#3B2316" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="31" y="33" width="9" height="7" rx="1.5" fill="#FFFDF5" stroke="#3B2316" strokeWidth="1.8" />
        </svg>
      );
    case 'equip-espresso-3':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <rect x="8" y="13" width="32" height="27" rx="4" fill="#D49A3A" stroke="#3B2316" strokeWidth="2" />
          <rect x="13" y="23" width="22" height="12" rx="2" fill="#FFF4DF" stroke="#3B2316" strokeWidth="1.8" />
          <rect x="18" y="16" width="12" height="7" fill="#5C3824" stroke="#3B2316" strokeWidth="1.8" />
          <path d="M29 20h10" stroke="#3B2316" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="15" y="29" width="7" height="6" rx="1" fill="#FFFDF7" stroke="#3B2316" strokeWidth="1.5" />
          <rect x="26" y="29" width="7" height="6" rx="1" fill="#FFFDF7" stroke="#3B2316" strokeWidth="1.5" />
        </svg>
      );
    case 'equip-patience-1':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <ellipse cx="24" cy="17" rx="13" ry="5" fill="#E3B368" stroke="#3B2316" strokeWidth="2" />
          <path d="M15 20l-3 19M33 20l3 19M24 22v17" stroke="#8C583A" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M14 31h20" stroke="#8C583A" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'equip-patience-2':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <rect x="9" y="23" width="30" height="13" rx="6" fill="#5B7A47" stroke="#3B2316" strokeWidth="2" />
          <rect x="13" y="14" width="22" height="11" rx="5" fill="#FAF3E3" stroke="#3B2316" strokeWidth="2" />
          <circle cx="24" cy="29.5" r="2" fill="#FFE08A" stroke="#3B2316" strokeWidth="1.2" />
        </svg>
      );
    case 'equip-patience-3':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <path d="M9 31 A16 16 0 0 1 39 31 L24 34 Z" fill="#63A3C9" stroke="#3B2316" strokeWidth="2" strokeLinejoin="round" />
          <path d="M24 34 L16 19M24 34 L24 16M24 34 L32 19" stroke="#FAF3E3" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="24" cy="34" r="3" fill="#D49A3A" stroke="#3B2316" strokeWidth="1.6" />
        </svg>
      );
    case 'equip-combo-1':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <rect x="9" y="21" width="30" height="15" rx="4" fill="#5C3824" stroke="#3B2316" strokeWidth="2" />
          <rect x="12" y="17" width="24" height="9" rx="3" fill="#B23B26" stroke="#3B2316" strokeWidth="2" />
          <text x="24" y="24" textAnchor="middle" fontSize="8" fontWeight="900" fill="#FFE9AC">×7</text>
        </svg>
      );
    case 'equip-combo-2':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <rect x="11" y="11" width="26" height="5" rx="2" fill="#5C3824" stroke="#3B2316" strokeWidth="1.8" />
          <rect x="15" y="16" width="5" height="21" rx="2" fill="#E2A83E" stroke="#3B2316" strokeWidth="1.8" />
          <rect x="22" y="16" width="5" height="24" rx="2" fill="#F2C96B" stroke="#3B2316" strokeWidth="1.8" />
          <rect x="29" y="16" width="5" height="18" rx="2" fill="#D49A3A" stroke="#3B2316" strokeWidth="1.8" />
        </svg>
      );
    case 'equip-combo-3':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <rect x="11" y="9" width="26" height="30" rx="3" fill="#4B2C1B" stroke="#3B2316" strokeWidth="2" />
          <rect x="14" y="9" width="4" height="30" fill="#E2A83E" stroke="#3B2316" strokeWidth="1.5" />
          <rect x="21" y="15" width="12" height="8" rx="1.5" fill="#FFF8E7" stroke="#3B2316" strokeWidth="1.4" />
          <path d="M27 39l3-5 3 5" fill="#C45D3E" stroke="#3B2316" strokeWidth="1.4" />
        </svg>
      );
    case 'equip-audio-1':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <path d="M12 31 C16 31, 20 27, 24 22 L35 12 L38 25 L23 30 C19 32, 15 35, 11 33 Z" fill="#E2A83E" stroke="#3B2316" strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="36.5" cy="18.5" rx="3" ry="6.5" transform="rotate(-12 36.5 18.5)" fill="#5C3824" stroke="#3B2316" strokeWidth="1.6" />
        </svg>
      );
    case 'equip-audio-2':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <path d="M9 19 L24 11 L39 19 L36 35 H12 Z" fill="#3F5D73" stroke="#3B2316" strokeWidth="2" strokeLinejoin="round" />
          <path d="M13 21 L24 15 L35 21" fill="none" stroke="#FFE08A" strokeWidth="2" strokeLinecap="round" />
          <circle cx="15" cy="31" r="2" fill="#E2A83E" />
          <circle cx="24" cy="31" r="2" fill="#E2A83E" />
          <circle cx="33" cy="31" r="2" fill="#E2A83E" />
        </svg>
      );
    case 'equip-audio-3':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <rect x="11" y="28" width="26" height="11" rx="2" fill="#8C583A" stroke="#3B2316" strokeWidth="2" />
          <path d="M17 28 C17 20, 24 18, 33 11 L37 22 C28 24, 22 25, 22 28 Z" fill="#E2A83E" stroke="#3B2316" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="24" cy="33.5" r="2.2" fill="#FFE08A" stroke="#3B2316" strokeWidth="1.2" />
        </svg>
      );
    case 'equip-twists-1':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <rect x="15" y="13" width="18" height="22" rx="3" fill="#E2A83E" stroke="#3B2316" strokeWidth="2" />
          <path d="M15 19h18M15 24h18M15 29h18" stroke="#9A5B14" strokeWidth="1.8" />
          <rect x="13" y="10" width="22" height="4" rx="1.5" fill="#8C583A" stroke="#3B2316" strokeWidth="1.8" />
          <rect x="13" y="34" width="22" height="4" rx="1.5" fill="#8C583A" stroke="#3B2316" strokeWidth="1.8" />
        </svg>
      );
    case 'equip-twists-2':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <circle cx="24" cy="26" r="13" fill="#E2A83E" stroke="#3B2316" strokeWidth="2" />
          <circle cx="24" cy="26" r="9.5" fill="#FFFDF5" stroke="#3B2316" strokeWidth="1.5" />
          <path d="M24 26V19M24 26L29 29" stroke="#2E5B88" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="21" y="9" width="6" height="4" rx="1.5" fill="#D49A3A" stroke="#3B2316" strokeWidth="1.8" />
        </svg>
      );
    case 'equip-twists-3':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full">
          <path d="M24 22 C16 12, 8 15, 11 23 C13 27, 20 26, 24 23 Z" fill="#C85A32" stroke="#3B2316" strokeWidth="2" />
          <path d="M24 22 C32 12, 40 15, 37 23 C35 27, 28 26, 24 23 Z" fill="#C85A32" stroke="#3B2316" strokeWidth="2" />
          <path d="M22 25 L14 38 L20 35 L23 26 Z" fill="#E07A5F" stroke="#3B2316" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M26 25 L34 38 L28 35 L25 26 Z" fill="#E07A5F" stroke="#3B2316" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="24" cy="23" r="3.5" fill="#FFE08A" stroke="#3B2316" strokeWidth="1.8" />
        </svg>
      );
    default:
      return null;
  }
}

export function EquipmentIcon({
  tierId,
  className = 'w-11 h-11',
}: EquipmentIconProps) {
  const tier = EQUIPMENT_TIER_BY_ID[tierId];
  if (!tier) return null;

  return (
    <div
      className={`${className} rounded-xl shrink-0 border border-[#3B2316]/25 bg-[#FAF3E3] p-1 flex items-center justify-center overflow-hidden`}
    >
      <AssetImage
        src={tier.imageAssetPath}
        alt=""
        className="w-full h-full object-contain"
        fallback={<EquipmentSvgFallback id={tier.id} />}
      />
    </div>
  );
}
