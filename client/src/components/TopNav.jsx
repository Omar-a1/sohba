import { Link, NavLink, useNavigate } from 'react-router-dom';
import { BookUser, Compass, LogOut, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { Avatar } from './Avatar.jsx';

export function TopNav() {
  const { user, friendsCount, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="topnav">
      <div className="topnav__inner">
        <div className="topnav__left">
          <Link to="/explore" className="brand" aria-label="Sohba home">
            <span className="brand__icon" aria-hidden="true">
              <BookUser size={20} strokeWidth={1.5} />
            </span>
            <span className="brand__wordmark">Sohba</span>
          </Link>

          <nav className="topnav__nav" aria-label="Primary navigation">
            <NavLink
              to="/explore"
              className={({ isActive }) =>
                `topnav__link${isActive ? ' topnav__link--active' : ''}`
              }
            >
              <Compass size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>Explore</span>
            </NavLink>

            <NavLink
              to="/friends"
              className={({ isActive }) =>
                `topnav__link${isActive ? ' topnav__link--active' : ''}`
              }
            >
              <Users size={16} strokeWidth={1.5} aria-hidden="true" />
              <span>Friends</span>
              <span className="topnav__count" aria-label={`${friendsCount} friends`}>
                {friendsCount}
              </span>
            </NavLink>
          </nav>
        </div>

        <div className="topnav__right">
          {user && (
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `topnav__profile${isActive ? ' topnav__profile--active' : ''}`
              }
              title="Edit profile"
            >
              <Avatar src={user.avatarUrl} name={user.fullName} size="xs" />
              <span className="topnav__user-name">{user.fullName}</span>
            </NavLink>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="topnav__logout"
            title="Log out"
            aria-label="Log out"
          >
            <LogOut size={16} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </header>
  );
}

export default TopNav;
