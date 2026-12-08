import { useEffect, useState } from 'react';

/**
 * Syncs `window.visualViewport` height & vertical offset into CSS custom
 * properties (`--vvh`, `--vv-top`) ONLY while the mobile soft keyboard is open.
 * When closed, leaves `--vvh: 100%` so iPhone standalone PWAs fill the full
 * display edge-to-edge without leaving a bottom safe-area gap.
 */
export function useVisualViewport(): { isKeyboardOpen: boolean } {
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);

  useEffect(() => {
    let lastVvh = '';
    let lastTop = '';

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

    const syncMetrics = (resetWindowScroll: boolean) => {
      const vv = window.visualViewport;
      if (!vv) {
        applyViewportProps('100%', '0px');
        setIsKeyboardOpen(false);
        return;
      }

      // Detect mobile soft keyboard shrink (on iOS standalone PWA with viewport-fit=cover,
      // closed visualViewport.height can sit ~59px below innerHeight due to safe-area-inset-top)
      const kbOpen = vv.height < window.innerHeight * 0.8;
      setIsKeyboardOpen(kbOpen);

      if (kbOpen) {
        applyViewportProps(
          `${Math.round(vv.height)}px`,
          `${Math.round(Math.max(0, vv.offsetTop))}px`,
        );
      } else {
        applyViewportProps('100%', '0px');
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

  return { isKeyboardOpen };
}
