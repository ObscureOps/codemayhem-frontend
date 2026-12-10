import { useCallback, useEffect, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';

interface Options {
  axis: 'x' | 'y';
  side: 'start' | 'end';
  defaultSize: number;
  min: number;
  max: number;
  reserve: number;
}

export function useSplitPaneContainer(axis: 'x' | 'y') {
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const containerRef = useCallback((node: HTMLDivElement | null) => setElement(node), []);
  const [containerSize, setContainerSize] = useState(0);

  useEffect(() => {
    if (!element) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) setContainerSize(axis === 'x' ? rect.width : rect.height);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [axis, element]);

  return { containerRef, containerSize };
}

export function useSplitPane({ axis, side, defaultSize, min, max, reserve }: Options, containerSize: number) {
  const [size, setSize] = useState(defaultSize);
  const sign = side === 'start' ? 1 : -1;
  const clamp = useCallback((value: number) => {
    const ceiling = containerSize > 0 ? Math.min(max, Math.max(min, containerSize - reserve)) : max;
    return Math.min(Math.max(value, min), ceiling);
  }, [containerSize, max, min, reserve]);

  const onPointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    event.preventDefault();
    const start = axis === 'x' ? event.clientX : event.clientY;
    const startSize = size;
    const onMove = (move: PointerEvent) => {
      const pos = axis === 'x' ? move.clientX : move.clientY;
      setSize(clamp(startSize + (pos - start) * sign));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }, [axis, clamp, sign, size]);

  const nudge = useCallback((delta: number) => setSize((current) => clamp(current + delta)), [clamp]);
  return { size, onPointerDown, nudge };
}
