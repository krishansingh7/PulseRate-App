const { validationResult } = require('express-validator');
const Monitor = require('../models/Monitor');
const PingLog = require('../models/PingLog');
const Incident = require('../models/Incident');
const { addMonitorJob, removeMonitorJob } = require('../services/monitorQueue');

// @desc    Get all monitors for logged-in user
// @route   GET /api/monitors
// @access  Protected
const getMonitors = async (req, res) => {
  try {
    const monitors = await Monitor.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: monitors.length, monitors });
  } catch (err) {
    console.error('getMonitors error:', err.message);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Create a new monitor
// @route   POST /api/monitors
// @access  Protected
const createMonitor = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { name, url, interval, notifyEmail } = req.body;

  try {
    const monitor = await Monitor.create({
      userId: req.user._id,
      name,
      url,
      interval: interval || 5,
      notifyEmail: notifyEmail || null,
    });

    // Add the monitor to the ping queue
    await addMonitorJob(monitor);

    res.status(201).json({ success: true, message: 'Monitor created and started.', monitor });
  } catch (err) {
    console.error('createMonitor error:', err.message);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Get a single monitor by ID
// @route   GET /api/monitors/:id
// @access  Protected
const getMonitor = async (req, res) => {
  try {
    const monitor = await Monitor.findOne({ _id: req.params.id, userId: req.user._id });
    if (!monitor) {
      return res.status(404).json({ success: false, message: 'Monitor not found.' });
    }
    res.status(200).json({ success: true, monitor });
  } catch (err) {
    console.error('getMonitor error:', err.message);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Update a monitor
// @route   PUT /api/monitors/:id
// @access  Protected
const updateMonitor = async (req, res) => {
  try {
    const monitor = await Monitor.findOne({ _id: req.params.id, userId: req.user._id });
    if (!monitor) {
      return res.status(404).json({ success: false, message: 'Monitor not found.' });
    }

    const { name, url, interval, notifyEmail, isActive } = req.body;

    // Update fields if provided
    if (name !== undefined) monitor.name = name;
    if (url !== undefined) monitor.url = url;
    if (interval !== undefined) monitor.interval = interval;
    if (notifyEmail !== undefined) monitor.notifyEmail = notifyEmail;
    if (isActive !== undefined) monitor.isActive = isActive;

    await monitor.save();

    // Reschedule the job with new config
    await removeMonitorJob(monitor._id.toString());
    if (monitor.isActive) {
      await addMonitorJob(monitor);
    }

    res.status(200).json({ success: true, message: 'Monitor updated.', monitor });
  } catch (err) {
    console.error('updateMonitor error:', err.message);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Delete a monitor
// @route   DELETE /api/monitors/:id
// @access  Protected
const deleteMonitor = async (req, res) => {
  try {
    const monitor = await Monitor.findOne({ _id: req.params.id, userId: req.user._id });
    if (!monitor) {
      return res.status(404).json({ success: false, message: 'Monitor not found.' });
    }

    // Remove from ping queue first
    await removeMonitorJob(monitor._id.toString());

    // Delete related data
    await PingLog.deleteMany({ monitorId: monitor._id });
    await Incident.deleteMany({ monitorId: monitor._id });
    await monitor.deleteOne();

    res.status(200).json({ success: true, message: 'Monitor and all its data deleted.' });
  } catch (err) {
    console.error('deleteMonitor error:', err.message);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Get ping logs for a monitor (paginated, last 24h by default)
// @route   GET /api/monitors/:id/logs
// @access  Protected
const getMonitorLogs = async (req, res) => {
  try {
    const monitor = await Monitor.findOne({ _id: req.params.id, userId: req.user._id });
    if (!monitor) {
      return res.status(404).json({ success: false, message: 'Monitor not found.' });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const logs = await PingLog.find({ monitorId: monitor._id })
      .sort({ checkedAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await PingLog.countDocuments({ monitorId: monitor._id });

    res.status(200).json({
      success: true,
      page,
      totalPages: Math.ceil(total / limit),
      total,
      logs,
    });
  } catch (err) {
    console.error('getMonitorLogs error:', err.message);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Get stats for a monitor (uptime %, avg response time, etc.)
// @route   GET /api/monitors/:id/stats
// @access  Protected
const getMonitorStats = async (req, res) => {
  try {
    const monitor = await Monitor.findOne({ _id: req.params.id, userId: req.user._id });
    if (!monitor) {
      return res.status(404).json({ success: false, message: 'Monitor not found.' });
    }

    // Stats from last 24 hours
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const logs = await PingLog.find({ monitorId: monitor._id, checkedAt: { $gte: since } });

    const totalChecks = logs.length;
    const upChecks = logs.filter((l) => l.status === 'up').length;
    const uptimePercent = totalChecks > 0 ? ((upChecks / totalChecks) * 100).toFixed(2) : null;

    const responseTimes = logs.filter((l) => l.responseTime !== null).map((l) => l.responseTime);
    const avgResponseTime =
      responseTimes.length > 0
        ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
        : null;

    const openIncidents = await Incident.countDocuments({ monitorId: monitor._id, isResolved: false });

    res.status(200).json({
      success: true,
      stats: {
        status: monitor.status,
        uptimePercent,
        avgResponseTime,
        totalChecks,
        openIncidents,
        lastChecked: monitor.lastChecked,
        last24hLogs: logs.slice(0, 100), // send last 100 logs for chart
      },
    });
  } catch (err) {
    console.error('getMonitorStats error:', err.message);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Public status page for a monitor (no auth)
// @route   GET /api/monitors/:id/public
// @access  Public
const getPublicStatus = async (req, res) => {
  try {
    const monitor = await Monitor.findById(req.params.id).select('name url status lastChecked uptimePercentage lastResponseTime');
    if (!monitor) {
      return res.status(404).json({ success: false, message: 'Monitor not found.' });
    }

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const logs = await PingLog.find({ monitorId: monitor._id, checkedAt: { $gte: since } })
      .select('status responseTime checkedAt')
      .sort({ checkedAt: -1 })
      .limit(100);

    res.status(200).json({ success: true, monitor, logs });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = {
  getMonitors,
  createMonitor,
  getMonitor,
  updateMonitor,
  deleteMonitor,
  getMonitorLogs,
  getMonitorStats,
  getPublicStatus,
};
