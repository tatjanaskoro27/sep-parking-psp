import { useContext } from 'react';
import { AuthContext } from './auth-context';

// Hook: bilo koja komponenta može da pita "ko je prijavljen?"
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth mora biti unutar <AuthProvider>');
  }
  return context;
}