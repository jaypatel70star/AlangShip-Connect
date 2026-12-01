import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Anchor,
  BarChart3,
  CheckCircle2,
  FileCheck2,
  Globe,
  LayoutGrid,
  ShieldCheck,
  Ship,
  TrendingUp,
} from 'lucide-react';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'vessels', label: 'Fleet Tonnage', icon: Ship },
  { id: 'contracts', label: 'MoA Pipeline', icon: FileCheck2 },
  { id: 'analytics', label: 'LDT Analytics', icon: BarChart3 },
];

const ROUTE_NODES = [
  { x: 36, y: 58, label: 'Suez' },
  { x: 64, y: 66, label: 'Fujairah' },
  { x: 96, y: 74, label: 'Alang-Sosiya', hub: true },
  { x: 146, y: 92, label: 'Colombo' },
  { x: 186, y: 84, label: 'Singapore' },
  { x: 214, y: 64, label: 'Busan' },
];

const TAB_DATA = {
  overview: {
    title: 'Sovereign Broking Telemetry',
    badge: 'Live Desk',
    kpis: [
      { label: 'Gross Deal Volume', value: '₹210.4 Cr', delta: '+18.6%', color: '#f3d98b', pts: '0,24 14,20 28,22 42,13 56,15 70,6 84,3' },
      { label: 'Mean Alang Rate', value: '₹44,500/LDT', delta: '+6.4%', color: '#34d399', pts: '0,22 14,19 28,16 42,18 56,11 70,9 84,4' },
      { label: 'Brokerage Yield', value: '1.75%', delta: '+0.25%', color: '#d4af37', pts: '0,20 14,21 28,15 42,17 56,12 70,10 84,5' },
      { label: 'Active LDT', value: '69,320 MT', delta: '+14.2%', color: '#cbd5e1', pts: '0,24 14,18 28,19 42,12 56,14 70,8 84,2' },
    ],
    chartTitle: 'Alang ₹/LDT & Contract Trend',
    chartDelta: '+14.8% YoY',
    areaPath: 'M0 98 L42 82 L84 86 L126 62 L168 68 L210 46 L252 54 L294 34 L336 42 L378 24 L420 12',
    pointsY: [98, 82, 86, 62, 68, 46, 54, 34, 42, 24, 12],
    donutTitle: 'Tonnage by Class',
    donutCenter: '69K MT',
    donutLegend: [
      { label: 'Tankers 42%', color: '#d4af37', dash: '88 202', offset: '0' },
      { label: 'Bulk 31%', color: '#34d399', dash: '62 202', offset: '-88' },
      { label: 'Container 27%', color: '#cbd5e1', dash: '52 202', offset: '-150' },
    ],
    barTitle: 'Margin & Brokerage Analysis',
    bars: [38, 46, 42, 58, 64, 52, 68, 76, 71, 84, 89, 95],
  },
  vessels: {
    title: 'Fleet Tonnage & Anchorage Registry',
    badge: '6 Vessels Active',
    kpis: [
      { label: 'Total Fleet LDT', value: '69,320 MT', delta: '+9,850 MT', color: '#f3d98b', pts: '0,22 14,22 28,17 42,14 56,12 70,7 84,2' },
      { label: 'HKC Green Fleet', value: '83.3%', delta: '5 / 6 Ships', color: '#34d399', pts: '0,20 14,18 28,18 42,11 56,11 70,6 84,4' },
      { label: 'Avg Vessel LDT', value: '11,553 MT', delta: '+8.4%', color: '#d4af37', pts: '0,24 14,19 28,16 42,15 56,10 70,9 84,5' },
      { label: 'Gas-Free Ready', value: '50% Hulls', delta: 'Hot Work OK', color: '#cbd5e1', pts: '0,18 14,16 28,14 42,15 56,12 70,8 84,6' },
    ],
    chartTitle: 'Tonnage LDT Capacity Across Active Fleet',
    chartDelta: '5,420 – 16,400 MT',
    areaPath: 'M0 78 L42 64 L84 32 L126 52 L168 92 L210 58 L252 40 L294 26 L336 48 L378 30 L420 18',
    pointsY: [78, 64, 32, 52, 92, 58, 40, 26, 48, 30, 18],
    donutTitle: 'Anchorage Readiness',
    donutCenter: '4 Roads',
    donutLegend: [
      { label: 'Alang Outer 50%', color: '#d4af37', dash: '101 202', offset: '0' },
      { label: 'Pipavav/Kandla 33%', color: '#34d399', dash: '67 202', offset: '-101' },
      { label: 'En Route 17%', color: '#cbd5e1', dash: '34 202', offset: '-168' },
    ],
    barTitle: 'Vessel LDT Distribution (x1,000 MT)',
    bars: [60, 98, 75, 42, 68, 86, 54, 72, 90, 64, 78, 96],
  },
  contracts: {
    title: 'MoA & Beaching Compliance Pipeline',
    badge: 'MoA Governance',
    kpis: [
      { label: 'Contracted Value', value: '₹22.55 Cr', delta: 'ASC-MOA-0101', color: '#f3d98b', pts: '0,24 14,24 28,18 42,18 56,10 70,6 84,3' },
      { label: 'MoA Sign-Offs', value: '100% Dual', delta: 'Verified', color: '#34d399', pts: '0,22 14,16 28,14 42,12 56,9 70,6 84,4' },
      { label: 'GMB Plot Cleared', value: 'Plot 84 & V-7', delta: 'Active', color: '#d4af37', pts: '0,20 14,19 28,16 42,14 56,11 70,8 84,5' },
      { label: 'Escrow Released', value: '10% Deposit', delta: '₹2.25 Cr', color: '#cbd5e1', pts: '0,23 14,21 28,18 42,16 56,13 70,9 84,6' },
    ],
    chartTitle: '6-Stage Beaching Clearance Velocity',
    chartDelta: '33% Completed',
    areaPath: 'M0 95 L42 88 L84 74 L126 60 L168 48 L210 42 L252 38 L294 30 L336 24 L378 18 L420 10',
    pointsY: [95, 88, 74, 60, 48, 42, 38, 30, 24, 18, 10],
    donutTitle: 'MoA Milestone Status',
    donutCenter: '2 / 6',
    donutLegend: [
      { label: 'Cleared 34%', color: '#34d399', dash: '69 202', offset: '0' },
      { label: 'In Review 33%', color: '#d4af37', dash: '67 202', offset: '-69' },
      { label: 'Scheduled 33%', color: '#cbd5e1', dash: '66 202', offset: '-136' },
    ],
    barTitle: 'Plot Allocation & Clearance Tempo',
    bars: [92, 86, 65, 52, 40, 28, 84, 72, 60, 48, 76, 88],
  },
  analytics: {
    title: 'LDT Metallurgy & Brokerage Yield Analytics',
    badge: '₹/LDT Index',
    kpis: [
      { label: 'Peak LPG Rate', value: '₹47,500/LDT', delta: '+9.2%', color: '#f3d98b', pts: '0,22 14,18 28,14 42,12 56,9 70,5 84,2' },
      { label: 'Steel Plate Yield', value: '82.0% LDT', delta: '56,842 MT', color: '#34d399', pts: '0,16 14,15 28,14 42,13 56,10 70,8 84,5' },
      { label: 'Non-Ferrous Alloy', value: '5.0% LDT', delta: '3,466 MT', color: '#d4af37', pts: '0,21 14,19 28,17 42,16 56,12 70,9 84,6' },
      { label: 'Est. Brokerage Pool', value: '₹3.15 Cr', delta: '@ 1.5% Fee', color: '#cbd5e1', pts: '0,24 14,20 28,17 42,14 56,11 70,7 84,3' },
    ],
    chartTitle: 'Annualized Alang ₹/LDT Price Spread',
    chartDelta: '₹42.1K – ₹47.5K',
    areaPath: 'M0 84 L42 78 L84 72 L126 66 L168 58 L210 62 L252 44 L294 38 L336 28 L378 20 L420 14',
    pointsY: [84, 78, 72, 66, 58, 62, 44, 38, 28, 20, 14],
    donutTitle: 'Scrap Recovery Split',
    donutCenter: '82% Stl',
    donutLegend: [
      { label: 'Plate Steel 82%', color: '#d4af37', dash: '150 202', offset: '0' },
      { label: 'Non-Ferrous 10%', color: '#34d399', dash: '32 202', offset: '-150' },
      { label: 'Machinery 8%', color: '#cbd5e1', dash: '20 202', offset: '-182' },
    ],
    barTitle: 'Brokerage Fee Forecast (₹ Lakhs)',
    bars: [44, 52, 49, 63, 70, 66, 79, 82, 86, 91, 94, 98],
  },
};

