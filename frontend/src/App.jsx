import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import Login        from './pages/Login';
import Register     from './pages/Register';
import AuthCallback from './pages/AuthCallback';
import Dashboard    from './pages/Dashboard';
import MonitorDetail from './pages/MonitorDetail';
import StatusPage   from './pages/StatusPage';
import Profile      from './pages/Profile';

// Guard: redirect to /dashboard if already logged in
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-center"><div className="spinner spinner-lg" /></div>;
  return user ? <Navigate to="/dashboard" replace /> : children;
};

// Guard: redirect to /login if not logged in
const PrivateRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading-center"><div className="spinner spinner-lg" /></div>;
  return user ? children : <Navigate to="/login" replace />;
};

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Root redirect */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* Public auth routes */}
          <Route path="/login"    element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

          {/* OAuth callback (public — handles token from URL) */}
          <Route path="/auth/callback" element={<AuthCallback />} />

          {/* Public status page (no auth) */}
          <Route path="/status/:id" element={<StatusPage />} />

          {/* Protected app routes */}
          <Route path="/dashboard"    element={<PrivateRoute><Dashboard /></PrivateRoute>} />
          <Route path="/monitors/:id" element={<PrivateRoute><MonitorDetail /></PrivateRoute>} />
          <Route path="/profile"      element={<PrivateRoute><Profile /></PrivateRoute>} />

          {/* 404 */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
