import { MongoMemoryServer } from "mongodb-memory-server";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { disconnectDB } from "@/lib/db";
import { resetEnvCache } from "@/lib/env";
import { seedDemoDatabase } from "@/services/seed-service";

const cookieJar = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = cookieJar.get(name);
      return value ? { name, value } : undefined;
    },
    set: (name: string, value: string) => {
      cookieJar.set(name, value);
    },
  }),
}));

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongoServer.getUri();
  process.env.AUTH_SECRET = "api-route-test-secret-for-vitest-2026";
  resetEnvCache();
  await seedDemoDatabase({ force: true });
});

afterAll(async () => {
  await disconnectDB();
  if (mongoServer) await mongoServer.stop();
});

describe("API Route Handlers Integration", () => {
  it("rejects unauthenticated requests to protected endpoints", async () => {
    cookieJar.clear();
    const { GET } = await import("@/app/api/products/route");
    const req = new NextRequest("http://localhost:3000/api/products");
    const res = await GET(req);
    expect(res.status).toBe(401);
  });

  it("authenticates demo admin and returns seeded products, forecasting, restock, and CSV report", async () => {
    const { POST: loginPost } = await import("@/app/api/auth/login/route");
    const loginReq = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: "admin@shelfsense.demo",
        password: "Demo@1234",
      }),
      headers: { "Content-Type": "application/json" },
    });

    const loginRes = await loginPost(loginReq);
    expect(loginRes.status).toBe(200);

    const setCookie = loginRes.cookies.get("shelfsense_token");
    expect(setCookie?.value).toBeTruthy();
    cookieJar.set("shelfsense_token", setCookie!.value);

    // Fetch products
    const { GET: getProducts } = await import("@/app/api/products/route");
    const prodRes = await getProducts(
      new NextRequest("http://localhost:3000/api/products?search=Wireless")
    );
    expect(prodRes.status).toBe(200);
    const prodJson = await prodRes.json();
    expect(prodJson.products.length).toBeGreaterThanOrEqual(1);
    const mouse = prodJson.products.find(
      (p: { sku: string }) => p.sku === "EL-WM-101"
    );
    expect(mouse).toBeTruthy();

    // Record a sale of 2 units on Wireless Mouse and verify stock drops from 12 to 10
    const { POST: postSale } = await import("@/app/api/sales/route");
    const saleRes = await postSale(
      new NextRequest("http://localhost:3000/api/sales", {
        method: "POST",
        body: JSON.stringify({
          product: mouse._id,
          quantity: 2,
          channel: "online",
          customerName: "QA Integration Customer",
        }),
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(saleRes.status).toBe(201);
    const saleJson = await saleRes.json();
    expect(saleJson.updatedStock).toBe(10);

    // Reject sale exceeding available stock
    const badSaleRes = await postSale(
      new NextRequest("http://localhost:3000/api/sales", {
        method: "POST",
        body: JSON.stringify({
          product: mouse._id,
          quantity: 9999,
          channel: "in_store",
        }),
        headers: { "Content-Type": "application/json" },
      })
    );
    expect(badSaleRes.status).toBe(400);

    // Forecasting API
    const { GET: getForecast } = await import("@/app/api/forecasting/route");
    const fcRes = await getForecast(
      new NextRequest(
        `http://localhost:3000/api/forecasting?productId=${mouse._id}&algorithm=exponential_smoothing`
      )
    );
    expect(fcRes.status).toBe(200);
    const fcJson = await fcRes.json();
    expect(fcJson.selectedForecast.next7DaysDemand).toBeGreaterThan(0);

    // Restock API
    const { GET: getRestock } = await import("@/app/api/restock/route");
    const restockRes = await getRestock(
      new NextRequest("http://localhost:3000/api/restock?priority=Critical")
    );
    expect(restockRes.status).toBe(200);
    const restockJson = await restockRes.json();
    expect(restockJson.recommendations.length).toBeGreaterThan(0);

    // CSV Report API
    const { GET: getReport } = await import("@/app/api/reports/route");
    const csvRes = await getReport(
      new NextRequest("http://localhost:3000/api/reports?type=inventory&format=csv")
    );
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers.get("content-type")).toContain("text/csv");
    const csvBody = await csvRes.text();
    expect(csvBody).toContain("EL-WM-101");
  });
});
