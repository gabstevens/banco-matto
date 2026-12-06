interface CounterTrinketProps {
  equippedTrinket: string;
}

export function CounterTrinket({ equippedTrinket }: CounterTrinketProps) {
  if (equippedTrinket === 'trinket-none') return null;

  return (
    <div
      className="pointer-events-none select-none flex items-end"
      aria-hidden="true"
    >
      {equippedTrinket === 'trinket-basil' && (
        <svg viewBox="0 0 48 48" className="w-10 h-10 drop-shadow-xs">
          <path d="M13 26h22l-3 17H16z" fill="#C45D3E" stroke="#2C1D16" strokeWidth="2" />
          <rect x="11" y="23" width="26" height="5" rx="2" fill="#D56C4B" stroke="#2C1D16" strokeWidth="2" />
          <ellipse cx="18" cy="17" rx="7" ry="5" transform="rotate(-25 18 17)" fill="#4E8447" stroke="#2C1D16" strokeWidth="1.8" />
          <ellipse cx="30" cy="17" rx="7" ry="5" transform="rotate(25 30 17)" fill="#5B9852" stroke="#2C1D16" strokeWidth="1.8" />
          <ellipse cx="24" cy="12" rx="5.5" ry="7" fill="#63A359" stroke="#2C1D16" strokeWidth="1.8" />
        </svg>
      )}
      {equippedTrinket === 'trinket-moka' && (
        <svg viewBox="0 0 48 48" className="w-10 h-10 drop-shadow-xs">
          <path d="M16 42h16l-2-13H18z" fill="#AEB7BF" stroke="#2C1D16" strokeWidth="2" />
          <path d="M18 29h12l3-15H15z" fill="#CBD3DA" stroke="#2C1D16" strokeWidth="2" />
          <path d="M15 14h18l-9-5z" fill="#9AA3AB" stroke="#2C1D16" strokeWidth="2" />
          <circle cx="24" cy="7.5" r="2.2" fill="#2C1D16" />
          <path d="M32 18c5 0 5 8 1 10" fill="none" stroke="#2C1D16" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )}
      {equippedTrinket === 'trinket-lemons' && (
        <svg viewBox="0 0 48 48" className="w-10 h-10 drop-shadow-xs">
          <ellipse cx="18" cy="24" rx="7" ry="5.5" fill="#F2C83B" stroke="#2C1D16" strokeWidth="1.8" />
          <ellipse cx="29" cy="23" rx="7" ry="5.5" fill="#ECC233" stroke="#2C1D16" strokeWidth="1.8" />
          <ellipse cx="24" cy="18" rx="6.5" ry="5" fill="#F7D654" stroke="#2C1D16" strokeWidth="1.8" />
          <path d="M10 26h28l-4 15H14z" fill="#B57E46" stroke="#2C1D16" strokeWidth="2" />
        </svg>
      )}
      {equippedTrinket === 'trinket-espresso' && (
        <svg viewBox="0 0 52 52" className="w-11 h-11 drop-shadow-xs">
          <rect x="8" y="14" width="32" height="30" rx="5" fill="#D49A3A" stroke="#2C1D16" strokeWidth="2.2" />
          <rect x="13" y="25" width="22" height="14" rx="2" fill="#FFF2DC" stroke="#2C1D16" strokeWidth="1.8" />
          <rect x="19" y="18" width="10" height="7" fill="#5C3824" stroke="#2C1D16" strokeWidth="1.8" />
          <path d="M29 22h11" stroke="#2C1D16" strokeWidth="2.6" strokeLinecap="round" />
          <rect x="14" y="32" width="8" height="6" rx="1.5" fill="#FFFDF7" stroke="#2C1D16" strokeWidth="1.5" />
        </svg>
      )}
    </div>
  );
}
