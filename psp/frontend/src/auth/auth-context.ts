import { createContext } from 'react';

export type Role = 'SUPER_ADMIN' | 'CLIENT_ADMIN';

export interface AuthState {
  token: string | null;
  role: Role | null;
  saveLogin: (token: string, role: Role) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthState | null>(null);