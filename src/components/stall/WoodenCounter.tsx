import { Lock, Pause, Plus, Ship, Sparkles, Trash2, X } from 'lucide-react';
import {
  ADJECTIVES_BY_ID,
  type AdjectiveId,
  formatPrepSlotBilingual,
  formatStampTooltip,
  QUANTITY_STAMPS,
} from '../../data/adjectives';
import type { ShiftMechanicsConfig } from '../../data/campaign';
import { getWoodTheme, getWrapTheme } from '../../data/upgrades';
import type { ActiveTooltip } from '../../hooks/usePointerDrag';
import { CATALOG_BY_ID } from '../../store/useGameStore';
import type {
  ActiveCustomer,
  ArmedTool,
  PrepSlotItem,
  StampQuantity,
} from '../../types/game';
import { AdjectiveBadge } from '../sketch/AdjectiveBadge';
import { ComeBell } from './ComeBell';
import { CounterTrinket } from './CounterTrinket';
import { MajolicaFrieze } from './MajolicaFrieze';
import { PaperSlipItem } from './PaperSlipItem';

export function BoxStationIcon({
  className = 'w-7 h-6 shrink-0',
  equippedWrap = 'wrap-kraft',
}: {
  className?: string;
  equippedWrap?: string;
}) {
  const wrap = getWrapTheme(equippedWrap);
  return (
    <svg viewBox="0 0 32 28" className={className} aria-hidden="true">
      <path
        d="M5 10 L16 5 L27 10 L27 22 L16 26.5 L5 22 Z"
        fill={wrap.iconFill}
        stroke="#3B2316"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M5 10 L16 14.5 L27 10"
        fill="none"
        stroke="#3B2316"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <line x1="16" y1="14.5" x2="16" y2="26.5" stroke="#3B2316" strokeWidth="1.6" />
      <path
        d="M11 7.2 L22 12.2"
        stroke={wrap.iconStripe}
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.9"
      />
    </svg>
  );
}

interface WoodenCounterProps {
  activeCustomers: ActiveCustomer[];
  focusedOrderId: string | null;
  prepSlots: (PrepSlotItem | null)[];
  shiftAdjectiveIds: AdjectiveId[];
  unlockedShiftQuantities?: StampQuantity[];
  activeMechanics?: ShiftMechanicsConfig;
  armedTool: ArmedTool | null;
  activeDragSlotId: string | null;
  rejectedStampSlotId?: string | null;
  rejectedStampSeq?: number;
  isDraggingBox?: boolean;
  isDraggingStamp?: boolean;
  hoveredTrash: boolean;
  hoveredPrepSlotId: string | null;
  activeTooltip: ActiveTooltip | null;
  equippedTiles: string;
  equippedWood: string;
  equippedWrap?: string;
  equippedBell?: string;
  equippedTrinket: string;
  equippedSouvenir?: string;
  bellRinging: boolean;
  registerOpen: boolean;
  onSelectQuantityStamp: (qty: StampQuantity) => void;
  onSelectAdjectiveStamp: (adjId: AdjectiveId) => void;
  onToggleWrapTool: () => void;
  onToggleDiscardTool: () => void;
  onClearArmedTool: () => void;
  onFocusCustomer: (orderId: string) => void;
  onRingSlowBell: () => void;
  onOpenRegister: () => void;
  onStartPrepSlotDrag: (
    e: React.PointerEvent<HTMLButtonElement>,
    item: PrepSlotItem,
  ) => void;
  onStartBoxDrag: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onStartQuantityStampDrag: (
    e: React.PointerEvent<HTMLButtonElement>,
    qty: StampQuantity,
  ) => void;
  onStartAdjectiveStampDrag: (
    e: React.PointerEvent<HTMLButtonElement>,
    adjId: AdjectiveId,
  ) => void;
  onKeyboardActivateSlot: (item: PrepSlotItem) => void;
  onKeyboardDiscardSlot: (slotId: string) => void;
  onClearTooltip: () => void;
  registerPrepSlotDropRef: (slotId: string, el: HTMLElement | null) => void;
  registerTrashDropRef: (el: HTMLElement | null) => void;
}

