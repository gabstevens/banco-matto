import { create } from 'zustand';
import {
  APP_BUILD_DATE,
  APP_COMMIT,
  APP_VERSION,
  isVersionDifferent,
  type RemoteVersionManifest,
} from '../engine/version';
import { assetUrl } from '../utils/assetUrl';

export type AppUpdateStatus =
  | 'idle'
  | 'checking'
  | 'up-to-date'
  | 'update-available'
  | 'updating'
  | 'offline'
  | 'error';

export interface SwWorkerLike {
  state?: string;
  postMessage: (message: unknown) => void;
  addEventListener?: (type: string, listener: () => void) => void;
}

export interface SwRegLike {
  waiting: SwWorkerLike | null;
  installing: SwWorkerLike | null;
  update: () => Promise<void>;
  addEventListener?: (type: string, listener: () => void) => void;
}

interface AppUpdateState {
  currentVersion: string;
  currentBuildDate: string;
  currentCommit: string;
  status: AppUpdateStatus;
  remoteVersion: RemoteVersionManifest | null;
  hasWaitingWorker: boolean;
  bannerDismissed: boolean;
  lastCheckedAt: number | null;
  errorMessage: string | null;

  initServiceWorker: () => void;
  checkForUpdates: (options?: { silent?: boolean }) => Promise<void>;
  applyUpdate: () => Promise<void>;
  dismissBanner: () => void;
}

let swRegistration: SwRegLike | null = null;
let initialized = false;
let reloadingOnControllerChange = false;
let userInitiatedUpdate = false;
let dismissedVersionKey: string | null = null;

async function fetchRemoteManifest(): Promise<RemoteVersionManifest> {
  const res = await fetch(`${assetUrl('version.json')}?t=${Date.now()}`, {
    cache: 'no-store',
    headers: { 'Cache-Control': 'no-cache' },
  });
  if (!res.ok) {
    throw new Error(`Version check failed (HTTP ${res.status})`);
  }
  const data = (await res.json()) as Partial<RemoteVersionManifest>;
  if (!data || typeof data.version !== 'string') {
    throw new Error('Malformed version manifest');
  }
  return {
    version: data.version,
    buildDate: typeof data.buildDate === 'string' ? data.buildDate : '',
    ...(typeof data.notes === 'string' ? { notes: data.notes } : {}),
    ...(typeof data.commit === 'string' ? { commit: data.commit } : {}),
  };
}

function triggerCleanReload(): void {
  if (reloadingOnControllerChange || typeof window === 'undefined') return;
  reloadingOnControllerChange = true;
  window.location.reload();
}

async function waitForWaitingWorker(
  reg: SwRegLike | null,
  timeoutMs = 3500,
): Promise<SwWorkerLike | null> {
  if (!reg) return null;
  if (reg.waiting) return reg.waiting;

  return new Promise((resolve) => {
    const start = Date.now();
    const timer = window.setInterval(() => {
      if (reg.waiting) {
        window.clearInterval(timer);
        resolve(reg.waiting);
        return;
      }
      if (Date.now() - start >= timeoutMs) {
        window.clearInterval(timer);
        resolve(null);
      }
    }, 120);

    if (reg.installing) {
      const installing = reg.installing;
      installing.addEventListener?.('statechange', () => {
        if (reg.waiting || installing.state === 'installed') {
          window.clearInterval(timer);
          resolve(reg.waiting ?? installing);
        }
      });
    }
  });
}

export function __setTestRegistration(reg: SwRegLike | null): void {
  swRegistration = reg;
}

export function __resetUpdateRuntimeForTests(): void {
  swRegistration = null;
  initialized = false;
  reloadingOnControllerChange = false;
  userInitiatedUpdate = false;
  dismissedVersionKey = null;
  useAppUpdateStore.setState({
    currentVersion: APP_VERSION,
    currentBuildDate: APP_BUILD_DATE,
    currentCommit: APP_COMMIT,
    status: 'idle',
    remoteVersion: null,
    hasWaitingWorker: false,
    bannerDismissed: false,
    lastCheckedAt: null,
    errorMessage: null,
  });
}

