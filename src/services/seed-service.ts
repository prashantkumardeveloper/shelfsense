import { connectDB } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { computeStockStatus, slugify } from "@/lib/utils";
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
import { defaultRestockAdvisor } from "./restock-engine";

// Deterministic PRNG (Mulberry32) so seeded demo analytics stay reproducible
function createSeededRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DEMO_CATEGORIES = [
  {
    name: "Electronics & Peripherals",
    description: "Computer accessories, audio gear, chargers, and desk tech.",
    color: "#2563eb",
  },
  {
    name: "Office & Deskware",
    description: "Ergonomic stands, organizers, stationery, and workspace tools.",
    color: "#0ea5e9",
  },
  {
    name: "Home & Kitchen",
    description: "Coffee brewers, insulated drinkware, and kitchen essentials.",
    color: "#10b981",
  },
  {
    name: "Fitness & Wellness",
    description: "Hydration gear, recovery tools, mats, and activewear basics.",
    color: "#f59e0b",
  },
  {
    name: "Apparel & Accessories",
    description: "Backpacks, travel pouches, caps, and everyday carry.",
    color: "#8b5cf6",
  },
  {
    name: "Smart Lighting & Living",
    description: "LED desk lamps, smart bulbs, and ambient home fixtures.",
    color: "#ec4899",
  },
];

const DEMO_SUPPLIERS = [
  {
    name: "ApexTech Components Ltd.",
    contactName: "Rohan Mehta",
    email: "orders@apextech-demo.example",
    phone: "+1 (415) 890-2210",
    address: "420 Innovation Way, San Jose, CA",
    leadTimeDays: 4,
    rating: 4.8,
    notes: "Primary electronics & peripheral wholesaler. Express 4-day fulfillment.",
  },
  {
    name: "NordicCraft Home Goods",
    contactName: "Clara Lindqvist",
    email: "supply@nordiccraft-demo.example",
    phone: "+1 (206) 714-8890",
    address: "118 Harbor Blvd, Seattle, WA",
    leadTimeDays: 6,
    rating: 4.7,
    notes: "Kitchenware and insulated vessels supplier.",
  },
  {
    name: "ErgoWork Industrial",
    contactName: "Marcus Vance",
    email: "b2b@ergowork-demo.example",
    phone: "+1 (312) 402-6618",
    address: "890 Fulton Market, Chicago, IL",
    leadTimeDays: 5,
    rating: 4.6,
    notes: "Desk accessories, monitor risers, and office organization.",
  },
  {
    name: "PulseFit Gear Supply",
    contactName: "Elena Torres",
    email: "fulfillment@pulsefit-demo.example",
    phone: "+1 (512) 633-4902",
    address: "215 Congress Ave, Austin, TX",
    leadTimeDays: 7,
    rating: 4.5,
    notes: "Fitness mats, resistance gear, and wellness accessories.",
  },
  {
    name: "UrbanCarry Textiles",
    contactName: "David Chen",
    email: "wholesale@urbancarry-demo.example",
    phone: "+1 (646) 519-3307",
    address: "55 Mercer St, New York, NY",
    leadTimeDays: 10,
    rating: 4.4,
    notes: "Commuter backpacks, sleeves, and lifestyle carry items.",
  },
  {
    name: "Lumina Smart Systems",
    contactName: "Priya Nair",
    email: "partners@luminasmart-demo.example",
    phone: "+1 (617) 338-7410",
    address: "74 Seaport Lane, Boston, MA",
    leadTimeDays: 8,
    rating: 4.9,
    notes: "Smart ambient lighting and energy-efficient LED products.",
  },
];

interface SeedProductSpec {
  name: string;
  sku: string;
  categoryIndex: number;
  supplierIndex: number;
  price: number;
  costPrice: number;
  currentStock: number;
  minStockLevel: number;
  safetyStock: number;
  dailyMean: number;
  trendFactor: number; // + rising, - declining, 0 flat
  seasonalAmp: number;
  description: string;
}

