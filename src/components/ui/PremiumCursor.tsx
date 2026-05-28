import React, { useEffect, useRef, useState } from 'react';

/**
 * PremiumCursor — custom animated cursor with a glowing dot,
 * a trailing ring that eases toward the pointer, and a particle
 * trail that emits while moving. Disabled on touch / coarse pointers.
 */
const PremiumCursor: React.FC = () => {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [hovering, setHovering] = useState(false);

  useEffect(() => {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    if (coarse) return;
    setEnabled(true);

    const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const ring = { x: pointer.x, y: pointer.y };
    let lastEmit = 0;
    let lastX = pointer.x;
    let lastY = pointer.y;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0) translate(-50%, -50%)`;
      }

      // Emit particle trail when moving fast enough
      const now = performance.now();
      const dx = pointer.x - lastX;
      const dy = pointer.y - lastY;
      const speed = Math.hypot(dx, dy);
      if (now - lastEmit > 22 && speed > 2 && trailRef.current) {
        lastEmit = now;
        const p = document.createElement('span');
        p.className = 'pc-particle';
        const size = Math.min(10, 4 + speed * 0.12);
        p.style.cssText = `left:${pointer.x}px;top:${pointer.y}px;width:${size}px;height:${size}px;`;
        trailRef.current.appendChild(p);
        window.setTimeout(() => p.remove(), 700);
      }
      lastX = pointer.x;
      lastY = pointer.y;
    };

    const onOver = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null;
      if (!t) return;
      const interactive = t.closest('a, button, [role="button"], input, textarea, select, [data-cursor="hover"]');
      setHovering(!!interactive);
    };

    const onDown = () => ringRef.current?.classList.add('pc-ring-press');
    const onUp = () => ringRef.current?.classList.remove('pc-ring-press');

    const tick = () => {
      ring.x += (pointer.x - ring.x) * 0.18;
      ring.y += (pointer.y - ring.y) * 0.18;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ring.x}px, ${ring.y}px, 0) translate(-50%, -50%)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerover', onOver, { passive: true });
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    document.documentElement.classList.add('pc-active');

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerover', onOver);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.documentElement.classList.remove('pc-active');
    };
  }, []);

  if (!enabled) return null;

  return (
    <>
      <div ref={trailRef} className="pointer-events-none fixed inset-0 z-[9998]" aria-hidden />
      <div
        ref={ringRef}
        aria-hidden
        className={`pc-ring ${hovering ? 'pc-ring-hover' : ''}`}
      />
      <div ref={dotRef} aria-hidden className="pc-dot" />
    </>
  );
};

export default PremiumCursor;
