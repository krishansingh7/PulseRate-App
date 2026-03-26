const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema(
  {
    monitorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Monitor',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    cause: {
      type: String,
      default: 'Unknown',
      // e.g. "ECONNREFUSED", "timeout", "HTTP 500", "HTTP 404"
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
    duration: {
      type: Number, // seconds - calculated when resolved
      default: null,
    },
    isResolved: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Auto-calculate duration on resolve
incidentSchema.methods.resolve = async function () {
  this.resolvedAt = new Date();
  this.isResolved = true;
  this.duration = Math.floor((this.resolvedAt - this.startedAt) / 1000); // in seconds
  await this.save();
};

module.exports = mongoose.model('Incident', incidentSchema);
