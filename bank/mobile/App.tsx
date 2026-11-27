import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

// Mobilna aplikacija banke kupca:
// TODO: prijava klijenta banke, skeniranje IPS QR koda (expo-camera), potvrda plaćanja
export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>SEP Banka</Text>
      <Text>Skeniraj &amp; plati – uskoro</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: '600', marginBottom: 8 },
});
