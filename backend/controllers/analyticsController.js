const Task = require('../models/Task');
const { formatLocalISODate, getDueWindowBounds } = require('../utils/dateBounds');

/**
 * Computes integer percentages summing to exactly 100 when total > 0
 * using the largest-remainder method so breakdown bars stay consistent.
 */
function computePercentages(counts) {
  const total = counts.reduce((sum, c) => sum + c, 0);
  if (total === 0) return counts.map(() => 0);

  const exact = counts.map((c) => (c / total) * 100);
  const floors = exact.map((val) => Math.floor(val));
  const remainder = 100 - floors.reduce((sum, f) => sum + f, 0);

  const order = exact
    .map((val, idx) => ({ idx, frac: val - Math.floor(val) }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < remainder; i += 1) {
    floors[order[i].idx] += 1;
  }
  return floors;
}

/**
 * GET /api/analytics/dashboard
 * Returns real-time dashboard counts for the authenticated user.
 */
async function getDashboardStats(req, res, next) {
  try {
    const tasks = await Task.find({ owner: req.user._id }).lean();
    const { todayISO, tomorrowISO } = getDueWindowBounds(req);

    const total = tasks.length;
    const todo = tasks.filter((t) => t.status === 'To Do').length;
    const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    const highOpen = tasks.filter((t) => t.priority === 'High' && t.status !== 'Completed').length;
    const overdue = tasks.filter((t) => {
      if (t.status === 'Completed' || !t.dueDate) return false;
      const dueISO = new Date(t.dueDate).toISOString().slice(0, 10);
      return dueISO < todayISO;
    }).length;
    const dueSoon = tasks.filter((t) => {
      if (t.status === 'Completed' || !t.dueDate) return false;
      const dueISO = new Date(t.dueDate).toISOString().slice(0, 10);
      return dueISO >= todayISO && dueISO <= tomorrowISO;
    }).length;

    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    res.status(200).json({
      success: true,
      stats: {
        total,
        todo,
        inProgress,
        completed,
        highOpen,
        overdue,
        dueSoon,
        completionRate,
      },
    });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/analytics/overview
 * Supports query params:
 * - timeframe: 'All Time' | 'Last 7 Days' | 'Last 30 Days' | 'This Month'
 * - priority: 'All' | 'High' | 'Med' | 'Medium' | 'Low'
 */
async function getAnalyticsOverview(req, res, next) {
  try {
    const { timeframe = 'All Time', priority = 'All' } = req.query;

    const filter = { owner: req.user._id };
    if (priority && priority !== 'All') {
      filter.priority = priority === 'Medium' ? 'Med' : priority;
    }

    if (timeframe === 'Last 7 Days') {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - 6);
      filter.createdAt = { $gte: d };
    } else if (timeframe === 'Last 30 Days') {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - 29);
      filter.createdAt = { $gte: d };
    } else if (timeframe === 'This Month') {
      const now = new Date();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      filter.createdAt = { $gte: monthStart };
    }

    const rawTasks = await Task.find(filter).sort({ dueDate: 1, createdAt: -1 });

    // Place tasks with due dates first (ascending), followed by tasks without due dates
    const tasks = [...rawTasks].sort((a, b) => {
      if (a.dueDate && b.dueDate) {
        return new Date(a.dueDate) - new Date(b.dueDate);
      }
      if (a.dueDate && !b.dueDate) return -1;
      if (!a.dueDate && b.dueDate) return 1;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'Completed').length;
    const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
    const todo = tasks.filter((t) => t.status === 'To Do').length;
    const highOpen = tasks.filter((t) => t.priority === 'High' && t.status !== 'Completed').length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

    const stages = ['To Do', 'In Progress', 'Completed'];
    const stageCounts = stages.map(
      (stage) => tasks.filter((t) => t.status === stage).length
    );
    const stagePercentages = computePercentages(stageCounts);
    const statusBreakdown = stages.map((stage, idx) => ({
      stage,
      count: stageCounts[idx],
      percentage: stagePercentages[idx],
    }));

    const priorityLevels = ['High', 'Med', 'Low'];
    const priorityCounts = priorityLevels.map(
      (level) => tasks.filter((t) => t.priority === level).length
    );
    const priorityPercentages = computePercentages(priorityCounts);
    const priorityBreakdown = priorityLevels.map((level, idx) => ({
      priority: level,
      count: priorityCounts[idx],
      percentage: priorityPercentages[idx],
    }));

    // Weekly task activity computed strictly from actual createdAt and completedAt timestamps
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const weeklyActivity = [];
    for (let offset = 6; offset >= 0; offset -= 1) {
      const dayStart = new Date();
      dayStart.setHours(0, 0, 0, 0);
      dayStart.setDate(dayStart.getDate() - offset);
      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);

      const created = tasks.filter((t) => {
        const c = new Date(t.createdAt);
        return c >= dayStart && c <= dayEnd;
      }).length;

      const done = tasks.filter((t) => {
        if (t.status !== 'Completed' || !t.completedAt) return false;
        const c = new Date(t.completedAt);
        return c >= dayStart && c <= dayEnd;
      }).length;

      weeklyActivity.push({
        day: dayNames[dayStart.getDay()],
        date: formatLocalISODate(dayStart),
        created,
        completed: done,
      });
    }

    res.status(200).json({
      success: true,
      timeframe,
      priority,
      kpis: {
        total,
        completed,
        inProgress,
        todo,
        highOpen,
        completionRate,
      },
      statusBreakdown,
      priorityBreakdown,
      weeklyActivity,
      tasks: tasks.map((t) => t.toClientJSON()),
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { getDashboardStats, getAnalyticsOverview };
