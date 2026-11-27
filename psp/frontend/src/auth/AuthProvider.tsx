import { useCallback, useState, type ReactNode } from 'react';
import { AuthContext, type Role } from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState(() => sessionStorage.getItem('token'));
  const [role, setRole] = useState(
    () => sessionStorage.getItem('role') as Role | null,
  );

  const saveLogin = useCallback((newToken: string, newRole: Role) => {
    sessionStorage.setItem('token', newToken);
    sessionStorage.setItem('role', newRole);
    setToken(newToken);
    setRole(newRole);
  }, []);

  const logout = useCallback(() => {
    sessionStorage.clear();
    setToken(null);
    setRole(null);
  }, []);

  return (
    <AuthContext.Provider value={{ token, role, saveLogin, logout }}>
      {children}
    </AuthContext.Provider>
  );
}