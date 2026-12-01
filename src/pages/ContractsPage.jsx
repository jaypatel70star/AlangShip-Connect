import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Anchor,
  CheckCircle2,
  FileSignature,
  FileText,
  Landmark,
  Lock,
  Printer,
  ShieldAlert,
  X,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  formatDate,
  formatInr,
  formatInrCompact,
  formatNumber,
  getStatusBadgeClass,
} from '../utils/formatters';

const MILESTONE_STEPS = [
  { key: 'moaSigned', label: 'MoA Signed', auto: true },
  { key: 'gmbClearance', label: 'GMB Plot Clearance' },
  { key: 'customsNoC', label: 'Customs & Port NoC' },
  { key: 'gasFreeCert', label: 'Gas-Free Cert' },
  { key: 'beachingCompleted', label: 'Beached at Alang' },
  { key: 'finalPayout', label: 'Final Payout' },
];

const ContractsPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [previewContract, setPreviewContract] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [lcDrafts, setLcDrafts] = useState({});

  const handleSaveLcClause = async (contract) => {
    const draft = lcDrafts[contract._id] || {
      escrowBank:
        contract.irrevocableLcCommission?.escrowBank ||
        'State Bank of India (Bhavnagar Trade Finance Desk)',
      lcNumber: contract.irrevocableLcCommission?.lcNumber || '',
    };
    setBusyId(contract._id);
    try {
      const updated = await apiRequest(`/contracts/${contract._id}/lc-clause`, {
        method: 'PUT',
        body: JSON.stringify(draft),
      });
      setContracts((prev) => prev.map((c) => (c._id === updated._id ? updated : c)));
      showToast('Irrevocable L/C Bank Split Instruction locked onto MoA!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    apiRequest('/contracts')
      .then((data) => setContracts(data))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [user]);

  const handleSign = async (contractId) => {
    setBusyId(contractId);
    try {
      const updated = await apiRequest(`/contracts/${contractId}/sign`, { method: 'PUT' });
      setContracts((prev) => prev.map((c) => (c._id === updated._id ? updated : c)));
      showToast('Digital signature recorded on Memorandum of Agreement!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleAdvanceMilestone = async (contractId, milestoneKey) => {
    setBusyId(contractId);
    try {
      const updated = await apiRequest(`/contracts/${contractId}/milestones`, {
        method: 'PUT',
        body: JSON.stringify({ milestoneKey }),
      });
      setContracts((prev) => prev.map((c) => (c._id === updated._id ? updated : c)));
      showToast('Alang compliance milestone verified!', 'success');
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
          <h2 style={{ marginBottom: 8 }}>Sign In to Manage Purchase Contracts</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 20 }}>
            Review Memorandums of Agreement (MoA), sign digitally, and track GMB/Customs/Beaching stages.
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
              <FileSignature size={15} /> MoA & Compliance Registry
            </div>
            <h1 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.3rem)' }}>Purchase Contracts & Beaching Tracker</h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              Execute digital Memorandums of Agreement and track Alang-Sosiya beaching clearances.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="glass-card" style={{ padding: 40, textAlign: 'center' }}>
            Loading contracts...
          </div>
        ) : contracts.length === 0 ? (
          <div className="glass-card" style={{ padding: 48, textAlign: 'center' }}>
            <FileText size={40} color="#d4af37" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ marginBottom: 8 }}>No Contracts Found</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 18 }}>
              Contracts are automatically created when an offer is accepted in the Negotiation Desk.
            </p>
            <Link to="/negotiations" className="btn btn-ocean">
              Go to Negotiations
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {contracts.map((contract, idx) => {
              const completedSteps = MILESTONE_STEPS.filter(
                (s) => contract.milestones?.[s.key]?.done
              ).length;
              const progressPct = Math.round((completedSteps / MILESTONE_STEPS.length) * 100);

              const isBuyer = contract.buyer?._id === user._id;
              const isSeller = contract.seller?._id === user._id;
              const isBroker = contract.broker?._id === user._id;
              const canSign =
                (isBuyer && !contract.buyerSigned) ||
                (isSeller && !contract.sellerSigned) ||
                (isBroker && !contract.brokerVerified);

              return (
                <motion.div
                  key={contract._id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.06 }}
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
                      paddingBottom: 18,
                      borderBottom: '1px solid var(--border-subtle)',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                        <span className="font-mono" style={{ fontSize: '0.88rem', color: 'var(--ocean-400)', fontWeight: 700 }}>
                          {contract.contractNumber}
                        </span>
                        <span className={getStatusBadgeClass(contract.status)}>{contract.status}</span>
                      </div>
                      <h2 style={{ fontSize: '1.35rem' }}>
                        {contract.vessel?.name} ({contract.vessel?.imoNumber})
                      </h2>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                        Delivery: {contract.alangPlotNumber} • {contract.paymentTerms}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div className="font-mono" style={{ fontSize: '1.4rem', fontWeight: 700, color: '#f3d98b' }}>
                        {formatInr(contract.totalContractValue)}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {formatNumber(contract.ldt)} LDT @ {formatInr(contract.agreedPricePerLdt)}/LDT •{' '}
                        {formatInrCompact(contract.totalContractValue)}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--emerald-500)', marginTop: 2 }}>
                        Brokerage ({contract.brokerageRate}%): {formatInr(contract.brokerageAmount)}
                      </div>
                      <div
                        className="font-mono"
                        style={{ fontSize: '0.7rem', color: 'var(--gold-400)', marginTop: 3 }}
                      >
                        L/C Split Locked • {contract.irrevocableLcCommission?.lcNumber || 'SWIFT MT700 Ready'}
                      </div>
                    </div>
                  </div>

                  {/* Signature Status Strip */}
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 14,
                      marginTop: 16,
                      marginBottom: 20,
                    }}
                  >
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                      <span className={`badge ${contract.sellerSigned ? 'badge-available' : 'badge-pending'}`}>
                        Seller: {contract.sellerSigned ? `Signed (${formatDate(contract.sellerSignedAt)})` : 'Awaiting Sign'}
                      </span>
                      <span className={`badge ${contract.buyerSigned ? 'badge-available' : 'badge-pending'}`}>
                        Buyer: {contract.buyerSigned ? `Signed (${formatDate(contract.buyerSignedAt)})` : 'Awaiting Sign'}
                      </span>
                      {contract.broker && (
                        <span className={`badge ${contract.brokerVerified ? 'badge-available' : 'badge-pending'}`}>
                          Broker: {contract.brokerVerified ? 'Verified' : 'Awaiting Verification'}
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', gap: 10 }}>
                      <button
                        type="button"
                        onClick={() => setPreviewContract(contract)}
                        className="btn btn-ghost btn-sm"
                      >
                        <FileText size={14} /> View Official MoA
                      </button>
                      {canSign && (
                        <button
                          type="button"
                          onClick={() => handleSign(contract._id)}
                          disabled={busyId === contract._id}
                          className="btn btn-primary btn-sm"
                        >
                          <FileSignature size={14} /> Digitally Sign MoA
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Irrevocable L/C Commission Split Registration */}
                  <div
                    className="surface-panel"
                    style={{
                      padding: 14,
                      marginBottom: 18,
                      borderColor: 'rgba(212, 175, 55, 0.28)',
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: 12,
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div style={{ flex: '1 1 250px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', fontWeight: 700, color: 'var(--gold-400)' }}>
                        <Landmark size={14} /> Irrevocable Bank L/C Commission Clause ({contract.brokerageRate}%)
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                        Issuing bank auto-splits <strong>{formatInr(contract.brokerageAmount)}</strong> direct to Broker / Platform Escrow upon sight L/C release.
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                      <input
                        type="text"
                        className="form-input"
                        style={{ padding: '6px 10px', fontSize: '0.78rem', width: 220 }}
                        placeholder="Issuing Bank Name"
                        value={
                          lcDrafts[contract._id]?.escrowBank ??
                          contract.irrevocableLcCommission?.escrowBank ??
                          'State Bank of India (Bhavnagar)'
                        }
                        onChange={(e) =>
                          setLcDrafts((prev) => ({
                            ...prev,
                            [contract._id]: {
                              ...(prev[contract._id] || {
                                lcNumber: contract.irrevocableLcCommission?.lcNumber || '',
                              }),
                              escrowBank: e.target.value,
                            },
                          }))
                        }
                      />
                      <input
                        type="text"
                        className="form-input font-mono"
                        style={{ padding: '6px 10px', fontSize: '0.78rem', width: 155 }}
                        placeholder="L/C No. (e.g. SBI-LC-901)"
                        value={
                          lcDrafts[contract._id]?.lcNumber ??
                          contract.irrevocableLcCommission?.lcNumber ??
                          ''
                        }
                        onChange={(e) =>
                          setLcDrafts((prev) => ({
                            ...prev,
                            [contract._id]: {
                              ...(prev[contract._id] || {
                                escrowBank:
                                  contract.irrevocableLcCommission?.escrowBank ||
                                  'State Bank of India (Bhavnagar)',
                              }),
                              lcNumber: e.target.value,
                            },
                          }))
                        }
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveLcClause(contract)}
                        disabled={busyId === contract._id}
                        className="btn btn-ocean btn-sm"
                      >
                        <Lock size={13} /> Save L/C Split
                      </button>
                    </div>
                  </div>

                  {/* 6-Stage Alang Beaching Progress Bar */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 8 }}>
                      <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                        Alang-Sosiya Beaching & Settlement Pipeline
                      </span>
                      <span className="font-mono" style={{ color: 'var(--ocean-400)', fontWeight: 700 }}>
                        {progressPct}% Complete ({completedSteps}/6)
                      </span>
                    </div>

                    <div
                      style={{
                        height: 8,
                        borderRadius: 999,
                        background: 'rgba(148, 184, 224, 0.14)',
                        overflow: 'hidden',
                        marginBottom: 16,
                      }}
                    >
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: progressPct / 100 }}
                        transition={{ duration: 0.6, ease: 'easeOut' }}
                        style={{
                          height: '100%',
                          transformOrigin: 'left center',
                          background: 'linear-gradient(90deg, #b08d28, #f3d98b, #34d399)',
                        }}
                      />
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                        gap: 10,
                      }}
                    >
                      {MILESTONE_STEPS.map((step) => {
                        const info = contract.milestones?.[step.key] || {};
                        const done = Boolean(info.done);
                        return (
                          <div
                            key={step.key}
                            className="surface-panel"
                            style={{
                              padding: 12,
                              borderColor: done ? 'rgba(16, 185, 129, 0.35)' : 'var(--border-subtle)',
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'space-between',
                              gap: 8,
                            }}
                          >
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', fontWeight: 600 }}>
                                {done ? (
                                  <CheckCircle2 size={15} color="#34d399" />
                                ) : (
                                  <Anchor size={14} color="#6f88a8" />
                                )}
                                {step.label}
                              </div>
                              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                                {done ? formatDate(info.date) : 'Pending clearance'}
                              </div>
                            </div>

                            {!done && !step.auto && (
                              <button
                                type="button"
                                onClick={() => handleAdvanceMilestone(contract._id, step.key)}
                                disabled={busyId === contract._id}
                                className="btn btn-ocean btn-sm"
                                style={{ fontSize: '0.74rem', padding: '5px 8px' }}
                              >
                                Mark Cleared
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Official MoA Printable Modal */}
        <AnimatePresence>
          {previewContract && (
            <motion.div
              className="modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPreviewContract(null)}
            >
              <motion.div
                className="modal-panel"
                initial={{ opacity: 0, scale: 0.94, y: 16 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 12 }}
                onClick={(e) => e.stopPropagation()}
                style={{ maxWidth: 740 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                  <div>
                    <div className="eyebrow" style={{ marginBottom: 2 }}>
                      Memorandum of Agreement (Demolition)
                    </div>
                    <h2 className="font-mono" style={{ fontSize: '1.2rem' }}>
                      {previewContract.contractNumber}
                    </h2>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }} className="no-print">
                    <button type="button" onClick={() => window.print()} className="btn btn-ocean btn-sm">
                      <Printer size={14} /> Print MoA
                    </button>
                    <button type="button" onClick={() => setPreviewContract(null)} className="btn btn-ghost btn-sm">
                      <X size={16} />
                    </button>
                  </div>
                </div>

                <div
                  className="surface-panel"
                  style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14, fontSize: '0.88rem' }}
                >
                  <p>
                    This Memorandum of Agreement is executed via <strong>AlangShip Connect</strong> between{' '}
                    <strong>{previewContract.seller?.companyName}</strong> (&ldquo;Seller&rdquo;) and{' '}
                    <strong>{previewContract.buyer?.companyName}</strong> (&ldquo;Buyer&rdquo;), facilitated by{' '}
                    <strong>{previewContract.broker?.companyName || 'Direct Owner Desk'}</strong>.
                  </p>
                  <div className="grid-2" style={{ gap: 10 }}>
                    <div><strong>Vessel:</strong> {previewContract.vessel?.name}</div>
                    <div><strong>IMO Number:</strong> {previewContract.vessel?.imoNumber}</div>
                    <div><strong>Agreed LDT:</strong> {formatNumber(previewContract.ldt)} MT</div>
                    <div><strong>Rate / LDT:</strong> {formatInr(previewContract.agreedPricePerLdt)}</div>
                    <div><strong>Total Purchase Price:</strong> {formatInr(previewContract.totalContractValue)}</div>
                    <div><strong>Brokerage ({previewContract.brokerageRate}%):</strong> {formatInr(previewContract.brokerageAmount)}</div>
                    <div><strong>Delivery Location:</strong> {previewContract.alangPlotNumber}</div>
                    <div><strong>Payment Terms:</strong> {previewContract.paymentTerms}</div>
                  </div>
                  <p style={{ color: 'var(--text-secondary)' }}>
                    Delivery shall be effected safely afloat / beached at Alang-Sosiya Ship Recycling Yard,
                    Bhavnagar, Gujarat subject to Gujarat Maritime Board (GMB) plot allocation, Customs NoC,
                    and certified Gas-Free for Hot Work status.
                  </p>
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: '1px solid rgba(212, 175, 55, 0.36)',
                      background: 'rgba(212, 175, 55, 0.08)',
                    }}
                  >
                    <div style={{ fontWeight: 700, color: 'var(--gold-400)', marginBottom: 4 }}>
                      Article 8 — Irrevocable L/C Commission Deduction &amp; Non-Circumvention Clause
                    </div>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                      Issuing / Advising Bank (
                      <strong>
                        {previewContract.irrevocableLcCommission?.escrowBank ||
                          'Designated Bhavnagar L/C Bank'}
                      </strong>
                      {previewContract.irrevocableLcCommission?.lcNumber
                        ? `, L/C Ref: ${previewContract.irrevocableLcCommission.lcNumber}`
                        : ''}
                      ) is irrevocably instructed under SWIFT MT700 settlement terms to deduct and credit{' '}
                      <strong>
                        {previewContract.brokerageRate}% ({formatInr(previewContract.brokerageAmount)})
                      </strong>{' '}
                      directly to the Facilitating Broker / AlangShip Connect Nodal Account concurrently upon release of sale proceeds to Seller. Both Seller and Buyer remain bound by the 12-month Non-Circumvention Covenant covering this vessel IMO.
                    </p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ContractsPage;
