import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Anchor,
  ArrowLeft,
  Calculator,
  CalendarClock,
  CheckCircle2,
  Compass,
  Layers,
  Leaf,
  Lock,
  MapPin,
  Scale,
  Send,
  ShieldCheck,
  TrendingUp,
  Unlock,
  UserCheck,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Ship3DScene from '../components/Ship3DScene';
import VesselIllustration from '../components/VesselIllustration';
import { formatInr, formatInrCompact, formatNumber, getStatusBadgeClass } from '../utils/formatters';

const VesselDetailPage = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [vessel, setVessel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [viewMode, setViewMode] = useState('3d');
  const [dealMode, setDealMode] = useState('buy');
  const [simBaseMode, setSimBaseMode] = useState('offer');
  const [unlockingDossier, setUnlockingDossier] = useState(false);
  const [ncndAccepted, setNcndAccepted] = useState(true);
  const [resaleAssumptions, setResaleAssumptions] = useState({
    rerollRate: 46000,
    stainlessRate: 125000,
    meltingRate: 37000,
    nonFerrousRate: 520000,
    opsCostPerLdt: 5000,
  });

  const [offerForm, setOfferForm] = useState({
    offerPricePerLdt: 43500,
    brokerageRate: 1.5,
    alangPlotNumber: 'Plot No. V-7, Sosiya',
    paymentTerms: '100% Irrevocable L/C at Sight',
    proposedBeachingTide: 'Next Spring Tide Window',
    message: '',
  });

  const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const [rentForm, setRentForm] = useState({
    charterType: 'Time Charter (With Crew)',
    startDate: tomorrow,
    durationDays: 15,
    originPort: 'Alang / Bhavnagar Anchorage',
    destinationRoute: 'Pipavav — Hazira — JNPT Coastal',
    cargoOrPurpose: 'Coastal Steel & Marine Logistics',
    notes: '',
  });

  useEffect(() => {
    const loadVessel = async () => {
      try {
        const data = await apiRequest(`/vessels/${id}`);
        setVessel(data);

        const wantsRent = searchParams.get('mode') === 'rent';
        if (data.listingCategory === 'For Rent' || (wantsRent && data.listingCategory === 'Sale & Rent')) {
          setDealMode('rent');
        } else {
          setDealMode('buy');
        }

        setOfferForm((prev) => ({
          ...prev,
          offerPricePerLdt: Math.max(1000, (data.askingPricePerLdt || 44000) - 700),
          alangPlotNumber: user?.plotNumber || prev.alangPlotNumber,
        }));

        if (data.rentalDetails) {
          setRentForm((prev) => ({
            ...prev,
            charterType: data.rentalDetails.charterType || prev.charterType,
            durationDays: data.rentalDetails.minRentalDays || 15,
            originPort: data.rentalDetails.homePort || data.currentLocation || prev.originPort,
          }));
        }
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    };
    loadVessel();
  }, [id, user, showToast, searchParams]);

  const handleOfferSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in as a Buyer or Broker to submit an offer.', 'info');
      navigate('/login');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest('/offers', {
        method: 'POST',
        body: JSON.stringify({
          vesselId: vessel._id,
          ...offerForm,
          ncndAccepted,
        }),
      });
      showToast(`Purchase offer submitted under NCND protection for ${vessel.name}!`, 'success');
      navigate('/negotiations');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnlockDossier = async () => {
    if (!user) {
      showToast('Sign in with a verified Yard/Broker account to e-sign NCND & reveal IMO.', 'info');
      navigate('/login');
      return;
    }
    setUnlockingDossier(true);
    try {
      const data = await apiRequest(`/vessels/${vessel._id}/unlock-dossier`, {
        method: 'POST',
      });
      setVessel(data.vessel);
      showToast(
        `NCND ${data.ncnd.referenceCode} recorded! Full IMO & Owner identity unlocked.`,
        'success'
      );
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUnlockingDossier(false);
    }
  };

  const handleRentalSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to submit a ship rental request.', 'info');
      navigate('/login');
      return;
    }

    setSubmitting(true);
    try {
      const created = await apiRequest('/rentals', {
        method: 'POST',
        body: JSON.stringify({
          vesselId: vessel._id,
          ...rentForm,
        }),
      });
      showToast(`Rental request ${created.bookingRef} submitted for ${vessel.name}!`, 'success');
      navigate('/rentals');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="page-shell container">
        <div className="glass-card" style={{ padding: 48, textAlign: 'center' }}>
          Loading vessel specification sheet...
        </div>
      </div>
    );
  }

  if (!vessel) {
    return (
      <div className="page-shell container">
        <div className="glass-card" style={{ padding: 48, textAlign: 'center' }}>
          <h2>Vessel not found</h2>
          <Link to="/vessels" className="btn btn-ocean" style={{ marginTop: 16 }}>
            Back to Marketplace
          </Link>
        </div>
      </div>
    );
  }

  const liveOfferTotal = Math.round((vessel.ldt || 0) * (Number(offerForm.offerPricePerLdt) || 0));
  const liveBrokerage = Math.round((liveOfferTotal * (Number(offerForm.brokerageRate) || 0)) / 100);
  const dailyRateInr = vessel.rentalDetails?.dailyRateInr || 0;
  const monthlyRateInr = vessel.rentalDetails?.monthlyRateInr || dailyRateInr * 26;
  const securityDepositInr = vessel.rentalDetails?.securityDepositInr || 0;
  const liveRentTotal = Math.round(dailyRateInr * (Number(rentForm.durationDays) || 0));
  const liveRentGrandTotal = liveRentTotal + securityDepositInr;
  const canBuy = vessel.listingCategory !== 'For Rent';
  const canRent = vessel.listingCategory === 'For Rent' || vessel.listingCategory === 'Sale & Rent';
  const isClosed = ['Contracted', 'Beached', 'Completed'].includes(vessel.status);
  const isOwnVessel = user && vessel.owner && user._id === vessel.owner._id;

  const breakdown = vessel.materialBreakdown?.rerollablePlatesPct != null
    ? vessel.materialBreakdown
    : {
        rerollablePlatesPct: 68,
        stainlessAlloyPct: vessel.vesselType === 'Oil Tanker' ? 8 : 2,
        meltingScrapPct: 14,
        nonFerrousPct: 2.5,
        weightLossPct: 11,
        machineryLotValueInr: Math.round((vessel.ldt || 5000) * 2400),
      };

  const ldtNum = Number(vessel.ldt) || 0;
  const rerollMt = Math.round((ldtNum * (breakdown.rerollablePlatesPct || 0)) / 100);
  const stainlessMt = Math.round((ldtNum * (breakdown.stainlessAlloyPct || 0)) / 100);
  const meltingMt = Math.round((ldtNum * (breakdown.meltingScrapPct || 0)) / 100);
  const nonFerrousMt = Math.round((ldtNum * (breakdown.nonFerrousPct || 0)) / 100);
  const lossMt = Math.max(0, ldtNum - (rerollMt + stainlessMt + meltingMt + nonFerrousMt));

  const rerollRev = rerollMt * (Number(resaleAssumptions.rerollRate) || 0);
  const stainlessRev = stainlessMt * (Number(resaleAssumptions.stainlessRate) || 0);
  const meltingRev = meltingMt * (Number(resaleAssumptions.meltingRate) || 0);
  const nonFerrousRev = nonFerrousMt * (Number(resaleAssumptions.nonFerrousRate) || 0);
  const machineryRev = Number(breakdown.machineryLotValueInr) || 0;
  const totalGrossRecovery = rerollRev + stainlessRev + meltingRev + nonFerrousRev + machineryRev;

  const evalPricePerLdt =
    simBaseMode === 'asking'
      ? Number(vessel.askingPricePerLdt) || 0
      : Number(offerForm.offerPricePerLdt) || Number(vessel.askingPricePerLdt) || 0;
  const shipPurchaseCost = Math.round(ldtNum * evalPricePerLdt);
  const yardOpsCost = Math.round(ldtNum * (Number(resaleAssumptions.opsCostPerLdt) || 0));
  const simBrokerageCost = Math.round((shipPurchaseCost * (Number(offerForm.brokerageRate) || 0)) / 100);
  const totalAllInCost = shipPurchaseCost + yardOpsCost + simBrokerageCost;
  const estNetProfit = totalGrossRecovery - totalAllInCost;
  const estProfitMarginPct = totalAllInCost > 0 ? ((estNetProfit / totalAllInCost) * 100).toFixed(1) : '0.0';

  return (
    <div className="page-shell">
      <div className="container">
        <Link to="/vessels" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>
          <ArrowLeft size={15} /> Back to Marketplace
        </Link>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))',
            gap: 24,
            alignItems: 'start',
          }}
        >
          {/* Left Vessel Dossier */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
          >
            <div className="glass-card" style={{ overflow: 'hidden' }}>
              <div style={{ position: 'relative' }}>
                {viewMode === '3d' ? (
                  <Ship3DScene
                    vesselType={vessel.vesselType}
                    height={280}
                    label={`${vessel.imoNumber} • 3D HULL INSPECTOR`}
                  />
                ) : (
                  <VesselIllustration
                    type={vessel.vesselType}
                    theme={vessel.imageTheme}
                    imageUrl={vessel.imageUrl}
                    height={280}
                    forceSvg={viewMode === 'svg'}
                  />
                )}

                <div
                  style={{
                    position: 'absolute',
                    bottom: 12,
                    right: 12,
                    display: 'flex',
                    gap: 6,
                    zIndex: 5,
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('3d')}
                    className={`btn btn-sm ${viewMode === '3d' ? 'btn-primary' : 'btn-ghost'}`}
                    style={
                      viewMode === '3d'
                        ? { padding: '5px 10px', fontSize: '0.74rem' }
                        : {
                            padding: '5px 10px',
                            fontSize: '0.74rem',
                            background: 'rgba(8, 10, 15, 0.84)',
                            borderColor: 'rgba(212, 175, 55, 0.36)',
                            color: '#f6e2a5',
                          }
                    }
                  >
                    3D Model
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('photo')}
                    className={`btn btn-sm ${viewMode === 'photo' ? 'btn-primary' : 'btn-ghost'}`}
                    style={
                      viewMode === 'photo'
                        ? { padding: '5px 10px', fontSize: '0.74rem' }
                        : {
                            padding: '5px 10px',
                            fontSize: '0.74rem',
                            background: 'rgba(8, 10, 15, 0.84)',
                            borderColor: 'rgba(212, 175, 55, 0.36)',
                            color: '#f6e2a5',
                          }
                    }
                  >
                    Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('svg')}
                    className={`btn btn-sm ${viewMode === 'svg' ? 'btn-primary' : 'btn-ghost'}`}
                    style={
                      viewMode === 'svg'
                        ? { padding: '5px 10px', fontSize: '0.74rem' }
                        : {
                            padding: '5px 10px',
                            fontSize: '0.74rem',
                            background: 'rgba(8, 10, 15, 0.84)',
                            borderColor: 'rgba(212, 175, 55, 0.36)',
                            color: '#f6e2a5',
                          }
                    }
                  >
                    Schematic
                  </button>
                </div>
              </div>

              <div style={{ padding: 24 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                  <span className={getStatusBadgeClass(vessel.status)}>{vessel.status}</span>
                  <span className="badge badge-copper">{vessel.condition}</span>
                  {vessel.greenPassport && (
                    <span className="badge badge-available">
                      <Leaf size={12} /> HKC IHM Green Passport
                    </span>
                  )}
                </div>

                <h1 style={{ fontSize: '1.9rem', marginBottom: 6 }}>{vessel.name}</h1>
                <div className="font-mono" style={{ color: 'var(--ocean-400)', fontSize: '0.88rem', marginBottom: 14 }}>
                  {vessel.imoNumber} • {vessel.vesselType} • Built {vessel.buildYear} ({vessel.flag})
                </div>

                <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', marginBottom: 20 }}>
                  {vessel.description || 'Verified demolition/recycling candidate available for Alang-Sosiya delivery.'}
                </p>

                <div className="grid-2" style={{ gap: 12 }}>
                  {[
                    ['Light Displacement (LDT)', `${formatNumber(vessel.ldt)} MT`],
                    ['Deadweight (DWT)', `${formatNumber(vessel.dwt)} MT`],
                    ['Dimensions (LOA × Beam)', `${vessel.lengthOverall}m × ${vessel.beam}m`],
                    ['Arrival Draft', `${vessel.draft} meters`],
                    ['Builder Yard', vessel.builder],
                    ['Current Anchorage', vessel.currentLocation],
                    ['Delivery Port', vessel.deliveryPort],
                    ['Views Logged', `${vessel.viewsCount || 1} Inspections`],
                  ].map(([label, val]) => (
                    <div key={label} className="surface-panel" style={{ padding: 12 }}>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>{label}</div>
                      <div style={{ fontWeight: 600, fontSize: '0.9rem', marginTop: 2 }}>{val}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Machinery & Metallurgy Breakdown */}
            <div className="glass-card" style={{ padding: 24 }}>
              <h3 style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Compass size={18} color="#d4af37" /> Technical &amp; Scrap Recovery Specs
              </h3>
              <div className="grid-2" style={{ gap: 12 }}>
                <div className="surface-panel" style={{ padding: 12 }}>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Main Engine</div>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{vessel.specifications?.mainEngine}</div>
                </div>
                <div className="surface-panel" style={{ padding: 12 }}>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Propeller Alloy</div>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{vessel.specifications?.propeller}</div>
                </div>
                <div className="surface-panel" style={{ padding: 12 }}>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Hull Steel Grade</div>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{vessel.specifications?.steelGrade}</div>
                </div>
                <div className="surface-panel" style={{ padding: 12 }}>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Auxiliary Generators</div>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{vessel.specifications?.generators}</div>
                </div>
              </div>

              <div
                style={{
                  marginTop: 16,
                  padding: 15,
                  borderRadius: 12,
                  background: vessel.isDossierUnlocked
                    ? 'rgba(16, 185, 129, 0.08)'
                    : 'rgba(212, 175, 55, 0.08)',
                  border: vessel.isDossierUnlocked
                    ? '1px solid rgba(16, 185, 129, 0.34)'
                    : '1px solid rgba(212, 175, 55, 0.34)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  fontSize: '0.84rem',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700 }}>
                    {vessel.isDossierUnlocked ? (
                      <>
                        <Unlock size={15} style={{ color: 'var(--emerald-500)' }} />
                        <span style={{ color: 'var(--emerald-500)' }}>
                          NCND Protected &amp; Dossier Unlocked
                        </span>
                      </>
                    ) : (
                      <>
                        <Lock size={15} style={{ color: 'var(--gold-400)' }} />
                        <span style={{ color: 'var(--gold-400)' }}>
                          Anti-Bypass Fee Shield (Identity &amp; Full IMO Masked)
                        </span>
                      </>
                    )}
                  </div>

                  {vessel.ncndReference && (
                    <span className="font-mono badge badge-available" style={{ fontSize: '0.7rem' }}>
                      {vessel.ncndReference}
                    </span>
                  )}
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div>
                    <span style={{ color: 'var(--text-muted)' }}>Seller / Owner: </span>
                    <strong>{vessel.owner?.companyName || vessel.owner?.name}</strong>
                    {vessel.isDossierUnlocked && vessel.owner?.email && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                        {vessel.owner.name} • {vessel.owner.email}
                      </div>
                    )}
                  </div>
                  {vessel.broker && (
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Appointed Broker: </span>
                      <strong>{vessel.broker.companyName}</strong>
                    </div>
                  )}
                </div>

                {!vessel.isDossierUnlocked && (
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      paddingTop: 8,
                      borderTop: '1px solid var(--border-subtle)',
                    }}
                  >
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', flex: '1 1 240px' }}>
                      To prevent direct offline circumvention, full IMO &amp; Owner contact remain sealed until you e-sign the 12-Month NCND &amp; 1.5% L/C Fee Protection clause.
                    </span>
                    <button
                      type="button"
                      onClick={handleUnlockDossier}
                      disabled={unlockingDossier}
                      className="btn btn-primary btn-sm"
                    >
                      <ShieldCheck size={14} />
                      {unlockingDossier
                        ? 'Signing NCND...'
                        : user
                        ? 'Sign 1-Click NCND & Reveal IMO'
                        : 'Sign In to Unlock Dossier'}
                    </button>
                  </div>
                )}
              </div>
            </div>
            {/* Material Composition & Buyer Profit Simulator */}
            {canBuy && (
              <div className="glass-card" style={{ padding: 24 }}>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    marginBottom: 14,
                  }}
                >
                  <h3 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Layers size={18} style={{ color: 'var(--gold-400)' }} /> Material Composition &amp; Profit Simulator
                  </h3>
                  <div style={{ display: 'inline-flex', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => setSimBaseMode('offer')}
                      className={`btn btn-sm ${simBaseMode === 'offer' ? 'btn-primary' : 'btn-ghost'}`}
                      style={{ fontSize: '0.74rem', padding: '5px 10px' }}
                    >
                      At Your Bid ({formatInr(offerForm.offerPricePerLdt || 0)})
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimBaseMode('asking')}
                      className={`btn btn-sm ${simBaseMode === 'asking' ? 'btn-primary' : 'btn-ghost'}`}
                      style={{ fontSize: '0.74rem', padding: '5px 10px' }}
                    >
                      At Asking ({formatInr(vessel.askingPricePerLdt || 0)})
                    </button>
                  </div>
                </div>

                {/* Proportional Bar */}
                <div
                  style={{
                    display: 'flex',
                    height: 10,
                    borderRadius: 999,
                    overflow: 'hidden',
                    background: 'rgba(148, 163, 184, 0.16)',
                    marginBottom: 14,
                  }}
                  title="Estimated LDT Material Split"
                >
                  <div style={{ width: `${breakdown.rerollablePlatesPct}%`, background: '#d4af37' }} title="Re-rollable Plates" />
                  <div style={{ width: `${breakdown.stainlessAlloyPct}%`, background: '#10b981' }} title="Stainless / Alloy" />
                  <div style={{ width: `${breakdown.meltingScrapPct}%`, background: '#64748b' }} title="Melting Scrap" />
                  <div style={{ width: `${breakdown.nonFerrousPct}%`, background: '#f59e0b' }} title="Non-Ferrous" />
                  <div style={{ width: `${breakdown.weightLossPct}%`, background: '#ef4444', opacity: 0.65 }} title="Rust/Waste Loss" />
                </div>

                {/* Composition & Resale Inputs */}
                <div className="table-wrap" style={{ marginBottom: 16 }}>
                  <table className="data-table" style={{ fontSize: '0.82rem' }}>
                    <thead>
                      <tr>
                        <th>Material / Recovery</th>
                        <th>Share</th>
                        <th>Est. Resale (₹/MT)</th>
                        <th style={{ textAlign: 'right' }}>Est. Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        {
                          label: 'Re-rollable Hull Plates',
                          color: '#d4af37',
                          pct: breakdown.rerollablePlatesPct,
                          mt: rerollMt,
                          key: 'rerollRate',
                          rev: rerollRev,
                        },
                        {
                          label: 'Stainless / Alloy Steel',
                          color: '#10b981',
                          pct: breakdown.stainlessAlloyPct,
                          mt: stainlessMt,
                          key: 'stainlessRate',
                          rev: stainlessRev,
                        },
                        {
                          label: 'Melting Steel Scrap',
                          color: '#64748b',
                          pct: breakdown.meltingScrapPct,
                          mt: meltingMt,
                          key: 'meltingRate',
                          rev: meltingRev,
                        },
                        {
                          label: 'Copper / Bronze / Brass',
                          color: '#f59e0b',
                          pct: breakdown.nonFerrousPct,
                          mt: nonFerrousMt,
                          key: 'nonFerrousRate',
                          rev: nonFerrousRev,
                        },
                      ].map((row) => (
                        <tr key={row.key}>
                          <td>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
                              <span style={{ width: 9, height: 9, borderRadius: 2, background: row.color }} />
                              {row.label}
                            </span>
                          </td>
                          <td className="font-mono">
                            {row.pct}% ({formatNumber(row.mt)} MT)
                          </td>
                          <td>
                            <input
                              type="number"
                              min="1000"
                              step="1000"
                              className="form-input font-mono"
                              style={{ padding: '5px 8px', width: 112, fontSize: '0.8rem' }}
                              value={resaleAssumptions[row.key]}
                              onChange={(e) =>
                                setResaleAssumptions((prev) => ({
                                  ...prev,
                                  [row.key]: e.target.value,
                                }))
                              }
                            />
                          </td>
                          <td className="font-mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                            {formatInrCompact(row.rev)}
                          </td>
                        </tr>
                      ))}
                      <tr>
                        <td style={{ fontWeight: 600 }}>Main Engine, Pumps &amp; Deck Gear</td>
                        <td style={{ color: 'var(--text-muted)' }}>Working Lot</td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>Fixed Est.</td>
                        <td className="font-mono" style={{ textAlign: 'right', fontWeight: 700 }}>
                          {formatInrCompact(machineryRev)}
                        </td>
                      </tr>
                      <tr>
                        <td style={{ color: 'var(--text-muted)' }}>Rust Scale, Sludge &amp; Disposal Loss</td>
                        <td className="font-mono" style={{ color: 'var(--rose-400)' }}>
                          {breakdown.weightLossPct}% ({formatNumber(lossMt)} MT)
                        </td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>Non-recoverable</td>
                        <td className="font-mono" style={{ textAlign: 'right', color: 'var(--text-muted)' }}>
                          ₹0
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Ops Cost Slider/Input + Live ROI Outcome */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                    gap: 12,
                    alignItems: 'center',
                  }}
                >
                  <div className="surface-panel" style={{ padding: 12 }}>
                    <label className="form-label" style={{ fontSize: '0.7rem' }}>
                      Cutting, Tax &amp; Plot Ops (₹/LDT)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="250"
                      className="form-input font-mono"
                      style={{ padding: '6px 10px', fontSize: '0.84rem', marginTop: 4 }}
                      value={resaleAssumptions.opsCostPerLdt}
                      onChange={(e) =>
                        setResaleAssumptions((prev) => ({ ...prev, opsCostPerLdt: e.target.value }))
                      }
                    />
                  </div>

                  <div className="surface-panel" style={{ padding: 12 }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>All-In Cost (Ship + Ops + Fee)</div>
                    <div className="font-mono" style={{ fontSize: '1.05rem', fontWeight: 700, marginTop: 4 }}>
                      {formatInrCompact(totalAllInCost)}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                      Recovery: {formatInrCompact(totalGrossRecovery)}
                    </div>
                  </div>

                  <div
                    className="surface-panel"
                    style={{
                      padding: 12,
                      borderColor: estNetProfit >= 0 ? 'rgba(16, 185, 129, 0.45)' : 'rgba(244, 63, 94, 0.45)',
                    }}
                  >
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <TrendingUp size={12} style={{ color: estNetProfit >= 0 ? 'var(--emerald-500)' : 'var(--rose-500)' }} />
                      Est. Yard Profit
                    </div>
                    <div
                      className="font-mono"
                      style={{
                        fontSize: '1.12rem',
                        fontWeight: 700,
                        marginTop: 4,
                        color: estNetProfit >= 0 ? 'var(--emerald-500)' : 'var(--rose-500)',
                      }}
                    >
                      {estNetProfit >= 0 ? '+' : ''}
                      {formatInrCompact(estNetProfit)}
                    </div>
                    <div className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                      Margin: {estProfitMarginPct}% ROI
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>

          {/* Right Offer / Rental Submission & Valuation Panel */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card"
            style={{ padding: 26, position: 'sticky', top: 92 }}
          >
            {canBuy && canRent && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 18 }}>
                <button
                  type="button"
                  onClick={() => setDealMode('buy')}
                  className={`btn btn-sm ${dealMode === 'buy' ? 'btn-primary' : 'btn-ghost'}`}
                >
                  <Anchor size={14} /> Buy Vessel
                </button>
                <button
                  type="button"
                  onClick={() => setDealMode('rent')}
                  className={`btn btn-sm ${dealMode === 'rent' ? 'btn-primary' : 'btn-ghost'}`}
                >
                  <CalendarClock size={14} /> Rent / Charter
                </button>
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                paddingBottom: 16,
                borderBottom: '1px solid var(--border-subtle)',
                marginBottom: 18,
              }}
            >
              {dealMode === 'rent' && canRent ? (
                <>
                  <div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Daily Charter Rate</div>
                    <div className="font-mono" style={{ fontSize: '1.45rem', fontWeight: 700, color: 'var(--gold-300)' }}>
                      {formatInr(dailyRateInr)}/Day
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Monthly Rate</div>
                    <div className="font-mono" style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                      {formatInrCompact(monthlyRateInr)}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ocean-400)' }}>
                      Deposit: {formatInrCompact(securityDepositInr)}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Owner Asking Rate</div>
                    <div className="font-mono" style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--gold-300)' }}>
                      {formatInr(vessel.askingPricePerLdt)}/LDT
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Total Asking</div>
                    <div className="font-mono" style={{ fontWeight: 700, fontSize: '1.05rem' }}>
                      {formatInr(vessel.totalAskingPrice)}
                    </div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--ocean-400)' }}>
                      ({formatInrCompact(vessel.totalAskingPrice)})
                    </div>
                  </div>
                </>
              )}
            </div>

            {isClosed ? (
              <div className="surface-panel" style={{ padding: 20, textAlign: 'center' }}>
                <CheckCircle2 size={32} color="#34d399" style={{ margin: '0 auto 10px' }} />
                <h3 style={{ marginBottom: 6 }}>Vessel is {vessel.status}</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 14 }}>
                  This vessel already has an accepted Memorandum of Agreement (MoA).
                </p>
                <Link to="/contracts" className="btn btn-ocean">
                  Inspect Contracts
                </Link>
              </div>
            ) : isOwnVessel ? (
              <div className="surface-panel" style={{ padding: 20, textAlign: 'center' }}>
                <UserCheck size={30} color="#d4af37" style={{ margin: '0 auto 10px' }} />
                <h3 style={{ marginBottom: 6 }}>Your Listed Vessel</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 14 }}>
                  Review incoming buyer bids or ship rental requests from your console.
                </p>
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <Link to="/negotiations" className="btn btn-primary btn-sm">
                    Negotiations
                  </Link>
                  <Link to="/rentals" className="btn btn-ocean btn-sm">
                    Rental Requests
                  </Link>
                </div>
              </div>
            ) : dealMode === 'rent' && canRent ? (
              <form onSubmit={handleRentalSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '1.3rem' }}>
                  <CalendarClock size={18} color="#d4af37" /> Request Ship Rental / Charter
                </h3>

                <div className="form-group">
                  <label className="form-label">Charter Type</label>
                  <select
                    className="form-select"
                    value={rentForm.charterType}
                    onChange={(e) => setRentForm({ ...rentForm, charterType: e.target.value })}
                  >
                    <option>Time Charter (With Crew)</option>
                    <option>Bareboat Charter</option>
                    <option>Tug & Towing Charter</option>
                    <option>Voyage Charter</option>
                  </select>
                </div>

                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Start Date *</label>
                    <input
                      type="date"
                      required
                      className="form-input font-mono"
                      value={rentForm.startDate}
                      onChange={(e) => setRentForm({ ...rentForm, startDate: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      Duration (Days, Min {vessel.rentalDetails?.minRentalDays || 1}) *
                    </label>
                    <input
                      type="number"
                      min={vessel.rentalDetails?.minRentalDays || 1}
                      required
                      className="form-input font-mono"
                      value={rentForm.durationDays}
                      onChange={(e) => setRentForm({ ...rentForm, durationDays: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Origin Port</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    value={rentForm.originPort}
                    onChange={(e) => setRentForm({ ...rentForm, originPort: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Destination / Operating Route *</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    placeholder="e.g. Alang Outer Roads -> Hazira / Mumbai"
                    value={rentForm.destinationRoute}
                    onChange={(e) => setRentForm({ ...rentForm, destinationRoute: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Cargo / Operational Purpose</label>
                  <input
                    type="text"
                    className="form-input"
                    value={rentForm.cargoOrPurpose}
                    onChange={(e) => setRentForm({ ...rentForm, cargoOrPurpose: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Charter Notes</label>
                  <textarea
                    rows="2"
                    className="form-textarea"
                    placeholder="Specify crew, fuel, towage, or port clearance details..."
                    value={rentForm.notes}
                    onChange={(e) => setRentForm({ ...rentForm, notes: e.target.value })}
                  />
                </div>

                <div
                  className="surface-panel"
                  style={{
                    padding: 14,
                    borderColor: 'rgba(212, 175, 55, 0.34)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    fontSize: '0.85rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Charter Rent ({rentForm.durationDays} days × {formatInr(dailyRateInr)})
                    </span>
                    <strong className="font-mono">{formatInr(liveRentTotal)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Refundable Security Deposit</span>
                    <span className="font-mono">{formatInr(securityDepositInr)}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 6, borderTop: '1px solid var(--border-subtle)' }}>
                    <span style={{ fontWeight: 700, color: 'var(--gold-400)' }}>Total Charter Commitment</span>
                    <strong className="font-mono" style={{ color: 'var(--gold-400)' }}>
                      {formatInr(liveRentGrandTotal)}
                    </strong>
                  </div>
                </div>

                <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                  <Send size={17} />
                  {submitting ? 'Sending Rental Request...' : 'Submit Rental Request'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleOfferSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <h3 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '1.3rem' }}>
                  <Anchor size={18} color="#d4af37" /> Submit Purchase Offer
                </h3>

                <div className="grid-2" style={{ gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Offer Price (₹ / LDT)</label>
                    <input
                      type="number"
                      min="1000"
                      required
                      className="form-input font-mono"
                      value={offerForm.offerPricePerLdt}
                      onChange={(e) => setOfferForm({ ...offerForm, offerPricePerLdt: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Brokerage Fee (%)</label>
                    <input
                      type="number"
                      step="0.25"
                      min="0"
                      max="10"
                      required
                      className="form-input font-mono"
                      value={offerForm.brokerageRate}
                      onChange={(e) => setOfferForm({ ...offerForm, brokerageRate: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Delivery Alang-Sosiya Plot</label>
                  <input
                    type="text"
                    required
                    className="form-input"
                    placeholder="e.g. Plot No. V-7, Sosiya"
                    value={offerForm.alangPlotNumber}
                    onChange={(e) => setOfferForm({ ...offerForm, alangPlotNumber: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Payment Terms</label>
                  <select
                    className="form-select"
                    value={offerForm.paymentTerms}
                    onChange={(e) => setOfferForm({ ...offerForm, paymentTerms: e.target.value })}
                  >
                    <option>100% Irrevocable L/C at Sight</option>
                    <option>10% Escrow + 90% L/C on Arrival</option>
                    <option>30% Deposit + 70% on Beaching</option>
                    <option>Cash Against Documents (CAD)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Proposed Beaching Tide Window</label>
                  <input
                    type="text"
                    className="form-input"
                    value={offerForm.proposedBeachingTide}
                    onChange={(e) => setOfferForm({ ...offerForm, proposedBeachingTide: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Offer Remarks / Inspection Notes</label>
                  <textarea
                    rows="2"
                    className="form-textarea"
                    placeholder="Confirm L/C bank, gas-free requirements, or mooring delivery..."
                    value={offerForm.message}
                    onChange={(e) => setOfferForm({ ...offerForm, message: e.target.value })}
                  />
                </div>

                {/* Live Calculated Deal Breakdown */}
                <div
                  className="surface-panel"
                  style={{
                    padding: 14,
                    borderColor: 'rgba(212, 175, 55, 0.34)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    fontSize: '0.85rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Calculator size={14} color="#d4af37" /> Gross Offer ({formatNumber(vessel.ldt)} LDT)
                    </span>
                    <strong className="font-mono">{formatInr(liveOfferTotal)}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>Compact Valuation</span>
                    <span className="font-mono" style={{ color: 'var(--ocean-400)' }}>
                      {formatInrCompact(liveOfferTotal)}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Brokerage ({offerForm.brokerageRate}%)
                    </span>
                    <span className="font-mono" style={{ color: 'var(--emerald-500)' }}>
                      {formatInr(liveBrokerage)}
                    </span>
                  </div>
                </div>

                <label
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 9,
                    fontSize: '0.78rem',
                    color: 'var(--text-secondary)',
                    cursor: 'pointer',
                    padding: '8px 10px',
                    borderRadius: 10,
                    background: 'rgba(212, 175, 55, 0.06)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={ncndAccepted}
                    onChange={(e) => setNcndAccepted(e.target.checked)}
                    style={{ marginTop: 3, accentColor: '#d4af37' }}
                  />
                  <span>
                    I bind to the <strong>12-Month NCND Fee Protection &amp; Irrevocable Bank L/C Split Clause</strong> guaranteeing AlangShip Connect&apos;s{' '}
                    <strong>{offerForm.brokerageRate}%</strong> brokerage on completion.
                  </span>
                </label>

                <button
                  type="submit"
                  className="btn btn-primary btn-lg"
                  disabled={submitting || !ncndAccepted}
                >
                  <Send size={17} />
                  {submitting ? 'Submitting Offer...' : 'Submit Purchase Offer'}
                </button>
              </form>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default VesselDetailPage;
