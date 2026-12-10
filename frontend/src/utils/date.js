const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const COLUMNS = ['To Do', 'In Progress', 'Completed'];
export const PRIORITIES = ['High', 'Med', 'Low'];
export const PRIORITY_OPTIONS = [
  { value: 'High', label: 'High' },
  { value: 'Med', label: 'Medium' },
  { value: 'Low', label: 'Low' },
];

export function getPriorityLabel(priority) {
  if (priority === 'Med' || priority === 'Medium') return 'Medium';
  return priority || 'Medium';
}

export function isMediumPriority(priority) {
  return priority === 'Med' || priority === 'Medium';
}

export function matchesPriorityFilter(taskPriority, filterValue) {
  if (!filterValue || filterValue === 'All') return true;
  if (isMediumPriority(filterValue)) return isMediumPriority(taskPriority);
  return taskPriority === filterValue;
}

export function formatDisplayDate(isoDate) {
  if (!isoDate) return 'No due date';
  const clean = String(isoDate).slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return clean;
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  if (Number.isNaN(monthIdx) || Number.isNaN(day)) return clean;
  return `${SHORT_MONTHS[monthIdx] || 'Dec'} ${day}`;
}

export function getTodayISO() {
  const now = new Date();
  return `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
}

export function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`;
}

export function getInitials(fullName = '') {
  return (
    fullName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((n) => n[0].toUpperCase())
      .join('') || 'TF'
  );
}

export function formatRelativeTime(isoString) {
  if (!isoString) return '';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days}d ago`;
  return formatDisplayDate(isoString);
}
