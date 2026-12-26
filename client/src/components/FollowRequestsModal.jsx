import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Check,
  Clock,
  MapPin,
  UserCheck,
  X,
} from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Avatar } from './Avatar.jsx';

function formatRelativeDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function FollowRequestsModal({ isOpen, onClose, onChanged }) {
  const { setFriendsCount, setPendingIncomingCount } = useAuth();

  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [hasIncoming, setHasIncoming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [busyIds, setBusyIds] = useState(() => new Set());

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getFollowRequests();
      const inc = Array.isArray(data?.incoming) ? data.incoming : [];
      const out = Array.isArray(data?.outgoing) ? data.outgoing : [];
      setIncoming(inc);
      setOutgoing(out);
      setHasIncoming(Boolean(data?.hasIncoming ?? inc.length > 0));
      setPendingIncomingCount(
        typeof data?.incomingCount === 'number' ? data.incomingCount : inc.length
      );
    } catch (err) {
      setError(err.message || 'Could not load follow requests.');
    } finally {
      setLoading(false);
    }
  }, [setPendingIncomingCount]);

  useEffect(() => {
    if (isOpen) {
      loadRequests();
    }
  }, [isOpen, loadRequests]);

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

  function setPersonBusy(id, busy) {
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (busy) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function handleAccept(person) {
    if (!person || busyIds.has(person.id)) return;
    setPersonBusy(person.id, true);
    setError('');
    try {
      const data = await api.acceptFollow(person.id);
      setIncoming((prev) => {
        const next = prev.filter((p) => p.id !== person.id);
        setHasIncoming(next.length > 0);
        return next;
      });
      if (typeof data?.friendsCount === 'number') {
        setFriendsCount(data.friendsCount);
      }
      if (typeof data?.pendingIncomingCount === 'number') {
        setPendingIncomingCount(data.pendingIncomingCount);
      } else {
        setPendingIncomingCount((prev) => Math.max(0, prev - 1));
      }
      if (onChanged) onChanged();
    } catch (err) {
      setError(err.message || `Could not accept follow from ${person.fullName}.`);
    } finally {
      setPersonBusy(person.id, false);
    }
  }

  async function handleDecline(person) {
    if (!person || busyIds.has(person.id)) return;
    setPersonBusy(person.id, true);
    setError('');
    try {
      const data = await api.declineFollow(person.id);
      setIncoming((prev) => {
        const next = prev.filter((p) => p.id !== person.id);
        setHasIncoming(next.length > 0);
        return next;
      });
      if (typeof data?.pendingIncomingCount === 'number') {
        setPendingIncomingCount(data.pendingIncomingCount);
      } else {
        setPendingIncomingCount((prev) => Math.max(0, prev - 1));
      }
      if (onChanged) onChanged();
    } catch (err) {
      setError(err.message || `Could not decline follow from ${person.fullName}.`);
    } finally {
      setPersonBusy(person.id, false);
    }
  }

  async function handleCancelOutgoing(person) {
    if (!person || busyIds.has(person.id)) return;
    setPersonBusy(person.id, true);
    setError('');
    try {
      await api.removeFriend(person.id);
      setOutgoing((prev) => prev.filter((p) => p.id !== person.id));
      if (onChanged) onChanged();
    } catch (err) {
      setError(err.message || `Could not cancel request to ${person.fullName}.`);
    } finally {
      setPersonBusy(person.id, false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="follow-modal-title"
    >
      <div className="follow-modal">
        <div className="follow-modal__header">
          <div className="follow-modal__title-wrap">
            <Bell size={18} strokeWidth={1.6} aria-hidden="true" />
            <h2 id="follow-modal-title" className="follow-modal__title">
              Follow Requests
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm"
            onClick={onClose}
            aria-label="Close follow requests window"
          >
            <X size={18} strokeWidth={1.6} />
          </button>
        </div>

        <div className="follow-modal__body">
          {error && (
            <div className="alert alert--error" role="alert">
              <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="form-stack" aria-busy="true" aria-label="Loading follow requests">
              {[1, 2].map((idx) => (
                <div key={idx} className="skeleton-row">
                  <div className="skeleton-avatar" />
                  <div className="form-stack" style={{ flex: 1, gap: 6 }}>
                    <div className="skeleton-line skeleton-line--medium" />
                    <div className="skeleton-line skeleton-line--short" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              <div
                className={`follow-modal__status${
                  hasIncoming ? ' follow-modal__status--active' : ''
                }`}
              >
                {hasIncoming ? (
                  <UserCheck
                    size={18}
                    strokeWidth={1.6}
                    className="follow-modal__status-icon"
                    aria-hidden="true"
                  />
                ) : (
                  <Bell
                    size={18}
                    strokeWidth={1.6}
                    className="follow-modal__status-icon"
                    aria-hidden="true"
                  />
                )}
                <div className="follow-modal__status-copy">
                  {hasIncoming ? (
                    <>
                      <strong>
                        {incoming.length}{' '}
                        {incoming.length === 1
                          ? 'person followed you!'
                          : 'people followed you!'}
                      </strong>
                      <div className="follow-modal__status-sub">
                        Approve and follow back to complete the mutual connection.
                      </div>
                    </>
                  ) : (
                    <>
                      <strong>No one has followed you yet</strong>
                      <div className="follow-modal__status-sub">
                        When someone sends you a follow request, it will appear here for your approval.
                      </div>
                    </>
                  )}
                </div>
              </div>

              {incoming.length > 0 && (
                <div className="follow-modal__section">
                  <span className="drawer__section-label">
                    Waiting for your approval ({incoming.length})
                  </span>
                  {incoming.map((person) => {
                    const busy = busyIds.has(person.id);
                    return (
                      <div key={person.id} className="follow-modal__row">
                        <div className="follow-modal__person">
                          <Avatar src={person.avatarUrl} name={person.fullName} size="sm" />
                          <div className="follow-modal__person-info">
                            <div className="follow-modal__person-name">
                              {person.fullName}
                            </div>
                            <div className="follow-modal__person-meta">
                              <span>@{person.username}</span>
                              {person.location && (
                                <span className="follow-modal__meta-chip">
                                  <MapPin size={11} strokeWidth={1.5} aria-hidden="true" />
                                  {person.location}
                                </span>
                              )}
                              {person.requestedAt && (
                                <span>· {formatRelativeDate(person.requestedAt)}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="follow-modal__actions">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => handleAccept(person)}
                            disabled={busy}
                          >
                            <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                            <span>{busy ? '...' : 'Follow back'}</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-ghost btn-sm"
                            onClick={() => handleDecline(person)}
                            disabled={busy}
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {outgoing.length > 0 && (
                <div className="follow-modal__section">
                  <span className="drawer__section-label">
                    Sent requests — pending approval ({outgoing.length})
                  </span>
                  {outgoing.map((person) => {
                    const busy = busyIds.has(person.id);
                    return (
                      <div key={person.id} className="follow-modal__row">
                        <div className="follow-modal__person">
                          <Avatar src={person.avatarUrl} name={person.fullName} size="sm" />
                          <div className="follow-modal__person-info">
                            <div className="follow-modal__person-name">
                              {person.fullName}
                            </div>
                            <div className="follow-modal__person-meta">
                              <Clock size={11} strokeWidth={1.5} aria-hidden="true" />
                              <span>@{person.username} · Pending</span>
                            </div>
                          </div>
                        </div>

                        <div className="follow-modal__actions">
                          <button
                            type="button"
                            className="btn btn-danger-ghost btn-sm"
                            onClick={() => handleCancelOutgoing(person)}
                            disabled={busy}
                          >
                            {busy ? '...' : 'Cancel'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default FollowRequestsModal;
