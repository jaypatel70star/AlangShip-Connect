import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FileSignature,
  LayoutDashboard,
  MessageSquareMore,
  PlusCircle,
  Ship,
  Wallet,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import AnimatedCounter from '../components/AnimatedCounter';
import { formatInr, getStatusBadgeClass } from '../utils/formatters';

const DashboardPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    apiRequest('/dashboard/overview')
      .then((res) => setData(res))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return (
      <div className="page-shell container">
        <div className="glass-card" style={{ padding: 44, textAlign: 'center', maxWidth: 540, margin: '0 auto' }}>
          <h2 style={{ marginBottom: 10 }}>Please Sign In</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 18 }}>
            Access your AlangShip Connect command dashboard.
          </p>
          <Link to="/login" className="btn btn-primary">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="page-shell">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="eyebrow">
              <LayoutDashboard size={15} /> {user.role.toUpperCase()} COMMAND CENTER
            </div>
            <h1 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.3rem)' }}>Welcome, {user.name}</h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>
              {user.companyName} • {user.plotNumber || user.location}
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {['owner', 'broker', 'admin'].includes(user.role) && (
              <Link to="/list-vessel" className="btn btn-primary">
                <PlusCircle size={16} /> List Vessel
              </Link>
            )}
            <Link to="/vessels" className="btn btn-ocean">
              <Ship size={16} /> Explore Ships
            </Link>
          </div>
        </div>

        {loading || !data ? (
          <div className="glass-card" style={{ padding: 40, textAlign: 'center' }}>
            Loading dashboard telemetry...
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
            <div className="grid-4">
              {[
                { label: 'Active Negotiations', value: data.counts.activeNegotiations, color: '#cbd5e1' },
                { label: 'MoA Contracts', value: data.counts.contracts, color: '#f3d98b' },
                { label: 'Contract Deal Volume', value: data.financials.totalDealVolumeUsd, prefix: '₹', color: '#d4af37' },
                { label: 'Brokerage Value', value: data.financials.totalBrokerageUsd, prefix: '₹', color: '#34d399' },
              ].map((stat, idx) => (
                <motion.div
                  key={stat.label}
                  className="glass-card"
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.06 }}
                  style={{ padding: 20 }}
                >
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                    {stat.label}
                  </div>
                  <div style={{ fontSize: '1.7rem', fontWeight: 700, color: stat.color }}>
                    <AnimatedCounter value={stat.value} prefix={stat.prefix || ''} />
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="glass-card" style={{ padding: 20 }}>
              <div style={{ fontSize: '0.76rem', color: 'var(--gold-400)', fontWeight: 700, letterSpacing: '0.12em', marginBottom: 12 }}>
                ALANG HUB MODULES
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <Link to="/tide-scheduler" className="btn btn-ghost btn-sm">Spring-Tide Scheduler</Link>
                <Link to="/alang-plots" className="btn btn-ghost btn-sm">Alang-Sosiya Plot Map</Link>
                <Link to="/compliance" className="btn btn-ghost btn-sm">IHM Compliance Vault</Link>
                <Link to="/scrap-market" className="btn btn-ghost btn-sm">Scrap &amp; Equipment Market</Link>
                <Link to="/rentals" className="btn btn-ghost btn-sm">Ship Rental Bookings</Link>
                {user.role === 'admin' && (
                  <Link to="/admin" className="btn btn-primary btn-sm">Open Admin Control Panel</Link>
                )}
              </div>
            </div>

            <div className="grid-2">
              {/* Recent Offers */}
              <div className="glass-card" style={{ padding: 22 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <MessageSquareMore size={18} color="#d4af37" /> Recent Negotiations
                  </h3>
                  <Link to="/negotiations" style={{ fontSize: '0.82rem', color: 'var(--ocean-400)' }}>
                    Open All
                  </Link>
                </div>
                {data.recentOffers.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No active offers yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {data.recentOffers.map((o) => (
                      <div
                        key={o._id}
                        className="surface-panel"
                        style={{ padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                      >
                        <div>
                          <div style={{ fontWeight: 600 }}>{o.vessel?.name}</div>
                          <div className="font-mono" style={{ fontSize: '0.78rem', color: '#f3d98b' }}>
                            {formatInr(o.offerPricePerLdt)}/LDT • {formatInr(o.totalOfferAmount)}
                          </div>
                        </div>
                        <span className={getStatusBadgeClass(o.status)}>{o.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Contracts & Transactions */}
              <div className="glass-card" style={{ padding: 22 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FileSignature size={18} color="#d4af37" /> Contracts & Settlements
                  </h3>
                  <Link to="/contracts" style={{ fontSize: '0.82rem', color: 'var(--ocean-400)' }}>
                    View MoAs
                  </Link>
                </div>
                {data.recentContracts.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No contracts generated yet.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {data.recentContracts.map((c) => (
                      <div
                        key={c._id}
                        className="surface-panel"
                        style={{ padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                      >
                        <div>
                          <div className="font-mono" style={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--ocean-400)' }}>
                            {c.contractNumber}
                          </div>
                          <div style={{ fontSize: '0.85rem' }}>
                            {c.vessel?.name} — {formatInr(c.totalContractValue)}
                          </div>
                        </div>
                        <span className={getStatusBadgeClass(c.status)}>{c.status}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Wallet size={15} color="#34d399" /> Cleared Payments:
                  </span>
                  <strong className="font-mono" style={{ color: '#34d399' }}>
                    {formatInr(data.financials.clearedPaymentsUsd)}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
