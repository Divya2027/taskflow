import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Navbar from '../components/Navbar';
import PriorityBadge from '../components/PriorityBadge';
import {
  PRIORITY_OPTIONS,
  formatDisplayDate,
  getPriorityLabel,
  getTodayISO,
  isMediumPriority,
} from '../utils/date';

const TIMEFRAME_OPTIONS = ['All Time', 'Last 7 Days', 'Last 30 Days', 'This Month'];

export default function AnalyticsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [timeframe, setTimeframe] = useState('All Time');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const showTaskIds = user?.preferences?.showTaskIds !== false;
  const todayISO = getTodayISO();

  const loadAnalytics = useCallback(async () => {
    try {
      setError('');
      const { data } = await api.get('/analytics/overview', {
        params: { timeframe, priority: priorityFilter },
      });
      setAnalytics(data);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load analytics data.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [timeframe, priorityFilter, showToast]);

  useEffect(() => {
    setLoading(true);
    loadAnalytics();
  }, [loadAnalytics]);

  useEffect(() => {
    const handleFocus = () => {
      loadAnalytics();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [loadAnalytics]);

  const kpis = analytics?.kpis || {
    total: 0,
    completed: 0,
    inProgress: 0,
    highOpen: 0,
    completionRate: 0,
  };
  const statusBreakdown = analytics?.statusBreakdown || [];
  const priorityBreakdown = analytics?.priorityBreakdown || [];
  const weeklyActivity = analytics?.weeklyActivity || [];
  const scheduleTasks = analytics?.tasks || [];

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg md:px-page-margin py-section flex flex-col gap-gutter-xl">
        {/* Header & Reporting Filters */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Analytics &amp; Reporting
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Track your productivity, task progress, and completion trends.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="sr-only" htmlFor="timeframe-select">
              Reporting Time Period
            </label>
            <select
              id="timeframe-select"
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="px-3 py-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-label-sm focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none cursor-pointer"
            >
              {TIMEFRAME_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>

            <div
              className="inline-flex items-center p-1 rounded bg-light-surface-container-low border border-light-outline-variant gap-1"
              role="group"
              aria-label="Filter metrics by priority"
            >
              {[{ value: 'All', label: 'All' }, ...PRIORITY_OPTIONS].map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setPriorityFilter(p.value)}
                  className={`px-2.5 py-1 rounded-sm font-body text-label-sm transition-colors duration-state-change cursor-pointer ${
                    priorityFilter === p.value
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="px-4 py-3 rounded-md bg-light-error-container text-light-on-error-container flex items-center justify-between gap-4"
          >
            <span className="font-body text-body-sm">{error}</span>
            <button
              type="button"
              onClick={loadAnalytics}
              className="px-3 py-1 rounded bg-light-surface-container-lowest text-light-on-surface font-body text-label-sm cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {loading && !analytics ? (
          <div className="p-12 text-center font-body text-body-md text-light-on-surface-variant">
            Calculating task analytics...
          </div>
        ) : (
          <>
            {/* KPI Summary Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-xl">
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 flex flex-col gap-1">
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  Total Tasks
                </span>
                <span className="font-display text-display-md text-light-on-surface tabular-nums">
                  {kpis.total}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {timeframe}
                </span>
              </div>

              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 flex flex-col gap-1">
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  Completion Rate
                </span>
                <span className="font-display text-display-md text-light-success tabular-nums">
                  {kpis.completionRate}%
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {kpis.completed} of {kpis.total} completed
                </span>
              </div>

              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 flex flex-col gap-1">
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  High-Priority Tasks
                </span>
                <span className="font-display text-display-md text-light-error tabular-nums">
                  {kpis.highOpen}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Pending high priority
                </span>
              </div>

              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 flex flex-col gap-1">
                <span className="font-body text-label-sm text-light-on-surface-variant">
                  In Progress
                </span>
                <span className="font-display text-display-md text-light-primary tabular-nums">
                  {kpis.inProgress}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Currently active
                </span>
              </div>
            </div>

            {/* Charts & Breakdown Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-xl">
              {/* Task Status Overview & Priority Distribution */}
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-6">
                <div className="flex flex-col gap-3">
                  <h2 className="font-headline text-headline-md text-light-on-surface">
                    Task Status Overview
                  </h2>
                  <div className="flex flex-col gap-3">
                    {statusBreakdown.map((item) => (
                      <div key={item.stage} className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-body-sm">
                          <span className="font-body text-light-on-surface">{item.stage}</span>
                          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                            {item.count} ({item.percentage}%)
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-light-surface-container overflow-hidden">
                          <div
                            className="h-full rounded-full bg-light-primary transition-all duration-surface-enter"
                            style={{ width: `${item.percentage}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-light-surface-container flex flex-col gap-3">
                  <h2 className="font-headline text-headline-md text-light-on-surface">
                    Priority Distribution
                  </h2>
                  <div className="flex flex-col gap-3">
                    {priorityBreakdown.map((item) => {
                      const barColor =
                        item.priority === 'High'
                          ? 'bg-light-error'
                          : isMediumPriority(item.priority)
                          ? 'bg-light-warning'
                          : 'bg-light-success';
                      return (
                        <div key={item.priority} className="flex flex-col gap-1">
                          <div className="flex items-center justify-between text-body-sm">
                            <span className="font-body text-light-on-surface">
                              {getPriorityLabel(item.priority)} Priority
                            </span>
                            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                              {item.count} ({item.percentage}%)
                            </span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-light-surface-container overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-surface-enter ${barColor}`}
                              style={{ width: `${item.percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Weekly Task Activity Chart (Recharts) */}
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col justify-between gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-headline text-headline-md text-light-on-surface">
                      Weekly Task Activity
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Tasks created vs. completed over the last 7 days.
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-label-sm font-body">
                    <span className="inline-flex items-center gap-1.5 text-light-on-surface-variant">
                      <span className="w-2.5 h-2.5 rounded-sm bg-light-secondary-container border border-light-outline-variant" />
                      Created
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-light-on-surface">
                      <span className="w-2.5 h-2.5 rounded-sm bg-light-primary" />
                      Completed
                    </span>
                  </div>
                </div>

                <div className="w-full h-64 pt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={weeklyActivity}
                      margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="rgb(var(--pb-outline-variant))"
                        opacity={0.45}
                      />
                      <XAxis
                        dataKey="day"
                        tick={{ fill: 'rgb(var(--pb-on-surface-variant))', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: 'rgb(var(--pb-on-surface-variant))', fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: 'rgb(var(--pb-surface-container))', opacity: 0.45 }}
                        contentStyle={{
                          backgroundColor: 'rgb(var(--pb-surface-container-lowest))',
                          borderColor: 'rgb(var(--pb-outline-variant))',
                          borderRadius: '8px',
                          color: 'rgb(var(--pb-on-surface))',
                          fontSize: '12px',
                        }}
                        labelStyle={{
                          color: 'rgb(var(--pb-on-surface))',
                          fontWeight: 600,
                          marginBottom: '4px',
                        }}
                        itemStyle={{
                          color: 'rgb(var(--pb-on-surface))',
                        }}
                      />
                      <Bar
                        dataKey="created"
                        name="Created"
                        fill="rgb(var(--pb-secondary-container))"
                        stroke="rgb(var(--pb-outline-variant))"
                        radius={[4, 4, 0, 0]}
                        barSize={18}
                      />
                      <Bar
                        dataKey="completed"
                        name="Completed"
                        fill="rgb(var(--pb-primary))"
                        radius={[4, 4, 0, 0]}
                        barSize={18}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Task Schedule Table */}
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg overflow-hidden">
              <div className="px-6 py-4 border-b border-light-surface-container flex items-center justify-between gap-4">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Task Schedule
                </h2>
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {scheduleTasks.length} {scheduleTasks.length === 1 ? 'task' : 'tasks'}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-light-surface-container-low border-b border-light-outline-variant">
                      {showTaskIds && (
                        <th className="py-3 px-6 font-body text-label-sm text-light-on-surface-variant">
                          ID
                        </th>
                      )}
                      <th
                        className={`py-3 ${
                          showTaskIds ? 'px-4' : 'px-6'
                        } font-body text-label-sm text-light-on-surface-variant`}
                      >
                        Task Title
                      </th>
                      <th className="py-3 px-4 font-body text-label-sm text-light-on-surface-variant">
                        Priority
                      </th>
                      <th className="py-3 px-4 font-body text-label-sm text-light-on-surface-variant">
                        Status
                      </th>
                      <th className="py-3 px-6 font-body text-label-sm text-light-on-surface-variant text-right">
                        Due Date
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-surface-container">
                    {scheduleTasks.length === 0 ? (
                      <tr>
                        <td
                          colSpan={showTaskIds ? 5 : 4}
                          className="py-8 text-center font-body text-body-sm text-light-on-surface-variant"
                        >
                          No tasks match the selected filters.
                        </td>
                      </tr>
                    ) : (
                      scheduleTasks.map((task) => {
                        const isOverdue = Boolean(
                          task.dueDate && task.status !== 'Completed' && task.dueDate < todayISO
                        );
                        return (
                          <tr
                            key={task.id}
                            className={`transition-colors duration-state-change ${
                              isOverdue
                                ? 'bg-light-error-container/25 hover:bg-light-error-container/35'
                                : 'hover:bg-light-surface-container-low'
                            }`}
                          >
                            {showTaskIds && (
                              <td className="py-3.5 px-6 font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                                {task.taskCode}
                              </td>
                            )}
                            <td
                              className={`py-3.5 ${
                                showTaskIds ? 'px-4' : 'px-6'
                              } font-title text-title-md text-light-on-surface`}
                            >
                              {task.title}
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <PriorityBadge priority={task.priority} />
                            </td>
                            <td className="py-3.5 px-4 font-body text-body-sm text-light-on-surface-variant whitespace-nowrap">
                              {task.status}
                            </td>
                            <td className="py-3.5 px-6 font-mono text-mono-sm tabular-nums text-right whitespace-nowrap">
                              {task.dueDate ? (
                                <span
                                  className={`inline-flex items-center justify-end gap-2 ${
                                    isOverdue
                                      ? 'text-light-error font-semibold'
                                      : 'text-light-on-surface'
                                  }`}
                                >
                                  {isOverdue && (
                                    <span className="px-2 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-body text-[11px] font-semibold">
                                      Overdue
                                    </span>
                                  )}
                                  <span>{formatDisplayDate(task.dueDate)}</span>
                                </span>
                              ) : (
                                <span className="text-light-on-surface-variant">No due date</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
