import { useEffect, useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api.js';
import { Avatar } from './Avatar.jsx';

function formatJoinedDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function ProfileDrawer({
  personId,
  initialPerson = null,
  onClose,
  onToggleFriend,
  onAcceptFollow,
  onDeclineFollow,
}) {
  const [person, setPerson] = useState(initialPerson);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const isOpen = Boolean(personId);

  useEffect(() => {
    if (!personId) {
      setPerson(null);
      setError('');
      setLoading(false);
      return undefined;
    }

    setPerson(initialPerson && initialPerson.id === personId ? initialPerson : null);
    setError('');
    setLoading(true);

    let cancelled = false;
    api
      .getUser(personId)
      .then((data) => {
        if (!cancelled && data && data.user) {
          setPerson(data.user);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Could not load profile details.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [personId, initialPerson]);

  useEffect(() => {
    if (!isOpen) return undefined;

    function handleKeyDown(e) {
      if (e.key === 'Escape' && onClose) {
        onClose();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const followStatus =
    person?.followStatus || (person?.isFriend ? 'mutual' : 'none');

  async function handleFollow() {
    if (!person || busy || !onToggleFriend) return;
    setBusy(true);
    setError('');
    try {
      const result = await onToggleFriend(person, true);
      const nextStatus = result?.followStatus || 'pending_sent';
      setPerson((prev) =>
        prev
          ? {
              ...prev,
              followStatus: nextStatus,
              isFriend: nextStatus === 'mutual',
              friendsCount:
                nextStatus === 'mutual' && typeof prev.friendsCount === 'number'
                  ? prev.friendsCount + 1
                  : prev.friendsCount,
            }
          : prev
      );
    } catch (err) {
      setError(err.message || 'Could not update follow status.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveOrCancel() {
    if (!person || busy || !onToggleFriend) return;
    setBusy(true);
    setError('');
    try {
      const wasMutual = followStatus === 'mutual';
      await onToggleFriend(person, false);
      setPerson((prev) =>
        prev
          ? {
              ...prev,
              followStatus: 'none',
              isFriend: false,
              friendsCount:
                wasMutual && typeof prev.friendsCount === 'number'
                  ? Math.max(0, prev.friendsCount - 1)
                  : prev.friendsCount,
            }
          : prev
      );
    } catch (err) {
      setError(err.message || 'Could not update follow status.');
    } finally {
      setBusy(false);
    }
  }

  async function handleAccept() {
    if (!person || busy) return;
    setBusy(true);
    setError('');
    try {
      if (onAcceptFollow) {
        await onAcceptFollow(person);
      } else if (onToggleFriend) {
        await onToggleFriend(person, true);
      }
      setPerson((prev) =>
        prev
          ? {
              ...prev,
              followStatus: 'mutual',
              isFriend: true,
              friendsCount:
                typeof prev.friendsCount === 'number'
                  ? prev.friendsCount + 1
                  : prev.friendsCount,
            }
          : prev
      );
    } catch (err) {
      setError(err.message || 'Could not accept follow request.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDecline() {
    if (!person || busy) return;
    setBusy(true);
    setError('');
    try {
      if (onDeclineFollow) {
        await onDeclineFollow(person);
      } else if (onToggleFriend) {
        await onToggleFriend(person, false);
      }
      setPerson((prev) =>
        prev
          ? {
              ...prev,
              followStatus: 'none',
              isFriend: false,
            }
          : prev
      );
    } catch (err) {
      setError(err.message || 'Could not decline follow request.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={person ? `${person.fullName} profile` : 'Profile details'}
    >
      <aside className="drawer">
        <div className="drawer__header">
          <span className="drawer__eyebrow">Directory Entry</span>
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm"
            onClick={onClose}
            aria-label="Close profile drawer"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div className="drawer__body">
          {error && (
            <div className="alert alert--error" role="alert">
              <span>{error}</span>
            </div>
          )}

          {loading && !person ? (
            <div className="form-stack">
              <div className="skeleton-row">
                <div className="skeleton-avatar" />
                <div className="form-stack" style={{ flex: 1, gap: 8 }}>
                  <div className="skeleton-line skeleton-line--medium" />
                  <div className="skeleton-line skeleton-line--short" />
                </div>
              </div>
              <div className="skeleton-line" />
              <div className="skeleton-line skeleton-line--medium" />
            </div>
          ) : person ? (
            <>
              <div className="drawer__hero">
                <Avatar src={person.avatarUrl} name={person.fullName} size="lg" />
                <div className="drawer__identity">
                  <h2 className="drawer__name">{person.fullName}</h2>
                  <span className="drawer__handle">@{person.username}</span>
                </div>
              </div>

              {(typeof person.friendsCount === 'number' ||
                typeof person.mutualFriendsCount === 'number') && (
                <div className="drawer__stats">
                  <div className="drawer__stat">
                    <span className="drawer__stat-value">
                      {typeof person.friendsCount === 'number'
                        ? person.friendsCount
                        : '—'}
                    </span>
                    <span className="drawer__stat-label">Friends</span>
                  </div>
                  <div className="drawer__stat">
                    <span className="drawer__stat-value">
                      {typeof person.mutualFriendsCount === 'number'
                        ? person.mutualFriendsCount
                        : '—'}
                    </span>
                    <span className="drawer__stat-label">Mutual</span>
                  </div>
                </div>
              )}

              <div className="drawer__section">
                <span className="drawer__section-label">About</span>
                <p
                  className={`drawer__bio${person.bio ? '' : ' text-muted'}`}
                  style={person.bio ? undefined : { fontStyle: 'italic' }}
                >
                  {person.bio || 'No bio added yet.'}
                </p>
              </div>

              <div className="drawer__meta-list">
                {person.location && (
                  <div className="drawer__meta-item">
                    <MapPin size={15} strokeWidth={1.5} aria-hidden="true" />
                    <span>{person.location}</span>
                  </div>
                )}

                {person.createdAt && (
                  <div className="drawer__meta-item">
                    <Calendar size={15} strokeWidth={1.5} aria-hidden="true" />
                    <span>Joined {formatJoinedDate(person.createdAt)}</span>
                  </div>
                )}

                {followStatus === 'mutual' && (
                  <div className="drawer__meta-item text-accent">
                    <UserCheck size={15} strokeWidth={1.5} aria-hidden="true" />
                    <span>Mutual follow</span>
                  </div>
                )}

                {followStatus === 'pending_sent' && (
                  <div className="drawer__meta-item text-muted">
                    <Clock size={15} strokeWidth={1.5} aria-hidden="true" />
                    <span>Follow request sent — waiting for approval</span>
                  </div>
                )}

                {followStatus === 'pending_received' && (
                  <div className="drawer__meta-item text-accent">
                    <UserPlus size={15} strokeWidth={1.5} aria-hidden="true" />
                    <span>Followed you — waiting for your approval</span>
                  </div>
                )}

                {typeof person.mutualFriendsCount === 'number' &&
                  person.mutualFriendsCount > 0 && (
                    <div className="drawer__meta-item">
                      <Users size={15} strokeWidth={1.5} aria-hidden="true" />
                      <span>
                        {person.mutualFriendsCount} mutual{' '}
                        {person.mutualFriendsCount === 1 ? 'friend' : 'friends'}
                      </span>
                    </div>
                  )}
              </div>
            </>
          ) : null}
        </div>

        {person && (onToggleFriend || onAcceptFollow || onDeclineFollow) && (
          <div className="drawer__footer" style={{ display: 'flex', gap: 8 }}>
            {followStatus === 'mutual' ? (
              <button
                type="button"
                className="btn btn-danger-ghost btn-block"
                onClick={handleRemoveOrCancel}
                disabled={busy}
              >
                <UserMinus size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>{busy ? 'Updating...' : 'Unfollow'}</span>
              </button>
            ) : followStatus === 'pending_sent' ? (
              <button
                type="button"
                className="btn btn-secondary btn-block"
                onClick={handleRemoveOrCancel}
                disabled={busy}
              >
                <Clock size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>{busy ? 'Cancelling...' : 'Cancel request'}</span>
              </button>
            ) : followStatus === 'pending_received' ? (
              <>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  onClick={handleAccept}
                  disabled={busy}
                >
                  <UserCheck size={16} strokeWidth={1.5} aria-hidden="true" />
                  <span>{busy ? 'Updating...' : 'Follow back & approve'}</span>
                </button>
                <button
                  type="button"
                  className="btn btn-danger-ghost"
                  onClick={handleDecline}
                  disabled={busy}
                >
                  Decline
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-block"
                onClick={handleFollow}
                disabled={busy}
              >
                <UserPlus size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>{busy ? 'Sending...' : 'Follow'}</span>
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}

export default ProfileDrawer;
