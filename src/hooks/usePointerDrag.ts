import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../engine/audio';

export interface DragGhostState {
  slotId: string;
  wordId: string;
  variantIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  hoveredOrderId: string | null;
}

export interface DropTargetRect {
  orderId: string;
  rect: DOMRect;
}

interface UsePointerDragOptions {
  getDropTargets: () => DropTargetRect[];
  onTapSlip: (slotId: string) => void;
  onDeliver: (slotId: string, targetOrderId: string) => void;
}

const DRAG_THRESHOLD_PX = 6;
const HIT_PADDING_PX = 16;

export function usePointerDrag({
  getDropTargets,
  onTapSlip,
  onDeliver,
}: UsePointerDragOptions) {
  const [ghost, setGhost] = useState<DragGhostState | null>(null);

  const activeRef = useRef<{
    slotId: string;
    wordId: string;
    variantIndex: number;
    pointerId: number;
    startX: number;
    startY: number;
    offsetX: number;
    offsetY: number;
    width: number;
    height: number;
    dragging: boolean;
  } | null>(null);

  const findHoveredTarget = useCallback(
    (clientX: number, clientY: number, ghostCenterX: number, ghostCenterY: number): string | null => {
      const targets = getDropTargets();
      let bestId: string | null = null;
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
            bestId = t.orderId;
          }
        }
      }
      return bestId;
    },
    [getDropTargets],
  );

  const startDrag = useCallback(
    (
      e: React.PointerEvent<HTMLElement>,
      item: { slotId: string; wordId: string; variantIndex: number },
    ) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const rect = e.currentTarget.getBoundingClientRect();
      activeRef.current = {
        ...item,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top,
        width: rect.width,
        height: rect.height,
        dragging: false,
      };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture unsupported
      }
    },
    [],
  );

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const st = activeRef.current;
      if (!st || e.pointerId !== st.pointerId) return;

      const dist = Math.hypot(e.clientX - st.startX, e.clientY - st.startY);
      if (!st.dragging && dist >= DRAG_THRESHOLD_PX) {
        st.dragging = true;
        soundEngine.playPickup();
      }
      if (st.dragging) {
        const gx = e.clientX - st.offsetX;
        const gy = e.clientY - st.offsetY;
        const hoveredOrderId = findHoveredTarget(
          e.clientX,
          e.clientY,
          gx + st.width / 2,
          gy + st.height / 2,
        );
        setGhost({
          slotId: st.slotId,
          wordId: st.wordId,
          variantIndex: st.variantIndex,
          x: gx,
          y: gy,
          width: st.width,
          height: st.height,
          hoveredOrderId,
        });
      }
    };

    const finishPointer = (e: PointerEvent, cancelled = false) => {
      const st = activeRef.current;
      if (!st || e.pointerId !== st.pointerId) return;
      activeRef.current = null;
      setGhost(null);

      if (cancelled) return;

      if (!st.dragging) {
        onTapSlip(st.slotId);
      } else {
        const gx = e.clientX - st.offsetX;
        const gy = e.clientY - st.offsetY;
        const targetId = findHoveredTarget(
          e.clientX,
          e.clientY,
          gx + st.width / 2,
          gy + st.height / 2,
        );
        if (targetId) {
          onDeliver(st.slotId, targetId);
        } else {
          soundEngine.playCounterThud();
        }
      }
    };

    const onUp = (e: PointerEvent) => finishPointer(e, false);
    const onCancel = (e: PointerEvent) => finishPointer(e, true);

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onCancel);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onCancel);
    };
  }, [findHoveredTarget, onTapSlip, onDeliver]);

  return {
    ghost,
    activeSlotId: ghost?.slotId ?? null,
    hoveredOrderId: ghost?.hoveredOrderId ?? null,
    startDrag,
  };
}
