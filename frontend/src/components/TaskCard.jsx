import React from 'react';
import { Calendar, GripVertical, Pencil } from 'lucide-react';
import PriorityBadge from './PriorityBadge';
import { COLUMNS, formatDisplayDate, getTodayISO } from '../utils/date';

export default function TaskCard({
  task,
  onEdit,
  onStatusChange,
  compactDensity = false,
  showTaskIds = true,
  onDragStart,
}) {
  const isOverdue = Boolean(
    task.dueDate && task.status !== 'Completed' && task.dueDate < getTodayISO()
  );

  return (
    <article
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', task.id);
        e.dataTransfer.effectAllowed = 'move';
        if (onDragStart) onDragStart(task);
      }}
      data-component-id="card-action"
      data-component-type="card"
      data-component-variant="action"
      className={`border rounded-md shadow-sm hover:border-light-primary transition-colors duration-state-change ease-state-change flex flex-col cursor-grab active:cursor-grabbing ${
        isOverdue
          ? 'bg-light-error-container/15 border-light-error/50'
          : 'bg-light-surface-container-lowest border-light-outline-variant'
      } ${compactDensity ? 'p-3 gap-2' : 'p-4 gap-3'}`}
    >
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <GripVertical
            className="w-3.5 h-3.5 text-light-outline shrink-0"
            aria-hidden="true"
          />
          <PriorityBadge priority={task.priority} />
        </div>
        <div className="flex items-center gap-1">
          {showTaskIds && (
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {task.taskCode}
            </span>
          )}
          <button
            data-component-id="button-icon"
            data-component-type="button"
            data-component-variant="icon"
            type="button"
            onClick={() => onEdit(task)}
            aria-label={`Edit ${task.title}`}
            className="inline-flex items-center justify-center w-7 h-7 rounded text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors duration-state-change cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div className="flex flex-col gap-1">
        <h3 className="font-title text-title-md text-light-on-surface text-balance">
          {task.title}
        </h3>
        {!compactDensity && (
          <p className="font-body text-body-sm text-light-on-surface-variant text-pretty line-clamp-2">
            {task.description || 'No additional notes provided.'}
          </p>
        )}
      </div>

      <footer className="pt-2.5 border-t border-light-surface-container flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 min-w-0 ${
            isOverdue ? 'text-light-error font-semibold' : 'text-light-on-surface-variant'
          }`}
        >
          <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="font-mono text-mono-sm tabular-nums whitespace-nowrap">
            {formatDisplayDate(task.dueDate)}
          </span>
          {isOverdue && (
            <span className="px-1.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-body text-[10px] font-semibold">
              Overdue
            </span>
          )}
        </span>

        <label className="sr-only" htmlFor={`status-${task.id}`}>
          Move task status
        </label>
        <select
          id={`status-${task.id}`}
          value={task.status}
          onChange={(e) => onStatusChange(task.id, e.target.value)}
          className="appearance-none text-label-sm font-body bg-light-surface-container-low text-light-on-surface border border-light-outline-variant rounded-sm py-1 pl-2 pr-7 max-w-full focus:border-light-primary focus:ring-1 focus:ring-light-primary cursor-pointer"
        >
          {COLUMNS.map((col) => (
            <option key={col} value={col}>
              {col}
            </option>
          ))}
        </select>
      </footer>
    </article>
  );
}
