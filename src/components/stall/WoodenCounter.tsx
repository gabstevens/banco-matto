import { Pause, X } from 'lucide-react';
import { ADJECTIVES, ADJECTIVES_BY_ID } from '../../data/adjectives';
import { getWoodTheme } from '../../data/upgrades';
import type { ActiveCustomer, CounterItem } from '../../types/game';
import { AdjectiveBadge } from '../sketch/AdjectiveBadge';
import { ComeBell } from './ComeBell';
import { CounterTrinket } from './CounterTrinket';
import { MajolicaFrieze } from './MajolicaFrieze';
import { PaperSlipItem } from './PaperSlipItem';

interface WoodenCounterProps {
  activeCustomers: ActiveCustomer[];
  focusedOrderId: string | null;
  items: CounterItem[];
  activeDragSlotId: string | null;
  equippedTiles: string;
  equippedWood: string;
  equippedTrinket: string;
  bellRinging: boolean;
  registerOpen: boolean;
  stage: 1 | 2 | 3;
  selectedBrushAdjectiveId: string | null;
  onSelectBrush: (adjId: string | null) => void;
  onFocusCustomer: (orderId: string) => void;
  onRingSlowBell: () => void;
  onStartDrag: (
    e: React.PointerEvent<HTMLButtonElement>,
    item: { slotId: string; wordId: string; variantIndex: number },
  ) => void;
}

