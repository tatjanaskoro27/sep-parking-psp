import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { api, type Account } from '../api';
import { styles } from '../styles';

interface Props {
  token: string;
  fullName: string;
  onScan: () => void;
  onLogout: () => void;
}

export function HomeScreen({ token, fullName, onScan, onLogout }: Props) {
  const [accounts, setAccounts] = useState<Account[]>([]);

  // Učitaj stanje računa svaki put kad se otvori početni ekran
  useEffect(() => {
    api<{ accounts: Account[] }>('/customer-auth/me', { token })
      .then((me) => setAccounts(me.accounts))
      .catch(onLogout); // token istekao → nazad na prijavu
  }, [token, onLogout]);

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Zdravo, {fullName}</Text>

      {accounts.map((a) => (
        <View key={a.accountNumber} style={styles.card}>
          <Text style={styles.label}>Račun {a.accountNumber}</Text>
          <Text style={styles.big}>
            {a.balance} {a.currency}
          </Text>
          <Text style={styles.label}>
            Rezervisano: {a.reserved} {a.currency}
          </Text>
        </View>
      ))}

      <Pressable style={styles.button} onPress={onScan}>
        <Text style={styles.buttonText}>Skeniraj IPS QR i plati</Text>
      </Pressable>
      <Pressable
        style={[styles.button, styles.buttonSecondary]}
        onPress={onLogout}
      >
        <Text style={styles.buttonText}>Odjava</Text>
      </Pressable>
    </View>
  );
}