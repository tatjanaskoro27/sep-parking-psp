import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { api, ApiError } from '../api/client';
import type { Role } from '../auth/auth-context';
import { useAuth } from '../auth/useAuth';

type Step = 'password' | 'setup' | 'code';

export function LoginPage() {
  const { saveLogin } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>('password');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [mfaToken, setMfaToken] = useState('');
  const [qrCode, setQrCode] = useState('');
  const [secret, setSecret] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function run(action: () => Promise<void>) {
    setError('');
    setLoading(true);
    try {
      await action();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Server nije dostupan');
    } finally {
      setLoading(false);
    }
  }

  function handlePassword(event: FormEvent) {
    event.preventDefault();
    run(async () => {
      const result = await api<{ mfaToken: string; mfaSetupRequired: boolean }>(
        '/auth/login',
        { method: 'POST', body: { email, password } },
      );
      setMfaToken(result.mfaToken);

      if (result.mfaSetupRequired) {
        const setup = await api<{ qrCode: string; secret: string }>(
          '/auth/mfa/setup',
          { method: 'POST', body: { mfaToken: result.mfaToken } },
        );
        setQrCode(setup.qrCode);
        setSecret(setup.secret);
        setStep('setup');
      } else {
        setStep('code');
      }
    });
  }

  function handleCode(event: FormEvent) {
    event.preventDefault();
    run(async () => {
      const result = await api<{ accessToken: string; role: Role }>(
        '/auth/mfa/verify',
        { method: 'POST', body: { mfaToken, code } },
      );
      saveLogin(result.accessToken, result.role);
      navigate('/');
    });
  }

  return (
    <main className="auth-page">
      <div className="card">
        <h1>PSP Dashboard</h1>

        {step === 'password' && (
          <form onSubmit={handlePassword}>
            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
              />
            </label>
            <label>
              Lozinka
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            <button disabled={loading}>Prijavi se</button>
          </form>
        )}

        {step === 'setup' && (
          <div>
            <p>
              Prvi put se prijavljuješ. Otvori <b>Google Authenticator</b> ili{' '}
              <b>Microsoft Authenticator</b> i skeniraj kod:
            </p>
            <img className="qr" src={qrCode} alt="QR kod za Authenticator" />
            <p className="muted">
              Ili ručno unesi ključ: <code>{secret}</code>
            </p>
            <button onClick={() => setStep('code')}>Skenirala sam, dalje</button>
          </div>
        )}

        {step === 'code' && (
          <form onSubmit={handleCode}>
            <label>
              Kod iz Authenticator aplikacije
              <input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                placeholder="123456"
                required
                autoFocus
              />
            </label>
            <button disabled={loading}>Potvrdi</button>
          </form>
        )}

        {error && <p className="error">{error}</p>}
      </div>
    </main>
  );
}