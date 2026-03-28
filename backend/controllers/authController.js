const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const OtpSession = require('../models/OtpSession');
const { sendOtpEmail } = require('../services/emailService');

// ─── Helpers ────────────────────────────────────────────────────────

/** Generate a 6-digit numeric OTP */
const generateOtp = () => {
  return crypto.randomInt(100000, 999999).toString();
};

/** Generate JWT token with tokenVersion for single-device enforcement */
const generateToken = (userId, tokenVersion) => {
  return jwt.sign(
    { id: userId, version: tokenVersion },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};

/** Standard user response shape */
const userResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  notifyEmail: user.notifyEmail,
  isVerified: user.isVerified,
  provider: user.provider,
  avatar: user.avatar,
  createdAt: user.createdAt,
});

// ─── Register (Step 1: Send OTP) ────────────────────────────────────
// @desc    Start registration — validate, hash password, send OTP
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  const { name, email, password } = req.body;

  try {
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    // Generate OTP and hash it
    const otp = generateOtp();
    const hashedOtp = await bcrypt.hash(otp, 10);

    // Hash password for temp storage
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Upsert OTP session (replace if one exists for this email)
    await OtpSession.findOneAndDelete({ email });
    await OtpSession.create({
      email,
      name,
      hashedPassword,
      hashedOtp,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
    });

    // Send OTP email
    await sendOtpEmail(email, name, otp);

    res.status(200).json({
      success: true,
      message: 'Verification code sent to your email.',
      email, // Echo back so frontend knows which email to verify
    });
  } catch (err) {
    console.error('Register error:', err.message);
    res.status(500).json({ success: false, message: err.message || 'Server error during registration.' });
  }
};

// ─── Verify OTP (Step 2: Create Account) ────────────────────────────
// @desc    Verify OTP, create user account, return JWT
// @route   POST /api/auth/verify-otp
// @access  Public
const verifyOtp = async (req, res) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return res.status(400).json({ success: false, message: 'Email and OTP are required.' });
  }

  try {
    const session = await OtpSession.findOne({ email });

    if (!session) {
      return res.status(400).json({
        success: false,
        message: 'Verification code expired or not found. Please register again.',
        code: 'OTP_EXPIRED',
      });
    }

    // Check attempt limit
    if (session.attempts >= 5) {
      await OtpSession.deleteOne({ _id: session._id });
      return res.status(429).json({
        success: false,
        message: 'Too many failed attempts. Please register again.',
        code: 'OTP_MAX_ATTEMPTS',
      });
    }

    // Compare OTP
    const isMatch = await session.compareOtp(otp);
    if (!isMatch) {
      session.attempts += 1;
      await session.save();
      return res.status(400).json({
        success: false,
        message: `Invalid verification code. ${5 - session.attempts} attempts remaining.`,
        code: 'OTP_INVALID',
      });
    }

    // OTP is valid — create user without password first, then set hashed password directly
    const user = await User.create({
      name: session.name,
      email: session.email,
      isVerified: true,
      provider: 'local',
    });

    // Directly set pre-hashed password to bypass the pre-save bcrypt hook
    await User.updateOne({ _id: user._id }, { $set: { password: session.hashedPassword } });

    // Delete OTP session
    await OtpSession.deleteOne({ _id: session._id });

    // Generate token
    const token = generateToken(user._id, user.tokenVersion);

    res.status(201).json({
      success: true,
      message: 'Account verified and created successfully.',
      token,
      user: userResponse(user),
    });
  } catch (err) {
    console.error('VerifyOtp error:', err.message);
    res.status(500).json({ success: false, message: 'Server error during verification.' });
  }
};

// ─── Resend OTP ─────────────────────────────────────────────────────
// @desc    Resend verification code for a pending registration
// @route   POST /api/auth/resend-otp
// @access  Public
const resendOtp = async (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ success: false, message: 'Email is required.' });
  }

  try {
    const session = await OtpSession.findOne({ email });
    if (!session) {
      return res.status(400).json({
        success: false,
        message: 'No pending registration found for this email. Please register again.',
      });
    }

    // Generate new OTP
    const otp = generateOtp();
    const hashedOtp = await bcrypt.hash(otp, 10);

    // Update session
    session.hashedOtp = hashedOtp;
    session.attempts = 0;
    session.expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await session.save();

    // Send new OTP
    await sendOtpEmail(email, session.name, otp);

    res.status(200).json({
      success: true,
      message: 'New verification code sent to your email.',
    });
  } catch (err) {
    console.error('ResendOtp error:', err.message);
    res.status(500).json({ success: false, message: 'Server error while resending OTP.' });
  }
};

// ─── Login ──────────────────────────────────────────────────────────
// @desc    Login user with email/password
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  const { email, password } = req.body;

  try {
    // Find user and include password for comparison
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    // OAuth users can't login with password
    if (user.provider !== 'local') {
      return res.status(401).json({
        success: false,
        message: `This account uses ${user.provider} login. Please sign in with ${user.provider}.`,
      });
    }

    // Block unverified users
    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: 'Please verify your email before logging in.',
        code: 'EMAIL_NOT_VERIFIED',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    // Increment tokenVersion → invalidates all previous JWTs (single-device)
    user.tokenVersion += 1;
    await user.save();

    const token = generateToken(user._id, user.tokenVersion);

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: userResponse(user),
    });
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ success: false, message: 'Server error during login.' });
  }
};

// ─── OAuth Callback Handler ─────────────────────────────────────────
// @desc    Called after Passport OAuth authenticates the user
// @route   Used internally by OAuth routes
const oauthCallback = async (req, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5173'}/login?error=auth_failed`);
    }

    // Increment tokenVersion (single-device enforcement)
    user.tokenVersion += 1;
    await user.save();

    const token = generateToken(user._id, user.tokenVersion);

    // Redirect to frontend with token in URL
    res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5173'}/auth/callback?token=${token}`);
  } catch (err) {
    console.error('OAuth callback error:', err.message);
    res.redirect(`${process.env.CLIENT_URL || 'http://localhost:5173'}/login?error=server_error`);
  }
};

// ─── Get Me ─────────────────────────────────────────────────────────
// @desc    Get current logged-in user
// @route   GET /api/auth/me
// @access  Protected
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    res.status(200).json({
      success: true,
      user: userResponse(user),
    });
  } catch (err) {
    console.error('GetMe error:', err.message);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ─── Update Me ──────────────────────────────────────────────────────
// @desc    Update user profile
// @route   PUT /api/auth/me
// @access  Protected
const updateMe = async (req, res) => {
  try {
    const { name, notifyEmail } = req.body;

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { name, notifyEmail },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: userResponse(updatedUser),
    });
  } catch (err) {
    console.error('UpdateMe error:', err.message);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// ─── Logout ─────────────────────────────────────────────────────────
// @desc    Logout — increment tokenVersion to invalidate current JWT
// @route   POST /api/auth/logout
// @access  Protected
const logoutUser = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    user.tokenVersion += 1;
    await user.save();

    res.status(200).json({ success: true, message: 'Logged out successfully.' });
  } catch (err) {
    console.error('Logout error:', err.message);
    res.status(500).json({ success: false, message: 'Server error during logout.' });
  }
};

module.exports = { register, verifyOtp, resendOtp, login, oauthCallback, getMe, updateMe, logoutUser };
