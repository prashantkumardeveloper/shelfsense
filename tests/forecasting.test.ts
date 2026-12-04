import { describe, expect, it } from "vitest";
import {
  buildContinuousDailySeries,
  computeAccuracyMetrics,
  computeExponentialSmoothing,
  computeSimpleMovingAverage,
  computeWeightedMovingAverage,
  FORECAST_DISCLAIMER,
  generateProductForecast,
} from "@/services/forecasting";

describe("Demand Forecasting Engine", () => {
  it("computes Simple Moving Average accurately", () => {
    const { fitted, forecastNext } = computeSimpleMovingAverage(
      [10, 12, 14, 16, 18, 20, 22],
      3
    );
    expect(fitted[fitted.length - 1]).toBe(20);
    const future = forecastNext(5);
    expect(future).toHaveLength(5);
    expect(future[0]).toBe(20);
  });

  it("computes Weighted Moving Average prioritizing recent sales", () => {
    const { forecastNext } = computeWeightedMovingAverage([2, 2, 2, 10], 4);
    const future = forecastNext(3);
    expect(future[0]).toBeGreaterThan(5);
  });

  it("computes Double Exponential Smoothing with non-negative forecasts", () => {
    const { fitted, forecastNext } = computeExponentialSmoothing(
      [5, 6, 7, 8, 9, 10, 11],
      0.3,
      0.1
    );
    expect(fitted).toHaveLength(7);
    const next7 = forecastNext(7);
    expect(next7).toHaveLength(7);
    expect(next7.every((v) => v >= 0)).toBe(true);
    expect(next7[0]).toBeGreaterThan(9);
  });

  it("computes MAE, RMSE, MAPE and bounded accuracy percentage", () => {
    const metrics = computeAccuracyMetrics([10, 12, 14], [9, 13, 14]);
    expect(metrics.mae).toBeCloseTo(0.67, 1);
    expect(metrics.rmse).toBeGreaterThan(0);
    expect(metrics.accuracyPercent).toBeGreaterThan(80);
    expect(metrics.accuracyPercent).toBeLessThanOrEqual(98.5);
  });

  it("generates complete 7-day and 30-day product forecast with disclaimer", () => {
    const base = new Date("2026-12-01T12:00:00Z");
    const sales = Array.from({ length: 45 }, (_, idx) => {
      const d = new Date(base);
      d.setUTCDate(base.getUTCDate() - (44 - idx));
      return { date: d, quantity: 5, revenue: 175 };
    });

    const result = generateProductForecast({
      productId: "prod-1",
      productName: "Wireless Mouse",
      sku: "EL-WM-101",
      currentStock: 12,
      sales,
      algorithm: "ensemble",
      historyDays: 45,
      endDate: base,
    });

    expect(result.next7DaysDemand).toBeGreaterThanOrEqual(30);
    expect(result.next7DaysDemand).toBeLessThanOrEqual(42);
    expect(result.next30DaysDemand).toBeGreaterThanOrEqual(130);
    expect(result.series).toHaveLength(60); // 30 history + 30 forecast
    expect(result.weekdaySeasonality).toHaveLength(7);
    expect(result.disclaimer).toBe(FORECAST_DISCLAIMER);
  });

  it("fills missing days in continuous daily series", () => {
    const end = new Date("2026-12-10T00:00:00Z");
    const series = buildContinuousDailySeries(
      [{ date: "2026-12-10", quantity: 4 }],
      7,
      end
    );
    expect(series).toHaveLength(7);
    expect(series[0].quantity).toBe(0);
    expect(series[6].quantity).toBe(4);
  });
});
