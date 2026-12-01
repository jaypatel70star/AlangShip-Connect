import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Anchor, Calculator, CheckCircle2, Leaf, Ship } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatInr, formatInrCompact } from '../utils/formatters';

const ListVesselPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [brokers, setBrokers] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '',
    imoNumber: '',
    vesselType: 'Bulk Carrier',
    flag: 'Panama',
    buildYear: 2002,
    builder: 'Imabari Shipbuilding, Japan',
    ldt: 9200,
    dwt: 48000,
    lengthOverall: 186,
    beam: 31.2,
    draft: 10.8,
    askingPricePerLdt: 44000,
    listingCategory: 'For Sale',
    charterType: 'Time Charter (With Crew)',
    dailyRateInr: 350000,
    monthlyRateInr: 9100000,
    securityDepositInr: 1200000,
    minRentalDays: 15,
    crewIncluded: true,
    currentLocation: 'Alang Outer Anchorage, Bhavnagar',
    deliveryPort: 'Alang-Sosiya, Gujarat, India',
    condition: 'Gas Free for Hot Work',
    greenPassport: true,
    broker: '',
    description: '',
    mainEngine: 'MAN B&W 6S50MC',
    propeller: 'Ni-Al Bronze 4-Blade Fixed Pitch',
    steelGrade: 'High-Tensile Marine Grade A/AH36',
    generators: '3 x Daihatsu 6DL-20',
  });

  useEffect(() => {
    apiRequest('/auth/brokers')
      .then((list) => setBrokers(list))
      .catch(() => setBrokers([]));
  }, []);

  if (!user || !['owner', 'broker', 'admin'].includes(user.role)) {
    return (
      <div className="page-shell container">
        <div className="glass-card" style={{ padding: 40, textAlign: 'center', maxWidth: 580, margin: '0 auto' }}>
          <Ship size={38} color="#d4af37" style={{ margin: '0 auto 12px' }} />
          <h2 style={{ marginBottom: 8 }}>Ship Owner or Broker Account Required</h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 18 }}>
            Only registered Ship Owners, Maritime Brokers, or Admins can publish vessels for sale or rent.
          </p>
        </div>
      </div>
    );
  }

  const isSale = form.listingCategory !== 'For Rent';
  const isRent = form.listingCategory === 'For Rent' || form.listingCategory === 'Sale & Rent';
  const totalEstimate = isSale
    ? Math.round((Number(form.ldt) || 0) * (Number(form.askingPricePerLdt) || 0))
    : Math.round((Number(form.dailyRateInr) || 0) * 30);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        name: form.name,
        imoNumber: form.imoNumber,
        vesselType: form.vesselType,
        flag: form.flag,
        buildYear: Number(form.buildYear),
        builder: form.builder,
        ldt: Number(form.ldt),
        dwt: Number(form.dwt),
        lengthOverall: Number(form.lengthOverall),
        beam: Number(form.beam),
        draft: Number(form.draft),
        listingCategory: form.listingCategory,
        askingPricePerLdt: isSale ? Number(form.askingPricePerLdt) : 0,
        rentalDetails: isRent
          ? {
              availableForRent: true,
              charterType: form.charterType,
              dailyRateInr: Number(form.dailyRateInr),
              monthlyRateInr: Number(form.monthlyRateInr),
              securityDepositInr: Number(form.securityDepositInr),
              minRentalDays: Number(form.minRentalDays),
              crewIncluded: form.crewIncluded,
              homePort: form.currentLocation,
            }
          : { availableForRent: false },
        currentLocation: form.currentLocation,
        deliveryPort: form.deliveryPort,
        condition: form.condition,
        greenPassport: form.greenPassport,
        broker: form.broker || null,
        description: form.description,
        specifications: {
          mainEngine: form.mainEngine,
          propeller: form.propeller,
          steelGrade: form.steelGrade,
          generators: form.generators,
        },
      };

      const created = await apiRequest('/vessels', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      showToast(`${created.name} published to AlangShip Connect!`, 'success');
      navigate(`/vessels/${created._id}${form.listingCategory === 'For Rent' ? '?mode=rent' : ''}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-shell">
      <div className="container" style={{ maxWidth: 960 }}>
        <div className="section-header">
          <div>
            <div className="eyebrow">
              <Anchor size={15} /> Vessel Registration Desk
            </div>
            <h1 style={{ fontSize: 'clamp(1.7rem, 3vw, 2.3rem)' }}>List a Vessel for Sale or Rent</h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              Publish a ship for Alang recycling sale (₹/LDT), daily/monthly charter rental (₹/Day), or both.
            </p>
          </div>
        </div>

        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card"
          style={{ padding: 28, display: 'flex', flexDirection: 'column', gap: 22 }}
        >
          <div className="form-group">
            <label className="form-label">Listing Purpose *</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {[
                { value: 'For Sale', label: 'For Sale (Recycling)' },
                { value: 'For Rent', label: 'For Rent (Ship Charter)' },
                { value: 'Sale & Rent', label: 'Both Sale & Rent' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm({ ...form, listingCategory: opt.value })}
                  className={`btn btn-sm ${form.listingCategory === opt.value ? 'btn-primary' : 'btn-ghost'}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid-3" style={{ gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Vessel Name *</label>
              <input
                required
                className="form-input"
                placeholder="e.g. MV Bhavnagar Glory"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">IMO Number *</label>
              <input
                required
                className="form-input font-mono"
                placeholder="e.g. IMO 9245810"
                value={form.imoNumber}
                onChange={(e) => setForm({ ...form, imoNumber: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Vessel Class *</label>
              <select
                className="form-select"
                value={form.vesselType}
                onChange={(e) => setForm({ ...form, vesselType: e.target.value })}
              >
                <option>Bulk Carrier</option>
                <option>Oil Tanker</option>
                <option>Container Ship</option>
                <option>General Cargo</option>
                <option>Ro-Ro / Car Carrier</option>
                <option>LPG / LNG Carrier</option>
                <option>Offshore Supply</option>
              </select>
            </div>
          </div>

          <div className="grid-4" style={{ gap: 14 }}>
            <div className="form-group">
              <label className="form-label">LDT (Metric Tons) *</label>
              <input
                type="number"
                min="500"
                required
                className="form-input font-mono"
                value={form.ldt}
                onChange={(e) => setForm({ ...form, ldt: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">DWT (Metric Tons) *</label>
              <input
                type="number"
                min="500"
                required
                className="form-input font-mono"
                value={form.dwt}
                onChange={(e) => setForm({ ...form, dwt: e.target.value })}
              />
            </div>
            {isSale && (
              <div className="form-group">
                <label className="form-label">Asking Price (₹/LDT) *</label>
                <input
                  type="number"
                  min="1000"
                  required={isSale}
                  className="form-input font-mono"
                  value={form.askingPricePerLdt}
                  onChange={(e) => setForm({ ...form, askingPricePerLdt: e.target.value })}
                />
              </div>
            )}
            <div className="form-group">
              <label className="form-label">Build Year *</label>
              <input
                type="number"
                min="1960"
                max="2026"
                required
                className="form-input font-mono"
                value={form.buildYear}
                onChange={(e) => setForm({ ...form, buildYear: e.target.value })}
              />
            </div>
          </div>

          {isRent && (
            <div
              className="surface-panel"
              style={{
                padding: 18,
                borderColor: 'rgba(212, 175, 55, 0.32)',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--gold-400)' }}>
                Ship Charter &amp; Rental Terms (₹ INR)
              </div>
              <div className="grid-4" style={{ gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Charter Type</label>
                  <select
                    className="form-select"
                    value={form.charterType}
                    onChange={(e) => setForm({ ...form, charterType: e.target.value })}
                  >
                    <option>Time Charter (With Crew)</option>
                    <option>Bareboat Charter</option>
                    <option>Tug & Towing Charter</option>
                    <option>Voyage Charter</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Daily Rent (₹/Day) *</label>
                  <input
                    type="number"
                    min="10000"
                    required={isRent}
                    className="form-input font-mono"
                    value={form.dailyRateInr}
                    onChange={(e) => setForm({ ...form, dailyRateInr: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Monthly Rent (₹/Mo)</label>
                  <input
                    type="number"
                    min="100000"
                    className="form-input font-mono"
                    value={form.monthlyRateInr}
                    onChange={(e) => setForm({ ...form, monthlyRateInr: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Security Deposit (₹)</label>
                  <input
                    type="number"
                    min="0"
                    className="form-input font-mono"
                    value={form.securityDepositInr}
                    onChange={(e) => setForm({ ...form, securityDepositInr: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid-2" style={{ gap: 12, alignItems: 'center' }}>
                <div className="form-group">
                  <label className="form-label">Minimum Charter Days</label>
                  <input
                    type="number"
                    min="1"
                    className="form-input font-mono"
                    value={form.minRentalDays}
                    onChange={(e) => setForm({ ...form, minRentalDays: e.target.value })}
                  />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', marginTop: 18 }}>
                  <input
                    type="checkbox"
                    checked={form.crewIncluded}
                    onChange={(e) => setForm({ ...form, crewIncluded: e.target.checked })}
                    style={{ width: 17, height: 17, accentColor: '#d4af37' }}
                  />
                  <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>Captain &amp; Crew Included</span>
                </label>
              </div>
            </div>
          )}

          <div className="grid-3" style={{ gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Flag State</label>
              <input
                className="form-input"
                value={form.flag}
                onChange={(e) => setForm({ ...form, flag: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Current Anchorage / Position</label>
              <input
                className="form-input"
                value={form.currentLocation}
                onChange={(e) => setForm({ ...form, currentLocation: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Condition &amp; Gas Status</label>
              <select
                className="form-select"
                value={form.condition}
                onChange={(e) => setForm({ ...form, condition: e.target.value })}
              >
                <option>Gas Free for Hot Work</option>
                <option>As-Is Where-Is</option>
                <option>Cold Lay-Up</option>
                <option>Under Tow</option>
              </select>
            </div>
          </div>

          <div className="grid-3" style={{ gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Main Engine</label>
              <input
                className="form-input"
                value={form.mainEngine}
                onChange={(e) => setForm({ ...form, mainEngine: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Propeller Material</label>
              <input
                className="form-input"
                value={form.propeller}
                onChange={(e) => setForm({ ...form, propeller: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Appoint Ship Broker (Optional)</label>
              <select
                className="form-select"
                value={form.broker}
                onChange={(e) => setForm({ ...form, broker: e.target.value })}
              >
                <option value="">Direct / No Broker</option>
                {brokers.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name} — {b.companyName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Vessel Description &amp; Inventory Highlights</label>
            <textarea
              rows="3"
              className="form-textarea"
              placeholder="Detail hull condition, charter suitability, crane capacity, or IHM inventory..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 16,
              padding: 16,
              borderRadius: 14,
              background: 'rgba(212, 175, 55, 0.08)',
              border: '1px solid rgba(212, 175, 55, 0.28)',
            }}
          >
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.greenPassport}
                onChange={(e) => setForm({ ...form, greenPassport: e.target.checked })}
                style={{ width: 18, height: 18, accentColor: '#10b981' }}
              />
              <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                <Leaf size={16} color="#34d399" /> HKC IHM Green Passport Certified
              </span>
            </label>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'flex-end' }}>
                <Calculator size={13} /> {isSale ? 'Live Total Valuation' : '30-Day Charter Estimate'}
              </div>
              <div className="font-mono" style={{ fontSize: '1.25rem', fontWeight: 700, color: '#f3d98b' }}>
                {formatInr(totalEstimate)}{' '}
                <span style={{ fontSize: '0.84rem', color: 'var(--ocean-400)' }}>
                  ({formatInrCompact(totalEstimate)})
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <button type="button" onClick={() => navigate('/vessels')} className="btn btn-ghost">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
              <CheckCircle2 size={18} />
              {submitting ? 'Publishing...' : 'Publish Vessel Listing'}
            </button>
          </div>
        </motion.form>
      </div>
    </div>
  );
};

export default ListVesselPage;
