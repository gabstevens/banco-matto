import { motion } from 'motion/react';
import { ADJECTIVES_BY_ID } from '../../data/adjectives';
import { CATALOG_BY_ID } from '../../store/useGameStore';

interface QuickDrawSvgProps {
  wordId: string;
  variantIndex?: number;
  animate?: boolean;
  strokeWidth?: number;
  color?: string;
  steam?: boolean;
  adjectiveId?: string;
  className?: string;
}

export function QuickDrawSvg({
  wordId,
  variantIndex = 0,
  animate = false,
  strokeWidth,
  color,
  steam,
  adjectiveId,
  className = 'w-full h-full',
}: QuickDrawSvgProps) {
  const word = CATALOG_BY_ID[wordId];
  if (!word || word.variants.length === 0) return null;

  const adjSpec = adjectiveId ? ADJECTIVES_BY_ID[adjectiveId] : undefined;
  const resolvedColor = color ?? adjSpec?.inkColor ?? '#2C1E16';
  const showSteam = steam ?? adjSpec?.effect === 'steam';
  const scale = adjSpec?.scale ?? 1;

  const resolvedVariantIdx = variantIndex % word.variants.length;
  const paths = word.variants[resolvedVariantIdx] ?? word.variants[0];
  const viewBox =
    word.variantViewBoxes?.[resolvedVariantIdx] ?? word.viewBox ?? '0 0 100 100';
  const vbParts = viewBox.split(/\s+/).map(Number);
  const vbX = Number.isFinite(vbParts[0]) ? vbParts[0] : 0;
  const vbY = Number.isFinite(vbParts[1]) ? vbParts[1] : 0;
  const vbW = Number.isFinite(vbParts[2]) && vbParts[2] > 0 ? vbParts[2] : 100;
  const vbH = Number.isFinite(vbParts[3]) && vbParts[3] > 0 ? vbParts[3] : 100;
  const vbCx = vbX + vbW / 2;
  const vbCy = vbY + vbH / 2;

  const baseStroke =
    word.variantStrokeWidths?.[resolvedVariantIdx] ?? word.strokeWidth ?? 60;
  const resolvedStroke =
    strokeWidth !== undefined ? strokeWidth * (vbW / 100) : baseStroke;
  const u = vbW / 100;

  return (
    <svg
      viewBox={viewBox}
      className={`${className} overflow-visible`}
      aria-hidden="true"
      fill="none"
    >
      {/* Color wash backdrop */}
      {adjSpec?.category === 'color' &&
        (adjSpec.id === 'bianco' ? (
          <ellipse
            cx={vbCx}
            cy={vbCy}
            rx={vbW * 0.42}
            ry={vbH * 0.38}
            fill="#FFFFFF"
            stroke="#B7C2CE"
            strokeWidth={u * 1.4}
            opacity="0.95"
          />
        ) : (
          <ellipse
            cx={vbCx}
            cy={vbCy}
            rx={vbW * 0.42}
            ry={vbH * 0.38}
            fill={adjSpec.swatch}
            opacity="0.18"
          />
        ))}

      {/* Frosty icy halo for freddo */}
      {adjSpec?.effect === 'frost' && (
        <ellipse
          cx={vbCx}
          cy={vbCy}
          rx={vbW * 0.43}
          ry={vbH * 0.39}
          fill="#93D5F5"
          opacity="0.22"
        />
      )}

      {/* Aged sepia wash & worn creases for vecchio */}
      {adjSpec?.effect === 'sepia' && (
        <g opacity="0.65">
          <rect
            x={vbX + u * 4}
            y={vbY + u * 4}
            width={vbW - u * 8}
            height={vbH - u * 8}
            rx={u * 8}
            fill="#D4B483"
            opacity="0.24"
          />
          <path
            d={`M${vbX + u * 8} ${vbY + u * 16} L${vbX + u * 22} ${vbY + u * 6}`}
            stroke="#7A5B3E"
            strokeWidth={u * 1.3}
            strokeLinecap="round"
            strokeDasharray={`${u * 3} ${u * 2.5}`}
          />
          <path
            d={`M${vbX + vbW - u * 24} ${vbY + vbH - u * 8} L${vbX + vbW - u * 8} ${vbY + vbH - u * 20}`}
            stroke="#7A5B3E"
            strokeWidth={u * 1.3}
            strokeLinecap="round"
            strokeDasharray={`${u * 3} ${u * 2.5}`}
          />
        </g>
      )}

      {/* Main stencil ink strokes (with composable grande 1.35x / piccolo 0.6x scaling) */}
      <g
        transform={
          scale !== 1
            ? `translate(${vbCx} ${vbCy}) scale(${scale}) translate(${-vbCx} ${-vbCy})`
            : undefined
        }
      >
        {paths.map((d, idx) =>
          animate ? (
            <motion.path
              key={`${wordId}-${variantIndex}-${idx}`}
              d={d}
              stroke={resolvedColor}
              strokeWidth={resolvedStroke}
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0, opacity: 0.4 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{
                pathLength: {
                  duration: 0.32,
                  delay: Math.min(idx * 0.035, 0.42),
                  ease: 'easeOut',
                },
                opacity: {
                  duration: 0.12,
                  delay: Math.min(idx * 0.035, 0.42),
                },
              }}
            />
          ) : (
            <path
              key={`${wordId}-${variantIndex}-${idx}`}
              d={d}
              stroke={resolvedColor}
              strokeWidth={resolvedStroke}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ),
        )}
      </g>

      {/* Steam waves for caldo */}
      {showSteam && (
        <motion.g
          opacity="0.9"
          animate={{ y: [0, -u * 2.2, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <path
            d={`M${vbCx - vbW * 0.14} ${vbY + vbH * 0.22} Q${vbCx - vbW * 0.19} ${vbY + vbH * 0.14} ${vbCx - vbW * 0.13} ${vbY + vbH * 0.06}`}
            stroke="#E06D3B"
            strokeWidth={u * 2.3}
            strokeLinecap="round"
          />
          <path
            d={`M${vbCx} ${vbY + vbH * 0.2} Q${vbCx - vbW * 0.05} ${vbY + vbH * 0.12} ${vbCx + vbW * 0.01} ${vbY + vbH * 0.04}`}
            stroke="#E06D3B"
            strokeWidth={u * 2.3}
            strokeLinecap="round"
          />
          <path
            d={`M${vbCx + vbW * 0.14} ${vbY + vbH * 0.22} Q${vbCx + vbW * 0.09} ${vbY + vbH * 0.14} ${vbCx + vbW * 0.15} ${vbY + vbH * 0.06}`}
            stroke="#E06D3B"
            strokeWidth={u * 2.3}
            strokeLinecap="round"
          />
        </motion.g>
      )}

      {/* Frost crystals for freddo */}
      {adjSpec?.effect === 'frost' && (
        <g stroke="#2F80B8" strokeWidth={u * 1.9} strokeLinecap="round" opacity="0.92">
          {[
            { cx: vbX + vbW * 0.18, cy: vbY + vbH * 0.2, r: u * 6.5 },
            { cx: vbX + vbW * 0.82, cy: vbY + vbH * 0.22, r: u * 5.8 },
            { cx: vbX + vbW * 0.8, cy: vbY + vbH * 0.8, r: u * 5.2 },
          ].map((c, idx) => (
            <g key={idx}>
              <line x1={c.cx - c.r} y1={c.cy} x2={c.cx + c.r} y2={c.cy} />
              <line x1={c.cx} y1={c.cy - c.r} x2={c.cx} y2={c.cy + c.r} />
              <line
                x1={c.cx - c.r * 0.72}
                y1={c.cy - c.r * 0.72}
                x2={c.cx + c.r * 0.72}
                y2={c.cy + c.r * 0.72}
              />
              <line
                x1={c.cx - c.r * 0.72}
                y1={c.cy + c.r * 0.72}
                x2={c.cx + c.r * 0.72}
                y2={c.cy - c.r * 0.72}
              />
            </g>
          ))}
        </g>
      )}

      {/* Zig-zag crack line overlay for rotto */}
      {adjSpec?.effect === 'crack' && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path
            d={`M${vbCx + u * 12} ${vbY + vbH * 0.14} L${vbCx - u * 4} ${vbCy - u * 8} L${vbCx + u * 9} ${vbCy + u * 4} L${vbCx - u * 10} ${vbY + vbH * 0.86}`}
            stroke="#FFFDF7"
            strokeWidth={u * 5.2}
            opacity="0.88"
          />
          <path
            d={`M${vbCx + u * 12} ${vbY + vbH * 0.14} L${vbCx - u * 4} ${vbCy - u * 8} L${vbCx + u * 9} ${vbCy + u * 4} L${vbCx - u * 10} ${vbY + vbH * 0.86}`}
            stroke="#A3523B"
            strokeWidth={u * 2.8}
          />
          <path
            d={`M${vbCx - u * 2} ${vbCy - u * 6} L${vbCx - u * 18} ${vbCy - u * 1}`}
            stroke="#A3523B"
            strokeWidth={u * 2.1}
          />
        </g>
      )}

      {/* Earthy smudge blobs overlay for sporco */}
      {adjSpec?.effect === 'smudge' && (
        <g opacity="0.82">
          <ellipse
            cx={vbCx - vbW * 0.2}
            cy={vbCy + vbH * 0.16}
            rx={u * 10.5}
            ry={u * 7.5}
            fill="#7A5B3E"
          />
          <ellipse
            cx={vbCx + vbW * 0.22}
            cy={vbCy - vbH * 0.15}
            rx={u * 8.2}
            ry={u * 6.5}
            fill="#63472E"
          />
          <circle cx={vbCx + vbW * 0.12} cy={vbCy + vbH * 0.24} r={u * 5.5} fill="#8C6B4B" />
          <circle cx={vbCx - vbW * 0.26} cy={vbCy - vbH * 0.22} r={u * 4.2} fill="#7A5B3E" />
        </g>
      )}

      {/* Golden twinkle sparkles overlay for nuovo */}
      {adjSpec?.effect === 'sparkle' && (
        <motion.g
          animate={{ opacity: [0.78, 1, 0.78], scale: [0.96, 1.04, 0.96] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          style={{ transformOrigin: `${vbCx}px ${vbCy}px` }}
        >
          {[
            { cx: vbX + vbW * 0.19, cy: vbY + vbH * 0.2, s: u * 8.5 },
            { cx: vbX + vbW * 0.82, cy: vbY + vbH * 0.22, s: u * 7.5 },
            { cx: vbX + vbW * 0.8, cy: vbY + vbH * 0.8, s: u * 6.5 },
          ].map((sp, idx) => (
            <path
              key={idx}
              d={`M${sp.cx} ${sp.cy - sp.s} Q${sp.cx} ${sp.cy} ${sp.cx + sp.s} ${sp.cy} Q${sp.cx} ${sp.cy} ${sp.cx} ${sp.cy + sp.s} Q${sp.cx} ${sp.cy} ${sp.cx - sp.s} ${sp.cy} Q${sp.cx} ${sp.cy} ${sp.cx} ${sp.cy - sp.s} Z`}
              fill="#FFE066"
              stroke="#B87A14"
              strokeWidth={u * 1.4}
              strokeLinejoin="round"
            />
          ))}
        </motion.g>
      )}
    </svg>
  );
}
