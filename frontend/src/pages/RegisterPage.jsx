import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Kanban } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const passwordStrength =
    password.length === 0 ? 0 : password.length < 6 ? 1 : password.length < 10 ? 2 : 3;
  const strengthLabels = ['', 'Weak', 'Good', 'Strong'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      setError('Please fill in your name, email, and a password of at least 6 characters.');
      return;
    }
    if (!acceptedTerms) {
      setError('Please accept the workspace terms to continue.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
      });
      showToast('Workspace created! Add your first task to get started.');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to create account. Please try again.');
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
                Create your workspace
              </h1>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Start organizing tasks and tracking progress with TaskFlow.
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

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-sm text-light-on-surface">Full Name</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                autoComplete="name"
                className="w-full px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary outline-none"
              />
            </label>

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
              <label
                htmlFor="reg-password"
                className="font-body text-label-sm text-light-on-surface"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  autoComplete="new-password"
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
              {password.length > 0 && (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="grid grid-cols-3 gap-1.5 flex-1">
                    <div
                      className={`h-1.5 rounded-full ${
                        passwordStrength >= 1
                          ? passwordStrength === 1
                            ? 'bg-light-error'
                            : passwordStrength === 2
                            ? 'bg-light-warning'
                            : 'bg-light-success'
                          : 'bg-light-surface-container'
                      }`}
                    />
                    <div
                      className={`h-1.5 rounded-full ${
                        passwordStrength >= 2
                          ? passwordStrength === 2
                            ? 'bg-light-warning'
                            : 'bg-light-success'
                          : 'bg-light-surface-container'
                      }`}
                    />
                    <div
                      className={`h-1.5 rounded-full ${
                        passwordStrength >= 3 ? 'bg-light-success' : 'bg-light-surface-container'
                      }`}
                    />
                  </div>
                  <span className="font-body text-label-sm text-light-on-surface-variant">
                    {strengthLabels[passwordStrength]}
                  </span>
                </div>
              )}
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="rounded-sm border-light-outline-variant text-light-primary focus:ring-light-primary"
              />
              <span className="font-body text-body-sm text-light-on-surface-variant">
                I agree to the TaskFlow workspace terms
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
                {submitting ? 'Creating Account...' : 'Create Account'}
              </span>
            </button>
          </form>
        </div>

        <p className="text-center font-body text-body-sm text-light-on-surface-variant">
          Already have an account?{' '}
          <Link to="/login" className="font-body text-label-lg text-light-primary hover:underline">
            Sign in instead
          </Link>
        </p>
      </main>
    </div>
  );
}