export const useAppUpdateStore = create<AppUpdateState>((set, get) => ({
  currentVersion: APP_VERSION,
  currentBuildDate: APP_BUILD_DATE,
  currentCommit: APP_COMMIT,
  status: 'idle',
  remoteVersion: null,
  hasWaitingWorker: false,
  bannerDismissed: false,
  lastCheckedAt: null,
  errorMessage: null,

  initServiceWorker: () => {
    if (typeof window === 'undefined' || initialized) return;
    initialized = true;

    window.addEventListener('online', () => {
      if (get().status === 'offline') {
        void get().checkForUpdates({ silent: true });
      }
    });

    const isProd = Boolean(
      typeof import.meta !== 'undefined' && import.meta.env?.PROD,
    );
    if (!('serviceWorker' in navigator) || !isProd) {
      return;
    }

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!userInitiatedUpdate) return;
      triggerCleanReload();
    });

    const markWaitingAvailable = async () => {
      let manifest: RemoteVersionManifest | null = get().remoteVersion;
      try {
        manifest = await fetchRemoteManifest();
      } catch {
        // Non-fatal: SW waiting alone still indicates a ready update
      }
      const nextKey = manifest?.version ?? '__waiting__';
      const keepDismissed =
        dismissedVersionKey === nextKey && get().bannerDismissed;
      set({
        hasWaitingWorker: true,
        status: 'update-available',
        ...(manifest ? { remoteVersion: manifest } : {}),
        bannerDismissed: keepDismissed,
      });
    };

    void navigator.serviceWorker
      .register(assetUrl('sw.js'), {
        scope: import.meta.env.BASE_URL || '/',
        updateViaCache: 'none',
      })
      .then((reg) => {
        swRegistration = reg as unknown as SwRegLike;

        if (reg.waiting) {
          void markWaitingAvailable();
        }

        reg.addEventListener('updatefound', () => {
          const installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (
              installing.state === 'installed' &&
              navigator.serviceWorker.controller
            ) {
              void markWaitingAvailable();
            }
          });
        });
      })
      .catch(() => {
        // Service Worker registration errors do not block gameplay
      });
  },

  checkForUpdates: async (options) => {
    const state = get();
    if (state.status === 'updating') return;

    const online =
      typeof navigator !== 'undefined' && 'onLine' in navigator
        ? navigator.onLine
        : true;
    if (!online) {
      set((st) => ({
        status: st.hasWaitingWorker ? 'update-available' : 'offline',
        errorMessage: null,
      }));
      return;
    }

    if (!options?.silent) {
      set({ status: 'checking', errorMessage: null });
    }

    try {
      if (swRegistration) {
        try {
          await swRegistration.update();
        } catch {
          // Non-fatal; rely on version.json manifest check too
        }
      }

      const manifest = await fetchRemoteManifest();
      const waitingNow = Boolean(swRegistration?.waiting);
      const remoteChanged = isVersionDifferent(
        get().currentVersion,
        manifest.version,
      );

      if (remoteChanged || waitingNow) {
        const keepDismissed =
          dismissedVersionKey === manifest.version && get().bannerDismissed;
        if (!keepDismissed) {
          dismissedVersionKey = null;
        }
        set({
          status: 'update-available',
          remoteVersion: manifest,
          hasWaitingWorker: waitingNow,
          bannerDismissed: keepDismissed,
          lastCheckedAt: Date.now(),
          errorMessage: null,
        });
      } else {
        set({
          status: 'up-to-date',
          remoteVersion: manifest,
          hasWaitingWorker: false,
          lastCheckedAt: Date.now(),
          errorMessage: null,
        });
      }
    } catch (err) {
      const stillOnline =
        typeof navigator !== 'undefined' && 'onLine' in navigator
          ? navigator.onLine
          : true;
      const isNetworkFailure = !stillOnline || err instanceof TypeError;

      if (isNetworkFailure) {
        set((st) => ({
          status: st.hasWaitingWorker ? 'update-available' : 'offline',
          errorMessage: null,
        }));
      } else {
        set((st) => ({
          status: st.hasWaitingWorker ? 'update-available' : 'error',
          errorMessage:
            err instanceof Error
              ? err.message
              : 'Unable to check for updates right now.',
        }));
      }
    }
  },

  applyUpdate: async () => {
    userInitiatedUpdate = true;
    set({ status: 'updating', errorMessage: null });

    if (swRegistration?.waiting) {
      swRegistration.waiting.postMessage({ type: 'SKIP_WAITING' });
      if (typeof window !== 'undefined') {
        window.setTimeout(() => triggerCleanReload(), 4000);
      }
      return;
    }

    if (swRegistration) {
      try {
        await swRegistration.update();
      } catch {
        // Ignore transient error before waiting check
      }
      const readyWorker = await waitForWaitingWorker(swRegistration, 3500);
      if (readyWorker) {
        readyWorker.postMessage({ type: 'SKIP_WAITING' });
        if (typeof window !== 'undefined') {
          window.setTimeout(() => triggerCleanReload(), 2500);
        }
        return;
      }
    }

    // Safari fallback: clear only Cache Storage (never IndexedDB progress!) and reload
    if (typeof window !== 'undefined' && 'caches' in window) {
      try {
        const keys = await window.caches.keys();
        await Promise.all(keys.map((key) => window.caches.delete(key)));
      } catch {
        // Proceed to clean reload regardless
      }
    }
    triggerCleanReload();
  },

  dismissBanner: () => {
    dismissedVersionKey = get().remoteVersion?.version ?? '__waiting__';
    set({ bannerDismissed: true });
  },
}));
