import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarClock, Filter, PlusCircle, Search, Ship } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import VesselCard from '../components/VesselCard';

const CHARTER_TYPES = [
  'All',
  'Time Charter (With Crew)',
  'Bareboat Charter',
  'Tug & Towing Charter',
  'Voyage Charter',
];

const RentShipsPage = () => {
  const { user } = useAuth();
  const [vessels, setVessels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [charterType, setCharterType] = useState('All');
  const [vesselType, setVesselType] = useState('All');
  const [sort, setSort] = useState('rent_asc');

  useEffect(() => {
    const fetchRentals = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        params.append('listingCategory', 'For Rent');
        if (search.trim()) params.append('search', search.trim());
        if (charterType !== 'All') params.append('charterType', charterType);
        if (vesselType !== 'All') params.append('vesselType', vesselType);
        if (sort) params.append('sort', sort);

        const data = await apiRequest(`/vessels?${params.toString()}`);
        setVessels(data);
      } catch {
        setVessels([]);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchRentals, 180);
    return () => clearTimeout(timer);
  }, [search, charterType, vesselType, sort]);

  return (
    <div className="page-shell">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="eyebrow">
              <CalendarClock size={15} /> Maritime Charter &amp; Rental Desk
            </div>
            <h1 style={{ fontSize: 'clamp(1.8rem, 3vw, 2.6rem)' }}>Ships Available for Rent &amp; Charter</h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              Browse tugs, offshore supply vessels, coastal cargo carriers, and tankers available on daily or monthly charter in ₹ INR.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link to="/rentals" className="btn btn-ocean">
              <CalendarClock size={16} /> My Rental Bookings
            </Link>
            {user && ['owner', 'broker', 'admin'].includes(user.role) && (
              <Link to="/list-vessel" className="btn btn-primary">
                <PlusCircle size={16} /> List Ship for Rent
              </Link>
            )}
          </div>
        </div>

        {/* Charter Filters */}
        <motion.div
          className="glass-card"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ padding: 20, marginBottom: 26 }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 14,
              marginBottom: 16,
            }}
          >
            <div className="form-group">
              <label className="form-label" htmlFor="rent-search">
                Search Vessel / IMO / Port
              </label>
              <div style={{ position: 'relative' }}>
                <Search
                  size={16}
                  color="#847f73"
                  style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
                />
                <input
                  id="rent-search"
                  className="form-input"
                  style={{ paddingLeft: 36 }}
                  placeholder="e.g. Tug, Pipavav, OSV..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="rent-class">
                Vessel Class
              </label>
              <select
                id="rent-class"
                className="form-select"
                value={vesselType}
                onChange={(e) => setVesselType(e.target.value)}
              >
                <option value="All">All Vessel Classes</option>
                <option>Offshore Supply</option>
                <option>General Cargo</option>
                <option>Oil Tanker</option>
                <option>Bulk Carrier</option>
                <option>Container Ship</option>
                <option>Ro-Ro / Car Carrier</option>
                <option>LPG / LNG Carrier</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="rent-sort">
                Sort Charter Rate
              </label>
              <select
                id="rent-sort"
                className="form-select"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="rent_asc">Lowest ₹/Day Rate</option>
                <option value="rent_desc">Highest ₹/Day Rate</option>
                <option value="ldt_desc">Highest Tonnage (LDT)</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5, marginRight: 6 }}>
              <Filter size={13} /> Charter Type:
            </span>
            {CHARTER_TYPES.map((ct) => (
              <button
                key={ct}
                type="button"
                onClick={() => setCharterType(ct)}
                className={`btn btn-sm ${charterType === ct ? 'btn-primary' : 'btn-ghost'}`}
              >
                {ct}
              </button>
            ))}
          </div>
        </motion.div>

        {loading ? (
          <div className="grid-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="glass-card"
                style={{ height: 390, opacity: 0.45, display: 'grid', placeItems: 'center' }}
              >
                Loading charter fleet...
              </div>
            ))}
          </div>
        ) : vessels.length === 0 ? (
          <div className="glass-card" style={{ padding: 48, textAlign: 'center' }}>
            <Ship size={40} color="#d4af37" style={{ margin: '0 auto 12px' }} />
            <h3 style={{ marginBottom: 8 }}>No rental vessels match your filters</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 18 }}>
              Try clearing your search or selecting All Charter Types.
            </p>
            <button
              type="button"
              className="btn btn-ocean"
              onClick={() => {
                setSearch('');
                setCharterType('All');
                setVesselType('All');
              }}
            >
              Reset Charter Filters
            </button>
          </div>
        ) : (
          <div className="grid-3">
            {vessels.map((vessel, i) => (
              <VesselCard key={vessel._id} vessel={vessel} index={i} preferRentView />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RentShipsPage;
