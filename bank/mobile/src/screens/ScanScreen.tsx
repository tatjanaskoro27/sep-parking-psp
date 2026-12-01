import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { styles } from '../styles';

interface Props {
  onScanned: (payload: string) => void;
  onCancel: () => void;
}

export function ScanScreen({ onScanned, onCancel }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [manual, setManual] = useState('');
  const handled = useRef(false); // kamera javlja isti kod više puta u sekundi

  function handle(payload: string) {
    if (handled.current) return;
    handled.current = true;
    onScanned(payload);
  }

  return (
    <View style={styles.screen}>
      <Text style={styles.title}>Skeniraj QR kod</Text>

      {!permission ? null : !permission.granted ? (
        <Pressable style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Dozvoli pristup kameri</Text>
        </Pressable>
      ) : (
        <CameraView
          style={{ height: 320, borderRadius: 12, marginBottom: 16 }}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={(result) => handle(result.data)}
        />
      )}

      {/* Za testiranje bez kamere (emulator): nalepi tekst QR koda */}
      <TextInput
        style={styles.input}
        placeholder="…ili nalepi sadržaj QR koda (K:PR|V:01|…)"
        value={manual}
        onChangeText={setManual}
        autoCapitalize="none"
      />
      <Pressable
        style={styles.button}
        onPress={() => manual && handle(manual.trim())}
      >
        <Text style={styles.buttonText}>Nastavi</Text>
      </Pressable>
      <Pressable
        style={[styles.button, styles.buttonSecondary]}
        onPress={onCancel}
      >
        <Text style={styles.buttonText}>Nazad</Text>
      </Pressable>
    </View>
  );
}