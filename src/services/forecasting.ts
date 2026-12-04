import type {
  ForecastAlgorithm,
  ForecastMetrics,
  ForecastPoint,
  ProductForecastResult,
  SeasonalityPoint,
} from "@/types";

export interface DailySaleInput {
  date: Date | string;
  quantity: number;
  revenue?: number;
}

export const FORECAST_DISCLAIMER =
  "Statistical Estimates Only: Demand projections are calculated from historical sales data using Moving Average and Exponential Smoothing algorithms and are not guaranteed future sales.";

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function toDateKey(input: Date | string): string {
  const d = typeof input === "string" ? new Date(input) : input;
  return d.toISOString().slice(0, 10);
}

/**
 * Aggregates raw sales transactions into a continuous daily time series
 * filling zero-sale days so moving averages and smoothing operate on uniform intervals.
 */
export function buildContinuousDailySeries(
  sales: DailySaleInput[],
  daysWindow: number = 90,
  endDate: Date = new Date()
): { date: string; quantity: number; revenue: number }[] {
  const end = new Date(endDate);
  end.setUTCHours(0, 0, 0, 0);

  const map = new Map<string, { quantity: number; revenue: number }>();
  for (const s of sales) {
    const key = toDateKey(s.date);
    const existing = map.get(key) ?? { quantity: 0, revenue: 0 };
    existing.quantity += Math.max(0, s.quantity);
    existing.revenue += Math.max(0, s.revenue ?? 0);
    map.set(key, existing);
  }

  const series: { date: string; quantity: number; revenue: number }[] = [];
  for (let i = daysWindow - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setUTCDate(end.getUTCDate() - i);
    const key = d.toISOString().slice(0, 10);
    const hit = map.get(key) ?? { quantity: 0, revenue: 0 };
    series.push({ date: key, quantity: hit.quantity, revenue: hit.revenue });
  }
  return series;
}

/**
 * Simple Moving Average (SMA) over trailing `window` days.
 */
export function computeSimpleMovingAverage(
  values: number[],
  window: number = 7
): { fitted: number[]; forecastNext: (steps: number) => number[] } {
  const w = Math.max(1, Math.min(window, values.length || 1));
  const fitted: number[] = [];

  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - w + 1);
    const slice = values.slice(start, i + 1);
    const avg = slice.reduce((a, b) => a + b, 0) / slice.length;
    fitted.push(Number(avg.toFixed(2)));
  }

  const tail = values.slice(-w);
  const lastAvg =
    tail.length > 0 ? tail.reduce((a, b) => a + b, 0) / tail.length : 0;

  return {
    fitted,
    forecastNext: (steps: number) =>
      Array.from({ length: steps }, () => Math.max(0, Number(lastAvg.toFixed(2)))),
  };
}

/**
 * Weighted Moving Average (WMA) giving linearly higher weight to recent observations.
 */
export function computeWeightedMovingAverage(
  values: number[],
  window: number = 14
): { fitted: number[]; forecastNext: (steps: number) => number[] } {
  const w = Math.max(1, Math.min(window, values.length || 1));
  const fitted: number[] = [];

  const calcWeighted = (slice: number[]) => {
    if (slice.length === 0) return 0;
    let weightSum = 0;
    let weightedTotal = 0;
    for (let j = 0; j < slice.length; j++) {
      const weight = j + 1;
      weightSum += weight;
      weightedTotal += slice[j] * weight;
    }
    return weightedTotal / weightSum;
  };

  for (let i = 0; i < values.length; i++) {
    const start = Math.max(0, i - w + 1);
    fitted.push(Number(calcWeighted(values.slice(start, i + 1)).toFixed(2)));
  }

  const recentAvg = calcWeighted(values.slice(-w));
  const slope = computeLinearSlope(values.slice(-Math.min(28, values.length)));

  return {
    fitted,
    forecastNext: (steps: number) =>
      Array.from({ length: steps }, (_, idx) =>
        Math.max(0, Number((recentAvg + slope * (idx + 1) * 0.35).toFixed(2)))
      ),
  };
}

/**
 * Holt's Double Exponential Smoothing (level + trend) for retail demand forecasting.
 */
