const Notification = require('../models/Notification');
const Task = require('../models/Task');
const { getDueWindowBounds } = require('../utils/dateBounds');

/**
 * Syncs dynamic due-soon / overdue reminders for the user before listing notifications.
 */
async function syncDueNotifications(user, req) {
  const prefs = user.preferences || {};
  if (prefs.dueDateReminders === false && prefs.highPriorityAlerts === false) {
    return;
  }

  const { todayISO, tomorrowISO } = getDueWindowBounds(req);

  const openTasks = await Task.find({
    owner: user._id,
    status: { $ne: 'Completed' },
    dueDate: { $ne: null },
  }).lean();

  for (const task of openTasks) {
    const dueISO = new Date(task.dueDate).toISOString().slice(0, 10);
    if (dueISO < todayISO && prefs.highPriorityAlerts !== false && task.priority === 'High') {
      const exists = await Notification.findOne({
        user: user._id,
        task: task._id,
        type: 'overdue',
      });
      if (!exists) {
        await Notification.create({
          user: user._id,
          task: task._id,
          type: 'overdue',
          title: `Overdue High-Priority: ${task.taskCode}`,
          message: `"${task.title}" was due on ${dueISO}.`,
        });
      }
    } else if (
      dueISO >= todayISO &&
      dueISO <= tomorrowISO &&
      prefs.dueDateReminders !== false
    ) {
      const exists = await Notification.findOne({
        user: user._id,
        task: task._id,
        type: 'due_soon',
      });
      if (!exists) {
        await Notification.create({
          user: user._id,
          task: task._id,
          type: 'due_soon',
          title: `Due Soon: ${task.taskCode}`,
          message: `"${task.title}" is scheduled for ${dueISO}.`,
        });
      }
    }
  }
}

/**
 * GET /api/notifications
 */
async function getNotifications(req, res, next) {
  try {
    await syncDueNotifications(req.user, req);

    const notifications = await Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    res.status(200).json({
      success: true,
      unreadCount,
      notifications,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/notifications/:id/read
 */
async function markAsRead(req, res, next) {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRead: true },
      { returnDocument: 'after' }
    );

    if (!notification) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }

    res.status(200).json({ success: true, notification });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/notifications/read-all
 */
async function markAllAsRead(req, res, next) {
  try {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
    res.status(200).json({ success: true, message: 'All notifications marked as read.' });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/notifications/:id
 */
async function deleteNotification(req, res, next) {
  try {
    const deleted = await Notification.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Notification not found.' });
    }
    res.status(200).json({ success: true, message: 'Notification dismissed.' });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};
