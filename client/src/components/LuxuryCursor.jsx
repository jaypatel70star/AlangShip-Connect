import { useEffect, useRef, useState } from 'react';

/**
 * Sovereign Champagne-Gold Luxury Cursor for desktop fine-pointer devices.
 * Uses GPU-composited translate3d + requestAnimationFrame smoothing and
 * gracefully disables itself on touch devices or prefers-reduced-motion.
 */
const LuxuryCursor = () => {
  const ringRef = useRef(null);
  const dotRef = useRef(null);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFinePointer || reducedMotion) return;

    document.body.classList.add('luxury-cursor-active');

    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let rafId;

    const interactiveSelector = 'a, button, [role="button"], select, input[type="range"], input[type="checkbox"], canvas';

    const onMouseMove = (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      setVisible(true);

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
      }

      const targetEl = e.target;
      setHovering(Boolean(targetEl && targetEl.closest && targetEl.closest(interactiveSelector)));
    };

    const onMouseLeave = () => setVisible(false);
    const onMouseDown = () => setPressed(true);
    const onMouseUp = () => setPressed(false);

    const tick = () => {
      ringX += (targetX - ringX) * 0.18;
      ringY += (targetY - ringY) * 0.18;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    rafId = requestAnimationFrame(tick);

    return () => {
      document.body.classList.remove('luxury-cursor-active');
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className="luxury-cursor-layer" aria-hidden="true">
      <div
        ref={ringRef}
        className={`luxury-cursor-ring ${hovering ? 'is-hover' : ''} ${pressed ? 'is-pressed' : ''}`}
      />
      <div
        ref={dotRef}
        className={`luxury-cursor-dot ${hovering ? 'is-hover' : ''} ${pressed ? 'is-pressed' : ''}`}
      />
    </div>
  );
};

export default LuxuryCursor;
