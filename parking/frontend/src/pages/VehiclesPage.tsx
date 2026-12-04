import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, errorMessage } from '../api/client';
import type { Vehicle } from '../api/types';
import { useAuth } from '../auth/useAuth';

export function VehiclesPage() {
  const { token } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [plate, setPlate] = useState('');
  const [label, setLabel] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api<Vehicle[]>('/vehicles', { token }).then(setVehicles);
  }, [token]);

  useEffect(load, [load]);

  async function add(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      await api('/vehicles', {
        method: 'POST',
        token,
        body: { plate, label: label || undefined },
      });
      setPlate('');
      setLabel('');
      load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  async function remove(id: string) {
    await api(`/vehicles/${id}`, { method: 'DELETE', token });
    load();
  }

  return (
    <>
      <form className="box" onSubmit={add}>
        <h2>Dodaj vozilo</h2>
        <div className="row">
          <label>
            Registarska oznaka
            <input value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="NS 123-AB" required />
          </label>
          <label>
            Naziv (opciono)
            <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Moj auto" />
          </label>
        </div>
        <button>Dodaj</button>
        {error && <p className="error">{error}</p>}
      </form>

      <h2>Moja vozila</h2>
      {vehicles.length === 0 && <p className="muted">Još nema vozila.</p>}
      {vehicles.map((v) => (
        <div key={v.id} className="box topbar">
          <div>
            <b>{v.plate}</b> <span className="muted">{v.label}</span>
          </div>
          <button className="secondary" onClick={() => remove(v.id)}>
            Obriši
          </button>
        </div>
      ))}
    </>
  );
}