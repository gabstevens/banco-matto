import { ArrowUpCircle, Loader2, Sparkles } from 'lucide-react';
import type { RemoteVersionManifest } from '../../engine/version';
import type { AppUpdateStatus } from '../../store/useAppUpdateStore';

interface UpdateBannerProps {
  remoteVersion: RemoteVersionManifest | null;
  status: AppUpdateStatus;
  onUpdate: () => void;
  onDismiss: () => void;
  className?: string;
}

export function UpdateBanner({
  remoteVersion,
  status,
  onUpdate,
  onDismiss,
  className = '',
}: UpdateBannerProps) {
  const isUpdating = status === 'updating';
  const headline = remoteVersion?.version
    ? `New version available (v${remoteVersion.version})!`
    : 'New update ready to install!';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-2xl bg-[#FFFDF5] border-2 border-[#C45D3E] px-3 py-2.5 shadow-md flex items-center justify-between gap-2.5 ${className}`}
    >
      <div className="flex items-start gap-2 min-w-0">
        <span className="w-7 h-7 rounded-xl bg-[#FFF3EB] border border-[#C45D3E]/40 text-[#C45D3E] flex items-center justify-center shrink-0 mt-0.5">
          {isUpdating ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Sparkles className="w-4 h-4" aria-hidden="true" />
          )}
        </span>
        <div className="min-w-0 text-left">
          <p className="font-display font-bold text-xs text-[#3B2316] leading-snug">
            {isUpdating ? 'Updating Banco Matto…' : headline}
          </p>
          {remoteVersion?.notes && (
            <p className="text-[11px] font-semibold text-[#7A5B47] truncate">
              {remoteVersion.notes}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {!isUpdating && (
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-xl bg-[#FAF3E3] hover:bg-[#EFE2C6] border border-[#CBB69D] px-2.5 py-1.5 text-[11px] font-extrabold text-[#5C3824] active:scale-95 transition-transform"
          >
            Later
          </button>
        )}
        <button
          type="button"
          onClick={onUpdate}
          disabled={isUpdating}
          className="rounded-xl bg-[#C45D3E] hover:bg-[#B24B2D] disabled:opacity-75 border border-[#3B2316] px-2.5 py-1.5 text-[11px] font-extrabold text-white inline-flex items-center gap-1 shadow-xs active:scale-95 transition-transform"
        >
          {isUpdating ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
              <span>Updating…</span>
            </>
          ) : (
            <>
              <ArrowUpCircle className="w-3 h-3" aria-hidden="true" />
              <span>Update</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
