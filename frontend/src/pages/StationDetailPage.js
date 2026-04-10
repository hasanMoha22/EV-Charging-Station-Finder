import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { stationsAPI, bookingsAPI, reviewsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useStationWebSocket } from '../hooks/useWebSocket';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/common/LoadingSpinner';

const CHARGER_TYPES = ['CCS', 'CHAdeMO', 'TYPE2', 'LEVEL2', 'DC_FAST'];

const StationDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [station, setStation] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('book'); // 'book' | 'reviews'

  // Booking form
  const [booking, setBooking] = useState({
    startTime: '', endTime: '', chargerType: '', vehicleModel: '', notes: ''
  });
  const [bookingLoading, setBookingLoading] = useState(false);

  // Review form
  const [review, setReview] = useState({ rating: 5, comment: '' });
  const [reviewLoading, setReviewLoading] = useState(false);

  const loadStation = useCallback(async () => {
    try {
      const res = await stationsAPI.getById(id);
      setStation(res.data.data);
    } catch {
      toast.error('Station not found');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  const loadReviews = useCallback(async () => {
    try {
      const res = await reviewsAPI.getStationReviews(id);
      setReviews(res.data.data?.content || []);
    } catch {}
  }, [id]);

  useEffect(() => {
    loadStation();
    loadReviews();
  }, [loadStation, loadReviews]);

  // Real-time WebSocket updates
  useStationWebSocket(id, (update) => {
    setStation(prev => prev ? {
      ...prev,
      availableSlots: update.availableSlots,
      estimatedWaitMinutes: update.estimatedWaitMinutes,
    } : prev);
    toast('🔄 Slot availability updated!', { icon: 'ℹ️', duration: 2000 });
  });

  const handleBook = async (e) => {
    e.preventDefault();
    if (!booking.startTime || !booking.endTime || !booking.chargerType) {
      toast.error('Please fill in all required fields');
      return;
    }
    setBookingLoading(true);
    try {
      const res = await bookingsAPI.create({
        stationId: parseInt(id),
        startTime: new Date(booking.startTime).toISOString(),
        endTime: new Date(booking.endTime).toISOString(),
        chargerType: booking.chargerType,
        vehicleModel: booking.vehicleModel,
        notes: booking.notes,
      });
      toast.success(`✅ Booked! Code: ${res.data.data.confirmationCode}`);
      navigate('/bookings');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed');
    } finally {
      setBookingLoading(false);
    }
  };

  const handleReview = async (e) => {
    e.preventDefault();
    setReviewLoading(true);
    try {
      await reviewsAPI.create({ stationId: parseInt(id), ...review });
      toast.success('Review submitted!');
      setReview({ rating: 5, comment: '' });
      loadReviews();
      loadStation();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    } finally {
      setReviewLoading(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!station) return null;

  const availPct = station.availableSlots / station.totalSlots;
  const availColor = availPct > 0.5 ? '#10b981' : availPct > 0 ? '#f59e0b' : '#ef4444';

  const chargerSupport = [
    station.supportsCCS && 'CCS',
    station.supportsCHAdeMO && 'CHAdeMO',
    station.supportsType2 && 'Type 2',
    station.supportsLevel2 && 'Level 2',
    station.supportsDCFast && 'DC Fast',
  ].filter(Boolean);

  const amenitiesList = station.amenities ? station.amenities.split(',').map(a => a.trim()) : [];

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px' }}>
      {/* Back */}
      <button className="btn btn-secondary btn-sm" onClick={() => navigate('/dashboard')} style={{ marginBottom: 20 }}>
        ← Back to Map
      </button>

      {/* Station Header */}
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
                <h1 style={{ fontSize: 24, fontWeight: 700 }}>{station.name}</h1>
                <span style={{ background: station.status === 'ACTIVE' ? '#d1fae5' : '#fee2e2', color: station.status === 'ACTIVE' ? '#065f46' : '#991b1b', fontSize: 12, padding: '3px 10px', borderRadius: 50, fontWeight: 600 }}>
                  {station.status}
                </span>
              </div>
              <p style={{ color: '#64748b', marginBottom: 12 }}>📍 {station.address}</p>
              {station.description && <p style={{ color: '#475569', fontSize: 14, marginBottom: 12 }}>{station.description}</p>}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {chargerSupport.map(c => (
                  <span key={c} style={{ background: '#e0e7ff', color: '#3730a3', fontSize: 12, padding: '3px 10px', borderRadius: 50, fontWeight: 500 }}>⚡ {c}</span>
                ))}
                {amenitiesList.map(a => (
                  <span key={a} style={{ background: '#f1f5f9', color: '#475569', fontSize: 12, padding: '3px 10px', borderRadius: 50 }}>✓ {a}</span>
                ))}
              </div>
            </div>

            {/* Slot availability widget */}
            <div style={{ background: '#f8fafc', borderRadius: 12, padding: '20px 24px', textAlign: 'center', border: '1.5px solid #e2e8f0', minWidth: 160 }}>
              <p style={{ fontSize: 36, fontWeight: 700, color: availColor }}>{station.availableSlots}</p>
              <p style={{ fontSize: 13, color: '#64748b' }}>of {station.totalSlots} slots</p>
              <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>available now</p>
              {station.estimatedWaitMinutes > 0 && (
                <p style={{ fontSize: 12, color: '#f59e0b', marginTop: 8, fontWeight: 500 }}>
                  ⏱ ~{station.estimatedWaitMinutes}m wait
                </p>
              )}
            </div>
          </div>

          {/* Stats row */}
          <div style={{ display: 'flex', gap: 24, marginTop: 20, paddingTop: 20, borderTop: '1px solid #f1f5f9', flexWrap: 'wrap' }}>
            {station.pricePerHour && <div><p style={{ fontSize: 12, color: '#94a3b8' }}>Price/Hour</p><p style={{ fontWeight: 600, color: '#10b981' }}>${station.pricePerHour}</p></div>}
            {station.pricePerKwh && <div><p style={{ fontSize: 12, color: '#94a3b8' }}>Price/kWh</p><p style={{ fontWeight: 600, color: '#10b981' }}>${station.pricePerKwh}</p></div>}
            {station.operatingHours && <div><p style={{ fontSize: 12, color: '#94a3b8' }}>Hours</p><p style={{ fontWeight: 600 }}>{station.operatingHours}</p></div>}
            {station.averageRating > 0 && (
              <div>
                <p style={{ fontSize: 12, color: '#94a3b8' }}>Rating</p>
                <p style={{ fontWeight: 600 }}>⭐ {station.averageRating.toFixed(1)} ({station.totalReviews} reviews)</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20 }}>
        {['book', 'reviews'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            style={{ padding: '10px 20px', border: 'none', borderRadius: 8, cursor: 'pointer', fontFamily: 'Inter, sans-serif', fontSize: 14, fontWeight: 500, transition: 'all 0.15s',
              background: tab === t ? '#10b981' : '#fff', color: tab === t ? '#fff' : '#64748b',
              boxShadow: tab === t ? '0 2px 8px rgba(16,185,129,0.3)' : 'none',
              border: tab === t ? 'none' : '1.5px solid #e2e8f0',
            }}>
            {t === 'book' ? '📅 Book a Slot' : `⭐ Reviews (${reviews.length})`}
          </button>
        ))}
      </div>

      {/* Book Tab */}
      {tab === 'book' && (
        <div className="card">
          <div className="card-header"><h3 style={{ fontSize: 16, fontWeight: 600 }}>Reserve a Charging Slot</h3></div>
          <div className="card-body">
            <form onSubmit={handleBook}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label">Start Time *</label>
                  <input type="datetime-local" className="form-control"
                    value={booking.startTime} min={new Date().toISOString().slice(0, 16)}
                    onChange={e => setBooking({ ...booking, startTime: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">End Time *</label>
                  <input type="datetime-local" className="form-control"
                    value={booking.endTime} min={booking.startTime || new Date().toISOString().slice(0, 16)}
                    onChange={e => setBooking({ ...booking, endTime: e.target.value })} />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Charger Type *</label>
                <select className="form-control" value={booking.chargerType}
                  onChange={e => setBooking({ ...booking, chargerType: e.target.value })}>
                  <option value="">Select charger type...</option>
                  {CHARGER_TYPES.filter(t => {
                    if (t === 'CCS' && !station.supportsCCS) return false;
                    if (t === 'CHAdeMO' && !station.supportsCHAdeMO) return false;
                    if (t === 'TYPE2' && !station.supportsType2) return false;
                    if (t === 'LEVEL2' && !station.supportsLevel2) return false;
                    if (t === 'DC_FAST' && !station.supportsDCFast) return false;
                    return true;
                  }).map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Vehicle Model (optional)</label>
                <input className="form-control" placeholder="e.g. Tesla Model 3"
                  value={booking.vehicleModel}
                  onChange={e => setBooking({ ...booking, vehicleModel: e.target.value })} />
              </div>

              <div className="form-group">
                <label className="form-label">Notes (optional)</label>
                <textarea className="form-control" rows={3} placeholder="Any special requirements..."
                  value={booking.notes}
                  onChange={e => setBooking({ ...booking, notes: e.target.value })} />
              </div>

              {station.pricePerHour && booking.startTime && booking.endTime && (
                <div style={{ background: '#f0fdf4', borderRadius: 8, padding: '12px 16px', marginBottom: 16, border: '1px solid #bbf7d0' }}>
                  <p style={{ fontSize: 13, color: '#065f46' }}>
                    💰 Estimated cost: <strong>
                      ${(station.pricePerHour * ((new Date(booking.endTime) - new Date(booking.startTime)) / 3600000)).toFixed(2)}
                    </strong>
                  </p>
                </div>
              )}

              <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={bookingLoading || station.status !== 'ACTIVE'}>
                {bookingLoading ? '⏳ Processing...' : station.availableSlots > 0 ? '✅ Confirm Booking' : '📋 Join Waitlist'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Reviews Tab */}
      {tab === 'reviews' && (
        <div>
          {/* Leave a review */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="card-header"><h3 style={{ fontSize: 16, fontWeight: 600 }}>Leave a Review</h3></div>
            <div className="card-body">
              <form onSubmit={handleReview}>
                <div className="form-group">
                  <label className="form-label">Rating</label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {[1, 2, 3, 4, 5].map(r => (
                      <button key={r} type="button"
                        onClick={() => setReview({ ...review, rating: r })}
                        style={{ fontSize: 28, background: 'none', border: 'none', cursor: 'pointer', opacity: r <= review.rating ? 1 : 0.3, transition: 'opacity 0.15s' }}>
                        ⭐
                      </button>
                    ))}
                    <span style={{ color: '#64748b', fontSize: 14, alignSelf: 'center' }}>{review.rating}/5</span>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Comment (optional)</label>
                  <textarea className="form-control" rows={3} placeholder="Share your experience..."
                    value={review.comment} onChange={e => setReview({ ...review, comment: e.target.value })} />
                </div>
                <button type="submit" className="btn btn-primary" disabled={reviewLoading}>
                  {reviewLoading ? '⏳ Submitting...' : '📝 Submit Review'}
                </button>
              </form>
            </div>
          </div>

          {/* Review list */}
          {reviews.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>
              <p style={{ fontSize: 32 }}>💬</p>
              <p>No reviews yet. Be the first to review!</p>
            </div>
          ) : (
            reviews.map(r => (
              <div key={r.id} className="card" style={{ marginBottom: 12 }}>
                <div className="card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <p style={{ fontWeight: 600, marginBottom: 2 }}>{r.userName}</p>
                      <p style={{ fontSize: 14, color: '#f59e0b' }}>{'⭐'.repeat(r.rating)}</p>
                    </div>
                    <p style={{ fontSize: 12, color: '#94a3b8' }}>
                      {new Date(r.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  {r.comment && <p style={{ color: '#475569', fontSize: 14, marginTop: 8 }}>{r.comment}</p>}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default StationDetailPage;
