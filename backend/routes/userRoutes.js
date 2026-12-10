const express = require('express');
const {
  getProfile,
  updateProfile,
  getSettings,
  updateSettings,
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.get('/settings', getSettings);
router.put('/settings', updateSettings);

module.exports = router;
