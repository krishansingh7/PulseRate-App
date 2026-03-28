import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { handleOAuthToken } = useAuth();
  const [error, setError] = useState('');

  useEffect(() => {
    const token = searchParams.get('token');
    const errorParam = searchParams.get('error');

    if (errorParam) {
      setError('Authentication failed. Please try again.');
      setTimeout(() => navigate('/login'), 3000);
      return;
    }

    if (token) {
      handleOAuthToken(token)
        .then(() => navigate('/dashboard'))
        .catch(() => {
          setError('Failed to authenticate. Please try again.');
          setTimeout(() => navigate('/login'), 3000);
        });
    } else {
      navigate('/login');
    }
  }, [searchParams, handleOAuthToken, navigate]);

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg-primary)',
    }}>
      <div style={{ textAlign: 'center' }}>
        {error ? (
          <>
            <div style={{ fontSize: 48, marginBottom: 16 }}>❌</div>
            <p style={{ color: 'var(--down)', fontSize: 16 }}>{error}</p>
            <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 8 }}>Redirecting to login...</p>
          </>
        ) : (
          <>
            <div className="spinner spinner-lg" style={{ margin: '0 auto 20px' }} />
            <p style={{ color: 'var(--text-secondary)', fontSize: 16 }}>Completing sign-in...</p>
          </>
        )}
      </div>
    </div>
  );
}
