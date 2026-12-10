const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const { getJwtSecret, getJwtExpire } = require('../config/env');

function signToken(userId, rememberMe = false) {
  return jwt.sign({ id: userId }, getJwtSecret(), {
    expiresIn: rememberMe ? '14d' : getJwtExpire(),
  });
}

/**
 * POST /api/auth/register
 */
async function register(req, res, next) {
  try {
    const { fullName, email, password, role } = req.body;

    if (typeof fullName !== 'string' || !fullName.trim()) {
      return res.status(400).json({ success: false, message: 'Full name is required.' });
    }
    if (
      typeof email !== 'string' ||
      !email.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      return res.status(400).json({
        success: false,
        message: 'Password must be between 6 and 128 characters.',
      });
    }

    const existing = await User.findOne({ email: email.trim().toLowerCase() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      password,
      role: role ? role.trim() : 'Product Design',
      taskCounter: 100,
    });

    await Notification.create({
      user: user._id,
      type: 'system',
      title: 'Welcome to TaskFlow',
      message:
        'Your workspace is ready. Click "New Task" to create your first task.',
    });

    await ActivityLog.create({
      user: user._id,
      taskCode: 'SYS-001',
      taskTitle: 'Workspace initialized',
      action: 'Created account',
    });

    const token = signToken(user._id, true);
    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/login
 */
async function login(req, res, next) {
  try {
    const { email, password, rememberMe } = req.body;

    if (
      typeof email !== 'string' ||
      !email.trim() ||
      typeof password !== 'string' ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.',
      });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = signToken(user._id, Boolean(rememberMe));
    res.status(200).json({
      success: true,
      message: 'Signed in successfully.',
      token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/logout
 */
async function logout(req, res) {
  res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  });
}

/**
 * GET /api/auth/me
 */
async function getMe(req, res) {
  res.status(200).json({
    success: true,
    user: req.user.toSafeObject(),
  });
}

module.exports = { register, login, logout, getMe };
