import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { api, ApiError, type PayResult, type QrCheck } from '../api';
import { styles } from '../styles';

interface Props {
  token: string;
  payload: string;
  onDone: (result: PayResult) => void;
  onCancel: () => void;
}

// Pokaži kupcu kome i koliko plaća, pa tek na potvrdu – plati
export function ConfirmScreen({ token, payload, onDone, onCancel }: Props) {
  const [check, setCheck] = useState<QrCheck | null>(null);
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    api<QrCheck>('/qr/validate', { method: 'POST', token, body: { payload } })
      .then(setCheck)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Greška'));
  }, [token, payload]);

  async function pay() {
    setPaying(true); // zaključaj dugme → nema duplog plaćanja
    setError('');
    try {
      const result = await api<PayResult>('/qr/pay', {
        method: 'POST',
        token,
        body: { payload },
      });
      onDone(result);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Greška');
      setPaying(false);
    }
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Potvrdi plaćanje</Text>

      {check && (
        <View style={styles.card}>
          <Text style={styles.label}>Primalac</Text>
          <Text style={styles.value}>{check.merchantName}</Text>
          <Text style={styles.label}>Račun primaoca</Text>
          <Text style={styles.value}>{check.account}</Text>
          {check.purpose ? (
            <>
              <Text style={styles.label}>Svrha</Text>
              <Text style={styles.value}>{check.purpose}</Text>
            </>
          ) : null}
          <Text style={styles.label}>Iznos</Text>
          <Text style={styles.big}>{check.amountRsd} RSD</Text>
        </View>
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {check && (
        <Pressable style={styles.button} onPress={pay} disabled={paying}>
          <Text style={styles.buttonText}>
            {paying ? 'Plaćam…' : 'Plati'}
          </Text>
        </Pressable>
      )}
      <Pressable
        style={[styles.button, styles.buttonSecondary]}
        onPress={onCancel}
        disabled={paying}
      >
        <Text style={styles.buttonText}>Odustani</Text>
      </Pressable>
    </View>
  );
}