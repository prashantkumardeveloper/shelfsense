import { describe, expect, it } from "vitest";
import { computeStockStatus, escapeRegex, generateCsv } from "@/lib/utils";
import {
  productSchema,
  saleSchema,
  signupSchema,
  supplierSchema,
} from "@/lib/validators";

describe("Validators & Utilities", () => {
  it("computes stock status thresholds properly", () => {
    expect(computeStockStatus(0, 10)).toBe("OUT_OF_STOCK");
    expect(computeStockStatus(10, 10)).toBe("LOW_STOCK");
    expect(computeStockStatus(5, 10)).toBe("LOW_STOCK");
    expect(computeStockStatus(25, 10)).toBe("IN_STOCK");
  });

  it("escapes regex special characters cleanly", () => {
    expect(escapeRegex("USB-C (Pro)+")).toBe("USB-C \\(Pro\\)\\+");
  });

  it("formats CSV rows with proper quoting", () => {
    const csv = generateCsv(
      ["Product", "Notes"],
      [["Mouse, Wireless", 'Say "Hi"']]
    );
    expect(csv).toBe('Product,Notes\r\n"Mouse, Wireless","Say ""Hi"""');
  });

  it("validates product creation schema and uppercases SKU", () => {
    const parsed = productSchema.parse({
      name: "Test Keyboard",
      sku: "el-kb-99",
      category: "cat1",
      supplier: "sup1",
      price: "99.5",
      costPrice: "45",
      currentStock: "20",
      minStockLevel: "10",
      safetyStock: "8",
    });
    expect(parsed.sku).toBe("EL-KB-99");
    expect(parsed.price).toBe(99.5);
  });

  it("rejects negative stock and short passwords", () => {
    expect(() =>
      productSchema.parse({
        name: "Bad Item",
        sku: "BAD-1",
        category: "cat1",
        supplier: "sup1",
        price: 10,
        costPrice: 5,
        currentStock: -1,
        minStockLevel: 5,
        safetyStock: 5,
      })
    ).toThrow();

    expect(() =>
      signupSchema.parse({
        name: "Test",
        email: "test@example.com",
        password: "123",
      })
    ).toThrow();

    expect(() =>
      saleSchema.parse({ product: "p1", quantity: 0 })
    ).toThrow();

    expect(() =>
      supplierSchema.parse({
        name: "Vendor",
        contactName: "Jane",
        email: "bad-email",
        phone: "123456",
        leadTimeDays: 5,
      })
    ).toThrow();
  });
});
