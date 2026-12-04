import { useCallback, useState, type ReactNode } from 'react';
import { AuthContext } from './auth-context';

// Čuva token prijavljenog korisnika (sessionStorage – briše se kad se zatvori tab)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState(() => sessionStorage.getItem('token'));

  const saveLogin = useCallback((newToken: string) => {
    sessionStorage.setItem('token', newToken);
    setToken(newToken);
  }, []);

  const logout = useCallback(() => {
    sessionStorage.clear();
    setToken(null);
  }, []);

  return (
    <AuthContext.Provider value={{ token, saveLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}