import {
  AlertCircle,
  ArrowLeft,
  ArrowUpCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Volume2,
  VolumeX,
  WifiOff,
} from 'lucide-react';
import { formatBuildDate } from '../../engine/version';
import { useAppUpdate } from '../../hooks/useAppUpdate';
import { assetUrl } from '../../utils/assetUrl';

interface SettingsViewProps {
  muted: boolean;
  onToggleMute: () => void;
  onBack: () => void;
}

export function SettingsView({ muted, onToggleMute, onBack }: SettingsViewProps) {
  const {
    currentVersion,
    currentBuildDate,
    currentCommit,
    status,
    remoteVersion,
    hasWaitingWorker,
    lastCheckedAt,
    errorMessage,
    checkForUpdates,
    applyUpdate,
  } = useAppUpdate();

  const isChecking = status === 'checking';
  const isUpdating = status === 'updating';
  const hasUpdate = status === 'update-available' || isUpdating;

  return (
    <div className="relative z-10 flex-1 min-h-0 flex flex-col overflow-hidden bg-[#FBF2E1]/94">
      <div className="shrink-0 px-4 py-3 border-b-2 border-[#DECAB0] bg-[#FFF8E7] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="w-8 h-8 rounded-full bg-[#F4E3C5] hover:bg-[#EAD4AE] border border-[#3B2316]/60 text-[#3B2316] flex items-center justify-center active:scale-95 transition-transform shrink-0"
            aria-label="Back to hub"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <div>
            <h1 className="font-display font-bold text-xl text-[#3B2316] leading-tight">
              Settings
            </h1>
            <p className="text-xs font-semibold text-[#7A5B47]">
              Version &amp; updates
            </p>
          </div>
        </div>
        <span className="rounded-full bg-[#EFE1C6] border border-[#3B2316]/35 px-2.5 py-1 text-xs font-black text-[#3B2316]">
          v{currentVersion}
        </span>
      </div>

      <div data-modal-scroll="" className="flex-1 min-h-0 p-4 pb-6 space-y-4">
        {/* App Info Card */}
        <section
          aria-label="Application information"
          className="rounded-2xl bg-[#FFFDF5] border-2 border-[#DECAB0] p-4 shadow-xs"
        >
          <div className="flex items-center gap-3">
            <img
              src={assetUrl('/icons/icon-rounded.png')}
              alt="Banco Matto icon"
              draggable={false}
              className="w-12 h-12 rounded-2xl shrink-0 shadow-xs select-none"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display font-bold text-base text-[#3B2316]">
                  Banco Matto
                </h2>
                <span className="rounded-full bg-[#FFE9AC] border border-[#3B2316]/40 px-2 py-0.5 text-[11px] font-black text-[#3B2316]">
                  Version {currentVersion}
                </span>
                {currentCommit && (
                  <span className="rounded-full bg-[#F1E2C6] px-2 py-0.5 text-[10px] font-extrabold text-[#5C3824] font-mono">
                    {currentCommit}
                  </span>
                )}
              </div>
              <p className="text-xs font-semibold text-[#7A5B47] mt-0.5">
                Built {formatBuildDate(currentBuildDate)}
              </p>
            </div>
          </div>

          <div className="mt-3 rounded-xl bg-[#FAF3E3] border border-[#E5D3B5] px-3 py-2 flex items-start gap-2">
            <ShieldCheck
              className="w-4 h-4 text-[#528A48] shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-[11.5px] font-semibold text-[#5C3824] leading-snug">
              Your vocabulary stamps, mastery levels, coins, streaks, and stall
              upgrades are stored safely on this device and preserved across all
              updates.
            </p>
          </div>
        </section>

        {/* Manual Software Updates Card */}
        <section
          aria-label="Software updates"
          className="rounded-2xl bg-[#FFFDF5] border-2 border-[#DECAB0] p-4 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-bold text-base text-[#3B2316]">
              Software Updates
            </h2>
            {lastCheckedAt && (
              <span className="text-[10.5px] font-semibold text-[#7A5B47]">
                Checked{' '}
                {new Intl.DateTimeFormat(undefined, {
                  hour: '2-digit',
                  minute: '2-digit',
                }).format(lastCheckedAt)}
              </span>
            )}
          </div>

          {isChecking && (
            <div className="rounded-xl bg-[#FAF3E3] border border-[#DECAB0] px-3 py-2.5 flex items-center gap-2 text-xs font-bold text-[#5C3824]">
              <Loader2 className="w-4 h-4 animate-spin text-[#C45D3E]" aria-hidden="true" />
              <span>Checking for updates…</span>
            </div>
          )}

          {status === 'up-to-date' && (
            <div className="rounded-xl bg-[#F3FAEE] border border-[#A5CFA0] px-3 py-2.5 flex items-center gap-2 text-xs font-bold text-[#2D5B26]">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>You&apos;re already on the latest version!</span>
            </div>
          )}

          {status === 'offline' && (
            <div className="rounded-xl bg-[#FFF6E5] border border-[#E5C58A] px-3 py-2.5 flex items-center gap-2 text-xs font-bold text-[#7A5B14]">
              <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>You&apos;re offline — connect to check for updates.</span>
            </div>
          )}

          {status === 'error' && (
            <div className="rounded-xl bg-[#FFF3EB] border border-[#E7B5A5] px-3 py-2.5 flex items-center gap-2 text-xs font-bold text-[#B24B2D]">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{errorMessage ?? 'Unable to check for updates right now.'}</span>
            </div>
          )}

          {hasUpdate && (
            <div className="rounded-xl bg-[#FFF3EB] border-2 border-[#C45D3E] p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold text-sm text-[#3B2316]">
                  Update Ready
                </span>
                <span className="rounded-full bg-[#FFE9AC] border border-[#3B2316]/50 px-2 py-0.5 text-[11px] font-black text-[#3B2316]">
                  v{currentVersion} → v{remoteVersion?.version ?? 'New'}
                </span>
              </div>
              {remoteVersion?.notes && (
                <p className="text-xs font-semibold text-[#5C3824] leading-snug">
                  {remoteVersion.notes}
                </p>
              )}
              {hasWaitingWorker && !isUpdating && (
                <p className="text-[11px] font-semibold text-[#7A5B47]">
                  Downloaded in the background and waiting for your go-ahead.
                </p>
              )}
              <button
                type="button"
                onClick={() => void applyUpdate()}
                disabled={isUpdating}
                className="w-full rounded-xl bg-[#C45D3E] hover:bg-[#B24B2D] disabled:opacity-75 border-2 border-[#3B2316] text-white font-display font-bold text-sm py-2.5 px-4 shadow-[0_2px_0_#3B2316] active:translate-y-0.5 transition-all inline-flex items-center justify-center gap-2"
              >
                {isUpdating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Updating &amp; Reloading…</span>
                  </>
                ) : (
                  <>
                    <ArrowUpCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Update Now</span>
                  </>
                )}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => void checkForUpdates()}
            disabled={isChecking || isUpdating}
            className="w-full rounded-xl bg-[#EFE1C6] hover:bg-[#E7D3AE] disabled:opacity-60 border-2 border-[#3B2316]/75 text-[#3B2316] font-extrabold text-xs py-2.5 px-4 inline-flex items-center justify-center gap-2 active:scale-[0.99] transition-transform"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isChecking ? 'Checking…' : 'Check for Updates'}</span>
          </button>
        </section>

        {/* Audio Preferences Card */}
        <section
          aria-label="Audio preferences"
          className="rounded-2xl bg-[#FFFDF5] border-2 border-[#DECAB0] p-4 shadow-xs flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <h2 className="font-display font-bold text-base text-[#3B2316]">
              Voice &amp; Sound Effects
            </h2>
            <p className="text-xs font-semibold text-[#7A5B47]">
              Italian customer voices &amp; market foley
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={!muted}
            className={`shrink-0 rounded-xl border-2 px-3 py-2 text-xs font-extrabold inline-flex items-center gap-1.5 active:scale-95 transition-transform ${
              muted
                ? 'bg-[#FFF3EB] border-[#C45D3E] text-[#B24B2D]'
                : 'bg-[#F3FAEE] border-[#528A48] text-[#2D5B26]'
            }`}
          >
            {muted ? (
              <>
                <VolumeX className="w-4 h-4" aria-hidden="true" />
                <span>Muted</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" aria-hidden="true" />
                <span>On</span>
              </>
            )}
          </button>
        </section>
      </div>
    </div>
  );
}
