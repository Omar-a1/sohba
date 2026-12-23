import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { TopNav } from '../components/TopNav.jsx';
import { Avatar } from '../components/Avatar.jsx';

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

function formatJoinedDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ProfilePage() {
  const { user, friendsCount, updateUser } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [location, setLocation] = useState(user?.location || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');

  const [avatarError, setAvatarError] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFullName(user.fullName || '');
    setLocation(user.location || '');
    setBio(user.bio || '');
    setAvatarUrl(user.avatarUrl || '');
  }, [user]);

  const isDirty =
    fullName !== (user?.fullName || '') ||
    location !== (user?.location || '') ||
    bio !== (user?.bio || '') ||
    avatarUrl !== (user?.avatarUrl || '');

  const validPreviewUrl =
    avatarUrl.trim() && !validateAvatarUrl(avatarUrl) ? avatarUrl.trim() : '';

  function handleAvatarChange(e) {
    const next = e.target.value;
    setAvatarUrl(next);
    setAvatarError(validateAvatarUrl(next));
    if (error) setError('');
    if (success) setSuccess('');
  }

  function handleClearPhoto() {
    setAvatarUrl('');
    setAvatarError('');
    if (success) setSuccess('');
    if (error) setError('');
  }

  function handleReset() {
    setFullName(user?.fullName || '');
    setLocation(user?.location || '');
    setBio(user?.bio || '');
    setAvatarUrl(user?.avatarUrl || '');
    setAvatarError('');
    setError('');
    setSuccess('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanFullName = fullName.trim();
    const cleanAvatarUrl = avatarUrl.trim();

    if (!cleanFullName || cleanFullName.length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    const urlErr = validateAvatarUrl(cleanAvatarUrl);
    if (urlErr) {
      setAvatarError(urlErr);
      setError(urlErr);
      return;
    }

    setError('');
    setAvatarError('');
    setSuccess('');
    setSaving(true);

    try {
      const data = await api.updateProfile({
        fullName: cleanFullName,
        location: location.trim(),
        bio: bio.trim(),
        avatarUrl: cleanAvatarUrl,
      });
      if (data?.user) {
        updateUser(data.user);
      }
      setSuccess('Profile saved.');
    } catch (err) {
      setError(err.message || 'Could not save your changes.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="app-shell">
      <TopNav />

      <main className="page-container page-container--narrow">
        <header className="page-header">
          <div className="page-header__main">
            <h1 className="page-title">Your profile</h1>
            <p className="page-subtitle">
              Update how your entry appears in Explore and to your friends.
            </p>
          </div>
        </header>

        <div className="profile-layout">
          <section className="profile-sheet" aria-label="Edit profile">
            <div className="profile-avatar-block">
              <Avatar
                src={validPreviewUrl}
                name={fullName.trim() || user?.fullName || ''}
                size="xl"
              />
              <div className="profile-avatar-controls">
                <h2 className="profile-avatar-title">
                  {fullName.trim() || user?.fullName || 'Your name'}
                </h2>
                <span className="font-mono text-muted" style={{ fontSize: '0.8125rem' }}>
                  @{user?.username}
                </span>
                <div className="profile-avatar-actions">
                  {avatarUrl.trim() ? (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handleClearPhoto}
                      disabled={saving}
                    >
                      <X size={14} strokeWidth={1.5} aria-hidden="true" />
                      <span>Clear photo</span>
                    </button>
                  ) : (
                    <span className="field__hint">
                      Using monogram initials fallback
                    </span>
                  )}
                </div>
              </div>
            </div>

            <form className="form-stack" onSubmit={handleSubmit} noValidate>
              {error && (
                <div className="alert alert--error" role="alert">
                  <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="alert alert--success" role="status">
                  <CheckCircle2 size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span>{success}</span>
                </div>
              )}

              <div className="field">
                <label htmlFor="profile-fullname" className="field__label">
                  Full name
                </label>
                <input
                  id="profile-fullname"
                  name="fullName"
                  type="text"
                  className="input"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (success) setSuccess('');
                    if (error) setError('');
                  }}
                  disabled={saving}
                  required
                />
              </div>

              <div className="field">
                <div className="field__row">
                  <label htmlFor="profile-location" className="field__label">
                    Location
                  </label>
                  <span className="field__optional">Optional</span>
                </div>
                <input
                  id="profile-location"
                  name="location"
                  type="text"
                  className="input"
                  placeholder="Alexandria, Egypt"
                  value={location}
                  onChange={(e) => {
                    setLocation(e.target.value);
                    if (success) setSuccess('');
                  }}
                  disabled={saving}
                />
              </div>

              <div className="field">
                <div className="field__row">
                  <label htmlFor="profile-bio" className="field__label">
                    Bio
                  </label>
                  <span className="field__optional">{bio.length}/280</span>
                </div>
                <textarea
                  id="profile-bio"
                  name="bio"
                  className="textarea"
                  maxLength={280}
                  placeholder="Tell people a little about yourself."
                  value={bio}
                  onChange={(e) => {
                    setBio(e.target.value);
                    if (success) setSuccess('');
                  }}
                  disabled={saving}
                />
              </div>

              <div className="field">
                <div className="field__row">
                  <label htmlFor="profile-avatar-url" className="field__label">
                    Image URL
                  </label>
                  <span className="field__optional">Optional</span>
                </div>
                <div className="input-wrap">
                  <input
                    id="profile-avatar-url"
                    name="avatarUrl"
                    type="url"
                    className={`input input--mono${avatarUrl ? ' input--with-action' : ''}${
                      avatarError ? ' input--invalid' : ''
                    }`}
                    placeholder="https://example.com/photo.jpg"
                    value={avatarUrl}
                    onChange={handleAvatarChange}
                    disabled={saving}
                    aria-invalid={Boolean(avatarError)}
                    aria-describedby={
                      avatarError ? 'profile-avatar-error' : 'profile-avatar-hint'
                    }
                  />
                  {avatarUrl && (
                    <button
                      type="button"
                      className="input-wrap__action"
                      onClick={handleClearPhoto}
                      aria-label="Clear image URL"
                      title="Clear image URL"
                    >
                      <X size={15} strokeWidth={1.5} />
                    </button>
                  )}
                </div>
                {avatarError ? (
                  <span id="profile-avatar-error" className="field__error">
                    {avatarError}
                  </span>
                ) : (
                  <span id="profile-avatar-hint" className="field__hint">
                    Supports valid http:// or https:// image links. Leave blank to fall
                    back to your monogram initials.
                  </span>
                )}
              </div>

              <div className="profile-actions">
                {isDirty && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleReset}
                    disabled={saving}
                  >
                    Reset
                  </button>
                )}
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving || Boolean(avatarError)}
                >
                  {saving ? 'Saving...' : 'Save changes'}
                </button>
              </div>
            </form>
          </section>

          <aside className="profile-side">
            <div className="profile-readonly-card">
              <h2 className="profile-readonly-card__title">Account details</h2>
              <div className="profile-detail-list">
                <div className="profile-detail-row">
                  <span className="profile-detail-label">Username</span>
                  <span className="profile-detail-value">@{user?.username}</span>
                </div>
                <div className="profile-detail-row">
                  <span className="profile-detail-label">Email</span>
                  <span className="profile-detail-value">{user?.email}</span>
                </div>
                <div className="profile-detail-row">
                  <span className="profile-detail-label">Joined</span>
                  <span className="profile-detail-value">
                    {formatJoinedDate(user?.createdAt)}
                  </span>
                </div>
                <div className="profile-detail-row">
                  <span className="profile-detail-label">Friends</span>
                  <span className="profile-detail-value tabular">{friendsCount}</span>
                </div>
              </div>
            </div>

            <div className="profile-readonly-card">
              <h2 className="profile-readonly-card__title">Directory</h2>
              <div className="profile-nav-links">
                <Link to="/explore" className="btn btn-secondary btn-sm btn-block">
                  <Compass size={15} strokeWidth={1.5} aria-hidden="true" />
                  <span>Back to Explore</span>
                </Link>
                <Link to="/friends" className="btn btn-secondary btn-sm btn-block">
                  <Users size={15} strokeWidth={1.5} aria-hidden="true" />
                  <span>View Friends ({friendsCount})</span>
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default ProfilePage;
