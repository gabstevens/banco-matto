import { LogOut, Pause, Play } from 'lucide-react';
import { ModalDialog } from './ModalDialog';

interface PauseShiftDialogProps {
  open: boolean;
  shiftNumber: number;
  resolvedCount: number;
  totalCustomers: number;
  coinsEarnedToday: number;
  onResume: () => void;
  onExitToMap: () => void;
}

export function PauseShiftDialog({
  open,
  shiftNumber,
  resolvedCount,
  totalCustomers,
  coinsEarnedToday,
  onResume,
  onExitToMap,
}: PauseShiftDialogProps) {
  return (
    <ModalDialog
      open={open}
      onClose={onResume}
      labelledBy="pause-shift-title"
      closedByAny={true}
    >
      <div className="p-5 text-center space-y-4 bg-[#FFF8EE]">
        <div className="w-12 h-12 rounded-2xl bg-[#FFE9AC] border-2 border-[#3B2316] text-[#3B2316] mx-auto flex items-center justify-center shadow-xs">
          <Pause className="w-6 h-6" aria-hidden="true" />
        </div>

        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#C45D3E]">
            Market Break
          </p>
          <h1 id="pause-shift-title" className="font-display font-bold text-2xl text-[#3B2316]">
            Shift {shiftNumber} Paused
          </h1>
          <p className="text-xs font-semibold text-[#7A5B47] mt-1">
            {resolvedCount} of {totalCustomers} customers served · +{coinsEarnedToday} coins
            earned
          </p>
        </div>

        <p className="text-[11.5px] font-semibold text-[#5C3824] bg-[#FAF3E3] border border-[#E5D3B5] rounded-xl px-3 py-2">
          Any coins and vocabulary mastery earned so far are already safely saved.
        </p>

        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={onResume}
            autoFocus
            className="w-full rounded-2xl bg-[#C45D3E] hover:bg-[#B24B2D] border-2 border-[#3B2316] text-white font-display font-bold text-base py-3 px-4 shadow-[0_2px_0_#3B2316] inline-flex items-center justify-center gap-2 active:translate-y-0.5 transition-all"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>Resume Shift</span>
          </button>

          <button
            type="button"
            onClick={onExitToMap}
            className="w-full rounded-2xl bg-[#FFFDF7] hover:bg-[#FAF0DB] border-2 border-[#3B2316]/40 text-[#5C3824] font-extrabold text-sm py-2.5 px-4 inline-flex items-center justify-center gap-2 active:scale-95 transition-transform"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Exit to Map</span>
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