function getArmedToolPrompt(armedTool: ArmedTool): string {
  if (armedTool.kind === 'quantity') {
    const qtyEntry = QUANTITY_STAMPS.find((q) => q.quantity === armedTool.quantity);
    return `Stamp ${qtyEntry?.badge ?? `×${armedTool.quantity}`} — tap a slip`;
  }
  if (armedTool.kind === 'adjective') {
    const spec = ADJECTIVES_BY_ID[armedTool.adjectiveId];
    return `Stamp ${spec ? spec.en : armedTool.adjectiveId} — tap a slip`;
  }
  if (armedTool.kind === 'wrap') {
    return 'Box — tap a slip';
  }
  return 'Trash — tap a slip';
}

export function WoodenCounter({
  activeCustomers,
  focusedOrderId,
  prepSlots,
  shiftAdjectiveIds,
  unlockedShiftQuantities = [2, 3, 4, 5],
  activeMechanics,
  armedTool,
  activeDragSlotId,
  rejectedStampSlotId = null,
  rejectedStampSeq = 0,
  isDraggingBox = false,
  isDraggingStamp = false,
  hoveredTrash,
  hoveredPrepSlotId,
  activeTooltip,
  equippedTiles,
  equippedWood,
  equippedWrap = 'wrap-kraft',
  equippedBell = 'bell-brass',
  equippedTrinket,
  equippedSouvenir = 'souvenir-none',
  bellRinging,
  registerOpen,
  onSelectQuantityStamp,
  onSelectAdjectiveStamp,
  onToggleWrapTool,
  onToggleDiscardTool,
  onClearArmedTool,
  onFocusCustomer,
  onRingSlowBell,
  onOpenRegister,
  onStartPrepSlotDrag,
  onStartBoxDrag,
  onStartQuantityStampDrag,
  onStartAdjectiveStampDrag,
  onKeyboardActivateSlot,
  onKeyboardDiscardSlot,
  onClearTooltip,
  registerPrepSlotDropRef,
  registerTrashDropRef,
}: WoodenCounterProps) {
  const ordered = [...activeCustomers].sort((a, b) => a.lane - b.lane);
  const woodTheme = getWoodTheme(equippedWood);

  const allowQuantityDrawer = activeMechanics?.allowQuantityDrawer ?? true;
  const allowAdjectiveDrawer = activeMechanics?.allowAdjectiveDrawer ?? true;

  const availableQtyStamps = QUANTITY_STAMPS.filter((q) =>
    unlockedShiftQuantities.includes(q.quantity),
  );

  let tooltipText: string | null = null;
  let tooltipAlignClass = 'left-1/2 -translate-x-1/2';
  let tooltipArrowClass = 'left-1/2 -translate-x-1/2';

  if (activeTooltip?.kind === 'prep-slot') {
    const item = prepSlots.find((s) => s?.slotId === activeTooltip.slotId) ?? null;
    const word = item ? CATALOG_BY_ID[item.wordId] : undefined;
    if (item && word) {
      tooltipText = formatPrepSlotBilingual(
        word,
        item.quantity,
        item.adjectiveId,
      ).combined;
    }
  } else if (activeTooltip?.kind === 'quantity-stamp') {
    tooltipText = formatStampTooltip({
      kind: 'quantity',
      quantity: activeTooltip.quantity,
    });
    tooltipAlignClass = 'left-1';
    tooltipArrowClass = 'left-5';
  } else if (activeTooltip?.kind === 'adjective-stamp') {
    tooltipText = formatStampTooltip({
      kind: 'adjective',
      adjectiveId: activeTooltip.adjectiveId,
    });
    tooltipAlignClass = 'right-1';
    tooltipArrowClass = 'right-5';
  }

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
        <ComeBell ringing={bellRinging} equippedBell={equippedBell} onRingSlow={onRingSlowBell} />

        <div className="flex-1 min-w-0 flex items-center justify-center gap-2">
          {ordered.map((c) => {
            const ratio = Math.max(
              0,
              Math.min(1, c.patienceMs / Math.max(1, c.maxPatienceMs)),
            );
            const isFocused = c.order.orderId === focusedOrderId;
            const isCoupleGlow =
              c.couplePartnerServed && (c.coupleGlowRemainingMs ?? 0) > 0;
            const isFerryActive = c.order.isFerryHorn && !c.ferryHornMissed;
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
                className={`relative flex-1 max-w-[96px] h-4 rounded-full bg-[#4F3220] border-2 p-0.5 flex items-center transition-transform ${
                  isCoupleGlow
                    ? 'border-[#FFE08A] ring-2 ring-[#E2A83E] scale-105'
                    : isFocused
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
                {isFerryActive && (
                  <Ship
                    className="w-2.5 h-2.5 text-[#93D5F5] ml-0.5 shrink-0"
                    aria-hidden="true"
                  />
                )}
                {isCoupleGlow && (
                  <Sparkles
                    className="w-2.5 h-2.5 text-[#FFE08A] ml-0.5 shrink-0 animate-pulse"
                    aria-hidden="true"
                  />
                )}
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

        <CounterTrinket equippedTrinket={equippedTrinket} equippedSouvenir={equippedSouvenir} />
      </div>

      {/* Majolica Ceramic Tile Frieze & Symmetrical 3-Column Assembly Workbench */}
      {!registerOpen && (
        <>
          <MajolicaFrieze equippedTiles={equippedTiles} />

          <div
            className="px-2 pt-1.5 pb-[max(0.5rem,calc(env(safe-area-inset-bottom)*0.55))]"
            style={{ backgroundColor: woodTheme.skirtBg }}
          >
            <div
              className="relative rounded-2xl border-2 p-1.5 shadow-[inset_0_2px_0_rgba(255,235,200,0.35),inset_0_-5px_10px_rgba(59,35,22,0.3),0_5px_12px_rgba(59,35,22,0.22)]"
              style={{
                background: woodTheme.trayBg,
                borderColor: woodTheme.borderColor,
              }}
            >
              {tooltipText && (
                <div
                  id="workbench-bilingual-tooltip"
                  role="tooltip"
                  className={`pointer-events-none absolute bottom-full mb-1.5 z-40 max-w-[280px] rounded-xl bg-[#2C1A10] border-2 border-[#D49A3A] px-3 py-1.5 shadow-xl text-center whitespace-nowrap ${tooltipAlignClass}`}
                >
                  <span className="block font-display font-bold text-xs text-[#FFF8E7] leading-tight">
                    {tooltipText}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`absolute -bottom-1.5 w-2.5 h-2.5 rotate-45 bg-[#2C1A10] border-r-2 border-b-2 border-[#D49A3A] ${tooltipArrowClass}`}
                  />
                </div>
              )}

              {armedTool && !tooltipText && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-30 inline-flex items-center gap-1.5 rounded-full bg-[#2C1A10] border-2 border-[#D49A3A] pl-2.5 pr-1 py-0.5 shadow-lg whitespace-nowrap">
                  <span className="text-[10px] font-extrabold text-[#FFE08A]">
                    {getArmedToolPrompt(armedTool)}
                  </span>
                  <button
                    type="button"
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={onClearArmedTool}
                    className="inline-flex items-center gap-0.5 rounded-full bg-[#4B2E1E] hover:bg-[#5E3A26] border border-[#D49A3A]/60 px-1.5 py-0.5 text-[9.5px] font-black text-[#FFF8E7] active:scale-95"
                    aria-label="Cancel armed tool"
                  >
                    <X className="w-2.5 h-2.5" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                </div>
              )}

              <div className="flex items-stretch gap-1.5">
                {/* LEFT DRAWER: Scrollable Quantity Stamps (×2–×8 as unlocked) */}
                <div className="relative w-[52px] sm:w-[58px] h-[176px] sm:h-[186px] shrink-0 rounded-xl bg-[#4B2C1B]/55 border border-[#3B2316]/60 overflow-hidden">
                  {allowQuantityDrawer && availableQtyStamps.length > 0 ? (
                    <>
                      <div
                        className="stamp-drawer-scroll h-full p-1 flex flex-col gap-1"
                        role="toolbar"
                        aria-label="Quantity stamps"
                      >
                        {availableQtyStamps.map((q) => {
                          const active =
                            armedTool?.kind === 'quantity' &&
                            armedTool.quantity === q.quantity;
                          return (
                            <button
                              key={q.quantity}
                              type="button"
                              onPointerDown={(e) =>
                                onStartQuantityStampDrag(e, q.quantity)
                              }
                              onClick={(e) => {
                                if (e.detail === 0) onSelectQuantityStamp(q.quantity);
                              }}
                              onContextMenu={(e) => e.preventDefault()}
                              aria-pressed={active}
                              aria-describedby={
                                activeTooltip?.kind === 'quantity-stamp' &&
                                activeTooltip.quantity === q.quantity
                                  ? 'workbench-bilingual-tooltip'
                                  : undefined
                              }
                              aria-label={`Quantity stamp: ${q.badge} (${q.it})`}
                              className={`stamp-drag-btn h-[39px] shrink-0 rounded-lg border-2 flex items-center justify-center transition-transform active:scale-95 ${
                                active
                                  ? 'bg-[#FFE08A] border-[#FFF8E7] ring-2 ring-[#C45D3E] shadow-md'
                                  : 'bg-[#FFFDF5] border-[#3B2316]/75 hover:bg-[#FAF0DB]'
                              }`}
                            >
                              <span className="text-[13px] font-black text-[#B23B26] leading-none">
                                {q.badge}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      {availableQtyStamps.length > 4 && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-[#3B2316]/80 to-transparent"
                        />
                      )}
                    </>
                  ) : (
                    <div
                      className="h-full flex flex-col items-center justify-center gap-1 text-[#D6C1A6]/60 px-1 text-center"
                      aria-hidden="true"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span className="text-[8.5px] font-bold uppercase tracking-wider leading-tight">
                        ×2–×8
                      </span>
                    </div>
                  )}
                </div>

                {/* CENTER PREP AREA: 1 or 2 Large Prep Slots + Box & Trash */}
                <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                  <div
                    className={
                      prepSlots.length === 1
                        ? 'flex justify-center'
                        : 'grid grid-cols-2 gap-1.5'
                    }
                  >
                    {prepSlots.map((slot, idx) => {
                      const slotWrapClass =
                        prepSlots.length === 1
                          ? 'w-full max-w-[162px] h-[118px] sm:h-[126px]'
                          : 'w-full h-[118px] sm:h-[126px]';

                      if (!slot) {
                        return (
                          <button
                            key={`empty-slot-${idx}`}
                            type="button"
                            onClick={onOpenRegister}
                            className={`${slotWrapClass} rounded-xl border-2 border-dashed border-[#FFF3DC]/60 bg-[#3B2316]/25 hover:bg-[#3B2316]/35 flex flex-col items-center justify-center gap-1 transition-colors active:scale-[0.98]`}
                            aria-label={`Empty prep slot ${idx + 1}. Tap to open Magic Register`}
                          >
                            <span className="w-7 h-7 rounded-full bg-[#FFF8E7]/20 border border-[#FFF8E7]/45 text-[#FFF8E7] flex items-center justify-center">
                              <Plus className="w-4 h-4" aria-hidden="true" />
                            </span>
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FFF3DC]/85">
                              Slot {idx + 1}
                            </span>
                          </button>
                        );
                      }

                      const isHovered = hoveredPrepSlotId === slot.slotId;
                      const dropHoverLabel: 'Box!' | 'Stamp!' | null = isHovered
                        ? isDraggingBox && !slot.isBoxed
                          ? 'Box!'
                          : isDraggingStamp
                            ? 'Stamp!'
                            : null
                        : null;

                      return (
                        <div
                          key={slot.slotId}
                          ref={(el) => registerPrepSlotDropRef(slot.slotId, el)}
                          className={slotWrapClass}
                        >
                          <PaperSlipItem
                            item={slot}
                            index={idx}
                            isBeingDragged={activeDragSlotId === slot.slotId}
                            equippedWrap={equippedWrap}
                            isToolTarget={Boolean(armedTool)}
                            isStampRejected={rejectedStampSlotId === slot.slotId}
                            rejectedSeq={rejectedStampSeq}
                            dropHoverLabel={dropHoverLabel}
                            tooltipActive={
                              activeTooltip?.kind === 'prep-slot' &&
                              activeTooltip.slotId === slot.slotId
                            }
                            onPointerDown={(e) => onStartPrepSlotDrag(e, slot)}
                            onKeyboardActivate={() => onKeyboardActivateSlot(slot)}
                            onKeyboardDiscard={() => onKeyboardDiscardSlot(slot.slotId)}
                            onKeyboardEscape={onClearTooltip}
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Bottom Station Row: Box + Trash */}
                  <div className="grid grid-cols-2 gap-1.5 h-[52px] sm:h-[54px]">
                    <button
                      type="button"
                      onPointerDown={onStartBoxDrag}
                      onClick={(e) => {
                        if (e.detail === 0) onToggleWrapTool();
                      }}
                      onContextMenu={(e) => e.preventDefault()}
                      aria-pressed={armedTool?.kind === 'wrap'}
                      aria-label="Box. Drag onto a prep slip to pack it, or tap to arm box tool"
                      className={`drag-slip rounded-xl border-2 px-2 py-1 flex items-center justify-center gap-1.5 transition-transform active:scale-95 ${
                        armedTool?.kind === 'wrap'
                          ? 'bg-[#FFE08A] border-[#FFF8E7] ring-2 ring-[#C45D3E] text-[#3B2316]'
                          : 'bg-[#F5E4C8] border-[#3B2316] hover:bg-[#FCEFD9] text-[#3B2316]'
                      }`}
                    >
                      <BoxStationIcon className="w-7 h-6 shrink-0" equippedWrap={equippedWrap} />
                      <span className="text-xs font-black text-[#3B2316]">Box</span>
                    </button>

                    <button
                      ref={registerTrashDropRef}
                      type="button"
                      onPointerDown={(e) => e.preventDefault()}
                      onClick={onToggleDiscardTool}
                      aria-pressed={armedTool?.kind === 'discard'}
                      aria-label="Trash. Drag a slip or box here to discard, or tap to arm trash tool"
                      className={`rounded-xl border-2 px-2 py-1 flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                        hoveredTrash
                          ? 'bg-[#E06D4B] border-[#FFE08A] text-white scale-105 ring-2 ring-[#FFE08A] shadow-md'
                          : armedTool?.kind === 'discard'
                            ? 'bg-[#FFE08A] border-[#FFF8E7] ring-2 ring-[#C45D3E] text-[#3B2316]'
                            : 'bg-[#4B2E1E] border-[#3B2316] hover:bg-[#5E3A26] text-[#FFF3DC]'
                      }`}
                    >
                      <Trash2
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          hoveredTrash ? '-rotate-12 scale-110' : ''
                        }`}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-black">Trash</span>
                    </button>
                  </div>
                </div>

                {/* RIGHT DRAWER: Scrollable Icon-Only Adjective Stamps (4–6 per shift) */}
                <div className="relative w-[52px] sm:w-[58px] h-[176px] sm:h-[186px] shrink-0 rounded-xl bg-[#4B2C1B]/55 border border-[#3B2316]/60 overflow-hidden">
                  {allowAdjectiveDrawer && shiftAdjectiveIds.length > 0 ? (
                    <>
                      <div
                        className="stamp-drawer-scroll h-full p-1 flex flex-col gap-1"
                        role="toolbar"
                        aria-label="Adjective stamps"
                      >
                        {shiftAdjectiveIds.map((adjId) => {
                          const adj = ADJECTIVES_BY_ID[adjId];
                          if (!adj) return null;
                          const active =
                            armedTool?.kind === 'adjective' &&
                            armedTool.adjectiveId === adj.id;
                          return (
                            <button
                              key={adj.id}
                              type="button"
                              onPointerDown={(e) =>
                                onStartAdjectiveStampDrag(e, adj.id)
                              }
                              onClick={(e) => {
                                if (e.detail === 0) onSelectAdjectiveStamp(adj.id);
                              }}
                              onContextMenu={(e) => e.preventDefault()}
                              aria-pressed={active}
                              aria-describedby={
                                activeTooltip?.kind === 'adjective-stamp' &&
                                activeTooltip.adjectiveId === adj.id
                                  ? 'workbench-bilingual-tooltip'
                                  : undefined
                              }
                              aria-label={`Adjective stamp: ${adj.ms} (${adj.en})`}
                              className={`stamp-drag-btn h-[39px] shrink-0 rounded-lg border-2 flex items-center justify-center transition-transform active:scale-95 ${
                                active
                                  ? 'bg-[#FFE08A] border-[#FFF8E7] ring-2 ring-[#C45D3E] shadow-md'
                                  : 'bg-[#FFFDF5] border-[#3B2316]/75 hover:bg-[#FAF0DB]'
                              }`}
                            >
                              <AdjectiveBadge adjectiveId={adj.id} size="sm" />
                            </button>
                          );
                        })}
                      </div>
                      {shiftAdjectiveIds.length > 4 && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-4 bg-gradient-to-t from-[#3B2316]/75 to-transparent"
                        />
                      )}
                    </>
                  ) : (
                    <div
                      className="h-full flex flex-col items-center justify-center gap-1 text-[#D6C1A6]/60 px-1 text-center"
                      aria-hidden="true"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span className="text-[8.5px] font-bold uppercase tracking-wider leading-tight">
                        Stamps
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
