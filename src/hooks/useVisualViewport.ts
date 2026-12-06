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
    const update = () => {
      const vv = window.visualViewport;
      if (!vv) {
        document.documentElement.style.setProperty('--vvh', '100%');
        document.documentElement.style.setProperty('--vv-top', '0px');
        setIsKeyboardOpen(false);
        return;
      }

      // Detect mobile soft keyboard shrink (on iOS standalone PWA with viewport-fit=cover,
      // closed visualViewport.height can sit ~59px below innerHeight due to safe-area-inset-top)
      const kbOpen = vv.height < window.innerHeight * 0.8;
      setIsKeyboardOpen(kbOpen);

      if (kbOpen) {
        document.documentElement.style.setProperty('--vvh', `${Math.round(vv.height)}px`);
        document.documentElement.style.setProperty(
          '--vv-top',
          `${Math.round(Math.max(0, vv.offsetTop))}px`,
        );
      } else {
        document.documentElement.style.setProperty('--vvh', '100%');
        document.documentElement.style.setProperty('--vv-top', '0px');
      }

      if (window.scrollY !== 0 || window.scrollX !== 0) {
        window.scrollTo(0, 0);
      }
    };

    update();
    const vv = window.visualViewport;
    if (vv) {
      vv.addEventListener('resize', update);
      vv.addEventListener('scroll', update);
    }
    window.addEventListener('resize', update);

    return () => {
      if (vv) {
        vv.removeEventListener('resize', update);
        vv.removeEventListener('scroll', update);
      }
      window.removeEventListener('resize', update);
    };
  }, []);

  return { isKeyboardOpen };
}
