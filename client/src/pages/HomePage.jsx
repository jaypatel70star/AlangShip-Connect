import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Cog,
  Crown,
  FileCheck2,
  Handshake,
  Leaf,
  MapPin,
  Pause,
  Play,
  Ship,
  Star,
  TrendingUp,
  Waves,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import AnimatedCounter from '../components/AnimatedCounter';
import Executive3DPanel from '../components/Executive3DPanel';
import Ship3DScene from '../components/Ship3DScene';
import Tilt3DCard from '../components/Tilt3DCard';
import VesselCard from '../components/VesselCard';

const HERO_3D_CLASSES = ['Bulk Carrier', 'Oil Tanker', 'Container Ship', 'LPG / LNG Carrier'];

const PIPELINE_STEPS = [
  {
    step: '01',
    title: 'List & Verify Tonnage',
    desc: 'Ship owners and brokers publish vessel LDT, IMO specs, gas-free status, and HKC Green Passport credentials.',
    icon: Ship,
  },
  {
    step: '02',
    title: 'Bid & Counter-Negotiate',
    desc: 'Alang-Sosiya plot holders submit ₹/LDT bids with L/C terms and negotiate counter-offers in real time.',
    icon: Handshake,
  },
  {
    step: '03',
    title: 'Digital MoA & GMB Clearance',
    desc: 'Accepted deals auto-generate a Memorandum of Agreement tracking GMB plot permission, Customs NoC, and beaching.',
    icon: FileCheck2,
  },
  {
    step: '04',
    title: 'Escrow & Brokerage Settlement',
    desc: 'Track 10% earnest deposits, irrevocable L/C releases, and automated ship-broker commission disbursements.',
    icon: Calculator,
  },
];

const ALANG_HUB_SHOWCASE = [
  {
    to: '/tide-scheduler',
    tag: 'Gulf of Khambhat',
    title: 'Spring-Tide Beaching Scheduler',
    desc: 'Reserve verified Amavasya & Purnima high-tide slots matched to safe draft & plot depth.',
    cta: 'Open Tide Desk',
    icon: Waves,
  },
  {
    to: '/alang-plots',
    tag: 'Coastline Intelligence',
    title: 'Alang-Sosiya Plot Map',
    desc: 'Inspect live Alang & Sosiya yard occupancy, max LDT capacities, and HKC compliance pins.',
    cta: 'Explore Plots',
    icon: MapPin,
  },
  {
    to: '/compliance',
    tag: 'HKC 2009 • GMB • GPCB',
    title: 'IHM Green Compliance Vault',
    desc: 'Track 7-point statutory clearances from IHM Part-I to Gas-Free & Customs Arrival NoC.',
    cta: 'Check Vault',
    icon: Leaf,
  },
  {
    to: '/scrap-market',
    tag: 'Downstream Recovery',
    title: 'Marine Equipment & Scrap Market',
    desc: 'Source recovered auxiliary engines, ship steel plates, anchors, and cranes directly in ₹.',
    cta: 'Browse Market',
    icon: Cog,
  },
];

