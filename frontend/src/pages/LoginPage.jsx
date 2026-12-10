import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Kanban } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Enter both your workspace email and password.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      const user = await login({
        email: email.trim(),
        password,
        rememberMe,
      });
      showToast(`Welcome back, ${user.fullName}`);
      const defaultPath =
        user?.preferences?.defaultView === 'Analytics' && redirectTo === '/dashboard'
          ? '/analytics'
          : redirectTo;
      navigate(defaultPath, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-gutter-lg py-section bg-light-surface text-light-on-surface">
      <main className="w-full max-w-md flex flex-col gap-gutter-xl">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-8 shadow-sm flex flex-col gap-6">
          {/* Brand Header */}
          <header className="flex flex-col items-center text-center gap-3">
            <div className="w-10 h-10 rounded bg-light-primary text-light-on-primary flex items-center justify-center">
              <Kanban className="w-[22px] h-[22px]" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-headline-lg text-light-on-surface">
                Sign in to TaskFlow
              </h1>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Plan. Prioritize. Progress.
              </p>
            </div>
          </header>

          {error && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded bg-light-error-container text-light-on-error-container font-body text-body-sm"
            >
              {error}
            </div>
          )}

          {resetSent && (
            <div
              role="status"
              className="px-3.5 py-2.5 rounded bg-light-success-container text-light-on-success-container font-body text-body-sm"
            >
              Password reset instructions sent to {email || 'your email'}.
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-sm text-light-on-surface">Work Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="login-password"
                  className="font-body text-label-sm text-light-on-surface"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setResetSent(true)}
                  className="font-body text-label-sm text-light-primary hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="w-full pl-3 pr-10 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-7 h-7 rounded text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-[18px] h-[18px]" aria-hidden="true" />
                  ) : (
                    <Eye className="w-[18px] h-[18px]" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded-sm border-light-outline-variant text-light-primary focus:ring-light-primary"
              />
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Keep me signed in for 14 days
              </span>
            </label>

            <button
              data-component-id="button-primary"
              data-component-type="button"
              data-component-variant="primary"
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change cursor-pointer mt-1 disabled:opacity-60"
            >
              <span className="font-body text-label-lg">
                {submitting ? 'Signing in...' : 'Sign In'}
              </span>
            </button>
          </form>
        </div>

        <p className="text-center font-body text-body-sm text-light-on-surface-variant">
          New to TaskFlow?{' '}
          <Link to="/register" className="font-body text-label-lg text-light-primary hover:underline">
            Create an account
          </Link>
        </p>
      </main>
    </div>
  );
}
