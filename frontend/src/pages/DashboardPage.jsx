import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Navbar from '../components/Navbar';
import TaskCard from '../components/TaskCard';
import TaskFormModal from '../components/TaskFormModal';
import { COLUMNS, PRIORITY_OPTIONS, matchesPriorityFilter } from '../utils/date';

export default function DashboardPage() {
  const { user } = useAuth();
  const { showToast, confirm } = useToast();
  const location = useLocation();

  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [priorityFilter, setPriorityFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [dragOverColumn, setDragOverColumn] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [defaultStatus, setDefaultStatus] = useState('To Do');
  const [submitting, setSubmitting] = useState(false);

  const compactDensity = Boolean(user?.preferences?.compactDensity);
  const showTaskIds = user?.preferences?.showTaskIds !== false;
  const hasActiveFilters = Boolean(searchQuery.trim() || priorityFilter !== 'All');

  const fetchBoardData = useCallback(async () => {
    try {
      setError('');
      const [tasksRes, statsRes] = await Promise.all([
        api.get('/tasks', { params: { limit: 200, sortBy: 'dueDate', sortOrder: 'asc' } }),
        api.get('/analytics/dashboard'),
      ]);
      setTasks(tasksRes.data.tasks || []);
      setStats(statsRes.data.stats || null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tasks.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBoardData();
  }, [fetchBoardData]);

  useEffect(() => {
    const handleFocus = () => {
      fetchBoardData();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [fetchBoardData]);

  useEffect(() => {
    if (location.state?.openNewTask) {
      setEditingTask(null);
      setDefaultStatus('To Do');
      setModalOpen(true);
    }
  }, [location.state]);

  const notifySync = async () => {
    window.dispatchEvent(new CustomEvent('taskflow:tasks-updated'));
    try {
      const { data } = await api.get('/analytics/dashboard');
      setStats(data.stats);
    } catch {
      // Non-blocking
    }
  };

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchesPriority = matchesPriorityFilter(t.priority, priorityFilter);
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        (t.description || '').toLowerCase().includes(q) ||
        (showTaskIds && (t.taskCode || '').toLowerCase().includes(q));
      return matchesPriority && matchesQuery;
    });
  }, [tasks, priorityFilter, searchQuery, showTaskIds]);

  const handleOpenNewTask = (columnStatus = 'To Do') => {
    setEditingTask(null);
    setDefaultStatus(columnStatus);
    setModalOpen(true);
  };

  const handleEditTask = (task) => {
    setEditingTask(task);
    setDefaultStatus(task.status);
    setModalOpen(true);
  };

  const handleSaveTask = async (payload) => {
    if (submitting) return;
    try {
      setSubmitting(true);
      if (editingTask) {
        const { data } = await api.put(`/tasks/${editingTask.id}`, payload);
        setTasks((prev) => prev.map((t) => (t.id === editingTask.id ? data.task : t)));
        showToast('Task updated');
      } else {
        const { data } = await api.post('/tasks', payload);
        setTasks((prev) => [data.task, ...prev]);
        showToast('Task created');
      }
      setModalOpen(false);
      notifySync();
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
      message: `Are you sure you want to permanently delete "${task.title}"? This action cannot be undone.`,
      confirmLabel: 'Delete Task',
      variant: 'danger',
    });
    if (!ok) return;

    try {
      setSubmitting(true);
      await api.delete(`/tasks/${task.id}`);
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      setModalOpen(false);
      showToast('Task deleted');
      notifySync();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not delete task', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    const existing = tasks.find((t) => t.id === taskId);
    if (!existing || existing.status === newStatus) return;

    // Optimistic update for immediate board response
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    );

    try {
      const { data } = await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t.id === taskId ? data.task : t)));
      showToast(`Moved to ${newStatus}`, 'info');
      notifySync();
    } catch (err) {
      // Restore previous task state on failure
      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? existing : t))
      );
      showToast(err.response?.data?.message || 'Failed to update status', 'error');
    }
  };

  const handleDropOnColumn = (e, targetColumn) => {
    e.preventDefault();
    setDragOverColumn(null);
    const taskId = e.dataTransfer.getData('text/plain');
    if (taskId) {
      handleStatusChange(taskId, targetColumn);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <Navbar onNewTask={() => handleOpenNewTask('To Do')} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg md:px-page-margin py-section flex flex-col gap-gutter-xl">
        {/* Board Header & Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              My Task Board
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Plan smarter, manage priorities, and track your progress — all in one place.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search
                className="w-4 h-4 text-light-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tasks..."
                aria-label="Search tasks"
                className="pl-9 pr-3 py-1.5 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-sm placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none w-48 sm:w-56"
              />
            </div>

            <div
              className="inline-flex items-center p-1 rounded bg-light-surface-container-low border border-light-outline-variant gap-1"
              role="group"
              aria-label="Filter by priority"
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

        {/* Live Dashboard Stats Strip */}
        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-lg">
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md px-4 py-3 flex items-center justify-between gap-2">
              <span className="font-body text-label-sm text-light-on-surface-variant">
                Total Tasks
              </span>
              <span className="font-mono text-headline-md text-light-on-surface tabular-nums shrink-0">
                {stats.total}
              </span>
            </div>
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md px-4 py-3 flex items-center justify-between gap-2">
              <span className="font-body text-label-sm text-light-on-surface-variant">
                Completion Rate
              </span>
              <span className="font-mono text-headline-md text-light-success tabular-nums shrink-0">
                {stats.completionRate}%
              </span>
            </div>
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md px-4 py-3 flex items-center justify-between gap-2">
              <span className="font-body text-label-sm text-light-on-surface-variant">
                High-Priority Pending
              </span>
              <span className="font-mono text-headline-md text-light-error tabular-nums shrink-0">
                {stats.highOpen}
              </span>
            </div>
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md px-4 py-3 flex items-center justify-between gap-2">
              <span className="font-body text-label-sm text-light-on-surface-variant">
                Due Soon
              </span>
              <span className="font-mono text-headline-md text-light-warning tabular-nums shrink-0">
                {stats.dueSoon}
              </span>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="px-4 py-3 rounded-md bg-light-error-container text-light-on-error-container flex items-center justify-between gap-4"
          >
            <span className="font-body text-body-sm">{error}</span>
            <button
              type="button"
              onClick={fetchBoardData}
              className="px-3 py-1 rounded bg-light-surface-container-lowest text-light-on-surface font-body text-label-sm cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && tasks.length > 0 && filteredTasks.length === 0 && (
          <div className="px-4 py-3 rounded-md bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-4">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              No tasks match your current search or priority filter.
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setPriorityFilter('All');
              }}
              className="font-body text-label-sm text-light-primary hover:underline cursor-pointer shrink-0"
            >
              Clear filters
            </button>
          </div>
        )}

        {/* 3-Column Responsive Kanban Board */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-xl">
            {COLUMNS.map((col) => (
              <div
                key={col}
                className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-gutter-lg h-64 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-xl items-start">
            {COLUMNS.map((columnName) => {
              const columnTasks = filteredTasks.filter((t) => t.status === columnName);
              const isDropTarget = dragOverColumn === columnName;
              return (
                <div
                  key={columnName}
                  onDragOver={(e) => {
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverColumn !== columnName) setDragOverColumn(columnName);
                  }}
                  onDragLeave={() => {
                    if (dragOverColumn === columnName) setDragOverColumn(null);
                  }}
                  onDrop={(e) => handleDropOnColumn(e, columnName)}
                  className={`bg-light-surface-container-low border rounded-lg p-gutter-lg flex flex-col gap-gutter-md transition-colors duration-state-change ${
                    isDropTarget
                      ? 'border-light-primary ring-2 ring-light-primary/30'
                      : 'border-light-outline-variant'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 px-1">
                    <div className="flex items-center gap-2">
                      <h2 className="font-headline text-headline-md text-light-on-surface">
                        {columnName}
                      </h2>
                      <span
                        data-component-id="badge-numeric"
                        data-component-type="badge"
                        data-component-variant="numeric"
                        role="status"
                        className="inline-flex items-center justify-center min-w-[24px] h-6 px-2 rounded-full bg-light-surface-container-high text-light-on-surface-variant tabular-nums"
                      >
                        <span className="font-mono text-mono-sm">{columnTasks.length}</span>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenNewTask(columnName)}
                      aria-label={`Add task to ${columnName}`}
                      className="inline-flex items-center justify-center w-7 h-7 rounded text-light-on-surface-variant hover:bg-light-surface-container-high hover:text-light-on-surface transition-colors duration-state-change cursor-pointer"
                    >
                      <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex flex-col gap-gutter-md min-h-[120px]">
                    {columnTasks.length === 0 ? (
                      <div className="border border-dashed border-light-outline-variant rounded-md p-6 text-center bg-light-surface-container-lowest">
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {hasActiveFilters
                            ? `No matching tasks in ${columnName}.`
                            : `No tasks in ${columnName}.`}
                        </p>
                      </div>
                    ) : (
                      columnTasks.map((task) => (
                        <TaskCard
                          key={task.id}
                          task={task}
                          compactDensity={compactDensity}
                          showTaskIds={showTaskIds}
                          onEdit={handleEditTask}
                          onStatusChange={handleStatusChange}
                        />
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <TaskFormModal
        isOpen={modalOpen}
        initialTask={editingTask}
        defaultStatus={defaultStatus}
        submitting={submitting}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
