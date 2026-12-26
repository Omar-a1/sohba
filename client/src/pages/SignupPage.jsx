import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, BookUser, Eye, EyeOff, MapPin, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Avatar } from '../components/Avatar.jsx';
import { ThemeToggle } from '../components/ThemeToggle.jsx';

function validateAvatarUrl(value) {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.length > 1000) {
    return 'Image URL must be 1000 characters or fewer.';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'Image URL must start with http:// or https://.';
    }
    return '';
  } catch {
    return 'Please enter a valid http:// or https:// image URL.';
  }
}

export function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [location, setLocation] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  const [error, setError] = useState('');
  const [avatarError, setAvatarError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const previewName = fullName.trim() || 'Your name';
  const previewHandle = username.trim()
    ? `@${username.trim().toLowerCase()}`
    : '@username';
  const previewLocation = location.trim();
  const previewBio = bio.trim();
  const previewAvatar = avatarUrl.trim() && !validateAvatarUrl(avatarUrl)
    ? avatarUrl.trim()
    : '';

  function handleAvatarChange(e) {
    const next = e.target.value;
    setAvatarUrl(next);
    setAvatarError(validateAvatarUrl(next));
    if (error) setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const cleanFullName = fullName.trim();
    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();
    const cleanAvatarUrl = avatarUrl.trim();

    if (!cleanFullName || cleanFullName.length < 2) {
      setError('Full name is required (at least 2 characters).');
      return;
    }
    if (
      cleanUsername.length < 3 ||
      cleanUsername.length > 32 ||
      !/^[a-z0-9_.-]+$/.test(cleanUsername)
    ) {
      setError(
        'Username must be 3-32 characters and may only contain letters, numbers, dots, underscores, or hyphens.'
      );
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    const urlValidationError = validateAvatarUrl(cleanAvatarUrl);
    if (urlValidationError) {
      setAvatarError(urlValidationError);
      setError(urlValidationError);
      return;
    }

    setError('');
    setAvatarError('');
    setSubmitting(true);

    try {
      await signup({
        fullName: cleanFullName,
        username: cleanUsername,
        email: cleanEmail,
        password,
        location: location.trim(),
        bio: bio.trim(),
        avatarUrl: cleanAvatarUrl,
      });
      navigate('/explore', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not create your account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-shell auth-shell--split">
        <section className="auth-sheet" aria-labelledby="signup-heading">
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
            <h1 id="signup-heading" className="auth-title">
              Create account
            </h1>
            <p className="auth-subtitle">
              Add your entry to the directory so friends can find and connect with you.
            </p>
          </div>

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            {error && (
              <div className="alert alert--error" role="alert">
                <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="signup-fullname" className="field__label">
                  Full name
                </label>
                <input
                  id="signup-fullname"
                  name="fullName"
                  type="text"
                  autoComplete="name"
                  className="input"
                  placeholder="Salma Ibrahim"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (error) setError('');
                  }}
                  disabled={submitting}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="signup-username" className="field__label">
                  Username
                </label>
                <input
                  id="signup-username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  className="input input--mono"
                  placeholder="salma.ibrahim"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (error) setError('');
                  }}
                  disabled={submitting}
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="signup-email" className="field__label">
                  Email
                </label>
                <input
                  id="signup-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  className="input"
                  placeholder="salma@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError('');
                  }}
                  disabled={submitting}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="signup-password" className="field__label">
                  Password
                </label>
                <div className="input-wrap">
                  <input
                    id="signup-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className="input input--with-action"
                    placeholder="At least 6 characters"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError('');
                    }}
                    disabled={submitting}
                    minLength={6}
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
            </div>

            <div className="field">
              <div className="field__row">
                <label htmlFor="signup-location" className="field__label">
                  Location
                </label>
                <span className="field__optional">Optional</span>
              </div>
              <input
                id="signup-location"
                name="location"
                type="text"
                className="input"
                placeholder="Cairo, Egypt"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="field">
              <div className="field__row">
                <label htmlFor="signup-bio" className="field__label">
                  Short bio
                </label>
                <span className="field__optional">Optional · {bio.length}/280</span>
              </div>
              <textarea
                id="signup-bio"
                name="bio"
                className="textarea"
                placeholder="A sentence about what you do or enjoy reading."
                maxLength={280}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="field">
              <div className="field__row">
                <label htmlFor="signup-avatar-url" className="field__label">
                  Image URL
                </label>
                <span className="field__optional">Optional</span>
              </div>
              <div className="input-wrap">
                <input
                  id="signup-avatar-url"
                  name="avatarUrl"
                  type="url"
                  className={`input input--mono${avatarUrl ? ' input--with-action' : ''}${
                    avatarError ? ' input--invalid' : ''
                  }`}
                  placeholder="https://example.com/photo.jpg"
                  value={avatarUrl}
                  onChange={handleAvatarChange}
                  disabled={submitting}
                  aria-invalid={Boolean(avatarError)}
                  aria-describedby={
                    avatarError ? 'signup-avatar-error' : 'signup-avatar-hint'
                  }
                />
                {avatarUrl && (
                  <button
                    type="button"
                    className="input-wrap__action"
                    onClick={() => {
                      setAvatarUrl('');
                      setAvatarError('');
                    }}
                    aria-label="Clear image URL"
                    title="Clear image URL"
                  >
                    <X size={15} strokeWidth={1.5} />
                  </button>
                )}
              </div>
              {avatarError ? (
                <span id="signup-avatar-error" className="field__error">
                  {avatarError}
                </span>
              ) : (
                <span id="signup-avatar-hint" className="field__hint">
                  Paste an http:// or https:// image link to preview your portrait. Leave
                  blank or clear anytime to use your monogram initials.
                </span>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg btn-block"
              disabled={submitting}
            >
              {submitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="auth-footer">
            Already have an account?{' '}
            <Link to="/login" className="text-link">
              Sign in
            </Link>
          </p>
        </section>

        <aside className="auth-preview-col" aria-label="Live directory card preview">
          <span className="auth-preview-label">Directory preview</span>
          <div className="auth-preview-card">
            <div className="auth-preview-head">
              <Avatar src={previewAvatar} name={previewName} size="lg" />
              <div style={{ minWidth: 0 }}>
                <div className="auth-preview-name">{previewName}</div>
                <div className="auth-preview-handle">{previewHandle}</div>
              </div>
            </div>

            {previewLocation && (
              <div className="auth-preview-meta">
                <MapPin size={13} strokeWidth={1.5} aria-hidden="true" />
                <span>{previewLocation}</span>
              </div>
            )}

            <p
              className={`auth-preview-bio${previewBio ? '' : ' text-muted'}`}
              style={previewBio ? undefined : { fontStyle: 'italic' }}
            >
              {previewBio || 'Your short bio will appear here in the Explore directory.'}
            </p>
          </div>
          <p className="field__hint">
            New accounts appear at the top of Explore right after joining.
          </p>
        </aside>
      </div>
    </main>
  );
}

export default SignupPage;
