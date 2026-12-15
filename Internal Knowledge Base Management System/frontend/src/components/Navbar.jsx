import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homeFor } from './ProtectedRoute';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;

  return (
    <header className="navbar">
      <div className="brand">📚 Knowledge Base</div>
      <nav>
        <NavLink to={homeFor(user.role)}>
          {user.role === 'ADMIN' ? 'Review Articles' : 'My Articles'}
        </NavLink>
        <NavLink to="/published">Published</NavLink>
      </nav>
      <div className="nav-user">
        <span className={`role-pill ${user.role.toLowerCase()}`}>{user.role}</span>
        <span className="muted">{user.name}</span>
        <button
          className="btn btn-ghost"
          onClick={() => {
            logout();
            navigate('/login');
          }}
        >
          Log out
        </button>
      </div>
    </header>
  );
}
