import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Navbar = () => {
  const { user, logout, isAdmin, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

  if (!isAuthenticated) return null;

  return (
    <nav style={styles.nav}>
      <div style={styles.container}>
        {/* Logo */}
        <Link to="/dashboard" style={styles.logo}>
          <span style={styles.logoIcon}>⚡</span>
          <span style={styles.logoText}>EV<span style={{ color: '#10b981' }}>Charge</span></span>
        </Link>

        {/* Desktop Nav Links */}
        <div style={styles.links}>
          <NavLink to="/dashboard" active={isActive('/dashboard')} label="🗺️ Map" />
          <NavLink to="/bookings" active={isActive('/bookings')} label="📅 Bookings" />
          {isAdmin && <NavLink to="/admin" active={isActive('/admin')} label="⚙️ Admin" />}
        </div>

        {/* User Menu */}
        <div style={styles.userMenu}>
          <Link to="/profile" style={styles.userBadge}>
            <div style={styles.avatar}>
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </div>
            <span style={styles.userName}>{user?.firstName}</span>
          </Link>
          {isAdmin && (
            <span style={styles.adminBadge}>Admin</span>
          )}
          <button onClick={handleLogout} style={styles.logoutBtn}>
            Sign Out
          </button>
        </div>

        {/* Mobile hamburger */}
        <button style={styles.hamburger} onClick={() => setMobileOpen(!mobileOpen)}>
          {mobileOpen ? '✕' : '☰'}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div style={styles.mobileMenu}>
          <Link to="/dashboard" style={styles.mobileLink} onClick={() => setMobileOpen(false)}>🗺️ Map</Link>
          <Link to="/bookings" style={styles.mobileLink} onClick={() => setMobileOpen(false)}>📅 Bookings</Link>
          {isAdmin && <Link to="/admin" style={styles.mobileLink} onClick={() => setMobileOpen(false)}>⚙️ Admin</Link>}
          <button onClick={handleLogout} style={{ ...styles.mobileLink, background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
            🚪 Sign Out
          </button>
        </div>
      )}
    </nav>
  );
};

const NavLink = ({ to, active, label }) => (
  <Link to={to} style={{ ...styles.link, ...(active ? styles.linkActive : {}) }}>
    {label}
    {active && <div style={styles.linkUnderline} />}
  </Link>
);

const styles = {
  nav: {
    background: '#ffffff',
    borderBottom: '1px solid #e2e8f0',
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    position: 'sticky',
    top: 0,
    zIndex: 1000,
  },
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '0 24px',
    height: '64px',
    display: 'flex',
    alignItems: 'center',
    gap: '32px',
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    textDecoration: 'none',
    fontFamily: "'Space Grotesk', sans-serif",
    fontWeight: 700,
    fontSize: '20px',
    color: '#0f172a',
  },
  logoIcon: { fontSize: '22px' },
  logoText: { letterSpacing: '-0.5px' },
  links: {
    display: 'flex',
    gap: '4px',
    flex: 1,
  },
  link: {
    position: 'relative',
    padding: '8px 14px',
    borderRadius: '8px',
    textDecoration: 'none',
    fontSize: '14px',
    fontWeight: 500,
    color: '#64748b',
    transition: 'all 0.15s',
  },
  linkActive: { color: '#10b981', background: '#f0fdf4' },
  linkUnderline: {
    position: 'absolute',
    bottom: 0, left: '50%',
    transform: 'translateX(-50%)',
    width: '16px', height: '2px',
    background: '#10b981',
    borderRadius: '1px',
  },
  userMenu: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    marginLeft: 'auto',
  },
  userBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    textDecoration: 'none',
    color: '#0f172a',
    padding: '6px 10px',
    borderRadius: '8px',
    transition: 'background 0.15s',
  },
  avatar: {
    width: '32px', height: '32px',
    background: '#10b981',
    color: 'white',
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '13px',
    fontWeight: 600,
  },
  userName: { fontSize: '14px', fontWeight: 500 },
  adminBadge: {
    background: '#fef3c7',
    color: '#92400e',
    fontSize: '11px',
    fontWeight: 600,
    padding: '2px 8px',
    borderRadius: '50px',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
  },
  logoutBtn: {
    background: 'none',
    border: '1.5px solid #e2e8f0',
    color: '#64748b',
    padding: '7px 14px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 500,
    fontFamily: "'Inter', sans-serif",
    transition: 'all 0.15s',
  },
  hamburger: {
    display: 'none',
    background: 'none',
    border: 'none',
    fontSize: '20px',
    cursor: 'pointer',
    marginLeft: 'auto',
  },
  mobileMenu: {
    display: 'flex',
    flexDirection: 'column',
    padding: '12px 24px 16px',
    borderTop: '1px solid #e2e8f0',
    background: '#fff',
  },
  mobileLink: {
    padding: '12px 0',
    fontSize: '15px',
    color: '#0f172a',
    textDecoration: 'none',
    borderBottom: '1px solid #f1f5f9',
  },
};

export default Navbar;
