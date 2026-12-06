import { useEffect, useState } from 'react';
import type { BuilderDeviceMode } from '@shared';

function detectDevice(width: number): BuilderDeviceMode {
  if (width < 640) return 'mobile';
  if (width < 1024) return 'tablet';
  return 'desktop';
}

export function useViewportDevice(): BuilderDeviceMode {
  const [device, setDevice] = useState<BuilderDeviceMode>(() =>
    typeof window !== 'undefined' ? detectDevice(window.innerWidth) : 'desktop'
  );

  useEffect(() => {
    const onResize = () => setDevice(detectDevice(window.innerWidth));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return device;
}
