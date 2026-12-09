import { useEffect, useRef } from 'react';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  closedByAny?: boolean;
  className?: string;
  children: React.ReactNode;
}

/**
 * Native <dialog> wrapper following modern-web-guidance:
 * - Uses `showModal()` (native focus trap, top layer, Esc/back dismiss, inert background)
 * - No manual `role="dialog"` or `aria-modal`
 * - Includes Safari light-dismiss fallback for `closedby="any"`
 */
export function ModalDialog({
  open,
  onClose,
  labelledBy,
  closedByAny = true,
  className,
  children,
}: ModalDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      if (open) onClose();
    };

    dialog.addEventListener('close', handleClose);
    return () => dialog.removeEventListener('close', handleClose);
  }, [open, onClose]);

  // Safari fallback for closedby="any"
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !closedByAny || 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [closedByAny]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      {...(closedByAny ? { closedby: 'any' } : {})}
      className={`${className ?? 'w-[min(92dvw,410px)]'} rounded-3xl bg-[#FFF8EE] text-[#2C1D16] border-2 border-[#D4B48C] shadow-2xl overflow-hidden`}
    >
      {children}
    </dialog>
  );
}
