import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import ResponseChart from '../components/ResponseChart';
import StatusBadge from '../components/StatusBadge';
import { monitorsAPI } from '../api/axios';

export default function StatusPage() {
  const { id } = useParams();
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await monitorsAPI.getPublic(id);
        setData(res.data);
      } catch {
        setError('This status page could not be found.');
      } finally {
        setLoading(false);
      }
    };
    fetch();
    const iv = setInterval(fetch, 30000);
    return () => clearInterval(iv);
  }, [id]);

  // Calculate uptime from logs
  const uptime = data?.logs?.length
    ? ((data.logs.filter((l) => l.status === 'up').length / data.logs.length) * 100).toFixed(1)
    : null;

  return (
    <div style={{
      minHeight: '100vh',
      background: 'radial-gradient(ellipse at 50% 0%, rgba(99,102,241,0.1) 0%, transparent 60%), var(--bg-primary)',
    }}>
      {/* Header bar */}
      <div style={{
        background: 'rgba(17,21,32,0.8)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
        padding: '16px 0',
      }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Link to="/" style={{ fontWeight: 800, fontSize: 16 }}>
            📡 Pulse<span style={{ color: 'var(--accent)' }}>Alert</span>
          </Link>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Public Status Page</span>
        </div>
      </div>

      <div className="container" style={{ padding: '48px 24px', maxWidth: 800 }}>
        {loading ? (
          <div className="loading-center"><div className="spinner spinner-lg" /></div>
        ) : error ? (
          <div className="card">
            <div className="empty-state">
              <div className="empty-icon">❌</div>
              <h3>Status page not found</h3>
              <p>{error}</p>
            </div>
          </div>
        ) : (
          <>
            {/* Monitor header */}
            <div className="card" style={{ marginBottom: 24, textAlign: 'center', padding: '40px' }}>
              <div style={{ marginBottom: 16 }}>
                <StatusBadge status={data.monitor.status} />
              </div>
              <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 8 }}>{data.monitor.name}</h1>
              <a href={data.monitor.url} target="_blank" rel="noopener noreferrer"
                 style={{ color: 'var(--accent)', fontSize: 14 }}>
                {data.monitor.url}
              </a>

              {/* Big status message */}
              <div style={{
                marginTop: 28,
                padding: '20px 32px',
                borderRadius: 12,
                background: data.monitor.status === 'up' ? 'var(--up-bg)' : 'var(--down-bg)',
                border: `1px solid ${data.monitor.status === 'up' ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'}`,
              }}>
                <div style={{ fontSize: 40 }}>{data.monitor.status === 'up' ? '✅' : '🔴'}</div>
                <div style={{
                  fontSize: 20,
                  fontWeight: 700,
                  color: data.monitor.status === 'up' ? 'var(--up)' : 'var(--down)',
                  marginTop: 8,
                }}>
                  {data.monitor.status === 'up' ? 'All Systems Operational' : 'Service Disruption Detected'}
                </div>
              </div>
            </div>

            {/* Stats */}
            <div className="stats-grid" style={{ marginBottom: 24 }}>
              <div className="stat-card">
                <div className="stat-label">24h Uptime</div>
                <div className="stat-value" style={{ color: 'var(--up)' }}>{uptime ?? '—'}%</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Last Response</div>
                <div className="stat-value">
                  {data.monitor.lastResponseTime ? `${data.monitor.lastResponseTime}ms` : '—'}
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Last Checked</div>
                <div className="stat-value" style={{ fontSize: 16 }}>
                  {data.monitor.lastChecked
                    ? new Date(data.monitor.lastChecked).toLocaleTimeString()
                    : 'Never'}
                </div>
              </div>
            </div>

            {/* Chart */}
            <div className="card" style={{ marginBottom: 16 }}>
              <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20 }}>Response Time (last 24h)</h2>
              <ResponseChart logs={data.logs} />
            </div>

            <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', marginTop: 16 }}>
              Powered by PulseAlert · Auto-refreshes every 30 seconds
            </p>
          </>
        )}
      </div>
    </div>
  );
}
