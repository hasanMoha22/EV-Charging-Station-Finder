import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { stationsAPI } from '../services/api';
import toast from 'react-hot-toast';
import LoadingSpinner from '../components/common/LoadingSpinner';

const EMPTY_FORM = {
  name: '', address: '', latitude: '', longitude: '',
  description: '', imageUrl: '', totalSlots: 4,
  supportsCCS: false, supportsCHAdeMO: false, supportsType2: true,
  supportsLevel2: false, supportsDCFast: false,
  pricePerHour: '', pricePerKwh: '', operatingHours: '24/7', amenities: '',
};

const AdminStationsPage = () => {
  const navigate = useNavigate();
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'create' | 'edit'
  const [editing, setEditing] = useState(null); // station being edited
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const loadStations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await stationsAPI.getAll(page, 15);
      const data = res.data.data;
      setStations(data.content || []);
      setTotalPages(data.totalPages || 0);
    } catch {
      toast.error('Failed to load stations');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { loadStations(); }, [loadStations]);

  const openCreate = () => { setForm(EMPTY_FORM); setEditing(null); setModal('create'); };

  const openEdit = (station) => {
    setEditing(station);
    setForm({
      name: station.name, address: station.address,
      latitude: station.latitude, longitude: station.longitude,
      description: station.description || '', imageUrl: station.imageUrl || '',
      totalSlots: station.totalSlots,
      supportsCCS: station.supportsCCS, supportsCHAdeMO: station.supportsCHAdeMO,
      supportsType2: station.supportsType2, supportsLevel2: station.supportsLevel2,
      supportsDCFast: station.supportsDCFast,
      pricePerHour: station.pricePerHour || '', pricePerKwh: station.pricePerKwh || '',
      operatingHours: station.operatingHours || '24/7', amenities: station.amenities || '',
    });
    setModal('edit');
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name || !form.address || !form.latitude || !form.longitude) {
      toast.error('Please fill in all required fields');
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      latitude: parseFloat(form.latitude),
      longitude: parseFloat(form.longitude),
      totalSlots: parseInt(form.totalSlots),
      pricePerHour: form.pricePerHour ? parseFloat(form.pricePerHour) : null,
      pricePerKwh: form.pricePerKwh ? parseFloat(form.pricePerKwh) : null,
    };
    try {
      if (modal === 'create') {
        await stationsAPI.create(payload);
        toast.success('Station created successfully!');
      } else {
        await stationsAPI.update(editing.id, payload);
        toast.success('Station updated!');
      }
      setModal(null);
      loadStations();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      await stationsAPI.delete(deleteConfirm.id);
      toast.success('Station deactivated');
      setDeleteConfirm(null);
      loadStations();
    } catch {
      toast.error('Delete failed');
    }
  };

  const Field = ({ label, name, type = 'text', required, placeholder }) => (
    <div className="form-group">
      <label className="form-label">{label}{required && ' *'}</label>
      <input type={type} className="form-control" placeholder={placeholder}
        value={form[name]} required={required}
        onChange={e => setForm({ ...form, [name]: e.target.value })} />
    </div>
  );

  const CheckBox = ({ label, name }) => (
    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 14, color: '#475569' }}>
      <input type="checkbox" checked={form[name]}
        onChange={e => setForm({ ...form, [name]: e.target.checked })}
        style={{ width: 16, height: 16, accentColor: '#10b981' }} />
      {label}
    </label>
  );

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/admin')} style={{ marginBottom: 8 }}>← Dashboard</button>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>🏗️ Manage Stations</h1>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>➕ Add New Station</button>
      </div>

      {/* Stations Table */}
      <div className="card">
        {loading ? (
          <div style={{ padding: 40 }}><LoadingSpinner fullPage={false} text="Loading stations..." /></div>
        ) : stations.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <p style={{ fontSize: 40 }}>⚡</p>
            <h3 style={{ marginBottom: 8 }}>No stations yet</h3>
            <button className="btn btn-primary" onClick={openCreate}>Add Your First Station</button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Station</th>
                  <th>Slots</th>
                  <th>Chargers</th>
                  <th>Rating</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {stations.map(station => (
                  <tr key={station.id}>
                    <td>
                      <p style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{station.name}</p>
                      <p style={{ fontSize: 12, color: '#94a3b8' }}>{station.address.substring(0, 40)}...</p>
                    </td>
                    <td>
                      <span style={{ fontWeight: 600, color: station.availableSlots > 0 ? '#10b981' : '#ef4444' }}>
                        {station.availableSlots}
                      </span>
                      <span style={{ color: '#94a3b8' }}>/{station.totalSlots}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {station.supportsCCS && <Tag>CCS</Tag>}
                        {station.supportsCHAdeMO && <Tag>CHAdeMO</Tag>}
                        {station.supportsType2 && <Tag>Type2</Tag>}
                        {station.supportsLevel2 && <Tag>L2</Tag>}
                        {station.supportsDCFast && <Tag>DC</Tag>}
                      </div>
                    </td>
                    <td>
                      {station.averageRating > 0
                        ? <span>⭐ {station.averageRating.toFixed(1)}</span>
                        : <span style={{ color: '#94a3b8' }}>—</span>}
                    </td>
                    <td>
                      <span style={{
                        background: station.status === 'ACTIVE' ? '#d1fae5' : '#fee2e2',
                        color: station.status === 'ACTIVE' ? '#065f46' : '#991b1b',
                        fontSize: 11, padding: '2px 8px', borderRadius: 50, fontWeight: 600,
                      }}>
                        {station.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => navigate(`/stations/${station.id}`)}>View</button>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(station)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => setDeleteConfirm(station)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, padding: '16px', borderTop: '1px solid #f1f5f9' }}>
            <button className="btn btn-secondary btn-sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>← Prev</button>
            <span style={{ padding: '6px 14px', fontSize: 13, color: '#64748b' }}>Page {page + 1} of {totalPages}</span>
            <button className="btn btn-secondary btn-sm" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>Next →</button>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modal && (
        <div style={styles.overlay}>
          <div style={styles.modal}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontWeight: 700, fontSize: 18 }}>
                {modal === 'create' ? '➕ Add New Station' : '✏️ Edit Station'}
              </h3>
              <button onClick={() => setModal(null)} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: '#64748b' }}>✕</button>
            </div>

            <form onSubmit={handleSave} style={{ overflowY: 'auto', maxHeight: '70vh', paddingRight: 4 }}>
              <Field label="Station Name" name="name" required placeholder="e.g. Downtown EV Hub" />
              <Field label="Address" name="address" required placeholder="123 Main St, City, State" />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <Field label="Latitude" name="latitude" type="number" required placeholder="37.7749" />
                <Field label="Longitude" name="longitude" type="number" required placeholder="-122.4194" />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" rows={2} placeholder="Describe the station..."
                  value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                <Field label="Total Slots" name="totalSlots" type="number" required />
                <Field label="Price/Hour ($)" name="pricePerHour" type="number" placeholder="0.00" />
                <Field label="Price/kWh ($)" name="pricePerKwh" type="number" placeholder="0.00" />
              </div>

              <Field label="Operating Hours" name="operatingHours" placeholder="24/7" />
              <Field label="Amenities" name="amenities" placeholder="WiFi, Parking, Restroom (comma-separated)" />
              <Field label="Image URL" name="imageUrl" placeholder="https://..." />

              <div className="form-group">
                <label className="form-label">Supported Charger Types</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, background: '#f8fafc', padding: '12px', borderRadius: 8 }}>
                  <CheckBox label="CCS" name="supportsCCS" />
                  <CheckBox label="CHAdeMO" name="supportsCHAdeMO" />
                  <CheckBox label="Type 2" name="supportsType2" />
                  <CheckBox label="Level 2" name="supportsLevel2" />
                  <CheckBox label="DC Fast Charge" name="supportsDCFast" />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', paddingTop: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? '⏳ Saving...' : (modal === 'create' ? '✅ Create Station' : '💾 Save Changes')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteConfirm && (
        <div style={styles.overlay}>
          <div style={{ ...styles.modal, maxWidth: 400 }}>
            <h3 style={{ fontWeight: 700, marginBottom: 12 }}>⚠️ Deactivate Station</h3>
            <p style={{ color: '#64748b', marginBottom: 20 }}>
              Are you sure you want to deactivate <strong>{deleteConfirm.name}</strong>?
              Existing bookings will not be affected.
            </p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDelete}>Deactivate</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const Tag = ({ children }) => (
  <span style={{ background: '#e0e7ff', color: '#3730a3', fontSize: 10, padding: '1px 6px', borderRadius: 4, fontWeight: 600 }}>
    {children}
  </span>
);

const styles = {
  overlay: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: 24,
  },
  modal: {
    background: '#fff', borderRadius: 16, padding: 28,
    width: '100%', maxWidth: 600, boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
  },
};

export default AdminStationsPage;
