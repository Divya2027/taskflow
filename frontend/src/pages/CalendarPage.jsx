import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Plus } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Navbar from '../components/Navbar';
import PriorityBadge from '../components/PriorityBadge';
import TaskFormModal from '../components/TaskFormModal';
import {
  FULL_MONTHS,
  PRIORITY_OPTIONS,
  WEEKDAYS,
  formatDisplayDate,
  getTodayISO,
  isMediumPriority,
  matchesPriorityFilter,
  pad2,
} from '../utils/date';

export default function CalendarPage() {
  const { user } = useAuth();
  const { showToast, confirm } = useToast();
  const todayISO = getTodayISO();
  const now = new Date();

  const showTaskIds = user?.preferences?.showTaskIds !== false;

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayISO);
  const [priorityFilter, setPriorityFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadTasks = useCallback(async () => {
    try {
      setError('');
      const { data } = await api.get('/tasks', {
        params: { limit: 200, sortBy: 'dueDate', sortOrder: 'asc' },
      });
      setTasks(data.tasks || []);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to load calendar tasks.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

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

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => matchesPriorityFilter(t.priority, priorityFilter));
  }, [tasks, priorityFilter]);

  const tasksByDate = useMemo(() => {
    const map = {};
    filteredTasks.forEach((t) => {
      if (!t.dueDate) return;
      if (!map[t.dueDate]) map[t.dueDate] = [];
      map[t.dueDate].push(t);
    });
    return map;
  }, [filteredTasks]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${year}-${pad2(month + 1)}-${pad2(d)}`;
      cells.push({ day: d, iso });
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [year, month]);

  const selectedDayTasks = tasksByDate[selectedDate] || [];

  const handlePrevMonth = () => {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const handleToday = () => {
    const current = new Date();
    setYear(current.getFullYear());
    setMonth(current.getMonth());
    setSelectedDate(getTodayISO());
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
        showToast('Task scheduled');
      }
      window.dispatchEvent(new CustomEvent('taskflow:tasks-updated'));
      setModalOpen(false);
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
      setTasks((prev) => prev.filter((t) => t.id !== task.id));
      window.dispatchEvent(new CustomEvent('taskflow:tasks-updated'));
      setModalOpen(false);
      showToast('Task deleted');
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

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg md:px-page-margin py-section flex flex-col gap-gutter-xl">
        {/* Header & Month Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-lg">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Task Calendar · {FULL_MONTHS[month]} {year}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              View upcoming tasks, manage deadlines, and plan your schedule.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous month"
                className="px-2.5 py-1.5 text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface cursor-pointer"
              >
                <ChevronLeft className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleToday}
                className="px-3 py-1.5 font-body text-label-sm text-light-on-surface border-x border-light-outline-variant hover:bg-light-surface-container-low cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Next month"
                className="px-2.5 py-1.5 text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface cursor-pointer"
              >
                <ChevronRight className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>
            </div>

            <div
              className="inline-flex items-center p-1 rounded bg-light-surface-container-low border border-light-outline-variant gap-1"
              role="group"
              aria-label="Filter calendar by priority"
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

        {/* Calendar Grid + Selected Day Panel */}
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          {/* Monthly Grid */}
          <div className="lg:col-span-8 bg-light-surface-container-lowest border border-light-outline-variant rounded-lg overflow-hidden">
            <div className="grid grid-cols-7 bg-light-surface-container-low border-b border-light-outline-variant">
              {WEEKDAYS.map((d) => (
                <div
                  key={d}
                  className="py-2.5 px-2 text-center font-body text-label-sm text-light-on-surface-variant"
                >
                  {d}
                </div>
              ))}
            </div>

            {loading ? (
              <div className="p-12 text-center font-body text-body-md text-light-on-surface-variant">
                Loading task calendar...
              </div>
            ) : (
              <div className="grid grid-cols-7 divide-x divide-y divide-light-surface-container">
                {calendarCells.map((cell, idx) => {
                  if (!cell) {
                    return (
                      <div
                        key={`empty-${idx}`}
                        className="min-h-[84px] md:min-h-[104px] bg-light-surface-container-low/40"
                      />
                    );
                  }
                  const dayTasks = tasksByDate[cell.iso] || [];
                  const isToday = cell.iso === todayISO;
                  const isSelected = cell.iso === selectedDate;
                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => setSelectedDate(cell.iso)}
                      aria-label={`${formatDisplayDate(cell.iso)}, ${dayTasks.length} ${
                        dayTasks.length === 1 ? 'task' : 'tasks'
                      }`}
                      aria-pressed={isSelected}
                      className={`min-w-0 min-h-[84px] md:min-h-[104px] p-1.5 md:p-2 text-left flex flex-col gap-1 overflow-hidden transition-colors duration-state-change cursor-pointer ${
                        isSelected
                          ? 'bg-light-secondary-container/60 ring-2 ring-inset ring-light-primary'
                          : isToday
                          ? 'bg-light-primary/5 ring-1 ring-inset ring-light-primary/40 hover:bg-light-primary/10'
                          : 'hover:bg-light-surface-container-low'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full gap-1">
                        <span
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full font-mono text-mono-sm tabular-nums shrink-0 ${
                            isToday
                              ? 'bg-light-primary text-light-on-primary font-semibold'
                              : isSelected
                              ? 'text-light-primary font-semibold'
                              : 'text-light-on-surface'
                          }`}
                        >
                          {cell.day}
                        </span>
                        {isToday && (
                          <span className="hidden sm:inline-block font-mono text-[10px] uppercase tracking-wide text-light-primary font-semibold">
                            Today
                          </span>
                        )}
                        {dayTasks.length > 0 && (
                          <span
                            className="md:hidden inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-light-primary text-light-on-primary font-mono text-[10px] tabular-nums"
                            aria-hidden="true"
                          >
                            {dayTasks.length}
                          </span>
                        )}
                      </div>

                      <div className="hidden md:flex flex-col gap-1 w-full min-w-0">
                        {dayTasks.slice(0, 2).map((task) => {
                          const pillStyle =
                            task.priority === 'High'
                              ? 'bg-light-error-container text-light-on-error-container'
                              : isMediumPriority(task.priority)
                              ? 'bg-light-warning-container text-light-on-warning-container'
                              : 'bg-light-success-container text-light-on-success-container';
                          return (
                            <span
                              key={task.id}
                              title={task.title}
                              className={`px-1.5 py-0.5 rounded-sm font-body text-[11px] font-semibold truncate w-full block ${pillStyle}`}
                            >
                              {task.title}
                            </span>
                          );
                        })}
                        {dayTasks.length > 2 && (
                          <span className="font-mono text-[11px] text-light-on-surface-variant px-1 truncate">
                            +{dayTasks.length - 2} more
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Day Task Details Panel */}
          <aside className="lg:col-span-4 bg-light-surface-container-low border border-light-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  {formatDisplayDate(selectedDate)}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {selectedDayTasks.length}{' '}
                  {selectedDayTasks.length === 1 ? 'task' : 'tasks'} scheduled
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingTask(null);
                  setModalOpen(true);
                }}
                aria-label={`Add task for ${formatDisplayDate(selectedDate)}`}
                className="inline-flex items-center justify-center w-8 h-8 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:border-light-primary transition-colors duration-state-change cursor-pointer"
              >
                <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-col gap-gutter-md max-h-[580px] overflow-y-auto pr-0.5">
              {selectedDayTasks.length === 0 ? (
                <div className="bg-light-surface-container-lowest border border-dashed border-light-outline-variant rounded-md p-6 text-center flex flex-col items-center gap-2">
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    No tasks scheduled for {formatDisplayDate(selectedDate)}.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTask(null);
                      setModalOpen(true);
                    }}
                    className="font-body text-label-sm text-light-primary hover:underline cursor-pointer"
                  >
                    + Add a task for this date
                  </button>
                </div>
              ) : (
                selectedDayTasks.map((task) => (
                  <article
                    key={task.id}
                    className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-4 flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <PriorityBadge priority={task.priority} />
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTask(task);
                          setModalOpen(true);
                        }}
                        aria-label={`Edit ${task.title}`}
                        className="inline-flex items-center justify-center w-7 h-7 rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <h3 className="font-title text-title-md text-light-on-surface break-words">
                      {task.title}
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant break-words">
                      {task.description || 'No additional notes provided.'}
                    </p>
                    <div className="pt-2 border-t border-light-surface-container flex items-center justify-between text-mono-sm font-mono text-light-on-surface-variant">
                      {showTaskIds && <span>{task.taskCode}</span>}
                      <span className="font-body text-label-sm text-light-primary ml-auto">
                        {task.status}
                      </span>
                    </div>
                  </article>
                ))
              )}
            </div>
          </aside>
        </div>
      </main>

      <TaskFormModal
        isOpen={modalOpen}
        initialTask={editingTask}
        defaultDate={selectedDate}
        submitting={submitting}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
        onClose={() => setModalOpen(false)}
      />
    </div>
  );
}
