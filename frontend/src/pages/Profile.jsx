import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const profileSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  notifyEmail: z.union([z.string().email('Must be a valid email'), z.literal('')]).optional().transform(e => e === '' ? undefined : e),
});

export default function Profile() {
  const { user, updateProfile, logout } = useAuth();
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || '',
      notifyEmail: user?.notifyEmail || '',
    }
  });

  const onSubmit = async (data) => {
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      await updateProfile(data);
      setSuccess('Profile updated successfully.');
      setEditing(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    reset({ name: user?.name || '', notifyEmail: user?.notifyEmail || '' });
    setEditing(false);
    setError('');
    setSuccess('');
  };

  const providerLabel = {
    local: '📧 Email & Password',
    google: '🔵 Google',
    github: '⚫ GitHub',
  };

  return (
    <div className="page-wrapper">
      <Navbar />

      <main className="container" style={{ padding: '32px 24px', flex: 1, maxWidth: 700 }}>
        {/* Header */}
        <div className="page-header">
          <div>
            <h1 className="page-title">Profile</h1>
            <p className="page-subtitle">Manage your account settings</p>
          </div>
        </div>

        {error && <div className="alert alert-error">⚠ {error}</div>}
        {success && <div className="alert alert-success">✓ {success}</div>}

        {/* Profile Card */}
        <div className="card" style={{ padding: 32 }}>
          {/* Avatar + Name Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 32 }}>
            <div className="profile-avatar">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }}
                />
              ) : (
                <span>{user?.name?.charAt(0)?.toUpperCase() || '?'}</span>
              )}
            </div>
            <div>
              <h2 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)' }}>{user?.name}</h2>
              <p style={{ fontSize: 14, color: 'var(--text-muted)', marginTop: 2 }}>{user?.email}</p>
              <div className="profile-provider-badge" style={{ marginTop: 8 }}>
                {providerLabel[user?.provider] || providerLabel.local}
              </div>
            </div>
          </div>

          <div className="profile-divider" />

          {/* Info Grid or Edit Form */}
          {editing ? (
            <form onSubmit={handleSubmit(onSubmit)} id="profile-edit-form">
              <div className="form-group">
                <label className="form-label" htmlFor="profile-name">Full Name</label>
                <input
                  id="profile-name"
                  className={`form-input ${errors.name ? 'is-invalid' : ''}`}
                  {...register('name')}
                  placeholder="Your name"
                />
                {errors.name && <span className="form-hint" style={{ color: 'var(--down)' }}>{errors.name.message}</span>}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="profile-email">Email</label>
                <input
                  id="profile-email"
                  className="form-input"
                  value={user?.email || ''}
                  disabled
                  style={{ opacity: 0.5 }}
                />
                <span className="form-hint">Email cannot be changed</span>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="profile-notify-email">Notification Email</label>
                <input
                  id="profile-notify-email"
                  className={`form-input ${errors.notifyEmail ? 'is-invalid' : ''}`}
                  type="email"
                  {...register('notifyEmail')}
                  placeholder="alerts@example.com (optional)"
                />
                {errors.notifyEmail && <span className="form-hint" style={{ color: 'var(--down)' }}>{errors.notifyEmail.message}</span>}
                <span className="form-hint">Leave empty to use your primary email for alerts</span>
              </div>

              <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={loading}
                  id="profile-save-btn"
                >
                  {loading
                    ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Saving...</>
                    : 'Save Changes'}
                </button>
                <button type="button" className="btn btn-ghost" onClick={handleCancel}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="profile-info-grid">
                <div className="profile-info-item">
                  <span className="profile-info-label">Full Name</span>
                  <span className="profile-info-value">{user?.name}</span>
                </div>
                <div className="profile-info-item">
                  <span className="profile-info-label">Email</span>
                  <span className="profile-info-value">{user?.email}</span>
                </div>
                <div className="profile-info-item">
                  <span className="profile-info-label">Notification Email</span>
                  <span className="profile-info-value">{user?.notifyEmail || 'Same as primary email'}</span>
                </div>
                <div className="profile-info-item">
                  <span className="profile-info-label">Account Created</span>
                  <span className="profile-info-value">
                    {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('en-US', {
                      year: 'numeric', month: 'long', day: 'numeric',
                    }) : '—'}
                  </span>
                </div>
                <div className="profile-info-item">
                  <span className="profile-info-label">Auth Method</span>
                  <span className="profile-info-value">{providerLabel[user?.provider] || 'Email'}</span>
                </div>
                <div className="profile-info-item">
                  <span className="profile-info-label">Verified</span>
                  <span className="profile-info-value">
                    {user?.isVerified ? '✅ Yes' : '❌ No'}
                  </span>
                </div>
              </div>

              <div style={{ marginTop: 28 }}>
                <button
                  className="btn btn-primary"
                  onClick={() => setEditing(true)}
                  id="profile-edit-btn"
                >
                  ✏️ Edit Profile
                </button>
              </div>
            </>
          )}
        </div>

        {/* Security Card */}
        <div className="card" style={{ padding: 32, marginTop: 20 }}>
          <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>Security</h3>
          <p style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 20 }}>
            Your session is enforced on a single device. Logging in on another device will automatically sign you out here.
          </p>
          <div className="profile-divider" />
          <div style={{ display: 'flex', gap: 12, marginTop: 20 }}>
            <button
              className="btn btn-danger"
              onClick={logout}
              id="profile-logout-btn"
            >
              🚪 Sign Out
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