const HomePage = () => {
  const [vessels, setVessels] = useState([]);
  const [stats, setStats] = useState({
    totalVessels: 6,
    availableVessels: 4,
    activeContracts: 1,
    totalLdtListed: 69320,
    avgPricePerLdt: 44500,
    marketRates: [],
  });
  const [motionPaused, setMotionPaused] = useState(false);
  const [heroShipClass, setHeroShipClass] = useState('Bulk Carrier');
  const [heroParallax, setHeroParallax] = useState({ x: 0, y: 0 });
  const heroRef = useRef(null);

  // Motion UI 3D scroll-driven hero depth
  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroContentY = useTransform(scrollYProgress, [0, 1], [0, 64]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.85], [1, 0.25]);

  useEffect(() => {
    const loadHomeData = async () => {
      try {
        const [vesselRes, statsRes] = await Promise.all([
          apiRequest('/vessels?sort=ldt_desc'),
          apiRequest('/dashboard/public-stats'),
        ]);
        setVessels(vesselRes.slice(0, 3));
        setStats(statsRes);
      } catch {
        // Keep initial graceful defaults
      }
    };
    loadHomeData();
  }, []);

  const handleHeroMouseMove = (e) => {
    if (motionPaused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = heroRef.current?.getBoundingClientRect();
    if (!rect) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setHeroParallax({ x: nx * -18, y: ny * -12 });
  };

  const tickerRates =
    stats.marketRates && stats.marketRates.length > 0
      ? stats.marketRates
      : [
          { type: 'Bulk Carrier', avgPricePerLdt: 44100, count: 2 },
          { type: 'Oil Tanker', avgPricePerLdt: 45500, count: 2 },
          { type: 'Container Ship', avgPricePerLdt: 46300, count: 1 },
          { type: 'LPG / LNG Carrier', avgPricePerLdt: 47500, count: 1 },
          { type: 'Ro-Ro / Car Carrier', avgPricePerLdt: 44800, count: 1 },
          { type: 'General Cargo', avgPricePerLdt: 42100, count: 1 },
        ];

  return (
    <div className={motionPaused ? 'motion-paused' : ''}>
      {/* SECTION 1: Sovereign Full-Bleed Maritime Hero */}
      <section
        ref={heroRef}
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={() => setHeroParallax({ x: 0, y: 0 })}
        style={{
          position: 'relative',
          minHeight: '94vh',
          display: 'flex',
          alignItems: 'center',
          overflow: 'hidden',
          paddingTop: 112,
          paddingBottom: 74,
        }}
      >
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: -24,
            backgroundImage: 'url(/images/hero-ship.jpg)',
            backgroundSize: 'cover',
            backgroundPosition: 'center 42%',
            transform: `translate3d(${heroParallax.x}px, ${heroParallax.y}px, 0) scale(1.07)`,
            transition: 'transform 0.38s cubic-bezier(0.22, 1, 0.36, 1)',
            filter: 'brightness(0.62) contrast(1.08) saturate(0.9)',
          }}
        />

        {/* Smoked Obsidian & Champagne Gold Atmospheric Scrim */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(96deg, rgba(6, 7, 10, 0.94) 0%, rgba(8, 10, 15, 0.68) 48%, rgba(6, 7, 10, 0.38) 100%), linear-gradient(180deg, rgba(6, 7, 10, 0.55) 0%, transparent 25%, var(--bg-abyss) 100%)',
          }}
        />

        <motion.div
          className="container"
          style={{ position: 'relative', zIndex: 2, y: heroContentY, opacity: heroOpacity }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
              gap: 38,
              alignItems: 'end',
            }}
          >
            {/* Left Editorial Serif Headline + Gold Pill CTA */}
            <motion.div
              initial={{ opacity: 0, y: 30, rotateX: 8 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
              style={{ perspective: 1000 }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  fontSize: '0.78rem',
                  letterSpacing: '0.16em',
                  textTransform: 'uppercase',
                  color: '#f3d98b',
                  marginBottom: 18,
                  fontWeight: 600,
                }}
              >
                <span style={{ width: 32, height: 1, background: '#d4af37', display: 'inline-block' }} />
                Sovereign Alang-Sosiya Ship Broking
              </div>

              <h1
                style={{
                  fontSize: 'clamp(3rem, 6vw, 5.1rem)',
                  fontWeight: 700,
                  lineHeight: 0.98,
                  marginBottom: 24,
                  color: '#f7f4ec',
                  textShadow: '0 14px 36px rgba(0, 0, 0, 0.65)',
                }}
              >
                Bespoke
                <br />
                Maritime{' '}
                <em style={{ fontStyle: 'italic', color: '#e5c158', fontWeight: 600 }}>
                  Acquisitions
                </em>
                <br />
                for Alang.
              </h1>

              <p
                style={{
                  fontSize: '1.04rem',
                  color: '#cfc9bc',
                  maxWidth: 495,
                  marginBottom: 32,
                  lineHeight: 1.68,
                }}
              >
                AlangShip Connect unites global ship owners, private maritime brokers, and Bhavnagar
                recycling yards—delivering precision LDT valuation, private deal rooms, and MoA governance.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14 }}>
                <Link
                  to="/vessels"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 14,
                    background: 'linear-gradient(135deg, #f6e2a5 0%, #d4af37 58%, #b08d28 100%)',
                    color: '#08090d',
                    padding: '8px 8px 8px 24px',
                    borderRadius: 999,
                    fontWeight: 700,
                    fontSize: '0.94rem',
                    boxShadow: '0 16px 38px rgba(212, 175, 55, 0.35)',
                  }}
                >
                  Explore Our Fleet
                  <span
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: '50%',
                      background: '#090b10',
                      color: '#f3d98b',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <ArrowUpRight size={17} />
                  </span>
                </Link>

                <Link
                  to="/transactions"
                  className="btn btn-ghost"
                  style={{
                    background: 'rgba(14, 17, 25, 0.72)',
                    backdropFilter: 'blur(14px)',
                    padding: '13px 22px',
                    color: '#f7f4ec',
                    borderColor: 'rgba(212, 175, 55, 0.32)',
                  }}
                >
                  <Calculator size={16} color="#d4af37" /> Brokerage Calculator
                </Link>
              </div>
            </motion.div>

            {/* Right Floating 3D-Tilted Smoked Obsidian & Gold Telemetry Cards */}
            <div className="hero-telemetry-stack">
              <motion.div
                initial={{ opacity: 0, x: 28, rotateY: -10 }}
                animate={{ opacity: 1, x: 0, rotateY: 0 }}
                transition={{ duration: 0.72, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                style={{ width: 'min(340px, 100%)', perspective: 1100 }}
              >
                <Tilt3DCard
                  style={{
                    padding: 22,
                    borderRadius: 22,
                    background: 'rgba(14, 17, 25, 0.74)',
                    backdropFilter: 'blur(22px)',
                    border: '1px solid rgba(212, 175, 55, 0.36)',
                    boxShadow: '0 26px 56px rgba(0, 0, 0, 0.65)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <span className="badge badge-available" style={{ background: 'rgba(16, 185, 129, 0.16)' }}>
                      HKC VERIFIED YARDS
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#e5c158', fontWeight: 700 }}>
                      4.9 <Star size={14} fill="#e5c158" />
                    </span>
                  </div>
                  <div style={{ fontSize: '0.86rem', color: '#ded8ca', lineHeight: 1.5 }}>
                    Preferred private desk across 153 certified plots in Alang-Sosiya, Gujarat.
                  </div>
                  <div
                    className="font-mono"
                    style={{ marginTop: 14, fontSize: '1.55rem', fontWeight: 700, color: '#f6e2a5' }}
                  >
                    ₹{Number(stats.avgPricePerLdt).toLocaleString('en-IN')}{' '}
                    <span style={{ fontSize: '0.76rem', fontWeight: 500, color: '#9c9689' }}>
                      / LDT INDEX
                    </span>
                  </div>
                </Tilt3DCard>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 24, rotateX: 8 }}
                animate={{ opacity: 1, y: 0, rotateX: 0 }}
                transition={{ duration: 0.72, delay: 0.26, ease: [0.22, 1, 0.36, 1] }}
                style={{ width: 'min(385px, 100%)', perspective: 1100 }}
              >
                <Tilt3DCard
                  style={{
                    padding: '18px 22px',
                    borderRadius: 20,
                    background: 'rgba(11, 13, 19, 0.84)',
                    backdropFilter: 'blur(20px)',
                    border: '1px solid rgba(212, 175, 55, 0.32)',
                    boxShadow: '0 24px 50px rgba(0, 0, 0, 0.72)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <span className="font-mono" style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                      AE <span style={{ color: 'var(--text-muted)' }}>FJR</span>
                    </span>
                    <span
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: '50%',
                        background: 'rgba(212, 175, 55, 0.16)',
                        border: '1px solid rgba(212, 175, 55, 0.35)',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <Ship size={14} color="#f3d98b" />
                    </span>
                    <span className="font-mono" style={{ fontWeight: 700, fontSize: '0.92rem', color: '#e5c158' }}>
                      IN <span style={{ color: '#f6e2a5' }}>ALANG</span>
                    </span>
                  </div>

                  <div style={{ position: 'relative', height: 4, background: 'rgba(212, 175, 55, 0.16)', borderRadius: 999, marginBottom: 10 }}>
                    <div style={{ width: '74%', height: '100%', background: 'linear-gradient(90deg, #b08d28, #f3d98b)', borderRadius: 999 }} />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.74rem', color: '#cfc9bc' }}>
                    <span>Anchorage: Outer Roads</span>
                    <Link
                      to="/tide-scheduler"
                      className="font-mono"
                      style={{ color: '#34d399', display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}
                    >
                      Spring Tide ETA: 10.4m <ArrowUpRight size={12} />
                    </Link>
                  </div>
                </Tilt3DCard>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Live Alang LDT Market Ticker */}
      <div className="ticker-wrapper">
        <div
          style={{
            position: 'absolute',
            right: 12,
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 5,
          }}
        >
          <button
            type="button"
            onClick={() => setMotionPaused((prev) => !prev)}
            className="btn btn-ghost btn-sm ticker-motion-btn"
            aria-label={motionPaused ? 'Play ambient motion' : 'Pause ambient motion'}
          >
            {motionPaused ? <Play size={12} /> : <Pause size={12} />}
            {motionPaused ? 'Play' : 'Pause'}
          </button>
        </div>

        <div className="ticker-track">
          {[...tickerRates, ...tickerRates].map((item, idx) => (
            <div className="ticker-item" key={`${item.type}-${idx}`}>
              <TrendingUp size={14} color="#34d399" />
              <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>{item.type}</span>
              <span className="font-mono" style={{ color: 'var(--gold-400)', fontWeight: 700 }}>
                ₹{Number(item.avgPricePerLdt).toLocaleString('en-IN')}/LDT
              </span>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Alang Anchorage
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 2: 3D-Tilted Sovereign Executive Command Center */}
      <section style={{ padding: '78px 0 44px' }}>
        <div className="container">
          <div className="section-header" style={{ marginBottom: 24 }}>
            <div>
              <div className="eyebrow">
                <Crown size={14} /> 3D Executive Telemetry
              </div>
              <h2 style={{ fontSize: 'clamp(2rem, 3.6vw, 2.8rem)' }}>
                Real-Time Alang Deal &amp; Brokerage Suite
              </h2>
            </div>
            <Link to="/dashboard" className="btn btn-ocean">
              Open Full Console <ArrowRight size={16} />
            </Link>
          </div>

          <Executive3DPanel stats={stats} />
        </div>
      </section>

      {/* SECTION 3: Interactive 3D WebGL Ship Turntable + KPI Metrics */}
      <section style={{ padding: '44px 0 58px' }}>
        <div className="container">
          <motion.div
            initial={{ opacity: 0, y: 26, rotateX: 6 }}
            whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55 }}
            className="glass-card"
            style={{
              padding: 28,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
              gap: 30,
              alignItems: 'center',
              borderColor: 'rgba(212, 175, 55, 0.3)',
            }}
          >
            <div>
              <div className="eyebrow">
                <Ship size={14} /> 3D WebGL Fleet Studio
              </div>
              <h2 style={{ fontSize: 'clamp(1.8rem, 3vw, 2.45rem)', marginBottom: 14 }}>
                Inspect Vessel Classes in 360° 3D on Obsidian Swells
              </h2>
              <p style={{ color: 'var(--text-secondary)', marginBottom: 20, fontSize: '0.94rem' }}>
                Select any vessel class below and drag across the 3D stage to examine hull geometry,
                deck cranes, spherical cargo domes, and bridge lines prior to bidding.
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 22 }}>
                {HERO_3D_CLASSES.map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setHeroShipClass(cls)}
                    className={`btn btn-sm ${heroShipClass === cls ? 'btn-primary' : 'btn-ghost'}`}
                  >
                    {cls}
                  </button>
                ))}
              </div>

              <div className="grid-2" style={{ gap: 12 }}>
                <div className="surface-panel" style={{ padding: 15 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total LDT Listed</div>
                  <div className="font-mono" style={{ fontSize: '1.38rem', fontWeight: 700, color: 'var(--gold-300)' }}>
                    <AnimatedCounter value={stats.totalLdtListed} suffix=" MT" />
                  </div>
                </div>
                <div className="surface-panel" style={{ padding: 15 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Active MoA Deals</div>
                  <div className="font-mono" style={{ fontSize: '1.38rem', fontWeight: 700, color: 'var(--emerald-500)' }}>
                    <AnimatedCounter value={stats.activeContracts} suffix=" Contracts" />
                  </div>
                </div>
              </div>
            </div>

            <Ship3DScene
              vesselType={heroShipClass}
              height={335}
              paused={motionPaused}
              label={`${heroShipClass.toUpperCase()} • DRAG 360°`}
            />
          </motion.div>
        </div>
      </section>

      {/* SECTION 4: Curated Luxury Fleet */}
      <section style={{ padding: '32px 0 68px' }}>
        <div className="container">
          <div className="section-header">
            <div>
              <div className="eyebrow">Curated Tonnage</div>
              <h2 style={{ fontSize: 'clamp(1.9rem, 3.3vw, 2.65rem)' }}>
                Vessels Open for Alang Recycling Bids
              </h2>
            </div>
            <Link to="/vessels" className="btn btn-ocean">
              View All {stats.totalVessels} Vessels <ArrowRight size={16} />
            </Link>
          </div>

          <div className="grid-3">
            {vessels.map((vessel, i) => (
              <VesselCard key={vessel._id} vessel={vessel} index={i} />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4B: Alang Operations Hub Bento Showcase */}
      <section style={{ padding: '20px 0 64px' }}>
        <div className="container">
          <div className="section-header" style={{ marginBottom: 24 }}>
            <div>
              <div className="eyebrow">Alang Hub Modules</div>
              <h2 style={{ fontSize: 'clamp(1.9rem, 3.3vw, 2.65rem)' }}>
                Tide, Yard Plots, Compliance &amp; Recovery Suite
              </h2>
            </div>
            <Link to="/rent-ships" className="btn btn-ghost">
              Browse Charter Fleet <ArrowRight size={15} />
            </Link>
          </div>

          <div className="grid-4">
            {ALANG_HUB_SHOWCASE.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.to} to={item.to} className="glass-card ops-bento-card">
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                      <span
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: 12,
                          background: 'rgba(212, 175, 55, 0.14)',
                          border: '1px solid var(--border-accent)',
                          display: 'grid',
                          placeItems: 'center',
                          color: 'var(--gold-300)',
                        }}
                      >
                        <Icon size={19} />
                      </span>
                      <span className="font-mono" style={{ fontSize: '0.68rem', color: 'var(--text-muted)', letterSpacing: '0.06em' }}>
                        {item.tag}
                      </span>
                    </div>
                    <h3 style={{ fontSize: '1.26rem', marginBottom: 8 }}>{item.title}</h3>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                      {item.desc}
                    </p>
                  </div>

                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      color: 'var(--gold-400)',
                    }}
                  >
                    {item.cta} <ArrowUpRight size={14} />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 5: 4-Step Broking Pipeline */}
      <section style={{ padding: '20px 0 92px' }}>
        <div className="container">
          <div className="section-header">
            <div>
              <div className="eyebrow">End-to-End Ship Broking</div>
              <h2 style={{ fontSize: 'clamp(1.9rem, 3.3vw, 2.65rem)' }}>
                From Outer Anchorage to Beaching Plot
              </h2>
            </div>
          </div>

          <div className="grid-4">
            {PIPELINE_STEPS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 24, rotateX: 8 }}
                  whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.09 }}
                  style={{ height: '100%', perspective: 1000 }}
                >
                  <Tilt3DCard
                    className="glass-card"
                    style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 13, height: '100%' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: '50%',
                          background: 'rgba(212, 175, 55, 0.14)',
                          border: '1px solid var(--border-accent)',
                          display: 'grid',
                          placeItems: 'center',
                          color: 'var(--gold-300)',
                        }}
                      >
                        <Icon size={20} />
                      </span>
                      <span className="font-mono" style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                        {item.step}
                      </span>
                    </div>
                    <h3 style={{ fontSize: '1.32rem', fontWeight: 700 }}>{item.title}</h3>
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.58 }}>
                      {item.desc}
                    </p>
                  </Tilt3DCard>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
