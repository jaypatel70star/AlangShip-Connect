import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { motion } from 'framer-motion';
import {
  Anchor,
  ArrowUpRight,
  Compass,
  Crosshair,
  Factory,
  Layers,
  Leaf,
  Map as MapIcon,
  MapPin,
  Navigation,
  Ruler,
  Satellite,
  Scale,
  ShieldCheck,
  Ship,
  Waves,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatNumber, getStatusBadgeClass } from '../utils/formatters';

const BASE_LAYERS = {
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Imagery © Esri, Maxar, Earthstar Geographics',
    maxZoom: 18,
  },
  nautical: {
    label: 'Street & Chart',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors',
    maxZoom: 19,
  },
  radar: {
    label: 'Dark Radar',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '© OpenStreetMap • © CARTO',
    maxZoom: 19,
  },
};

const OUTER_ANCHORAGE = { lat: 21.404, lng: 72.248, name: 'Alang Outer Anchorage Staging' };

const INFRASTRUCTURE_PINS = [
  {
    id: 'gmb',
    name: 'GMB Port Signal & Traffic Control',
    type: 'Port Authority',
    lat: 21.4112,
    lng: 72.1872,
    detail: 'Gujarat Maritime Board customs & beaching signal station',
    color: '#38bdf8',
  },
  {
    id: 'gepil',
    name: 'GEPIL Hazardous Waste & TSDF Plant',
    type: 'HKC Waste Facility',
    lat: 21.4195,
    lng: 72.1848,
    detail: 'Authorized asbestos, oily sludge & PCB disposal facility',
    color: '#34d399',
  },
  {
    id: 'steel-corridor',
    name: 'Sosiya Rolling Mill & Plate Logistics Gate',
    type: 'Downstream Hub',
    lat: 21.4288,
    lng: 72.1965,
    detail: 'Heavy steel plate dispatch corridor toward Trapaj & Bhavnagar',
    color: '#f59e0b',
  },
];

// Fallback GPS in case older plot documents lack lat/lng
const getPlotLatLng = (plot, idx = 0) => {
  if (plot?.coordinates?.lat && plot?.coordinates?.lng) {
    return [plot.coordinates.lat, plot.coordinates.lng];
  }
  return [21.3962 + idx * 0.0038, 72.1864 + idx * 0.0031];
};

// Distance in Nautical Miles using Haversine formula
const distanceNm = (lat1, lng1, lat2, lng2) => {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const km = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return { km: km.toFixed(2), nm: (km / 1.852).toFixed(2) };
};

// Build physical rectangular plot footprint extending from shore road toward Gulf waters
const getPlotPolygonCoords = (lat, lng, frontageMeters = 85) => {
  const halfSpanLat = (frontageMeters / 111320) * 0.48;
  const halfSpanLng = (frontageMeters / (111320 * Math.cos((lat * Math.PI) / 180))) * 0.42;
  const seaLenLng = 0.0022;
  const seaLenLat = -0.0011;
  return [
    [lat + halfSpanLat, lng - halfSpanLng],
    [lat - halfSpanLat, lng + halfSpanLng],
    [lat - halfSpanLat + seaLenLat, lng + halfSpanLng + seaLenLng],
    [lat + halfSpanLat + seaLenLat, lng - halfSpanLng + seaLenLng],
  ];
};

