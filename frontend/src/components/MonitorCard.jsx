import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge';

function formatResponseTime(ms) {
  if (ms == null) return '—';
  return `${ms}ms`;
}

function formatUptime(pct) {
  if (pct == null) return '—';
  return `${pct}%`;
}

function timeAgo(dateStr) {
  if (!dateStr) return 'Never';
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function MonitorCard({ monitor, onDelete, onTogglePause }) {
  return (
    <div className="card" style={{ position: 'relative', transition: 'transform 0.2s' }}
      onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
      onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
    >
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
        <div>
          <Link to={`/monitors/${monitor._id}`} style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-primary)' }}
            onMouseEnter={e => e.target.style.color = 'var(--accent)'}
            onMouseLeave={e => e.target.style.color = 'var(--text-primary)'}
          >
            {monitor.name}
          </Link>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4, wordBreak: 'break-all' }}>
            {monitor.url}
          </p>
        </div>
        <StatusBadge status={monitor.isActive ? monitor.status : 'paused'} />
      </div>

      {/* Stats row */}
      <div style={{ display: 'flex', gap: 24, marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>Uptime</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: monitor.uptimePercentage >= 99 ? 'var(--up)' : monitor.uptimePercentage >= 95 ? 'var(--paused)' : 'var(--down)' }}>
            {formatUptime(monitor.uptimePercentage)}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>Response</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)' }}>
            {formatResponseTime(monitor.lastResponseTime)}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>Interval</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)' }}>
            {monitor.interval}m
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 16, borderTop: '1px solid var(--border)' }}>
        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          Checked {timeAgo(monitor.lastChecked)}
        </span>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => onTogglePause(monitor)}
            id={`pause-btn-${monitor._id}`}
          >
            {monitor.isActive ? '⏸ Pause' : '▶ Resume'}
          </button>
          <Link to={`/monitors/${monitor._id}`} className="btn btn-ghost btn-sm" id={`detail-btn-${monitor._id}`}>
            Details →
          </Link>
          <button
            className="btn btn-danger btn-sm"
            onClick={() => onDelete(monitor._id)}
            id={`delete-btn-${monitor._id}`}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
