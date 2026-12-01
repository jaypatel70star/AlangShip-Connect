import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Anchor,
  CalendarClock,
  ChevronDown,
  Cog,
  Compass,
  FileSignature,
  LayoutDashboard,
  Leaf,
  LogOut,
  MapPin,
  Menu,
  MessageSquareMore,
  Moon,
  PlusCircle,
  ShieldCheck,
  Ship,
  Sun,
  Wallet,
  Waves,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [hubOpen, setHubOpen] = useState(false);
  const hubRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        setHubOpen(false);
      }
    };
    const onDocClick = (e) => {
      if (hubRef.current && !hubRef.current.contains(e.target)) {
        setHubOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onDocClick);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onDocClick);
    };
  }, []);

  useEffect(() => {
    setHubOpen(false);
  }, [location.pathname]);

  const navItems = [
    { to: '/vessels', label: 'Fleet', icon: Ship },
    { to: '/rent-ships', label: 'Rent Ships', icon: CalendarClock },
    { to: '/negotiations', label: 'Negotiations', icon: MessageSquareMore },
    { to: '/contracts', label: 'Contracts', icon: FileSignature },
    { to: '/transactions', label: 'Brokerage', icon: Wallet },
  ];

  const hubItems = [
    { to: '/tide-scheduler', label: 'Tide & Beaching Slots', icon: Waves },
    { to: '/alang-plots', label: 'Alang-Sosiya Plot Map', icon: MapPin },
    { to: '/compliance', label: 'IHM Compliance Vault', icon: Leaf },
    { to: '/scrap-market', label: 'Scrap & Equipment Market', icon: Cog },
    ...(user ? [{ to: '/rentals', label: 'Rental Bookings', icon: CalendarClock }] : []),
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin Control Panel', icon: ShieldCheck }] : []),
  ];

  const isHubActive = hubItems.some((item) => location.pathname.startsWith(item.to));

  const handleLogout = () => {
    logout();
    setDrawerOpen(false);
    navigate('/');
  };

  return (
    <>
      <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
        <div className="navbar-inner">
          <Link to="/" className="brand-logo">
            <span className="brand-mark">
              <Anchor size={17} />
            </span>
            <span>
              AlangShip Connect
              <span className="brand-sub">Alang • Gujarat</span>
            </span>
          </Link>

          <nav className="nav-links" aria-label="Main Navigation">
            {navItems.map((item) => {
              const isActive = location.pathname.startsWith(item.to);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={`nav-link ${isActive ? 'nav-link--active' : ''}`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="activeNavPill"
                      className="nav-active-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                    />
                  )}
                  {item.label}
                </NavLink>
              );
            })}

            {/* Alang Hub Dropdown */}
            <div ref={hubRef} style={{ position: 'relative' }}>
              <button
                type="button"
                onClick={() => setHubOpen((p) => !p)}
                className={`nav-link ${isHubActive ? 'nav-link--active' : ''}`}
                style={{
                  background: 'transparent',
                  border: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                {isHubActive && (
                  <motion.span
                    layoutId="activeNavPill"
                    className="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  />
                )}
                Alang Hub <ChevronDown size={14} />
              </button>

              <AnimatePresence>
                {hubOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={{ duration: 0.18 }}
                    className="nav-dropdown"
                  >
                    {hubItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          className={({ isActive }) =>
                            `nav-dropdown-item ${isActive ? 'is-active' : ''}`
                          }
                        >
                          <Icon size={15} color="#d4af37" />
                          <span>{item.label}</span>
                        </NavLink>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              onClick={toggleTheme}
              className="btn btn-ghost btn-sm theme-toggle-btn"
              aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={theme === 'dark' ? 'Switch to Champagne Light Mode' : 'Switch to Obsidian Dark Mode'}
            >
              <motion.span
                key={theme}
                initial={{ rotate: -65, opacity: 0, scale: 0.7 }}
                animate={{ rotate: 0, opacity: 1, scale: 1 }}
                transition={{ duration: 0.25 }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                {theme === 'dark' ? <Sun size={15} color="#f3d98b" /> : <Moon size={15} color="#9a7418" />}
                <span className="hide-sm">{theme === 'dark' ? 'Light' : 'Dark'}</span>
              </motion.span>
            </button>

            {user && ['owner', 'broker', 'admin'].includes(user.role) && (
              <Link to="/list-vessel" className="btn btn-ocean btn-sm hide-sm">
                <PlusCircle size={15} />
                List Ship
              </Link>
            )}

            {user ? (
              <div className="hide-sm" style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <Link
                  to={user.role === 'admin' ? '/admin' : '/dashboard'}
                  className="badge badge-copper"
                  style={{ padding: '6px 11px', textTransform: 'capitalize' }}
                >
                  <Compass size={13} />
                  {user.name.split(' ')[0]} • {user.role}
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-ghost btn-sm"
                  title="Sign out"
                >
                  <LogOut size={15} />
                </button>
              </div>
            ) : (
              <div className="hide-sm" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Link to="/login" className="btn btn-ghost btn-sm">
                  Sign In
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Private Access
                </Link>
              </div>
            )}

            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              className="drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
            />
            <motion.aside
              className="drawer-panel"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 32 }}
              aria-label="Mobile Navigation Drawer"
              style={{ overflowY: 'auto' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="font-display" style={{ fontWeight: 700, fontSize: '1.25rem', color: '#f3d98b' }}>
                  AlangShip Atelier
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close menu"
                >
                  <X size={18} />
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
                {[...navItems, ...hubItems, ...(user ? [{ to: '/dashboard', label: 'Console', icon: LayoutDashboard }] : [])].map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setDrawerOpen(false)}
                      className={({ isActive }) => `nav-link ${isActive ? 'nav-link--active' : ''}`}
                      style={{ display: 'flex', alignItems: 'center', gap: 10 }}
                    >
                      <Icon size={17} />
                      {item.label}
                    </NavLink>
                  );
                })}
                {user && ['owner', 'broker', 'admin'].includes(user.role) && (
                  <NavLink
                    to="/list-vessel"
                    onClick={() => setDrawerOpen(false)}
                    className="nav-link"
                    style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--gold-400)' }}
                  >
                    <PlusCircle size={17} />
                    List a Vessel
                  </NavLink>
                )}
              </div>

              <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 12 }}>
                {user ? (
                  <>
                    <div className="surface-panel" style={{ padding: 12, fontSize: '0.84rem' }}>
                      <div style={{ fontWeight: 600 }}>{user.name}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                        {user.companyName} ({user.role})
                      </div>
                    </div>
                    <button type="button" onClick={handleLogout} className="btn btn-danger">
                      <LogOut size={16} />
                      Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link to="/login" onClick={() => setDrawerOpen(false)} className="btn btn-ghost">
                      Sign In
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setDrawerOpen(false)}
                      className="btn btn-primary"
                    >
                      Create Account
                    </Link>
                  </>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;
