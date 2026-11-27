import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';
import type { Client, PaymentMethod } from '../api/types';
import { useAuth } from '../auth/useAuth';
import { CreateClientForm } from '../components/CreateClientForm';
import { CreateClientUserForm } from '../components/CreateClientUserForm';
import { CreateMerchantForm } from '../components/CreateMerchantForm';

// Administratorski portal: klijenti, njihovi prodavci i korisnici
export function ClientsPage() {
  const { token } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);

  const load = useCallback(() => {
    api<Client[]>('/clients', { token }).then(setClients);
  }, [token]);

  useEffect(() => {
    load();
    api<PaymentMethod[]>('/payment-methods', { token }).then(setMethods);
  }, [load, token]);

  return (
    <>
      <CreateClientForm onCreated={load} />

      <h2>Klijenti ({clients.length})</h2>
      {clients.length === 0 && <p className="muted">Još nema klijenata.</p>}

      {clients.map((client) => (
        <section key={client.id} className="box">
          <div className="topbar">
            <div>
              <h3>{client.name}</h3>
              <span className="muted">{client.contactEmail}</span>
            </div>
            <button
              className="secondary"
              onClick={() => setOpenId(openId === client.id ? null : client.id)}
            >
              {openId === client.id ? 'Zatvori' : 'Upravljaj'}
            </button>
          </div>

          <table>
            <thead>
              <tr>
                <th>Prodavac</th>
                <th>MERCHANT_ID</th>
                <th>API ključ</th>
              </tr>
            </thead>
            <tbody>
              {client.merchants.map((m) => (
                <tr key={m.id}>
                  <td>{m.name}</td>
                  <td>
                    <code>{m.merchantId}</code>
                  </td>
                  <td>
                    <code>psp_{m.apiKeyPrefix}_••••</code>
                  </td>
                </tr>
              ))}
              {client.merchants.length === 0 && (
                <tr>
                  <td colSpan={3} className="muted">
                    Nema prodavaca
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          <p className="muted">
            Korisnici portala:{' '}
            {client.users.map((u) => u.email).join(', ') || 'nema'}
          </p>

          {openId === client.id && (
            <>
              <CreateMerchantForm
                clientId={client.id}
                methods={methods}
                onCreated={load}
              />
              <CreateClientUserForm clientId={client.id} onCreated={load} />
            </>
          )}
        </section>
      ))}
    </>
  );
}