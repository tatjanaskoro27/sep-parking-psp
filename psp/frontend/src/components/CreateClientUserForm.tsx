import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../api/client';
import { useAuth } from '../auth/useAuth';

interface Props {
  clientId: string;
  onCreated: () => void;
}

export function CreateClientUserForm({ clientId, onCreated }: Props) {
  const { token } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      await api(`/clients/${clientId}/users`, {
        method: 'POST',
        token,
        body: { email, password },
      });
      setEmail('');
      setPassword('');
      onCreated();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Greška');
    }
  }

  return (
    <form className="box" onSubmit={handleSubmit}>
      <h3>Nov korisnik portala</h3>
      <div className="row">
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>
        <label>
          Privremena lozinka (min. 12 karaktera)
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={12}
            required
          />
        </label>
      </div>
      <p className="muted">
        Korisnik će morati da promeni lozinku pri prvoj prijavi.
      </p>
      <button>Dodaj korisnika</button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}