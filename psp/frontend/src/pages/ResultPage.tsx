import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { api, ApiError } from '../api/client';

interface PaymentResult {
  status: string;
  redirectUrl: string | null;
}

// Kupac se vraća sa banke ovde. PSP utvrdi konačan status
// i pošalje kupca na SUCCESS / FAILED / ERROR stranicu prodavca.
export function ResultPage() {
  const { paymentId } = useParams();
  const [status, setStatus] = useState('PENDING');
  const [error, setError] = useState('');

  useEffect(() => {
    let timer: number | undefined;

    async function load() {
      try {
        const result = await api<PaymentResult>(
          `/payments/result/${paymentId}`,
        );
        setStatus(result.status);

        if (result.redirectUrl) {
          window.location.href = result.redirectUrl;
        } else {
          timer = window.setTimeout(load, 3000); // još čekamo potvrdu
        }
      } catch (e) {
        setError(e instanceof ApiError ? e.message : 'Server nije dostupan');
      }
    }

    load();
    return () => window.clearTimeout(timer);
  }, [paymentId]);

  return (
    <main className="auth-page">
      <div className="card">
        <h1>Plaćanje</h1>
        {error ? (
          <p className="error">{error}</p>
        ) : status === 'SUCCESS' ? (
          <p>Plaćanje uspešno ✔ Vraćam te na prodavca…</p>
        ) : status === 'PENDING' || status === 'CREATED' ? (
          <p className="muted">Proveravam status plaćanja…</p>
        ) : (
          <p className="error">Plaćanje nije uspelo. Vraćam te na prodavca…</p>
        )}
      </div>
    </main>
  );
}