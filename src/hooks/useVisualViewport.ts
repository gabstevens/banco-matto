import { useEffect, useState } from 'react';

/**
 * Syncs `window.visualViewport` height & vertical offset into CSS custom
 * properties (`--vvh`, `--vv-top`) ONLY while the mobile soft keyboard is open.
 * When closed, restores `--vvh` to `var(--app-height)` (`100vh` in standalone
 * PWA mode, `100dvh` in browser tabs) and guards against iOS standalone
 * `viewport-fit=cover` short-height bugs so the app fills edge-to-edge without
 * leaving a bottom safe-area gap.
 */
export function useVisualViewport(): { isKeyboardOpen: boolean } {
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  useEffect(() => {
    let lastVvh = '';
    let lastTop = '';
    let lastAppHeight = '';

    const applyViewportProps = (nextVvh: string, nextTop: string) => {
      if (nextVvh !== lastVvh) {
        lastVvh = nextVvh;
        document.documentElement.style.setProperty('--vvh', nextVvh);
      }
      if (nextTop !== lastTop) {
        lastTop = nextTop;
        document.documentElement.style.setProperty('--vv-top', nextTop);
      }
    };

    const syncStandaloneAppHeight = () => {
      const nav = window.navigator as Navigator & { standalone?: boolean };
      const isStandalone =
        Boolean(nav.standalone) ||
        window.matchMedia?.('(display-mode: standalone)').matches ||
        window.matchMedia?.('(display-mode: fullscreen)').matches;

      const isPortraitPhone =
        isStandalone &&
        window.innerWidth <= 480 &&
        window.innerHeight >= window.innerWidth &&
        window.screen.height >= window.screen.width &&
        window.screen.width === window.innerWidth;

      if (isPortraitPhone) {
        // Clear any prior inline override so we can measure the CSS-resolved 100vh height.
        if (lastAppHeight !== '') {
          lastAppHeight = '';
          document.documentElement.style.removeProperty('--app-height');
        }
        const renderedHeight = document.documentElement.getBoundingClientRect().height;
        if (window.screen.height - renderedHeight > 2) {
          const nextAppHeight = `${window.screen.height}px`;
          lastAppHeight = nextAppHeight;
          document.documentElement.style.setProperty('--app-height', nextAppHeight);
        }
      } else if (lastAppHeight !== '') {
        lastAppHeight = '';
        document.documentElement.style.removeProperty('--app-height');
      }
    };

    const syncMetrics = (resetWindowScroll: boolean) => {
      const vv = window.visualViewport;
      if (!vv) {
        syncStandaloneAppHeight();
        applyViewportProps('var(--app-height)', '0px');
        setIsKeyboardOpen(false);
        return;
      }

      // Detect mobile soft keyboard shrink (on iOS standalone PWA with viewport-fit=cover,
      // closed visualViewport.height can sit ~59px below innerHeight due to safe-area-inset-top)
      const refHeight = Math.max(
        window.innerHeight,
        document.documentElement.clientHeight,
      );
      const kbOpen = vv.height < refHeight * 0.8;
      setIsKeyboardOpen(kbOpen);

      if (kbOpen) {
        applyViewportProps(
          `${Math.round(vv.height)}px`,
          `${Math.round(Math.max(0, vv.offsetTop))}px`,
        );
      } else {
        syncStandaloneAppHeight();
        applyViewportProps('var(--app-height)', '0px');
      }

      if (resetWindowScroll && (window.scrollY !== 0 || window.scrollX !== 0)) {
        window.scrollTo(0, 0);
      }
    };

    const handleResize = () => syncMetrics(true);
    const handleScroll = () => syncMetrics(false);

    handleResize();
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', handleResize);
      vv.addEventListener('scroll', handleScroll);
    }
    window.addEventListener('resize', handleResize);

    return () => {
      if (vv) {
        vv.removeEventListener('resize', handleResize);
        vv.removeEventListener('scroll', handleScroll);
      }
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Prevent browser pinch-zoom across the app and request portrait orientation lock where supported
  useEffect(() => {
    const preventPinchZoom = (e: Event) => {
      if (e.cancelable) {
        e.preventDefault();
      }
    };

    const preventMultiTouch = (e: TouchEvent) => {
      if (e.touches.length > 1 && e.cancelable) {
        e.preventDefault();
      }
    };

    const lockPortraitOrientation = async () => {
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (lockType: string) => Promise<void>;
      };
      if (typeof orientation?.lock !== 'function') return;
      try {
        await orientation.lock('portrait-primary');
      } catch {
        try {
          await orientation.lock('portrait');
        } catch {
          // Unsupported in iOS Safari and non-fullscreen browser tabs
        }
      }
    };

    void lockPortraitOrientation();

    const handleFirstGesture = () => {
      void lockPortraitOrientation();
    };

    document.addEventListener('gesturestart', preventPinchZoom, { passive: false });
    document.addEventListener('gesturechange', preventPinchZoom, { passive: false });
    document.addEventListener('touchstart', preventMultiTouch, { passive: false });
    document.addEventListener('touchmove', preventMultiTouch, { passive: false });
    window.addEventListener('pointerdown', handleFirstGesture, {
      once: true,
      capture: true,
    });

    return () => {
      document.removeEventListener('gesturestart', preventPinchZoom);
      document.removeEventListener('gesturechange', preventPinchZoom);
      document.removeEventListener('touchstart', preventMultiTouch);
      document.removeEventListener('touchmove', preventMultiTouch);
      window.removeEventListener('pointerdown', handleFirstGesture, {
        capture: true,
      });
    };
  }, []);

  return { isKeyboardOpen };
}
