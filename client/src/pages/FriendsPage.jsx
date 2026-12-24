import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Compass, Search, Users, X } from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { TopNav } from '../components/TopNav.jsx';
import { PersonCard } from '../components/PersonCard.jsx';
import { ProfileDrawer } from '../components/ProfileDrawer.jsx';

export function FriendsPage() {
  const { friendsCount, setFriendsCount, setPendingIncomingCount } = useAuth();

  const [friends, setFriends] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyIds, setBusyIds] = useState(() => new Set());

  const [selectedPersonId, setSelectedPersonId] = useState(null);
  const [selectedPersonInitial, setSelectedPersonInitial] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 180);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadFriends = useCallback(
    async (q = '') => {
      setLoading(true);
      try {
        const data = await api.getFriends({ q });
        const list = Array.isArray(data?.friends) ? data.friends : [];
        setFriends(list);
        if (!q) {
          setFriendsCount(
            typeof data?.total === 'number' ? data.total : list.length
          );
        }
        if (typeof data?.pendingIncomingCount === 'number') {
          setPendingIncomingCount(data.pendingIncomingCount);
        }
        setError('');
      } catch (err) {
        setError(err.message || 'Could not load your friends.');
      } finally {
        setLoading(false);
      }
    },
    [setFriendsCount, setPendingIncomingCount]
  );

  useEffect(() => {
    loadFriends(debouncedQuery);
  }, [debouncedQuery, loadFriends]);

  function setPersonBusy(id, isBusy) {
    setBusyIds((prev) => {
      const next = new Set(prev);
      if (isBusy) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });
  }

  async function handleRemoveFriend(person) {
    if (!person || busyIds.has(person.id)) return;
    setPersonBusy(person.id, true);
    setError('');
    try {
      const data = await api.removeFriend(person.id);
      setFriends((prev) => prev.filter((f) => f.id !== person.id));
      if (typeof data?.friendsCount === 'number') {
        setFriendsCount(data.friendsCount);
      } else {
        setFriendsCount((prev) => Math.max(0, prev - 1));
      }
      if (selectedPersonInitial && selectedPersonInitial.id === person.id) {
        setSelectedPersonInitial((prev) =>
          prev ? { ...prev, isFriend: false } : prev
        );
      }
    } catch (err) {
      setError(err.message || `Could not remove ${person.fullName}.`);
      throw err;
    } finally {
      setPersonBusy(person.id, false);
    }
  }

  async function handleAddFriend(person) {
    if (!person || busyIds.has(person.id)) return;
    setPersonBusy(person.id, true);
    setError('');
    try {
      const data = await api.addFriend(person.id);
      const added = data?.friend || {
        ...person,
        isFriend: true,
        friendsSince: new Date().toISOString(),
      };
      setFriends((prev) => {
        const filtered = prev.filter((f) => f.id !== added.id);
        return [added, ...filtered];
      });
      if (typeof data?.friendsCount === 'number') {
        setFriendsCount(data.friendsCount);
      } else {
        setFriendsCount((prev) => prev + 1);
      }
      if (selectedPersonInitial && selectedPersonInitial.id === person.id) {
        setSelectedPersonInitial((prev) =>
          prev ? { ...prev, isFriend: true } : prev
        );
      }
    } catch (err) {
      setError(err.message || `Could not add ${person.fullName}.`);
      throw err;
    } finally {
      setPersonBusy(person.id, false);
    }
  }

  function handleRemoveSafe(person) {
    handleRemoveFriend(person).catch(() => {});
  }

  async function handleDrawerToggle(person, nextIsFriend) {
    if (nextIsFriend) {
      await handleAddFriend(person);
    } else {
      await handleRemoveFriend(person);
    }
  }

  const handleSelectPerson = useCallback((person) => {
    setSelectedPersonId(person.id);
    setSelectedPersonInitial(person);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setSelectedPersonId(null);
    setSelectedPersonInitial(null);
  }, []);

  return (
    <div className="app-shell">
      <TopNav onRequestsChanged={() => loadFriends(debouncedQuery)} />

      <main className="page-container">
        <header className="page-header">
          <div className="page-header__main">
            <div className="page-title-row">
              <h1 className="page-title">Friends</h1>
              <span className="page-meta">
                {friendsCount} {friendsCount === 1 ? 'friend' : 'friends'}
              </span>
            </div>
            <p className="page-subtitle">
              Your saved circle of people on Sohba, ordered by most recently added.
            </p>
          </div>

          <Link to="/explore" className="btn btn-secondary btn-sm">
            <Compass size={15} strokeWidth={1.5} aria-hidden="true" />
            <span>Explore people</span>
          </Link>
        </header>

        {error && (
          <div className="alert alert--error" role="alert" style={{ marginBottom: 20 }}>
            <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {(friendsCount > 0 || searchQuery) && (
          <div className="friends-toolbar">
            <div className="friends-toolbar__search">
              <div className="search-bar">
                <span className="search-bar__icon" aria-hidden="true">
                  <Search size={15} strokeWidth={1.5} />
                </span>
                <input
                  type="search"
                  className="search-bar__input"
                  placeholder="Search within your friends..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="Search within your friends"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className="search-bar__clear"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                  >
                    <X size={14} strokeWidth={1.5} />
                  </button>
                )}
              </div>
            </div>

            {debouncedQuery && !loading && (
              <span className="page-meta">
                {friends.length} {friends.length === 1 ? 'match' : 'matches'}
              </span>
            )}
          </div>
        )}

        {loading ? (
          <div className="friends-grid" aria-busy="true" aria-label="Loading friends">
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} className="skeleton-card">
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
            ))}
          </div>
        ) : friends.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state__icon" aria-hidden="true">
              <Users size={20} strokeWidth={1.5} />
            </span>
            <h2 className="empty-state__title">
              {debouncedQuery ? 'No matching friends' : 'Your friends list is empty'}
            </h2>
            <p className="empty-state__desc">
              {debouncedQuery
                ? `Nobody in your friends list matched "${debouncedQuery}".`
                : 'Head over to Explore to browse everyone in the directory and add your first friend.'}
            </p>
            {debouncedQuery ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSearchQuery('')}
              >
                Clear search
              </button>
            ) : (
              <Link to="/explore" className="btn btn-primary btn-sm">
                <Compass size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>Go to Explore</span>
              </Link>
            )}
          </div>
        ) : (
          <div className="friends-grid">
            {friends.map((friend) => (
              <PersonCard
                key={friend.id}
                person={{ ...friend, isFriend: true, followStatus: 'mutual' }}
                busy={busyIds.has(friend.id)}
                onRemove={handleRemoveSafe}
                onSelect={handleSelectPerson}
              />
            ))}
          </div>
        )}
      </main>

      <ProfileDrawer
        personId={selectedPersonId}
        initialPerson={selectedPersonInitial}
        onClose={handleCloseDrawer}
        onToggleFriend={handleDrawerToggle}
      />
    </div>
  );
}

export default FriendsPage;
