import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import type { PayResult } from './src/api';
import { ConfirmScreen } from './src/screens/ConfirmScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { ResultScreen } from './src/screens/ResultScreen';
import { ScanScreen } from './src/screens/ScanScreen';

// Mobilna aplikacija banke kupca: prijava → skeniraj → potvrdi → rezultat.
// Ekrani se menjaju preko stanja "screen" (bez dodatne biblioteke za navigaciju).
type Screen =
  | { name: 'login' }
  | { name: 'home' }
  | { name: 'scan' }
  | { name: 'confirm'; payload: string }
  | { name: 'result'; result: PayResult };

export default function App() {
  // Token se čuva samo u memoriji – zatvaranjem aplikacije korisnik se odjavljuje
  const [token, setToken] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [screen, setScreen] = useState<Screen>({ name: 'login' });

  const logout = useCallback(() => {
    setToken(null);
    setScreen({ name: 'login' });
  }, []);

  function renderScreen() {
    if (!token || screen.name === 'login') {
      return (
        <LoginScreen
          onLogin={(newToken, name) => {
            setToken(newToken);
            setFullName(name);
            setScreen({ name: 'home' });
          }}
        />
      );
    }

    switch (screen.name) {
      case 'home':
        return (
          <HomeScreen
            token={token}
            fullName={fullName}
            onScan={() => setScreen({ name: 'scan' })}
            onLogout={logout}
          />
        );
      case 'scan':
        return (
          <ScanScreen
            onScanned={(payload) => setScreen({ name: 'confirm', payload })}
            onCancel={() => setScreen({ name: 'home' })}
          />
        );
      case 'confirm':
        return (
          <ConfirmScreen
            token={token}
            payload={screen.payload}
            onDone={(result) => setScreen({ name: 'result', result })}
            onCancel={() => setScreen({ name: 'home' })}
          />
        );
      case 'result':
        return (
          <ResultScreen
            result={screen.result}
            onClose={() => setScreen({ name: 'home' })}
          />
        );
    }
  }

  return (
    <>
      {renderScreen()}
      <StatusBar style="dark" />
    </>
  );
}