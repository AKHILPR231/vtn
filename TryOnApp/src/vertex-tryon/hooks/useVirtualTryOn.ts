import { useCallback, useMemo, useRef, useState } from 'react';
import { VertexTryOnClient } from '../client/VertexTryOnClient';
import {
  VertexTryOnClientConfig,
  VirtualTryOnError,
  VirtualTryOnRequest,
  VirtualTryOnResponse,
} from '../types';

export type TryOnStatus = 'idle' | 'loading' | 'success' | 'error';

export interface UseVirtualTryOnResult {
  status: TryOnStatus;
  isLoading: boolean;
  result: VirtualTryOnResponse | null;
  error: VirtualTryOnError | null;
  /** Fire a generation request. Safe to call again to regenerate. */
  generate: (request: VirtualTryOnRequest) => Promise<VirtualTryOnResponse | null>;
  /** Reset back to idle state (e.g. when the user picks new photos) */
  reset: () => void;
}

/**
 * Headless hook — brings state management only. You render your own UI
 * (image pickers, result gallery, loading spinner, etc.) around it.
 *
 * const tryOn = useVirtualTryOn({ mode: 'proxy', proxyUrl: TRY_ON_PROXY_URL });
 * await tryOn.generate({ personImage, productImages: [product] });
 * tryOn.result?.images[0].base64 -> render with <Image source={{ uri: `data:image/png;base64,${...}` }} />
 */
export function useVirtualTryOn(config: VertexTryOnClientConfig): UseVirtualTryOnResult {
  const [status, setStatus] = useState<TryOnStatus>('idle');
  const [result, setResult] = useState<VirtualTryOnResponse | null>(null);
  const [error, setError] = useState<VirtualTryOnError | null>(null);

  // Keep a single client instance per config identity to avoid re-creating
  // it on every render while still picking up config changes.
  const configRef = useRef(config);
  configRef.current = config;
  const client = useMemo(() => new VertexTryOnClient(configRef.current), [
    // Re-create only when the meaningful identity of the config changes
    config.mode,
    config.mode === 'proxy' ? config.proxyUrl : undefined,
    config.mode === 'direct' ? config.accessToken : undefined,
    config.mode === 'direct' ? config.projectId : undefined,
    config.mode === 'direct' ? config.location : undefined,
  ]);

  const generate = useCallback(
    async (request: VirtualTryOnRequest) => {
      setStatus('loading');
      setError(null);
      try {
        const response = await client.generate(request);
        setResult(response);
        setStatus('success');
        return response;
      } catch (err) {
        const normalized =
          err instanceof VirtualTryOnError
            ? err
            : new VirtualTryOnError('Unexpected error generating try-on image', 'UNKNOWN', undefined, err);
        setError(normalized);
        setStatus('error');
        return null;
      }
    },
    [client]
  );

  const reset = useCallback(() => {
    setStatus('idle');
    setResult(null);
    setError(null);
  }, []);

  return {
    status,
    isLoading: status === 'loading',
    result,
    error,
    generate,
    reset,
  };
}
