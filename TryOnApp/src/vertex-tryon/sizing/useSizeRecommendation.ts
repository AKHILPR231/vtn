import { useMemo, useState } from 'react';
import { recommendSize, RecommendSizeOptions } from './sizeRecommendation';
import { BodyMeasurements, SizeRecommendation } from '../types';

export interface UseSizeRecommendationResult {
  measurements: Partial<BodyMeasurements>;
  setMeasurements: (m: Partial<BodyMeasurements>) => void;
  updateField: <K extends keyof BodyMeasurements>(key: K, value: BodyMeasurements[K]) => void;
  recommendation: SizeRecommendation | null;
  isComplete: boolean;
}

/**
 * Headless hook for a "size finder" form. Keeps partial measurement state
 * as the user fills in a form (in your own UI) and recomputes the
 * recommendation whenever enough data is present.
 */
export function useSizeRecommendation(
  options: RecommendSizeOptions,
  initial: Partial<BodyMeasurements> = {}
): UseSizeRecommendationResult {
  const [measurements, setMeasurements] = useState<Partial<BodyMeasurements>>(initial);

  const isComplete = Boolean(measurements.heightCm && measurements.weightKg);

  const recommendation = useMemo(() => {
    if (!isComplete) return null;
    return recommendSize(measurements as BodyMeasurements, options);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    measurements.heightCm,
    measurements.weightKg,
    measurements.chestOrBustCm,
    measurements.waistCm,
    measurements.hipCm,
    measurements.fitPreference,
    options.gender,
    options.category,
    options.brand,
  ]);

  function updateField<K extends keyof BodyMeasurements>(key: K, value: BodyMeasurements[K]) {
    setMeasurements((prev) => ({ ...prev, [key]: value }));
  }

  return {
    measurements,
    setMeasurements,
    updateField,
    recommendation,
    isComplete,
  };
}
