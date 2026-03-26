import { useState } from 'react';
import { monitorsAPI } from '../api/axios';

const defaultForm = { name: '', url: '', interval: '5', notifyEmail: '' };

export default function AddMonitorModal({ onClose, onCreated }) {
  const [form, setForm]   = useState(defaultForm);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError('Monitor name is required.');
    if (!form.url.trim()) return setError('URL is required.');
    if (!/^https?:\/\/.+/.test(form.url)) return setError('URL must start with http:// or https://');

    setLoading(true);
    try {
      const { data } = await monitorsAPI.create({
        name: form.name.trim(),
        url: form.url.trim(),
        interval: parseInt(form.interval),
        notifyEmail: form.notifyEmail.trim() || undefined,
      });
      onCreated(data.monitor);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create monitor. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 className="modal-title">Add New Monitor</h2>
          <button className="modal-close" onClick={onClose} id="close-modal-btn">✕</button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} id="add-monitor-form">
          <div className="form-group">
            <label className="form-label" htmlFor="monitor-name">Monitor Name</label>
            <input
              id="monitor-name"
              className="form-input"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="My Website"
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="monitor-url">URL to Monitor</label>
            <input
              id="monitor-url"
              className="form-input"
              name="url"
              value={form.url}
              onChange={handleChange}
              placeholder="https://example.com"
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="monitor-interval">Check Every</label>
            <select id="monitor-interval" className="form-input" name="interval" value={form.interval} onChange={handleChange}>
              <option value="1">1 minute</option>
              <option value="3">3 minutes</option>
              <option value="5">5 minutes</option>
              <option value="10">10 minutes</option>
              <option value="15">15 minutes</option>
              <option value="30">30 minutes</option>
              <option value="60">60 minutes</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="monitor-notify">Alert Email (optional)</label>
            <input
              id="monitor-notify"
              className="form-input"
              name="notifyEmail"
              type="email"
              value={form.notifyEmail}
              onChange={handleChange}
              placeholder="alerts@yourcompany.com"
            />
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              Leave blank to use your account email.
            </span>
          </div>

          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 8 }}>
            <button type="button" className="btn btn-ghost" onClick={onClose} id="cancel-modal-btn">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading} id="submit-monitor-btn">
              {loading ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Creating...</> : '+ Add Monitor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
