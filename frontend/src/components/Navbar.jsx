import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  Kanban,
  Moon,
  Plus,
  Sun,
  Trash2,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatRelativeTime, getInitials } from '../utils/date';

const NAV_LINKS = [
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'My Tasks', to: '/my-tasks' },
  { label: 'Calendar', to: '/calendar' },
  { label: 'Analytics', to: '/analytics' },
  { label: 'Settings', to: '/settings' },
];

export default function Navbar({ onNewTask }) {
  const { user, theme, toggleTheme } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifLoading, setNotifLoading] = useState(false);
  const [dropdownStyle, setDropdownStyle] = useState({});
  const dropdownRef = useRef(null);
  const bellBtnRef = useRef(null);

  const updateDropdownPosition = useCallback(() => {
    if (!bellBtnRef.current) return;
    const rect = bellBtnRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    if (vw < 640) {
      setDropdownStyle({
        position: 'fixed',
        top: `${rect.bottom + 8}px`,
        left: '16px',
        right: '16px',
        width: 'auto',
      });
      return;
    }
    const panelWidth = 384;
    if (rect.right - panelWidth >= 16) {
      setDropdownStyle({});
    } else if (rect.left + panelWidth <= vw - 16) {
      setDropdownStyle({ left: '0px', right: 'auto' });
    } else {
      setDropdownStyle({
        position: 'fixed',
        top: `${rect.bottom + 8}px`,
        left: '16px',
        right: '16px',
        width: 'auto',
      });
    }
  }, []);

  const initials = getInitials(user?.fullName);

  const loadNotifications = async () => {
    try {
      setNotifLoading(true);
      const { data } = await api.get('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Silent fail on background notification polling
    } finally {
      setNotifLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
    const handleTasksUpdated = () => {
      loadNotifications();
    };
    window.addEventListener('taskflow:tasks-updated', handleTasksUpdated);
    return () => window.removeEventListener('taskflow:tasks-updated', handleTasksUpdated);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!notifOpen) return undefined;
    updateDropdownPosition();
    window.addEventListener('resize', updateDropdownPosition);
    return () => window.removeEventListener('resize', updateDropdownPosition);
  }, [notifOpen, updateDropdownPosition]);

  const handleToggleNotifs = () => {
    const next = !notifOpen;
    if (next) {
      updateDropdownPosition();
      loadNotifications();
    }
    setNotifOpen(next);
  };

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      showToast('Could not mark notification as read', 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
      showToast('All notifications marked as read');
    } catch {
      showToast('Could not update notifications', 'error');
    }
  };

  const handleDeleteNotif = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications((prev) => {
        const target = prev.find((n) => n._id === id);
        if (target && !target.isRead) {
          setUnreadCount((c) => Math.max(0, c - 1));
        }
        return prev.filter((n) => n._id !== id);
      });
    } catch {
      showToast('Could not dismiss notification', 'error');
    }
  };

  return (
    <header className="sticky top-0 z-20 bg-light-surface-container-lowest border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-gutter-lg md:px-page-margin py-3 flex flex-wrap items-center justify-between gap-gutter-lg">
        <div className="flex items-center gap-gutter-xl flex-wrap">
          <Link to="/dashboard" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded bg-light-primary text-light-on-primary flex items-center justify-center">
              <Kanban className="w-[18px] h-[18px]" aria-hidden="true" />
            </div>
            <span className="font-headline text-headline-md text-light-on-surface">
              TaskFlow
            </span>
          </Link>

          <nav aria-label="Primary" className="flex items-center gap-1 flex-wrap">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded font-body text-label-lg transition-colors duration-state-change ease-state-change cursor-pointer ${
                    isActive
                      ? 'bg-light-secondary-container text-light-on-secondary-container'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Theme Switcher */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
            className="inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors duration-state-change cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Notifications Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              ref={bellBtnRef}
              type="button"
              onClick={handleToggleNotifs}
              aria-label="Notifications"
              aria-expanded={notifOpen}
              className="relative inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface transition-colors duration-state-change cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-light-error text-light-on-error font-mono text-[11px] leading-[18px] text-center tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {notifOpen && (
              <div
                style={dropdownStyle}
                className="absolute right-0 mt-2 w-80 sm:w-96 max-w-[calc(100vw-2rem)] bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-xl overflow-hidden z-40"
              >
                <div className="px-4 py-3 border-b border-light-surface-container flex items-center justify-between gap-2">
                  <span className="font-headline text-title-md text-light-on-surface">
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="font-body text-label-sm text-light-primary hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-light-surface-container">
                  {notifLoading && notifications.length === 0 ? (
                    <div className="p-6 text-center font-body text-body-sm text-light-on-surface-variant">
                      Loading notifications...
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="p-6 text-center font-body text-body-sm text-light-on-surface-variant">
                      You are all caught up. No alerts right now.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n._id}
                        className={`px-4 py-3 flex items-start justify-between gap-3 ${
                          n.isRead ? 'opacity-75' : 'bg-light-surface-container-low/60'
                        }`}
                      >
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <div className="flex items-center gap-2">
                            {!n.isRead && (
                              <span className="w-2 h-2 rounded-full bg-light-primary shrink-0" />
                            )}
                            <p className="font-title text-label-sm text-light-on-surface truncate">
                              {n.title}
                            </p>
                          </div>
                          <p className="font-body text-body-sm text-light-on-surface-variant">
                            {n.message}
                          </p>
                          <span className="font-mono text-[11px] text-light-on-surface-variant">
                            {formatRelativeTime(n.createdAt)}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {!n.isRead && (
                            <button
                              type="button"
                              onClick={() => handleMarkRead(n._id)}
                              title="Mark read"
                              aria-label="Mark notification as read"
                              className="p-1 rounded text-light-primary hover:bg-light-surface-container cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteNotif(n._id)}
                            title="Dismiss"
                            aria-label="Dismiss notification"
                            className="p-1 rounded text-light-on-surface-variant hover:text-light-error hover:bg-light-error-container cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Primary CTA: New Task */}
          <button
            data-component-id="button-with-icon"
            data-component-type="button"
            data-component-variant="with-icon"
            type="button"
            onClick={() => {
              if (onNewTask) {
                onNewTask();
              } else {
                navigate('/dashboard', { state: { openNewTask: true } });
              }
            }}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-state-change ease-state-change cursor-pointer"
          >
            <Plus className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="font-body text-label-lg">New Task</span>
          </button>

          {/* Profile Avatar */}
          <NavLink
            to="/profile"
            aria-label="My Profile"
            className={({ isActive }) =>
              `w-9 h-9 rounded-full flex items-center justify-center font-headline text-label-sm transition-colors duration-state-change cursor-pointer ${
                isActive
                  ? 'bg-light-primary text-light-on-primary ring-2 ring-light-primary ring-offset-2 ring-offset-light-surface-container-lowest'
                  : 'bg-light-secondary-container text-light-on-secondary-container hover:bg-light-primary hover:text-light-on-primary'
              }`
            }
          >
            {initials}
          </NavLink>
        </div>
      </div>
    </header>
  );
}
