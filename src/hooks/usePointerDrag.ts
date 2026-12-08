import { useCallback, useEffect, useRef, useState } from 'react';
import type { AdjectiveId } from '../data/adjectives';
import { soundEngine } from '../engine/audio';
import type { OrderQuantity, StampQuantity } from '../types/game';

export type DragKind =
  | 'prep-slot'
  | 'box-station'
  | 'quantity-stamp'
  | 'adjective-stamp';

export type ActiveTooltip =
  | { kind: 'prep-slot'; slotId: string }
  | { kind: 'quantity-stamp'; quantity: StampQuantity }
  | { kind: 'adjective-stamp'; adjectiveId: AdjectiveId };

export interface DragGhostState {
  kind: DragKind;
  slotId?: string;
  wordId?: string;
  variantIndex?: number;
  quantity?: OrderQuantity;
  adjectiveId?: string;
  isBoxed?: boolean;
  stampQuantity?: StampQuantity;
  stampAdjectiveId?: AdjectiveId;
  x: number;
  y: number;
  width: number;
  height: number;
  hoveredOrderId: string | null;
  hoveredTrash: boolean;
  hoveredPrepSlotId: string | null;
}

export interface DropTargetRect {
  id: string;
  kind: 'customer' | 'trash' | 'prep-slot';
  rect: DOMRect;
}

interface PrepSlotDragSeed {
  slotId: string;
  wordId: string;
  variantIndex: number;
  quantity: OrderQuantity;
  adjectiveId?: string;
  isBoxed: boolean;
}

interface UsePointerDragOptions {
  getDropTargets: (kind: DragKind) => DropTargetRect[];
  onTapPrepSlot: (slotId: string) => void;
  onTapBoxStation: () => void;
  onTapQuantityStamp: (quantity: StampQuantity) => void;
  onTapAdjectiveStamp: (adjectiveId: AdjectiveId) => void;
  onDeliver: (slotId: string, targetOrderId: string) => void;
  onWrapPrepSlot: (slotId: string) => void;
  onDiscardPrepSlot: (slotId: string) => void;
  onDropQuantityStamp: (slotId: string, quantity: StampQuantity) => void;
  onDropAdjectiveStamp: (slotId: string, adjectiveId: AdjectiveId) => void;
}

const DRAG_THRESHOLD_PX = 8;
const LONG_PRESS_MS = 320;
const TOOLTIP_LINGER_MS = 1300;
const HIT_PADDING_PX = 14;

