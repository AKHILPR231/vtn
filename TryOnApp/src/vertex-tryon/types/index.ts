/**
 * Core types for the Vertex AI Virtual Try-On integration.
 * Kept framework-agnostic (no RN imports) so this file can be reused
 * in any TypeScript project (RN, web, Node).
 */

/** A base64-encoded image with no data-URI prefix, e.g. "iVBORw0KGgo..." */
export type Base64Image = string;

export interface TryOnImageInput {
  /** Raw base64 bytes, no "data:image/png;base64," prefix */
  base64: Base64Image;
}

export interface VirtualTryOnRequest {
  /** Photo of the person who will "wear" the product */
  personImage: TryOnImageInput;
  /**
   * One or more product/garment photos. The public Virtual Try-On API
   * (virtual-try-on-001) currently uses the first entry; the array is kept
   * for forward-compatibility and so callers can pass multiple angles.
   */
  productImages: TryOnImageInput[];
  /** How many result variations to generate (1-4). Default: 1 */
  sampleCount?: number;
  /** Optional GCS URI to also persist outputs to, e.g. "gs://bucket/path" */
  storageUri?: string;
  /**
   * Deterministic seed for reproducible generations. Only honored when
   * addWatermark is explicitly disabled server-side (Vertex AI constraint).
   */
  seed?: number;
  /** Vertex AI base steps / quality knob, forwarded as-is if provided */
  baseSteps?: number;
}

export interface VirtualTryOnResultImage {
  /** Raw base64 bytes returned by the model, no data-URI prefix */
  base64: Base64Image;
  mimeType: string;
}

export interface VirtualTryOnResponse {
  images: VirtualTryOnResultImage[];
  /** Present if the backend/model returned a warning without a hard error */
  warning?: string;
}

/** Standard shape all client errors are normalized into */
export class VirtualTryOnError extends Error {
  code:
    | 'NETWORK_ERROR'
    | 'AUTH_ERROR'
    | 'INVALID_INPUT'
    | 'SAFETY_BLOCKED'
    | 'SERVER_ERROR'
    | 'UNKNOWN';
  statusCode?: number;
  cause?: unknown;

  constructor(
    message: string,
    code: VirtualTryOnError['code'] = 'UNKNOWN',
    statusCode?: number,
    cause?: unknown
  ) {
    super(message);
    this.name = 'VirtualTryOnError';
    this.code = code;
    this.statusCode = statusCode;
    this.cause = cause;
  }
}

/**
 * Configuration for the client. Two supported modes:
 *
 * 1. `proxy` mode (recommended for production): requests go to your own
 *    backend, which holds the GCP service-account credentials and forwards
 *    to Vertex AI. The app never sees a GCP token.
 *
 * 2. `direct` mode (dev/testing only): requests go straight to the Vertex AI
 *    REST endpoint using a short-lived OAuth access token you supply. Never
 *    ship a long-lived token in a mobile binary.
 */
export type VertexTryOnClientConfig =
  | {
      mode: 'proxy';
      /** e.g. https://api.yourapp.com/virtual-try-on */
      proxyUrl: string;
      /** Optional extra headers, e.g. your own app's auth bearer token */
      headers?: Record<string, string>;
    }
  | {
      mode: 'direct';
      projectId: string;
      /** e.g. "us-central1" */
      location: string;
      /** Short-lived Google OAuth2 access token (from your backend) */
      accessToken: string;
      /** Defaults to "virtual-try-on-001" */
      model?: string;
    };

/* ------------------------------------------------------------------ */
/* Size recommendation types                                          */
/* ------------------------------------------------------------------ */

export type Gender = 'women' | 'men' | 'unisex';

export type GarmentCategory = 'top' | 'bottom' | 'dress' | 'outerwear';

export interface BodyMeasurements {
  /** cm */
  heightCm: number;
  /** kg */
  weightKg: number;
  /** cm, optional but improves accuracy a lot */
  chestOrBustCm?: number;
  waistCm?: number;
  hipCm?: number;
  /** subjective fit preference, defaults to 'regular' */
  fitPreference?: 'snug' | 'regular' | 'relaxed';
}

export type SizeLabel = 'XXS' | 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL' | 'XXXL';

export interface SizeChartRow {
  size: SizeLabel;
  /** inclusive min/max in cm for each measurement this chart tracks */
  chestOrBustCm?: [number, number];
  waistCm?: [number, number];
  hipCm?: [number, number];
}

export interface SizeChart {
  brand: string;
  gender: Gender;
  category: GarmentCategory;
  rows: SizeChartRow[];
}

export interface SizeRecommendation {
  recommendedSize: SizeLabel;
  /** 0-1, how confident the recommendation is given the inputs provided */
  confidence: number;
  /** e.g. "true to size", "runs small - consider sizing up" */
  fitNote: string;
  /** the next size up/down, useful for "also consider" UI */
  alternativeSize?: SizeLabel;
  /** which measurements were actually used */
  basedOn: (keyof BodyMeasurements)[];
}
