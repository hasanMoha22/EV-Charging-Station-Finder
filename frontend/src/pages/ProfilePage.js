import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const ProfilePage = () => {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div style={{ maxWidth: 600, margin: '0 auto', padding: '24px' }}>
      <h1 style={{ fontSize: 26, fontWeight: 700, marginBottom: 24 }}>👤 My Profile</h1>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="card-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 24 }}>
            <div style={{
              width: 72, height: 72, background: 'linear-gradient(135deg, #10b981, #059669)',
              borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 28, color: '#fff', fontWeight: 700,
            }}>
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </div>
            <div>
              <h2 style={{ fontWeight: 700, fontSize: 20 }}>{user?.firstName} {user?.lastName}</h2>
              <p style={{ color: '#64748b' }}>{user?.email}</p>
              {isAdmin && (
                <span style={{ background: '#fef3c7', color: '#92400e', fontSize: 12, padding: '2px 10px', borderRadius: 50, fontWeight: 600 }}>
                  Admin
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'grid', gap: 16 }}>
            <ProfileField label="First Name" value={user?.firstName} />
            <ProfileField label="Last Name" value={user?.lastName} />
            <ProfileField label="Email" value={user?.email} />
            {user?.phoneNumber && <ProfileField label="Phone" value={user.phoneNumber} />}
            <ProfileField label="Role" value={user?.role} />
            <ProfileField label="Member Since" value={user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'} />
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <button className="btn btn-secondary" onClick={() => navigate('/bookings')}>
          📅 View My Bookings
        </button>
        {isAdmin && (
          <button className="btn btn-secondary" onClick={() => navigate('/admin')}>
            ⚙️ Admin Dashboard
          </button>
        )}
        <button className="btn btn-danger" onClick={handleLogout}>
          🚪 Sign Out
        </button>
      </div>
    </div>
  );
};

const ProfileField = ({ label, value }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid #f1f5f9' }}>
    <span style={{ fontSize: 13, color: '#94a3b8', fontWeight: 500 }}>{label}</span>
    <span style={{ fontSize: 14, fontWeight: 500, color: '#0f172a' }}>{value || '—'}</span>
  </div>
);

export default ProfilePage;
