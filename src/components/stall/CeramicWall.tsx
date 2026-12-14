import { PIAZZAS_BY_ID } from '../../data/piazzas';
import { getWoodTheme } from '../../data/upgrades';
import type { EquippedPiazzaDecorations } from '../../types/game';
import { PiazzaBackdrop } from './PiazzaBackdrop';

interface CeramicWallProps {
  piazzaId?: string;
  equippedDecorations?: EquippedPiazzaDecorations;
  equippedWood?: string;
  progressRatio: number; // 0 (morning) -> 1 (golden sunset)
  counterFramed?: boolean;
}

export function CeramicWall({
  piazzaId = 'piazza-del-sole',
  equippedDecorations,
  equippedWood = 'wood-walnut',
  progressRatio,
  counterFramed = true,
}: CeramicWallProps) {
  const groundColor =
    PIAZZAS_BY_ID[piazzaId]?.fallbackGround ??
    PIAZZAS_BY_ID['piazza-del-sole'].fallbackGround;
  const woodTheme = getWoodTheme(equippedWood);

  return (
    <div
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
      style={{ backgroundColor: groundColor }}
      aria-hidden="true"
    >
      <div
        className={`relative w-full ${
          counterFramed ? 'h-[calc(100%-205px)]' : 'h-full'
        }`}
      >
        <PiazzaBackdrop
          piazzaId={piazzaId}
          equippedDecorations={equippedDecorations}
          progressRatio={progressRatio}
        />
      </div>

      {/* Left & right hand-illustrated stall frame posts */}
      <div
        className="absolute top-0 bottom-0 left-0 w-2 sm:w-2.5 border-r-2 shadow-md"
        style={{ background: woodTheme.beamBg, borderColor: woodTheme.borderColor }}
      />
      <div
        className="absolute top-0 bottom-0 right-0 w-2 sm:w-2.5 border-l-2 shadow-md"
        style={{ background: woodTheme.beamBg, borderColor: woodTheme.borderColor }}
      />
    </div>
  );
}