export function WoodenCounter({
  activeCustomers,
  focusedOrderId,
  items,
  activeDragSlotId,
  equippedTiles,
  equippedWood,
  equippedTrinket,
  bellRinging,
  registerOpen,
  stage,
  selectedBrushAdjectiveId,
  onSelectBrush,
  onFocusCustomer,
  onRingSlowBell,
  onStartDrag,
}: WoodenCounterProps) {
  const ordered = [...activeCustomers].sort((a, b) => a.lane - b.lane);
  const hasPluralOrder = activeCustomers.some(
    (c) => (c.status === 'waiting' || c.status === 'wrong') && c.order.quantity > 1,
  );

  const woodTheme = getWoodTheme(equippedWood);

  const activeBrushSpec = selectedBrushAdjectiveId
    ? ADJECTIVES_BY_ID[selectedBrushAdjectiveId]
    : undefined;

  return (
    <section
      aria-label="Wooden market counter"
      className="relative z-20 w-full shrink-0 select-none"
    >
      {/* Upper Wooden Counter Ledge: Come? Bell + Integrated Patience Bars + Counter Trinket */}
      <div
        className="px-2.5 py-1.5 flex items-center gap-2 border-y-[2.5px] shadow-[inset_0_2px_0_rgba(255,232,194,0.42),inset_0_-3px_6px_rgba(59,35,22,0.25)]"
        style={{
          background: woodTheme.ledgeBg,
          borderColor: woodTheme.borderColor,
        }}
      >
        <ComeBell ringing={bellRinging} onRingSlow={onRingSlowBell} />

        {/* Recessed espresso-bordered pill Patience Bars aligned to waiting customers */}
        <div className="flex-1 min-w-0 flex items-center justify-center gap-2">
          {ordered.map((c) => {
            const ratio = Math.max(
              0,
              Math.min(1, c.patienceMs / Math.max(1, c.maxPatienceMs)),
            );
            const isFocused = c.order.orderId === focusedOrderId;
            const fillColor =
              ratio > 0.5
                ? '#68A84F'
                : ratio > 0.25
                  ? '#E5A932'
                  : '#D05B3E';

            return (
              <button
                key={c.order.orderId}
                type="button"
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => onFocusCustomer(c.order.orderId)}
                className={`flex-1 max-w-[96px] h-4 rounded-full bg-[#4F3220] border-2 p-0.5 flex items-center transition-transform ${
                  isFocused
                    ? 'border-[#FFF8E7] scale-105 shadow-xs'
                    : 'border-[#3B2316] opacity-90'
                }`}
                role="progressbar"
                aria-label="Customer patience"
                aria-valuenow={Math.round(ratio * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className="w-full h-full rounded-full overflow-hidden flex items-center bg-[#3B2316]/60">
                  <div
                    className={`h-full rounded-full transition-[width,background-color] duration-150 ${
                      ratio <= 0.25 && !registerOpen ? 'animate-pulse' : ''
                    }`}
                    style={{
                      width: `${Math.round(ratio * 100)}%`,
                      backgroundColor: fillColor,
                      opacity: registerOpen ? 0.65 : 1,
                    }}
                  />
                </div>
                {registerOpen && (
                  <Pause
                    className="w-2.5 h-2.5 text-[#FFE08A] ml-0.5 shrink-0"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        <CounterTrinket equippedTrinket={equippedTrinket} />
      </div>

      {/* Majolica Ceramic Tile Frieze & Foreground Serving Tray (hidden while typing so keyboard fits cleanly) */}
      {!registerOpen && (
        <>
          <MajolicaFrieze equippedTiles={equippedTiles} />

          <div className="px-4 py-1.5" style={{ backgroundColor: woodTheme.skirtBg }}>
            {/* Stage 3 Tactile Visual Modifier Stamps Tray (zero Italian spoiler) */}
            {stage >= 3 && (
              <div className="mb-1.5">
                <div className="flex items-center justify-between px-0.5 mb-1">
                  <span
                    className="text-[10px] font-extrabold uppercase tracking-wider"
                    style={{ color: woodTheme.hintText }}
                  >
                    {activeBrushSpec
                      ? `${activeBrushSpec.en.charAt(0).toUpperCase()}${activeBrushSpec.en.slice(1)} — tap a slip`
                      : 'Modifier stamps · slide →'}
                  </span>
                  {activeBrushSpec && (
                    <button
                      type="button"
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={() => onSelectBrush(null)}
                      className="inline-flex items-center gap-0.5 rounded-full bg-[#3B2316] border border-[#8C583A] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[#FFE08A] active:scale-95"
                      aria-label="Cancel selected modifier stamp"
                    >
                      <X className="w-2.5 h-2.5" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>

                <div
                  className="chip-scroller items-center pb-0.5"
                  role="toolbar"
                  aria-label="Counter modifier stamps"
                >
                  {ADJECTIVES.map((adj, idx) => {
                    const active = selectedBrushAdjectiveId === adj.id;
                    const prevCat = idx > 0 ? ADJECTIVES[idx - 1].category : adj.category;
                    return (
                      <div key={adj.id} className="flex items-center gap-1.5">
                        {idx > 0 && prevCat !== adj.category && (
                          <span
                            className="w-px h-5 bg-[#8C583A]/70 shrink-0"
                            aria-hidden="true"
                          />
                        )}
                        <button
                          type="button"
                          onPointerDown={(e) => e.preventDefault()}
                          onClick={() => onSelectBrush(adj.id)}
                          aria-pressed={active}
                          aria-label={`Modifier stamp: ${adj.en}`}
                          className={`w-8 h-8 rounded-xl border-2 flex items-center justify-center transition-transform active:scale-95 ${
                            active
                              ? 'bg-[#FFE08A] border-[#FFF8E7] scale-105 ring-2 ring-[#C45D3E]'
                              : 'bg-[#FFFDF5] border-[#3B2316]/75 hover:bg-[#FAF0DB]'
                          }`}
                        >
                          <AdjectiveBadge adjectiveId={adj.id} size="sm" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {hasPluralOrder && !selectedBrushAdjectiveId && (
              <p
                className="text-[10px] font-extrabold text-center mb-1 opacity-90"
                style={{ color: woodTheme.hintText }}
              >
                Tap a slip to duplicate · Drag one by one
              </p>
            )}

            <div
              className="rounded-2xl border-2 p-2 shadow-[inset_0_2px_0_rgba(255,235,200,0.35),inset_0_-5px_10px_rgba(59,35,22,0.3),0_5px_12px_rgba(59,35,22,0.22)]"
              style={{
                background: woodTheme.trayBg,
                borderColor: woodTheme.borderColor,
              }}
            >
              <div className="grid grid-cols-3 gap-2">
                {items.map((item, idx) => (
                  <PaperSlipItem
                    key={item.slotId}
                    item={item}
                    index={idx}
                    isBeingDragged={activeDragSlotId === item.slotId}
                    brushArmed={Boolean(selectedBrushAdjectiveId)}
                    compactHeight={stage >= 3}
                    onPointerDown={(e) =>
                      onStartDrag(e, {
                        slotId: item.slotId,
                        wordId: item.wordId,
                        variantIndex: item.variantIndex,
                      })
                    }
                  />
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
