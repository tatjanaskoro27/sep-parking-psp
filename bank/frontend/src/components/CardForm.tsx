import { useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../api/client';
import {
    ACCEPTED_BRANDS,
    detectBrand,
    expiryError,
    formatExpiry,
    formatPan,
    luhnValid,
} from '../utils/card';

interface Props {
  urlToken: string;
  expiresAt: string;
  onFinished: (message: string, ok: boolean) => void;
}

// Forma za plaćanje karticom (stavka 4 iz specifikacije)
export function CardForm({ urlToken, expiresAt, onFinished }: Props) {
  const [pan, setPan] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [holderName, setHolderName] = useState('');
  const [touched, setTouched] = useState(false); // greške prikazujemo tek posle prvog klika
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState('');
  const [now, setNow] = useState(() => Date.now());

  // Odbrojavanje: forma važi ograničeno vreme
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const secondsLeft = Math.max(
    0,
    Math.floor((new Date(expiresAt).getTime() - now) / 1000),
  );
  const expired = secondsLeft === 0;

  const digits = pan.replace(/\s/g, '');
  const brand = detectBrand(digits);

  // Sve provere na jednom mestu
  const errors = {
    pan: !luhnValid(digits)
      ? 'Broj kartice nije ispravan'
      : !brand
        ? 'Ova vrsta kartice nije podržana'
        : '',
    expiry: expiryError(expiry),
    cvv: /^\d{3}$/.test(cvv) ? '' : 'Sigurnosni kod ima 3 cifre',
    holderName: holderName.trim().length >= 2 ? '' : 'Unesi ime sa kartice',
  };
  const valid = Object.values(errors).every((e) => e === '');

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    if (!valid || sending || expired) return;

    setSending(true); // jedan pokušaj – dugme se zaključava
    setServerError('');
    try {
      const result = await api<{ status: string; message: string }>(
        `/card/pay/${urlToken}`,
        { method: 'POST', body: { pan: digits, expiry, cvv, holderName } },
      );
      onFinished(result.message, result.status === 'SUCCESS');
    } catch (e) {
      // 400 = loš format (pokušaj NIJE potrošen) → kupac može da ispravi
      if (e instanceof ApiError && e.status === 400) {
        setServerError(e.message);
        setSending(false);
      } else {
        onFinished(e instanceof ApiError ? e.message : 'Banka nije dostupna', false);
      }
    }
  }

  if (expired) {
    return <p className="error">Vreme za plaćanje je isteklo.</p>;
  }

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  return (
    <form className="card-form" onSubmit={handleSubmit} noValidate>
      <div className="brands">
        {ACCEPTED_BRANDS.map((b) => (
          <span
            key={b.code}
            className={`brand brand-${b.code.toLowerCase()} ${brand && brand !== b.code ? 'dim' : ''}`}
          >
            {b.name}
          </span>
        ))}
      </div>

      <label>
        Broj kartice
        <input
          inputMode="numeric"
          autoComplete="cc-number"
          placeholder="1234 5678 9012 3456"
          value={pan}
          onChange={(e) => setPan(formatPan(e.target.value))}
        />
        {touched && errors.pan && <small className="error">{errors.pan}</small>}
      </label>

      <div className="row">
        <label>
          Važi do (MM/YY)
          <input
            inputMode="numeric"
            autoComplete="cc-exp"
            placeholder="MM/YY"
            value={expiry}
            onChange={(e) => setExpiry(formatExpiry(e.target.value))}
          />
          {touched && errors.expiry && <small className="error">{errors.expiry}</small>}
        </label>
        <label>
          CVV
          <input
            type="password"
            inputMode="numeric"
            autoComplete="cc-csc"
            placeholder="123"
            maxLength={3}
            value={cvv}
            onChange={(e) => setCvv(e.target.value.replace(/\D/g, ''))}
          />
          {touched && errors.cvv && <small className="error">{errors.cvv}</small>}
        </label>
      </div>

      <label>
        Ime i prezime na kartici
        <input
          autoComplete="cc-name"
          placeholder="PETAR PETROVIC"
          value={holderName}
          onChange={(e) => setHolderName(e.target.value)}
        />
        {touched && errors.holderName && (
          <small className="error">{errors.holderName}</small>
        )}
      </label>

      <button disabled={sending}>{sending ? 'Obrađujem…' : 'Plati'}</button>
      {serverError && <p className="error">{serverError}</p>}
      <p className="muted">
        Forma važi još {minutes}:{seconds} · moguć je samo jedan pokušaj plaćanja
      </p>
    </form>
  );
}