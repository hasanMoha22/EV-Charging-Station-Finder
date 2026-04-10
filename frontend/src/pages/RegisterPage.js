import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const RegisterPage = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '', password: '', confirmPassword: '', phoneNumber: ''
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errors[e.target.name]) setErrors({ ...errors, [e.target.name]: '' });
  };

  const validate = () => {
    const errs = {};
    if (!form.firstName || form.firstName.length < 2) errs.firstName = 'First name must be at least 2 characters';
    if (!form.lastName || form.lastName.length < 2) errs.lastName = 'Last name must be at least 2 characters';
    if (!form.email || !/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Valid email required';
    if (!form.password || form.password.length < 8) errs.password = 'Password must be at least 8 characters';
    if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setLoading(true);
    try {
      const { confirmPassword, ...registerData } = form;
      const user = await register(registerData);
      toast.success(`Welcome, ${user.firstName}! Account created.`);
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.header}>
          <div style={styles.logo}>⚡</div>
          <h1 style={styles.title}>Create account</h1>
          <p style={styles.subtitle}>Join the EV Charging community</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-group">
              <label className="form-label">First Name</label>
              <input name="firstName" value={form.firstName} onChange={handleChange}
                className="form-control" placeholder="John" />
              {errors.firstName && <span style={styles.error}>{errors.firstName}</span>}
            </div>
            <div className="form-group">
              <label className="form-label">Last Name</label>
              <input name="lastName" value={form.lastName} onChange={handleChange}
                className="form-control" placeholder="Doe" />
              {errors.lastName && <span style={styles.error}>{errors.lastName}</span>}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input type="email" name="email" value={form.email} onChange={handleChange}
              className="form-control" placeholder="you@example.com" />
            {errors.email && <span style={styles.error}>{errors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Phone Number (optional)</label>
            <input type="tel" name="phoneNumber" value={form.phoneNumber} onChange={handleChange}
              className="form-control" placeholder="+1234567890" />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input type="password" name="password" value={form.password} onChange={handleChange}
              className="form-control" placeholder="At least 8 characters" />
            {errors.password && <span style={styles.error}>{errors.password}</span>}
          </div>

          <div className="form-group">
            <label className="form-label">Confirm Password</label>
            <input type="password" name="confirmPassword" value={form.confirmPassword}
              onChange={handleChange} className="form-control" placeholder="Repeat password" />
            {errors.confirmPassword && <span style={styles.error}>{errors.confirmPassword}</span>}
          </div>

          <button type="submit" className="btn btn-primary btn-full btn-lg"
            disabled={loading} style={{ marginTop: 4 }}>
            {loading ? '⏳ Creating account...' : '🚀 Create Account'}
          </button>
        </form>

        <p style={styles.footer}>
          Already have an account?{' '}
          <Link to="/login" style={styles.link}>Sign in</Link>
        </p>
      </div>
    </div>
  );
};

const styles = {
  page: {
    minHeight: '100vh', display: 'flex', alignItems: 'center',
    justifyContent: 'center', padding: '24px',
    background: 'linear-gradient(135deg, #f0fdf4 0%, #e0f2fe 100%)',
  },
  card: {
    background: '#ffffff', borderRadius: '20px', padding: '40px',
    width: '100%', maxWidth: '480px',
    boxShadow: '0 20px 60px rgba(0,0,0,0.1)',
  },
  header: { textAlign: 'center', marginBottom: '28px' },
  logo: { fontSize: '44px', marginBottom: '12px' },
  title: { fontFamily: "'Space Grotesk', sans-serif", fontSize: '26px', fontWeight: 700, color: '#0f172a', marginBottom: '6px' },
  subtitle: { color: '#64748b', fontSize: '15px' },
  error: { display: 'block', color: '#ef4444', fontSize: '12px', marginTop: '4px' },
  footer: { textAlign: 'center', marginTop: '24px', color: '#64748b', fontSize: '14px' },
  link: { color: '#10b981', fontWeight: 600, textDecoration: 'none' },
};

export default RegisterPage;
