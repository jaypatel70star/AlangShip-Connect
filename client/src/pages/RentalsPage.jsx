import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CalendarClock, CheckCircle2, PlayCircle, ShieldAlert, Ship, XCircle } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatInr, formatInrCompact, getStatusBadgeClass } from '../utils/formatters';

const RentalsPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    apiRequest('/rentals')
      .then((data) => setRentals(data))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [user]);

  const handleStatusChange = async (rentalId, status) => {
    setBusyId(rentalId);
    try {
      const updated = await apiRequest(`/rentals/${rentalId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      setRentals((prev) => prev.map((r) => (r._id === updated._id ? updated : r)));
      showToast(`Charter ${updated.bookingRef} marked as ${status}.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  if (!user) {
    return (
      <div className="page-shell container">
        <div className="glass-card" style={{ padding: 48, textAlign: 'center', maxWidth: 560, margin: '0 auto' }}>
          <ShieldAlert size={38} color="#e5c158" style={{ margin: '0 auto 12px' }} />
          <h2 style={{ marginBottom: 8 }}>Sign In to Manage Ship Rentals</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>
            View your submitted charter bookings or approve incoming ship rental requests.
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
              <CalendarClock size={15} /> Charter Operations Console
            </div>
            <h1 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.4rem)' }}>Ship Rental Bookings &amp; Approvals</h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              Track rental requests, approve incoming charters, and monitor active voyages in ₹ INR.
            </p>
          </div>
          <Link to="/rent-ships" className="btn btn-ocean">
            <Ship size={16} /> Browse Rental Fleet
          </Link>
        </div>

        {loading ? (
          <div className="glass-card" style={{ padding: 40, textAlign: 'center' }}>
            Loading rental bookings...
          </div>
        ) : rentals.length === 0 ? (
          <div className="glass-card" style={{ padding: 48, textAlign: 'center' }}>
            <CalendarClock size={40} color="#d4af37" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ marginBottom: 8 }}>No Ship Rental Bookings Yet</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 18 }}>
              Explore our charter fleet to request a Time Charter, Bareboat, or Tug &amp; Towing vessel.
            </p>
            <Link to="/rent-ships" className="btn btn-primary">
              Explore Rent Ships
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {rentals.map((rental, idx) => {
              const isOwnerSide =
                rental.owner?._id === user._id ||
                rental.broker?._id === user._id ||
                user.role === 'admin';
              const isRenter = rental.renter?._id === user._id;

              return (
                <motion.div
                  key={rental._id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="glass-card"
                  style={{ padding: 24 }}
                >
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: 16,
                      paddingBottom: 16,
                      borderBottom: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                        <span className="font-mono" style={{ fontSize: '0.86rem', color: 'var(--gold-400)', fontWeight: 700 }}>
                          {rental.bookingRef}
                        </span>
                        <span className={getStatusBadgeClass(rental.status)}>{rental.status}</span>
                        <span className="badge badge-copper">{rental.charterType}</span>
                      </div>
                      <h2 style={{ fontSize: '1.35rem' }}>
                        {rental.vessel?.name} ({rental.vessel?.imoNumber})
                      </h2>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                        Route: {rental.originPort} → {rental.destinationRoute}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div className="font-mono" style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--gold-400)' }}>
                        {formatInr(rental.totalRentInr)}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {rental.durationDays} days @ {formatInr(rental.dailyRateInr)}/day
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        + Deposit: {formatInrCompact(rental.securityDepositInr)} (Total: {formatInrCompact(rental.grandTotalInr)})
                      </div>
                    </div>
                  </div>

                  <div className="grid-4" style={{ gap: 12, marginTop: 16, marginBottom: 16 }}>
                    <div className="surface-panel" style={{ padding: 12 }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Charter Window</div>
                      <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>
                        {formatDate(rental.startDate)} → {formatDate(rental.endDate)}
                      </div>
                    </div>
                    <div className="surface-panel" style={{ padding: 12 }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Charterer / Renter</div>
                      <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{rental.renter?.companyName || rental.renter?.name}</div>
                    </div>
                    <div className="surface-panel" style={{ padding: 12 }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Vessel Owner</div>
                      <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{rental.owner?.companyName || rental.owner?.name}</div>
                    </div>
                    <div className="surface-panel" style={{ padding: 12 }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Purpose / Cargo</div>
                      <div style={{ fontWeight: 600, fontSize: '0.84rem' }}>{rental.cargoOrPurpose}</div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {rental.notes ? `Notes: "${rental.notes}"` : 'Standard maritime charter terms apply.'}
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {isOwnerSide && rental.status === 'Pending' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(rental._id, 'Rejected')}
                            disabled={busyId === rental._id}
                            className="btn btn-danger btn-sm"
                          >
                            <XCircle size={14} /> Reject
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(rental._id, 'Approved')}
                            disabled={busyId === rental._id}
                            className="btn btn-success btn-sm"
                          >
                            <CheckCircle2 size={14} /> Approve Charter
                          </button>
                        </>
                      )}

                      {isOwnerSide && rental.status === 'Approved' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(rental._id, 'Active')}
                          disabled={busyId === rental._id}
                          className="btn btn-primary btn-sm"
                        >
                          <PlayCircle size={14} /> Mark Active On-Hire
                        </button>
                      )}

                      {isOwnerSide && rental.status === 'Active' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(rental._id, 'Completed')}
                          disabled={busyId === rental._id}
                          className="btn btn-success btn-sm"
                        >
                          <CheckCircle2 size={14} /> Complete &amp; Release Deposit
                        </button>
                      )}

                      {isRenter && rental.status === 'Pending' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(rental._id, 'Cancelled')}
                          disabled={busyId === rental._id}
                          className="btn btn-danger btn-sm"
                        >
                          <XCircle size={14} /> Cancel Request
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default RentalsPage;
