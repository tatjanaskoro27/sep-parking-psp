import { Navigate, Outlet } from 'react-router';
import { useAuth } from './useAuth';

// Ako korisnik nije prijavljen → vrati ga na /login
export function ProtectedRoute() {
  const { token } = useAuth();
  return token ? <Outlet /> : <Navigate to="/login" replace />;
}