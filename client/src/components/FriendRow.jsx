import { UserMinus } from 'lucide-react';
import { Avatar } from './Avatar.jsx';

export function FriendRow({
  friend,
  onRemove,
  onSelect,
  busy = false,
  compact = false,
}) {
  if (!friend) return null;

  const subtitle =
    !compact && friend.location
      ? `@${friend.username} · ${friend.location}`
      : `@${friend.username}`;

  function handleSelect() {
    if (onSelect) onSelect(friend);
  }

  function handleRemove(e) {
    e.stopPropagation();
    if (busy || !onRemove) return;
    onRemove(friend);
  }

  return (
    <div className={`friend-row${compact ? ' friend-row--compact' : ''}`}>
      <button
        type="button"
        className="friend-row__main"
        onClick={handleSelect}
        aria-label={`View profile for ${friend.fullName}`}
      >
        <Avatar src={friend.avatarUrl} name={friend.fullName} size="sm" />
        <span className="friend-row__info">
          <span className="friend-row__name">{friend.fullName}</span>
          <span className="friend-row__sub">{subtitle}</span>
        </span>
      </button>

      {onRemove && (
        <button
          type="button"
          className="friend-row__remove"
          onClick={handleRemove}
          disabled={busy}
          title={`Remove ${friend.fullName}`}
          aria-label={`Remove ${friend.fullName} from friends`}
        >
          <UserMinus size={15} strokeWidth={1.5} />
        </button>
      )}
    </div>
  );
}

export default FriendRow;
