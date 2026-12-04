import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { api, ApiError } from '../api/client';
import { CardForm } from '../components/CardForm';

interface PaymentRequest {
  paymentId: string;
  merchantName: string;
  amount: string;
  currency: string;
  method: 'CARD' | 'QR';
  status: 'CREATED' | 'COMPLETED' | 'EXPIRED';
  expiresAt: string;
  rsdAmount: string | null;
  qrImage: string | null;
}

// Gde vraćamo kupca kad je plaćanje gotovo (PSP odlučuje o konačnom statusu)
const PSP_RESULT_URL =
  import.meta.env.VITE_PSP_RESULT_URL ?? 'http://localhost:5174/result';

// PAYMENT_URL: stranica banke koju kupac vidi
export function PayPage() {
  const { token } = useParams();
  const [request, setRequest] = useState<PaymentRequest | null>(null);
  const [error, setError] = useState('');
  const [cardResult, setCardResult] = useState<{ message: string; ok: boolean } | null>(null);

  useEffect(() => {
    let timer: number | undefined;

    async function load() {
      try {
        const data = await api<PaymentRequest>(`/payment-requests/${token}`);
        setRequest(data);

        if (data.status === 'CREATED') {
          // QR: kupac plaća na telefonu → proveravaj status na svake 3 sekunde
          if (data.method === 'QR') {
            timer = window.setTimeout(load, 3000);
          }
        } else {
          // Plaćeno (uspešno ili ne) ili isteklo → nazad na PSP
          timer = window.setTimeout(() => {
            window.location.href = `${PSP_RESULT_URL}/${data.paymentId}`;
          }, 1500);
        }
      } catch (e) {
        setError(e instanceof ApiError ? e.message : 'Banka nije dostupna');
      }
    }

    load();
    return () => window.clearTimeout(timer); // čišćenje kad se stranica zatvori
  }, [token]);

  // Kartica: banka je odgovorila → pokaži rezultat i vrati kupca na PSP
  function finishCard(message: string, ok: boolean) {
    setCardResult({ message, ok });
    if (request) {
      window.setTimeout(() => {
        window.location.href = `${PSP_RESULT_URL}/${request.paymentId}`;
      }, 2000);
    }
  }

  if (error) {
    return (
      <main className="page">
        <div className="card">
          <p className="error">{error}</p>
        </div>
      </main>
    );
  }

  if (!request) {
    return <main className="page">Učitavanje…</main>;
  }

  return (
    <main className="page">
      <div className="card">
        <h1>Banka – plaćanje</h1>
        <p className="muted">Primalac: {request.merchantName}</p>
        {/* Iznos se samo prikazuje – nije polje koje kupac može da menja */}
        <p className="amount">
          {request.amount} {request.currency}
        </p>
        {request.currency !== 'RSD' && request.rsdAmount && (
          <p className="muted">
            Sa računa se skida: <b>{request.rsdAmount} RSD</b> (po kursu banke)
          </p>
        )}

        {request.status === 'CREATED' && request.method === 'QR' && (
          <>
            <p>Skeniraj QR kod mobilnom aplikacijom svoje banke:</p>
            {request.qrImage && (
              <img className="qr" src={request.qrImage} alt="IPS QR kod" />
            )}
            <p className="muted">
              Čekam potvrdu plaćanja… Kod važi do{' '}
              {new Date(request.expiresAt).toLocaleTimeString('sr-RS')}
            </p>
          </>
        )}

        {request.status === 'CREATED' && request.method === 'CARD' && !cardResult && token && (
          <CardForm
            urlToken={token}
            expiresAt={request.expiresAt}
            onFinished={finishCard}
          />
        )}

        {cardResult && (
          <p className={cardResult.ok ? 'ok' : 'error'}>
            {cardResult.ok ? '✔ ' : '✖ '}
            {cardResult.message} – vraćam te na prodavca…
          </p>
        )}

        {request.status === 'COMPLETED' && (
          <p className="ok">Plaćanje obrađeno, vraćam te na prodavca…</p>
        )}
        {request.status === 'EXPIRED' && (
          <p className="error">Vreme za plaćanje je isteklo.</p>
        )}
      </div>
    </main>
  );
}