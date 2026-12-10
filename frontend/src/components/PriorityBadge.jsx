import React from 'react';
import { getPriorityLabel } from '../utils/date';

export default function PriorityBadge({ priority }) {
  const normalized = getPriorityLabel(priority);
  const styles = {
    High: {
      id: 'badge-error',
      variant: 'error',
      container: 'bg-light-error-container text-light-on-error-container',
      dot: 'bg-light-error',
    },
    Medium: {
      id: 'badge-warning',
      variant: 'warning',
      container: 'bg-light-warning-container text-light-on-warning-container',
      dot: 'bg-light-warning',
    },
    Low: {
      id: 'badge-success',
      variant: 'success',
      container: 'bg-light-success-container text-light-on-success-container',
      dot: 'bg-light-success',
    },
  }[normalized] || {
    id: 'badge-success',
    variant: 'success',
    container: 'bg-light-success-container text-light-on-success-container',
    dot: 'bg-light-success',
  };

  return (
    <span
      data-component-id={styles.id}
      data-component-type="badge"
      data-component-variant={styles.variant}
      role="status"
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full ${styles.container}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${styles.dot}`} aria-hidden="true" />
      <span className="font-body text-label-sm">{normalized}</span>
    </span>
  );
}
