export type UserRole = "admin" | "manager" | "staff";

export type StockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

export type RestockPriority = "Critical" | "High" | "Medium" | "Low";

export type RestockStatus = "pending" | "ordered" | "dismissed" | "completed";

export type ForecastAlgorithm =
  | "exponential_smoothing"
  | "weighted_moving_average"
  | "simple_moving_average"
  | "ensemble";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  businessName?: string;
}

export interface CategoryDTO {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  color?: string;
  productCount?: number;
  createdAt?: string;
}

export interface SupplierDTO {
  _id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  address?: string;
  leadTimeDays: number;
  rating?: number;
  notes?: string;
  isDemo?: boolean;
  productCount?: number;
  createdAt?: string;
}

export interface ProductDTO {
  _id: string;
  name: string;
  sku: string;
  description?: string;
  imageUrl?: string;
  category: CategoryDTO | string;
  supplier: SupplierDTO | string;
  price: number;
  costPrice: number;
  currentStock: number;
  minStockLevel: number;
  safetyStock: number;
  unit?: string;
  status: StockStatus;
  isDemo?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SaleDTO {
  _id: string;
  product: ProductDTO | string;
  productName?: string;
  sku?: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  channel?: "in_store" | "online" | "wholesale";
  customerName?: string;
  soldAt: string;
  notes?: string;
  isDemo?: boolean;
}

export interface InventoryTransactionDTO {
  _id: string;
  product: ProductDTO | string;
  supplier?: SupplierDTO | string | null;
  type: "INBOUND" | "OUTBOUND" | "ADJUSTMENT";
  quantityChange: number;
  previousStock: number;
  newStock: number;
  unitCost?: number;
  reference?: string;
  notes?: string;
  createdAt: string;
}

export interface ForecastPoint {
  date: string;
  actual: number | null;
  predicted: number;
  lowerBound?: number;
  upperBound?: number;
  isForecast: boolean;
}

export interface ForecastMetrics {
  mae: number;
  rmse: number;
  mape: number;
  accuracyPercent: number;
  avgDailyDemand: number;
  trendSlope: number;
  trendDirection: "Rising" | "Stable" | "Declining";
}

export interface SeasonalityPoint {
  label: string;
  avgUnits: number;
  index: number;
}

export interface ProductForecastResult {
  productId: string;
  productName: string;
  sku: string;
  currentStock: number;
  algorithm: ForecastAlgorithm;
  next7DaysDemand: number;
  next30DaysDemand: number;
  historicalDaysAnalyzed: number;
  series: ForecastPoint[];
  metrics: ForecastMetrics;
  weekdaySeasonality: SeasonalityPoint[];
  monthlyTrends: { month: string; units: number; revenue: number }[];
  disclaimer: string;
}

export interface RestockRecommendationDTO {
  _id?: string;
  productId: string;
  productName: string;
  sku: string;
  categoryName?: string;
  supplierName?: string;
  supplierLeadTimeDays: number;
  currentStock: number;
  minStockLevel: number;
  safetyStock: number;
  predicted7DayDemand: number;
  predicted30DayDemand: number;
  avgDailyDemand: number;
  reorderPoint: number;
  recommendedRestockQty: number;
  estimatedCost: number;
  suggestedRestockDate: string;
  daysUntilStockout: number | null;
  priority: RestockPriority;
  status: RestockStatus;
  explanation: string;
  algorithmUsed: ForecastAlgorithm;
  confidenceScore: number;
  isEstimate: boolean;
}

export interface NotificationDTO {
  _id: string;
  title: string;
  message: string;
  type: "LOW_STOCK" | "OUT_OF_STOCK" | "RESTOCK" | "SYSTEM" | "SALE";
  severity: "info" | "warning" | "critical";
  read: boolean;
  relatedProductId?: string;
  createdAt: string;
}

export interface DashboardSummary {
  kpis: {
    totalProducts: number;
    totalInventoryValue: number;
    lowStockCount: number;
    outOfStockCount: number;
    totalSalesUnits: number;
    totalRevenue: number;
    revenueGrowthPercent: number;
    avgOrderValue: number;
  };
  monthlySalesOverview: {
    month: string;
    revenue: number;
    units: number;
    orders: number;
  }[];
  inventoryDistribution: {
    category: string;
    count: number;
    stockUnits: number;
    value: number;
    color: string;
  }[];
  productDemandTrends: {
    date: string;
    actualUnits: number;
    smoothedDemand: number;
  }[];
  topSellingProducts: {
    productId: string;
    name: string;
    sku: string;
    unitsSold: number;
    revenue: number;
    currentStock: number;
  }[];
  stockMovementAnalytics: {
    date: string;
    inbound: number;
    outbound: number;
    adjustments: number;
  }[];
  recentAlerts: NotificationDTO[];
  isDemoDataPresent: boolean;
}
