import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '../api/client';
import type { MerchantWithMethods, PaymentMethod } from '../api/types';
import { useAuth } from '../auth/useAuth';

// Klijentski portal: uključi / isključi načine plaćanja za svoje prodavce
export function PaymentMethodsPage() {
  const { token } = useAuth();
  const [merchants, setMerchants] = useState<MerchantWithMethods[]>([]);
  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api<MerchantWithMethods[]>('/payment-methods/merchants', { token }).then(
      setMerchants,
    );
  }, [token]);

  useEffect(() => {
    load();
    api<PaymentMethod[]>('/payment-methods', { token }).then(setMethods);
  }, [load, token]);

  function isActive(merchant: MerchantWithMethods, code: string) {
    return merchant.methods.some(
      (m) => m.paymentMethod.code === code && m.active,
    );
  }

  async function toggle(merchant: MerchantWithMethods, code: string) {
    setError('');
    try {
      await api(`/payment-methods/merchants/${merchant.id}/${code}`, {
        method: 'PUT',
        token,
        body: { active: !isActive(merchant, code) },
      });
      load();
    } catch (e) {
      // npr. "Mora ostati bar jedan aktivan način plaćanja"
      setError(e instanceof ApiError ? e.message : 'Greška');
    }
  }

  return (
    <>
      <h2>Načini plaćanja</h2>
      {error && <p className="error">{error}</p>}
      {merchants.length === 0 && <p className="muted">Nema prodavaca.</p>}

      {merchants.map((merchant) => (
        <section key={merchant.id} className="box">
          <h3>
            {merchant.name} <span className="muted">({merchant.client.name})</span>
          </h3>
          <p className="muted">
            MERCHANT_ID: <code>{merchant.merchantId}</code>
          </p>

          <div className="checks">
            {methods.map((method) => (
              <label key={method.code} className="check">
                <input
                  type="checkbox"
                  checked={isActive(merchant, method.code)}
                  onChange={() => toggle(merchant, method.code)}
                />
                {method.name}
              </label>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}