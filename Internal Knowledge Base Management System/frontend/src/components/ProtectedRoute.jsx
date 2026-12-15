import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const homeFor = (role) => (role === 'ADMIN' ? '/admin' : '/contributor');

// Frontend role-based access control (the backend enforces the same rules independently).
export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="center muted">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}
