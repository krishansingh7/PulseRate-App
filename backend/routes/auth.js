const express = require('express');
const passport = require('passport');
const router = express.Router();

const { validate } = require('../middleware/validate');
const { registerSchema, loginSchema } = require('../schemas/authSchemas');

const {
  register,
  verifyOtp,
  resendOtp,
  login,
  oauthCallback,
  getMe,
  updateMe,
  logoutUser,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

// ─── Validation handled by Zod schemas in schemas/authSchemas.js ──

// ─── Email/Password Routes ────────────────────────────────────────

router.post('/register', validate(registerSchema), register);
router.post('/verify-otp', verifyOtp);
router.post('/resend-otp', resendOtp);
router.post('/login', validate(loginSchema), login);
router.post('/logout', protect, logoutUser);

// ─── Protected Profile Routes ─────────────────────────────────────

router.get('/me', protect, getMe);
router.put('/me', protect, updateMe);

// ─── OAuth: Google ─────────────────────────────────────────────────

router.get(
  '/google',
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

router.get(
  '/google/callback',
  passport.authenticate('google', { session: false, failureRedirect: '/login?error=google_failed' }),
  oauthCallback
);

// ─── OAuth: GitHub ─────────────────────────────────────────────────

router.get(
  '/github',
  passport.authenticate('github', { scope: ['user:email'] })
);

router.get(
  '/github/callback',
  passport.authenticate('github', { session: false, failureRedirect: '/login?error=github_failed' }),
  oauthCallback
);

module.exports = router;
