import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { bookingsAPI } from '../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/common/LoadingSpinner';

const STATUS_COLORS = {
  CONFIRMED: { bg: '#d1fae5', color: '#065f46' },
  ACTIVE:    { bg: '#dbeafe', color: '#1e40af' },
  COMPLETED: { bg: '#f1f5f9', color: '#475569' },
  CANCELLED: { bg: '#fee2e2', color: '#991b1b' },
  PENDING:   { bg: '#fef3c7', color: '#92400e' },
  NO_SHOW:   { bg: '#fce7f3', color: '#9d174d' },
};

const BookingsPage = () => {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [cancelModal, setCancelModal] = useState(null); // booking to cancel
  const [cancelReason, setCancelReason] = useState('');
  const [cancelLoading, setCancelLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('upcoming'); // 'upcoming' | 'past'

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await bookingsAPI.getMyBookings(page, 10);
      const data = res.data.data;
      setBookings(data.content || []);
      setTotalPages(data.totalPages || 0);
    } catch {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { loadBookings(); }, [loadBookings]);

  const handleCancel = async () => {
    if (!cancelModal) return;
    setCancelLoading(true);
    try {
      await bookingsAPI.cancel(cancelModal.id, cancelReason);
      toast.success('Booking cancelled successfully');
      setCancelModal(null);
      setCancelReason('');
      loadBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cancellation failed');
    } finally {
      setCancelLoading(false);
    }
  };

  const now = new Date();
  const upcoming = bookings.filter(b =>
    ['CONFIRMED', 'PENDING', 'ACTIVE'].includes(b.status) &&
    new Date(b.endTime) > now
  );
  const past = bookings.filter(b =>
    ['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(b.status) ||
    new Date(b.endTime) <= now
  );

  const displayed = activeTab === 'upcoming' ? upcoming : past;

  const canCancel = (booking) => {
    const start = new Date(booking.startTime);
    const hourFromNow = new Date(now.getTime() + 60 * 60 * 1000);
    return ['CONFIRMED', 'PENDING'].includes(booking.status) && start > hourFromNow;
  };

  const formatDT = (dt) => new Date(dt).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });

  const getDuration = (start, end) => {
    const mins = (new Date(end) - new Date(start)) / 60000;
    const hrs = Math.floor(mins / 60);
    const remaining = mins % 60;
    return hrs > 0 ? `${hrs}h ${remaining > 0 ? remaining + 'm' : ''}` : `${mins}m`;
  };

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: '24px' }}>
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 4 }}>📅 My Bookings</h1>
        <p style={{ color: '#64748b' }}>Manage your EV charging reservations</p>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 24, borderBottom: '1px solid #e2e8f0', paddingBottom: 0 }}>
        {[
          { key: 'upcoming', label: `Upcoming (${upcoming.length})` },
          { key: 'past', label: `Past (${past.length})` },
        ].map(({ key, label }) => (
          <button key={key} onClick={() => setActiveTab(key)}
            style={{
              padding: '10px 20px', border: 'none', background: 'none', cursor: 'pointer',
              fontSize: 14, fontWeight: 600, fontFamily: 'Inter, sans-serif',
              color: activeTab === key ? '#10b981' : '#64748b',
              borderBottom: activeTab === key ? '2px solid #10b981' : '2px solid transparent',
              marginBottom: '-1px', transition: 'all 0.15s',
            }}>
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingSpinner fullPage={false} text="Loading bookings..." />
      ) : displayed.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <p style={{ fontSize: 48, marginBottom: 16 }}>
            {activeTab === 'upcoming' ? '📋' : '🗂️'}
          </p>
          <h3 style={{ color: '#0f172a', marginBottom: 8 }}>
            {activeTab === 'upcoming' ? 'No upcoming bookings' : 'No past bookings'}
          </h3>
          <p style={{ color: '#64748b', marginBottom: 24 }}>
            {activeTab === 'upcoming' ? 'Book a charging slot to get started.' : 'Your completed bookings will appear here.'}
          </p>
          {activeTab === 'upcoming' && (
            <button className="btn btn-primary" onClick={() => navigate('/dashboard')}>
              Find a Station →
            </button>
          )}
        </div>
      ) : (
        <div>
          {displayed.map(booking => {
            const statusStyle = STATUS_COLORS[booking.status] || STATUS_COLORS.PENDING;
            return (
              <div key={booking.id} className="card" style={{ marginBottom: 16, transition: 'box-shadow 0.2s' }}>
                <div className="card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                    {/* Left: Info */}
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                        <h3 style={{ fontSize: 16, fontWeight: 600 }}>{booking.stationName}</h3>
                        <span style={{
                          background: statusStyle.bg, color: statusStyle.color,
                          fontSize: 11, padding: '2px 10px', borderRadius: 50, fontWeight: 600,
                        }}>
                          {booking.status}
                        </span>
                      </div>
                      <p style={{ color: '#64748b', fontSize: 13, marginBottom: 12 }}>
                        📍 {booking.stationAddress}
                      </p>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12 }}>
                        <InfoItem icon="🕐" label="Start" value={formatDT(booking.startTime)} />
                        <InfoItem icon="🕔" label="End" value={formatDT(booking.endTime)} />
                        <InfoItem icon="⏱️" label="Duration" value={getDuration(booking.startTime, booking.endTime)} />
                        <InfoItem icon="⚡" label="Charger" value={booking.chargerType?.replace('_', ' ')} />
                        {booking.vehicleModel && <InfoItem icon="🚗" label="Vehicle" value={booking.vehicleModel} />}
                        {booking.estimatedCost && <InfoItem icon="💰" label="Est. Cost" value={`$${booking.estimatedCost}`} />}
                      </div>
                    </div>

                    {/* Right: Confirmation + Actions */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10 }}>
                      <div style={{ textAlign: 'center', background: '#f8fafc', borderRadius: 10, padding: '12px 16px', border: '1.5px dashed #e2e8f0' }}>
                        <p style={{ fontSize: 10, color: '#94a3b8', marginBottom: 2, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Confirmation</p>
                        <p style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: 16, color: '#0f172a', letterSpacing: 1 }}>
                          {booking.confirmationCode}
                        </p>
                      </div>

                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-secondary btn-sm"
                          onClick={() => navigate(`/stations/${booking.stationId}`)}>
                          View Station
                        </button>
                        {canCancel(booking) && (
                          <button className="btn btn-danger btn-sm"
                            onClick={() => setCancelModal(booking)}>
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {booking.notes && (
                    <div style={{ marginTop: 12, padding: '10px 14px', background: '#f8fafc', borderRadius: 8, fontSize: 13, color: '#475569' }}>
                      📝 {booking.notes}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 24 }}>
              <button className="btn btn-secondary btn-sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>← Prev</button>
              <span style={{ padding: '6px 14px', fontSize: 13, color: '#64748b' }}>Page {page + 1} of {totalPages}</span>
              <button className="btn btn-secondary btn-sm" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>Next →</button>
            </div>
          )}
        </div>
      )}

      {/* Cancel Modal */}
      {cancelModal && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <h3 style={{ fontWeight: 700, marginBottom: 8 }}>Cancel Booking</h3>
            <p style={{ color: '#64748b', fontSize: 14, marginBottom: 20 }}>
              Cancel your booking at <strong>{cancelModal.stationName}</strong> on{' '}
              <strong>{formatDT(cancelModal.startTime)}</strong>?
            </p>
            <div className="form-group">
              <label className="form-label">Reason (optional)</label>
              <textarea className="form-control" rows={3} placeholder="Why are you cancelling?"
                value={cancelReason} onChange={e => setCancelReason(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => { setCancelModal(null); setCancelReason(''); }}>
                Keep Booking
              </button>
              <button className="btn btn-danger" onClick={handleCancel} disabled={cancelLoading}>
                {cancelLoading ? '⏳ Cancelling...' : 'Yes, Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const InfoItem = ({ icon, label, value }) => (
  <div>
    <p style={{ fontSize: 11, color: '#94a3b8', marginBottom: 1 }}>{label}</p>
    <p style={{ fontSize: 13, fontWeight: 500, color: '#0f172a' }}>{icon} {value}</p>
  </div>
);

const styles = {
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: 24,
  },
  modal: {
    background: '#fff', borderRadius: 16, padding: 28,
    width: '100%', maxWidth: 460, boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
  },
};

export default BookingsPage;