const DEMO_PRODUCTS: SeedProductSpec[] = [
  {
    name: "Wireless Mouse",
    sku: "EL-WM-101",
    categoryIndex: 0,
    supplierIndex: 0,
    price: 34.99,
    costPrice: 16.5,
    currentStock: 12,
    minStockLevel: 20,
    safetyStock: 10,
    dailyMean: 5.0,
    trendFactor: 0.05,
    seasonalAmp: 0.15,
    description: "Ergonomic 2.4GHz + Bluetooth silent wireless mouse with USB-C fast charging.",
  },
  {
    name: "Mechanical Keyboard 75%",
    sku: "EL-MK-102",
    categoryIndex: 0,
    supplierIndex: 0,
    price: 119.0,
    costPrice: 62.0,
    currentStock: 44,
    minStockLevel: 15,
    safetyStock: 10,
    dailyMean: 2.3,
    trendFactor: 0.25,
    seasonalAmp: 0.2,
    description: "Hot-swappable compact mechanical keyboard with tactile brown switches.",
  },
  {
    name: "USB-C 8-in-1 Hub",
    sku: "EL-HB-103",
    categoryIndex: 0,
    supplierIndex: 0,
    price: 49.99,
    costPrice: 22.0,
    currentStock: 0,
    minStockLevel: 18,
    safetyStock: 12,
    dailyMean: 3.4,
    trendFactor: 0.15,
    seasonalAmp: 0.12,
    description: "Aluminum USB-C multiport adapter with 4K HDMI, PD 100W, and SD reader.",
  },
  {
    name: "Noise-Cancelling Earbuds",
    sku: "EL-EB-104",
    categoryIndex: 0,
    supplierIndex: 0,
    price: 89.0,
    costPrice: 44.0,
    currentStock: 14,
    minStockLevel: 18,
    safetyStock: 12,
    dailyMean: 2.8,
    trendFactor: 0.2,
    seasonalAmp: 0.25,
    description: "Active noise-cancelling true wireless earbuds with 30h battery case.",
  },
  {
    name: "65W GaN Fast Charger",
    sku: "EL-CG-105",
    categoryIndex: 0,
    supplierIndex: 0,
    price: 39.5,
    costPrice: 17.0,
    currentStock: 72,
    minStockLevel: 20,
    safetyStock: 12,
    dailyMean: 3.1,
    trendFactor: 0.1,
    seasonalAmp: 0.1,
    description: "Dual USB-C + USB-A compact GaN wall charger for laptops and phones.",
  },
  {
    name: "4K Webcam Pro",
    sku: "EL-WC-106",
    categoryIndex: 0,
    supplierIndex: 0,
    price: 94.0,
    costPrice: 47.0,
    currentStock: 8,
    minStockLevel: 12,
    safetyStock: 8,
    dailyMean: 1.6,
    trendFactor: -0.08,
    seasonalAmp: 0.15,
    description: "Ultra-HD autofocus streaming webcam with dual stereo microphones.",
  },
  {
    name: "Aluminum Laptop Riser",
    sku: "OF-LR-201",
    categoryIndex: 1,
    supplierIndex: 2,
    price: 45.0,
    costPrice: 19.5,
    currentStock: 58,
    minStockLevel: 16,
    safetyStock: 10,
    dailyMean: 2.1,
    trendFactor: 0.12,
    seasonalAmp: 0.14,
    description: "Ventilated anodized aluminum laptop stand supporting up to 17-inch devices.",
  },
  {
    name: "Wool Felt Desk Mat",
    sku: "OF-DM-202",
    categoryIndex: 1,
    supplierIndex: 2,
    price: 29.0,
    costPrice: 11.0,
    currentStock: 9,
    minStockLevel: 15,
    safetyStock: 10,
    dailyMean: 2.6,
    trendFactor: 0.18,
    seasonalAmp: 0.16,
    description: "Extended merino wool-blend desk pad for keyboard and mouse protection.",
  },
  {
    name: "Dual Monitor Arm",
    sku: "OF-MA-203",
    categoryIndex: 1,
    supplierIndex: 2,
    price: 129.0,
    costPrice: 64.0,
    currentStock: 21,
    minStockLevel: 10,
    safetyStock: 6,
    dailyMean: 1.1,
    trendFactor: 0.08,
    seasonalAmp: 0.1,
    description: "Gas-spring articulated VESA dual monitor desk mount.",
  },
  {
    name: "Magnetic Cable Organizer Set",
    sku: "OF-CO-204",
    categoryIndex: 1,
    supplierIndex: 2,
    price: 18.99,
    costPrice: 6.25,
    currentStock: 135,
    minStockLevel: 25,
    safetyStock: 15,
    dailyMean: 2.9,
    trendFactor: 0.05,
    seasonalAmp: 0.12,
    description: "Weighted silicone desktop cable anchors (pack of 6).",
  },
  {
    name: "Bamboo Drawer Caddy",
    sku: "OF-BC-205",
    categoryIndex: 1,
    supplierIndex: 2,
    price: 32.0,
    costPrice: 13.5,
    currentStock: 0,
    minStockLevel: 12,
    safetyStock: 8,
    dailyMean: 1.8,
    trendFactor: 0.14,
    seasonalAmp: 0.18,
    description: "Modular sustainable bamboo tray for pens, sticky notes, and accessories.",
  },
  {
    name: "Pour-Over Glass Carafe",
    sku: "HK-PC-301",
    categoryIndex: 2,
    supplierIndex: 1,
    price: 38.0,
    costPrice: 16.0,
    currentStock: 34,
    minStockLevel: 15,
    safetyStock: 9,
    dailyMean: 2.2,
    trendFactor: 0.22,
    seasonalAmp: 0.28,
    description: "Borosilicate 600ml pour-over coffee maker with reusable steel filter.",
  },
  {
    name: "Insulated Steel Tumbler 20oz",
    sku: "HK-ST-302",
    categoryIndex: 2,
    supplierIndex: 1,
    price: 26.5,
    costPrice: 9.8,
    currentStock: 11,
    minStockLevel: 22,
    safetyStock: 14,
    dailyMean: 4.2,
    trendFactor: 0.2,
    seasonalAmp: 0.25,
    description: "Double-wall vacuum insulated stainless steel travel mug.",
  },
  {
    name: "Digital Kitchen Scale",
    sku: "HK-KS-303",
    categoryIndex: 2,
    supplierIndex: 1,
    price: 24.99,
    costPrice: 9.5,
    currentStock: 66,
    minStockLevel: 15,
    safetyStock: 10,
    dailyMean: 1.9,
    trendFactor: 0.04,
    seasonalAmp: 0.15,
    description: "Precision 0.1g waterproof stainless steel culinary scale.",
  },
  {
    name: "Ceramic Matcha Whisk Set",
    sku: "HK-MW-304",
    categoryIndex: 2,
    supplierIndex: 1,
    price: 42.0,
    costPrice: 18.0,
    currentStock: 29,
    minStockLevel: 10,
    safetyStock: 6,
    dailyMean: 1.4,
    trendFactor: 0.3,
    seasonalAmp: 0.2,
    description: "Hand-glazed matcha bowl, bamboo whisk, and ceramic whisk holder.",
  },
  {
    name: "Silicone Baking Mat Duo",
    sku: "HK-BM-305",
    categoryIndex: 2,
    supplierIndex: 1,
    price: 21.0,
    costPrice: 7.4,
    currentStock: 95,
    minStockLevel: 18,
    safetyStock: 10,
    dailyMean: 1.5,
    trendFactor: -0.06,
    seasonalAmp: 0.3,
    description: "Non-stick food-grade silicone baking sheets for standard half-sheet pans.",
  },
  {
    name: "Electric Gooseneck Kettle",
    sku: "HK-GK-306",
    categoryIndex: 2,
    supplierIndex: 1,
    price: 78.0,
    costPrice: 36.0,
    currentStock: 7,
    minStockLevel: 12,
    safetyStock: 8,
    dailyMean: 1.7,
    trendFactor: 0.16,
    seasonalAmp: 0.22,
    description: "Variable-temperature 0.9L stainless kettle with precision spout.",
  },
  {
    name: "Cork Non-Slip Yoga Mat",
    sku: "FW-YM-401",
    categoryIndex: 3,
    supplierIndex: 3,
    price: 68.0,
    costPrice: 29.0,
    currentStock: 41,
    minStockLevel: 14,
    safetyStock: 8,
    dailyMean: 2.0,
    trendFactor: 0.18,
    seasonalAmp: 0.24,
    description: "Natural tree rubber and antimicrobial Portuguese cork 5mm mat.",
  },
  {
    name: "Fabric Resistance Band Pack",
    sku: "FW-RB-402",
    categoryIndex: 3,
    supplierIndex: 3,
    price: 27.5,
    costPrice: 9.2,
    currentStock: 10,
    minStockLevel: 20,
    safetyStock: 12,
    dailyMean: 3.3,
    trendFactor: 0.14,
    seasonalAmp: 0.22,
    description: "Three-level non-rolling cotton-latex glute and mobility bands.",
  },
  {
    name: "Percussion Massage Mini Gun",
    sku: "FW-MG-403",
    categoryIndex: 3,
    supplierIndex: 3,
    price: 99.0,
    costPrice: 46.0,
    currentStock: 0,
    minStockLevel: 10,
    safetyStock: 7,
    dailyMean: 1.5,
    trendFactor: 0.24,
    seasonalAmp: 0.2,
    description: "Quiet brushless pocket deep-tissue massager with 4 attachment heads.",
  },
  {
    name: "Tritan Hydration Flask 1L",
    sku: "FW-HF-404",
    categoryIndex: 3,
    supplierIndex: 3,
    price: 22.0,
    costPrice: 7.5,
    currentStock: 84,
    minStockLevel: 20,
    safetyStock: 12,
    dailyMean: 2.7,
    trendFactor: 0.05,
    seasonalAmp: 0.18,
    description: "BPA-free leakproof sports water bottle with time-marker scale.",
  },
  {
    name: "High-Density Foam Roller",
    sku: "FW-FR-405",
    categoryIndex: 3,
    supplierIndex: 3,
    price: 31.0,
    costPrice: 12.0,
    currentStock: 36,
    minStockLevel: 12,
    safetyStock: 8,
    dailyMean: 1.2,
    trendFactor: -0.05,
    seasonalAmp: 0.12,
    description: "18-inch textured EVA muscle recovery roller.",
  },
  {
    name: "Weatherproof Commuter Backpack",
    sku: "AA-CB-501",
    categoryIndex: 4,
    supplierIndex: 4,
    price: 112.0,
    costPrice: 51.0,
    currentStock: 13,
    minStockLevel: 15,
    safetyStock: 10,
    dailyMean: 2.2,
    trendFactor: 0.2,
    seasonalAmp: 0.26,
    description: "22L water-resistant ballistic nylon laptop backpack with luggage pass-through.",
  },
  {
    name: "Tech Travel Organizer Pouch",
    sku: "AA-TO-502",
    categoryIndex: 4,
    supplierIndex: 4,
    price: 34.0,
    costPrice: 13.0,
    currentStock: 52,
    minStockLevel: 16,
    safetyStock: 10,
    dailyMean: 2.1,
    trendFactor: 0.1,
    seasonalAmp: 0.18,
    description: "Accordion zippered pouch for cables, SSDs, power bank, and adapters.",
  },
  {
    name: "Organic Cotton Cap",
    sku: "AA-CC-503",
    categoryIndex: 4,
    supplierIndex: 4,
    price: 24.0,
    costPrice: 8.5,
    currentStock: 110,
    minStockLevel: 20,
    safetyStock: 10,
    dailyMean: 1.3,
    trendFactor: -0.1,
    seasonalAmp: 0.25,
    description: "Garment-washed 6-panel minimalist dad cap.",
  },
  {
    name: "RFID Slim Leather Cardholder",
    sku: "AA-LC-504",
    categoryIndex: 4,
    supplierIndex: 4,
    price: 44.0,
    costPrice: 17.5,
    currentStock: 19,
    minStockLevel: 15,
    safetyStock: 9,
    dailyMean: 1.8,
    trendFactor: 0.08,
    seasonalAmp: 0.22,
    description: "Full-grain vegetable-tanned 6-slot minimalist wallet.",
  },
  {
    name: "Padded 14-inch Laptop Sleeve",
    sku: "AA-LS-505",
    categoryIndex: 4,
    supplierIndex: 4,
    price: 28.0,
    costPrice: 10.5,
    currentStock: 0,
    minStockLevel: 14,
    safetyStock: 9,
    dailyMean: 2.0,
    trendFactor: 0.12,
    seasonalAmp: 0.16,
    description: "Microfiber-lined shockproof neoprene sleeve with magnetic flap.",
  },
  {
    name: "LED Monitor Light Bar",
    sku: "SL-LB-601",
    categoryIndex: 5,
    supplierIndex: 5,
    price: 59.0,
    costPrice: 26.0,
    currentStock: 11,
    minStockLevel: 16,
    safetyStock: 10,
    dailyMean: 2.9,
    trendFactor: 0.28,
    seasonalAmp: 0.15,
    description: "Asymmetric glare-free screenbar with wireless rotary dimmer puck.",
  },
  {
    name: "Smart Wi-Fi RGBW Bulbs (4-Pack)",
    sku: "SL-SB-602",
    categoryIndex: 5,
    supplierIndex: 5,
    price: 39.99,
    costPrice: 16.0,
    currentStock: 64,
    minStockLevel: 18,
    safetyStock: 12,
    dailyMean: 2.5,
    trendFactor: 0.15,
    seasonalAmp: 0.22,
    description: "Matter-compatible 800-lumen tunable white and color A19 smart bulbs.",
  },
  {
    name: "Cordless Rechargeable Table Lamp",
    sku: "SL-TL-603",
    categoryIndex: 5,
    supplierIndex: 5,
    price: 54.0,
    costPrice: 23.0,
    currentStock: 27,
    minStockLevel: 12,
    safetyStock: 8,
    dailyMean: 1.6,
    trendFactor: 0.18,
    seasonalAmp: 0.2,
    description: "Brushed brass touch-dimmable warm ambient table lamp (48h battery).",
  },
  {
    name: "Motion-Sensor Cabinet Light Strip",
    sku: "SL-CS-604",
    categoryIndex: 5,
    supplierIndex: 5,
    price: 25.0,
    costPrice: 9.0,
    currentStock: 79,
    minStockLevel: 20,
    safetyStock: 10,
    dailyMean: 2.1,
    trendFactor: 0.06,
    seasonalAmp: 0.14,
    description: "Magnetic USB-C under-cabinet LED bar with PIR motion detection.",
  },
  {
    name: "Sunrise Alarm Smart Clock",
    sku: "SL-SA-605",
    categoryIndex: 5,
    supplierIndex: 5,
    price: 72.0,
    costPrice: 33.0,
    currentStock: 9,
    minStockLevel: 14,
    safetyStock: 8,
    dailyMean: 1.9,
    trendFactor: 0.22,
    seasonalAmp: 0.26,
    description: "Gradual warm-glow wake-up lamp with ambient white-noise soundscape.",
  },
];

