import { useState } from 'react';
import { monitorsAPI } from '../api/axios';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const monitorSchema = z.object({
  name: z.string().min(1, 'Monitor name is required'),
  url: z.string().min(1, 'URL is required').regex(/^https?:\/\/.+/, 'URL must start with http:// or https://'),
  interval: z.string().or(z.number()).transform(v => parseInt(v)).pipe(z.number().int().min(1).max(60)),
  notifyEmail: z.union([z.string().email('Must be a valid email'), z.literal('')]).optional().transform(e => e === '' ? undefined : e),
});

export default function AddMonitorModal({ onClose, onCreated }) {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(monitorSchema),
    defaultValues: { name: '', url: '', interval: '5', notifyEmail: '' },
  });

  const onSubmit = async (data) => {
    setLoading(true);
    setError('');
    try {
      const resp = await monitorsAPI.create({
        name: data.name,
        url: data.url,
        interval: data.interval,
        notifyEmail: data.notifyEmail,
      });
      onCreated(resp.data.monitor);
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

        <form onSubmit={handleSubmit(onSubmit)} id="add-monitor-form">
          <div className="form-group">
            <label className="form-label" htmlFor="monitor-name">Monitor Name</label>
            <input
              id="monitor-name"
              className={`form-input ${errors.name ? 'is-invalid' : ''}`}
              {...register('name')}
              placeholder="My Website"
              autoFocus
            />
            {errors.name && <span className="form-hint" style={{ color: 'var(--down)' }}>{errors.name.message}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="monitor-url">URL to Monitor</label>
            <input
              id="monitor-url"
              className={`form-input ${errors.url ? 'is-invalid' : ''}`}
              {...register('url')}
              placeholder="https://example.com"
            />
            {errors.url && <span className="form-hint" style={{ color: 'var(--down)' }}>{errors.url.message}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="monitor-interval">Check Every</label>
            <select id="monitor-interval" className="form-input" {...register('interval')}>
              <option value="1">1 minute</option>
              <option value="3">3 minutes</option>
              <option value="5">5 minutes</option>
              <option value="10">10 minutes</option>
              <option value="15">15 minutes</option>
              <option value="30">30 minutes</option>
              <option value="60">60 minutes</option>
            </select>
            {errors.interval && <span className="form-hint" style={{ color: 'var(--down)' }}>{errors.interval.message}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="monitor-notify">Alert Email (optional)</label>
            <input
              id="monitor-notify"
              className={`form-input ${errors.notifyEmail ? 'is-invalid' : ''}`}
              type="email"
              {...register('notifyEmail')}
              placeholder="alerts@yourcompany.com"
            />
            {errors.notifyEmail && <span className="form-hint" style={{ color: 'var(--down)' }}>{errors.notifyEmail.message}</span>}
            <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginTop: 4 }}>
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
