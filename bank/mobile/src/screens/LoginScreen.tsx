import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { api, ApiError } from '../api';
import { styles } from '../styles';

interface Props {
  onLogin: (token: string, fullName: string) => void;
}

export function LoginScreen({ onLogin }: Props) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function login() {
    setError('');
    setLoading(true);
    try {
      const result = await api<{ accessToken: string; fullName: string }>(
        '/customer-auth/login',
        { method: 'POST', body: { username, password } },
      );
      onLogin(result.accessToken, result.fullName);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Greška');
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>SEP Banka</Text>
      <TextInput
        style={styles.input}
        placeholder="Korisničko ime"
        autoCapitalize="none"
        value={username}
        onChangeText={setUsername}
      />
      <TextInput
        style={styles.input}
        placeholder="Lozinka"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable style={styles.button} onPress={login} disabled={loading}>
        <Text style={styles.buttonText}>
          {loading ? 'Prijava…' : 'Prijavi se'}
        </Text>
      </Pressable>
    </View>
  );
}