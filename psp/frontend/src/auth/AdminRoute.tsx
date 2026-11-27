import { Navigate, Outlet } from 'react-router';
import { useAuth } from './useAuth';

// Samo SUPER_ADMIN; ostale vraća na početnu
export function AdminRoute() {
  const { role } = useAuth();
  return role === 'SUPER_ADMIN' ? <Outlet /> : <Navigate to="/" replace />;
}