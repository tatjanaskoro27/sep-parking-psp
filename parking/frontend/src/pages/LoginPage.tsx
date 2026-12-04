import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { api, errorMessage } from '../api/client';
import { useAuth } from '../auth/useAuth';

// Prijava i registracija na istoj stranici
export function LoginPage() {
  const { saveLogin } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      if (mode === 'register') {
        await api('/auth/register', {
          method: 'POST',
          body: { email, password, firstName, lastName },
        });
      }
      const result = await api<{ accessToken: string }>('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      saveLogin(result.accessToken);
      navigate('/park');
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  return (
    <main className="auth-page">
      <form className="card" onSubmit={handleSubmit}>
        <h1>🅿️ Online parking</h1>

        {mode === 'register' && (
          <div className="row">
            <label>
              Ime
              <input value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
            </label>
            <label>
              Prezime
              <input value={lastName} onChange={(e) => setLastName(e.target.value)} required />
            </label>
          </div>
        )}
        <label>
          Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Lozinka {mode === 'register' && '(min. 12 karaktera)'}
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={mode === 'register' ? 12 : undefined}
            required
          />
        </label>

        <button>{mode === 'login' ? 'Prijavi se' : 'Registruj se'}</button>
        {error && <p className="error">{error}</p>}

        <p className="muted">
          {mode === 'login' ? 'Nemaš nalog? ' : 'Već imaš nalog? '}
          <a href="#" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
            {mode === 'login' ? 'Registruj se' : 'Prijavi se'}
          </a>
        </p>
      </form>
    </main>
  );
}