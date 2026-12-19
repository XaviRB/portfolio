import { useCallback, useEffect, useState } from 'react';

export function useWindowSize(): { w: number; h: number } {
  const getSize = useCallback(() => ({
    w: window.innerWidth,
    h: window.innerHeight,
  }), []);

  const [size, setSize] = useState(getSize);

  useEffect(() => {
    const handler = () => setSize(getSize());
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, [getSize]);

  return size;
}
