const mongoose = require('mongoose');

const pingLogSchema = new mongoose.Schema(
  {
    monitorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Monitor',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['up', 'down'],
      required: true,
    },
    responseTime: {
      type: Number, // milliseconds, null if down
      default: null,
    },
    statusCode: {
      type: Number, // HTTP status code, null if connection failed
      default: null,
    },
    errorMessage: {
      type: String,
      default: null,
    },
    checkedAt: {
      type: Date,
      default: Date.now,
      // index is declared below via schema.index() for TTL support
    },
  },
  {
    // No updatedAt needed for logs — they are immutable
    timestamps: { createdAt: 'createdAt', updatedAt: false },
  }
);

// Auto-delete old logs after 30 days to save DB space
pingLogSchema.index({ checkedAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

module.exports = mongoose.model('PingLog', pingLogSchema);
