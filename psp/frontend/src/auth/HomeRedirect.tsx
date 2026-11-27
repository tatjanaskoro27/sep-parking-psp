import { Navigate } from 'react-router';
import { useAuth } from './useAuth';

// "/" vodi admina na klijente, a klijenta na njegove načine plaćanja
export function HomeRedirect() {
  const { role } = useAuth();
  return (
    <Navigate
      to={role === 'SUPER_ADMIN' ? '/clients' : '/payment-methods'}
      replace
    />
  );
}