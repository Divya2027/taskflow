import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { COLUMNS, PRIORITY_OPTIONS } from '../utils/date';
import { useAuth } from '../context/AuthContext';

export default function TaskFormModal({
  isOpen,
  initialTask,
  defaultStatus = 'To Do',
  defaultDate = '',
  submitting = false,
  onSave,
  onDelete,
  onClose,
}) {
  const { user } = useAuth();
  const defaultPriority = user?.preferences?.defaultPriority || 'Med';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState(defaultPriority);
  const [status, setStatus] = useState(defaultStatus);
  const [dueDate, setDueDate] = useState(defaultDate || '');
  const [error, setError] = useState('');

  const normalizePriority = (val) => (val === 'Medium' ? 'Med' : val);

  useEffect(() => {
    if (initialTask) {
      setTitle(initialTask.title || '');
      setDescription(initialTask.description || '');
      setPriority(normalizePriority(initialTask.priority) || defaultPriority);
      setStatus(initialTask.status || 'To Do');
      setDueDate(initialTask.dueDate || '');
    } else {
      setTitle('');
      setDescription('');
      setPriority(defaultPriority);
      setStatus(defaultStatus || 'To Do');
      setDueDate(defaultDate || '');
    }
    setError('');
  }, [initialTask, defaultStatus, defaultDate, defaultPriority, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a task title.');
      return;
    }
    setError('');

    await onSave({
      title: title.trim(),
      description: description.trim(),
      priority,
      status,
      dueDate: dueDate || null,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-light-on-surface/40">
      <div
        data-component-id="modal-standard"
        data-component-type="modal"
        data-component-variant="standard"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-form-title"
        className="w-full max-w-lg bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-xl overflow-hidden"
      >
        <header className="px-6 py-4 border-b border-light-surface-container flex items-center justify-between gap-4">
          <h2
            id="task-form-title"
            className="font-headline text-headline-md text-light-on-surface"
          >
            {initialTask
              ? user?.preferences?.showTaskIds !== false
                ? `Edit Task (${initialTask.taskCode})`
                : 'Edit Task'
              : 'Create New Task'}
          </h2>
          <button
            data-component-id="button-icon"
            data-component-type="button"
            data-component-variant="icon"
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors duration-state-change cursor-pointer"
          >
            <X className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>
        </header>

        <form onSubmit={handleSubmit} className="flex flex-col">
          <div className="p-6 flex flex-col gap-4 max-h-[75vh] overflow-y-auto">
            {error && (
              <div
                role="alert"
                className="px-3 py-2 rounded bg-light-error-container text-light-on-error-container font-body text-body-sm"
              >
                {error}
              </div>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-sm text-light-on-surface">
                Task Title
              </span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Audit color contrast tokens"
                autoFocus
                className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-sm text-light-on-surface">
                Description
              </span>
              <textarea
                rows="3"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add acceptance criteria or implementation notes..."
                className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none resize-none"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-sm text-light-on-surface">
                  Priority
                </span>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                >
                  {PRIORITY_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-sm text-light-on-surface">
                  Status
                </span>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                >
                  {COLUMNS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-sm text-light-on-surface">
                  Due Date
                </span>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-mono text-mono-sm focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                />
              </label>
            </div>
          </div>

          <footer className="px-6 py-4 bg-light-surface-container-low border-t border-light-surface-container flex items-center justify-between gap-3">
            <div>
              {initialTask && onDelete && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => onDelete(initialTask)}
                  className="px-3 py-2 rounded text-light-error hover:bg-light-error-container transition-colors duration-state-change cursor-pointer disabled:opacity-50"
                >
                  <span className="font-body text-label-lg">Delete Task</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                data-component-id="button-secondary"
                data-component-type="button"
                data-component-variant="secondary"
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container transition-colors duration-state-change cursor-pointer"
              >
                <span className="font-body text-label-lg">Cancel</span>
              </button>
              <button
                data-component-id="button-primary"
                data-component-type="button"
                data-component-variant="primary"
                type="submit"
                disabled={submitting}
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer disabled:opacity-60"
              >
                <span className="font-body text-label-lg">
                  {submitting
                    ? 'Saving...'
                    : initialTask
                    ? 'Save Task'
                    : 'Create Task'}
                </span>
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}
