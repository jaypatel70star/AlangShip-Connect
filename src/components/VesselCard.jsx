import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowUpRight, CalendarClock, Leaf, MapPin, Scale, Ship } from 'lucide-react';
import Tilt3DCard from './Tilt3DCard';
import VesselIllustration from './VesselIllustration';
import { formatInr, formatInrCompact, formatNumber, getStatusBadgeClass } from '../utils/formatters';

const VesselCard = ({ vessel, index = 0, preferRentView = false }) => {
  const isForRentOnly = vessel.listingCategory === 'For Rent';
  const isSaleAndRent = vessel.listingCategory === 'Sale & Rent';
  const showRent = preferRentView ? (isForRentOnly || isSaleAndRent) : isForRentOnly;
  const totalValue = vessel.totalAskingPrice || vessel.ldt * vessel.askingPricePerLdt;
  const dailyRent = vessel.rentalDetails?.dailyRateInr || 0;
  const monthlyRent = vessel.rentalDetails?.monthlyRateInr || dailyRent * 26;

  return (
    <motion.div
      style={{ height: '100%', perspective: 1100 }}
      initial={{ opacity: 0, y: 26, rotateX: 8 }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, delay: Math.min(index * 0.08, 0.35), ease: [0.22, 1, 0.36, 1] }}
    >
      <Tilt3DCard
        className="glass-card"
        style={{
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
        }}
      >
        <div style={{ position: 'relative' }}>
          <VesselIllustration
            type={vessel.vesselType}
            theme={vessel.imageTheme}
            imageUrl={vessel.imageUrl}
            height={210}
          />

          <div
            style={{
              position: 'absolute',
              top: 12,
              left: 12,
              right: 12,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <span
              className="font-mono"
              style={{
                background: 'rgba(8, 10, 15, 0.84)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(212, 175, 55, 0.42)',
                color: '#f6e2a5',
                padding: '5px 12px',
                borderRadius: 999,
                fontSize: '0.78rem',
                fontWeight: 700,
              }}
            >
              {showRent ? `${formatInrCompact(dailyRent)}/Day` : formatInrCompact(totalValue)}
            </span>

            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              {isForRentOnly || isSaleAndRent ? (
                <span
                  className="badge"
                  style={{
                    background: 'rgba(212, 175, 55, 0.92)',
                    color: '#090b10',
                    borderColor: 'rgba(246, 226, 165, 0.7)',
                  }}
                >
                  {isSaleAndRent ? 'Sale & Rent' : 'For Rent'}
                </span>
              ) : (
                <span className={getStatusBadgeClass(vessel.status)}>{vessel.status}</span>
              )}
            </div>
          </div>
        </div>

        <div style={{ padding: '20px 22px 22px', display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 700, letterSpacing: '0.01em' }}>
                {vessel.name}
              </h3>
              <span className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--gold-400)', fontWeight: 600 }}>
                {vessel.buildYear}
              </span>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: 10,
                color: 'var(--text-secondary)',
                fontSize: '0.8rem',
                marginTop: 7,
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Scale size={13} style={{ color: 'var(--gold-400)' }} /> {formatNumber(vessel.ldt)} LDT
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Ship size={13} style={{ color: 'var(--ocean-400)' }} /> {vessel.vesselType}
              </span>
              <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {vessel.imoNumber}
              </span>
              {vessel.greenPassport && (
                <span
                  className="badge badge-available"
                  style={{ padding: '2px 8px', fontSize: '0.68rem' }}
                  title="Hong Kong Convention (HKC) IHM Green Passport Certified"
                >
                  <Leaf size={11} /> HKC
                </span>
              )}
            </div>
          </div>

          {showRent && vessel.rentalDetails?.charterType && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.76rem',
                color: 'var(--gold-400)',
                fontWeight: 600,
              }}
            >
              <CalendarClock size={13} />
              {vessel.rentalDetails.charterType} • Min {vessel.rentalDetails.minRentalDays || 15}d
            </div>
          )}

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.78rem',
              color: 'var(--text-muted)',
            }}
          >
            <MapPin size={13} style={{ color: 'var(--gold-400)', flexShrink: 0 }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {vessel.currentLocation}
            </span>
          </div>

          <div
            style={{
              marginTop: 'auto',
              paddingTop: 14,
              borderTop: '1px solid rgba(212, 175, 55, 0.14)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
            }}
          >
            {showRent ? (
              <div>
                <div className="font-mono" style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--gold-400)' }}>
                  {formatInr(dailyRent)}/Day
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  Monthly: {formatInrCompact(monthlyRent)}
                </div>
              </div>
            ) : (
              <div>
                <div className="font-mono" style={{ fontWeight: 700, fontSize: '0.96rem', color: 'var(--gold-400)' }}>
                  {formatInr(vessel.askingPricePerLdt)}/LDT
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  {isSaleAndRent
                    ? `Rent: ${formatInrCompact(dailyRent)}/Day`
                    : `Total: ${formatInr(totalValue)}`}
                </div>
              </div>
            )}

            <Link
              to={`/vessels/${vessel._id}${showRent ? '?mode=rent' : ''}`}
              className="btn btn-ocean btn-sm"
              style={{ padding: '7px 14px' }}
            >
              {showRent ? 'Rent Ship' : 'Inspect'} <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </Tilt3DCard>
    </motion.div>
  );
};

export default VesselCard;
