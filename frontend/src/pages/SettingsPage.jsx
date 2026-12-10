import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Navbar from '../components/Navbar';
import { getInitials } from '../utils/date';

function PreferenceToggle({ id, label, description, checked, onChange }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 border-b border-light-surface-container last:border-b-0">
      <div className="flex flex-col gap-0.5">
        <label
          htmlFor={id}
          className="font-title text-title-md text-light-on-surface cursor-pointer"
        >
          {label}
        </label>
        <p className="font-body text-body-sm text-light-on-surface-variant">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
          checked ? 'bg-light-primary' : 'bg-light-surface-container-highest'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-light-surface-container-lowest shadow-sm transition-transform duration-state-change ease-state-change ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export default function SettingsPage() {
  const { user, setUser, setTheme } = useAuth();
  const { showToast } = useToast();
  const location = useLocation();

  useEffect(() => {
    if (location.hash === '#profile-settings') {
      const el = document.getElementById('profile-settings');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [location.hash]);

  const [form, setForm] = useState({
    fullName: '',
    role: '',
    email: '',
    handle: '',
    location: '',
    bio: '',
    defaultView: 'Dashboard',
    defaultPriority: 'Med',
    compactDensity: false,
    showTaskIds: true,
    dueDateReminders: true,
    highPriorityAlerts: true,
    theme: 'light',
  });

  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (!user) return;
    setForm({
      fullName: user.fullName || '',
      role: user.role || '',
      email: user.email || '',
      handle: user.handle || '',
      location: user.location || '',
      bio: user.bio || '',
      defaultView: user.preferences?.defaultView || 'Dashboard',
      defaultPriority: user.preferences?.defaultPriority || 'Med',
      compactDensity: Boolean(user.preferences?.compactDensity),
      showTaskIds: user.preferences?.showTaskIds !== false,
      dueDateReminders: user.preferences?.dueDateReminders !== false,
      highPriorityAlerts: user.preferences?.highPriorityAlerts !== false,
      theme: user.preferences?.theme || 'light',
    });
  }, [user]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key === 'theme') {
      setTheme(value);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim()) {
      showToast('Full name and email are required.', 'error');
      return;
    }

    try {
      setSaving(true);
      const { data } = await api.put('/users/settings', form);
      setUser(data.user);
      setTheme(data.preferences?.theme || form.theme);
      setSavedBanner(true);
      showToast('Preferences saved to workspace');
      setTimeout(() => setSavedBanner(false), 3000);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save preferences', 'error');
    } finally {
      setSaving(false);
    }
  };

  const initials = getInitials(form.fullName);

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-lg md:px-page-margin py-section flex flex-col gap-gutter-xl">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            Settings &amp; Preferences
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Personalize your workspace and manage your account, themes, and notifications.
          </p>
        </div>

        {savedBanner && (
          <div
            role="status"
            className="px-4 py-3 rounded-md bg-light-success-container text-light-on-success-container flex items-center gap-2"
          >
            <CheckCircle2 className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="font-body text-label-lg">Preferences saved to workspace.</span>
          </div>
        )}

        <form onSubmit={handleSave} className="flex flex-col gap-gutter-xl">
          {/* Identity Block */}
          <section
            id="profile-settings"
            className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-5 scroll-mt-24"
          >
            <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-light-surface-container">
              <div className="w-14 h-14 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center font-headline text-headline-md shrink-0">
                {initials}
              </div>
              <div className="flex flex-col gap-0.5">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  {form.fullName || 'Workspace Member'}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {form.email}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-sm text-light-on-surface">Full Name</span>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => updateField('fullName', e.target.value)}
                  className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                />
              </label>

              {/* <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-sm text-light-on-surface">Role</span>
                <input
                  type="text"
                  value={form.role}
                  onChange={(e) => updateField('role', e.target.value)}
                  className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                />
              </label> */}

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-sm text-light-on-surface">
                  Email
                </span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-sm text-light-on-surface">Location</span>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  placeholder="Ghaziabad, India"
                  className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5 sm:col-span-2">
                <span className="font-body text-label-sm text-light-on-surface">Bio</span>
                <textarea
                  rows="2"
                  value={form.bio}
                  onChange={(e) => updateField('bio', e.target.value)}
                  className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none resize-none"
                />
              </label>
            </div>
          </section>

          {/* Workspace & Board Preferences */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
            <div className="flex flex-col gap-0.5 pb-2 border-b border-light-surface-container">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Workspace Preferences
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Customize default task creation values, appearance theme, and card display density.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-2">
              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-sm text-light-on-surface">
                  Default Home Page
                </span>
                <select
                  value={form.defaultView}
                  onChange={(e) => updateField('defaultView', e.target.value)}
                  className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                >
                  <option value="Dashboard">Dashboard</option>
                  <option value="Analytics">Analytics Overview</option>
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-sm text-light-on-surface">
                  Default Task Priority
                </span>
                <select
                  value={form.defaultPriority}
                  onChange={(e) => updateField('defaultPriority', e.target.value)}
                  className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                >
                  <option value="High">High</option>
                  <option value="Med">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-sm text-light-on-surface">
                  Appearance
                </span>
                <select
                  value={form.theme}
                  onChange={(e) => updateField('theme', e.target.value)}
                  className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                >
                  <option value="light">Light Mode</option>
                  <option value="dark">Dark Mode</option>
                </select>
              </label>
            </div>

            <div className="flex flex-col">
              {/* <PreferenceToggle
                id="toggle-compact"
                label="Compact card density"
                description="Reduce vertical padding inside TaskCard items to fit more deliverables per column."
                checked={form.compactDensity}
                onChange={(val) => updateField('compactDensity', val)}
              /> */}
              <PreferenceToggle
                id="toggle-ids"
                label="Show Task IDs"
                description="Display unique task IDs on each task card."
                checked={form.showTaskIds}
                onChange={(val) => updateField('showTaskIds', val)}
              />
            </div>
          </section>

          {/* Notifications */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
            <div className="flex flex-col gap-0.5 pb-2 border-b border-light-surface-container">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Notifications &amp; Reminders
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Manage your task reminders and important deadline alerts.
              </p>
            </div>

            <div className="flex flex-col">
              <PreferenceToggle
                id="toggle-reminders"
                label="Due Date Reminders"
                description="Receive a reminder 24 hours before a task is due."
                checked={form.dueDateReminders}
                onChange={(val) => updateField('dueDateReminders', val)}
              />
              <PreferenceToggle
                id="toggle-high-alerts"
                label="High-Priority Task Alerts"
                description="Get notified when high-priority tasks become overdue."
                checked={form.highPriorityAlerts}
                onChange={(val) => updateField('highPriorityAlerts', val)}
              />
            </div>
          </section>

          <div className="flex items-center justify-end gap-3">
            <Link
              data-component-id="button-secondary"
              data-component-type="button"
              data-component-variant="secondary"
              to="/dashboard"
              className="px-4 py-2.5 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change cursor-pointer"
            >
              <span className="font-body text-label-lg">Back to Dashboard</span>
            </Link>
            <button
              data-component-id="button-primary"
              data-component-type="button"
              data-component-variant="primary"
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer disabled:opacity-60"
            >
              <span className="font-body text-label-lg">
                {saving ? 'Saving...' : 'Save Changes'}
              </span>
            </button>
          </div>
        </form>

      </main>
    </div>
  );
}
