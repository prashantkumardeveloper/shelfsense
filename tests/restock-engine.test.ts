import { describe, expect, it } from "vitest";
import { calculateRestockMetrics } from "@/services/restock-engine";

describe("Restock Recommendation Engine", () => {
  it("computes the exact Wireless Mouse restock example (12 stock, 35 7d demand, 10 safety -> 33 units)", () => {
    const rec = calculateRestockMetrics({
      productName: "Wireless Mouse",
      currentStock: 12,
      minStockLevel: 20,
      safetyStock: 10,
      predicted7DayDemand: 35,
      predicted30DayDemand: 150,
      avgDailyDemand: 5,
      supplierLeadTimeDays: 4,
      costPrice: 16.5,
      confidenceScore: 91,
      algorithmUsed: "ensemble",
    });

    expect(rec.recommendedRestockQty).toBe(33);
    expect(rec.reorderPoint).toBe(30); // 5 * 4 + 10
    expect(rec.priority).toBe("Critical"); // 12 / 5 = 2.4 days <= 4 day lead time
    expect(rec.isEstimate).toBe(true);
    expect(rec.explanation).toContain("Wireless Mouse");
    expect(rec.explanation).toContain("33 units");
  });

  it("marks out-of-stock SKUs as Critical priority", () => {
    const rec = calculateRestockMetrics({
      productName: "USB-C Hub",
      currentStock: 0,
      minStockLevel: 15,
      safetyStock: 10,
      predicted7DayDemand: 21,
      predicted30DayDemand: 90,
      avgDailyDemand: 3,
      supplierLeadTimeDays: 5,
      costPrice: 22,
      confidenceScore: 88,
      algorithmUsed: "exponential_smoothing",
    });

    expect(rec.priority).toBe("Critical");
    expect(rec.recommendedRestockQty).toBe(31);
  });

  it("marks well-stocked SKUs as Low priority with 0 recommended order", () => {
    const rec = calculateRestockMetrics({
      productName: "Cable Organizer",
      currentStock: 150,
      minStockLevel: 20,
      safetyStock: 15,
      predicted7DayDemand: 14,
      predicted30DayDemand: 60,
      avgDailyDemand: 2,
      supplierLeadTimeDays: 4,
      costPrice: 6,
      confidenceScore: 90,
      algorithmUsed: "ensemble",
    });

    expect(rec.priority).toBe("Low");
    expect(rec.recommendedRestockQty).toBe(0);
    expect(rec.estimatedCost).toBe(0);
  });
});
