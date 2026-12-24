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
      className="drawer-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="follow-modal-title"
      style={{ alignItems: 'center', justifyContent: 'center', padding: 16 }}
    >
      <div
        className="follow-modal"
        style={{
          background: 'var(--bg-surface, #fff)',
          border: '1px solid var(--border-subtle, #e5e7eb)',
          borderRadius: 16,
          width: '100%',
          maxWidth: 520,
          maxHeight: '85vh',
          display: 'flex',
          flexDirection: 'column',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.16)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-subtle, #e5e7eb)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Bell size={18} strokeWidth={1.6} aria-hidden="true" />
            <h2
              id="follow-modal-title"
              style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600 }}
            >
              Follow Requests
            </h2>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm"
            onClick={onClose}
            aria-label="Close follow requests window"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div style={{ padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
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
                style={{
                  padding: '14px 16px',
                  borderRadius: 12,
                  background: hasIncoming
                    ? 'rgba(16, 185, 129, 0.08)'
                    : 'var(--bg-muted, #f5f5f4)',
                  border: hasIncoming
                    ? '1px solid rgba(16, 185, 129, 0.25)'
                    : '1px solid var(--border-subtle, #e5e7eb)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 10,
                }}
              >
                {hasIncoming ? (
                  <UserCheck size={18} strokeWidth={1.6} style={{ color: '#059669', flexShrink: 0, marginTop: 2 }} />
                ) : (
                  <Bell size={18} strokeWidth={1.6} style={{ color: 'var(--text-muted, #71717a)', flexShrink: 0, marginTop: 2 }} />
                )}
                <div style={{ fontSize: '0.9rem', lineHeight: 1.45 }}>
                  {hasIncoming ? (
                    <>
                      <strong>
                        {incoming.length}{' '}
                        {incoming.length === 1
                          ? 'person followed you!'
                          : 'people followed you!'}
                      </strong>
                      <div className="text-muted" style={{ fontSize: '0.82rem', marginTop: 2 }}>
                        Approve and follow back to complete the mutual connection.
                      </div>
                    </>
                  ) : (
                    <>
                      <strong>No one has followed you yet</strong>
                      <div className="text-muted" style={{ fontSize: '0.82rem', marginTop: 2 }}>
                        When someone sends you a follow request, it will appear here for your approval.
                      </div>
                    </>
                  )}
                </div>
              </div>

              {incoming.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <span
                    className="drawer__section-label"
                    style={{ fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}
                  >
                    Waiting for your approval ({incoming.length})
                  </span>
                  {incoming.map((person) => {
                    const busy = busyIds.has(person.id);
                    return (
                      <div
                        key={person.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 12,
                          padding: '10px 12px',
                          borderRadius: 12,
                          border: '1px solid var(--border-subtle, #e5e7eb)',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                          <Avatar src={person.avatarUrl} name={person.fullName} size="sm" />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                              {person.fullName}
                            </div>
                            <div
                              className="text-muted"
                              style={{
                                fontSize: '0.8rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 6,
                                flexWrap: 'wrap',
                              }}
                            >
                              <span>@{person.username}</span>
                              {person.location && (
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                  <MapPin size={11} strokeWidth={1.5} />
                                  {person.location}
                                </span>
                              )}
                              {person.requestedAt && (
                                <span>· {formatRelativeDate(person.requestedAt)}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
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
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
                  <span
                    className="drawer__section-label"
                    style={{ fontSize: '0.75rem', fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}
                  >
                    Sent requests — pending approval ({outgoing.length})
                  </span>
                  {outgoing.map((person) => {
                    const busy = busyIds.has(person.id);
                    return (
                      <div
                        key={person.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 12,
                          padding: '10px 12px',
                          borderRadius: 12,
                          border: '1px solid var(--border-subtle, #e5e7eb)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                          <Avatar src={person.avatarUrl} name={person.fullName} size="sm" />
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                              {person.fullName}
                            </div>
                            <div className="text-muted" style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                              <Clock size={11} strokeWidth={1.5} />
                              <span>@{person.username} · Pending</span>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleCancelOutgoing(person)}
                          disabled={busy}
                        >
                          {busy ? '...' : 'Cancel'}
                        </button>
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
