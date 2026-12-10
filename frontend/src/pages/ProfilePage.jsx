import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Laptop, Mail, MapPin, SlidersHorizontal, X } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Navbar from '../components/Navbar';
import { formatRelativeTime, getInitials } from '../utils/date';

const EMPTY_METRICS = {
  totalTasks: 0,
  completedTasks: 0,
  pendingTasks: 0,
  todoTasks: 0,
  inProgressTasks: 0,
  completionPercentage: 0,
};

export default function ProfilePage() {
  const { user, logout, setUser, setTheme } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [metrics, setMetrics] = useState(EMPTY_METRICS);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const showTaskIds = user?.preferences?.showTaskIds !== false;

  const loadProfile = useCallback(async () => {
    try {
      setError('');
      const { data } = await api.get('/users/profile');
      if (data.user) {
        setUser(data.user);
        if (data.user.preferences?.theme) {
          setTheme(data.user.preferences.theme);
        }
      }
      setMetrics({ ...EMPTY_METRICS, ...(data.metrics || {}) });
      setRecentActivity((data.recentActivity || []).slice(0, 8));
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not load profile details.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [setUser, setTheme, showToast]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    const handleFocus = () => {
      loadProfile();
    };
    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [loadProfile]);

  useEffect(() => {
    if (!logoutModalOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setLogoutModalOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [logoutModalOpen]);

  const handleConfirmLogout = async () => {
    await logout();
    setLogoutModalOpen(false);
    showToast('Signed out of TaskFlow', 'info');
    navigate('/login', { replace: true });
  };

  const initials = getInitials(user?.fullName);

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-lg md:px-page-margin py-section flex flex-col gap-gutter-xl">
        {error && (
          <div
            role="alert"
            className="px-4 py-3 rounded-md bg-light-error-container text-light-on-error-container flex items-center justify-between gap-4"
          >
            <span className="font-body text-body-sm">{error}</span>
            <button
              type="button"
              onClick={loadProfile}
              className="px-3 py-1 rounded bg-light-surface-container-lowest text-light-on-surface font-body text-label-sm cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Profile Hero Card */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 md:p-8 flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start gap-5">
            <div className="w-16 h-16 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-headline text-headline-lg shrink-0">
              {initials}
            </div>
            <div className="flex flex-col gap-1.5">
              <h1 className="font-headline text-headline-lg text-light-on-surface">
                {user?.fullName || 'Workspace Member'}
              </h1>
              {user?.bio && (
                <p className="font-body text-body-md text-light-on-surface-variant max-w-prose pt-0.5">
                  {user.bio}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-4 pt-2 text-light-on-surface-variant font-body text-body-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  {user?.email}
                </span>
                {user?.location && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4" aria-hidden="true" />
                    {user.location}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center shrink-0">
            <Link
              data-component-id="button-secondary"
              data-component-type="button"
              data-component-variant="secondary"
              to="/settings#profile-settings"
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              <span className="font-body text-label-lg">Edit Profile</span>
            </Link>
          </div>
        </section>

        {/* Personal Task Metrics */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-xl">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 flex flex-col gap-1">
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Total Tasks
            </span>
            <span className="font-display text-display-md text-light-on-surface tabular-nums">
              {loading ? '—' : metrics.totalTasks}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Created in workspace
            </span>
          </div>

          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 flex flex-col gap-1">
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Completed Tasks
            </span>
            <span className="font-display text-display-md text-light-success tabular-nums">
              {loading ? '—' : metrics.completedTasks}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {loading ? '—' : `${metrics.completionPercentage}% completion rate`}
            </span>
          </div>

          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 flex flex-col gap-1">
            <span className="font-body text-label-sm text-light-on-surface-variant">
              Pending Tasks
            </span>
            <span className="font-display text-display-md text-light-primary tabular-nums">
              {loading ? '—' : metrics.pendingTasks}
            </span>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              {loading
                ? '—'
                : `${metrics.todoTasks} To Do · ${metrics.inProgressTasks} In Progress`}
            </span>
          </div>
        </section>

        {/* Recent Activity */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-light-surface-container flex items-center justify-between gap-4">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Recent Activity
            </h2>
            <Link
              to="/my-tasks"
              className="font-body text-label-sm text-light-primary hover:underline"
            >
              View All Tasks
            </Link>
          </div>
          <div className="divide-y divide-light-surface-container">
            {loading ? (
              <div className="px-6 py-6 text-center font-body text-body-sm text-light-on-surface-variant">
                Loading activity...
              </div>
            ) : recentActivity.length === 0 ? (
              <div className="px-6 py-6 text-center font-body text-body-sm text-light-on-surface-variant">
                No recent activity recorded yet.
              </div>
            ) : (
              recentActivity.map((item) => (
                <div
                  key={item._id}
                  className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-2">
                      {showTaskIds && item.taskCode && (
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          {item.taskCode}
                        </span>
                      )}
                      <span className="font-body text-label-sm text-light-primary">
                        {item.action}
                      </span>
                    </div>
                    <p className="font-title text-title-md text-light-on-surface">
                      {item.taskTitle}
                    </p>
                  </div>
                  <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums shrink-0">
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Current Session & Sign Out */}
        <section className="bg-light-surface-container-low border border-light-outline-variant rounded-lg p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant shrink-0">
              <Laptop className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-0.5">
              <h2 className="font-title text-title-md text-light-on-surface">Current Session</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Signed in as {user?.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLogoutModalOpen(true)}
            className="px-4 py-2 rounded bg-light-surface-container-lowest text-light-error border border-light-outline-variant hover:bg-light-error-container transition-colors duration-state-change cursor-pointer shrink-0"
          >
            <span className="font-body text-label-lg">Sign Out</span>
          </button>
        </section>
      </main>

      {/* Log Out Confirmation Modal */}
      {logoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-light-on-surface/40">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            className="w-full max-w-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg shadow-xl overflow-hidden"
          >
            <header className="px-6 py-4 border-b border-light-surface-container flex items-center justify-between gap-4">
              <h2
                id="logout-title"
                className="font-headline text-headline-md text-light-on-surface"
              >
                Log out of TaskFlow?
              </h2>
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                aria-label="Close dialog"
                className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant hover:bg-light-surface-container-low cursor-pointer"
              >
                <X className="w-[18px] h-[18px]" aria-hidden="true" />
              </button>
            </header>
            <div className="p-6">
              <p className="font-body text-body-md text-light-on-surface-variant">
                You will be returned to the sign-in screen. Your tasks and preferences saved in
                MongoDB will remain intact.
              </p>
            </div>
            <footer className="px-6 py-4 bg-light-surface-container-low border-t border-light-surface-container flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                className="px-4 py-2 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container transition-colors duration-state-change cursor-pointer"
              >
                <span className="font-body text-label-lg">Stay Signed In</span>
              </button>
              <button
                type="button"
                onClick={handleConfirmLogout}
                className="px-4 py-2 rounded bg-light-error text-light-on-error hover:opacity-90 transition-opacity duration-state-change cursor-pointer"
              >
                <span className="font-body text-label-lg">Log Out</span>
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}
