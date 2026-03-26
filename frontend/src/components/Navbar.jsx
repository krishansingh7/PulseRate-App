import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav style={{
      background: 'rgba(17,21,32,0.8)',
      backdropFilter: 'blur(12px)',
      borderBottom: '1px solid var(--border)',
      position: 'sticky',
      top: 0,
      zIndex: 100,
    }}>
      <div className="container" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: '64px',
      }}>
        {/* Logo */}
        <Link to="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: 32, height: 32,
            background: 'var(--accent)',
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 16,
            boxShadow: '0 0 16px var(--accent-glow)',
          }}>📡</div>
          <span style={{ fontWeight: 800, fontSize: 18, color: 'var(--text-primary)' }}>
            Pulse<span style={{ color: 'var(--accent)' }}>Alert</span>
          </span>
        </Link>

        {/* Right side */}
        {user && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
              {user.name}
            </span>
            <button className="btn btn-ghost btn-sm" onClick={handleLogout} id="logout-btn">
              Sign Out
            </button>
          </div>
        )}
      </div>
    </nav>
  );
}
