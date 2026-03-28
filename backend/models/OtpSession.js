const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const otpSessionSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    hashedPassword: {
      type: String,
      required: true,
    },
    hashedOtp: {
      type: String,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    expiresAt: {
      type: Date,
      required: true,
      // TTL index is explicitly created below
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: false },
  }
);

// Auto-delete expired OTP sessions via MongoDB TTL
otpSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Only one active session per email
otpSessionSchema.index({ email: 1 }, { unique: true });

// Compare entered OTP
otpSessionSchema.methods.compareOtp = async function (enteredOtp) {
  return bcrypt.compare(enteredOtp, this.hashedOtp);
};

module.exports = mongoose.model('OtpSession', otpSessionSchema);
