import { Anchor, MapPin, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer
      className="no-print"
      style={{
        borderTop: '1px solid rgba(212, 175, 55, 0.22)',
        background: 'var(--bg-navy)',
        padding: '48px 0 30px',
      }}
    >
      <div className="container">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 28,
            paddingBottom: 28,
            borderBottom: '1px solid rgba(212, 175, 55, 0.12)',
          }}
        >
          <div style={{ maxWidth: 420 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 12 }}>
              <span className="brand-mark" style={{ width: 34, height: 34 }}>
                <Anchor size={16} />
              </span>
              <span className="font-display" style={{ fontWeight: 700, fontSize: '1.3rem', color: 'var(--gold-400)' }}>
                AlangShip Connect
              </span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.65 }}>
              Private maritime marketplace, ship broking desk, MoA contract suite, and brokerage
              settlement ledger curated for the Alang-Sosiya ship-recycling industry.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 40 }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.75rem', letterSpacing: '0.14em', color: 'var(--gold-400)', marginBottom: 12 }}>
                MARKETPLACE
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                <Link to="/vessels">Explore Fleet</Link>
                <Link to="/rent-ships">Rent Ships</Link>
                <Link to="/negotiations">Live Deal Room</Link>
                <Link to="/contracts">MoA Contracts</Link>
                <Link to="/transactions">Brokerage Ledger</Link>
              </div>
            </div>

            <div>
              <div style={{ fontWeight: 700, fontSize: '0.75rem', letterSpacing: '0.14em', color: 'var(--gold-400)', marginBottom: 12 }}>
                ALANG OPERATIONS
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                <Link to="/tide-scheduler">Tide &amp; Beaching Slots</Link>
                <Link to="/alang-plots">Alang-Sosiya Plot Map</Link>
                <Link to="/compliance">IHM Compliance Vault</Link>
                <Link to="/scrap-market">Scrap &amp; Equipment</Link>
              </div>
            </div>

            <div>
              <div style={{ fontWeight: 700, fontSize: '0.75rem', letterSpacing: '0.14em', color: 'var(--gold-400)', marginBottom: 12 }}>
                MARITIME HUB
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <MapPin size={14} style={{ color: 'var(--gold-400)' }} />
                  Alang-Sosiya, Bhavnagar, Gujarat 364081
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                  <ShieldCheck size={14} style={{ color: 'var(--emerald-500)' }} />
                  HKC &amp; GMB Compliant Workflows
                </span>
              </div>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 12,
            paddingTop: 20,
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
          }}
        >
          <span>© 2026 AlangShip Connect • Sovereign Maritime Broking Suite</span>
          <span>MERN Architecture • MongoDB • Express • React • Node.js</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
