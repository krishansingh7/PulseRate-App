const axios = require('axios');
const Monitor = require('../models/Monitor');
const PingLog = require('../models/PingLog');
const Incident = require('../models/Incident');
const User = require('../models/User');
const { sendDownAlert, sendUpAlert } = require('./emailService');
const { getQueue } = require('./monitorQueue');

/**
 * Ping a URL and return { status, responseTime, statusCode, errorMessage }
 */
const pingUrl = async (url) => {
  const start = Date.now();
  try {
    const response = await axios.get(url, {
      timeout: 10000, // 10 second timeout
      validateStatus: (status) => status < 600, // treat all HTTP responses as "reachable"
      headers: { 'User-Agent': 'PulseAlert/1.0 Uptime Monitor' },
      maxRedirects: 5,
    });

    const responseTime = Date.now() - start;
    const isUp = response.status >= 200 && response.status < 400;

    return {
      status: isUp ? 'up' : 'down',
      responseTime,
      statusCode: response.status,
      errorMessage: isUp ? null : `HTTP ${response.status}`,
    };
  } catch (err) {
    const responseTime = Date.now() - start;
    let errorMessage = err.message;

    if (err.code === 'ECONNABORTED') errorMessage = 'Timeout after 10s';
    else if (err.code === 'ENOTFOUND') errorMessage = 'DNS resolution failed';
    else if (err.code === 'ECONNREFUSED') errorMessage = 'Connection refused';
    else if (err.code === 'CERT_HAS_EXPIRED') errorMessage = 'SSL certificate expired';

    return {
      status: 'down',
      responseTime,
      statusCode: null,
      errorMessage,
    };
  }
};

/**
 * Process a monitor ping job.
 * Called by Bull for each scheduled job.
 */
const processMonitorJob = async (job) => {
  const { monitorId } = job.data;

  // Fetch the monitor
  const monitor = await Monitor.findById(monitorId);
  if (!monitor || !monitor.isActive) {
    console.log(`⏭️  Skipping inactive/deleted monitor: ${monitorId}`);
    return;
  }

  // Ping the URL
  const { status, responseTime, statusCode, errorMessage } = await pingUrl(monitor.url);

  // Save ping log
  await PingLog.create({
    monitorId: monitor._id,
    status,
    responseTime: status === 'up' ? responseTime : null,
    statusCode,
    errorMessage,
    checkedAt: new Date(),
  });

  // Update monitor counters and status
  const previousStatus = monitor.status;
  monitor.lastChecked = new Date();
  monitor.lastResponseTime = status === 'up' ? responseTime : null;
  monitor.totalChecks += 1;
  if (status === 'up') monitor.totalUpChecks += 1;

  // Recalculate uptime percentage
  monitor.uptimePercentage = parseFloat(
    ((monitor.totalUpChecks / monitor.totalChecks) * 100).toFixed(2)
  );

  // Detect status change
  const statusChanged = previousStatus !== status && previousStatus !== 'unknown';

  monitor.status = status;
  await monitor.save();

  // Log the check
  console.log(
    `[${new Date().toISOString()}] ${monitor.name} → ${status.toUpperCase()} | ` +
    `${responseTime}ms | HTTP ${statusCode || 'N/A'}`
  );

  // Handle status transitions
  if (statusChanged || previousStatus === 'unknown') {
    const user = await User.findById(monitor.userId);
    if (!user) return;

    if (status === 'down') {
      // Create a new incident
      await Incident.create({
        monitorId: monitor._id,
        userId: monitor.userId,
        cause: errorMessage || 'Unknown',
        startedAt: new Date(),
      });

      // Send down alert email
      await sendDownAlert(user, monitor, errorMessage);

    } else if (status === 'up' && previousStatus === 'down') {
      // Resolve any open incident for this monitor
      const openIncident = await Incident.findOne({
        monitorId: monitor._id,
        isResolved: false,
      });

      if (openIncident) {
        await openIncident.resolve();
        // Send up alert with how long it was down
        await sendUpAlert(user, monitor, openIncident.duration);
      } else {
        await sendUpAlert(user, monitor);
      }
    }
  }
};

/**
 * Register the Bull worker processor.
 * Called once from server.js.
 */
const startWorker = () => {
  const queue = getQueue();
  queue.process(async (job) => {
    try {
      await processMonitorJob(job);
    } catch (err) {
      console.error(`❌ Worker error for job ${job.id}: ${err.message}`);
      throw err; // Re-throw so Bull marks the job as failed
    }
  });
  console.log('✅ Monitor worker started');
};

module.exports = { startWorker, pingUrl };