export interface SeedSummary {
  categoriesCreated: number;
  suppliersCreated: number;
  productsCreated: number;
  salesCreated: number;
  transactionsCreated: number;
  recommendationsCreated: number;
  notificationsCreated: number;
  usersCreated: number;
}

export async function seedDemoDatabase(options?: {
  force?: boolean;
}): Promise<SeedSummary> {
  await connectDB();
  const force = options?.force ?? false;

  const existingProducts = await Product.countDocuments();
  if (existingProducts > 0 && !force) {
    return {
      categoriesCreated: 0,
      suppliersCreated: 0,
      productsCreated: 0,
      salesCreated: 0,
      transactionsCreated: 0,
      recommendationsCreated: 0,
      notificationsCreated: 0,
      usersCreated: 0,
    };
  }

  if (force) {
    await Promise.all([
      Sale.deleteMany({}),
      InventoryTransaction.deleteMany({}),
      RestockRecommendation.deleteMany({}),
      Notification.deleteMany({}),
      Product.deleteMany({}),
      Supplier.deleteMany({}),
      Category.deleteMany({}),
    ]);
  }

  // Ensure demo users exist
  let usersCreated = 0;
  const adminEmail = "admin@shelfsense.demo";
  const managerEmail = "manager@shelfsense.demo";
  const existingAdmin = await User.findOne({ email: adminEmail });
  let adminUserId = existingAdmin?._id;

  if (!existingAdmin) {
    const passwordHash = await hashPassword("Demo@1234");
    const admin = await User.create({
      name: "Prashant Kumar (Demo Admin)",
      email: adminEmail,
      passwordHash,
      role: "admin",
      businessName: "ShelfSense Demo Retail",
      currency: "USD",
      businessAddress: "500 Market Street, Suite 400, San Francisco, CA",
      defaultLowStockThreshold: 15,
    });
    adminUserId = admin._id;
    usersCreated++;
  }

  const existingManager = await User.findOne({ email: managerEmail });
  if (!existingManager) {
    const passwordHash = await hashPassword("Demo@1234");
    await User.create({
      name: "Store Operations Manager",
      email: managerEmail,
      passwordHash,
      role: "manager",
      businessName: "ShelfSense Demo Retail",
      currency: "USD",
    });
    usersCreated++;
  }

  // Create Categories
  const categoryDocs = await Category.insertMany(
    DEMO_CATEGORIES.map((c) => ({
      name: c.name,
      slug: slugify(c.name),
      description: c.description,
      color: c.color,
      isDemo: true,
    }))
  );

  // Create Suppliers
  const supplierDocs = await Supplier.insertMany(
    DEMO_SUPPLIERS.map((s) => ({
      ...s,
      isDemo: true,
    }))
  );

  // Create Products
  const productDocs = await Product.insertMany(
    DEMO_PRODUCTS.map((p) => ({
      name: p.name,
      sku: p.sku,
      description: p.description,
      category: categoryDocs[p.categoryIndex]._id,
      supplier: supplierDocs[p.supplierIndex]._id,
      price: p.price,
      costPrice: p.costPrice,
      currentStock: p.currentStock,
      minStockLevel: p.minStockLevel,
      safetyStock: p.safetyStock,
      unit: "units",
      status: computeStockStatus(p.currentStock, p.minStockLevel),
      isDemo: true,
    }))
  );

  // Generate 95 days of realistic historical sales with seasonality and trends
  const rng = createSeededRng(20261204);
  const now = new Date();
  now.setUTCHours(14, 0, 0, 0);
  const HISTORY_DAYS = 95;
  const channels: ("in_store" | "online" | "wholesale")[] = [
    "in_store",
    "online",
    "wholesale",
  ];

  const salesBatch: {
    product: typeof productDocs[number]["_id"];
    quantity: number;
    unitPrice: number;
    totalAmount: number;
    channel: "in_store" | "online" | "wholesale";
    customerName: string;
    soldAt: Date;
    notes: string;
    recordedBy?: typeof adminUserId;
    isDemo: boolean;
  }[] = [];

  const salesByProduct = new Map<
    string,
    { date: Date; quantity: number; revenue: number }[]
  >();

  for (let pIdx = 0; pIdx < DEMO_PRODUCTS.length; pIdx++) {
    const spec = DEMO_PRODUCTS[pIdx];
    const prodDoc = productDocs[pIdx];
    const prodSales: { date: Date; quantity: number; revenue: number }[] = [];

    for (let dayOffset = HISTORY_DAYS - 1; dayOffset >= 0; dayOffset--) {
      const date = new Date(now);
      date.setUTCDate(now.getUTCDate() - dayOffset);

      // Wireless Mouse gets steady recent ~5/day velocity so 7-day forecast ~35 units
      const progress = (HISTORY_DAYS - 1 - dayOffset) / HISTORY_DAYS;
      const dayOfWeek = date.getUTCDay();
      const weekendLift = dayOfWeek === 5 || dayOfWeek === 6 ? 1.24 : dayOfWeek === 0 ? 1.12 : 0.94;
      const seasonalWave =
        1 + spec.seasonalAmp * Math.sin((progress * Math.PI * 3) + pIdx * 0.4);
      const trendMult = 1 + spec.trendFactor * (progress - 0.5);
      const noise = 0.72 + rng() * 0.56;

      let rawQty = spec.dailyMean * weekendLift * seasonalWave * trendMult * noise;
      if (spec.sku === "EL-WM-101" && dayOffset < 14) {
        // Keep Wireless Mouse tightly calibrated around 5 units/day recently
        rawQty = 4 + Math.round(rng() * 2);
      }

      const quantity = Math.max(0, Math.round(rawQty));
      if (quantity === 0) continue;

      const channelRoll = rng();
      const channel =
        channelRoll < 0.48
          ? channels[0]
          : channelRoll < 0.88
            ? channels[1]
            : channels[2];

      const totalAmount = Number((quantity * spec.price).toFixed(2));
      salesBatch.push({
        product: prodDoc._id,
        quantity,
        unitPrice: spec.price,
        totalAmount,
        channel,
        customerName:
          channel === "wholesale"
            ? "Demo Retail Partner"
            : channel === "online"
              ? "Demo Online Order"
              : "Demo Walk-In Customer",
        soldAt: date,
        notes: "Seeded demo historical sale",
        recordedBy: adminUserId,
        isDemo: true,
      });

      prodSales.push({ date, quantity, revenue: totalAmount });
    }

    salesByProduct.set(String(prodDoc._id), prodSales);
  }

  await Sale.insertMany(salesBatch);

  // Create realistic InventoryTransactions (Inbound supplier restocks & Outbound summary entries)
  const txBatch: {
    product: typeof productDocs[number]["_id"];
    supplier?: typeof supplierDocs[number]["_id"] | null;
    type: "INBOUND" | "OUTBOUND" | "ADJUSTMENT";
    quantityChange: number;
    previousStock: number;
    newStock: number;
    unitCost?: number;
    reference: string;
    notes: string;
    performedBy?: typeof adminUserId;
    isDemo: boolean;
    createdAt: Date;
  }[] = [];

  for (let pIdx = 0; pIdx < DEMO_PRODUCTS.length; pIdx++) {
    const spec = DEMO_PRODUCTS[pIdx];
    const prodDoc = productDocs[pIdx];
    const supDoc = supplierDocs[spec.supplierIndex];

    const restockDate1 = new Date(now);
    restockDate1.setUTCDate(now.getUTCDate() - (22 + (pIdx % 12)));
    const inboundQty1 = Math.max(30, Math.round(spec.dailyMean * 18));

    txBatch.push({
      product: prodDoc._id,
      supplier: supDoc._id,
      type: "INBOUND",
      quantityChange: inboundQty1,
      previousStock: 12,
      newStock: 12 + inboundQty1,
      unitCost: spec.costPrice,
      reference: `PO-DEMO-${1000 + pIdx}`,
      notes: `Scheduled supplier delivery from ${supDoc.name}`,
      performedBy: adminUserId,
      isDemo: true,
      createdAt: restockDate1,
    });

    const outboundDate = new Date(now);
    outboundDate.setUTCDate(now.getUTCDate() - (2 + (pIdx % 5)));
    const soldSlice = Math.max(4, Math.round(spec.dailyMean * 3));
    txBatch.push({
      product: prodDoc._id,
      supplier: null,
      type: "OUTBOUND",
      quantityChange: -soldSlice,
      previousStock: spec.currentStock + soldSlice,
      newStock: spec.currentStock,
      reference: `POS-BATCH-${2000 + pIdx}`,
      notes: "Demo retail fulfillment batch",
      performedBy: adminUserId,
      isDemo: true,
      createdAt: outboundDate,
    });
  }

  await InventoryTransaction.insertMany(txBatch);

  // Compute and persist AI Restock Recommendations for all 32 products
  const recBatch = [];
  const notifBatch: {
    title: string;
    message: string;
    type: "LOW_STOCK" | "OUT_OF_STOCK" | "RESTOCK" | "SYSTEM";
    severity: "info" | "warning" | "critical";
    read: boolean;
    relatedProductId?: typeof productDocs[number]["_id"];
    isDemo: boolean;
  }[] = [
    {
      title: "Demo Workspace Initialized",
      message:
        "Sample inventory (32 products, 6 categories, 6 suppliers, 95 days of sales history) loaded for evaluation.",
      type: "SYSTEM",
      severity: "info",
      read: false,
      isDemo: true,
    },
  ];

  for (let pIdx = 0; pIdx < productDocs.length; pIdx++) {
    const prod = productDocs[pIdx];
    const sup = supplierDocs[DEMO_PRODUCTS[pIdx].supplierIndex];
    const cat = categoryDocs[DEMO_PRODUCTS[pIdx].categoryIndex];
    const prodSales = salesByProduct.get(String(prod._id)) ?? [];

    const rec = await defaultRestockAdvisor.computeRecommendation({
      productId: String(prod._id),
      productName: prod.name,
      sku: prod.sku,
      categoryName: cat.name,
      supplierName: sup.name,
      supplierLeadTimeDays: sup.leadTimeDays,
      costPrice: prod.costPrice,
      currentStock: prod.currentStock,
      minStockLevel: prod.minStockLevel,
      safetyStock: prod.safetyStock,
      sales: prodSales,
      algorithm: "ensemble",
      referenceDate: now,
    });

    recBatch.push({
      product: prod._id,
      currentStock: rec.currentStock,
      predicted7DayDemand: rec.predicted7DayDemand,
      predicted30DayDemand: rec.predicted30DayDemand,
      avgDailyDemand: rec.avgDailyDemand,
      safetyStock: rec.safetyStock,
      reorderPoint: rec.reorderPoint,
      recommendedRestockQty: rec.recommendedRestockQty,
      suggestedRestockDate: new Date(rec.suggestedRestockDate),
      priority: rec.priority,
      status: "pending",
      explanation: rec.explanation,
      algorithmUsed: rec.algorithmUsed,
      confidenceScore: rec.confidenceScore,
      isDemo: true,
    });

    if (prod.currentStock === 0) {
      notifBatch.push({
        title: `Out of Stock: ${prod.name}`,
        message: `${prod.sku} has 0 units remaining. Recommended immediate order: ${rec.recommendedRestockQty} units.`,
        type: "OUT_OF_STOCK",
        severity: "critical",
        read: false,
        relatedProductId: prod._id,
        isDemo: true,
      });
    } else if (prod.currentStock <= prod.minStockLevel) {
      notifBatch.push({
        title: `Low Stock Alert: ${prod.name}`,
        message: `Only ${prod.currentStock} units left (min ${prod.minStockLevel}). Projected 7-day demand: ${rec.predicted7DayDemand} units.`,
        type: "LOW_STOCK",
        severity: rec.priority === "Critical" ? "critical" : "warning",
        read: false,
        relatedProductId: prod._id,
        isDemo: true,
      });
    }
  }

  await RestockRecommendation.insertMany(recBatch);
  await Notification.insertMany(notifBatch);

  return {
    categoriesCreated: categoryDocs.length,
    suppliersCreated: supplierDocs.length,
    productsCreated: productDocs.length,
    salesCreated: salesBatch.length,
    transactionsCreated: txBatch.length,
    recommendationsCreated: recBatch.length,
    notificationsCreated: notifBatch.length,
    usersCreated,
  };
}
