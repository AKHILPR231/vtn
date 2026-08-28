// Client
export { VertexTryOnClient } from './client/VertexTryOnClient';

// Hooks
export { useVirtualTryOn } from './hooks/useVirtualTryOn';
export type { UseVirtualTryOnResult, TryOnStatus } from './hooks/useVirtualTryOn';

// Image utils (RN-specific adapter)
export { registerBase64Reader, uriToBase64 } from './utils/imageBase64';
export type { Base64Reader } from './utils/imageBase64';

// Sizing
export { recommendSize, DEFAULT_SIZE_CHARTS } from './sizing/sizeRecommendation';
export type { RecommendSizeOptions } from './sizing/sizeRecommendation';
export { useSizeRecommendation } from './sizing/useSizeRecommendation';
export type { UseSizeRecommendationResult } from './sizing/useSizeRecommendation';

// Types
export * from './types';
