import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, BookUser, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { ThemeToggle } from '../components/ThemeToggle.jsx';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = location.state?.from?.pathname || '/explore';

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmedIdentifier = identifier.trim();

    if (!trimmedIdentifier) {
      setError('Please enter your email or username.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setError('');
    setSubmitting(true);

    try {
      await login({ identifier: trimmedIdentifier, password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Could not sign in. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-shell">
        <section className="auth-sheet" aria-labelledby="login-heading">
          <div className="auth-header">
            <div className="auth-brand-row">
              <div className="auth-brand">
                <span className="auth-brand__icon" aria-hidden="true">
                  <BookUser size={22} strokeWidth={1.5} />
                </span>
                <span className="auth-brand__name">Sohba</span>
              </div>
              <ThemeToggle />
            </div>
            <h1 id="login-heading" className="auth-title">
              Sign in
            </h1>
            <p className="auth-subtitle">
              Return to your directory to discover people and keep your friends close.
            </p>
          </div>

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            {error && (
              <div className="alert alert--error" role="alert">
                <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="field">
              <label htmlFor="login-identifier" className="field__label">
                Email or username
              </label>
              <input
                id="login-identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                className="input"
                placeholder="nadia@sohba.app or nadia.mansour"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  if (error) setError('');
                }}
                disabled={submitting}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="login-password" className="field__label">
                Password
              </label>
              <div className="input-wrap">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="input input--with-action"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError('');
                  }}
                  disabled={submitting}
                  required
                />
                <button
                  type="button"
                  className="input-wrap__action"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff size={16} strokeWidth={1.5} />
                  ) : (
                    <Eye size={16} strokeWidth={1.5} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-block"
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="auth-footer">
            New to Sohba?{' '}
            <Link to="/signup" className="text-link">
              Create an account
            </Link>
          </p>

          <p className="auth-hint">
            Sample account: <code>nadia@sohba.app</code> / <code>password123</code>
          </p>
        </section>
      </div>
    </main>
  );
}

export default LoginPage;
