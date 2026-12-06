import { useAppUpdateStore } from '../store/useAppUpdateStore';

export function useAppUpdate() {
  const currentVersion = useAppUpdateStore((s) => s.currentVersion);
  const currentBuildDate = useAppUpdateStore((s) => s.currentBuildDate);
  const currentCommit = useAppUpdateStore((s) => s.currentCommit);
  const status = useAppUpdateStore((s) => s.status);
  const remoteVersion = useAppUpdateStore((s) => s.remoteVersion);
  const hasWaitingWorker = useAppUpdateStore((s) => s.hasWaitingWorker);
  const bannerDismissed = useAppUpdateStore((s) => s.bannerDismissed);
  const lastCheckedAt = useAppUpdateStore((s) => s.lastCheckedAt);
  const errorMessage = useAppUpdateStore((s) => s.errorMessage);
  const initServiceWorker = useAppUpdateStore((s) => s.initServiceWorker);
  const checkForUpdates = useAppUpdateStore((s) => s.checkForUpdates);
  const applyUpdate = useAppUpdateStore((s) => s.applyUpdate);
  const dismissBanner = useAppUpdateStore((s) => s.dismissBanner);

  const showBanner =
    (status === 'update-available' || status === 'updating') && !bannerDismissed;

  return {
    currentVersion,
    currentBuildDate,
    currentCommit,
    status,
    remoteVersion,
    hasWaitingWorker,
    bannerDismissed,
    lastCheckedAt,
    errorMessage,
    showBanner,
    initServiceWorker,
    checkForUpdates,
    applyUpdate,
    dismissBanner,
  };
}
