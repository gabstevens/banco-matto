import { assetUrl } from '../../utils/assetUrl';

interface CeramicWallProps {
  progressRatio: number; // 0 (morning) -> 1 (golden sunset)
}

export function CeramicWall({ progressRatio }: CeramicWallProps) {
  // Subtle morning -> sunlit midday -> golden hour piazza warmth overlay
  const daylightWash =
    progressRatio < 0.45
      ? 'linear-gradient(180deg, rgba(255, 250, 238, 0.08) 0%, rgba(255, 245, 224, 0.14) 100%)'
      : progressRatio < 0.8
        ? 'linear-gradient(180deg, rgba(255, 240, 212, 0.14) 0%, rgba(250, 226, 188, 0.18) 100%)'
        : 'linear-gradient(180deg, rgba(242, 168, 108, 0.24) 0%, rgba(235, 148, 92, 0.22) 100%)';

  return (
    <div
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {/* Hand-illustrated Italian piazza market backdrop */}
      <img
        src={assetUrl('/images/piazza-bg.webp')}
        alt=""
        className="w-full h-full object-cover object-[center_26%]"
      />

      {/* Daylight progression & gentle warm contrast wash */}
      <div
        className="absolute inset-0 transition-colors duration-700"
        style={{ background: daylightWash }}
      />

      {/* Left & right hand-illustrated wooden stall frame posts */}
      <div className="wood-beam absolute top-0 bottom-0 left-0 w-2 sm:w-2.5 border-r-2 shadow-md" />
      <div className="wood-beam absolute top-0 bottom-0 right-0 w-2 sm:w-2.5 border-l-2 shadow-md" />
    </div>
  );
}
