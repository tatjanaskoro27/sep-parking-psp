import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { api, ApiError } from '../api/client';

interface Checkout {
  merchantName: string;
  amount: string;
  currency: string;
  status: string;
  expiresAt: string;
  methods: { code: string; name: string }[];
}

// Javna stranica za KUPCA: izbor načina plaćanja.
// Link (sa tokenom) dobija od prodavca, npr. parking aplikacije.
export function CheckoutPage() {
  const { token } = useParams();
  const [checkout, setCheckout] = useState<Checkout | null>(null);
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    api<Checkout>(`/checkout/${token}`)
      .then(setCheckout)
      .catch((e) =>
        setError(e instanceof ApiError ? e.message : 'Server nije dostupan'),
      );
  }, [token]);

  async function pay(method: string) {
    setError('');
    setPaying(true); // zaključaj dugmad → nema duplog klika
    try {
      const result = await api<{ redirectUrl: string }>(
        `/checkout/${token}/pay`,
        { method: 'POST', body: { method } },
      );
      window.location.href = result.redirectUrl; // idi na banku
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Server nije dostupan');
      setPaying(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="card">
        <h1>Plaćanje</h1>

        {checkout && (
          <>
            <p className="muted">Prodavac: {checkout.merchantName}</p>
            <p className="amount">
              {checkout.amount} {checkout.currency}
            </p>

            {checkout.status === 'CREATED' || checkout.status === 'PENDING' ? (
              <div className="methods">
                <p>Izaberi način plaćanja:</p>
                {checkout.methods.map((m) => (
                  <button
                    key={m.code}
                    disabled={paying}
                    onClick={() => pay(m.code)}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            ) : (
              <p className="error">
                {checkout.status === 'EXPIRED'
                  ? 'Vreme za plaćanje je isteklo.'
                  : 'Ovo plaćanje je već završeno.'}
              </p>
            )}
          </>
        )}

        {error && <p className="error">{error}</p>}
      </div>
    </main>
  );
}