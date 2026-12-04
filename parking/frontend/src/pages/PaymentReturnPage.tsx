import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { api, errorMessage } from '../api/client';
import type { Order } from '../api/types';
import { useAuth } from '../auth/useAuth';

// SUCCESS / FAILED / ERROR URL prodavca – PSP ovde vraća kupca.
// Ne verujemo adresi: pitamo NAŠ bekend kakav je stvarni status naloga.
export function PaymentReturnPage() {
  const { token } = useAuth();
  // Nalog smo zapamtili pre odlaska na plaćanje (ParkPage)
  const [orderId] = useState(() => sessionStorage.getItem('lastOrderId'));
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState(
    orderId ? '' : 'Nema podataka o poslednjem plaćanju',
  );

  useEffect(() => {
    if (!orderId) return;

    let timer: number | undefined;
    async function load() {
      try {
        const data = await api<Order>(`/orders/${orderId}`, { token });
        setOrder(data);
        if (data.status === 'PAYMENT_PENDING') {
          timer = window.setTimeout(load, 2000); // potvrda još putuje od PSP-a
        }
      } catch (e) {
        setError(errorMessage(e));
      }
    }
    load();
    return () => window.clearTimeout(timer);
  }, [token, orderId]);

  return (
    <div className="box">
      <h2>Plaćanje parkinga</h2>
      {error && <p className="error">{error}</p>}
      {order?.status === 'PAYMENT_PENDING' && <p className="muted">Čekam potvrdu plaćanja…</p>}
      {order?.status === 'FAILED' && (
        <p className="error">
          Plaćanje nije uspelo – parking NIJE aktiviran. <Link to="/park">Pokušaj ponovo</Link>
        </p>
      )}
      {order?.status === 'PAID' && order.session && (
        <>
          <p className="ok">✔ Plaćeno {order.amount} {order.currency} – parking je aktivan!</p>
          <p>
            {order.session.plate} do{' '}
            <b>{new Date(order.session.endAt).toLocaleTimeString('sr-RS', { hour: '2-digit', minute: '2-digit' })}</b>
          </p>
          <Link to="/sessions">Moje sesije</Link>
        </>
      )}
    </div>
  );
}