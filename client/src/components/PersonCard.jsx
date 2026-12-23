import { Check, MapPin, UserMinus, UserPlus } from 'lucide-react';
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
  onRemove,
  onSelect,
  busy = false,
  metaText,
}) {
  if (!person) return null;

  const isFriend = Boolean(person.isFriend);
  const showNew = isNewAccount(person.createdAt);
  const footerMeta =
    metaText ||
    (person.friendsSince
      ? `Friends since ${formatShortDate(person.friendsSince)}`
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

  function handleToggle(e) {
    e.stopPropagation();
    if (busy) return;
    if (isFriend) {
      if (onRemove) onRemove(person);
    } else if (onAdd) {
      onAdd(person);
    }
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
          {isFriend ? (
            <button
              type="button"
              className="btn btn-sm btn-friend-added"
              onClick={handleToggle}
              disabled={busy}
              aria-label={`Remove ${person.fullName} from friends`}
            >
              <span className="label-default">
                <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>{busy ? 'Updating...' : 'Friends'}</span>
              </span>
              <span className="label-hover">
                <UserMinus size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Remove</span>
              </span>
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={handleToggle}
              disabled={busy}
              aria-label={`Add ${person.fullName} as a friend`}
            >
              <UserPlus size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>{busy ? 'Adding...' : 'Add friend'}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export default PersonCard;
