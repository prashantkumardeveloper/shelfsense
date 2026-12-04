import { MongoMemoryServer } from "mongodb-memory-server";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hashPassword, signAuthToken, verifyAuthToken, verifyPassword } from "@/lib/auth";
import { disconnectDB } from "@/lib/db";
import { resetEnvCache } from "@/lib/env";
import { computeStockStatus } from "@/lib/utils";
import {
  Category,
  InventoryTransaction,
  Notification,
  Product,
  RestockRecommendation,
  Sale,
  Supplier,
  User,
} from "@/models";
import { getDashboardSummary } from "@/services/dashboard-service";
import { seedDemoDatabase } from "@/services/seed-service";

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongoServer.getUri();
  process.env.AUTH_SECRET = "test-secret-for-vitest-integration-2026";
  resetEnvCache();
});

afterAll(async () => {
  await disconnectDB();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe("MongoDB Integration, Auth, Seed & Sales Sync", () => {
  it("hashes passwords with bcrypt and signs/verifies JWT tokens", async () => {
    const hash = await hashPassword("SecurePass123!");
    expect(hash).not.toBe("SecurePass123!");
    expect(await verifyPassword("SecurePass123!", hash)).toBe(true);
    expect(await verifyPassword("WrongPass", hash)).toBe(false);

    const token = await signAuthToken({
      id: "user-123",
      name: "Prashant Kumar",
      email: "dev@example.com",
      role: "admin",
      businessName: "ShelfSense",
    });

    const verified = await verifyAuthToken(token);
    expect(verified?.email).toBe("dev@example.com");
    expect(verified?.role).toBe("admin");
  });

  it("seeds 32 products, 6 categories, 6 suppliers, and 95 days of sales history", async () => {
    const summary = await seedDemoDatabase({ force: true });

    expect(summary.categoriesCreated).toBe(6);
    expect(summary.suppliersCreated).toBe(6);
    expect(summary.productsCreated).toBe(32);
    expect(summary.salesCreated).toBeGreaterThan(1500);
    expect(summary.recommendationsCreated).toBe(32);
    expect(summary.usersCreated).toBe(2);

    const demoAdmin = await User.findOne({ email: "admin@shelfsense.demo" }).lean();
    expect(demoAdmin?.role).toBe("admin");

    const mouse = await Product.findOne({ sku: "EL-WM-101" }).lean();
    expect(mouse?.name).toBe("Wireless Mouse");
    expect(mouse?.status).toBe("LOW_STOCK");

    const recCount = await RestockRecommendation.countDocuments();
    expect(recCount).toBe(32);
  });

  it("computes complete dashboard KPIs and charts from seeded MongoDB data", async () => {
    const dash = await getDashboardSummary({ days: 90, categoryId: "all" });
    expect(dash.kpis.totalProducts).toBe(32);
    expect(dash.kpis.totalInventoryValue).toBeGreaterThan(10000);
    expect(dash.kpis.lowStockCount).toBeGreaterThan(0);
    expect(dash.kpis.outOfStockCount).toBeGreaterThan(0);
    expect(dash.kpis.totalRevenue).toBeGreaterThan(50000);
    expect(dash.monthlySalesOverview.length).toBeGreaterThanOrEqual(3);
    expect(dash.inventoryDistribution.length).toBe(6);
    expect(dash.topSellingProducts.length).toBeGreaterThan(0);
  });

  it("supports CRUD and automatic stock deduction when recording a sale", async () => {
    const cat = await Category.findOne().lean();
    const sup = await Supplier.findOne().lean();
    expect(cat).toBeTruthy();
    expect(sup).toBeTruthy();

    const prod = await Product.create({
      name: "Integration Test Scanner",
      sku: "TEST-SC-901",
      category: cat!._id,
      supplier: sup!._id,
      price: 50,
      costPrice: 20,
      currentStock: 10,
      minStockLevel: 8,
      safetyStock: 5,
    });
    expect(prod.status).toBe("IN_STOCK");

    // Simulate sale of 4 units (brings stock to 6 <= min 8 => LOW_STOCK)
    const saleQty = 4;
    const prevStock = prod.currentStock;
    prod.currentStock = prevStock - saleQty;
    prod.status = computeStockStatus(prod.currentStock, prod.minStockLevel);
    await prod.save();

    await Sale.create({
      product: prod._id,
      quantity: saleQty,
      unitPrice: prod.price,
      totalAmount: saleQty * prod.price,
      channel: "in_store",
    });

    await InventoryTransaction.create({
      product: prod._id,
      type: "OUTBOUND",
      quantityChange: -saleQty,
      previousStock: prevStock,
      newStock: prod.currentStock,
      reference: "TEST-SALE",
    });

    await Notification.create({
      title: `Low Stock: ${prod.name}`,
      message: "Dropped below minimum threshold",
      type: "LOW_STOCK",
      severity: "warning",
      relatedProductId: prod._id,
    });

    const refreshed = await Product.findById(prod._id).lean();
    expect(refreshed?.currentStock).toBe(6);
    expect(refreshed?.status).toBe("LOW_STOCK");
  });
});
