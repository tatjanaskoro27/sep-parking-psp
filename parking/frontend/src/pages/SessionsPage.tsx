import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Session } from '../api/types';
import { useAuth } from '../auth/useAuth';

const time = (iso: string) =>
  new Date(iso).toLocaleString('sr-RS', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export function SessionsPage() {
  const { token } = useAuth();
  const [sessions, setSessions] = useState<Session[]>([]);

  useEffect(() => {
    api<Session[]>('/sessions', { token }).then(setSessions);
  }, [token]);

  return (
    <>
      <h2>Moje parking sesije</h2>
      {sessions.length === 0 && <p className="muted">Još nema sesija.</p>}
      <table>
        <thead>
          <tr>
            <th>Vozilo</th>
            <th>Od</th>
            <th>Do</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {sessions.map((s) => (
            <tr key={s.id}>
              <td>{s.plate}</td>
              <td>{time(s.startAt)}</td>
              <td>{time(s.endAt)}</td>
              <td className={s.status === 'ACTIVE' ? 'ok' : 'muted'}>
                {s.status === 'ACTIVE' ? 'Aktivna' : 'Istekla'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}