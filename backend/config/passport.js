const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const GitHubStrategy = require('passport-github2').Strategy;
const User = require('../models/User');

// ─── Serialization (for session, though we mostly use JWT) ─────────
passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});

// ─── Google Strategy ───────────────────────────────────────────────
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: `${process.env.BACKEND_URL || 'http://localhost:5000'}/api/auth/google/callback`,
        scope: ['profile', 'email'],
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!email) return done(new Error('No email from Google'), null);

          // Check if user already exists with this Google ID
          let user = await User.findOne({ provider: 'google', providerId: profile.id });

          if (!user) {
            // Check if email is taken by a local account
            const existingLocal = await User.findOne({ email, provider: 'local' });
            if (existingLocal) {
              return done(new Error('An account with this email already exists. Please login with your password.'), null);
            }

            // Create new user
            user = await User.create({
              name: profile.displayName || profile.name?.givenName || 'User',
              email,
              provider: 'google',
              providerId: profile.id,
              isVerified: true, // OAuth users are pre-verified
              avatar: profile.photos?.[0]?.value || null,
            });
          }

          return done(null, user);
        } catch (err) {
          return done(err, null);
        }
      }
    )
  );
  console.log('✅ Google OAuth strategy configured');
} else {
  console.log('⚠️  Google OAuth not configured (missing GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)');
}

// ─── GitHub Strategy ──────────────────────────────────────────────
if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
  passport.use(
    new GitHubStrategy(
      {
        clientID: process.env.GITHUB_CLIENT_ID,
        clientSecret: process.env.GITHUB_CLIENT_SECRET,
        callbackURL: `${process.env.BACKEND_URL || 'http://localhost:5000'}/api/auth/github/callback`,
        scope: ['user:email'],
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;
          if (!email) return done(new Error('No email from GitHub. Please make your email public on GitHub.'), null);

          // Check if user already exists with this GitHub ID
          let user = await User.findOne({ provider: 'github', providerId: profile.id });

          if (!user) {
            // Check if email is taken by a local account
            const existingLocal = await User.findOne({ email, provider: 'local' });
            if (existingLocal) {
              return done(new Error('An account with this email already exists. Please login with your password.'), null);
            }

            // Create new user
            user = await User.create({
              name: profile.displayName || profile.username || 'User',
              email,
              provider: 'github',
              providerId: profile.id,
              isVerified: true,
              avatar: profile.photos?.[0]?.value || null,
            });
          }

          return done(null, user);
        } catch (err) {
          return done(err, null);
        }
      }
    )
  );
  console.log('✅ GitHub OAuth strategy configured');
} else {
  console.log('⚠️  GitHub OAuth not configured (missing GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET)');
}

module.exports = passport;
