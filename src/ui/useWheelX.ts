// =============================================================================
// Mausrad blättert waagerecht (Wunsch Pascal 8.12.2026, Torkarten im Spielbericht):
// In einem Bereich, der nur seitwärts scrollt, schiebt das normale Mausrad den Inhalt
// nach links/rechts. Am Rand (nichts mehr zu blättern) bleibt das Rad unberührt.
// =============================================================================
import { useEffect, useRef } from 'react';

export function useWheelX<T extends HTMLElement>(active = true) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !active) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return; // Touchpad seitwärts / Zoom
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 0) return;
      const step = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * el.clientWidth : e.deltaY;
      const next = Math.max(0, Math.min(max, el.scrollLeft + step));
      if (next === el.scrollLeft) return;
      e.preventDefault();
      el.scrollLeft = next;
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [active]);
  return ref;
}
