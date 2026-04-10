import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { adminAPI } from '../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/common/LoadingSpinner';

const PIE_COLORS = { CONFIRMED: '#10b981', CANCELLED: '#ef4444', COMPLETED: '#6366f1', ACTIVE: '#f59e0b' };

const AdminDashboardPage = () => {
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await adminAPI.getAnalytics();
        setAnalytics(res.data.data);
      } catch {
        toast.error('Failed to load analytics');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <LoadingSpinner />;
  if (!analytics) return null;

  // Prepare chart data
  const barData = Object.entries(analytics.bookingsByDay || {}).map(([day, count]) => ({
    day: new Date(day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    bookings: count,
  })).reverse();

  const pieData = Object.entries(analytics.bookingsByStatus || {}).map(([status, count]) => ({
    name: status, value: count, color: PIE_COLORS[status] || '#94a3b8',
  })).filter(d => d.value > 0);

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 4 }}>⚙️ Admin Dashboard</h1>
          <p style={{ color: '#64748b' }}>Platform analytics and management</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-secondary" onClick={() => navigate('/admin/stations')}>
            🏗️ Manage Stations
          </button>
          <button className="btn btn-secondary" onClick={() => navigate('/bookings')}>
            📅 All Bookings
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16, marginBottom: 28 }}>
        <KpiCard icon="🏗️" label="Total Stations" value={analytics.totalStations} sub={`${analytics.activeStations} active`} color="#10b981" />
        <KpiCard icon="📅" label="Total Bookings" value={analytics.totalBookings} sub={`${analytics.confirmedBookings} confirmed`} color="#6366f1" />
        <KpiCard icon="👥" label="Registered Users" value={analytics.totalUsers} sub="verified members" color="#f59e0b" />
        <KpiCard icon="💰" label="Total Revenue" value={`$${(analytics.totalRevenue || 0).toFixed(2)}`} sub="from completed" color="#10b981" />
        <KpiCard icon="❌" label="Cancellations" value={analytics.cancelledBookings} sub={`${analytics.totalBookings > 0 ? ((analytics.cancelledBookings / analytics.totalBookings) * 100).toFixed(1) : 0}% rate`} color="#ef4444" />
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 20, marginBottom: 28 }}>
        {/* Bar Chart: Bookings by day */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontWeight: 600, fontSize: 15 }}>📈 Bookings — Last 7 Days</h3>
          </div>
          <div className="card-body">
            {barData.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>No booking data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={barData} margin={{ top: 5, right: 10, bottom: 5, left: 0 }}>
                  <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13 }} />
                  <Bar dataKey="bookings" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Pie Chart: Bookings by status */}
        <div className="card">
          <div className="card-header">
            <h3 style={{ fontWeight: 600, fontSize: 15 }}>🍩 Status Breakdown</h3>
          </div>
          <div className="card-body">
            {pieData.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 40, color: '#94a3b8' }}>No data yet</div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                    paddingAngle={3} dataKey="value">
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => [v, 'Bookings']} contentStyle={{ borderRadius: 8, fontSize: 13 }} />
                  <Legend iconType="circle" iconSize={10} wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="card">
        <div className="card-header">
          <h3 style={{ fontWeight: 600, fontSize: 15 }}>⚡ Quick Actions</h3>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={() => navigate('/admin/stations')}>
              ➕ Add New Station
            </button>
            <button className="btn btn-secondary" onClick={() => navigate('/admin/stations')}>
              📋 View All Stations
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const KpiCard = ({ icon, label, value, sub, color }) => (
  <div className="card">
    <div className="card-body" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <div style={{ width: 36, height: 36, background: color + '18', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>
          {icon}
        </div>
        <p style={{ fontSize: 12, color: '#94a3b8', fontWeight: 500 }}>{label}</p>
      </div>
      <p style={{ fontSize: 26, fontWeight: 700, color: '#0f172a', lineHeight: 1 }}>{value}</p>
      <p style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>{sub}</p>
    </div>
  </div>
);

export default AdminDashboardPage;
