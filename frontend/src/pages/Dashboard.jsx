import { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/Navbar';
import MonitorCard from '../components/MonitorCard';
import AddMonitorModal from '../components/AddMonitorModal';
import { monitorsAPI } from '../api/axios';

export default function Dashboard() {
  const [monitors, setMonitors]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [error, setError]         = useState('');

  const fetchMonitors = useCallback(async () => {
    try {
      const { data } = await monitorsAPI.getAll();
      setMonitors(data.monitors);
    } catch {
      setError('Failed to load monitors.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMonitors();
    // Auto-refresh every 30 seconds
    const interval = setInterval(fetchMonitors, 30000);
    return () => clearInterval(interval);
  }, [fetchMonitors]);

  const handleCreated = (newMonitor) => {
    setMonitors((prev) => [newMonitor, ...prev]);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this monitor and all its data?')) return;
    try {
      await monitorsAPI.delete(id);
      setMonitors((prev) => prev.filter((m) => m._id !== id));
    } catch {
      alert('Failed to delete monitor.');
    }
  };

  const handleTogglePause = async (monitor) => {
    try {
      const { data } = await monitorsAPI.update(monitor._id, { isActive: !monitor.isActive });
      setMonitors((prev) => prev.map((m) => m._id === monitor._id ? data.monitor : m));
    } catch {
      alert('Failed to update monitor.');
    }
  };

  // Summary stats
  const upCount      = monitors.filter((m) => m.status === 'up' && m.isActive).length;
  const downCount    = monitors.filter((m) => m.status === 'down' && m.isActive).length;
  const pausedCount  = monitors.filter((m) => !m.isActive).length;
  const avgUptime    = monitors.length
    ? (monitors.reduce((acc, m) => acc + (m.uptimePercentage ?? 0), 0) / monitors.length).toFixed(1)
    : null;

  return (
    <div className="page-wrapper">
      <Navbar />

      <main className="container" style={{ padding: '32px 24px', flex: 1 }}>
        {/* Header */}
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard</h1>
            <p className="page-subtitle">Monitor your websites & APIs in real-time</p>
          </div>
          <button
            className="btn btn-primary"
            onClick={() => setShowModal(true)}
            id="add-monitor-btn"
          >
            + Add Monitor
          </button>
        </div>

        {/* Summary Stats */}
        {monitors.length > 0 && (
          <div className="stats-grid" style={{ marginBottom: 32 }}>
            <div className="stat-card">
              <div className="stat-label">Total Monitors</div>
              <div className="stat-value">{monitors.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Operational</div>
              <div className="stat-value" style={{ color: 'var(--up)' }}>{upCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Down</div>
              <div className="stat-value" style={{ color: downCount > 0 ? 'var(--down)' : 'var(--text-primary)' }}>
                {downCount}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Avg Uptime</div>
              <div className="stat-value" style={{ color: 'var(--accent)' }}>
                {avgUptime !== null ? `${avgUptime}%` : '—'}
              </div>
            </div>
            {pausedCount > 0 && (
              <div className="stat-card">
                <div className="stat-label">Paused</div>
                <div className="stat-value" style={{ color: 'var(--paused)' }}>{pausedCount}</div>
              </div>
            )}
          </div>
        )}

        {/* Error */}
        {error && <div className="alert alert-error">{error}</div>}

        {/* Loading */}
        {loading ? (
          <div className="loading-center"><div className="spinner spinner-lg" /></div>
        ) : monitors.length === 0 ? (
          /* Empty state */
          <div className="card">
            <div className="empty-state">
              <div className="empty-icon">📡</div>
              <h3>No monitors yet</h3>
              <p>Add your first monitor to start tracking uptime for your websites and APIs.</p>
              <button className="btn btn-primary" onClick={() => setShowModal(true)} id="empty-add-btn">
                + Add Your First Monitor
              </button>
            </div>
          </div>
        ) : (
          /* Monitor Cards Grid */
          <div style={{ display: 'grid', gap: 16 }}>
            {monitors.map((monitor) => (
              <MonitorCard
                key={monitor._id}
                monitor={monitor}
                onDelete={handleDelete}
                onTogglePause={handleTogglePause}
              />
            ))}
          </div>
        )}

        {/* Auto-refresh note */}
        {!loading && monitors.length > 0 && (
          <p style={{ textAlign: 'center', marginTop: 24, fontSize: 12, color: 'var(--text-muted)' }}>
            Auto-refreshes every 30 seconds
          </p>
        )}
      </main>

      {/* Add Monitor Modal */}
      {showModal && (
        <AddMonitorModal
          onClose={() => setShowModal(false)}
          onCreated={handleCreated}
        />
      )}
    </div>
  );
}
