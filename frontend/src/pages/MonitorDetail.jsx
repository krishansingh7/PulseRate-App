import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import StatusBadge from '../components/StatusBadge';
import ResponseChart from '../components/ResponseChart';
import { monitorsAPI, incidentsAPI } from '../api/axios';

function timeAgo(d) {
  if (!d) return 'Never';
  const diff = Math.floor((Date.now() - new Date(d)) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(d).toLocaleDateString();
}

function formatDuration(secs) {
  if (!secs) return '—';
  if (secs < 60) return `${secs}s`;
  if (secs < 3600) return `${Math.floor(secs / 60)}m ${secs % 60}s`;
  return `${Math.floor(secs / 3600)}h ${Math.floor((secs % 3600) / 60)}m`;
}

export default function MonitorDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [monitor, setMonitor]     = useState(null);
  const [stats, setStats]         = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [copyMsg, setCopyMsg]     = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const [mRes, sRes, iRes] = await Promise.all([
          monitorsAPI.getOne(id),
          monitorsAPI.getStats(id),
          incidentsAPI.getByMonitor(id),
        ]);
        setMonitor(mRes.data.monitor);
        setStats(sRes.data.stats);
        setIncidents(iRes.data.incidents);
      } catch {
        setError('Monitor not found or you do not have access.');
      } finally {
        setLoading(false);
      }
    };
    fetch();
    const iv = setInterval(fetch, 30000);
    return () => clearInterval(iv);
  }, [id]);

  const handleDelete = async () => {
    if (!window.confirm('Delete this monitor and all its data permanently?')) return;
    try {
      await monitorsAPI.delete(id);
      navigate('/dashboard');
    } catch { alert('Failed to delete.'); }
  };

  const handleToggle = async () => {
    try {
      const { data } = await monitorsAPI.update(id, { isActive: !monitor.isActive });
      setMonitor(data.monitor);
    } catch { alert('Failed to update.'); }
  };

  const copyStatusLink = () => {
    const url = `${window.location.origin}/status/${id}`;
    navigator.clipboard.writeText(url);
    setCopyMsg('Copied!');
    setTimeout(() => setCopyMsg(''), 2000);
  };

  if (loading) return (
    <div className="page-wrapper">
      <Navbar />
      <div className="loading-center"><div className="spinner spinner-lg" /></div>
    </div>
  );

  if (error) return (
    <div className="page-wrapper">
      <Navbar />
      <div className="container" style={{ padding: '40px 24px' }}>
        <div className="alert alert-error">{error}</div>
        <Link to="/dashboard" className="btn btn-ghost" style={{ marginTop: 16 }}>← Back to Dashboard</Link>
      </div>
    </div>
  );

  return (
    <div className="page-wrapper">
      <Navbar />
      <main className="container" style={{ padding: '32px 24px', flex: 1 }}>
        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <Link to="/dashboard" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
            ← All Monitors
          </Link>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12, flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <h1 className="page-title">{monitor.name}</h1>
              <StatusBadge status={monitor.isActive ? monitor.status : 'paused'} />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-ghost btn-sm" onClick={copyStatusLink} id="copy-status-link-btn">
                {copyMsg || '🔗 Share Status'}
              </button>
              <button className="btn btn-ghost btn-sm" onClick={handleToggle} id="toggle-monitor-btn">
                {monitor.isActive ? '⏸ Pause' : '▶ Resume'}
              </button>
              <button className="btn btn-danger btn-sm" onClick={handleDelete} id="delete-monitor-btn">
                Delete
              </button>
            </div>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: 6 }}>
            <a href={monitor.url} target="_blank" rel="noopener noreferrer"
               style={{ color: 'var(--accent)' }}>{monitor.url}</a>
            &nbsp;· Checked every {monitor.interval} min · Last checked {timeAgo(monitor.lastChecked)}
          </p>
        </div>

        {/* Stats */}
        {stats && (
          <div className="stats-grid" style={{ marginBottom: 28 }}>
            <div className="stat-card">
              <div className="stat-label">24h Uptime</div>
              <div className="stat-value"
                style={{ color: stats.uptimePercent >= 99 ? 'var(--up)' : stats.uptimePercent >= 95 ? 'var(--paused)' : 'var(--down)' }}>
                {stats.uptimePercent ?? '—'}%
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Avg Response</div>
              <div className="stat-value">{stats.avgResponseTime ? `${stats.avgResponseTime}ms` : '—'}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Last Response</div>
              <div className="stat-value">{monitor.lastResponseTime ? `${monitor.lastResponseTime}ms` : '—'}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Checks</div>
              <div className="stat-value">{stats.totalChecks}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Open Incidents</div>
              <div className="stat-value" style={{ color: stats.openIncidents > 0 ? 'var(--down)' : 'var(--up)' }}>
                {stats.openIncidents}
              </div>
            </div>
          </div>
        )}

        {/* Response Time Chart */}
        <div className="card" style={{ marginBottom: 24 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Response Time (last 100 checks)</h2>
          <ResponseChart logs={stats?.last24hLogs || []} />
        </div>

        {/* Incidents Table */}
        <div className="card">
          <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 20 }}>
            Incidents
            {incidents.length > 0 && (
              <span style={{ marginLeft: 8, fontSize: 13, fontWeight: 500, color: 'var(--text-muted)' }}>
                ({incidents.length})
              </span>
            )}
          </h2>

          {incidents.length === 0 ? (
            <div className="empty-state" style={{ padding: '24px' }}>
              <div className="empty-icon" style={{ fontSize: 32 }}>🟢</div>
              <h3>No incidents</h3>
              <p>No downtime events have been recorded for this monitor.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['Status', 'Started', 'Duration', 'Cause'].map((h) => (
                      <th key={h} style={{ textAlign: 'left', padding: '8px 12px', color: 'var(--text-muted)', fontWeight: 600, fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {incidents.map((inc) => (
                    <tr key={inc._id} style={{ borderBottom: '1px solid var(--border)' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-card-hover)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <td style={{ padding: '12px' }}>
                        <span className={`badge badge-${inc.isResolved ? 'up' : 'down'}`}>
                          <span className="badge-dot" />
                          {inc.isResolved ? 'Resolved' : 'Ongoing'}
                        </span>
                      </td>
                      <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>
                        {new Date(inc.startedAt).toLocaleString()}
                      </td>
                      <td style={{ padding: '12px', color: 'var(--text-secondary)' }}>
                        {inc.isResolved ? formatDuration(inc.duration) : '—'}
                      </td>
                      <td style={{ padding: '12px', color: 'var(--text-muted)', fontFamily: 'monospace', fontSize: 12 }}>
                        {inc.cause}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
