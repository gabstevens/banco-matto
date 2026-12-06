import { afterEach, describe, expect, test } from 'bun:test';
import {
  APP_VERSION,
  bumpSemver,
  formatBuildDate,
  isVersionDifferent,
} from '../version';
import {
  __resetUpdateRuntimeForTests,
  __setTestRegistration,
  useAppUpdateStore,
} from '../../store/useAppUpdateStore';

const origFetch = globalThis.fetch;
const origNavigatorDescriptor = Object.getOwnPropertyDescriptor(
  globalThis,
  'navigator',
);

function setMockOnline(online: boolean): void {
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { onLine: online },
  });
}

afterEach(() => {
  globalThis.fetch = origFetch;
  if (origNavigatorDescriptor) {
    Object.defineProperty(globalThis, 'navigator', origNavigatorDescriptor);
  }
  __resetUpdateRuntimeForTests();
});

describe('version helpers', () => {
  test('bumpSemver increments patch, minor, and major versions cleanly', () => {
    expect(bumpSemver('1.0.0', 'patch')).toBe('1.0.1');
    expect(bumpSemver('1.0.9', 'minor')).toBe('1.1.0');
    expect(bumpSemver('1.4.2', 'major')).toBe('2.0.0');
    expect(bumpSemver('1.2.3-beta.1', 'patch')).toBe('1.2.4');
    expect(() => bumpSemver('invalid', 'patch')).toThrow();
  });

  test('isVersionDifferent and formatBuildDate handle valid and empty inputs', () => {
    expect(isVersionDifferent('1.0.0', '1.0.0')).toBe(false);
    expect(isVersionDifferent('1.0.0', '1.0.1')).toBe(true);
    expect(isVersionDifferent('1.0.0', null)).toBe(false);
    expect(isVersionDifferent('1.0.0', '')).toBe(false);
    expect(formatBuildDate('')).toBe('Dev session');
    expect(formatBuildDate('2026-12-06T14:00:00Z')).not.toBe('');
  });
});

describe('useAppUpdateStore manual PWA lifecycle', () => {
  test('reports offline state without overwriting an already-waiting update', async () => {
    setMockOnline(false);

    await useAppUpdateStore.getState().checkForUpdates();
    expect(useAppUpdateStore.getState().status).toBe('offline');

    useAppUpdateStore.setState({
      hasWaitingWorker: true,
      status: 'update-available',
    });
    await useAppUpdateStore.getState().checkForUpdates();
    expect(useAppUpdateStore.getState().status).toBe('update-available');
  });

  test('transitions to up-to-date when remote version.json matches APP_VERSION', async () => {
    setMockOnline(true);
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          version: APP_VERSION,
          buildDate: '2026-12-06T14:00:00Z',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )) as unknown as typeof fetch;

    await useAppUpdateStore.getState().checkForUpdates();
    const st = useAppUpdateStore.getState();
    expect(st.status).toBe('up-to-date');
    expect(st.remoteVersion?.version).toBe(APP_VERSION);
    expect(st.lastCheckedAt).not.toBeNull();
  });

  test('detects newer remote version, allows banner dismiss, and sends SKIP_WAITING on applyUpdate', async () => {
    setMockOnline(true);
    const nextVer = bumpSemver(APP_VERSION, 'patch');
    globalThis.fetch = (async () =>
      new Response(
        JSON.stringify({
          version: nextVer,
          buildDate: '2026-12-06T14:15:00Z',
          notes: 'Hotfix for Stage 3 cards',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )) as unknown as typeof fetch;

    const posted: unknown[] = [];
    __setTestRegistration({
      waiting: {
        state: 'installed',
        postMessage: (msg) => {
          posted.push(msg);
        },
      },
      installing: null,
      update: async () => {},
    });

    await useAppUpdateStore.getState().checkForUpdates();
    let st = useAppUpdateStore.getState();
    expect(st.status).toBe('update-available');
    expect(st.remoteVersion?.version).toBe(nextVer);
    expect(st.remoteVersion?.notes).toBe('Hotfix for Stage 3 cards');
    expect(st.hasWaitingWorker).toBe(true);
    expect(st.bannerDismissed).toBe(false);

    // Dismiss hides banner while keeping update-available state in Settings
    useAppUpdateStore.getState().dismissBanner();
    st = useAppUpdateStore.getState();
    expect(st.bannerDismissed).toBe(true);
    expect(st.status).toBe('update-available');

    // Applying update posts SKIP_WAITING strictly to the waiting Service Worker
    await useAppUpdateStore.getState().applyUpdate();
    expect(useAppUpdateStore.getState().status).toBe('updating');
    expect(posted).toEqual([{ type: 'SKIP_WAITING' }]);
  });
});
