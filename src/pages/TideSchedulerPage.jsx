import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Anchor, Calendar, CheckCircle2, Moon, Ship, Waves, Wind, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, getStatusBadgeClass } from '../utils/formatters';

const TideSchedulerPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [slots, setSlots] = useState([]);
  const [vessels, setVessels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reservingSlot, setReservingSlot] = useState(null);
  const [reserveForm, setReserveForm] = useState({ vesselId: '', plotNumber: 'Plot No. V-7, Sosiya', notes: '' });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([apiRequest('/tides'), apiRequest('/vessels?listingCategory=For%20Sale')])
      .then(([tideRes, vesselRes]) => {
        setSlots(tideRes);
        setVessels(vesselRes);
        if (vesselRes.length > 0) {
          setReserveForm((p) => ({
            ...p,
            vesselId: vesselRes[0]._id,
            plotNumber: user?.plotNumber || p.plotNumber,
          }));
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const handleReserve = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to reserve an Alang beaching tide slot.', 'info');
      return;
    }
    setBusy(true);
    try {
      const updated = await apiRequest(`/tides/${reservingSlot._id}/reserve`, {
        method: 'POST',
        body: JSON.stringify(reserveForm),
      });
      setSlots((prev) => prev.map((s) => (s._id === updated._id ? updated : s)));
      setReservingSlot(null);
      showToast(`Reserved ${updated.tideName} for ${updated.plotNumber}!`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRelease = async (slotId) => {
    setBusy(true);
    try {
      const updated = await apiRequest(`/tides/${slotId}/release`, { method: 'PUT' });
      setSlots((prev) => prev.map((s) => (s._id === updated._id ? updated : s)));
      showToast('Beaching tide slot released back to Open.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-shell">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="eyebrow">
              <Waves size={15} /> Gulf of Khambhat Tidal Window
            </div>
            <h1 style={{ fontSize: 'clamp(1.8rem, 3vw, 2.5rem)' }}>
              Alang Spring-Tide &amp; Beaching Slot Scheduler
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              Reserve high-water spring tide windows (10m+ swell) for safe vessel beaching along Alang-Sosiya plots.
            </p>
          </div>
          <Link to="/alang-plots" className="btn btn-ocean">
            Explore Alang Plots Map
          </Link>
        </div>

        {/* Animated Tidal Curve Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card"
          style={{ padding: 24, marginBottom: 26 }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 14, marginBottom: 14 }}>
            <div>
              <h3 style={{ fontSize: '1.2rem' }}>Gulf of Khambhat Spring Tide Envelope</h3>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                Beaching requires ≥ 10.2m high water on Full Moon (Purnima) or New Moon (Amavasya) cycles.
              </p>
            </div>
            <span className="badge badge-available">Peak Window: 11.3m Safe Draft 13.0m</span>
          </div>

          <svg viewBox="0 0 800 120" width="100%" height="110" aria-hidden="true">
            <defs>
              <linearGradient id="tideCurveGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d4af37" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#d4af37" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <line x1="0" y1="36" x2="800" y2="36" stroke="rgba(52,211,153,0.35)" strokeDasharray="6 6" />
            <text x="12" y="31" fill="#34d399" fontSize="10" fontFamily="monospace">
              MIN SAFE BEACHING LINE (10.2m)
            </text>
            <path
              d="M0 95 Q80 18 160 72 T320 26 T480 68 T640 16 T800 76 L800 120 L0 120 Z"
              fill="url(#tideCurveGrad)"
            />
            <motion.path
              d="M0 95 Q80 18 160 72 T320 26 T480 68 T640 16 T800 76"
              fill="none"
              stroke="#f3d98b"
              strokeWidth="2.8"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.1 }}
            />
          </svg>
        </motion.div>

        {loading ? (
          <div className="glass-card" style={{ padding: 40, textAlign: 'center' }}>
            Loading spring-tide windows...
          </div>
        ) : (
          <div className="grid-3">
            {slots.map((slot, idx) => (
              <motion.article
                key={slot._id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                className="glass-card hover-lift"
                style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span className="badge badge-copper">
                    <Moon size={12} /> {slot.moonPhase}
                  </span>
                  <span className={getStatusBadgeClass(slot.status === 'Open' ? 'Available' : slot.status)}>
                    {slot.status}
                  </span>
                </div>

                <div>
                  <h3 style={{ fontSize: '1.25rem', marginBottom: 4 }}>{slot.tideName}</h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    <Calendar size={14} color="#d4af37" />
                    {formatDate(slot.beachingDate)} • {slot.highTideTime}
                  </div>
                </div>

                <div className="grid-3" style={{ gap: 8 }}>
                  <div className="surface-panel" style={{ padding: 10 }}>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Height</div>
                    <div className="font-mono" style={{ fontWeight: 700, color: 'var(--gold-400)' }}>
                      {slot.tideHeightMeters}m
                    </div>
                  </div>
                  <div className="surface-panel" style={{ padding: 10 }}>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Max Draft</div>
                    <div className="font-mono" style={{ fontWeight: 700 }}>
                      {slot.maxSafeDraftMeters}m
                    </div>
                  </div>
                  <div className="surface-panel" style={{ padding: 10 }}>
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Wind</div>
                    <div className="font-mono" style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Wind size={12} color="#34d399" /> {slot.windKnots}kt
                    </div>
                  </div>
                </div>

                {slot.status === 'Reserved' ? (
                  <div className="surface-panel" style={{ padding: 12, fontSize: '0.82rem' }}>
                    <div style={{ fontWeight: 600, color: '#34d399', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <CheckCircle2 size={14} /> {slot.plotNumber}
                    </div>
                    {slot.vessel && (
                      <div style={{ color: 'var(--text-secondary)', marginTop: 3 }}>
                        <Ship size={12} style={{ display: 'inline', marginRight: 5 }} />
                        {slot.vessel.name} ({slot.vessel.imoNumber})
                      </div>
                    )}
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.76rem', marginTop: 2 }}>
                      {slot.reservedBy?.companyName}
                    </div>
                  </div>
                ) : (
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Open spring-tide beaching berth ready for vessel assignment.
                  </div>
                )}

                <div style={{ marginTop: 'auto', paddingTop: 10, display: 'flex', justifyContent: 'flex-end' }}>
                  {slot.status === 'Open' ? (
                    <button
                      type="button"
                      onClick={() => setReservingSlot(slot)}
                      className="btn btn-primary btn-sm"
                    >
                      <Anchor size={14} /> Reserve Beaching Slot
                    </button>
                  ) : user && (slot.reservedBy?._id === user._id || user.role === 'admin') ? (
                    <button
                      type="button"
                      onClick={() => handleRelease(slot._id)}
                      disabled={busy}
                      className="btn btn-danger btn-sm"
                    >
                      Release Slot
                    </button>
                  ) : (
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Slot Allocated</span>
                  )}
                </div>
              </motion.article>
            ))}
          </div>
        )}

        <AnimatePresence>
          {reservingSlot && (
            <motion.div
              className="modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setReservingSlot(null)}
            >
              <motion.div
                className="modal-panel"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                onClick={(e) => e.stopPropagation()}
                style={{ maxWidth: 500 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <h2 style={{ fontSize: '1.3rem' }}>Reserve {reservingSlot.tideName}</h2>
                  <button type="button" onClick={() => setReservingSlot(null)} className="btn btn-ghost btn-sm">
                    <X size={16} />
                  </button>
                </div>

                <form onSubmit={handleReserve} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div className="form-group">
                    <label className="form-label">Select Vessel for Beaching</label>
                    <select
                      className="form-select"
                      value={reserveForm.vesselId}
                      onChange={(e) => setReserveForm({ ...reserveForm, vesselId: e.target.value })}
                    >
                      {vessels.map((v) => (
                        <option key={v._id} value={v._id}>
                          {v.name} ({v.ldt} LDT • Draft {v.draft}m)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Alang-Sosiya Plot Number *</label>
                    <input
                      required
                      className="form-input"
                      value={reserveForm.plotNumber}
                      onChange={(e) => setReserveForm({ ...reserveForm, plotNumber: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Pilot &amp; Tug Escort Notes</label>
                    <textarea
                      rows="2"
                      className="form-textarea"
                      placeholder="Confirm GMB clearance & tug requirements..."
                      value={reserveForm.notes}
                      onChange={(e) => setReserveForm({ ...reserveForm, notes: e.target.value })}
                    />
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                    <button type="button" onClick={() => setReservingSlot(null)} className="btn btn-ghost">
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={busy}>
                      {busy ? 'Reserving...' : 'Confirm Tide Reservation'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default TideSchedulerPage;
