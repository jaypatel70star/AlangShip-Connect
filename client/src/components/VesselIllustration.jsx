import React, { useState } from 'react';

const THEME_IMAGES = {
  bulk: '/images/vessel-bulk.jpg',
  tanker: '/images/vessel-tanker.jpg',
  container: '/images/vessel-container.jpg',
  gas: '/images/vessel-gas.jpg',
  cargo: '/images/vessel-cargo.jpg',
  roro: '/images/vessel-cargo.jpg',
  offshore: '/images/vessel-bulk.jpg',
};

const THEME_PALETTES = {
  bulk: { sky: '#0c2342', hull: '#1e293b', stripe: '#f97316', accent: '#38bdf8' },
  tanker: { sky: '#1a162d', hull: '#7f1d1d', stripe: '#f59e0b', accent: '#fb7185' },
  container: { sky: '#0a2638', hull: '#0f172a', stripe: '#0ea5e9', accent: '#34d399' },
  cargo: { sky: '#0e2238', hull: '#334155', stripe: '#eab308', accent: '#38bdf8' },
  roro: { sky: '#162038', hull: '#1e3a5f', stripe: '#fb923c', accent: '#fbbf24' },
  gas: { sky: '#072433', hull: '#1e293b', stripe: '#38bdf8', accent: '#22d3ee' },
  offshore: { sky: '#112236', hull: '#0f172a', stripe: '#f97316', accent: '#38bdf8' },
};

const VesselIllustration = ({
  type = 'Bulk Carrier',
  theme = 'bulk',
  imageUrl = '',
  height = 190,
  forceSvg = false,
}) => {
  const [imgError, setImgError] = useState(false);
  const resolvedSrc = !forceSvg && !imgError ? imageUrl || THEME_IMAGES[theme] || THEME_IMAGES.bulk : '';

  if (resolvedSrc) {
    return (
      <div style={{ height, width: '100%', overflow: 'hidden', position: 'relative', background: '#041021' }}>
        <img
          src={resolvedSrc}
          alt={type}
          onError={() => setImgError(true)}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="vessel-photo-img"
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(4,12,26,0.22) 0%, transparent 45%, rgba(4,12,26,0.68) 100%)',
          }}
        />
      </div>
    );
  }

  const p = THEME_PALETTES[theme] || THEME_PALETTES.bulk;

  return (
    <div
      style={{
        height,
        width: '100%',
        position: 'relative',
        overflow: 'hidden',
        background: `radial-gradient(circle at 75% 22%, rgba(249,115,22,0.22), transparent 52%), linear-gradient(180deg, ${p.sky} 0%, #07162b 72%, #041021 100%)`,
      }}
    >
      <svg
        viewBox="0 0 420 200"
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <g opacity="0.14" stroke="#7dd3fc" strokeWidth="0.6">
          <line x1="0" y1="45" x2="420" y2="45" strokeDasharray="4 6" />
          <line x1="0" y1="95" x2="420" y2="95" strokeDasharray="4 6" />
          <line x1="110" y1="0" x2="110" y2="155" strokeDasharray="4 6" />
          <line x1="305" y1="0" x2="305" y2="155" strokeDasharray="4 6" />
        </g>

        <g className="animate-float-ship">
          <rect x="275" y="76" width="38" height="46" rx="2" fill="#e2e8f0" />
          <rect x="279" y="83" width="30" height="6" rx="1" fill="#0f172a" />
          <rect x="270" y="71" width="48" height="7" rx="1.5" fill="#f8fafc" />
          <path d="M300 71 L304 54 L317 54 L314 71 Z" fill={p.stripe} />
          <path d="M62 121 L344 121 L328 148 L88 148 Q73 148 62 121 Z" fill={p.hull} />
          <path d="M74 139 L333 139 L329 147 L86 147 Z" fill={p.stripe} opacity="0.92" />
        </g>

        <path d="M0 146 Q55 139 110 146 T220 146 T330 146 T440 146 L440 200 L0 200 Z" fill="#061b35" />
      </svg>
    </div>
  );
};

export default VesselIllustration;
