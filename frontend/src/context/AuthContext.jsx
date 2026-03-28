import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const stored = localStorage.getItem('user');
      return stored ? JSON.parse(stored) : null;
    } catch { return null; }
  });
  const [loading, setLoading] = useState(true);

  // Verify token on app load
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { setLoading(false); return; }

    authAPI.getMe()
      .then(({ data }) => {
        setUser(data.user);
        localStorage.setItem('user', JSON.stringify(data.user));
      })
      .catch(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  // ─── Register (Step 1: send OTP — does NOT log in) ───────
  const register = async (name, email, password) => {
    const { data } = await authAPI.register({ name, email, password });
    return data; // { success, message, email }
  };

  // ─── Verify OTP (Step 2: creates account + logs in) ──────
  const verifyOtp = async (email, otp) => {
    const { data } = await authAPI.verifyOtp({ email, otp });
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  };

  // ─── Resend OTP ──────────────────────────────────────────
  const resendOtp = async (email) => {
    const { data } = await authAPI.resendOtp({ email });
    return data;
  };

  // ─── Login (email/password) ──────────────────────────────
  const login = async (email, password) => {
    const { data } = await authAPI.login({ email, password });
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
    return data;
  };

  // ─── OAuth Token Handler ─────────────────────────────────
  const handleOAuthToken = (token) => {
    localStorage.setItem('token', token);
    // Fetch user info
    return authAPI.getMe().then(({ data }) => {
      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
      return data.user;
    });
  };

  // ─── Logout ──────────────────────────────────────────────
  const logout = async () => {
    try {
      await authAPI.logout(); // Invalidate token on server
    } catch {
      // Best-effort — clear locally regardless
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  // ─── Update Profile ──────────────────────────────────────
  const updateProfile = async (data) => {
    const { data: result } = await authAPI.updateMe(data);
    localStorage.setItem('user', JSON.stringify(result.user));
    setUser(result.user);
    return result;
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      register,
      verifyOtp,
      resendOtp,
      login,
      handleOAuthToken,
      logout,
      updateProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
