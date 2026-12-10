const User = require('../models/User');
const Task = require('../models/Task');
const ActivityLog = require('../models/ActivityLog');

/**
 * GET /api/users/profile
 */
async function getProfile(req, res, next) {
  try {
    const userId = req.user._id;

    const [totalTasks, completedTasks, todoTasks, inProgressTasks, recentActivity] =
      await Promise.all([
        Task.countDocuments({ owner: userId }),
        Task.countDocuments({ owner: userId, status: 'Completed' }),
        Task.countDocuments({ owner: userId, status: 'To Do' }),
        Task.countDocuments({ owner: userId, status: 'In Progress' }),
        ActivityLog.find({ user: userId }).sort({ createdAt: -1 }).limit(8),
      ]);

    const pendingTasks = todoTasks + inProgressTasks;
    const completionPercentage =
      totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    res.status(200).json({
      success: true,
      user: req.user.toSafeObject(),
      metrics: {
        totalTasks,
        completedTasks,
        pendingTasks,
        todoTasks,
        inProgressTasks,
        completionPercentage,
      },
      recentActivity,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/users/profile
 */
async function updateProfile(req, res, next) {
  try {
    const { fullName, handle, role, email, location, bio, focusAreas } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (fullName !== undefined) {
      if (!String(fullName).trim()) {
        return res.status(400).json({ success: false, message: 'Full name cannot be empty.' });
      }
      user.fullName = String(fullName).trim();
    }

    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();
      if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
      }
      const existing = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'That email address is already in use.',
        });
      }
      user.email = normalizedEmail;
    }

    if (handle !== undefined) {
      const cleanHandle = String(handle).trim();
      user.handle = cleanHandle.startsWith('@') ? cleanHandle : `@${cleanHandle}`;
    }

    if (role !== undefined) user.role = String(role).trim();
    if (location !== undefined) user.location = String(location).trim();
    if (bio !== undefined) user.bio = String(bio).trim();

    if (focusAreas !== undefined) {
      user.focusAreas = Array.isArray(focusAreas)
        ? focusAreas.map((f) => String(f).trim()).filter(Boolean)
        : String(focusAreas)
            .split(',')
            .map((f) => f.trim())
            .filter(Boolean);
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/users/settings
 */
async function getSettings(req, res) {
  res.status(200).json({
    success: true,
    user: req.user.toSafeObject(),
    preferences: req.user.preferences,
  });
}

/**
 * PUT /api/users/settings
 */
async function updateSettings(req, res, next) {
  try {
    const {
      fullName,
      role,
      email,
      handle,
      location,
      bio,
      focusAreas,
      defaultView,
      defaultPriority,
      compactDensity,
      showTaskIds,
      dueDateReminders,
      highPriorityAlerts,
      theme,
    } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (fullName !== undefined && String(fullName).trim()) {
      user.fullName = String(fullName).trim();
    }
    if (role !== undefined) user.role = String(role).trim();
    if (handle !== undefined && String(handle).trim()) {
      const h = String(handle).trim();
      user.handle = h.startsWith('@') ? h : `@${h}`;
    }
    if (location !== undefined) user.location = String(location).trim();
    if (bio !== undefined) user.bio = String(bio).trim();
    if (focusAreas !== undefined) {
      user.focusAreas = Array.isArray(focusAreas)
        ? focusAreas.map((f) => String(f).trim()).filter(Boolean)
        : String(focusAreas)
            .split(',')
            .map((f) => f.trim())
            .filter(Boolean);
    }

    if (email !== undefined) {
      const normalizedEmail = String(email).trim().toLowerCase();
      if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
      }
      const existing = await User.findOne({ email: normalizedEmail, _id: { $ne: user._id } });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: 'That email address is already in use.',
        });
      }
      user.email = normalizedEmail;
    }

    const prefs = user.preferences || {};
    if (['Dashboard', 'Analytics'].includes(defaultView)) prefs.defaultView = defaultView;
    if (['High', 'Med', 'Low'].includes(defaultPriority)) prefs.defaultPriority = defaultPriority;
    if (typeof compactDensity === 'boolean') prefs.compactDensity = compactDensity;
    if (typeof showTaskIds === 'boolean') prefs.showTaskIds = showTaskIds;
    if (typeof dueDateReminders === 'boolean') prefs.dueDateReminders = dueDateReminders;
    if (typeof highPriorityAlerts === 'boolean') prefs.highPriorityAlerts = highPriorityAlerts;
    if (['light', 'dark'].includes(theme)) prefs.theme = theme;

    user.preferences = prefs;
    user.markModified('preferences');
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Preferences saved to workspace.',
      user: user.toSafeObject(),
      preferences: user.preferences,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { getProfile, updateProfile, getSettings, updateSettings };
