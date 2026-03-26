const express = require('express');
const router = express.Router();

const { getAllIncidents, getMonitorIncidents } = require('../controllers/incidentController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', getAllIncidents);
router.get('/:monitorId', getMonitorIncidents);

module.exports = router;
