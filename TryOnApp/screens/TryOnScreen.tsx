import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
  TextInput,
  SafeAreaView,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {
  useVirtualTryOn,
  uriToBase64,
  useSizeRecommendation,
} from '../src/vertex-tryon';
import { TRY_ON_PROXY_URL } from '../config';

export default function TryOnScreen() {
  const [personUri, setPersonUri] = useState<string | null>(null);
  const [productUri, setProductUri] = useState<string | null>(null);

  const tryOn = useVirtualTryOn({ mode: 'proxy', proxyUrl: TRY_ON_PROXY_URL });
  const sizing = useSizeRecommendation({ gender: 'women', category: 'top' });

  async function pickImage(setter: (uri: string) => void) {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setter(result.assets[0].uri);
    }
  }

  async function handleGenerate() {
    if (!personUri || !productUri) return;
    const [personBase64, productBase64] = await Promise.all([
      uriToBase64(personUri),
      uriToBase64(productUri),
    ]);
    await tryOn.generate({
      personImage: { base64: personBase64 },
      productImages: [{ base64: productBase64 }],
      sampleCount: 1,
    });
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.heading}>Virtual Try-On</Text>
        <Text style={styles.subheading}>Pick a photo of yourself and a garment</Text>

        <View style={styles.row}>
          <TouchableOpacity style={styles.picker} onPress={() => pickImage(setPersonUri)}>
            {personUri ? (
              <Image source={{ uri: personUri }} style={styles.thumb} />
            ) : (
              <Text style={styles.pickerLabel}>+ Your photo</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.picker} onPress={() => pickImage(setProductUri)}>
            {productUri ? (
              <Image source={{ uri: productUri }} style={styles.thumb} />
            ) : (
              <Text style={styles.pickerLabel}>+ Garment photo</Text>
            )}
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.cta, (!personUri || !productUri || tryOn.isLoading) && styles.ctaDisabled]}
          disabled={!personUri || !productUri || tryOn.isLoading}
          onPress={handleGenerate}
        >
          {tryOn.isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.ctaLabel}>Generate try-on</Text>
          )}
        </TouchableOpacity>

        {tryOn.error && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{tryOn.error.message}</Text>
          </View>
        )}

        {tryOn.result?.images.map((img, i) => (
          <Image
            key={i}
            source={{ uri: `data:${img.mimeType};base64,${img.base64}` }}
            style={styles.result}
            resizeMode="cover"
          />
        ))}

        <View style={styles.divider} />

        <Text style={styles.heading}>Find your size</Text>
        <TextInput
          style={styles.input}
          placeholder="Height (cm)"
          placeholderTextColor="#999"
          keyboardType="numeric"
          onChangeText={(v) => sizing.updateField('heightCm', Number(v))}
        />
        <TextInput
          style={styles.input}
          placeholder="Weight (kg)"
          placeholderTextColor="#999"
          keyboardType="numeric"
          onChangeText={(v) => sizing.updateField('weightKg', Number(v))}
        />
        <TextInput
          style={styles.input}
          placeholder="Bust/Chest (cm) — optional, improves accuracy"
          placeholderTextColor="#999"
          keyboardType="numeric"
          onChangeText={(v) => sizing.updateField('chestOrBustCm', Number(v))}
        />
        <TextInput
          style={styles.input}
          placeholder="Waist (cm) — optional"
          placeholderTextColor="#999"
          keyboardType="numeric"
          onChangeText={(v) => sizing.updateField('waistCm', Number(v))}
        />

        {sizing.recommendation && (
          <View style={styles.sizeCard}>
            <Text style={styles.sizeLabel}>
              Recommended: {sizing.recommendation.recommendedSize}
            </Text>
            <Text style={styles.sizeNote}>{sizing.recommendation.fitNote}</Text>
            <Text style={styles.sizeConfidence}>
              Confidence: {Math.round(sizing.recommendation.confidence * 100)}%
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  container: { padding: 20, gap: 12, paddingBottom: 48 },
  heading: { fontSize: 22, fontWeight: '700' },
  subheading: { color: '#666', marginTop: -8 },
  row: { flexDirection: 'row', gap: 12 },
  picker: {
    flex: 1,
    height: 180,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#ddd',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#fafafa',
  },
  pickerLabel: { color: '#888', fontWeight: '500' },
  thumb: { width: '100%', height: '100%' },
  cta: {
    backgroundColor: '#111',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  ctaDisabled: { opacity: 0.35 },
  ctaLabel: { color: '#fff', fontWeight: '600', fontSize: 16 },
  errorBox: { backgroundColor: '#fdecea', borderRadius: 10, padding: 12 },
  errorText: { color: '#c0392b' },
  result: { width: '100%', height: 460, borderRadius: 16, marginTop: 8 },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 16 },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
  },
  sizeCard: {
    backgroundColor: '#f6f6f6',
    borderRadius: 14,
    padding: 18,
    gap: 4,
    marginTop: 4,
  },
  sizeLabel: { fontSize: 17, fontWeight: '700' },
  sizeNote: { color: '#555' },
  sizeConfidence: { color: '#888', fontSize: 12 },
});
