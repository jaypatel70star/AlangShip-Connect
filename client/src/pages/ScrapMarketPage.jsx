import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Cog, PackageCheck, PlusCircle, Search, Send, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatInr, getStatusBadgeClass } from '../utils/formatters';

const CATEGORIES = [
  'All',
  'Re-rollable Steel Plates',
  'Main Engine & Machinery',
  'Propeller & Shaft',
  'Generators & Electrical',
  'Anchors & Chains',
  'Valves & Piping',
];

const ScrapMarketPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const [inquireItem, setInquireItem] = useState(null);
  const [inquiryForm, setInquiryForm] = useState({ offerPriceInr: '', message: '' });

  const [createOpen, setCreateOpen] = useState(false);
  const [newForm, setNewForm] = useState({
    title: '',
    category: 'Re-rollable Steel Plates',
    sourceVesselName: '',
    alangPlotNumber: 'Plot No. 84, Alang',
    quantityLabel: '500 MT Lot',
    weightMt: 500,
    priceInr: 48000,
    unitLabel: 'Per MT',
    conditionGrade: 'Grade-A Tested',
    description: '',
  });

  useEffect(() => {
    const params = new URLSearchParams();
    if (category !== 'All') params.append('category', category);
    if (search.trim()) params.append('search', search.trim());

    setLoading(true);
    apiRequest(`/scrap?${params.toString()}`)
      .then((data) => setItems(data))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [category, search]);

  const handleInquire = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast('Please sign in to send a purchase inquiry to the Alang yard.', 'info');
      return;
    }
    try {
      const updated = await apiRequest(`/scrap/${inquireItem._id}/inquire`, {
        method: 'POST',
        body: JSON.stringify(inquiryForm),
      });
      setItems((prev) => prev.map((it) => (it._id === updated._id ? updated : it)));
      setInquireItem(null);
      showToast('Purchase inquiry sent to Alang yard!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const created = await apiRequest('/scrap', {
        method: 'POST',
        body: JSON.stringify({
          ...newForm,
          weightMt: Number(newForm.weightMt),
          priceInr: Number(newForm.priceInr),
        }),
      });
      setItems((prev) => [created, ...prev]);
      setCreateOpen(false);
      showToast('Recovered equipment/steel lot listed!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="page-shell">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="eyebrow">
              <Cog size={15} /> Alang Circular Economy Marketplace
            </div>
            <h1 style={{ fontSize: 'clamp(1.8rem, 3vw, 2.5rem)' }}>
              Recovered Marine Equipment &amp; Scrap Steel
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              Source tested ship engines, bronze propellers, generators, and re-rollable steel directly from Alang-Sosiya plots.
            </p>
          </div>

          {user && (
            <button type="button" onClick={() => setCreateOpen(true)} className="btn btn-primary">
              <PlusCircle size={16} /> List Recovered Lot
            </button>
          )}
        </div>

        {/* Search & Categories */}
        <div className="glass-card" style={{ padding: 20, marginBottom: 24 }}>
          <div style={{ position: 'relative', maxWidth: 420, marginBottom: 14 }}>
            <Search
              size={16}
              color="#847f73"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              className="form-input"
              style={{ paddingLeft: 36 }}
              placeholder="Search steel plates, MAN B&W, propeller, Plot..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`btn btn-sm ${category === cat ? 'btn-primary' : 'btn-ghost'}`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="glass-card" style={{ padding: 40, textAlign: 'center' }}>
            Loading recovered Alang inventory...
          </div>
        ) : (
          <div className="grid-3">
            {items.map((item, idx) => (
              <motion.article
                key={item._id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                className="glass-card hover-lift"
                style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <span className="badge badge-copper">{item.category}</span>
                  <span className={getStatusBadgeClass(item.status)}>{item.status}</span>
                </div>

                <h3 style={{ fontSize: '1.22rem', lineHeight: 1.2 }}>{item.title}</h3>

                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                  Ex-Vessel: <strong>{item.sourceVesselName}</strong> • {item.alangPlotNumber}
                </div>

                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
                  {item.description}
                </p>

                <div className="surface-panel" style={{ padding: 12, display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
                  <span>Qty: <strong>{item.quantityLabel}</strong></span>
                  <span style={{ color: '#34d399' }}>{item.conditionGrade}</span>
                </div>

                <div
                  style={{
                    marginTop: 'auto',
                    paddingTop: 12,
                    borderTop: '1px solid var(--border-subtle)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div>
                    <div className="font-mono" style={{ fontWeight: 700, fontSize: '1.08rem', color: 'var(--gold-400)' }}>
                      {formatInr(item.priceInr)}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{item.unitLabel}</div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setInquireItem(item);
                      setInquiryForm({ offerPriceInr: String(item.priceInr), message: '' });
                    }}
                    className="btn btn-ocean btn-sm"
                  >
                    <PackageCheck size={14} /> Inquire / Bid
                  </button>
                </div>
              </motion.article>
            ))}
          </div>
        )}

        {/* Inquiry Modal */}
        <AnimatePresence>
          {inquireItem && (
            <motion.div
              className="modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setInquireItem(null)}
            >
              <motion.div
                className="modal-panel"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                onClick={(e) => e.stopPropagation()}
                style={{ maxWidth: 480 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <h2 style={{ fontSize: '1.25rem' }}>Send Purchase Inquiry</h2>
                  <button type="button" onClick={() => setInquireItem(null)} className="btn btn-ghost btn-sm">
                    <X size={16} />
                  </button>
                </div>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: 14 }}>
                  {inquireItem.title} ({inquireItem.alangPlotNumber})
                </p>
                <form onSubmit={handleInquire} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Your Offer Price (₹ {inquireItem.unitLabel})</label>
                    <input
                      type="number"
                      required
                      className="form-input font-mono"
                      value={inquiryForm.offerPriceInr}
                      onChange={(e) => setInquiryForm({ ...inquiryForm, offerPriceInr: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Message / Transport Note</label>
                    <textarea
                      rows="3"
                      className="form-textarea"
                      placeholder="Specify rolling mill / industrial buyer dispatch requirements..."
                      value={inquiryForm.message}
                      onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary">
                    <Send size={15} /> Submit Buyer Inquiry
                  </button>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Create Lot Modal */}
        <AnimatePresence>
          {createOpen && (
            <motion.div
              className="modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setCreateOpen(false)}
            >
              <motion.div
                className="modal-panel"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                onClick={(e) => e.stopPropagation()}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <h2 style={{ fontSize: '1.3rem' }}>List Recovered Steel / Marine Machinery</h2>
                  <button type="button" onClick={() => setCreateOpen(false)} className="btn btn-ghost btn-sm">
                    <X size={16} />
                  </button>
                </div>
                <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Item / Lot Title *</label>
                    <input
                      required
                      className="form-input"
                      value={newForm.title}
                      onChange={(e) => setNewForm({ ...newForm, title: e.target.value })}
                    />
                  </div>
                  <div className="grid-2" style={{ gap: 12 }}>
                    <div className="form-group">
                      <label className="form-label">Category</label>
                      <select
                        className="form-select"
                        value={newForm.category}
                        onChange={(e) => setNewForm({ ...newForm, category: e.target.value })}
                      >
                        {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Source Vessel Name</label>
                      <input
                        className="form-input"
                        value={newForm.sourceVesselName}
                        onChange={(e) => setNewForm({ ...newForm, sourceVesselName: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="grid-3" style={{ gap: 12 }}>
                    <div className="form-group">
                      <label className="form-label">Quantity Label *</label>
                      <input
                        required
                        className="form-input"
                        value={newForm.quantityLabel}
                        onChange={(e) => setNewForm({ ...newForm, quantityLabel: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Price (₹ INR) *</label>
                      <input
                        type="number"
                        required
                        className="form-input font-mono"
                        value={newForm.priceInr}
                        onChange={(e) => setNewForm({ ...newForm, priceInr: e.target.value })}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Unit</label>
                      <select
                        className="form-select"
                        value={newForm.unitLabel}
                        onChange={(e) => setNewForm({ ...newForm, unitLabel: e.target.value })}
                      >
                        <option>Per MT</option>
                        <option>Per Unit</option>
                        <option>Lot Price</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      rows="2"
                      className="form-textarea"
                      value={newForm.description}
                      onChange={(e) => setNewForm({ ...newForm, description: e.target.value })}
                    />
                  </div>
                  <button type="submit" className="btn btn-primary">
                    Publish Lot to Marketplace
                  </button>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default ScrapMarketPage;
