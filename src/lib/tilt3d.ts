/**
 * Anexa um efeito sutil de inclinação 3D (tilt) acelerado por GPU em cartões interativos.
 * Respeita automaticamente `prefers-reduced-motion` e dispositivos sem ponteiro fino.
 */
export function attachTilt3D(element: HTMLElement | null, maxTiltDeg = 5): () => void {
  if (!element || typeof window === 'undefined') {
    return () => undefined;
  }

  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia?.('(pointer: fine)').matches;
  if (prefersReducedMotion || !hasFinePointer) {
    return () => undefined;
  }

  let rafId: number | null = null;
  let rect: DOMRect | null = null;
  let targetRx = 0;
  let targetRy = 0;

  const applyTransform = () => {
    rafId = null;
    element.style.transform = `perspective(900px) rotateX(${targetRx.toFixed(2)}deg) rotateY(${targetRy.toFixed(2)}deg) translateZ(0)`;
  };

  const handleEnter = () => {
    rect = element.getBoundingClientRect();
    element.style.transition = 'transform 140ms ease-out';
  };

  const handleMove = (e: PointerEvent) => {
    if (!rect) {
      rect = element.getBoundingClientRect();
    }
    const px = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const py = (e.clientY - rect.top) / Math.max(rect.height, 1);
    targetRy = (px - 0.5) * 2 * maxTiltDeg;
    targetRx = -(py - 0.5) * 2 * maxTiltDeg;

    if (rafId === null) {
      rafId = requestAnimationFrame(applyTransform);
    }
  };

  const handleLeave = () => {
    rect = null;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    element.style.transition = 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)';
    element.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0)';
  };

  element.addEventListener('pointerenter', handleEnter, { passive: true });
  element.addEventListener('pointermove', handleMove, { passive: true });
  element.addEventListener('pointerleave', handleLeave, { passive: true });

  return () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    element.removeEventListener('pointerenter', handleEnter);
    element.removeEventListener('pointermove', handleMove);
    element.removeEventListener('pointerleave', handleLeave);
    element.style.transform = '';
    element.style.transition = '';
  };
}
