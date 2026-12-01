import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  Handshake,
  MessageSquareMore,
  Radio,
  Send,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatInr, formatNumber, getStatusBadgeClass } from '../utils/formatters';
import { getSocket } from '../utils/socket';

const NegotiationsPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [offers, setOffers] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [counterPrice, setCounterPrice] = useState('');
  const [counterMsg, setCounterMsg] = useState('');
  const [chatNote, setChatNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [typingUser, setTypingUser] = useState('');
  const [dealFlash, setDealFlash] = useState(false);
  const typingTimerRef = useRef(null);
  const flashTimerRef = useRef(null);

  const loadOffers = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest('/offers');
      setOffers(data);
      if (data.length > 0 && !selectedId) {
        setSelectedId(data[0]._id);
        setCounterPrice(String(data[0].offerPricePerLdt));
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOffers();
  }, [user]);

  const selected = offers.find((o) => o._id === selectedId) || offers[0] || null;

  // Real-time Socket.IO room & live updates
  useEffect(() => {
    if (!user) return;
    const socket = getSocket();

    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => setSocketConnected(false);
    setSocketConnected(socket.connected);

    const onOfferUpdated = (updatedOffer) => {
      setOffers((prev) => prev.map((o) => (o._id === updatedOffer._id ? updatedOffer : o)));
      if (selected && selected._id === updatedOffer._id) {
        setCounterPrice(String(updatedOffer.offerPricePerLdt));
        setDealFlash(true);
        clearTimeout(flashTimerRef.current);
        flashTimerRef.current = setTimeout(() => setDealFlash(false), 1300);
      }
    };

    const onOfferCreated = (createdOffer) => {
      const uid = user._id;
      const isParty =
        user.role === 'admin' ||
        createdOffer.buyer?._id === uid ||
        createdOffer.seller?._id === uid ||
        createdOffer.broker?._id === uid;
      if (isParty) {
        setOffers((prev) =>
          prev.some((o) => o._id === createdOffer._id) ? prev : [createdOffer, ...prev]
        );
      }
    };

    const onPartnerTyping = ({ offerId, userName }) => {
      if (selected && selected._id === offerId) {
        setTypingUser(userName || 'Partner');
        clearTimeout(typingTimerRef.current);
        typingTimerRef.current = setTimeout(() => setTypingUser(''), 2200);
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('offer:updated', onOfferUpdated);
    socket.on('offer:list_refresh', onOfferUpdated);
    socket.on('offer:created', onOfferCreated);
    socket.on('partner_typing', onPartnerTyping);

    if (selected?._id) {
      socket.emit('join_offer', selected._id);
    }

    return () => {
      if (selected?._id) socket.emit('leave_offer', selected._id);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('offer:updated', onOfferUpdated);
      socket.off('offer:list_refresh', onOfferUpdated);
      socket.off('offer:created', onOfferCreated);
      socket.off('partner_typing', onPartnerTyping);
    };
  }, [user, selected?._id]);

  const handleSendNote = async (e) => {
    e.preventDefault();
    if (!selected || !chatNote.trim()) return;
    setBusy(true);
    try {
      const updated = await apiRequest(`/offers/${selected._id}/note`, {
        method: 'POST',
        body: JSON.stringify({ message: chatNote }),
      });
      setOffers((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
      setChatNote('');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const emitTyping = () => {
    if (!selected || !user) return;
    getSocket().emit('typing', { offerId: selected._id, userName: user.name.split(' ')[0] });
  };

  const handleSelect = (offer) => {
    setSelectedId(offer._id);
    setCounterPrice(String(offer.offerPricePerLdt));
    setCounterMsg('');
  };

  const handleCounter = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    try {
      const updated = await apiRequest(`/offers/${selected._id}/counter`, {
        method: 'PUT',
        body: JSON.stringify({
          pricePerLdt: Number(counterPrice),
          message: counterMsg,
        }),
      });
      setOffers((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
      setCounterMsg('');
      showToast(`Counter-offer sent at ₹${Number(counterPrice).toLocaleString('en-IN')}/LDT!`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAccept = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const res = await apiRequest(`/offers/${selected._id}/accept`, {
        method: 'PUT',
        body: JSON.stringify({}),
      });
      setOffers((prev) => prev.map((o) => (o._id === res.offer._id ? res.offer : o)));
      showToast(`Deal Accepted! Contract ${res.contract.contractNumber} generated.`, 'success');
      navigate('/contracts');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const updated = await apiRequest(`/offers/${selected._id}/reject`, {
        method: 'PUT',
        body: JSON.stringify({}),
      });
      setOffers((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
      showToast(`Offer marked as ${updated.status}.`, 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <div className="page-shell container">
        <div className="glass-card" style={{ padding: 48, textAlign: 'center', maxWidth: 560, margin: '0 auto' }}>
          <ShieldAlert size={38} color="#e5c158" style={{ margin: '0 auto 12px' }} />
          <h2 style={{ marginBottom: 8 }}>Sign In to Access Deal Negotiations</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>
            Negotiate ₹/LDT bids, review counter-offers, and execute MoA agreements with your trading partners.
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
              <MessageSquareMore size={15} /> Real-Time Live Deal Room
            </div>
            <h1 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.3rem)' }}>Live Bidding &amp; Counter-Negotiations</h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              Negotiate ₹/LDT bids, chat live over Socket.IO, and convert accepted deals into MoA contracts.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className={`badge ${socketConnected ? 'badge-available' : 'badge-pending'}`}>
              <Radio size={12} /> {socketConnected ? 'Live Socket.IO Connected' : 'Connecting...'}
            </span>
            <Link to="/vessels" className="btn btn-ocean">
              Explore More Ships
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="glass-card" style={{ padding: 40, textAlign: 'center' }}>
            Loading negotiation threads...
          </div>
        ) : offers.length === 0 ? (
          <div className="glass-card" style={{ padding: 48, textAlign: 'center' }}>
            <Handshake size={40} color="#d4af37" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ marginBottom: 8 }}>No Active Negotiations Yet</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 18 }}>
              Browse available ships and submit a purchase offer to start negotiating with ship owners.
            </p>
            <Link to="/vessels" className="btn btn-primary">
              Browse Marketplace
            </Link>
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(270px, 360px) 1fr',
              gap: 22,
              alignItems: 'start',
            }}
          >
            {/* Left Thread List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {offers.map((offer) => {
                const isActive = selected && selected._id === offer._id;
                return (
                  <button
                    key={offer._id}
                    type="button"
                    onClick={() => handleSelect(offer)}
                    className="glass-card"
                    style={{
                      textAlign: 'left',
                      padding: 16,
                      borderColor: isActive ? 'var(--copper-500)' : 'var(--border-subtle)',
                      background: isActive ? 'rgba(212, 175, 55, 0.1)' : 'var(--bg-glass)',
                      transition: 'border-color 0.2s ease, background-color 0.2s ease',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <strong style={{ fontSize: '0.98rem' }}>{offer.vessel?.name || 'Vessel'}</strong>
                      <span className={getStatusBadgeClass(offer.status)}>{offer.status}</span>
                    </div>
                    <div className="font-mono" style={{ fontSize: '0.84rem', color: '#f3d98b', fontWeight: 700 }}>
                      {formatInr(offer.offerPricePerLdt)}/LDT • {formatInr(offer.totalOfferAmount)}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 6 }}>
                      {offer.alangPlotNumber} • {offer.buyer?.companyName}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Active Deal Detail */}
            {selected && (
              <motion.div
                key={selected._id}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                className={`glass-card ${dealFlash ? 'deal-flash' : ''}`}
                style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 20 }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    gap: 14,
                    paddingBottom: 16,
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <div>
                    <span className={getStatusBadgeClass(selected.status)} style={{ marginBottom: 8 }}>
                      {selected.status}
                    </span>
                    <h2 style={{ fontSize: '1.45rem' }}>{selected.vessel?.name}</h2>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                      {selected.vessel?.imoNumber} • {formatNumber(selected.vessel?.ldt)} LDT •{' '}
                      {selected.alangPlotNumber}
                    </div>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Current Bid Rate</div>
                    <div className="font-mono" style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--gold-300)' }}>
                      {formatInr(selected.offerPricePerLdt)}/LDT
                    </div>
                    <div className="font-mono" style={{ fontSize: '0.86rem', color: 'var(--emerald-500)' }}>
                      Total: {formatInr(selected.totalOfferAmount)} (Brokerage {selected.brokerageRate}%:{' '}
                      {formatInr(selected.brokerageAmount)})
                    </div>
                  </div>
                </div>

                {/* Parties & Terms */}
                <div className="grid-3" style={{ gap: 12 }}>
                  <div className="surface-panel" style={{ padding: 12 }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Buyer / Yard</div>
                    <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{selected.buyer?.companyName}</div>
                  </div>
                  <div className="surface-panel" style={{ padding: 12 }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Seller / Owner</div>
                    <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{selected.seller?.companyName}</div>
                  </div>
                  <div className="surface-panel" style={{ padding: 12 }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Payment Terms</div>
                    <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{selected.paymentTerms}</div>
                  </div>
                </div>

                {/* Chronological History */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <h4 style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                      Live Negotiation &amp; Chat Timeline
                    </h4>
                    {typingUser && (
                      <span className="font-mono" style={{ fontSize: '0.74rem', color: '#34d399' }}>
                        {typingUser} is typing...
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 280, overflowY: 'auto', paddingRight: 4 }}>
                    {selected.negotiationHistory.map((entry, idx) => (
                      <motion.div
                        key={entry._id || idx}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.04 }}
                        className="surface-panel"
                        style={{
                          padding: 13,
                          borderLeft: `3px solid ${
                            entry.action === 'Accept'
                              ? '#10b981'
                              : entry.action === 'Counter'
                              ? '#cbd5e1'
                              : entry.action === 'Reject' || entry.action === 'Withdraw'
                              ? '#f43f5e'
                              : '#d4af37'
                          }`,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                          <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                            {entry.senderName}{' '}
                            <span className="badge badge-copper" style={{ marginLeft: 6, fontSize: '0.68rem' }}>
                              {entry.action}
                            </span>
                          </span>
                          <span className="font-mono" style={{ fontSize: '0.82rem', color: 'var(--gold-300)', fontWeight: 700 }}>
                            {formatInr(entry.pricePerLdt)}/LDT
                          </span>
                        </div>
                        <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{entry.message}</p>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 5 }}>
                          <Clock size={11} /> {formatDate(entry.createdAt)}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Actions for Open Offers */}
                {['Pending', 'Countered'].includes(selected.status) && (
                  <div
                    style={{
                      paddingTop: 16,
                      borderTop: '1px solid var(--border-subtle)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 14,
                    }}
                  >
                    <form onSubmit={handleSendNote} style={{ display: 'flex', gap: 8 }}>
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Send instant message in live deal room..."
                        value={chatNote}
                        onChange={(e) => {
                          setChatNote(e.target.value);
                          emitTyping();
                        }}
                      />
                      <button type="submit" className="btn btn-ghost btn-sm" disabled={busy || !chatNote.trim()}>
                        <MessageSquareMore size={15} /> Send Note
                      </button>
                    </form>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                      <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginRight: 4 }}>
                        Quick Adjust:
                      </span>
                      {[-1000, -500, 500, 1000].map((delta) => (
                        <button
                          key={delta}
                          type="button"
                          className="btn btn-ghost btn-sm font-mono"
                          style={{ padding: '4px 10px', fontSize: '0.74rem' }}
                          onClick={() =>
                            setCounterPrice((prev) =>
                              String(Math.max(1000, (Number(prev) || selected.offerPricePerLdt) + delta))
                            )
                          }
                        >
                          {delta > 0 ? `+₹${delta}` : `-₹${Math.abs(delta)}`}
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={handleCounter}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                        gap: 10,
                        alignItems: 'end',
                      }}
                    >
                      <div className="form-group">
                        <label className="form-label">Counter (₹/LDT)</label>
                        <input
                          type="number"
                          min="1000"
                          required
                          className="form-input font-mono"
                          value={counterPrice}
                          onChange={(e) => setCounterPrice(e.target.value)}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Counter Message</label>
                        <input
                          type="text"
                          className="form-input"
                          placeholder="e.g. Final counter including gas-free certificate..."
                          value={counterMsg}
                          onChange={(e) => setCounterMsg(e.target.value)}
                        />
                      </div>
                      <button type="submit" className="btn btn-ocean" disabled={busy}>
                        <Send size={15} /> Counter
                      </button>
                    </form>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'flex-end' }}>
                      <button type="button" onClick={handleReject} className="btn btn-danger btn-sm" disabled={busy}>
                        <XCircle size={15} />{' '}
                        {selected.buyer?._id === user._id ? 'Withdraw Offer' : 'Reject Offer'}
                      </button>
                      <button type="button" onClick={handleAccept} className="btn btn-success" disabled={busy}>
                        <CheckCircle2 size={16} /> Accept Deal & Generate MoA
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default NegotiationsPage;
