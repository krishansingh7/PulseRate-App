const express = require('express');
const router = express.Router();

const { validate } = require('../middleware/validate');
const { createMonitorSchema } = require('../schemas/monitorSchemas');

const {
  getMonitors,
  createMonitor,
  getMonitor,
  updateMonitor,
  deleteMonitor,
  getMonitorLogs,
  getMonitorStats,
  getPublicStatus,
} = require('../controllers/monitorController');
const { protect } = require('../middleware/authMiddleware');

// Validation handled by Zod schemas in schemas/monitorSchemas.js

// Public route (no auth)
router.get('/:id/public', getPublicStatus);

// Protected routes
router.use(protect);

router.get('/', getMonitors);
router.post('/', validate(createMonitorSchema), createMonitor);
router.get('/:id', getMonitor);
router.put('/:id', updateMonitor);
router.delete('/:id', deleteMonitor);
router.get('/:id/logs', getMonitorLogs);
router.get('/:id/stats', getMonitorStats);

module.exports = router;
