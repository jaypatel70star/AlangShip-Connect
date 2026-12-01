import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, FileCheck2, Leaf, ShieldAlert, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate } from '../utils/formatters';

const CHECKLIST_ITEMS = [
  { key: 'ihmPartOne', title: 'IHM Part I (Inventory of Hazardous Materials)', authority: 'Class NK / IACS Society' },
  { key: 'gasFreeHotWork', title: 'Gas-Free for Hot Work Certificate', authority: 'PESO Approved Marine Chemist' },
  { key: 'gmbPlotNoc', title: 'Gujarat Maritime Board (GMB) Plot Allocation NOC', authority: 'GMB Bhavnagar' },
  { key: 'customsArrivalNoc', title: 'Indian Customs Arrival & Demolition NOC', authority: 'Alang Customs House' },
  { key: 'gpcbEnvironmentNoc', title: 'GPCB Environmental & Ship Recycling Plan Approval', authority: 'Gujarat Pollution Control Board' },
  { key: 'asbestosFreeCert', title: 'Asbestos & PCB Containment Verification', authority: 'HKC Compliance Auditor' },
  { key: 'sludgeDisposalPlan', title: 'Bilge Oil & Hazardous Sludge Disposal Manifest', authority: 'GEPIL Alang Facility' },
];

const ComplianceVaultPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [vessels, setVessels] = useState([]);
  const [selectedVesselId, setSelectedVesselId] = useState('');
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState(null);

  useEffect(() => {
    apiRequest('/vessels?listingCategory=For%20Sale')
      .then((list) => {
        setVessels(list);
        if (list.length > 0) setSelectedVesselId(list[0]._id);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedVesselId) return;
    apiRequest(`/compliance/vessel/${selectedVesselId}`)
      .then((data) => setRecord(data))
      .catch(() => setRecord(null));
  }, [selectedVesselId]);

  const handleToggleCert = async (certKey, currentVal) => {
    if (!user) {
      showToast('Please sign in to verify or update compliance certificates.', 'info');
      return;
    }
    setBusyKey(certKey);
    try {
      const updated = await apiRequest(`/compliance/vessel/${selectedVesselId}`, {
        method: 'PUT',
        body: JSON.stringify({ certKey, verified: !currentVal }),
      });
      setRecord(updated);
      showToast('Compliance Vault updated!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyKey(null);
    }
  };

  const score = record?.readinessScore || 0;
  const strokeDashoffset = 283 - (283 * score) / 100;

  return (
    <div className="page-shell">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="eyebrow">
              <Leaf size={15} /> HKC 2009 &amp; India Ship Recycling Act
            </div>
            <h1 style={{ fontSize: 'clamp(1.8rem, 3vw, 2.5rem)' }}>
              IHM &amp; Green Recycling Compliance Vault
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              Audit mandatory hazardous material inventories, PESO gas-free certificates, and GMB/GPCB clearances prior to beaching.
            </p>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 24,
            alignItems: 'start',
          }}
        >
          {/* Left Vessel Selector & Readiness Gauge */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card"
            style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}
          >
            <div className="form-group">
              <label className="form-label">Select Vessel Dossier</label>
              <select
                className="form-select"
                value={selectedVesselId}
                onChange={(e) => setSelectedVesselId(e.target.value)}
                disabled={loading}
              >
                {vessels.map((v) => (
                  <option key={v._id} value={v._id}>
                    {v.name} ({v.imoNumber})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 20, padding: '10px 0' }}>
              <svg width="110" height="110" viewBox="0 0 110 110" aria-hidden="true">
                <circle cx="55" cy="55" r="45" fill="none" stroke="rgba(212,175,55,0.16)" strokeWidth="10" />
                <motion.circle
                  cx="55"
                  cy="55"
                  r="45"
                  fill="none"
                  stroke={score >= 70 ? '#34d399' : '#d4af37'}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={283}
                  animate={{ strokeDashoffset }}
                  transition={{ duration: 0.55 }}
                  transform="rotate(-90 55 55)"
                />
                <text x="55" y="61" textAnchor="middle" fill="var(--text-primary)" fontSize="20" fontWeight="700" fontFamily="monospace">
                  {score}%
                </text>
              </svg>

              <div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Beaching Readiness</div>
                <h3 style={{ fontSize: '1.35rem', color: score >= 70 ? '#34d399' : 'var(--gold-400)' }}>
                  {score === 100 ? 'Fully Cleared' : score >= 70 ? 'Ready for Plot Review' : 'Clearances Pending'}
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  Verify all 7 statutory checks to authorize high-tide beaching at Alang.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Right 7-Point Statutory Checklist */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {CHECKLIST_ITEMS.map((item, idx) => {
              const cert = record?.[item.key] || {};
              const isVerified = Boolean(cert.verified);
              return (
                <motion.div
                  key={item.key}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="glass-card"
                  style={{
                    padding: 18,
                    borderColor: isVerified ? 'rgba(52, 211, 153, 0.36)' : 'var(--border-subtle)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 14,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: 1 }}>
                    <span style={{ marginTop: 2 }}>
                      {isVerified ? (
                        <ShieldCheck size={20} color="#34d399" />
                      ) : (
                        <ShieldAlert size={20} color="#d4af37" />
                      )}
                    </span>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>{item.title}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        Authority: {item.authority}
                        {isVerified && cert.certNumber ? ` • Ref: ${cert.certNumber} (${formatDate(cert.verifiedAt)})` : ''}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleCert(item.key, isVerified)}
                    disabled={busyKey === item.key}
                    className={`btn btn-sm ${isVerified ? 'btn-success' : 'btn-ocean'}`}
                  >
                    {isVerified ? (
                      <>
                        <CheckCircle2 size={14} /> Verified
                      </>
                    ) : (
                      <>
                        <FileCheck2 size={14} /> Verify Cert
                      </>
                    )}
                  </button>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ComplianceVaultPage;
