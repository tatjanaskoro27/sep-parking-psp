import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../api/client';
import { useAuth } from '../auth/useAuth';

export function CreateClientForm({ onCreated }: { onCreated: () => void }) {
  const { token } = useAuth();
  const [name, setName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      await api('/clients', {
        method: 'POST',
        token,
        body: { name, contactEmail },
      });
      setName('');
      setContactEmail('');
      onCreated(); // javi roditelju da ponovo učita listu
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Greška');
    }
  }

  return (
    <form className="box" onSubmit={handleSubmit}>
      <h2>Novi klijent</h2>
      <div className="row">
        <label>
          Naziv
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label>
          Kontakt email
          <input
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            required
          />
        </label>
      </div>
      <button>Dodaj klijenta</button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}