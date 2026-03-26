const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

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

// Validation
const monitorValidation = [
  body('name').trim().notEmpty().withMessage('Monitor name is required'),
  body('url')
    .trim()
    .notEmpty()
    .withMessage('URL is required')
    .matches(/^https?:\/\/.+/)
    .withMessage('URL must start with http:// or https://'),
  body('interval')
    .optional()
    .isInt({ min: 1, max: 60 })
    .withMessage('Interval must be between 1 and 60 minutes'),
];

// Public route (no auth)
router.get('/:id/public', getPublicStatus);

// Protected routes
router.use(protect);

router.get('/', getMonitors);
router.post('/', monitorValidation, createMonitor);
router.get('/:id', getMonitor);
router.put('/:id', updateMonitor);
router.delete('/:id', deleteMonitor);
router.get('/:id/logs', getMonitorLogs);
router.get('/:id/stats', getMonitorStats);

module.exports = router;
