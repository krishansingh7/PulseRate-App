const Incident = require('../models/Incident');
const Monitor = require('../models/Monitor');

// @desc    Get all incidents for logged-in user
// @route   GET /api/incidents
// @access  Protected
const getAllIncidents = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = { userId: req.user._id };
    if (req.query.resolved === 'false') filter.isResolved = false;
    if (req.query.resolved === 'true') filter.isResolved = true;

    const incidents = await Incident.find(filter)
      .populate('monitorId', 'name url')
      .sort({ startedAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Incident.countDocuments(filter);

    res.status(200).json({
      success: true,
      page,
      totalPages: Math.ceil(total / limit),
      total,
      incidents,
    });
  } catch (err) {
    console.error('getAllIncidents error:', err.message);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// @desc    Get incidents for a specific monitor
// @route   GET /api/incidents/:monitorId
// @access  Protected
const getMonitorIncidents = async (req, res) => {
  try {
    // Verify the monitor belongs to the user
    const monitor = await Monitor.findOne({ _id: req.params.monitorId, userId: req.user._id });
    if (!monitor) {
      return res.status(404).json({ success: false, message: 'Monitor not found.' });
    }

    const incidents = await Incident.find({ monitorId: req.params.monitorId })
      .sort({ startedAt: -1 })
      .limit(50);

    res.status(200).json({ success: true, incidents });
  } catch (err) {
    console.error('getMonitorIncidents error:', err.message);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

module.exports = { getAllIncidents, getMonitorIncidents };
