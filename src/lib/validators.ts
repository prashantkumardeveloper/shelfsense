import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Please enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100),
  businessName: z
    .string()
    .trim()
    .min(2, "Business name must be at least 2 characters")
    .max(120)
    .optional(),
  role: z.enum(["admin", "manager", "staff"]).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
});

export const resetPasswordSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address"),
  token: z.string().trim().min(4, "Reset code is required"),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(100),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, "Product name is required").max(140),
  sku: z
    .string()
    .trim()
    .min(2, "SKU is required")
    .max(40)
    .transform((v) => v.toUpperCase()),
  description: z.string().trim().max(600).optional().default(""),
  imageUrl: z.string().trim().max(500).optional().default(""),
  category: z.string().min(1, "Category is required"),
  supplier: z.string().min(1, "Supplier is required"),
  price: z.coerce.number().min(0, "Price must be 0 or greater"),
  costPrice: z.coerce.number().min(0, "Cost price must be 0 or greater"),
  currentStock: z.coerce
    .number()
    .int("Stock must be a whole number")
    .min(0, "Stock cannot be negative"),
  minStockLevel: z.coerce
    .number()
    .int("Minimum stock must be a whole number")
    .min(0, "Minimum stock cannot be negative"),
  safetyStock: z.coerce
    .number()
    .int("Safety stock must be a whole number")
    .min(0, "Safety stock cannot be negative"),
  unit: z.string().trim().min(1).max(30).optional().default("units"),
});

export const productUpdateSchema = productSchema.partial();

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required").max(60),
  description: z.string().trim().max(300).optional().default(""),
  color: z.string().trim().max(20).optional().default("#2563eb"),
});

export const supplierSchema = z.object({
  name: z.string().trim().min(2, "Supplier name is required").max(120),
  contactName: z.string().trim().min(2, "Contact person is required").max(100),
  email: z.string().trim().email("Valid supplier email is required"),
  phone: z.string().trim().min(5, "Phone number is required").max(40),
  address: z.string().trim().max(250).optional().default(""),
  leadTimeDays: z.coerce
    .number()
    .int()
    .min(1, "Lead time must be at least 1 day")
    .max(180, "Lead time cannot exceed 180 days"),
  rating: z.coerce.number().min(1).max(5).optional().default(4.5),
  notes: z.string().trim().max(500).optional().default(""),
});

export const supplierUpdateSchema = supplierSchema.partial();

export const saleSchema = z.object({
  product: z.string().min(1, "Product is required"),
  quantity: z.coerce
    .number()
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1"),
  unitPrice: z.coerce.number().min(0, "Unit price cannot be negative").optional(),
  channel: z.enum(["in_store", "online", "wholesale"]).default("in_store"),
  customerName: z.string().trim().max(120).optional().default(""),
  soldAt: z.string().optional(),
  notes: z.string().trim().max(400).optional().default(""),
});

export const stockAdjustmentSchema = z.object({
  type: z.enum(["INBOUND", "OUTBOUND", "ADJUSTMENT"]),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  unitCost: z.coerce.number().min(0).optional(),
  reference: z.string().trim().max(120).optional().default(""),
  notes: z.string().trim().max(400).optional().default(""),
});

export const settingsUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  businessName: z.string().trim().min(2).max(120).optional(),
  currency: z.enum(["USD", "EUR", "GBP", "INR", "CAD", "AUD"]).optional(),
  businessAddress: z.string().trim().max(250).optional(),
  defaultLowStockThreshold: z.coerce.number().int().min(1).max(1000).optional(),
  notificationPreferences: z
    .object({
      lowStockAlerts: z.boolean(),
      outOfStockAlerts: z.boolean(),
      criticalRestockAlerts: z.boolean(),
      weeklyDigest: z.boolean(),
    })
    .optional(),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(100),
});
