import React, { useCallback, useEffect, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Pencil, Search } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Navbar from '../components/Navbar';
import PriorityBadge from '../components/PriorityBadge';
import TaskFormModal from '../components/TaskFormModal';
import { COLUMNS, formatDisplayDate, getTodayISO } from '../utils/date';

const TABS = ['All Tasks', 'Due Soon', 'High Priority', 'Completed'];

export default function MyTasksPage() {
  const { user } = useAuth();
  const { showToast, confirm } = useToast();

  const [tasks, setTasks] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 8, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('All Tasks');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState('dueDate');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const showTaskIds = user?.preferences?.showTaskIds !== false;
  const todayISO = getTodayISO();

  const loadTasks = useCallback(async () => {
    try {
      setError('');
      setLoading(true);
      const sortField = sortOption === 'oldest' ? 'createdAt' : sortOption;
      const sortOrder = sortOption === 'createdAt' ? 'desc' : 'asc';

      const params = {
        search: searchQuery.trim(),
        sortBy: sortField,
        sortOrder,
        page,
        limit: 8,
      };

      if (activeTab === 'Due Soon') params.dueFilter = 'dueSoon';
      if (activeTab === 'High Priority') {
        params.status = 'Open';
        params.priority = 'High';
      }
      if (activeTab === 'Completed') params.status = 'Completed';

      const listRes = await api.get('/tasks', { params });
      setTasks(listRes.data.tasks || []);
      setPagination(listRes.data.pagination || { total: 0, page: 1, limit: 8, totalPages: 1 });
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load tasks.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [activeTab, searchQuery, sortOption, page, showToast]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  useEffect(() => {
    const handleFocus = () => {
      loadTasks();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [loadTasks]);

  const notifyTasksUpdated = () => {
    window.dispatchEvent(new CustomEvent('taskflow:tasks-updated'));
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setPage(1);
  };

  const handleToggleComplete = async (task) => {
    const nextStatus = task.status === 'Completed' ? 'To Do' : 'Completed';
    try {
      await api.patch(`/tasks/${task.id}/status`, { status: nextStatus });
      showToast(nextStatus === 'Completed' ? 'Task marked Completed' : 'Task reopened', 'info');
      notifyTasksUpdated();
      loadTasks();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update task', 'error');
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
      showToast(`Status updated to ${newStatus}`, 'info');
      notifyTasksUpdated();
      loadTasks();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update status', 'error');
    }
  };

  const handleSaveTask = async (payload) => {
    if (submitting) return;
    try {
      setSubmitting(true);
      if (editingTask) {
        await api.put(`/tasks/${editingTask.id}`, payload);
        showToast('Task updated');
      } else {
        await api.post('/tasks', payload);
        showToast('Task created');
      }
      setModalOpen(false);
      notifyTasksUpdated();
      loadTasks();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not save task', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteTask = async (task) => {
    if (submitting) return;
    const ok = await confirm({
      title: showTaskIds ? `Delete ${task.taskCode}?` : 'Delete task?',
      message: `Are you sure you want to permanently delete "${task.title}"?`,
      confirmLabel: 'Delete Task',
      variant: 'danger',
    });
    if (!ok) return;

    try {
      setSubmitting(true);
      await api.delete(`/tasks/${task.id}`);
      setModalOpen(false);
      showToast('Task deleted');
      notifyTasksUpdated();
      loadTasks();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not delete task', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <Navbar
        onNewTask={() => {
          setEditingTask(null);
          setModalOpen(true);
        }}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-gutter-lg md:px-page-margin py-section flex flex-col gap-gutter-xl">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-lg">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-light-on-surface">My Tasks</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Manage your tasks, track progress, and stay on top of your deadlines.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search
                className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search my tasks..."
                aria-label="Search my tasks"
                className="pl-9 pr-3 py-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-sm placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none w-full sm:w-56"
              />
            </div>

            <select
              aria-label="Sort tasks"
              value={sortOption}
              onChange={(e) => {
                setSortOption(e.target.value);
                setPage(1);
              }}
              className="px-3 py-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-label-sm focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none cursor-pointer"
            >
              <option value="dueDate">Due Date</option>
              <option value="priority">Priority</option>
              <option value="createdAt">Newest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        {/* Filter Tabs */}
        <div
          className="flex flex-wrap items-center gap-2 border-b border-light-outline-variant pb-3"
          role="tablist"
          aria-label="Task views"
        >
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => handleTabChange(tab)}
              className={`px-3.5 py-1.5 rounded-full font-body text-label-sm transition-colors duration-state-change cursor-pointer ${
                activeTab === tab
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-low text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {error && (
          <div
            role="alert"
            className="px-4 py-3 rounded-md bg-light-error-container text-light-on-error-container flex items-center justify-between gap-4"
          >
            <span className="font-body text-body-sm">{error}</span>
            <button
              type="button"
              onClick={loadTasks}
              className="px-3 py-1 rounded bg-light-surface-container-lowest text-light-on-surface font-body text-label-sm cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Task List */}
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg divide-y divide-light-surface-container overflow-hidden">
          {loading ? (
            <div className="p-8 text-center font-body text-body-md text-light-on-surface-variant">
              Loading tasks...
            </div>
          ) : tasks.length === 0 ? (
            <div className="p-8 text-center">
              <p className="font-body text-body-md text-light-on-surface-variant">
                No tasks match this filter.
              </p>
            </div>
          ) : (
            tasks.map((task) => {
              const isDone = task.status === 'Completed';
              const isOverdue = Boolean(task.dueDate && !isDone && task.dueDate < todayISO);
              return (
                <div
                  key={task.id}
                  className={`p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors duration-state-change ${
                    isOverdue
                      ? 'bg-light-error-container/15 hover:bg-light-error-container/25'
                      : 'hover:bg-light-surface-container-low'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={() => handleToggleComplete(task)}
                      aria-label={`Mark ${task.title} as ${isDone ? 'open' : 'completed'}`}
                      className="mt-1 rounded-sm border-light-outline-variant text-light-primary focus:ring-light-primary cursor-pointer"
                    />
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {showTaskIds && (
                          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                            {task.taskCode}
                          </span>
                        )}
                        <h2
                          className={`font-title text-title-md ${
                            isDone
                              ? 'line-through text-light-on-surface-variant'
                              : 'text-light-on-surface'
                          }`}
                        >
                          {task.title}
                        </h2>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                        {task.description || 'No additional notes provided.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0 pl-7 sm:pl-0">
                    <PriorityBadge priority={task.priority} />

                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        isOverdue ? 'text-light-error font-semibold' : 'text-light-on-surface-variant'
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="font-mono text-mono-sm tabular-nums">
                        {formatDisplayDate(task.dueDate)}
                      </span>
                      {isOverdue && (
                        <span className="px-1.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-body text-[10px] font-semibold">
                          Overdue
                        </span>
                      )}
                    </span>

                    <label className="sr-only" htmlFor={`mytask-status-${task.id}`}>
                      Status
                    </label>
                    <select
                      id={`mytask-status-${task.id}`}
                      value={task.status}
                      onChange={(e) => handleStatusChange(task.id, e.target.value)}
                      className="text-label-sm font-body bg-light-surface-container-low text-light-on-surface border border-light-outline-variant rounded-sm py-1 pl-2 pr-7 focus:border-light-primary focus:ring-1 focus:ring-light-primary cursor-pointer"
                    >
                      {COLUMNS.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingTask(task);
                        setModalOpen(true);
                      }}
                      aria-label={`Edit ${task.title}`}
                      className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface transition-colors duration-state-change cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination Bar */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between gap-4 pt-1">
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} tasks)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-label-sm hover:bg-light-surface-container-low disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                Prev
              </button>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-label-sm hover:bg-light-surface-container-low disabled:opacity-40 cursor-pointer"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </main>

      <TaskFormModal
        isOpen={modalOpen}
        initialTask={editingTask}
        submitting={submitting}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
