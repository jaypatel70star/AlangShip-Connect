import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Filter, LayoutGrid, Leaf, PlusCircle, RotateCcw, Search, Ship, Table2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import VesselCard from '../components/VesselCard';
import { formatInr, formatInrCompact, formatNumber, getStatusBadgeClass } from '../utils/formatters';

const VESSEL_TYPES = [
  'All',
  'Bulk Carrier',
  'Oil Tanker',
  'Container Ship',
  'General Cargo',
  'Ro-Ro / Car Carrier',
  'LPG / LNG Carrier',
  'Offshore Supply',
];

const VesselsPage = () => {
  const { user } = useAuth();
  const [vessels, setVessels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [listingCategory, setListingCategory] = useState('All');
  const [vesselType, setVesselType] = useState('All');
  const [status, setStatus] = useState('All');
  const [greenOnly, setGreenOnly] = useState(false);
  const [sort, setSort] = useState('newest');
  const [viewMode, setViewMode] = useState('grid');

  const hasActiveFilters =
    search.trim() !== '' ||
    listingCategory !== 'All' ||
    vesselType !== 'All' ||
    status !== 'All' ||
    greenOnly;

  const resetFilters = () => {
    setSearch('');
    setListingCategory('All');
    setVesselType('All');
    setStatus('All');
    setGreenOnly(false);
    setSort('newest');
  };

  useEffect(() => {
    const fetchVessels = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.append('search', search.trim());
        if (listingCategory !== 'All') params.append('listingCategory', listingCategory);
        if (vesselType !== 'All') params.append('vesselType', vesselType);
        if (status !== 'All') params.append('status', status);
        if (greenOnly) params.append('greenOnly', 'true');
        if (sort) params.append('sort', sort);

        const data = await apiRequest(`/vessels?${params.toString()}`);
        setVessels(data);
      } catch {
        setVessels([]);
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchVessels, 180);
    return () => clearTimeout(timer);
  }, [search, listingCategory, vesselType, status, greenOnly, sort]);

  return (
    <div className="page-shell">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="eyebrow">
              <Ship size={15} /> Alang Maritime Marketplace
            </div>
            <h1 style={{ fontSize: 'clamp(1.8rem, 3vw, 2.5rem)' }}>Available Vessels for Recycling</h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              Explore verified ships anchored near Bhavnagar or en route to Alang-Sosiya plots.
            </p>
          </div>

          {user && ['owner', 'broker', 'admin'].includes(user.role) && (
            <Link to="/list-vessel" className="btn btn-primary">
              <PlusCircle size={17} /> List New Vessel
            </Link>
          )}
        </div>

        {/* Filter & Search Bar */}
        <motion.div
          className="glass-card"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ padding: 20, marginBottom: 26 }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: 14,
              marginBottom: 16,
            }}
          >
            <div className="form-group">
              <label className="form-label" htmlFor="vessel-search">
                Search Vessel / IMO / Anchorage
              </label>
              <div style={{ position: 'relative' }}>
                <Search
                  size={16}
                  style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}
                />
                <input
                  id="vessel-search"
                  className="form-input"
                  style={{ paddingLeft: 36 }}
                  placeholder="e.g. Arabian, IMO 9184521..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="status-filter">
                Deal Status
              </label>
              <select
                id="status-filter"
                className="form-select"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="Available">Available</option>
                <option value="Under Negotiation">Under Negotiation</option>
                <option value="Contracted">Contracted</option>
                <option value="Beached">Beached</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="sort-select">
                Sort Tonnage & Price
              </label>
              <select
                id="sort-select"
                className="form-select"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="newest">Newest Listed</option>
                <option value="ldt_desc">Highest LDT First</option>
                <option value="ldt_asc">Lowest LDT First</option>
                <option value="price_asc">Lowest ₹/LDT</option>
                <option value="price_desc">Highest ₹/LDT</option>
                <option value="rent_asc">Lowest ₹/Day Rent</option>
                <option value="rent_desc">Highest ₹/Day Rent</option>
              </select>
            </div>

            <div className="form-group" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                onClick={() => setGreenOnly((prev) => !prev)}
                className={`btn ${greenOnly ? 'btn-success' : 'btn-ghost'}`}
                style={{ height: 42 }}
              >
                <Leaf size={16} />
                {greenOnly ? 'HKC Green Only: ON' : 'Filter HKC Green'}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', marginBottom: 12 }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginRight: 6 }}>
              Deal Type:
            </span>
            {['All', 'For Sale', 'For Rent'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setListingCategory(cat)}
                className={`btn btn-sm ${listingCategory === cat ? 'btn-primary' : 'btn-ghost'}`}
              >
                {cat === 'All' ? 'All (Buy & Rent)' : cat}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5, marginRight: 6 }}>
              <Filter size={13} /> Class:
            </span>
            {VESSEL_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setVesselType(type)}
                className={`btn btn-sm ${vesselType === type ? 'btn-primary' : 'btn-ghost'}`}
              >
                {type}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Results Bar + Grid/Table Switcher */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            marginBottom: 18,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span className="font-mono" style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
              {loading ? 'Scanning fleet...' : `${vessels.length} ${vessels.length === 1 ? 'vessel' : 'vessels'} matched`}
            </span>
            {hasActiveFilters && (
              <button type="button" onClick={resetFilters} className="btn btn-ghost btn-sm">
                <RotateCcw size={13} /> Reset Filters
              </button>
            )}
          </div>

          <div style={{ display: 'inline-flex', gap: 6 }}>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`btn btn-sm ${viewMode === 'grid' ? 'btn-primary' : 'btn-ghost'}`}
            >
              <LayoutGrid size={14} /> Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`btn btn-sm ${viewMode === 'table' ? 'btn-primary' : 'btn-ghost'}`}
            >
              <Table2 size={14} /> Compare Table
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="skeleton-card">
                <div className="skeleton-media" />
                <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="skeleton-line" style={{ height: 22, width: '68%' }} />
                  <div className="skeleton-line" style={{ height: 14, width: '48%' }} />
                  <div className="skeleton-line" style={{ height: 14, width: '82%' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 10 }}>
                    <div className="skeleton-line" style={{ height: 26, width: '38%' }} />
                    <div className="skeleton-line" style={{ height: 30, width: '28%', borderRadius: 999 }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : vessels.length === 0 ? (
          <div className="glass-card" style={{ padding: 48, textAlign: 'center' }}>
            <Ship size={40} style={{ margin: '0 auto 12px', color: 'var(--gold-400)' }} />
            <h3 style={{ marginBottom: 8 }}>No vessels match your current filters</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 18 }}>
              Try clearing your search query or switching back to All vessel classes.
            </p>
            <button type="button" className="btn btn-ocean" onClick={resetFilters}>
              Reset Filters
            </button>
          </div>
        ) : viewMode === 'table' ? (
          <div className="glass-card table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Vessel / IMO</th>
                  <th>Class &amp; Built</th>
                  <th>LDT</th>
                  <th>Category</th>
                  <th>Rate (₹)</th>
                  <th>HKC</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {vessels.map((vessel) => {
                  const isRentOnly = vessel.listingCategory === 'For Rent';
                  const preferRent = listingCategory === 'For Rent' || isRentOnly;
                  const totalValue = vessel.totalAskingPrice || vessel.ldt * vessel.askingPricePerLdt;
                  return (
                    <tr key={vessel._id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{vessel.name}</div>
                        <div className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {vessel.imoNumber} • {vessel.currentLocation}
                        </div>
                      </td>
                      <td>
                        <div>{vessel.vesselType}</div>
                        <div className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Built {vessel.buildYear}
                        </div>
                      </td>
                      <td className="font-mono" style={{ fontWeight: 600 }}>
                        {formatNumber(vessel.ldt)} MT
                      </td>
                      <td>
                        <span className="badge badge-copper">{vessel.listingCategory || 'For Sale'}</span>
                      </td>
                      <td>
                        <div className="font-mono" style={{ fontWeight: 700, color: 'var(--gold-400)' }}>
                          {preferRent
                            ? `${formatInr(vessel.rentalDetails?.dailyRateInr || 0)}/Day`
                            : `${formatInr(vessel.askingPricePerLdt)}/LDT`}
                        </div>
                        <div className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                          {preferRent
                            ? `Min ${vessel.rentalDetails?.minRentalDays || 15}d`
                            : formatInrCompact(totalValue)}
                        </div>
                      </td>
                      <td>
                        {vessel.greenPassport ? (
                          <span className="badge badge-available">HKC</span>
                        ) : (
                          <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Standard</span>
                        )}
                      </td>
                      <td>
                        <span className={getStatusBadgeClass(vessel.status)}>{vessel.status}</span>
                      </td>
                      <td>
                        <Link
                          to={`/vessels/${vessel._id}${preferRent ? '?mode=rent' : ''}`}
                          className="btn btn-ocean btn-sm"
                        >
                          {preferRent ? 'Rent' : 'Inspect'} <ArrowUpRight size={13} />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid-3">
            {vessels.map((vessel, i) => (
              <VesselCard
                key={vessel._id}
                vessel={vessel}
                index={i}
                preferRentView={listingCategory === 'For Rent'}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default VesselsPage;
