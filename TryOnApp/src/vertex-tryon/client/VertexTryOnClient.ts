import {
  VertexTryOnClientConfig,
  VirtualTryOnError,
  VirtualTryOnRequest,
  VirtualTryOnResponse,
} from '../types';

const DEFAULT_MODEL = 'virtual-try-on-001';

/**
 * Framework-agnostic client for Google Cloud Vertex AI's Virtual Try-On
 * model. Contains no UI code — plug the output images into any UI you like.
 *
 * Usage (proxy mode, recommended):
 *   const client = new VertexTryOnClient({ mode: 'proxy', proxyUrl: 'https://api.myapp.com/virtual-try-on' });
 *   const result = await client.generate({ personImage, productImages: [productImage] });
 *
 * Usage (direct mode, dev only — needs a short-lived Google OAuth token):
 *   const client = new VertexTryOnClient({ mode: 'direct', projectId, location, accessToken });
 */
export class VertexTryOnClient {
  private config: VertexTryOnClientConfig;

  constructor(config: VertexTryOnClientConfig) {
    this.config = config;
  }

  async generate(request: VirtualTryOnRequest): Promise<VirtualTryOnResponse> {
    this.validateRequest(request);

    return this.config.mode === 'proxy'
      ? this.generateViaProxy(request, this.config)
      : this.generateDirect(request, this.config);
  }

  private validateRequest(request: VirtualTryOnRequest) {
    if (!request.personImage?.base64) {
      throw new VirtualTryOnError(
        'personImage.base64 is required',
        'INVALID_INPUT'
      );
    }
    if (!request.productImages?.length || !request.productImages[0]?.base64) {
      throw new VirtualTryOnError(
        'At least one productImages[].base64 is required',
        'INVALID_INPUT'
      );
    }
    if (request.sampleCount !== undefined) {
      if (request.sampleCount < 1 || request.sampleCount > 4) {
        throw new VirtualTryOnError(
          'sampleCount must be between 1 and 4',
          'INVALID_INPUT'
        );
      }
    }
  }

  /** Recommended path: your backend owns GCP credentials, app just POSTs images. */
  private async generateViaProxy(
    request: VirtualTryOnRequest,
    config: Extract<VertexTryOnClientConfig, { mode: 'proxy' }>
  ): Promise<VirtualTryOnResponse> {
    let res: Response;
    try {
      res = await fetch(config.proxyUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...config.headers,
        },
        body: JSON.stringify(request),
      });
    } catch (err) {
      throw new VirtualTryOnError(
        'Network request to try-on proxy failed',
        'NETWORK_ERROR',
        undefined,
        err
      );
    }

    return this.parseProxyResponse(res);
  }

  private async parseProxyResponse(res: Response): Promise<VirtualTryOnResponse> {
    let body: any;
    try {
      body = await res.json();
    } catch (err) {
      throw new VirtualTryOnError(
        'Try-on proxy returned a non-JSON response',
        'SERVER_ERROR',
        res.status,
        err
      );
    }

    if (!res.ok) {
      throw new VirtualTryOnError(
        body?.message || `Try-on proxy request failed with status ${res.status}`,
        res.status === 401 || res.status === 403 ? 'AUTH_ERROR' : 'SERVER_ERROR',
        res.status,
        body
      );
    }

    if (!body?.images?.length) {
      throw new VirtualTryOnError(
        'Try-on proxy returned no images (likely blocked by safety filters)',
        'SAFETY_BLOCKED'
      );
    }

    return body as VirtualTryOnResponse;
  }

  /**
   * Calls the Vertex AI REST endpoint directly. Only suitable when the
   * access token was minted server-side and passed in for a short-lived
   * session — do not embed a long-lived credential in a shipped app.
   */
  private async generateDirect(
    request: VirtualTryOnRequest,
    config: Extract<VertexTryOnClientConfig, { mode: 'direct' }>
  ): Promise<VirtualTryOnResponse> {
    const model = config.model ?? DEFAULT_MODEL;
    const url = `https://${config.location}-aiplatform.googleapis.com/v1/projects/${config.projectId}/locations/${config.location}/publishers/google/models/${model}:predict`;

    const payload = {
      instances: [
        {
          personImage: { image: { bytesBase64Encoded: request.personImage.base64 } },
          productImages: request.productImages.map((p) => ({
            image: { bytesBase64Encoded: p.base64 },
          })),
        },
      ],
      parameters: {
        sampleCount: request.sampleCount ?? 1,
        ...(request.storageUri ? { storageUri: request.storageUri } : {}),
        ...(request.seed !== undefined ? { seed: request.seed } : {}),
        ...(request.baseSteps !== undefined ? { baseSteps: request.baseSteps } : {}),
      },
    };

    let res: Response;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.accessToken}`,
          'Content-Type': 'application/json; charset=utf-8',
        },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      throw new VirtualTryOnError(
        'Network request to Vertex AI failed',
        'NETWORK_ERROR',
        undefined,
        err
      );
    }

    let body: any;
    try {
      body = await res.json();
    } catch (err) {
      throw new VirtualTryOnError(
        'Vertex AI returned a non-JSON response',
        'SERVER_ERROR',
        res.status,
        err
      );
    }

    if (!res.ok) {
      const message = body?.error?.message || `Vertex AI request failed with status ${res.status}`;
      throw new VirtualTryOnError(
        message,
        res.status === 401 || res.status === 403 ? 'AUTH_ERROR' : 'SERVER_ERROR',
        res.status,
        body
      );
    }

    const predictions = body?.predictions ?? [];
    if (!predictions.length) {
      throw new VirtualTryOnError(
        'Vertex AI returned no predictions (likely blocked by safety filters)',
        'SAFETY_BLOCKED'
      );
    }

    return {
      images: predictions.map((p: any) => ({
        base64: p.bytesBase64Encoded,
        mimeType: p.mimeType ?? 'image/png',
      })),
    };
  }
}
