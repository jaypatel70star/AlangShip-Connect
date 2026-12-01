import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Leaf,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Ship,
  Trash2,
  Users,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatInr, formatInrCompact, formatNumber, getStatusBadgeClass } from '../utils/formatters';

const AdminPanelPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('users');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || user.role !== 'admin') {
      setLoading(false);
      return;
    }
    apiRequest('/admin/overview')
      .then((res) => setData(res))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, [user]);

  const handleVerifyUser = async (targetUser) => {
    try {
      const updated = await apiRequest(`/admin/users/${targetUser._id}/verify`, {
        method: 'PUT',
        body: JSON.stringify({ isVerified: !targetUser.isVerified }),
      });
      setData((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u._id === updated._id ? updated : u)),
      }));
      showToast(`${updated.name} ${updated.isVerified ? 'verified' : 'unverified'}.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleModerateVessel = async (vessel, updates) => {
    try {
      const updated = await apiRequest(`/admin/vessels/${vessel._id}`, {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
      setData((prev) => ({
        ...prev,
        vessels: prev.vessels.map((v) => (v._id === updated._id ? updated : v)),
      }));
      showToast(`${updated.name} updated.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteVessel = async (vessel) => {
    try {
      await apiRequest(`/admin/vessels/${vessel._id}`, { method: 'DELETE' });
      setData((prev) => ({
        ...prev,
        vessels: prev.vessels.filter((v) => v._id !== vessel._id),
      }));
      showToast(`${vessel.name} removed from registry.`, 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="page-shell container">
        <div className="glass-card" style={{ padding: 48, textAlign: 'center', maxWidth: 560, margin: '0 auto' }}>
          <ShieldAlert size={40} color="#e5c158" style={{ margin: '0 auto 12px' }} />
          <h2 style={{ marginBottom: 8 }}>Admin Authorization Required</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 18 }}>
            Sign in with an Admin account (`admin@alangshipconnect.in`) to access yard license verification and fleet moderation.
          </p>
          <Link to="/login" className="btn btn-primary">
            Sign In as Admin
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
              <ShieldCheck size={15} /> Sovereign Port Authority &amp; Registry Control
            </div>
            <h1 style={{ fontSize: 'clamp(1.8rem, 3vw, 2.5rem)' }}>Admin Verification &amp; Control Panel</h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              Verify GMB yard licenses, moderate vessel listings, and audit Alang-Sosiya platform telemetry.
            </p>
          </div>
        </div>

        {loading || !data ? (
          <div className="glass-card" style={{ padding: 40, textAlign: 'center' }}>
            Loading Admin Registry...
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* Top Admin KPIs */}
            <div className="grid-4">
              {[
                { label: 'Registered Accounts', value: `${data.metrics.verifiedUsers}/${data.metrics.usersCount} Verified`, color: '#34d399' },
                { label: 'Active Fleet Catalog', value: `${data.metrics.vesselsCount} Vessels`, color: 'var(--gold-400)' },
                { label: 'Contract + Rental Vol.', value: formatInrCompact(data.metrics.totalContractVolumeInr + data.metrics.totalRentalVolumeInr), color: 'var(--gold-300)' },
                { label: 'Reserved Spring Tides', value: `${data.metrics.reservedTides} Slots • ${data.metrics.occupiedPlots} Plots`, color: 'var(--ocean-400)' },
              ].map((kpi, idx) => (
                <motion.div
                  key={kpi.label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="glass-card"
                  style={{ padding: 20 }}
                >
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: 6 }}>{kpi.label}</div>
                  <div className="font-mono" style={{ fontSize: '1.35rem', fontWeight: 700, color: kpi.color }}>
                    {kpi.value}
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Tab Selector */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <button
                type="button"
                onClick={() => setTab('users')}
                className={`btn btn-sm ${tab === 'users' ? 'btn-primary' : 'btn-ghost'}`}
              >
                <Users size={15} /> Users &amp; Yard Licenses ({data.users.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('vessels')}
                className={`btn btn-sm ${tab === 'vessels' ? 'btn-primary' : 'btn-ghost'}`}
              >
                <Ship size={15} /> Fleet Moderation ({data.vessels.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('plots')}
                className={`btn btn-sm ${tab === 'plots' ? 'btn-primary' : 'btn-ghost'}`}
              >
                <MapPin size={15} /> Alang Plots ({data.plots.length})
              </button>
            </div>

            {/* Users Table */}
            {tab === 'users' && (
              <div className="glass-card table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Name &amp; Email</th>
                      <th>Role</th>
                      <th>Company / Yard</th>
                      <th>License / Plot</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.users.map((u) => (
                      <tr key={u._id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{u.name}</div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{u.email}</div>
                        </td>
                        <td>
                          <span className="badge badge-copper">{u.role}</span>
                        </td>
                        <td>{u.companyName}</td>
                        <td className="font-mono" style={{ fontSize: '0.8rem' }}>
                          {u.licenseNumber || '—'}
                          {u.plotNumber ? ` • ${u.plotNumber}` : ''}
                        </td>
                        <td>
                          <span className={`badge ${u.isVerified ? 'badge-available' : 'badge-pending'}`}>
                            {u.isVerified ? 'Verified' : 'Pending'}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => handleVerifyUser(u)}
                            className={`btn btn-sm ${u.isVerified ? 'btn-ghost' : 'btn-success'}`}
                          >
                            <CheckCircle2 size={14} /> {u.isVerified ? 'Revoke' : 'Verify Yard'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Vessels Moderation Table */}
            {tab === 'vessels' && (
              <div className="glass-card table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Vessel / IMO</th>
                      <th>Category &amp; LDT</th>
                      <th>Pricing (₹)</th>
                      <th>HKC Green</th>
                      <th>Status</th>
                      <th>Controls</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.vessels.map((v) => (
                      <tr key={v._id}>
                        <td>
                          <div style={{ fontWeight: 600 }}>{v.name}</div>
                          <div className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                            {v.imoNumber} • {v.vesselType}
                          </div>
                        </td>
                        <td>
                          <div>{v.listingCategory}</div>
                          <div className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                            {formatNumber(v.ldt)} LDT
                          </div>
                        </td>
                        <td className="font-mono" style={{ fontWeight: 600, color: 'var(--gold-400)' }}>
                          {v.askingPricePerLdt ? `${formatInr(v.askingPricePerLdt)}/LDT` : `${formatInr(v.rentalDetails?.dailyRateInr)}/Day`}
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => handleModerateVessel(v, { greenPassport: !v.greenPassport })}
                            className={`btn btn-sm ${v.greenPassport ? 'btn-success' : 'btn-ghost'}`}
                          >
                            <Leaf size={13} /> {v.greenPassport ? 'HKC On' : 'Off'}
                          </button>
                        </td>
                        <td>
                          <select
                            className="form-select"
                            style={{ padding: '6px 10px', fontSize: '0.78rem', minWidth: 135 }}
                            value={v.status}
                            onChange={(e) => handleModerateVessel(v, { status: e.target.value })}
                          >
                            <option>Available</option>
                            <option>Under Negotiation</option>
                            <option>Contracted</option>
                            <option>Beached</option>
                            <option>Completed</option>
                          </select>
                        </td>
                        <td>
                          <button
                            type="button"
                            onClick={() => handleDeleteVessel(v)}
                            className="btn btn-danger btn-sm"
                            title="Delete vessel"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Plots Table */}
            {tab === 'plots' && (
              <div className="glass-card table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Plot</th>
                      <th>Sector</th>
                      <th>Yard Company</th>
                      <th>Max LDT</th>
                      <th>HKC</th>
                      <th>Occupancy</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.plots.map((p) => (
                      <tr key={p._id}>
                        <td className="font-mono" style={{ fontWeight: 700, color: 'var(--gold-400)' }}>{p.plotNumber}</td>
                        <td>{p.zone}</td>
                        <td>{p.yardCompany}</td>
                        <td className="font-mono">{formatNumber(p.maxLdtCapacity)} MT</td>
                        <td>{p.hkcCertified ? 'Certified' : 'Standard'}</td>
                        <td><span className={getStatusBadgeClass(p.occupancyStatus === 'Available' ? 'Available' : 'Under Negotiation')}>{p.occupancyStatus}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPanelPage;
