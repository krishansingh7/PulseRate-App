import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const registerSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Please enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirm: z.string().min(1, 'Please confirm your password'),
}).refine((data) => data.password === data.confirm, {
  message: "Passwords don't match",
  path: ['confirm'],
});

export default function Register() {
  const { register: registerAuth, verifyOtp, resendOtp } = useAuth();
  const navigate = useNavigate();

  // ─── State ────────────────────────────────────────
  const [step, setStep] = useState('form'); // 'form' | 'otp'
  const [verifiedEmail, setVerifiedEmail] = useState(''); // Store email for OTP step
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const otpRefs = useRef([]);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const { register: registerField, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(registerSchema),
  });

  // ─── Step 1: Submit Registration Form ─────────────
  const onSubmitForm = async (data) => {
    setLoading(true);
    setError('');
    try {
      await registerAuth(data.name, data.email, data.password);
      setVerifiedEmail(data.email);
      setStep('otp');
      setResendCooldown(60);
      setSuccess('Verification code sent to your email!');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // ─── OTP Input Handlers ───────────────────────────
  const handleOtpChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    setError('');

    // Auto-focus next
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 6) {
      setOtp(pasted.split(''));
      otpRefs.current[5]?.focus();
    }
  };

  // ─── Step 2: Verify OTP ───────────────────────────
  const handleVerify = async (e) => {
    e.preventDefault();
    const otpString = otp.join('');
    if (otpString.length !== 6) return setError('Please enter the 6-digit code.');

    setLoading(true);
    setError('');
    try {
      await verifyOtp(verifiedEmail, otpString);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed.');
      setOtp(['', '', '', '', '', '']);
      otpRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  // ─── Resend OTP ───────────────────────────────────
  const handleResend = async () => {
    if (resendCooldown > 0) return;
    try {
      await resendOtp(verifiedEmail);
      setResendCooldown(60);
      setSuccess('New verification code sent!');
      setOtp(['', '', '', '', '', '']);
      otpRefs.current[0]?.focus();
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to resend code.');
    }
  };

  // ─── Shared Layout ───────────────────────────────
  const Wrapper = ({ children }) => (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'radial-gradient(ellipse at 40% 30%, rgba(99,102,241,0.12) 0%, transparent 60%), var(--bg-primary)',
      padding: 24,
    }}>
      <div style={{ width: '100%', maxWidth: 420 }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{
            width: 56, height: 56,
            background: 'var(--accent)',
            borderRadius: 16,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 28,
            boxShadow: '0 0 30px var(--accent-glow)',
            marginBottom: 16,
          }}>📡</div>
          <h1 style={{ fontSize: 26, fontWeight: 800 }}>
            Pulse<span style={{ color: 'var(--accent)' }}>Alert</span>
          </h1>
        </div>
        {children}
      </div>
    </div>
  );

  // ─── OTP Step ─────────────────────────────────────
  if (step === 'otp') {
    return (
      <Wrapper>
        <div className="card" style={{ padding: '36px' }}>
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>🔐</div>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Verify Your Email</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
              We sent a 6-digit code to<br />
              <strong style={{ color: 'var(--accent)' }}>{verifiedEmail}</strong>
            </p>
          </div>

          {error && <div className="alert alert-error">⚠ {error}</div>}
          {success && <div className="alert alert-success">✓ {success}</div>}

          <form onSubmit={handleVerify} id="otp-form">
            <div className="otp-container" style={{
              display: 'flex',
              gap: 10,
              justifyContent: 'center',
              margin: '24px 0',
            }}>
              {otp.map((digit, i) => (
                <input
                  key={i}
                  ref={(el) => (otpRefs.current[i] = el)}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(i, e)}
                  onPaste={i === 0 ? handleOtpPaste : undefined}
                  className="otp-input"
                  autoFocus={i === 0}
                  id={`otp-input-${i}`}
                />
              ))}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || otp.join('').length !== 6}
              id="verify-otp-btn"
              style={{ width: '100%', justifyContent: 'center', padding: '13px', marginTop: 8 }}
            >
              {loading
                ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Verifying...</>
                : 'Verify & Create Account'}
            </button>
          </form>

          <div style={{ textAlign: 'center', marginTop: 20 }}>
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              Didn't receive the code?{' '}
              {resendCooldown > 0 ? (
                <span style={{ color: 'var(--text-secondary)' }}>Resend in {resendCooldown}s</span>
              ) : (
                <button
                  onClick={handleResend}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--accent)',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: 13,
                  }}
                  id="resend-otp-btn"
                >
                  Resend Code
                </button>
              )}
            </p>
            <button
              onClick={() => { setStep('form'); setError(''); setSuccess(''); }}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: 13,
                cursor: 'pointer',
                marginTop: 8,
              }}
            >
              ← Back to registration
            </button>
          </div>
        </div>
      </Wrapper>
    );
  }

  // ─── Registration Form Step ───────────────────────
  return (
    <Wrapper>
      <p style={{ color: 'var(--text-muted)', fontSize: 14, marginTop: -30, marginBottom: 30, textAlign: 'center' }}>
        Create your free account
      </p>

      <div className="card" style={{ padding: '36px' }}>
        {error && <div className="alert alert-error">⚠ {error}</div>}

        <form onSubmit={handleSubmit(onSubmitForm)} id="register-form">
          <div className="form-group">
            <label className="form-label" htmlFor="reg-name">Full Name</label>
            <input id="reg-name" className={`form-input ${errors.name ? 'is-invalid' : ''}`} {...registerField('name')} placeholder="Jane Doe" autoFocus />
            {errors.name && <span className="form-hint" style={{ color: 'var(--down)' }}>{errors.name.message}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">Email</label>
            <input id="reg-email" className={`form-input ${errors.email ? 'is-invalid' : ''}`} type="email" {...registerField('email')} placeholder="you@example.com" />
            {errors.email && <span className="form-hint" style={{ color: 'var(--down)' }}>{errors.email.message}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">Password</label>
            <input id="reg-password" className={`form-input ${errors.password ? 'is-invalid' : ''}`} type="password" {...registerField('password')} placeholder="Min. 6 characters" />
            {errors.password && <span className="form-hint" style={{ color: 'var(--down)' }}>{errors.password.message}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-confirm">Confirm Password</label>
            <input id="reg-confirm" className={`form-input ${errors.confirm ? 'is-invalid' : ''}`} type="password" {...registerField('confirm')} placeholder="••••••••" />
            {errors.confirm && <span className="form-hint" style={{ color: 'var(--down)' }}>{errors.confirm.message}</span>}
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            id="register-submit-btn"
            style={{ width: '100%', justifyContent: 'center', padding: '13px', marginTop: 8 }}
          >
            {loading
              ? <><span className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Sending code...</>
              : 'Create Account'}
          </button>
        </form>

        {/* OAuth Divider */}
        <div className="oauth-divider">
          <span>or continue with</span>
        </div>

        {/* OAuth Buttons */}
        <div style={{ display: 'flex', gap: 12 }}>
          <a
            href="/api/auth/google"
            className="btn btn-oauth"
            id="google-register-btn"
            style={{ flex: 1 }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
            Google
          </a>
          <a
            href="/api/auth/github"
            className="btn btn-oauth"
            id="github-register-btn"
            style={{ flex: 1 }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>
            GitHub
          </a>
        </div>
      </div>

      <p style={{ textAlign: 'center', marginTop: 20, color: 'var(--text-muted)', fontSize: 14 }}>
        Already have an account?{' '}
        <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>Sign in</Link>
      </p>
    </Wrapper>
  );
}
