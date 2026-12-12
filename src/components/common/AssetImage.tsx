import { useState, type ImgHTMLAttributes, type ReactNode } from 'react';
import { assetUrl } from '../../utils/assetUrl';

const failedAssetUrls = new Set<string>();

interface AssetImageProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'onError'> {
  src?: string | null;
  fallback: ReactNode;
}

/**
 * Renders a static asset image with automatic fallback when missing or failed.
 * Remembers failed URLs at module scope so absent future assets render fallbacks
 * cleanly with zero flicker while drop-in WebPs load immediately once present.
 */
export function AssetImage({ src, fallback, alt = '', ...rest }: AssetImageProps) {
  const resolved = src ? assetUrl(src) : null;
  const [, setTick] = useState(0);

  if (!resolved || failedAssetUrls.has(resolved)) {
    return <>{fallback}</>;
  }

  return (
    <img
      src={resolved}
      alt={alt}
      draggable={false}
      onError={() => {
        failedAssetUrls.add(resolved);
        setTick((t) => t + 1);
      }}
      {...rest}
    />
  );
}
