import { useRef, useState } from 'react';

/**
 * Luxury 3D perspective card with pointer-tracked rotateX/rotateY
 * and a champagne-gold & platinum satin reflection sheen.
 */
const Tilt3DCard = ({ children, className = '', style = {}, maxTilt = 7 }) => {
  const cardRef = useRef(null);
  const [transform, setTransform] = useState(
    'perspective(1200px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)'
  );
  const [glowPos, setGlowPos] = useState({ x: 50, y: 50, opacity: 0 });

  const handleMouseMove = (e) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = cardRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;

    const rotateY = (px - 0.5) * (maxTilt * 2);
    const rotateX = (0.5 - py) * (maxTilt * 2);

    setTransform(
      `perspective(1200px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(0, -7px, 14px)`
    );
    setGlowPos({ x: px * 100, y: py * 100, opacity: 1 });
  };

  const handleMouseLeave = () => {
    setTransform('perspective(1200px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)');
    setGlowPos((prev) => ({ ...prev, opacity: 0 }));
  };

  return (
    <div
      ref={cardRef}
      className={`tilt-3d-card ${className}`}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        ...style,
        transform,
        transformStyle: 'preserve-3d',
        position: 'relative',
      }}
    >
      <div
        className="tilt-3d-sheen"
        aria-hidden="true"
        style={{
          opacity: glowPos.opacity,
          background: `radial-gradient(circle at ${glowPos.x}% ${glowPos.y}%, rgba(243, 217, 139, 0.22), rgba(212, 175, 55, 0.08) 38%, transparent 72%)`,
        }}
      />
      {children}
    </div>
  );
};

export default Tilt3DCard;
