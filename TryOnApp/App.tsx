import React from 'react';
import { StatusBar } from 'expo-status-bar';
import * as FileSystem from 'expo-file-system';
import { registerBase64Reader } from './src/vertex-tryon';
import TryOnScreen from './screens/TryOnScreen';

// Wire the module's base64 adapter to Expo's file system, once, at startup.
registerBase64Reader((uri) =>
  FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 })
);

export default function App() {
  return (
    <>
      <StatusBar style="dark" />
      <TryOnScreen />
    </>
  );
}
