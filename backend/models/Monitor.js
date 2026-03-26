const mongoose = require('mongoose');

const monitorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Monitor name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    url: {
      type: String,
      required: [true, 'URL is required'],
      trim: true,
      match: [/^https?:\/\/.+/, 'URL must start with http:// or https://'],
    },
    interval: {
      type: Number,
      default: 5, // minutes
      min: [1, 'Minimum interval is 1 minute'],
      max: [60, 'Maximum interval is 60 minutes'],
    },
    status: {
      type: String,
      enum: ['up', 'down', 'paused', 'unknown'],
      default: 'unknown',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastChecked: {
      type: Date,
      default: null,
    },
    lastResponseTime: {
      type: Number, // milliseconds
      default: null,
    },
    uptimePercentage: {
      type: Number,
      default: null, // calculated field
    },
    notifyEmail: {
      type: String,
      default: null, // override user email for this monitor
    },
    // Total stats for quick access
    totalChecks: {
      type: Number,
      default: 0,
    },
    totalUpChecks: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Virtual: uptime % from counters
monitorSchema.virtual('uptime').get(function () {
  if (this.totalChecks === 0) return null;
  return ((this.totalUpChecks / this.totalChecks) * 100).toFixed(2);
});

module.exports = mongoose.model('Monitor', monitorSchema);
