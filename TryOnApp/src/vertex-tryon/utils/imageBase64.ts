import { VirtualTryOnError } from '../types';

/**
 * The only React-Native-specific file in this module. Everything else
 * (client, hook, sizing) is plain TypeScript and works anywhere.
 *
 * Converting a local file:// / ph:// / content:// URI to base64 requires a
 * filesystem library, and RN apps typically already have one of:
 *   - expo-file-system (Expo / EAS projects)
 *   - react-native-fs (bare RN CLI projects)
 *   - react-native-blob-util
 *
 * Rather than hard-depend on one of them (and bloat every consumer's app),
 * this file exposes a small adapter interface. Wire up whichever library
 * your app already uses, once, in your app code:
 *
 *   import RNFS from 'react-native-fs';
 *   registerBase64Reader((uri) => RNFS.readFile(uri, 'base64'));
 *
 * or with Expo:
 *   import * as FileSystem from 'expo-file-system';
 *   registerBase64Reader((uri) =>
 *     FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 })
 *   );
 */
export type Base64Reader = (localUri: string) => Promise<string>;

let reader: Base64Reader | null = null;

export function registerBase64Reader(fn: Base64Reader) {
  reader = fn;
}

/**
 * Reads a local image URI and returns raw base64 (no data-URI prefix).
 * Strips a "data:...;base64," prefix if the registered reader happens to
 * include one, so callers always get a clean payload for the API.
 */
export async function uriToBase64(localUri: string): Promise<string> {
  if (!reader) {
    throw new VirtualTryOnError(
      'No base64 reader registered. Call registerBase64Reader() once at app startup ' +
        '(see imageBase64.ts for expo-file-system / react-native-fs examples).',
      'INVALID_INPUT'
    );
  }
  try {
    const raw = await reader(localUri);
    const commaIndex = raw.indexOf(',');
    return raw.startsWith('data:') && commaIndex !== -1 ? raw.slice(commaIndex + 1) : raw;
  } catch (err) {
    throw new VirtualTryOnError('Failed to read image file as base64', 'INVALID_INPUT', undefined, err);
  }
}
