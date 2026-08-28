import {
  BodyMeasurements,
  GarmentCategory,
  Gender,
  SizeChart,
  SizeChartRow,
  SizeLabel,
  SizeRecommendation,
} from '../types';

const SIZE_ORDER: SizeLabel[] = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

/**
 * Generic size charts (cm), roughly aligned to common US/EU apparel sizing.
 * These are sensible defaults — pass your own SizeChart per brand/category
 * for real accuracy, since fit varies a lot between brands.
 */
export const DEFAULT_SIZE_CHARTS: SizeChart[] = [
  {
    brand: 'generic',
    gender: 'women',
    category: 'top',
    rows: [
      { size: 'XS', chestOrBustCm: [78, 82], waistCm: [60, 64] },
      { size: 'S', chestOrBustCm: [83, 87], waistCm: [65, 69] },
      { size: 'M', chestOrBustCm: [88, 93], waistCm: [70, 75] },
      { size: 'L', chestOrBustCm: [94, 99], waistCm: [76, 82] },
      { size: 'XL', chestOrBustCm: [100, 107], waistCm: [83, 90] },
      { size: 'XXL', chestOrBustCm: [108, 116], waistCm: [91, 99] },
    ],
  },
  {
    brand: 'generic',
    gender: 'men',
    category: 'top',
    rows: [
      { size: 'XS', chestOrBustCm: [84, 88], waistCm: [70, 74] },
      { size: 'S', chestOrBustCm: [89, 94], waistCm: [75, 80] },
      { size: 'M', chestOrBustCm: [95, 101], waistCm: [81, 87] },
      { size: 'L', chestOrBustCm: [102, 108], waistCm: [88, 95] },
      { size: 'XL', chestOrBustCm: [109, 116], waistCm: [96, 104] },
      { size: 'XXL', chestOrBustCm: [117, 126], waistCm: [105, 114] },
    ],
  },
  {
    brand: 'generic',
    gender: 'women',
    category: 'bottom',
    rows: [
      { size: 'XS', waistCm: [60, 64], hipCm: [86, 90] },
      { size: 'S', waistCm: [65, 69], hipCm: [91, 95] },
      { size: 'M', waistCm: [70, 75], hipCm: [96, 101] },
      { size: 'L', waistCm: [76, 82], hipCm: [102, 108] },
      { size: 'XL', waistCm: [83, 90], hipCm: [109, 116] },
      { size: 'XXL', waistCm: [91, 99], hipCm: [117, 125] },
    ],
  },
  {
    brand: 'generic',
    gender: 'men',
    category: 'bottom',
    rows: [
      { size: 'XS', waistCm: [70, 74], hipCm: [88, 92] },
      { size: 'S', waistCm: [75, 80], hipCm: [93, 98] },
      { size: 'M', waistCm: [81, 87], hipCm: [99, 105] },
      { size: 'L', waistCm: [88, 95], hipCm: [106, 113] },
      { size: 'XL', waistCm: [96, 104], hipCm: [114, 122] },
      { size: 'XXL', waistCm: [105, 114], hipCm: [123, 132] },
    ],
  },
];

function findChart(
  charts: SizeChart[],
  gender: Gender,
  category: GarmentCategory,
  brand?: string
): SizeChart | undefined {
  return (
    charts.find((c) => (!brand || c.brand === brand) && c.gender === gender && c.category === category) ??
    charts.find((c) => c.gender === gender && c.category === category)
  );
}

function inRange(value: number, range?: [number, number]): boolean {
  if (!range) return false;
  return value >= range[0] && value <= range[1];
}

function distanceToRange(value: number, range: [number, number]): number {
  if (value < range[0]) return range[0] - value;
  if (value > range[1]) return value - range[1];
  return 0;
}

/** Scores how well a measurement set fits a chart row; lower is better. */
function scoreRow(
  row: SizeChartRow,
  measurements: Pick<BodyMeasurements, 'chestOrBustCm' | 'waistCm' | 'hipCm'>
): { score: number; used: number } {
  let score = 0;
  let used = 0;

  if (measurements.chestOrBustCm && row.chestOrBustCm) {
    score += distanceToRange(measurements.chestOrBustCm, row.chestOrBustCm);
    used++;
  }
  if (measurements.waistCm && row.waistCm) {
    score += distanceToRange(measurements.waistCm, row.waistCm);
    used++;
  }
  if (measurements.hipCm && row.hipCm) {
    score += distanceToRange(measurements.hipCm, row.hipCm);
    used++;
  }

  return { score, used };
}

