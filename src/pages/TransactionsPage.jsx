import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Calculator,
  CheckCircle2,
  IndianRupee,
  Plus,
  ReceiptText,
  Wallet,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatInr, formatInrCompact, formatNumber, getStatusBadgeClass } from '../utils/formatters';

const TransactionsPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  // Interactive Brokerage & Alang Valuation Calculator state (INR)
  const [calc, setCalc] = useState({
    ldt: 10000,
    pricePerLdt: 44500,
    brokeragePct: 1.5,
    gstOnBrokeragePct: 18,
    portCustomsFeeInr: 3500000,
  });

  // Ledger state
  const [transactions, setTransactions] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newTxn, setNewTxn] = useState({
    contractId: '',
    type: 'Letter of Credit Settlement',
    amountUsd: '',
    paymentMethod: 'Irrevocable L/C',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    Promise.all([apiRequest('/transactions'), apiRequest('/contracts')])
      .then(([txns, ctrs]) => {
        setTransactions(txns);
        setContracts(ctrs);
        if (ctrs.length > 0) {
          setNewTxn((prev) => ({
            ...prev,
            contractId: ctrs[0]._id,
            amountUsd: String(Math.round(ctrs[0].totalContractValue * 0.9)),
          }));
        }
      })
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [user]);

  const grossValueInr = Math.round((Number(calc.ldt) || 0) * (Number(calc.pricePerLdt) || 0));
  const brokerageInr = Math.round((grossValueInr * (Number(calc.brokeragePct) || 0)) / 100);
  const gstInr = Math.round((brokerageInr * (Number(calc.gstOnBrokeragePct) || 0)) / 100);
  const netSellerInr = Math.max(0, grossValueInr - brokerageInr);
  const totalBuyerOutlayInr = grossValueInr + (Number(calc.portCustomsFeeInr) || 0);

  // Alang scrap yield estimate (82% re-rollable steel, 10% melting scrap, 5% machinery/non-ferrous, 3% waste)
  const steelYieldMt = Math.round((Number(calc.ldt) || 0) * 0.82);
  const nonFerrousMt = Math.round((Number(calc.ldt) || 0) * 0.05);

  const handleCreateTxn = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await apiRequest('/transactions', {
        method: 'POST',
        body: JSON.stringify(newTxn),
      });
      setTransactions((prev) => [created, ...prev]);
      showToast(`Transaction ${created.transactionRef} logged!`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkCleared = async (id) => {
    try {
      const updated = await apiRequest(`/transactions/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: 'Cleared' }),
      });
      setTransactions((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
      showToast(`${updated.transactionRef} marked as Cleared.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const brokerageSharePct = grossValueInr > 0 ? Math.min(100, (brokerageInr / grossValueInr) * 100) : 1.5;

  return (
    <div className="page-shell">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="eyebrow">
              <Calculator size={15} /> Financial &amp; Commission Engine (INR)
            </div>
            <h1 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.3rem)' }}>
              Brokerage Calculator &amp; Transaction Ledger
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              Simulate Alang vessel purchase economics in Indian Rupees (₹), ship-broking commissions, and L/C settlements.
            </p>
          </div>
        </div>

        {/* Interactive Brokerage & Valuation Calculator */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card"
          style={{ padding: 26, marginBottom: 32 }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 28,
              alignItems: 'center',
            }}
          >
            {/* Left Sliders & Inputs */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <h2 style={{ fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <IndianRupee size={20} color="#d4af37" /> Live Alang Deal &amp; Commission Calculator
              </h2>

              <div className="grid-2" style={{ gap: 14 }}>
                <div className="form-group">
                  <label className="form-label">Vessel LDT (Metric Tons)</label>
                  <input
                    type="number"
                    min="500"
                    className="form-input font-mono"
                    value={calc.ldt}
                    onChange={(e) => setCalc({ ...calc, ldt: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Purchase Rate (₹ / LDT)</label>
                  <input
                    type="number"
                    min="1000"
                    className="form-input font-mono"
                    value={calc.pricePerLdt}
                    onChange={(e) => setCalc({ ...calc, pricePerLdt: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <label className="form-label">Brokerage Commission Rate</label>
                  <span className="font-mono" style={{ color: '#f3d98b', fontWeight: 700 }}>
                    {calc.brokeragePct}%
                  </span>
                </div>
                <input
                  type="range"
                  min="0.5"
                  max="5"
                  step="0.25"
                  value={calc.brokeragePct}
                  onChange={(e) => setCalc({ ...calc, brokeragePct: e.target.value })}
                  style={{ accentColor: '#d4af37', cursor: 'pointer' }}
                />
              </div>

              <div className="grid-2" style={{ gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">GST on Brokerage (%)</label>
                  <input
                    type="number"
                    className="form-input font-mono"
                    value={calc.gstOnBrokeragePct}
                    onChange={(e) => setCalc({ ...calc, gstOnBrokeragePct: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">GMB &amp; Port Dues (₹)</label>
                  <input
                    type="number"
                    className="form-input font-mono"
                    value={calc.portCustomsFeeInr}
                    onChange={(e) => setCalc({ ...calc, portCustomsFeeInr: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {/* Right Animated Financial Output */}
            <div
              className="surface-panel"
              style={{
                padding: 22,
                borderColor: 'rgba(56, 189, 248, 0.25)',
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Gross MoA Contract Value</div>
                  <div className="font-mono" style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                    {formatInr(grossValueInr)}
                  </div>
                  <div className="font-mono" style={{ fontSize: '0.9rem', color: 'var(--ocean-400)' }}>
                    ({formatInrCompact(grossValueInr)})
                  </div>
                </div>

                {/* Animated SVG Commission Gauge */}
                <svg width="78" height="78" viewBox="0 0 80 80" aria-hidden="true">
                  <circle cx="40" cy="40" r="32" fill="none" stroke="rgba(212,175,55,0.16)" strokeWidth="8" />
                  <motion.circle
                    cx="40"
                    cy="40"
                    r="32"
                    fill="none"
                    stroke="#d4af37"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={201}
                    animate={{ strokeDashoffset: 201 - (201 * Math.min(brokerageSharePct * 12, 100)) / 100 }}
                    transition={{ duration: 0.45 }}
                    transform="rotate(-90 40 40)"
                  />
                  <text x="40" y="44" textAnchor="middle" fill="#f3d98b" fontSize="11" fontWeight="700" fontFamily="monospace">
                    {calc.brokeragePct}%
                  </text>
                </svg>
              </div>

              <div className="grid-2" style={{ gap: 10 }}>
                <div style={{ padding: 12, borderRadius: 10, background: 'rgba(6, 7, 10, 0.72)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Broker Commission</div>
                  <div className="font-mono" style={{ fontWeight: 700, color: '#34d399', fontSize: '1.05rem' }}>
                    {formatInr(brokerageInr)}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    + {formatInr(gstInr)} GST ({calc.gstOnBrokeragePct}%)
                  </div>
                </div>

                <div style={{ padding: 12, borderRadius: 10, background: 'rgba(6, 7, 10, 0.72)' }}>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Net Seller Proceeds</div>
                  <div className="font-mono" style={{ fontWeight: 700, color: '#f3d98b', fontSize: '1.05rem' }}>
                    {formatInr(netSellerInr)}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    Buyer Total: {formatInrCompact(totalBuyerOutlayInr)}
                  </div>
                </div>
              </div>

              {/* Alang Material Recovery Bar */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
                  <span>Estimated Alang Scrap Recovery</span>
                  <span className="font-mono">{formatNumber(steelYieldMt)} MT Steel • {formatNumber(nonFerrousMt)} MT Copper/Bronze</span>
                </div>
                <div style={{ display: 'flex', height: 9, borderRadius: 999, overflow: 'hidden', gap: 2 }}>
                  <div style={{ width: '82%', background: '#cbd5e1' }} title="82% Re-rollable & Plate Steel" />
                  <div style={{ width: '10%', background: '#d4af37' }} title="10% Melting Scrap" />
                  <div style={{ width: '5%', background: '#f3d98b' }} title="5% Non-Ferrous & Machinery" />
                  <div style={{ width: '3%', background: '#475569' }} title="3% Non-recoverable" />
                </div>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Transaction Ledger Section */}
        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
            <h2 style={{ fontSize: '1.45rem', display: 'flex', alignItems: 'center', gap: 9 }}>
              <ReceiptText size={20} color="#d4af37" /> Contract Payment &amp; Brokerage Ledger
            </h2>
          </div>

          {!user ? (
            <div className="glass-card" style={{ padding: 36, textAlign: 'center' }}>
              <Wallet size={34} color="#d4af37" style={{ margin: '0 auto 10px' }} />
              <h3 style={{ marginBottom: 6 }}>Sign In to View Live Contract Transactions</h3>
              <p style={{ color: 'var(--text-secondary)', marginBottom: 16 }}>
                Log earnest deposits, irrevocable L/C settlements, and brokerage payouts linked to your MoA contracts.
              </p>
              <Link to="/login" className="btn btn-primary">
                Sign In
              </Link>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              {contracts.length > 0 && (
                <form
                  onSubmit={handleCreateTxn}
                  className="glass-card"
                  style={{
                    padding: 20,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                    gap: 12,
                    alignItems: 'end',
                  }}
                >
                  <div className="form-group">
                    <label className="form-label">Contract MoA</label>
                    <select
                      className="form-select"
                      value={newTxn.contractId}
                      onChange={(e) => setNewTxn({ ...newTxn, contractId: e.target.value })}
                    >
                      {contracts.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.contractNumber} ({c.vessel?.name})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Payment Type</label>
                    <select
                      className="form-select"
                      value={newTxn.type}
                      onChange={(e) => setNewTxn({ ...newTxn, type: e.target.value })}
                    >
                      <option>Earnest Deposit (10%)</option>
                      <option>Letter of Credit Settlement</option>
                      <option>Balance on Beaching</option>
                      <option>Brokerage Commission</option>
                      <option>GMB &amp; Customs Port Dues</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Amount (₹ INR)</label>
                    <input
                      type="number"
                      min="1"
                      required
                      className="form-input font-mono"
                      value={newTxn.amountUsd}
                      onChange={(e) => setNewTxn({ ...newTxn, amountUsd: e.target.value })}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Method</label>
                    <select
                      className="form-select"
                      value={newTxn.paymentMethod}
                      onChange={(e) => setNewTxn({ ...newTxn, paymentMethod: e.target.value })}
                    >
                      <option>Irrevocable L/C</option>
                      <option>SWIFT Wire</option>
                      <option>Escrow</option>
                      <option>RTGS / NEFT</option>
                    </select>
                  </div>

                  <button type="submit" className="btn btn-primary" style={{ height: 42 }} disabled={submitting}>
                    <Plus size={16} /> Record Payment
                  </button>
                </form>
              )}

              <div className="glass-card table-wrap">
                {loading ? (
                  <div style={{ padding: 32, textAlign: 'center' }}>Loading ledger...</div>
                ) : transactions.length === 0 ? (
                  <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-secondary)' }}>
                    No transactions recorded yet. Accept an offer to generate an MoA &amp; Earnest Deposit.
                  </div>
                ) : (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Reference</th>
                        <th>Vessel / Contract</th>
                        <th>Type &amp; Method</th>
                        <th>Amount (₹ INR)</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((txn) => (
                        <tr key={txn._id}>
                          <td className="font-mono" style={{ fontWeight: 700, color: 'var(--ocean-400)' }}>
                            {txn.transactionRef}
                          </td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{txn.vessel?.name}</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                              {txn.contract?.contractNumber}
                            </div>
                          </td>
                          <td>
                            <div>{txn.type}</div>
                            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                              {txn.paymentMethod}
                            </div>
                          </td>
                          <td className="font-mono" style={{ fontWeight: 700, color: '#f3d98b' }}>
                            {formatInr(txn.amountUsd)}
                          </td>
                          <td>
                            <span className={getStatusBadgeClass(txn.status)}>{txn.status}</span>
                          </td>
                          <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                            {formatDate(txn.paidAt || txn.createdAt)}
                          </td>
                          <td>
                            {txn.status !== 'Cleared' ? (
                              <button
                                type="button"
                                onClick={() => handleMarkCleared(txn._id)}
                                className="btn btn-success btn-sm"
                              >
                                <CheckCircle2 size={14} /> Clear
                              </button>
                            ) : (
                              <span style={{ fontSize: '0.78rem', color: '#34d399' }}>Settled</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default TransactionsPage;
