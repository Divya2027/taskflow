const express = require('express');
const {
  getDashboardStats,
  getAnalyticsOverview,
} = require('../controllers/analyticsController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/dashboard', getDashboardStats);
router.get('/overview', getAnalyticsOverview);

module.exports = router;
