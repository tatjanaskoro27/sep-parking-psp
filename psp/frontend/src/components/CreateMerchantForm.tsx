import { useState, type FormEvent } from 'react';
import { api, ApiError } from '../api/client';
import type { PaymentMethod } from '../api/types';
import { useAuth } from '../auth/useAuth';

interface Props {
  clientId: string;
  methods: PaymentMethod[];
  onCreated: () => void;
}

export function CreateMerchantForm({ clientId, methods, onCreated }: Props) {
  const { token } = useAuth();
  const [name, setName] = useState('');
  const [baseUrl, setBaseUrl] = useState('http://localhost:5173');
  const [webhookUrl, setWebhookUrl] = useState(
    'http://localhost:3001/api/psp/webhook',
  );
  const [bankMerchantId, setBankMerchantId] = useState('');
  const [methodCodes, setMethodCodes] = useState<string[]>(['CARD']);
  const [apiKey, setApiKey] = useState('');
  const [error, setError] = useState('');

  function toggleCode(code: string) {
    setMethodCodes((codes) =>
      codes.includes(code) ? codes.filter((c) => c !== code) : [...codes, code],
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      const result = await api<{ apiKey: string }>(
        `/clients/${clientId}/merchants`,
        {
          method: 'POST',
          token,
          body: {
            name,
            webhookUrl,
            successUrl: `${baseUrl}/payment/success`,
            failedUrl: `${baseUrl}/payment/failed`,
            errorUrl: `${baseUrl}/payment/error`,
            bankMerchantId,
            methodCodes,
          },
        },
      );
      setApiKey(result.apiKey);
      setName('');
      onCreated();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Greška');
    }
  }

  return (
    <form className="box" onSubmit={handleSubmit}>
      <h3>Novi prodavac</h3>
      <div className="row">
        <label>
          Naziv
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label>
          Adresa sajta prodavca
          <input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} required />
        </label>
      </div>
      <label>
        Webhook URL (gde PSP javlja status)
        <input
          value={webhookUrl}
          onChange={(e) => setWebhookUrl(e.target.value)}
          required
        />
      </label>

      <label>
        MERCHANT_ID banke (za karticu i QR)
        <input
          value={bankMerchantId}
          onChange={(e) => setBankMerchantId(e.target.value)}
          placeholder="npr. BNK-PARKING-01"
        />
      </label>

      <p className="muted">Načini plaćanja:</p>
      <div className="checks">
        {methods.map((m) => (
          <label key={m.code} className="check">
            <input
              type="checkbox"
              checked={methodCodes.includes(m.code)}
              onChange={() => toggleCode(m.code)}
            />
            {m.name}
          </label>
        ))}
      </div>

      <button>Dodaj prodavca</button>
      {error && <p className="error">{error}</p>}

      {apiKey && (
        <div className="notice">
          <b>API ključ (prikazuje se samo sada – sačuvaj ga!)</b>
          <code>{apiKey}</code>
        </div>
      )}
    </form>
  );
}