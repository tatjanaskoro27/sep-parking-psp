import { StyleSheet } from 'react-native';

// Zajednički izgled za sve ekrane
export const styles = StyleSheet.create({
  screen: { flex: 1, padding: 24, paddingTop: 64, backgroundColor: '#eef2f7' },
  title: { fontSize: 24, fontWeight: '600', color: '#0c447c', marginBottom: 16 },
  card: { backgroundColor: 'white', borderRadius: 12, padding: 16, marginBottom: 16 },
  label: { color: '#6b7280', marginBottom: 4 },
  value: { fontSize: 16, marginBottom: 12 },
  big: { fontSize: 32, fontWeight: '600', marginVertical: 8 },
  input: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#185fa5',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  buttonSecondary: { backgroundColor: '#9ca3af' },
  buttonText: { color: 'white', fontSize: 16, fontWeight: '600' },
  error: { color: '#b91c1c', marginBottom: 12 },
  ok: { color: '#15803d' },
});