export function computeExponentialSmoothing(
  values: number[],
  alpha: number = 0.3,
  beta: number = 0.12
): { fitted: number[]; forecastNext: (steps: number) => number[] } {
  if (values.length === 0) {
    return {
      fitted: [],
      forecastNext: (steps: number) => Array.from({ length: steps }, () => 0),
    };
  }

  let level = values[0];
  let trend = values.length > 1 ? values[1] - values[0] : 0;
  const fitted: number[] = [Number(level.toFixed(2))];

  for (let i = 1; i < values.length; i++) {
    const prevLevel = level;
    const val = values[i];
    level = alpha * val + (1 - alpha) * (level + trend);
    trend = beta * (level - prevLevel) + (1 - beta) * trend;
    fitted.push(Math.max(0, Number((prevLevel + trend).toFixed(2))));
  }

  // Dampen trend slightly so 30-day projections remain realistic
  const dampedTrend = Math.max(-level * 0.05, Math.min(level * 0.08, trend * 0.6));

  return {
    fitted,
    forecastNext: (steps: number) =>
      Array.from({ length: steps }, (_, idx) => {
        const dampedSteps = (1 - Math.pow(0.94, idx + 1)) / (1 - 0.94);
        return Math.max(0, Number((level + dampedTrend * dampedSteps).toFixed(2)));
      }),
  };
}

export function computeLinearSlope(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumXX = 0;

  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumXX += i * i;
  }

  const denom = n * sumXX - sumX * sumX;
  if (denom === 0) return 0;
  return (n * sumXY - sumX * sumY) / denom;
}

export function computeAccuracyMetrics(
  actuals: number[],
  fitted: number[]
): Omit<ForecastMetrics, "avgDailyDemand" | "trendSlope" | "trendDirection"> {
  const n = Math.min(actuals.length, fitted.length);
  if (n === 0) {
    return { mae: 0, rmse: 0, mape: 0, accuracyPercent: 85 };
  }

  let absErrSum = 0;
  let sqErrSum = 0;
  let pctErrSum = 0;
  let nonZeroCount = 0;

  for (let i = 0; i < n; i++) {
    const err = Math.abs(actuals[i] - fitted[i]);
    absErrSum += err;
    sqErrSum += err * err;
    if (actuals[i] > 0) {
      pctErrSum += Math.min(1, err / actuals[i]);
      nonZeroCount++;
    }
  }

  const mae = Number((absErrSum / n).toFixed(2));
  const rmse = Number(Math.sqrt(sqErrSum / n).toFixed(2));
  const mape =
    nonZeroCount > 0
      ? Number(((pctErrSum / nonZeroCount) * 100).toFixed(1))
      : 15.0;
  const accuracyPercent = Number(
    Math.max(45, Math.min(98.5, 100 - mape)).toFixed(1)
  );

  return { mae, rmse, mape, accuracyPercent };
}

export function computeWeekdaySeasonality(
  dailySeries: { date: string; quantity: number }[]
): SeasonalityPoint[] {
  const sums = new Array<number>(7).fill(0);
  const counts = new Array<number>(7).fill(0);

  for (const pt of dailySeries) {
    const day = new Date(`${pt.date}T00:00:00.000Z`).getUTCDay();
    sums[day] += pt.quantity;
    counts[day] += 1;
  }

  const avgs = sums.map((s, idx) => (counts[idx] > 0 ? s / counts[idx] : 0));
  const overallAvg =
    avgs.reduce((a, b) => a + b, 0) / (avgs.length || 1) || 1;

  return WEEKDAY_LABELS.map((label, idx) => ({
    label,
    avgUnits: Number(avgs[idx].toFixed(2)),
    index: Number((avgs[idx] / overallAvg).toFixed(2)),
  }));
}

export function computeMonthlyTrends(
  dailySeries: { date: string; quantity: number; revenue: number }[]
): { month: string; units: number; revenue: number }[] {
  const buckets = new Map<string, { units: number; revenue: number }>();
  for (const pt of dailySeries) {
    const monthKey = pt.date.slice(0, 7); // YYYY-MM
    const curr = buckets.get(monthKey) ?? { units: 0, revenue: 0 };
    curr.units += pt.quantity;
    curr.revenue += pt.revenue;
    buckets.set(monthKey, curr);
  }
  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, val]) => ({
      month,
      units: Math.round(val.units),
      revenue: Number(val.revenue.toFixed(2)),
    }));
}

