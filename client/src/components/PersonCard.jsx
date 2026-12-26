import { Check, Clock, MapPin, UserCheck, UserMinus, UserPlus, X } from 'lucide-react';
import { Avatar } from './Avatar.jsx';

function isNewAccount(createdAt) {
  if (!createdAt) return false;
  const ts = new Date(createdAt).getTime();
  if (Number.isNaN(ts)) return false;
  const ageMs = Date.now() - ts;
  return ageMs >= 0 && ageMs < 24 * 60 * 60 * 1000;
}

function formatShortDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
  });
}

export function PersonCard({
  person,
  onAdd,
  onAccept,
  onDecline,
  onRemove,
  onSelect,
  busy = false,
  metaText,
}) {
  if (!person) return null;

  const followStatus =
    person.followStatus || (person.isFriend ? 'mutual' : 'none');
  const isMutual = followStatus === 'mutual';
  const isPendingSent = followStatus === 'pending_sent';
  const isPendingReceived = followStatus === 'pending_received';

  const showNew = isNewAccount(person.createdAt);
  const footerMeta =
    metaText ||
    (isMutual && person.friendsSince
      ? `Mutual since ${formatShortDate(person.friendsSince)}`
      : isPendingReceived
      ? 'Followed you'
      : isPendingSent
      ? 'Waiting for approval'
      : person.createdAt
      ? `Joined ${formatShortDate(person.createdAt)}`
      : '');

  function handleCardClick() {
    if (onSelect) onSelect(person);
  }

  function handleKeyDown(e) {
    if (e.target !== e.currentTarget) return;
    if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onSelect(person);
    }
  }

  function handleFollow(e) {
    e.stopPropagation();
    if (busy) return;
    if (onAdd) onAdd(person);
  }

  function handleAcceptClick(e) {
    e.stopPropagation();
    if (busy) return;
    if (onAccept) onAccept(person);
    else if (onAdd) onAdd(person);
  }

  function handleDeclineClick(e) {
    e.stopPropagation();
    if (busy) return;
    if (onDecline) onDecline(person);
    else if (onRemove) onRemove(person);
  }

  function handleRemoveClick(e) {
    e.stopPropagation();
    if (busy) return;
    if (onRemove) onRemove(person);
  }

  return (
    <article
      className={`person-card${onSelect ? ' person-card--clickable' : ''}`}
      onClick={onSelect ? handleCardClick : undefined}
      onKeyDown={onSelect ? handleKeyDown : undefined}
      tabIndex={onSelect ? 0 : undefined}
      role={onSelect ? 'button' : undefined}
      aria-label={onSelect ? `View profile for ${person.fullName}` : undefined}
    >
      <div className="person-card__top">
        <Avatar src={person.avatarUrl} name={person.fullName} size="md" />

        <div className="person-card__identity">
          <div className="person-card__name-row">
            <h3 className="person-card__name">{person.fullName}</h3>
            {showNew && <span className="tag tag--new">New</span>}
            {isPendingReceived && (
              <span className="tag tag--accent">Follows you</span>
            )}
          </div>

          <span className="person-card__handle">@{person.username}</span>

          {person.location && (
            <span className="person-card__location">
              <MapPin size={12} strokeWidth={1.5} aria-hidden="true" />
              <span>{person.location}</span>
            </span>
          )}
        </div>
      </div>

      <p
        className={`person-card__bio${person.bio ? '' : ' person-card__bio--empty'}`}
      >
        {person.bio || 'No bio added yet.'}
      </p>

      <div className="person-card__footer">
        {footerMeta && <span className="person-card__meta">{footerMeta}</span>}

        <div className="person-card__actions">
          {isMutual ? (
            <button
              type="button"
              className="btn btn-sm btn-friend-added"
              onClick={handleRemoveClick}
              disabled={busy}
              aria-label={`Unfollow ${person.fullName}`}
            >
              <span className="label-default">
                <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>{busy ? 'Updating...' : 'Mutual'}</span>
              </span>
              <span className="label-hover">
                <UserMinus size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Unfollow</span>
              </span>
            </button>
          ) : isPendingSent ? (
            <button
              type="button"
              className="btn btn-sm btn-pending"
              onClick={handleRemoveClick}
              disabled={busy}
              aria-label={`Cancel follow request to ${person.fullName}`}
              title="Click to cancel request"
            >
              <span className="label-default">
                <Clock size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>{busy ? 'Cancelling...' : 'Pending'}</span>
              </span>
              <span className="label-hover">
                <X size={14} strokeWidth={1.6} aria-hidden="true" />
                <span>Cancel</span>
              </span>
            </button>
          ) : isPendingReceived ? (
            <>
              <button
                type="button"
                className="btn btn-sm btn-primary"
                onClick={handleAcceptClick}
                disabled={busy}
                aria-label={`Follow back and approve ${person.fullName}`}
              >
                <UserCheck size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>{busy ? 'Updating...' : 'Follow back'}</span>
              </button>
              <button
                type="button"
                className="btn btn-sm btn-ghost btn-icon"
                onClick={handleDeclineClick}
                disabled={busy}
                aria-label={`Decline follow request from ${person.fullName}`}
                title="Decline"
              >
                <X size={14} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={handleFollow}
              disabled={busy}
              aria-label={`Follow ${person.fullName}`}
            >
              <UserPlus size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>{busy ? 'Sending...' : 'Follow'}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default PersonCard;
