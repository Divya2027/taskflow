const Task = require('../models/Task');
const User = require('../models/User');
const Notification = require('../models/Notification');
const ActivityLog = require('../models/ActivityLog');
const { getDueWindowBounds } = require('../utils/dateBounds');

const VALID_STATUSES = ['To Do', 'In Progress', 'Completed'];
const VALID_PRIORITIES = ['High', 'Med', 'Low'];

function normalizePriority(val) {
  return val === 'Medium' ? 'Med' : val;
}

function parseDueDate(input) {
  if (!input) return null;
  const date = new Date(input);
  return Number.isNaN(date.getTime()) ? null : date;
}

async function ensureTaskCompletedNotification(userId, task) {
  const existing = await Notification.findOne({
    user: userId,
    task: task._id,
    type: 'task_completed',
  }).lean();
  if (!existing) {
    await Notification.create({
      user: userId,
      task: task._id,
      type: 'task_completed',
      title: `Completed ${task.taskCode}`,
      message: `"${task.title}" was marked Completed.`,
    });
  }
}

/**
 * GET /api/tasks
 * Supports search, status, priority, category, dueFilter, sortBy, sortOrder, page, limit
 */
async function getTasks(req, res, next) {
  try {
    const {
      search = '',
      status = '',
      priority = '',
      category = '',
      dueFilter = '',
      sortBy = 'dueDate',
      sortOrder = 'asc',
      page = '1',
      limit = '100',
    } = req.query;

    const filter = { owner: req.user._id };

    if (status && status !== 'All') {
      if (status === 'Open') {
        filter.status = { $ne: 'Completed' };
      } else if (VALID_STATUSES.includes(status)) {
        filter.status = status;
      }
    }

    const normalizedPriority = normalizePriority(priority);
    if (normalizedPriority && normalizedPriority !== 'All' && VALID_PRIORITIES.includes(normalizedPriority)) {
      filter.priority = normalizedPriority;
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (dueFilter === 'dueSoon') {
      const { todayStartUTC, tomorrowEndUTC } = getDueWindowBounds(req);
      filter.status = { $ne: 'Completed' };
      filter.dueDate = { $gte: todayStartUTC, $lte: tomorrowEndUTC };
    } else if (dueFilter === 'overdue') {
      const { todayStartUTC } = getDueWindowBounds(req);
      filter.status = { $ne: 'Completed' };
      filter.dueDate = { $lt: todayStartUTC };
    }

    if (search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [
        { title: regex },
        { description: regex },
        { taskCode: regex },
        { category: regex },
        { tags: regex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 100));
    const skip = (pageNum - 1) * limitNum;

    const allowedSortFields = ['dueDate', 'createdAt', 'updatedAt', 'title', 'priority', 'status'];
    const sortField = allowedSortFields.includes(sortBy) ? sortBy : 'dueDate';
    const dir = sortOrder === 'desc' ? -1 : 1;
    const sortSpec =
      sortField === 'createdAt' ? { createdAt: dir } : { [sortField]: dir, createdAt: -1 };

    const [tasks, total] = await Promise.all([
      Task.find(filter)
        .sort(sortSpec)
        .skip(skip)
        .limit(limitNum),
      Task.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      tasks: tasks.map((t) => t.toClientJSON()),
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/tasks/:id
 */
async function getTaskById(req, res, next) {
  try {
    const task = await Task.findOne({ _id: req.params.id, owner: req.user._id });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }
    res.status(200).json({ success: true, task: task.toClientJSON() });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/tasks
 */
async function createTask(req, res, next) {
  try {
    const { title, description, status, priority, dueDate, category, tags } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Task title is required.' });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $inc: { taskCounter: 1 } },
      { returnDocument: 'after' }
    );
    const nextNumber = user ? user.taskCounter : Math.floor(110 + Math.random() * 880);
    const taskCode = `TSK-${nextNumber}`;

    const resolvedStatus = VALID_STATUSES.includes(status) ? status : 'To Do';
    const inputPriority = normalizePriority(priority);
    const resolvedPriority = VALID_PRIORITIES.includes(inputPriority)
      ? inputPriority
      : req.user.preferences?.defaultPriority || 'Med';

    const parsedDueDate = parseDueDate(dueDate);
    if (dueDate && !parsedDueDate) {
      return res.status(400).json({ success: false, message: 'Invalid due date format.' });
    }

    const normalizedTags = Array.isArray(tags)
      ? tags.map((t) => String(t).trim()).filter(Boolean)
      : typeof tags === 'string'
      ? tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    const task = await Task.create({
      taskCode,
      title: title.trim(),
      description: description ? description.trim() : '',
      status: resolvedStatus,
      priority: resolvedPriority,
      dueDate: parsedDueDate,
      category: category && category.trim() ? category.trim() : '',
      tags: normalizedTags,
      owner: req.user._id,
      completedAt: resolvedStatus === 'Completed' ? new Date() : null,
    });

    await ActivityLog.create({
      user: req.user._id,
      task: task._id,
      taskCode: task.taskCode,
      taskTitle: task.title,
      action: `Created in ${task.status}`,
    });

    if (task.priority === 'High' && req.user.preferences?.highPriorityAlerts !== false) {
      await Notification.create({
        user: req.user._id,
        task: task._id,
        type: 'high_priority',
        title: `High-priority task created (${task.taskCode})`,
        message: `${task.title} was added with High priority.`,
      });
    }

    res.status(201).json({
      success: true,
      message: 'Task created successfully.',
      task: task.toClientJSON(),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PUT /api/tasks/:id
 */
async function updateTask(req, res, next) {
  try {
    const task = await Task.findOne({ _id: req.params.id, owner: req.user._id });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const { title, description, status, priority, dueDate, category, tags } = req.body;

    if (title !== undefined) {
      if (!String(title).trim()) {
        return res.status(400).json({ success: false, message: 'Task title cannot be empty.' });
      }
      task.title = String(title).trim();
    }

    if (description !== undefined) {
      task.description = String(description).trim();
    }

    const prevStatus = task.status;
    const prevPriority = task.priority;

    if (status !== undefined) {
      if (!VALID_STATUSES.includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid task status.' });
      }
      task.status = status;
      if (status === 'Completed' && !task.completedAt) {
        task.completedAt = new Date();
      } else if (status !== 'Completed') {
        task.completedAt = null;
      }
    }

    if (priority !== undefined) {
      const normalized = normalizePriority(priority);
      if (!VALID_PRIORITIES.includes(normalized)) {
        return res.status(400).json({ success: false, message: 'Invalid task priority.' });
      }
      task.priority = normalized;
    }

    if (dueDate !== undefined) {
      if (dueDate === '' || dueDate === null) {
        task.dueDate = null;
      } else {
        const parsed = parseDueDate(dueDate);
        if (!parsed) {
          return res.status(400).json({ success: false, message: 'Invalid due date format.' });
        }
        task.dueDate = parsed;
      }
    }

    if (category !== undefined) {
      task.category = String(category).trim();
    }

    if (tags !== undefined) {
      task.tags = Array.isArray(tags)
        ? tags.map((t) => String(t).trim()).filter(Boolean)
        : String(tags)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
    }

    await task.save();

    let actionLabel = 'Updated task details';
    if (prevStatus !== task.status) {
      actionLabel =
        task.status === 'Completed' ? 'Marked Completed' : `Moved to ${task.status}`;
    } else if (prevPriority !== task.priority) {
      actionLabel = `Updated Priority to ${task.priority}`;
    }

    await ActivityLog.create({
      user: req.user._id,
      task: task._id,
      taskCode: task.taskCode,
      taskTitle: task.title,
      action: actionLabel,
    });

    if (prevStatus !== 'Completed' && task.status === 'Completed') {
      await ensureTaskCompletedNotification(req.user._id, task);
    }

    res.status(200).json({
      success: true,
      message: 'Task updated successfully.',
      task: task.toClientJSON(),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * PATCH /api/tasks/:id/status
 */
async function updateTaskStatus(req, res, next) {
  try {
    const { status } = req.body;
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be To Do, In Progress, or Completed.',
      });
    }

    const task = await Task.findOne({ _id: req.params.id, owner: req.user._id });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const prevStatus = task.status;
    task.status = status;
    task.completedAt = status === 'Completed' ? task.completedAt || new Date() : null;
    await task.save();

    if (prevStatus !== status) {
      await ActivityLog.create({
        user: req.user._id,
        task: task._id,
        taskCode: task.taskCode,
        taskTitle: task.title,
        action: status === 'Completed' ? 'Marked Completed' : `Moved to ${status}`,
      });

      if (status === 'Completed') {
        await ensureTaskCompletedNotification(req.user._id, task);
      }
    }

    res.status(200).json({
      success: true,
      message: `Task moved to ${status}.`,
      task: task.toClientJSON(),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * DELETE /api/tasks/:id
 */
async function deleteTask(req, res, next) {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!task) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    await Notification.deleteMany({ task: task._id, user: req.user._id });

    await ActivityLog.create({
      user: req.user._id,
      taskCode: task.taskCode,
      taskTitle: task.title,
      action: 'Deleted task',
    });

    res.status(200).json({
      success: true,
      message: 'Task deleted successfully.',
      deletedId: task._id.toString(),
    });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/tasks/reset
 * Clears all tasks for the authenticated user so the board starts empty.
 */
async function resetTasks(req, res, next) {
  try {
    await Task.deleteMany({ owner: req.user._id });
    await Notification.deleteMany({ user: req.user._id });

    await User.findByIdAndUpdate(req.user._id, { taskCounter: 100 });

    await ActivityLog.create({
      user: req.user._id,
      taskCode: 'SYS-CLR',
      taskTitle: 'Workspace Board',
      action: 'Cleared all workspace tasks',
    });

    res.status(200).json({
      success: true,
      message: 'All workspace tasks cleared.',
      tasks: [],
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
  resetTasks,
};