export function generateProductForecast(params: {
  productId: string;
  productName: string;
  sku: string;
  currentStock: number;
  sales: DailySaleInput[];
  algorithm?: ForecastAlgorithm;
  historyDays?: number;
  endDate?: Date;
}): ProductForecastResult {
  const {
    productId,
    productName,
    sku,
    currentStock,
    sales,
    algorithm = "ensemble",
    historyDays = 60,
    endDate = new Date(),
  } = params;

  const daily = buildContinuousDailySeries(sales, historyDays, endDate);
  const values = daily.map((d) => d.quantity);

  const sma = computeSimpleMovingAverage(values, 7);
  const wma = computeWeightedMovingAverage(values, 14);
  const exp = computeExponentialSmoothing(values, 0.32, 0.12);

  let fitted: number[];
  let forecast30Raw: number[];

  if (algorithm === "simple_moving_average") {
    fitted = sma.fitted;
    forecast30Raw = sma.forecastNext(30);
  } else if (algorithm === "weighted_moving_average") {
    fitted = wma.fitted;
    forecast30Raw = wma.forecastNext(30);
  } else if (algorithm === "exponential_smoothing") {
    fitted = exp.fitted;
    forecast30Raw = exp.forecastNext(30);
  } else {
    // Ensemble combines Exponential Smoothing (50%), WMA (30%), SMA (20%)
    const expFuture = exp.forecastNext(30);
    const wmaFuture = wma.forecastNext(30);
    const smaFuture = sma.forecastNext(30);
    fitted = values.map((_, i) =>
      Number(
        (
          exp.fitted[i] * 0.5 +
          wma.fitted[i] * 0.3 +
          sma.fitted[i] * 0.2
        ).toFixed(2)
      )
    );
    forecast30Raw = Array.from({ length: 30 }, (_, i) =>
      Number(
        (
          expFuture[i] * 0.5 +
          wmaFuture[i] * 0.3 +
          smaFuture[i] * 0.2
        ).toFixed(2)
      )
    );
  }

  const weekdaySeasonality = computeWeekdaySeasonality(daily);
  const lastDate = new Date(`${daily[daily.length - 1].date}T00:00:00.000Z`);

  // Apply gentle weekday seasonality multipliers to the forecast horizon
  const adjustedFuture = forecast30Raw.map((baseVal, idx) => {
    const fDate = new Date(lastDate);
    fDate.setUTCDate(lastDate.getUTCDate() + idx + 1);
    const weekday = fDate.getUTCDay();
    const mult = weekdaySeasonality[weekday]?.index ?? 1;
    // Clamp multiplier to avoid extreme swings on sparse items
    const clampedMult = Math.max(0.75, Math.min(1.3, mult));
    return {
      date: fDate.toISOString().slice(0, 10),
      predicted: Number((baseVal * clampedMult).toFixed(2)),
    };
  });

  const acc = computeAccuracyMetrics(values, fitted);
  const recent14 = values.slice(-14);
  const avgDailyDemand = Number(
    (
      (recent14.reduce((a, b) => a + b, 0) / (recent14.length || 1)) * 0.6 +
      (values.reduce((a, b) => a + b, 0) / (values.length || 1)) * 0.4
    ).toFixed(2)
  );

  const slope = computeLinearSlope(values.slice(-30));
  const trendDirection: ForecastMetrics["trendDirection"] =
    slope > 0.06 ? "Rising" : slope < -0.06 ? "Declining" : "Stable";

  const next7DaysDemand = Math.max(
    0,
    Math.round(adjustedFuture.slice(0, 7).reduce((s, p) => s + p.predicted, 0))
  );
  const next30DaysDemand = Math.max(
    0,
    Math.round(adjustedFuture.reduce((s, p) => s + p.predicted, 0))
  );

  const historyPoints: ForecastPoint[] = daily.slice(-30).map((d, idx) => {
    const offset = daily.length - Math.min(30, daily.length) + idx;
    return {
      date: d.date,
      actual: d.quantity,
      predicted: fitted[offset] ?? d.quantity,
      isForecast: false,
    };
  });

  const margin = Math.max(1, acc.rmse);
  const futurePoints: ForecastPoint[] = adjustedFuture.map((pt, idx) => {
    const spread = margin * (0.8 + idx * 0.03);
    return {
      date: pt.date,
      actual: null,
      predicted: pt.predicted,
      lowerBound: Math.max(0, Number((pt.predicted - spread).toFixed(2))),
      upperBound: Number((pt.predicted + spread).toFixed(2)),
      isForecast: true,
    };
  });

  return {
    productId,
    productName,
    sku,
    currentStock,
    algorithm,
    next7DaysDemand,
    next30DaysDemand,
    historicalDaysAnalyzed: historyDays,
    series: [...historyPoints, ...futurePoints],
    metrics: {
      ...acc,
      avgDailyDemand,
      trendSlope: Number(slope.toFixed(3)),
      trendDirection,
    },
    weekdaySeasonality,
    monthlyTrends: computeMonthlyTrends(
      buildContinuousDailySeries(sales, 90, endDate)
    ),
    disclaimer: FORECAST_DISCLAIMER,
  };
}
