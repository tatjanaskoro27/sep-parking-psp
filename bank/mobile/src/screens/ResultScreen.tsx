import { Pressable, Text, View } from 'react-native';
import type { PayResult } from '../api';
import { styles } from '../styles';

interface Props {
  result: PayResult;
  onClose: () => void;
}

export function ResultScreen({ result, onClose }: Props) {
  const success = result.status === 'SUCCESS';
  return (
    <View style={styles.screen}>
      <Text style={styles.title}>{success ? 'Plaćeno ✔' : 'Neuspešno ✖'}</Text>
      <View style={styles.card}>
        <Text style={success ? styles.ok : styles.error}>{result.message}</Text>
        <Text style={styles.big}>{result.amountRsd} RSD</Text>
        <Text style={styles.label}>ID transakcije</Text>
        <Text style={styles.value}>{result.globalTransactionId}</Text>
      </View>
      <Pressable style={styles.button} onPress={onClose}>
        <Text style={styles.buttonText}>Gotovo</Text>
      </Pressable>
    </View>
  );
}