export function usePointerDrag({
  getDropTargets,
  onTapPrepSlot,
  onTapBoxStation,
  onTapQuantityStamp,
  onTapAdjectiveStamp,
  onDeliver,
  onWrapPrepSlot,
  onDiscardPrepSlot,
  onDropQuantityStamp,
  onDropAdjectiveStamp,
}: UsePointerDragOptions) {
  const [ghost, setGhost] = useState<DragGhostState | null>(null);
  const [activeTooltip, setActiveTooltip] = useState<ActiveTooltip | null>(null);

  const longPressTimerRef = useRef<number | null>(null);
  const tooltipClearTimerRef = useRef<number | null>(null);

  const activeRef = useRef<{
    kind: DragKind;
    sourceEl: HTMLElement | null;
    allowVerticalScrollCancel: boolean;
    slotId?: string;
    wordId?: string;
    variantIndex?: number;
    quantity?: OrderQuantity;
    adjectiveId?: string;
    isBoxed?: boolean;
    stampQuantity?: StampQuantity;
    stampAdjectiveId?: AdjectiveId;
    pointerId: number;
    startX: number;
    startY: number;
    offsetX: number;
    offsetY: number;
    width: number;
    height: number;
    dragging: boolean;
    longPressTriggered: boolean;
  } | null>(null);

  const clearLongPressTimer = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  const clearTooltipTimers = useCallback(() => {
    if (tooltipClearTimerRef.current !== null) {
      window.clearTimeout(tooltipClearTimerRef.current);
      tooltipClearTimerRef.current = null;
    }
  }, []);

  const clearTooltip = useCallback(() => {
    clearTooltipTimers();
    setActiveTooltip(null);
  }, [clearTooltipTimers]);

  const flashTooltip = useCallback(
    (tip: ActiveTooltip, durationMs = 1600) => {
      clearTooltipTimers();
      setActiveTooltip(tip);
      tooltipClearTimerRef.current = window.setTimeout(() => {
        setActiveTooltip(null);
        tooltipClearTimerRef.current = null;
      }, durationMs);
    },
    [clearTooltipTimers],
  );

  const findHoveredTarget = useCallback(
    (
      kind: DragKind,
      clientX: number,
      clientY: number,
      ghostCenterX: number,
      ghostCenterY: number,
    ): DropTargetRect | null => {
      const targets = getDropTargets(kind);
      let best: DropTargetRect | null = null;
      let bestDist = Infinity;

      const testPoints = [
        { x: clientX, y: clientY },
        { x: ghostCenterX, y: ghostCenterY },
      ];

      for (const t of targets) {
        const { rect } = t;
        const hits = testPoints.some(
          (p) =>
            p.x >= rect.left - HIT_PADDING_PX &&
            p.x <= rect.right + HIT_PADDING_PX &&
            p.y >= rect.top - HIT_PADDING_PX &&
            p.y <= rect.bottom + HIT_PADDING_PX,
        );
        if (hits) {
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const dist = Math.hypot(clientX - cx, clientY - cy);
          if (dist < bestDist) {
            bestDist = dist;
            best = t;
          }
        }
      }
      return best;
    },
    [getDropTargets],
  );

  const startPrepSlotDrag = useCallback(
    (e: React.PointerEvent<HTMLElement>, item: PrepSlotDragSeed) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      clearLongPressTimer();
      clearTooltip();

      const rect = e.currentTarget.getBoundingClientRect();
      activeRef.current = {
        kind: 'prep-slot',
        sourceEl: e.currentTarget,
        allowVerticalScrollCancel: false,
        slotId: item.slotId,
        wordId: item.wordId,
        variantIndex: item.variantIndex,
        quantity: item.quantity,
        adjectiveId: item.adjectiveId,
        isBoxed: item.isBoxed,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top,
        width: rect.width,
        height: rect.height,
        dragging: false,
        longPressTriggered: false,
      };

      longPressTimerRef.current = window.setTimeout(() => {
        const st = activeRef.current;
        if (!st || st.pointerId !== e.pointerId || st.dragging) return;
        st.longPressTriggered = true;
        setActiveTooltip({ kind: 'prep-slot', slotId: item.slotId });
        soundEngine.playPickup();
      }, LONG_PRESS_MS);

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture unsupported
      }
    },
    [clearLongPressTimer, clearTooltip],
  );

  const startBoxDrag = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      clearLongPressTimer();
      clearTooltip();

      const width = 62;
      const height = 56;
      activeRef.current = {
        kind: 'box-station',
        sourceEl: e.currentTarget,
        allowVerticalScrollCancel: false,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        offsetX: width / 2,
        offsetY: height / 2,
        width,
        height,
        dragging: false,
        longPressTriggered: false,
      };

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture unsupported
      }
    },
    [clearLongPressTimer, clearTooltip],
  );

  const startStampDrag = useCallback(
    (
      e: React.PointerEvent<HTMLElement>,
      seed:
        | { kind: 'quantity-stamp'; stampQuantity: StampQuantity }
        | { kind: 'adjective-stamp'; stampAdjectiveId: AdjectiveId },
    ) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      clearLongPressTimer();
      clearTooltip();

      const scrollContainer = e.currentTarget.closest(
        '.stamp-drawer-scroll',
      ) as HTMLElement | null;
      const hasOverflow = Boolean(
        scrollContainer && scrollContainer.scrollHeight > scrollContainer.clientHeight + 2,
      );
      const allowVerticalScrollCancel = e.pointerType !== 'mouse' && hasOverflow;

      const width = 46;
      const height = 46;
      activeRef.current = {
        kind: seed.kind,
        sourceEl: e.currentTarget,
        allowVerticalScrollCancel,
        stampQuantity:
          seed.kind === 'quantity-stamp' ? seed.stampQuantity : undefined,
        stampAdjectiveId:
          seed.kind === 'adjective-stamp' ? seed.stampAdjectiveId : undefined,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        offsetX: width / 2,
        offsetY: height / 2,
        width,
        height,
        dragging: false,
        longPressTriggered: false,
      };

      longPressTimerRef.current = window.setTimeout(() => {
        const st = activeRef.current;
        if (!st || st.pointerId !== e.pointerId || st.dragging) return;
        st.longPressTriggered = true;
        if (seed.kind === 'quantity-stamp') {
          setActiveTooltip({
            kind: 'quantity-stamp',
            quantity: seed.stampQuantity,
          });
        } else {
          setActiveTooltip({
            kind: 'adjective-stamp',
            adjectiveId: seed.stampAdjectiveId,
          });
        }
        soundEngine.playPickup();
      }, LONG_PRESS_MS);

      if (!allowVerticalScrollCancel) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if pointer capture unsupported
        }
      }
    },
    [clearLongPressTimer, clearTooltip],
  );

  const startQuantityStampDrag = useCallback(
    (e: React.PointerEvent<HTMLElement>, quantity: StampQuantity) => {
      startStampDrag(e, { kind: 'quantity-stamp', stampQuantity: quantity });
    },
    [startStampDrag],
  );

  const startAdjectiveStampDrag = useCallback(
    (e: React.PointerEvent<HTMLElement>, adjectiveId: AdjectiveId) => {
      startStampDrag(e, { kind: 'adjective-stamp', stampAdjectiveId: adjectiveId });
    },
    [startStampDrag],
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const st = activeRef.current;
      if (!st || e.pointerId !== st.pointerId) return;

      const dx = e.clientX - st.startX;
      const dy = e.clientY - st.startY;
      const dist = Math.hypot(dx, dy);

      if (!st.dragging && st.allowVerticalScrollCancel) {
        if (Math.abs(dy) >= DRAG_THRESHOLD_PX && Math.abs(dy) > Math.abs(dx) * 1.1) {
          clearLongPressTimer();
          activeRef.current = null;
          return;
        }
      }

      const shouldEnterDrag = st.allowVerticalScrollCancel
        ? Math.abs(dx) >= DRAG_THRESHOLD_PX && Math.abs(dx) >= Math.abs(dy) * 0.85
        : dist >= DRAG_THRESHOLD_PX;

      if (!st.dragging && shouldEnterDrag) {
        clearLongPressTimer();
        setActiveTooltip(null);
        st.dragging = true;
        if (st.allowVerticalScrollCancel) {
          try {
            st.sourceEl?.setPointerCapture(e.pointerId);
          } catch {
            // Ignore
          }
        }
        soundEngine.playPickup();
      }

      if (st.dragging) {
        const gx = e.clientX - st.offsetX;
        const gy = e.clientY - st.offsetY;
        const target = findHoveredTarget(
          st.kind,
          e.clientX,
          e.clientY,
          gx + st.width / 2,
          gy + st.height / 2,
        );
        setGhost({
          kind: st.kind,
          slotId: st.slotId,
          wordId: st.wordId,
          variantIndex: st.variantIndex,
          quantity: st.quantity,
          adjectiveId: st.adjectiveId,
          isBoxed: st.isBoxed,
          stampQuantity: st.stampQuantity,
          stampAdjectiveId: st.stampAdjectiveId,
          x: gx,
          y: gy,
          width: st.width,
          height: st.height,
          hoveredOrderId: target?.kind === 'customer' ? target.id : null,
          hoveredTrash: target?.kind === 'trash',
          hoveredPrepSlotId: target?.kind === 'prep-slot' ? target.id : null,
        });
      }
    };

    const finishPointer = (e: PointerEvent, cancelled = false) => {
      const st = activeRef.current;
      if (!st || e.pointerId !== st.pointerId) return;
      clearLongPressTimer();
      activeRef.current = null;
      setGhost(null);

      if (cancelled) {
        setActiveTooltip(null);
        return;
      }

      if (!st.dragging) {
        if (st.kind === 'box-station') {
          onTapBoxStation();
          return;
        }
        if (st.longPressTriggered) {
          clearTooltipTimers();
          let lingerTip: ActiveTooltip | null = null;
          if (st.kind === 'prep-slot' && st.slotId) {
            lingerTip = { kind: 'prep-slot', slotId: st.slotId };
          } else if (st.kind === 'quantity-stamp' && st.stampQuantity) {
            lingerTip = { kind: 'quantity-stamp', quantity: st.stampQuantity };
          } else if (st.kind === 'adjective-stamp' && st.stampAdjectiveId) {
            lingerTip = {
              kind: 'adjective-stamp',
              adjectiveId: st.stampAdjectiveId,
            };
          }
          if (lingerTip) {
            setActiveTooltip(lingerTip);
            const expectedTip = lingerTip;
            tooltipClearTimerRef.current = window.setTimeout(() => {
              setActiveTooltip((prev) => (prev === expectedTip ? null : prev));
              tooltipClearTimerRef.current = null;
            }, TOOLTIP_LINGER_MS);
          }
          return;
        }
        if (st.kind === 'prep-slot' && st.slotId) {
          onTapPrepSlot(st.slotId);
        } else if (st.kind === 'quantity-stamp' && st.stampQuantity) {
          onTapQuantityStamp(st.stampQuantity);
        } else if (st.kind === 'adjective-stamp' && st.stampAdjectiveId) {
          onTapAdjectiveStamp(st.stampAdjectiveId);
        }
        return;
      }

      const gx = e.clientX - st.offsetX;
      const gy = e.clientY - st.offsetY;
      const target = findHoveredTarget(
        st.kind,
        e.clientX,
        e.clientY,
        gx + st.width / 2,
        gy + st.height / 2,
      );

      if (st.kind === 'box-station') {
        if (target?.kind === 'prep-slot') {
          onWrapPrepSlot(target.id);
        } else {
          soundEngine.playCounterThud();
        }
        return;
      }

      if (st.kind === 'quantity-stamp' && st.stampQuantity) {
        if (target?.kind === 'prep-slot') {
          onDropQuantityStamp(target.id, st.stampQuantity);
        } else {
          soundEngine.playCounterThud();
        }
        return;
      }

      if (st.kind === 'adjective-stamp' && st.stampAdjectiveId) {
        if (target?.kind === 'prep-slot') {
          onDropAdjectiveStamp(target.id, st.stampAdjectiveId);
        } else {
          soundEngine.playCounterThud();
        }
        return;
      }

      if (st.kind === 'prep-slot' && st.slotId && target) {
        if (target.kind === 'trash') {
          onDiscardPrepSlot(st.slotId);
        } else if (target.kind === 'customer') {
          onDeliver(st.slotId, target.id);
        }
      } else {
        soundEngine.playCounterThud();
      }
    };

    const onUp = (e: PointerEvent) => finishPointer(e, false);
    const onCancel = (e: PointerEvent) => finishPointer(e, true);
    const onScroll = () => {
      const st = activeRef.current;
      if (st && !st.dragging && st.allowVerticalScrollCancel) {
        clearLongPressTimer();
        activeRef.current = null;
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveTooltip(null);
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [
    clearLongPressTimer,
    clearTooltipTimers,
    findHoveredTarget,
    onDeliver,
    onDiscardPrepSlot,
    onDropAdjectiveStamp,
    onDropQuantityStamp,
    onTapAdjectiveStamp,
    onTapBoxStation,
    onTapPrepSlot,
    onTapQuantityStamp,
    onWrapPrepSlot,
  ]);

  useEffect(() => {
    return () => {
      clearLongPressTimer();
      clearTooltipTimers();
    };
  }, [clearLongPressTimer, clearTooltipTimers]);

  return {
    ghost,
    activeDragSlotId: ghost?.kind === 'prep-slot' ? (ghost.slotId ?? null) : null,
    isDraggingBox: ghost?.kind === 'box-station',
    isDraggingStamp:
      ghost?.kind === 'quantity-stamp' || ghost?.kind === 'adjective-stamp',
    hoveredOrderId: ghost?.hoveredOrderId ?? null,
    hoveredTrash: ghost?.hoveredTrash ?? false,
    hoveredPrepSlotId: ghost?.hoveredPrepSlotId ?? null,
    activeTooltip,
    flashTooltip,
    clearTooltip,
    startPrepSlotDrag,
    startBoxDrag,
    startQuantityStampDrag,
    startAdjectiveStampDrag,
  };
}
