import { Platform } from 'react-native';

/**
 * Point this at your running backend (see server/). Edit this one line —
 * everything else in the app reads from here.
 *
 * - Physical device (Expo Go): use your computer's LAN IP, e.g.
 *   'http://192.168.1.23:8080/virtual-try-on'. Find it with `ipconfig`
 *   (Windows) or `ifconfig`/`ipconfig getifaddr en0` (Mac).
 * - Android emulator: 10.0.2.2 maps to your machine's localhost.
 * - iOS simulator: localhost works directly.
 * - Deployed backend (Cloud Run, ngrok, etc): just use that https URL.
 */
export const TRY_ON_PROXY_URL =
  Platform.OS === 'android'
    ? 'http://10.0.2.2:8080/virtual-try-on'
    : 'http://localhost:8080/virtual-try-on';
