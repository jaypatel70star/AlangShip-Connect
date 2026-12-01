import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Anchor, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const RegisterPage = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'buyer',
    companyName: '',
    phone: '',
    location: 'Alang-Sosiya, Bhavnagar, Gujarat',
    plotNumber: '',
    licenseNumber: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await register(form);
      showToast(`Account created! Welcome, ${user.name}.`, 'success');
      navigate('/dashboard');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-shell">
      <div className="container" style={{ maxWidth: 560 }}>
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card"
          style={{ padding: 32 }}
        >
          <div style={{ textAlign: 'center', marginBottom: 22 }}>
            <span className="brand-mark" style={{ margin: '0 auto 12px', width: 46, height: 46 }}>
              <Anchor size={22} />
            </span>
            <h1 style={{ fontSize: '1.65rem', marginBottom: 6 }}>Register Maritime Account</h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              Join as an Alang Recycling Yard Buyer, Ship Owner, or Maritime Broker.
            </p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input
                  required
                  className="form-input"
                  placeholder="e.g. Rajesh Patel"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Account Role *</label>
                <select
                  className="form-select"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  <option value="buyer">Alang Recycling Yard (Buyer)</option>
                  <option value="owner">Ship Owner (Seller)</option>
                  <option value="broker">Ship Broker</option>
                </select>
              </div>
            </div>

            <div className="grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Company / Yard Name *</label>
                <input
                  required
                  className="form-input"
                  placeholder="e.g. Shreeji Ship Recycling"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input
                  className="form-input"
                  placeholder="+91 98252 00000"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </div>

            <div className="grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Email Address *</label>
                <input
                  type="email"
                  required
                  className="form-input"
                  placeholder="name@company.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Password (min 6 chars) *</label>
                <input
                  type="password"
                  minLength="6"
                  required
                  className="form-input"
                  placeholder="Create password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>
            </div>

            <div className="grid-2" style={{ gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Alang Plot No. (if Yard Buyer)</label>
                <input
                  className="form-input"
                  placeholder="e.g. Plot No. V-7, Sosiya"
                  value={form.plotNumber}
                  onChange={(e) => setForm({ ...form, plotNumber: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">GMB / Broker License No.</label>
                <input
                  className="form-input"
                  placeholder="e.g. GMB-HKC-2026-07"
                  value={form.licenseNumber}
                  onChange={(e) => setForm({ ...form, licenseNumber: e.target.value })}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting} style={{ marginTop: 6 }}>
              {submitting ? 'Creating Account...' : 'Create Account'} <ArrowRight size={17} />
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: 18, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Already registered?{' '}
            <Link to="/login" style={{ color: 'var(--ocean-400)', fontWeight: 600 }}>
              Sign In
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default RegisterPage;
