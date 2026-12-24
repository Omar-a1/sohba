import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Compass,
  Search,
  Users,
  X,
} from 'lucide-react';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { TopNav } from '../components/TopNav.jsx';
import { PersonCard } from '../components/PersonCard.jsx';
import { FriendRow } from '../components/FriendRow.jsx';
import { ProfileDrawer } from '../components/ProfileDrawer.jsx';

const FILTER_OPTIONS = [
  { id: 'all', label: 'All' },
  { id: 'discover', label: 'Not followed' },
  { id: 'requests', label: 'Requests' },
  { id: 'friends', label: 'Mutual' },
];

export function ExplorePage() {
  const {
    friendsCount,
    setFriendsCount,
    pendingIncomingCount,
    setPendingIncomingCount,
  } = useAuth();

  const [people, setPeople] = useState([]);
  const [totalPeople, setTotalPeople] = useState(0);
  const [friends, setFriends] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [friendSearch, setFriendSearch] = useState('');
  const [mobileView, setMobileView] = useState('explore');

  const [loadingExplore, setLoadingExplore] = useState(true);
  const [loadingFriends, setLoadingFriends] = useState(true);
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

  const loadExplore = useCallback(
    async ({ q = '', filter = 'all' } = {}) => {
      setLoadingExplore(true);
      try {
        const data = await api.explore({ q, filter });
        const list = Array.isArray(data?.users) ? data.users : [];
        setPeople(list);
        if (typeof data?.total === 'number' && !q && filter === 'all') {
          setTotalPeople(data.total);
        } else if (filter === 'all' && !q) {
          setTotalPeople(list.length);
        }
        if (typeof data?.friendsCount === 'number') {
          setFriendsCount(data.friendsCount);
        }
        if (typeof data?.pendingIncomingCount === 'number') {
          setPendingIncomingCount(data.pendingIncomingCount);
        }
        setError('');
      } catch (err) {
        setError(err.message || 'Could not load the Explore directory.');
      } finally {
        setLoadingExplore(false);
      }
    },
    [setFriendsCount, setPendingIncomingCount]
  );

  const loadFriends = useCallback(async () => {
    setLoadingFriends(true);
    try {
      const data = await api.getFriends();
      const list = Array.isArray(data?.friends) ? data.friends : [];
      setFriends(list);
      setFriendsCount(
        typeof data?.total === 'number' ? data.total : list.length
      );
      if (typeof data?.pendingIncomingCount === 'number') {
        setPendingIncomingCount(data.pendingIncomingCount);
      }
    } catch (err) {
      setError((prev) => prev || err.message || 'Could not load your friends list.');
    } finally {
      setLoadingFriends(false);
    }
  }, [setFriendsCount, setPendingIncomingCount]);

  useEffect(() => {
    loadFriends();
  }, [loadFriends]);

  useEffect(() => {
    loadExplore({ q: debouncedQuery, filter: activeFilter });
  }, [debouncedQuery, activeFilter, loadExplore]);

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

  async function handleFollowOrBack(person) {
    if (!person || busyIds.has(person.id)) return null;
    setPersonBusy(person.id, true);
    setError('');
    try {
      const data = await api.addFriend(person.id);
      const nextStatus = data?.followStatus || 'pending_sent';
      const isMutual = nextStatus === 'mutual';

      if (isMutual) {
        const addedFriend = data?.friend || {
          ...person,
          isFriend: true,
          followStatus: 'mutual',
          friendsSince: new Date().toISOString(),
        };
        setFriends((prev) => {
          const filtered = prev.filter((f) => f.id !== addedFriend.id);
          return [addedFriend, ...filtered];
        });
      }

      setPeople((prev) => {
        const updated = prev.map((p) =>
          p.id === person.id
            ? { ...p, isFriend: isMutual, followStatus: nextStatus }
            : p
        );
        if (activeFilter === 'discover' && isMutual) {
          return updated.filter((p) => p.id !== person.id);
        }
        if (activeFilter === 'requests' && nextStatus !== 'pending_received') {
          return updated.filter((p) => p.id !== person.id);
        }
        return updated;
      });

      if (typeof data?.friendsCount === 'number') {
        setFriendsCount(data.friendsCount);
      }
      if (typeof data?.pendingIncomingCount === 'number') {
        setPendingIncomingCount(data.pendingIncomingCount);
      }

      if (selectedPersonInitial && selectedPersonInitial.id === person.id) {
        setSelectedPersonInitial((prev) =>
          prev ? { ...prev, isFriend: isMutual, followStatus: nextStatus } : prev
        );
      }

      return data;
    } catch (err) {
      setError(err.message || `Could not follow ${person.fullName}.`);
      throw err;
    } finally {
      setPersonBusy(person.id, false);
    }
  }

  async function handleAcceptFollow(person) {
    if (!person || busyIds.has(person.id)) return null;
    setPersonBusy(person.id, true);
    setError('');
    try {
      const data = await api.acceptFollow(person.id);
      const addedFriend = data?.friend || {
        ...person,
        isFriend: true,
        followStatus: 'mutual',
        friendsSince: new Date().toISOString(),
      };

      setFriends((prev) => {
        const filtered = prev.filter((f) => f.id !== addedFriend.id);
        return [addedFriend, ...filtered];
      });

      setPeople((prev) => {
        const updated = prev.map((p) =>
          p.id === person.id
            ? { ...p, isFriend: true, followStatus: 'mutual' }
            : p
        );
        if (activeFilter === 'requests') {
          return updated.filter((p) => p.id !== person.id);
        }
        return updated;
      });

      if (typeof data?.friendsCount === 'number') {
        setFriendsCount(data.friendsCount);
      }
      if (typeof data?.pendingIncomingCount === 'number') {
        setPendingIncomingCount(data.pendingIncomingCount);
      }

      if (selectedPersonInitial && selectedPersonInitial.id === person.id) {
        setSelectedPersonInitial((prev) =>
          prev ? { ...prev, isFriend: true, followStatus: 'mutual' } : prev
        );
      }
      return data;
    } catch (err) {
      setError(err.message || `Could not approve follow from ${person.fullName}.`);
      throw err;
    } finally {
      setPersonBusy(person.id, false);
    }
  }

  async function handleDeclineFollow(person) {
    if (!person || busyIds.has(person.id)) return null;
    setPersonBusy(person.id, true);
    setError('');
    try {
      const data = await api.declineFollow(person.id);

      setPeople((prev) => {
        const updated = prev.map((p) =>
          p.id === person.id
            ? { ...p, isFriend: false, followStatus: 'none' }
            : p
        );
        if (activeFilter === 'requests') {
          return updated.filter((p) => p.id !== person.id);
        }
        return updated;
      });

      if (typeof data?.friendsCount === 'number') {
        setFriendsCount(data.friendsCount);
      }
      if (typeof data?.pendingIncomingCount === 'number') {
        setPendingIncomingCount(data.pendingIncomingCount);
      }

      if (selectedPersonInitial && selectedPersonInitial.id === person.id) {
        setSelectedPersonInitial((prev) =>
          prev ? { ...prev, isFriend: false, followStatus: 'none' } : prev
        );
      }
      return data;
    } catch (err) {
      setError(err.message || `Could not decline follow from ${person.fullName}.`);
      throw err;
    } finally {
      setPersonBusy(person.id, false);
    }
  }

  async function handleRemoveFriend(person) {
    if (!person || busyIds.has(person.id)) return;
    setPersonBusy(person.id, true);
    setError('');
    try {
      const data = await api.removeFriend(person.id);

      setFriends((prev) => prev.filter((f) => f.id !== person.id));

      setPeople((prev) => {
        const updated = prev.map((p) =>
          p.id === person.id
            ? { ...p, isFriend: false, followStatus: 'none' }
            : p
        );
        if (activeFilter === 'friends') {
          return updated.filter((p) => p.id !== person.id);
        }
        return updated;
      });

      if (typeof data?.friendsCount === 'number') {
        setFriendsCount(data.friendsCount);
      }
      if (typeof data?.pendingIncomingCount === 'number') {
        setPendingIncomingCount(data.pendingIncomingCount);
      }

      if (selectedPersonInitial && selectedPersonInitial.id === person.id) {
        setSelectedPersonInitial((prev) =>
          prev ? { ...prev, isFriend: false, followStatus: 'none' } : prev
        );
      }
    } catch (err) {
      setError(err.message || `Could not unfollow ${person.fullName}.`);
      throw err;
    } finally {
      setPersonBusy(person.id, false);
    }
  }

  function handleAddSafe(person) {
    handleFollowOrBack(person).catch(() => {});
  }

  function handleAcceptSafe(person) {
    handleAcceptFollow(person).catch(() => {});
  }

  function handleDeclineSafe(person) {
    handleDeclineFollow(person).catch(() => {});
  }

  function handleRemoveSafe(person) {
    handleRemoveFriend(person).catch(() => {});
  }

  async function handleDrawerToggle(person, nextIsFollow) {
    if (nextIsFollow) {
      return await handleFollowOrBack(person);
    } else {
      await handleRemoveFriend(person);
      return { followStatus: 'none' };
    }
  }

  const handleRequestsChanged = useCallback(() => {
    loadFriends();
    loadExplore({ q: debouncedQuery, filter: activeFilter });
  }, [loadFriends, loadExplore, debouncedQuery, activeFilter]);

  const handleSelectPerson = useCallback((person) => {
    setSelectedPersonId(person.id);
    setSelectedPersonInitial(person);
  }, []);

  const handleCloseDrawer = useCallback(() => {
    setSelectedPersonId(null);
    setSelectedPersonInitial(null);
  }, []);

  const filteredFriends = useMemo(() => {
    const q = friendSearch.trim().toLowerCase();
    if (!q) return friends;
    return friends.filter((f) => {
      const hay = `${f.fullName || ''} ${f.username || ''} ${f.location || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [friends, friendSearch]);

  const notAddedCount = Math.max(0, totalPeople - friendsCount);
  const displayedDirectoryCount =
    totalPeople > 0 ? totalPeople : Math.max(people.length, friendsCount);

  return (
    <div className="app-shell">
      <TopNav onRequestsChanged={handleRequestsChanged} />

      <main className="page-container">
        <div className="explore-mobile-tabs">
          <div className="segmented" role="tablist" aria-label="Switch directory view">
            <button
              type="button"
              role="tab"
              aria-selected={mobileView === 'explore'}
              className={`segmented__btn${
                mobileView === 'explore' ? ' segmented__btn--active' : ''
              }`}
              onClick={() => setMobileView('explore')}
            >
              <Compass size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Explore</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileView === 'friends'}
              className={`segmented__btn${
                mobileView === 'friends' ? ' segmented__btn--active' : ''
              }`}
              onClick={() => setMobileView('friends')}
            >
              <Users size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Friends ({friendsCount})</span>
            </button>
          </div>
        </div>

        <div className={`explore-split explore-split--view-${mobileView}`}>
          <section className="explore-main" aria-labelledby="explore-heading">
            <header className="page-header" style={{ marginBottom: 0 }}>
              <div className="page-header__main">
                <div className="page-title-row">
                  <h1 id="explore-heading" className="page-title">
                    Explore
                  </h1>
                  <span className="page-meta">
                    {displayedDirectoryCount}{' '}
                    {displayedDirectoryCount === 1 ? 'person' : 'people'}
                  </span>
                </div>
                <p className="page-subtitle">
                  Browse everyone in the Sohba directory and add friends to your circle.
                </p>
              </div>
            </header>

            {error && (
              <div className="alert alert--error" role="alert">
                <AlertCircle size={16} strokeWidth={1.5} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="explore-toolbar">
              <div className="explore-toolbar__search">
                <div className="search-bar">
                  <span className="search-bar__icon" aria-hidden="true">
                    <Search size={15} strokeWidth={1.5} />
                  </span>
                  <input
                    type="search"
                    className="search-bar__input"
                    placeholder="Search name, username, bio, or city..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Search people in Explore"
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

              <div className="filter-tabs" role="tablist" aria-label="Filter people">
                {FILTER_OPTIONS.map((opt) => {
                  const isActive = activeFilter === opt.id;
                  let count = null;
                  if (totalPeople > 0) {
                    if (opt.id === 'all') count = totalPeople;
                    if (opt.id === 'discover') count = notAddedCount;
                    if (opt.id === 'requests') count = pendingIncomingCount;
                    if (opt.id === 'friends') count = friendsCount;
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      className={`filter-tab${isActive ? ' filter-tab--active' : ''}`}
                      onClick={() => setActiveFilter(opt.id)}
                    >
                      <span>{opt.label}</span>
                      {count !== null && (
                        <span className="filter-tab__count">{count}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {loadingExplore ? (
              <div className="people-grid" aria-busy="true" aria-label="Loading people">
                {[1, 2, 3, 4, 5, 6].map((idx) => (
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
            ) : people.length === 0 ? (
              <div className="empty-state">
                <span className="empty-state__icon" aria-hidden="true">
                  <Compass size={20} strokeWidth={1.5} />
                </span>
                <h2 className="empty-state__title">
                  {debouncedQuery || activeFilter !== 'all'
                    ? 'No matching people'
                    : 'No one else here yet'}
                </h2>
                <p className="empty-state__desc">
                  {debouncedQuery || activeFilter !== 'all'
                    ? 'Try clearing your search or switching to the All filter to browse everyone.'
                    : 'As soon as others create an account on Sohba, they will appear right here.'}
                </p>
                {(debouncedQuery || activeFilter !== 'all') && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveFilter('all');
                    }}
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="people-grid">
                {people.map((person) => (
                  <PersonCard
                    key={person.id}
                    person={person}
                    busy={busyIds.has(person.id)}
                    onAdd={handleAddSafe}
                    onAccept={handleAcceptSafe}
                    onDecline={handleDeclineSafe}
                    onRemove={handleRemoveSafe}
                    onSelect={handleSelectPerson}
                  />
                ))}
              </div>
            )}
          </section>

          <aside className="friends-panel" aria-labelledby="panel-friends-heading">
            <div className="friends-panel__header">
              <div className="friends-panel__title-row">
                <h2 id="panel-friends-heading" className="friends-panel__title">
                  Your Friends
                </h2>
                <span className="friends-panel__count">{friendsCount}</span>
              </div>

              {friends.length > 0 && (
                <div className="search-bar">
                  <span className="search-bar__icon" aria-hidden="true">
                    <Search size={14} strokeWidth={1.5} />
                  </span>
                  <input
                    type="search"
                    className="search-bar__input search-bar__input--compact"
                    placeholder="Filter your friends..."
                    value={friendSearch}
                    onChange={(e) => setFriendSearch(e.target.value)}
                    aria-label="Filter your friends"
                  />
                  {friendSearch && (
                    <button
                      type="button"
                      className="search-bar__clear"
                      onClick={() => setFriendSearch('')}
                      aria-label="Clear friends filter"
                    >
                      <X size={13} strokeWidth={1.5} />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="friends-panel__list">
              {loadingFriends ? (
                <div style={{ padding: 14 }} className="form-stack">
                  {[1, 2, 3].map((idx) => (
                    <div key={idx} className="skeleton-row">
                      <div
                        className="skeleton-avatar"
                        style={{ width: 34, height: 34 }}
                      />
                      <div className="form-stack" style={{ flex: 1, gap: 6 }}>
                        <div className="skeleton-line skeleton-line--medium" />
                        <div className="skeleton-line skeleton-line--short" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : friends.length === 0 ? (
                <div className="friends-panel__empty">
                  <Users size={20} strokeWidth={1.5} aria-hidden="true" />
                  <p>Add anyone from Explore to build your circle.</p>
                </div>
              ) : filteredFriends.length === 0 ? (
                <div className="friends-panel__empty">
                  <p>No friends match &ldquo;{friendSearch}&rdquo;.</p>
                </div>
              ) : (
                filteredFriends.map((friend) => (
                  <FriendRow
                    key={friend.id}
                    friend={friend}
                    compact
                    busy={busyIds.has(friend.id)}
                    onSelect={handleSelectPerson}
                    onRemove={handleRemoveSafe}
                  />
                ))
              )}
            </div>

            <div className="friends-panel__footer">
              <Link to="/friends" className="btn btn-secondary btn-sm btn-block">
                <span>Open full Friends page</span>
                <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </main>

      <ProfileDrawer
        personId={selectedPersonId}
        initialPerson={selectedPersonInitial}
        onClose={handleCloseDrawer}
        onToggleFriend={handleDrawerToggle}
        onAcceptFollow={handleAcceptFollow}
        onDeclineFollow={handleDeclineFollow}
      />
    </div>
  );
}

export default ExplorePage;
