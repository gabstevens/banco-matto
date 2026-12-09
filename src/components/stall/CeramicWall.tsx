import type { EquippedPiazzaDecorations } from '../../types/game';
import { PiazzaBackdrop } from './PiazzaBackdrop';

interface CeramicWallProps {
  piazzaId?: string;
  equippedDecorations?: EquippedPiazzaDecorations;
  progressRatio: number; // 0 (morning) -> 1 (golden sunset)
}

export function CeramicWall({
  piazzaId = 'piazza-del-sole',
  equippedDecorations,
  progressRatio,
}: CeramicWallProps) {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      <PiazzaBackdrop
        piazzaId={piazzaId}
        equippedDecorations={equippedDecorations}
        progressRatio={progressRatio}
      />

      {/* Left & right hand-illustrated wooden stall frame posts */}
      <div className="wood-beam absolute top-0 bottom-0 left-0 w-2 sm:w-2.5 border-r-2 shadow-md" />
      <div className="wood-beam absolute top-0 bottom-0 right-0 w-2 sm:w-2.5 border-l-2 shadow-md" />
    </div>
  );
}