const Executive3DPanel = ({ stats }) => {
  const stageRef = useRef(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [tilt, setTilt] = useState({ rx: 5, ry: -9 });
  const [hovered, setHovered] = useState(false);

  const handleMouseMove = (e) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-py * 8).toFixed(2)),
      ry: Number((px * 10).toFixed(2)),
    });
  };

  const handleMouseLeave = () => {
    setHovered(false);
    setTilt({ rx: 5, ry: -9 });
  };

  const view = TAB_DATA[activeTab] || TAB_DATA.overview;
  const xs = [0, 42, 84, 126, 168, 210, 252, 294, 336, 378, 420];

  return (
    <div
      ref={stageRef}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        perspective: '1700px',
        padding: '12px 4px 28px',
      }}
    >
      <div
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${hovered ? 1.01 : 1})`,
          transformStyle: 'preserve-3d',
          transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.35s ease',
          borderRadius: 24,
          background: 'linear-gradient(155deg, rgba(16, 18, 26, 0.96) 0%, rgba(7, 8, 12, 0.98) 100%)',
          border: '1.5px solid rgba(212, 175, 55, 0.55)',
          boxShadow: hovered
            ? '0 38px 84px -20px rgba(0, 0, 0, 0.95), 0 0 48px rgba(212, 175, 55, 0.28), inset 0 0 26px rgba(212, 175, 55, 0.08)'
            : '0 30px 70px -18px rgba(0, 0, 0, 0.92), 0 0 32px rgba(212, 175, 55, 0.18), inset 0 0 18px rgba(212, 175, 55, 0.06)',
          overflow: 'hidden',
          display: 'grid',
          gridTemplateColumns: 'minmax(160px, 200px) 1fr',
          minHeight: 465,
        }}
        className="exec-3d-shell"
      >
        {/* Left Luxury Obsidian Tablet Sidebar */}
        <div
          style={{
            borderRight: '1px solid rgba(212, 175, 55, 0.16)',
            background: 'rgba(8, 9, 14, 0.85)',
            padding: '20px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '4px 8px 18px' }}>
            <span
              style={{
                width: 28,
                height: 28,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #f3d98b, #d4af37)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Anchor size={14} color="#090b10" />
            </span>
            <span className="font-display" style={{ fontWeight: 700, fontSize: '1.08rem' }}>
              ASC <span style={{ color: '#e5c158' }}>Atelier</span>
            </span>
          </div>

          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: active ? '1px solid rgba(212, 175, 55, 0.45)' : '1px solid transparent',
                  textAlign: 'left',
                  fontSize: '0.84rem',
                  fontWeight: active ? 600 : 500,
                  color: active ? '#f6e2a5' : '#9c9689',
                  background: active
                    ? 'linear-gradient(90deg, rgba(212, 175, 55, 0.24), rgba(212, 175, 55, 0.06))'
                    : 'transparent',
                  transition: 'background 0.2s ease, color 0.2s ease, border-color 0.2s ease',
                }}
              >
                <Icon size={15} />
                {item.label}
              </button>
            );
          })}

          <div
            className="hide-sm"
            style={{
              marginTop: 'auto',
              padding: 12,
              borderRadius: 12,
              background: 'rgba(212, 175, 55, 0.08)',
              border: '1px solid rgba(212, 175, 55, 0.22)',
              fontSize: '0.75rem',
            }}
          >
            <div style={{ color: '#e5c158', fontWeight: 700, marginBottom: 2 }}>ALANG TIDE WINDOW</div>
            <div style={{ color: 'var(--text-secondary)' }}>Spring High • 10.4m</div>
          </div>
        </div>

        {/* Right Dynamic Analytics Surface */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <h3 style={{ fontSize: '1.38rem', fontWeight: 700, color: '#f7f4ec' }}>
                  {view.title}
                </h3>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Move cursor across console for live 3D parallax • Active view:{' '}
                  <strong style={{ color: '#e5c158', textTransform: 'capitalize' }}>
                    {SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label}
                  </strong>
                </span>
              </div>
              <span className="badge badge-negotiation">
                <Activity size={12} />{' '}
                {activeTab === 'overview' ? `${stats?.availableVessels || 4} Live Ships` : view.badge}
              </span>
            </div>

            {/* 4 KPI Sparkline Cards */}
            <div className="grid-4" style={{ gap: 10 }}>
              {view.kpis.map((kpi, idx) => (
                <div
                  key={kpi.label}
                  style={{
                    padding: '12px 13px',
                    borderRadius: 13,
                    background: 'rgba(19, 22, 31, 0.82)',
                    border: '1px solid rgba(212, 175, 55, 0.18)',
                  }}
                >
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                    {kpi.label}
                  </div>
                  <div className="font-mono" style={{ fontSize: '1.06rem', fontWeight: 700, color: '#f7f4ec' }}>
                    {activeTab === 'overview' && idx === 1 && stats?.avgPricePerLdt
                      ? `₹${Number(stats.avgPricePerLdt).toLocaleString('en-IN')}/LDT`
                      : activeTab === 'vessels' && idx === 0 && stats?.totalLdtListed
                      ? `${Number(stats.totalLdtListed).toLocaleString('en-IN')} MT`
                      : kpi.value}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 4 }}>
                    <span style={{ fontSize: '0.72rem', color: '#34d399', fontWeight: 600 }}>
                      {kpi.delta}
                    </span>
                    <svg width="74" height="24" viewBox="0 0 86 28" aria-hidden="true">
                      <motion.polyline
                        fill="none"
                        stroke={kpi.color}
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={kpi.pts}
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.65, delay: idx * 0.06 }}
                      />
                    </svg>
                  </div>
                </div>
              ))}
            </div>

            {/* Middle Row: Area Trend + Donut Breakdown */}
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(240px, 1.8fr) 1fr', gap: 12 }} className="exec-mid-grid">
              <div
                style={{
                  padding: 14,
                  borderRadius: 14,
                  background: 'rgba(19, 22, 31, 0.78)',
                  border: '1px solid rgba(212, 175, 55, 0.16)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>{view.chartTitle}</span>
                  <span style={{ fontSize: '0.74rem', color: '#e5c158' }} className="font-mono">
                    {view.chartDelta}
                  </span>
                </div>

                <svg viewBox="0 0 420 120" width="100%" height="115" aria-hidden="true">
                  <defs>
                    <linearGradient id="areaGold" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#d4af37" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#d4af37" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  <g stroke="rgba(212,175,55,0.1)" strokeWidth="1">
                    <line x1="0" y1="30" x2="420" y2="30" />
                    <line x1="0" y1="65" x2="420" y2="65" />
                    <line x1="0" y1="100" x2="420" y2="100" />
                  </g>
                  <path d={`${view.areaPath} L420 115 L0 115 Z`} fill="url(#areaGold)" />
                  <motion.path
                    d={view.areaPath}
                    fill="none"
                    stroke="#f3d98b"
                    strokeWidth="2.5"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.7 }}
                  />
                  {xs.map((x, i) => (
                    <circle key={x} cx={x} cy={view.pointsY[i]} r="3" fill="#f3d98b" />
                  ))}
                </svg>
              </div>

              <div
                style={{
                  padding: 14,
                  borderRadius: 14,
                  background: 'rgba(19, 22, 31, 0.78)',
                  border: '1px solid rgba(212, 175, 55, 0.16)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>{view.donutTitle}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 6 }}>
                  <svg width="86" height="86" viewBox="0 0 90 90" aria-hidden="true">
                    <circle cx="45" cy="45" r="32" fill="none" stroke="#1e2230" strokeWidth="11" />
                    {view.donutLegend.map((seg) => (
                      <circle
                        key={seg.label}
                        cx="45"
                        cy="45"
                        r="32"
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="11"
                        strokeDasharray={seg.dash}
                        strokeDashoffset={seg.offset}
                        transform="rotate(-90 45 45)"
                      />
                    ))}
                    <text x="45" y="49" textAnchor="middle" fill="#f7f4ec" fontSize="10" fontWeight="700" fontFamily="monospace">
                      {view.donutCenter}
                    </text>
                  </svg>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: '0.73rem' }}>
                    {view.donutLegend.map((seg) => (
                      <span key={seg.label}>
                        <strong style={{ color: seg.color }}>●</strong> {seg.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Row: Contextual Route / Pipeline Panel + Bar Analysis */}
            <div className="grid-2" style={{ gap: 12 }}>
              {activeTab === 'contracts' ? (
                <div
                  style={{
                    padding: 14,
                    borderRadius: 14,
                    background: 'rgba(19, 22, 31, 0.78)',
                    border: '1px solid rgba(212, 175, 55, 0.16)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <ShieldCheck size={14} color="#34d399" /> Active Alang MoA Clearance Gates
                  </span>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '0.74rem' }}>
                    {[
                      { label: 'MoA Dual Sign-off', done: true },
                      { label: 'GMB Plot 84 Permit', done: true },
                      { label: 'Customs Arrival NoC', done: false },
                      { label: 'Gas-Free Hot Work', done: false },
                    ].map((g) => (
                      <div
                        key={g.label}
                        style={{
                          padding: '7px 9px',
                          borderRadius: 8,
                          background: 'rgba(8, 10, 15, 0.75)',
                          border: `1px solid ${g.done ? 'rgba(52, 211, 153, 0.32)' : 'rgba(212, 175, 55, 0.18)'}`,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <CheckCircle2 size={13} color={g.done ? '#34d399' : '#847f73'} />
                        <span>{g.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    padding: 14,
                    borderRadius: 14,
                    background: 'rgba(19, 22, 31, 0.78)',
                    border: '1px solid rgba(212, 175, 55, 0.16)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Globe size={14} color="#e5c158" />{' '}
                      {activeTab === 'vessels'
                        ? 'Vessel Anchorage Vectors → Alang'
                        : 'Inbound Fleet Corridors → Alang'}
                    </span>
                  </div>

                  <svg viewBox="0 0 250 115" width="100%" height="105" aria-hidden="true">
                    {Array.from({ length: 12 }).map((_, r) =>
                      Array.from({ length: 24 }).map((__, c) => (
                        <circle
                          key={`${r}-${c}`}
                          cx={10 + c * 10}
                          cy={10 + r * 9}
                          r="0.9"
                          fill="rgba(212, 175, 55, 0.18)"
                        />
                      ))
                    )}

                    {ROUTE_NODES.filter((n) => !n.hub).map((node) => (
                      <path
                        key={node.label}
                        d={`M ${node.x} ${node.y} Q ${(node.x + 96) / 2} ${Math.min(node.y, 74) - 22} 96 74`}
                        fill="none"
                        stroke="rgba(229, 193, 88, 0.45)"
                        strokeWidth="1.3"
                        strokeDasharray="3 3"
                      />
                    ))}

                    {ROUTE_NODES.map((node) => (
                      <g key={node.label}>
                        {node.hub && (
                          <circle cx={node.x} cy={node.y} r="10" fill="rgba(212, 175, 55, 0.35)" className="animate-pulse-beacon" />
                        )}
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={node.hub ? 4.2 : 2.8}
                          fill={node.hub ? '#f3d98b' : '#cbd5e1'}
                        />
                        <text
                          x={node.x + 5}
                          y={node.y + 3}
                          fill={node.hub ? '#f6e2a5' : '#9c9689'}
                          fontSize="7"
                          fontFamily="monospace"
                        >
                          {node.label}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>
              )}

              <div
                style={{
                  padding: 14,
                  borderRadius: 14,
                  background: 'rgba(19, 22, 31, 0.78)',
                  border: '1px solid rgba(212, 175, 55, 0.16)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <TrendingUp size={14} color="#34d399" /> {view.barTitle}
                  </span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Monthly</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', height: 95, gap: 6, paddingTop: 10 }}>
                  {view.bars.map((val, i) => (
                    <div
                      key={`${activeTab}-${i}`}
                      style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, height: '100%', justifyContent: 'flex-end' }}
                    >
                      <motion.div
                        initial={{ scaleY: 0 }}
                        animate={{ scaleY: 1 }}
                        transition={{ duration: 0.4, delay: i * 0.03 }}
                        style={{
                          width: '100%',
                          maxWidth: 14,
                          height: `${val}%`,
                          transformOrigin: 'bottom',
                          borderRadius: '4px 4px 2px 2px',
                          background: 'linear-gradient(180deg, #f3d98b 0%, #b08d28 100%)',
                        }}
                      />
                      <span style={{ fontSize: '0.62rem', color: 'var(--text-muted)' }}>
                        {['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'][i]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};

export default Executive3DPanel;
