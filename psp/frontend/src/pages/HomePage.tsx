import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from '../auth/useAuth';

interface Me {
  email: string;
  role: string;
}

export function HomePage() {
  const { token, logout } = useAuth();
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    api<Me>('/auth/me', { token })
      .then(setMe)
      .catch(logout);
  }, [token, logout]);

  return (
    <main className="page">
      <header className="topbar">
        <h1>PSP Dashboard</h1>
        <div>
          {me && (
            <span className="muted">
              {me.email} ({me.role})
            </span>
          )}{' '}
          <button className="secondary" onClick={logout}>
            Odjava
          </button>
        </div>
      </header>
      <p>Uspešno si prijavljena 🎉</p>
    </main>
  );
}