/** Rough BMI-based fallback estimate, only used when no body measurements are given. */
function estimateFromHeightWeight(heightCm: number, weightKg: number): SizeLabel {
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  // Coarse, intentionally conservative mapping — always prefer real
  // measurements over this fallback when they're available.
  if (bmi < 18.5) return 'XS';
  if (bmi < 21) return 'S';
  if (bmi < 24) return 'M';
  if (bmi < 27) return 'L';
  if (bmi < 30) return 'XL';
  return 'XXL';
}

function shiftSize(size: SizeLabel, delta: number): SizeLabel {
  const idx = SIZE_ORDER.indexOf(size);
  const next = Math.min(Math.max(idx + delta, 0), SIZE_ORDER.length - 1);
  return SIZE_ORDER[next];
}

export interface RecommendSizeOptions {
  gender: Gender;
  category: GarmentCategory;
  /** Defaults to DEFAULT_SIZE_CHARTS; pass your own for brand-specific charts */
  charts?: SizeChart[];
  /** Restrict matching to a specific brand's chart, if provided */
  brand?: string;
}

/**
 * Pure function, no I/O — safe to unit test and to reuse outside RN.
 */
export function recommendSize(
  measurements: BodyMeasurements,
  options: RecommendSizeOptions
): SizeRecommendation {
  const charts = options.charts ?? DEFAULT_SIZE_CHARTS;
  const chart = findChart(charts, options.gender, options.category, options.brand);
  const basedOn: (keyof BodyMeasurements)[] = [];

  let recommendedSize: SizeLabel;
  let confidence: number;

  const hasBodyMeasurements =
    measurements.chestOrBustCm || measurements.waistCm || measurements.hipCm;

  if (chart && hasBodyMeasurements) {
    let best: { row: SizeChartRow; score: number; used: number } | null = null;

    for (const row of chart.rows) {
      const { score, used } = scoreRow(row, measurements);
      if (used === 0) continue;
      if (!best || score < best.score || (score === best.score && used > best.used)) {
        best = { row, score, used };
      }
    }

    if (best) {
      recommendedSize = best.row.size;
      if (measurements.chestOrBustCm) basedOn.push('chestOrBustCm');
      if (measurements.waistCm) basedOn.push('waistCm');
      if (measurements.hipCm) basedOn.push('hipCm');

      // Confidence: 1.0 for an exact in-range match on every available
      // measurement, decaying with distance-outside-range and with fewer
      // measurements supplied.
      const maxPossible = best.used;
      const avgMiss = best.score / maxPossible;
      const coverage = maxPossible / 3; // out of chest/waist/hip
      confidence = Math.max(0.35, Math.min(1, (1 - avgMiss / 15) * (0.6 + 0.4 * coverage)));
    } else {
      recommendedSize = estimateFromHeightWeight(measurements.heightCm, measurements.weightKg);
      basedOn.push('heightCm', 'weightKg');
      confidence = 0.4;
    }
  } else {
    recommendedSize = estimateFromHeightWeight(measurements.heightCm, measurements.weightKg);
    basedOn.push('heightCm', 'weightKg');
    confidence = 0.4; // height/weight alone is a weak signal
  }

  // Apply fit preference as a +/- half-step nudge in the alternative size.
  const preference = measurements.fitPreference ?? 'regular';
  const alt =
    preference === 'snug'
      ? shiftSize(recommendedSize, -1)
      : preference === 'relaxed'
      ? shiftSize(recommendedSize, 1)
      : undefined;

  let fitNote: string;
  if (confidence >= 0.8) {
    fitNote = 'True to size based on your measurements.';
  } else if (confidence >= 0.55) {
    fitNote = 'Good estimate — add chest/waist/hip measurements for more precision.';
  } else {
    fitNote = 'Rough estimate from height & weight only — add body measurements for a reliable size.';
  }
  if (preference === 'snug') fitNote += ' Sized down slightly for a snug fit.';
  if (preference === 'relaxed') fitNote += ' Sized up slightly for a relaxed fit.';

  return {
    recommendedSize,
    confidence: Math.round(confidence * 100) / 100,
    fitNote,
    alternativeSize: alt,
    basedOn,
  };
}
