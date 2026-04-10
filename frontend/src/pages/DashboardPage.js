import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { GoogleMap, LoadScript, Marker, InfoWindow } from '@react-google-maps/api';
import { stationsAPI } from '../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/common/LoadingSpinner';

const MAPS_API_KEY = process.env.REACT_APP_GOOGLE_MAPS_API_KEY || '';

const mapContainerStyle = { width: '100%', height: '100%' };
const defaultCenter = { lat: 37.7749, lng: -122.4194 }; // San Francisco default

const DashboardPage = () => {
  const navigate = useNavigate();
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStation, setSelectedStation] = useState(null);
  const [mapCenter, setMapCenter] = useState(defaultCenter);
  const [userLocation, setUserLocation] = useState(null);
  const [filters, setFilters] = useState({
    ccs: false, chademo: false, type2: false, level2: false, dcfast: false,
    minSlots: 0, radius: 10,
  });
  const [searchMode, setSearchMode] = useState('nearby'); // 'nearby' | 'all' | 'filter'

  // Get user's GPS location on mount
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setUserLocation(loc);
          setMapCenter(loc);
          fetchNearbyStations(loc.lat, loc.lng, filters.radius);
        },
        () => {
          toast('📍 Location access denied. Showing all stations.', { icon: 'ℹ️' });
          fetchAllStations();
        }
      );
    } else {
      fetchAllStations();
    }
  }, []); // eslint-disable-line

  const fetchNearbyStations = useCallback(async (lat, lng, radius) => {
    setLoading(true);
    try {
      const res = await stationsAPI.getNearby(lat, lng, radius);
      setStations(res.data.data || []);
    } catch {
      toast.error('Failed to load nearby stations');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchAllStations = async () => {
    setLoading(true);
    try {
      const res = await stationsAPI.getAll(0, 50);
      setStations(res.data.data?.content || []);
    } catch {
      toast.error('Failed to load stations');
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = async () => {
    setLoading(true);
    try {
      const params = {
        ccs: filters.ccs, chademo: filters.chademo, type2: filters.type2,
        level2: filters.level2, dcfast: filters.dcfast, minSlots: filters.minSlots,
      };
      const res = await stationsAPI.filter(params);
      setStations(res.data.data || []);
      setSearchMode('filter');
    } catch {
      toast.error('Filter failed');
    } finally {
      setLoading(false);
    }
  };

  const getMarkerIcon = (station) => {
    const available = station.availableSlots > 0;
    return {
      url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 36 36">
          <circle cx="18" cy="18" r="16" fill="${available ? '#10b981' : '#ef4444'}" stroke="white" stroke-width="2"/>
          <text x="18" y="23" text-anchor="middle" font-size="16" fill="white">⚡</text>
        </svg>
      `)}`,
      scaledSize: { width: 36, height: 36 },
    };
  };

  const getAvailabilityBadge = (station) => {
    const pct = station.availableSlots / station.totalSlots;
    if (pct > 0.5) return { label: `${station.availableSlots} available`, style: styles.badgeGreen };
    if (pct > 0) return { label: `${station.availableSlots} left`, style: styles.badgeOrange };
    return { label: 'Full', style: styles.badgeRed };
  };

  const toggleFilter = (key) => setFilters(prev => ({ ...prev, [key]: !prev[key] }));

  return (
    <div style={styles.page}>
      {/* Sidebar */}
      <div style={styles.sidebar}>
        {/* Filter Panel */}
        <div style={styles.filterPanel}>
          <h3 style={styles.filterTitle}>🔍 Filter Stations</h3>

          <div style={styles.filterSection}>
            <p style={styles.filterLabel}>Charger Types</p>
            <div style={styles.filterChips}>
              {[
                { key: 'ccs', label: 'CCS' }, { key: 'chademo', label: 'CHAdeMO' },
                { key: 'type2', label: 'Type 2' }, { key: 'level2', label: 'Level 2' },
                { key: 'dcfast', label: 'DC Fast' },
              ].map(({ key, label }) => (
                <button key={key}
                  onClick={() => toggleFilter(key)}
                  style={{ ...styles.chip, ...(filters[key] ? styles.chipActive : {}) }}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div style={styles.filterSection}>
            <p style={styles.filterLabel}>Min Available Slots: {filters.minSlots}</p>
            <input type="range" min="0" max="10" value={filters.minSlots}
              onChange={e => setFilters(prev => ({ ...prev, minSlots: +e.target.value }))}
              style={{ width: '100%', accentColor: '#10b981' }} />
          </div>

          {userLocation && (
            <div style={styles.filterSection}>
              <p style={styles.filterLabel}>Search Radius: {filters.radius} km</p>
              <input type="range" min="1" max="50" value={filters.radius}
                onChange={e => setFilters(prev => ({ ...prev, radius: +e.target.value }))}
                style={{ width: '100%', accentColor: '#10b981' }} />
            </div>
          )}

          <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={applyFilters}>
              Apply
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => {
              setFilters({ ccs: false, chademo: false, type2: false, level2: false, dcfast: false, minSlots: 0, radius: 10 });
              if (userLocation) fetchNearbyStations(userLocation.lat, userLocation.lng, 10);
              else fetchAllStations();
            }}>
              Reset
            </button>
          </div>
        </div>

        {/* Station List */}
        <div style={styles.stationList}>
          <div style={styles.listHeader}>
            <h3 style={styles.listTitle}>
              {loading ? 'Loading...' : `${stations.length} Stations Found`}
            </h3>
          </div>

          {loading ? (
            <LoadingSpinner fullPage={false} text="Finding stations..." />
          ) : stations.length === 0 ? (
            <div style={styles.empty}>
              <p>⚡ No stations found</p>
              <p style={{ color: '#94a3b8', fontSize: 13 }}>Try adjusting your filters or radius</p>
            </div>
          ) : (
            <div>
              {stations.map(station => {
                const badge = getAvailabilityBadge(station);
                return (
                  <div key={station.id}
                    onClick={() => { setSelectedStation(station); setMapCenter({ lat: station.latitude, lng: station.longitude }); }}
                    style={{
                      ...styles.stationCard,
                      ...(selectedStation?.id === station.id ? styles.stationCardActive : {})
                    }}>
                    <div style={styles.stationCardHeader}>
                      <div>
                        <p style={styles.stationName}>{station.name}</p>
                        <p style={styles.stationAddress}>{station.address}</p>
                      </div>
                      <span style={badge.style}>{badge.label}</span>
                    </div>

                    <div style={styles.stationMeta}>
                      {station.averageRating > 0 && (
                        <span style={styles.rating}>⭐ {station.averageRating.toFixed(1)}</span>
                      )}
                      {station.distanceKm != null && (
                        <span style={styles.distance}>📍 {station.distanceKm} km</span>
                      )}
                      {station.estimatedWaitMinutes > 0 && (
                        <span style={styles.wait}>⏱ {station.estimatedWaitMinutes}m wait</span>
                      )}
                      {station.pricePerHour && (
                        <span style={styles.price}>${station.pricePerHour}/hr</span>
                      )}
                    </div>

                    <button className="btn btn-primary btn-sm btn-full"
                      style={{ marginTop: 10 }}
                      onClick={(e) => { e.stopPropagation(); navigate(`/stations/${station.id}`); }}>
                      View & Book →
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Map */}
      <div style={styles.mapContainer}>
        {!MAPS_API_KEY ? (
          <div style={styles.mapPlaceholder}>
            <div style={{ textAlign: 'center' }}>
              <p style={{ fontSize: 48, marginBottom: 16 }}>🗺️</p>
              <h3 style={{ color: '#0f172a', marginBottom: 8 }}>Google Maps</h3>
              <p style={{ color: '#64748b', fontSize: 14 }}>
                Set REACT_APP_GOOGLE_MAPS_API_KEY in your .env file to enable the map view.
              </p>
              <p style={{ color: '#94a3b8', fontSize: 13, marginTop: 8 }}>
                Stations are listed in the sidebar →
              </p>
            </div>
          </div>
        ) : (
          <LoadScript googleMapsApiKey={MAPS_API_KEY}>
            <GoogleMap
              mapContainerStyle={mapContainerStyle}
              center={mapCenter}
              zoom={12}
              options={{ disableDefaultUI: false, zoomControl: true, mapTypeControl: false }}>

              {/* User location marker */}
              {userLocation && (
                <Marker position={userLocation}
                  icon={{ url: 'http://maps.google.com/mapfiles/ms/icons/blue-dot.png' }}
                  title="Your location" />
              )}

              {/* Station markers */}
              {stations.map(station => (
                <Marker
                  key={station.id}
                  position={{ lat: station.latitude, lng: station.longitude }}
                  icon={getMarkerIcon(station)}
                  onClick={() => setSelectedStation(station)}
                  title={station.name}
                />
              ))}

              {/* InfoWindow on click */}
              {selectedStation && (
                <InfoWindow
                  position={{ lat: selectedStation.latitude, lng: selectedStation.longitude }}
                  onCloseClick={() => setSelectedStation(null)}>
                  <div style={{ maxWidth: 220, padding: '4px' }}>
                    <h4 style={{ fontWeight: 600, marginBottom: 4, fontSize: 14 }}>{selectedStation.name}</h4>
                    <p style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>{selectedStation.address}</p>
                    <p style={{ fontSize: 13, marginBottom: 4 }}>
                      🔋 {selectedStation.availableSlots}/{selectedStation.totalSlots} slots available
                    </p>
                    {selectedStation.averageRating > 0 && (
                      <p style={{ fontSize: 13, marginBottom: 8 }}>⭐ {selectedStation.averageRating}</p>
                    )}
                    <button
                      onClick={() => navigate(`/stations/${selectedStation.id}`)}
                      style={{ background: '#10b981', color: 'white', border: 'none', padding: '6px 14px', borderRadius: 6, cursor: 'pointer', fontSize: 13, width: '100%' }}>
                      Book Now
                    </button>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          </LoadScript>
        )}
      </div>
    </div>
  );
};

const styles = {
  page: { display: 'flex', height: 'calc(100vh - 64px)' },
  sidebar: { width: 360, borderRight: '1px solid #e2e8f0', overflowY: 'auto', background: '#fff', display: 'flex', flexDirection: 'column' },
  filterPanel: { padding: '16px', borderBottom: '1px solid #f1f5f9', background: '#f8fafc' },
  filterTitle: { fontSize: 14, fontWeight: 600, marginBottom: 12, color: '#0f172a' },
  filterSection: { marginBottom: 12 },
  filterLabel: { fontSize: 12, color: '#64748b', marginBottom: 6, fontWeight: 500 },
  filterChips: { display: 'flex', flexWrap: 'wrap', gap: 6 },
  chip: { padding: '4px 12px', border: '1.5px solid #e2e8f0', borderRadius: 50, fontSize: 12, fontWeight: 500, cursor: 'pointer', background: '#fff', color: '#64748b', transition: 'all 0.15s', fontFamily: 'Inter, sans-serif' },
  chipActive: { background: '#10b981', color: '#fff', borderColor: '#10b981' },
  stationList: { flex: 1, overflowY: 'auto', padding: '12px' },
  listHeader: { marginBottom: 12 },
  listTitle: { fontSize: 13, fontWeight: 600, color: '#64748b' },
  stationCard: { background: '#fff', border: '1.5px solid #e2e8f0', borderRadius: 12, padding: '14px', marginBottom: 8, cursor: 'pointer', transition: 'all 0.15s' },
  stationCardActive: { borderColor: '#10b981', boxShadow: '0 0 0 3px rgba(16,185,129,0.12)' },
  stationCardHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  stationName: { fontWeight: 600, fontSize: 13, color: '#0f172a', marginBottom: 2 },
  stationAddress: { fontSize: 11, color: '#94a3b8', lineHeight: 1.4 },
  stationMeta: { display: 'flex', flexWrap: 'wrap', gap: 8 },
  rating: { fontSize: 11, color: '#64748b' },
  distance: { fontSize: 11, color: '#64748b' },
  wait: { fontSize: 11, color: '#f59e0b' },
  price: { fontSize: 11, color: '#10b981', fontWeight: 600 },
  badgeGreen: { background: '#d1fae5', color: '#065f46', fontSize: 11, padding: '2px 8px', borderRadius: 50, fontWeight: 600, whiteSpace: 'nowrap' },
  badgeOrange: { background: '#fef3c7', color: '#92400e', fontSize: 11, padding: '2px 8px', borderRadius: 50, fontWeight: 600, whiteSpace: 'nowrap' },
  badgeRed: { background: '#fee2e2', color: '#991b1b', fontSize: 11, padding: '2px 8px', borderRadius: 50, fontWeight: 600, whiteSpace: 'nowrap' },
  mapContainer: { flex: 1, position: 'relative' },
  mapPlaceholder: { height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' },
  empty: { textAlign: 'center', padding: '40px 20px', color: '#64748b' },
};

export default DashboardPage;