const AlangPlotsPage = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [plots, setPlots] = useState([]);
  const [vessels, setVessels] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [zoneFilter, setZoneFilter] = useState('All');
  const [hkcOnly, setHkcOnly] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const [mapStyle, setMapStyle] = useState('satellite');
  const [showSeamarks, setShowSeamarks] = useState(true);
  const [showInfra, setShowInfra] = useState(true);
  const [tideMeters, setTideMeters] = useState(10.6);
  const [matchVesselId, setMatchVesselId] = useState('');
  const [cursorCoords, setCursorCoords] = useState({ lat: 21.4165, lng: 72.2045 });
  const [loading, setLoading] = useState(true);

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const baseTileRef = useRef(null);
  const seamarkTileRef = useRef(null);
  const overlayLayerRef = useRef(null);

  useEffect(() => {
    Promise.all([apiRequest('/plots'), apiRequest('/vessels')])
      .then(([plotsData, vesselsData]) => {
        setPlots(plotsData);
        setVessels(vesselsData);
        if (plotsData.length > 0) setSelectedId(plotsData[0]._id);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const matchedVessel = useMemo(
    () => vessels.find((v) => v._id === matchVesselId) || null,
    [vessels, matchVesselId]
  );

  const getCompatibility = (plot) => {
    if (!matchedVessel) return { matches: true, reasons: [] };
    const reasons = [];
    if ((plot.maxLdtCapacity || 0) < (matchedVessel.ldt || 0)) {
      reasons.push(`Max LDT ${formatNumber(plot.maxLdtCapacity)} < Ship ${formatNumber(matchedVessel.ldt)}`);
    }
    if ((plot.frontageMeters || 85) < (matchedVessel.beam || 30) * 1.3) {
      reasons.push(`Frontage tight for ${matchedVessel.beam}m beam`);
    }
    if (matchedVessel.greenPassport && !plot.hkcCertified) {
      reasons.push('Requires HKC certified yard');
    }
    const effectiveDepth = Math.min(plot.maxDraftMeters || 11.5, tideMeters);
    if (effectiveDepth + 0.3 < (matchedVessel.draft || 10)) {
      reasons.push(`Needs >= ${(matchedVessel.draft || 10).toFixed(1)}m tide/depth`);
    }
    return { matches: reasons.length === 0, reasons };
  };

  const filtered = useMemo(
    () =>
      plots.filter((p) => {
        if (zoneFilter !== 'All' && p.zone !== zoneFilter) return false;
        if (hkcOnly && !p.hkcCertified) return false;
        if (statusFilter !== 'All' && p.occupancyStatus !== statusFilter) return false;
        return true;
      }),
    [plots, zoneFilter, hkcOnly, statusFilter]
  );

  const selected = useMemo(
    () => plots.find((p) => p._id === selectedId) || filtered[0] || null,
    [plots, selectedId, filtered]
  );

  // Initialize real Leaflet Map instance
  useEffect(() => {
    if (loading || !mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [21.4165, 72.2075],
      zoom: 13,
      minZoom: 11,
      maxZoom: 18,
      zoomControl: true,
    });

    const initialLayer = BASE_LAYERS[mapStyle];
    baseTileRef.current = L.tileLayer(initialLayer.url, {
      attribution: initialLayer.attribution,
      maxZoom: initialLayer.maxZoom,
    }).addTo(map);

    seamarkTileRef.current = L.tileLayer('https://tiles.openseamap.org/seamark/{z}/{x}/{y}.png', {
      attribution: '© OpenSeaMap',
      maxZoom: 18,
      opacity: 0.85,
    }).addTo(map);

    overlayLayerRef.current = L.layerGroup().addTo(map);

    map.on('mousemove', (e) => {
      setCursorCoords({
        lat: Number(e.latlng.lat.toFixed(4)),
        lng: Number(e.latlng.lng.toFixed(4)),
      });
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      baseTileRef.current = null;
      seamarkTileRef.current = null;
      overlayLayerRef.current = null;
    };
  }, [loading]);

  // Swap Base Tile Layer dynamically
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (baseTileRef.current) map.removeLayer(baseTileRef.current);
    const cfg = BASE_LAYERS[mapStyle];
    baseTileRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);
    baseTileRef.current.bringToBack();
  }, [mapStyle]);

  // Toggle OpenSeaMap Nautical Seamarks Overlay
  useEffect(() => {
    const map = mapRef.current;
    const seamark = seamarkTileRef.current;
    if (!map || !seamark) return;
    if (showSeamarks) {
      if (!map.hasLayer(seamark)) seamark.addTo(map);
    } else if (map.hasLayer(seamark)) {
      map.removeLayer(seamark);
    }
  }, [showSeamarks]);

  // Re-render Plot Polygons, Beacons, Approach Vector, Tide Shelf & Landmarks
  useEffect(() => {
    const group = overlayLayerRef.current;
    if (!group) return;
    group.clearLayers();

    // 1. Intertidal High-Tide Approach Band along Alang-Sosiya Shelf (responds to tideMeters)
    const tideFactor = Math.max(0.2, Math.min(1, (tideMeters - 3.5) / 8));
    const shelfCoords = [
      [21.394, 72.185],
      [21.441, 72.222],
      [21.434 - tideFactor * 0.006, 72.229 + tideFactor * 0.008],
      [21.387 - tideFactor * 0.006, 72.192 + tideFactor * 0.008],
    ];
    L.polygon(shelfCoords, {
      color: tideMeters >= 9.5 ? '#34d399' : '#f59e0b',
      weight: 1,
      dashArray: '4 4',
      fillColor: tideMeters >= 9.5 ? '#10b981' : '#f59e0b',
      fillOpacity: 0.08 + tideFactor * 0.14,
      interactive: false,
    }).addTo(group);

    // 2. Outer Anchorage Staging Circle
    L.circle([OUTER_ANCHORAGE.lat, OUTER_ANCHORAGE.lng], {
      radius: 950,
      color: '#d4af37',
      weight: 1.5,
      dashArray: '6 5',
      fillColor: '#d4af37',
      fillOpacity: 0.08,
    })
      .bindTooltip('Outer Anchorage (Ships Waiting Spring Tide)', { direction: 'top' })
      .addTo(group);

    L.circleMarker([OUTER_ANCHORAGE.lat, OUTER_ANCHORAGE.lng], {
      radius: 6,
      color: '#090b10',
      weight: 2,
      fillColor: '#f6e2a5',
      fillOpacity: 1,
    })
      .bindTooltip('Alang Outer Anchorage', { permanent: true, direction: 'right', className: 'alang-plot-tooltip' })
      .addTo(group);

    // 3. Port, GMB, GEPIL Infrastructure Landmarks
    if (showInfra) {
      INFRASTRUCTURE_PINS.forEach((pin) => {
        L.circleMarker([pin.lat, pin.lng], {
          radius: 7,
          color: '#090b10',
          weight: 2,
          fillColor: pin.color,
          fillOpacity: 0.95,
        })
          .bindTooltip(`${pin.name} — ${pin.detail}`, { direction: 'top' })
          .addTo(group);
      });
    }

    // 4. Plot Polygons + Interactive Beacons
    filtered.forEach((plot, idx) => {
      const [lat, lng] = getPlotLatLng(plot, idx);
      const isSelected = selected && selected._id === plot._id;
      const compat = getCompatibility(plot);
      const baseColor =
        plot.occupancyStatus === 'Available'
          ? '#34d399'
          : plot.occupancyStatus === 'Under Prep'
          ? '#f3d98b'
          : '#fb7185';
      const fillColor = matchedVessel && !compat.matches ? '#64748b' : baseColor;

      // Beach Plot Polygon Footprint
      const poly = L.polygon(getPlotPolygonCoords(lat, lng, plot.frontageMeters), {
        color: isSelected ? '#f6e2a5' : fillColor,
        weight: isSelected ? 2.5 : 1.4,
        fillColor,
        fillOpacity: isSelected ? 0.55 : matchedVessel && !compat.matches ? 0.14 : 0.34,
      }).addTo(group);

      poly.on('click', () => setSelectedId(plot._id));

      // Beacon Pin
      const marker = L.circleMarker([lat, lng], {
        radius: isSelected ? 9 : 6.5,
        color: isSelected ? '#ffffff' : '#090b10',
        weight: isSelected ? 2.5 : 2,
        fillColor,
        fillOpacity: 1,
      }).addTo(group);

      marker.bindTooltip(
        `${plot.plotNumber.replace('Plot No. ', 'Plot ')} • ${plot.occupancyStatus}`,
        {
          permanent: isSelected,
          direction: 'top',
          offset: [0, -8],
          className: 'alang-plot-tooltip',
        }
      );

      marker.on('click', () => setSelectedId(plot._id));

      // Selected Beaching Approach Trajectory from Outer Anchorage -> Selected Plot
      if (isSelected) {
        L.polyline(
          [
            [OUTER_ANCHORAGE.lat, OUTER_ANCHORAGE.lng],
            [lat - 0.002, lng + 0.014],
            [lat, lng],
          ],
          {
            color: '#f3d98b',
            weight: 2.2,
            dashArray: '8 6',
            opacity: 0.9,
          }
        )
          .bindTooltip(
            `Beaching Approach -> ${plot.plotNumber} (${distanceNm(OUTER_ANCHORAGE.lat, OUTER_ANCHORAGE.lng, lat, lng).nm} NM)`
          )
          .addTo(group);
      }
    });
  }, [filtered, selected, tideMeters, showInfra, matchedVessel]);

  const flyToView = (target) => {
    const map = mapRef.current;
    if (!map) return;
    if (target === 'alang') {
      map.flyTo([21.407, 72.196], 14, { duration: 0.9 });
    } else if (target === 'sosiya') {
      map.flyTo([21.430, 72.214], 14, { duration: 0.9 });
    } else if (target === 'selected' && selected) {
      const [lat, lng] = getPlotLatLng(selected);
      map.flyTo([lat, lng], 16, { duration: 0.9 });
    } else {
      map.flyTo([21.4165, 72.2075], 13, { duration: 0.9 });
    }
  };

  const handleToggleStatus = async (plot, occupancyStatus) => {
    try {
      const updated = await apiRequest(`/plots/${plot._id}`, {
        method: 'PUT',
        body: JSON.stringify({ occupancyStatus }),
      });
      setPlots((prev) => prev.map((p) => (p._id === updated._id ? updated : p)));
      showToast(`${updated.plotNumber} updated to ${occupancyStatus}.`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const selectedCoords = selected ? getPlotLatLng(selected) : [21.4165, 72.2075];
  const selectedDist = distanceNm(
    OUTER_ANCHORAGE.lat,
    OUTER_ANCHORAGE.lng,
    selectedCoords[0],
    selectedCoords[1]
  );
  const selectedCompat = selected ? getCompatibility(selected) : { matches: true, reasons: [] };

  const availableCount = plots.filter((p) => p.occupancyStatus === 'Available').length;
  const hkcCount = plots.filter((p) => p.hkcCertified).length;

  return (
    <div className="page-shell">
      <div className="container">
        <div className="section-header">
          <div>
            <div className="eyebrow">
              <MapPin size={15} /> Bhavnagar Coastline GIS &amp; Satellite Registry
            </div>
            <h1 style={{ fontSize: 'clamp(1.8rem, 3vw, 2.5rem)' }}>
              Alang-Sosiya Real Coastline Plot Map
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: 6 }}>
              Inspect real Gulf of Khambhat yard plots, satellite terrain, beaching approach vectors, tide depth readiness, and ship-to-plot compatibility.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <span className="badge badge-available">
              {availableCount} Plots Available
            </span>
            <span className="badge badge-copper">
              {hkcCount} / {plots.length} HKC Green
            </span>
          </div>
        </div>

        {/* GIS Control Toolbar */}
        <div
          className="glass-card"
          style={{
            padding: 16,
            marginBottom: 20,
            display: 'flex',
            flexWrap: 'wrap',
            gap: 14,
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            {['All', 'Alang Sector', 'Sosiya Sector'].map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => {
                  setZoneFilter(z);
                  if (z === 'Alang Sector') flyToView('alang');
                  else if (z === 'Sosiya Sector') flyToView('sosiya');
                  else flyToView('all');
                }}
                className={`btn btn-sm ${zoneFilter === z ? 'btn-primary' : 'btn-ghost'}`}
              >
                {z}
              </button>
            ))}

            <select
              className="form-select"
              style={{ width: 'auto', padding: '6px 12px', fontSize: '0.82rem' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter plot status"
            >
              <option value="All">All Occupancy</option>
              <option value="Available">Available Only</option>
              <option value="Under Prep">Under Prep</option>
              <option value="Occupied">Occupied</option>
            </select>

            <button
              type="button"
              onClick={() => setHkcOnly((p) => !p)}
              className={`btn btn-sm ${hkcOnly ? 'btn-success' : 'btn-ghost'}`}
            >
              <Leaf size={14} /> HKC Only
            </button>
          </div>

          {/* Vessel-to-Plot Smart Fit Selector */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <Ship size={15} style={{ color: 'var(--gold-400)' }} />
            <select
              className="form-select"
              style={{ width: 'min(265px, 100%)', padding: '6px 12px', fontSize: '0.82rem' }}
              value={matchVesselId}
              onChange={(e) => setMatchVesselId(e.target.value)}
              aria-label="Check vessel plot compatibility"
            >
              <option value="">Ship-to-Plot Matcher (All Ships)</option>
              {vessels.map((v) => (
                <option key={v._id} value={v._id}>
                  {v.name} ({formatNumber(v.ldt)} LDT • {v.draft}m)
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="glass-card" style={{ padding: 48, textAlign: 'center' }}>
            Loading satellite coastline &amp; yard registry...
          </div>
        ) : (
          <>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(0, 1.5fr) minmax(310px, 1fr)',
                gap: 24,
                alignItems: 'start',
              }}
              className="exec-3d-shell"
            >
              {/* Left Interactive Real Satellite + Nautical Leaflet Map */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card"
                style={{ padding: 18 }}
              >
                {/* Map Mode & Layer Controls */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    marginBottom: 12,
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => setMapStyle('satellite')}
                      className={`btn btn-sm ${mapStyle === 'satellite' ? 'btn-primary' : 'btn-ghost'}`}
                    >
                      <Satellite size={13} /> Satellite
                    </button>
                    <button
                      type="button"
                      onClick={() => setMapStyle('nautical')}
                      className={`btn btn-sm ${mapStyle === 'nautical' ? 'btn-primary' : 'btn-ghost'}`}
                    >
                      <MapIcon size={13} /> Coastline Map
                    </button>
                    <button
                      type="button"
                      onClick={() => setMapStyle('radar')}
                      className={`btn btn-sm ${mapStyle === 'radar' ? 'btn-primary' : 'btn-ghost'}`}
                    >
                      <Compass size={13} /> Dark Radar
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => setShowSeamarks((p) => !p)}
                      className={`btn btn-sm ${showSeamarks ? 'btn-ocean' : 'btn-ghost'}`}
                    >
                      <Waves size={13} /> SeaMarks
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowInfra((p) => !p)}
                      className={`btn btn-sm ${showInfra ? 'btn-ocean' : 'btn-ghost'}`}
                    >
                      <Factory size={13} /> GMB / GEPIL
                    </button>
                    <button
                      type="button"
                      onClick={() => flyToView('all')}
                      className="btn btn-ghost btn-sm"
                      title="Reset coastline view"
                    >
                      <Crosshair size={13} /> Full Belt
                    </button>
                  </div>
                </div>

                {/* Map Frame + Live Telemetry HUD */}
                <div className="alang-map-frame">
                  <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />

                  {/* Bottom-Left GPS & Vector HUD */}
                  <div
                    className="alang-hud-badge font-mono"
                    style={{
                      position: 'absolute',
                      bottom: 12,
                      left: 12,
                      zIndex: 450,
                      pointerEvents: 'none',
                    }}
                  >
                    <div>
                      GPS: {cursorCoords.lat}°N, {cursorCoords.lng}°E
                    </div>
                    {selected && (
                      <div style={{ color: '#34d399', marginTop: 2 }}>
                        Anchorage → {selected.plotNumber.replace('Plot No. ', 'Plot ')}: {selectedDist.nm} NM ({selectedDist.km} km)
                      </div>
                    )}
                  </div>
                </div>

                {/* Live Spring-Tide Simulation Slider + Legend */}
                <div
                  style={{
                    marginTop: 14,
                    padding: '12px 14px',
                    borderRadius: 12,
                    background: 'rgba(212, 175, 55, 0.06)',
                    border: '1px solid var(--border-subtle)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 14,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: '1 1 280px' }}>
                    <Waves size={16} style={{ color: 'var(--gold-400)', flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', marginBottom: 4 }}>
                        <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                          Simulated Gulf of Khambhat Tide Height
                        </span>
                        <span className="font-mono" style={{ color: tideMeters >= 9.5 ? 'var(--emerald-500)' : 'var(--gold-400)', fontWeight: 700 }}>
                          {tideMeters.toFixed(1)}m {tideMeters >= 10.2 ? '(Spring High Tide)' : tideMeters >= 8.0 ? '(Mid Flood)' : '(Neap / Low)'}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="3.5"
                        max="11.5"
                        step="0.1"
                        value={tideMeters}
                        onChange={(e) => setTideMeters(Number(e.target.value))}
                        style={{ width: '100%', accentColor: '#d4af37' }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: '0.76rem', color: 'var(--text-secondary)' }}>
                    <span><strong style={{ color: '#34d399' }}>●</strong> Available</span>
                    <span><strong style={{ color: '#f3d98b' }}>●</strong> Under Prep</span>
                    <span><strong style={{ color: '#fb7185' }}>●</strong> Occupied</span>
                    <span><strong style={{ color: '#38bdf8' }}>●</strong> GMB / GEPIL</span>
                  </div>
                </div>
              </motion.div>

              {/* Right Selected Plot Telemetry & Operations Card */}
              {selected && (
                <motion.div
                  key={selected._id}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="glass-card"
                  style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span className="badge badge-copper">{selected.zone}</span>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <button
                        type="button"
                        onClick={() => flyToView('selected')}
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '4px 9px', fontSize: '0.74rem' }}
                      >
                        <Navigation size={12} /> Zoom Plot
                      </button>
                      <span
                        className={getStatusBadgeClass(
                          selected.occupancyStatus === 'Available' ? 'Available' : 'Under Negotiation'
                        )}
                      >
                        {selected.occupancyStatus}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h2 style={{ fontSize: '1.65rem' }}>{selected.plotNumber}</h2>
                    <div style={{ fontSize: '0.94rem', color: 'var(--gold-400)', fontWeight: 600 }}>
                      {selected.yardCompany}
                    </div>
                    <div className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 3 }}>
                      GPS {selectedCoords[0].toFixed(4)}°N, {selectedCoords[1].toFixed(4)}°E • {selectedDist.nm} NM Tow from Anchorage
                    </div>
                  </div>

                  {/* Compatibility Callout if a Vessel is Selected */}
                  {matchedVessel && (
                    <div
                      className="surface-panel"
                      style={{
                        padding: 12,
                        borderColor: selectedCompat.matches ? 'rgba(16, 185, 129, 0.5)' : 'rgba(244, 63, 94, 0.5)',
                      }}
                    >
                      <div
                        style={{
                          fontWeight: 700,
                          fontSize: '0.84rem',
                          color: selectedCompat.matches ? 'var(--emerald-500)' : 'var(--rose-500)',
                        }}
                      >
                        {selectedCompat.matches
                          ? `✓ Compatible Berth for ${matchedVessel.name}`
                          : `⚠ Fit Warning for ${matchedVessel.name}`}
                      </div>
                      {selectedCompat.matches ? (
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                          Fits LDT ({formatNumber(matchedVessel.ldt)} MT), beam ({matchedVessel.beam}m), and current {tideMeters.toFixed(1)}m tide.
                        </div>
                      ) : (
                        <ul style={{ fontSize: '0.76rem', color: 'var(--rose-400)', marginTop: 4, paddingLeft: 16 }}>
                          {selectedCompat.reasons.map((r) => (
                            <li key={r}>{r}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  <div className="grid-2" style={{ gap: 10 }}>
                    <div className="surface-panel" style={{ padding: 11 }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Max LDT Capacity</div>
                      <div className="font-mono" style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Scale size={14} style={{ color: 'var(--gold-400)' }} /> {formatNumber(selected.maxLdtCapacity)} MT
                      </div>
                    </div>
                    <div className="surface-panel" style={{ padding: 11 }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Beach Frontage / Area</div>
                      <div className="font-mono" style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Ruler size={13} style={{ color: 'var(--ocean-400)' }} /> {selected.frontageMeters}m • {formatNumber(selected.plotAreaSqM || 4500)}m²
                      </div>
                    </div>
                    <div className="surface-panel" style={{ padding: 11 }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Max Draft / Heavy Crane</div>
                      <div className="font-mono" style={{ fontWeight: 700 }}>
                        {selected.maxDraftMeters || 11.5}m • {selected.craneCapacityTons || 75}T Winch
                      </div>
                    </div>
                    <div className="surface-panel" style={{ padding: 11 }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Impervious HKC Floor</div>
                      <div style={{ fontWeight: 600, color: selected.imperviousFloor !== false ? 'var(--emerald-500)' : 'var(--text-muted)' }}>
                        {selected.imperviousFloor !== false ? 'Concrete Contained' : 'Intertidal Natural'}
                      </div>
                    </div>
                    <div className="surface-panel" style={{ padding: 11 }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>HKC Green Yard</div>
                      <div style={{ fontWeight: 600, color: selected.hkcCertified ? 'var(--emerald-500)' : 'var(--text-muted)' }}>
                        {selected.hkcCertified ? 'HKC Certified' : 'Standard GMB Yard'}
                      </div>
                    </div>
                    <div className="surface-panel" style={{ padding: 11 }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>GMB Permit</div>
                      <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                        <ShieldCheck size={14} style={{ color: 'var(--emerald-500)' }} /> {selected.gmbPermitStatus}
                      </div>
                    </div>
                  </div>

                  <div className="surface-panel" style={{ padding: 13 }}>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginBottom: 4 }}>
                      Current Vessel / Berth History
                    </div>
                    {selected.currentVessel ? (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontWeight: 600 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                          <Ship size={15} style={{ color: 'var(--gold-400)' }} />
                          {selected.currentVessel.name} ({formatNumber(selected.currentVessel.ldt)} LDT)
                        </span>
                        <Link to={`/vessels/${selected.currentVessel._id}`} className="btn btn-ocean btn-sm">
                          Inspect <ArrowUpRight size={13} />
                        </Link>
                      </div>
                    ) : (
                      <div style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
                        Clear berth • Last vessel recycled: <strong>{selected.lastBeachedName || 'N/A'}</strong>
                      </div>
                    )}
                  </div>

                  {matchedVessel && (
                    <Link
                      to={`/vessels/${matchedVessel._id}`}
                      className="btn btn-primary"
                      style={{ justifyContent: 'center' }}
                    >
                      <Anchor size={16} /> Proceed to Bid {matchedVessel.name} for {selected.plotNumber}
                    </Link>
                  )}

                  {user && ['buyer', 'broker', 'admin'].includes(user.role) && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {['Available', 'Under Prep', 'Occupied'].map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleToggleStatus(selected, st)}
                          className={`btn btn-sm ${selected.occupancyStatus === st ? 'btn-primary' : 'btn-ghost'}`}
                        >
                          Set {st}
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </div>

            {/* Bottom Coastline Plot Selector Strip */}
            <div style={{ marginTop: 26 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <Layers size={16} style={{ color: 'var(--gold-400)' }} />
                <h3 style={{ fontSize: '1.2rem' }}>
                  Coastline Berth Directory ({filtered.length} Plots Shown)
                </h3>
              </div>
              <div className="grid-4" style={{ gap: 14 }}>
                {filtered.map((plot) => {
                  const isSelected = selected && selected._id === plot._id;
                  const compat = getCompatibility(plot);
                  return (
                    <button
                      key={plot._id}
                      type="button"
                      onClick={() => {
                        setSelectedId(plot._id);
                        const [lat, lng] = getPlotLatLng(plot);
                        mapRef.current?.flyTo([lat, lng], 15, { duration: 0.7 });
                      }}
                      className="glass-card"
                      style={{
                        padding: 14,
                        textAlign: 'left',
                        borderColor: isSelected
                          ? 'var(--gold-400)'
                          : matchedVessel && !compat.matches
                          ? 'rgba(244, 63, 94, 0.32)'
                          : undefined,
                        opacity: matchedVessel && !compat.matches ? 0.65 : 1,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span className="font-mono" style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--gold-400)' }}>
                          {plot.plotNumber}
                        </span>
                        <span
                          style={{
                            width: 9,
                            height: 9,
                            borderRadius: '50%',
                            background:
                              plot.occupancyStatus === 'Available'
                                ? '#34d399'
                                : plot.occupancyStatus === 'Under Prep'
                                ? '#f3d98b'
                                : '#fb7185',
                          }}
                        />
                      </div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, marginBottom: 4 }}>
                        {plot.yardCompany}
                      </div>
                      <div className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {formatNumber(plot.maxLdtCapacity)} LDT • {plot.frontageMeters}m • {plot.hkcCertified ? 'HKC' : 'GMB'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AlangPlotsPage;
