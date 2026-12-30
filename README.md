<div align="center">

<img src="public/images/logo.svg" alt="ShelfSense Logo" width="76" height="76" />

# ShelfSense — AI-Powered Retail Inventory & Demand Forecasting Platform

**Smarter Inventory. Better Decisions. Higher Profits.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://shelfsense-weld.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB_Atlas-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Vitest](https://img.shields.io/badge/Vitest-20_Tests_Passing-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

<br />

<img src="public/images/banner.png" alt="ShelfSense Project Banner" width="100%" />

</div>

---

## Live Demo

🚀 **Live Application:** [Open ShelfSense](https://shelfsense-weld.vercel.app) (`https://shelfsense-weld.vercel.app`)

- **Deployment Status:** Deployed on Vercel Production (`main` branch)
- **How to Access:** Open [https://shelfsense-weld.vercel.app](https://shelfsense-weld.vercel.app) to explore the marketing homepage, or navigate to `/login` / `/signup` to access the protected retail dashboard (requires `MONGODB_URI` configured in Vercel environment variables for persistent database features).

---

## Navigation

- [Live Demo](#live-demo)

- [Project Description](#project-description)
- [Problem Statement & Solution](#problem-statement--solution)
- [Key Features](#key-features)
- [Screenshots](#screenshots)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Database Structure](#database-structure)
- [Demand Forecasting Explanation](#demand-forecasting-explanation)
- [Restock Recommendation Logic](#restock-recommendation-logic)
- [Installation & Environment Setup](#installation--environment-setup)
- [Database Seeding & Local Development](#database-seeding--local-development)
- [API Documentation](#api-documentation)
- [Project Folder Structure](#project-folder-structure)
- [Future Improvements](#future-improvements)
- [Developer Information & Support](#developer-information--support)
- [License](#license)

---

## Project Description

**ShelfSense** is a full-stack retail inventory intelligence and demand forecasting SaaS platform built for small and medium-sized retail businesses. It unifies real-time inventory tracking, automated POS/sales stock deduction, multi-model time-series demand forecasting, explainable restock recommendations, supplier lead-time management, and CSV operational reporting in a responsive light/dark SaaS interface.

---

## Problem Statement & Solution

### The Problem
Small and medium-sized retailers frequently rely on static spreadsheets or disconnected point-of-sale logs to manage stock. This leads to:
- **Costly stockouts** on fast-moving SKUs due to missed reorder windows and supplier lead times.
- **Excess tied-up capital** from over-ordering slow-moving items without demand velocity insight.
- **Opaque replenishment** where managers lack transparent math explaining *why* and *how many* units to order.

### The ShelfSense Solution
- **Atomic Sales-to-Inventory Sync:** Every recorded sale validates available inventory, deducts stock inside a MongoDB transaction (with standalone fallback), creates an audit `InventoryTransaction`, and raises low/out-of-stock notifications automatically.
- **Statistical Time-Series Forecasting:** Runs Simple Moving Average (SMA), Weighted Moving Average (WMA), Holt's Double Exponential Smoothing, and an Ensemble blend on real historical sales with weekday seasonality adjustments and error metrics (MAE, RMSE, MAPE).
- **Transparent Smart Restock Engine:** Computes exact Reorder Points, Days Until Stockout, Priority Levels (`Critical`, `High`, `Medium`, `Low`), and recommended purchase quantities with human-readable explanations.

---

## Key Features

- **Marketing Landing Page:** Hero section, interactive dashboard preview tabs, workflow overview, clearly labeled demo testimonials, FAQ accordion, and Contact & Support section.
- **Secure Authentication & RBAC:** Sign Up, Sign In, Forgot Password reset-code flow, `bcryptjs` password hashing, HTTP-only JWT session cookies (`jose`), Next.js 16 `proxy.ts` route protection, and role-based API authorization (`admin`, `manager`, `staff`).
- **Executive Analytics Dashboard:** 6 real-time KPI cards, date & category filters, and 5 interactive Recharts visualizations (Monthly Sales Overview, Inventory Distribution, Product Demand Trends, Top Selling Products, Stock Movement Analytics).
- **Full Inventory CRUD:** Search, category/status filters, multi-column sorting, pagination, stock status badges (`In Stock`, `Low Stock`, `Out of Stock`), product detail pages, and manual stock adjustments (`INBOUND`, `OUTBOUND`, `ADJUSTMENT`).
- **Demand Forecasting Module:** 7-day and 30-day statistical projections per SKU, selectable forecasting models, confidence bounds, weekday seasonality, monthly trends, and explicit statistical estimate disclaimers.
- **AI Restock Advisor:** Prioritized reorder recommendations with one-click restock application (`Apply Restock`), purchase order marking, and extensible `RestockAdvisorProvider` architecture for future external AI API integration.
- **Sales & Supplier Management:** Channel-aware sales recording (`in_store`, `online`, `wholesale`), date filters, vendor lead-time management, supplier-product mapping, and purchase delivery history.
- **Reports & Settings:** 5 operational reports (Inventory, Sales, Demand Forecast, Restock, Revenue) with instant CSV export, profile & business preferences, notification toggles, and Light/Dark theme switching.

---

## Screenshots

### Executive Analytics Dashboard
![ShelfSense Analytics Dashboard](public/images/dashboard-preview.png)

### Inventory Management Catalog
![ShelfSense Inventory Management](public/images/inventory-preview.png)

### Demand Forecasting Engine
![ShelfSense Demand Forecasting](public/images/forecasting-preview.png)

### AI Smart Restock Recommendations
![ShelfSense Smart Restock Recommendations](public/images/restock-preview.png)

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 16.5 (App Router), React 19, TypeScript 5, Tailwind CSS v4, Radix UI / shadcn-style primitives, Lucide React, Recharts, React Hook Form, Zod, Sonner, next-themes |
| **Backend** | Next.js Route Handlers (`src/app/api/**`), Node.js, Next.js `proxy.ts` edge/server guard |
| **Database** | MongoDB Atlas, Mongoose ODM (with `ObjectId` relations, indexes, schema validation, and `withOptionalTransaction`) |
| **Authentication** | `bcryptjs` password hashing, `jose` HS256 JWT signed HTTP-only cookies |
| **AI / Analytics** | Custom TypeScript Time-Series Engine (SMA, WMA, Holt's Double Exponential Smoothing, Ensemble, Weekday Seasonality) |
| **Testing & QA** | Vitest, `mongodb-memory-server`, ESLint, TypeScript (`tsc --noEmit`), Playwright Core headless browser checks |

---

## System Architecture

```mermaid
flowchart LR
    UI["Next.js App Router UI\n(Tailwind + Recharts + RHF/Zod)"] --> Proxy["src/proxy.ts\n(JWT Session Guard)"]
    Proxy --> API["Next.js API Routes\n(/api/products, /api/sales, /api/forecasting, /api/restock, ...)"]
    API --> Auth["Auth & RBAC\n(bcryptjs + jose JWT)"]
    API --> Forecast["Forecasting Service\n(SMA / WMA / Exp. Smoothing)"]
    API --> Restock["Restock Advisor Engine\n(Extensible RestockAdvisorProvider)"]
    API --> DB["Mongoose ODM\n(withOptionalTransaction)"]
    DB --> Mongo[("MongoDB Atlas\n8 Indexed Collections")]
```

---

## Database Structure

| Collection | Model File | Key Fields & Relationships |
| --- | --- | --- |
| `users` | `src/models/User.ts` | `name`, `email` (unique), `passwordHash`, `role`, `businessName`, `currency`, `notificationPreferences` |
| `categories` | `src/models/Category.ts` | `name`, `slug` (unique), `description`, `color`, `isDemo` |
| `suppliers` | `src/models/Supplier.ts` | `name`, `contactName`, `email`, `phone`, `leadTimeDays`, `rating` |
| `products` | `src/models/Product.ts` | `name`, `sku` (unique), `category` (ref), `supplier` (ref), `price`, `costPrice`, `currentStock`, `minStockLevel`, `safetyStock`, `status` |
| `sales` | `src/models/Sale.ts` | `product` (ref), `quantity`, `unitPrice`, `totalAmount`, `channel`, `soldAt`, `recordedBy` (ref) |
| `inventorytransactions` | `src/models/InventoryTransaction.ts` | `product` (ref), `supplier` (ref), `type` (`INBOUND`/`OUTBOUND`/`ADJUSTMENT`), `quantityChange`, `previousStock`, `newStock` |
| `restockrecommendations` | `src/models/RestockRecommendation.ts` | `product` (unique ref), `predicted7DayDemand`, `predicted30DayDemand`, `reorderPoint`, `recommendedRestockQty`, `priority`, `explanation` |
| `notifications` | `src/models/Notification.ts` | `title`, `message`, `type`, `severity`, `read`, `relatedProductId` (ref) |

---

## Demand Forecasting Explanation

ShelfSense models historical daily unit sales per product over a configurable 30–90 day window (`src/services/forecasting.ts`):

1. **Continuous Daily Series Construction:** Fills zero-sale days so moving averages and smoothing operate on uniform daily intervals.
2. **Supported Algorithms:**
   - **Simple Moving Average (SMA):** Equal-weighted trailing 7-day average baseline.
   - **Weighted Moving Average (WMA):** Linearly weighted 14-day window combined with trailing linear regression slope.
   - **Double Exponential Smoothing (Holt's Method):** Tracks both level ($\alpha = 0.32$) and damped trend ($\beta = 0.12$).
   - **Ensemble (Default):** Combines Double Exponential Smoothing (50%), WMA (30%), and SMA (20%), modulated by weekday seasonality indices.
3. **Accuracy Metrics:** Computes **MAE** (Mean Absolute Error), **RMSE** (Root Mean Squared Error), **MAPE** (Mean Absolute Percentage Error), and bounded **Accuracy %**.
4. **Transparency:** All forecasts are explicitly labeled as **statistical estimates, not guaranteed sales**.

---

## Restock Recommendation Logic

The recommendation engine (`src/services/restock-engine.ts`) calculates transparent replenishment targets:

- **Reorder Point (ROP):**
  $$\text{Reorder Point} = \lceil (\text{Avg Daily Demand} \times \text{Supplier Lead Time Days}) + \text{Safety Stock} \rceil$$
- **Target Stock Level:**
  $$\text{Target Stock} = \max\left(\text{ROP},\ \lceil \text{Predicted 7-Day Demand} + \text{Safety Stock} + \max(0, \text{Lead Time} - 7) \times \text{Avg Daily Demand} \rceil\right)$$
- **Recommended Restock Quantity:**
  $$\text{Recommended Restock} = \max(0,\ \text{Target Stock} - \text{Current Stock})$$

**Example (`Wireless Mouse`):**
- Current Stock: `12` | Predicted 7-Day Demand: `35` (`5/day`) | Safety Stock: `10` | Lead Time: `4 days`
- Reorder Point: $\lceil 5 \times 4 + 10 \rceil = 30\text{ units}$
- Target Stock: $35 + 10 = 45\text{ units}$
- **Recommended Restock:** $45 - 12 = \mathbf{33\text{ units}}$ (**Critical Priority**, since $12 / 5 = 2.4\text{ days} \le 4\text{-day lead time}$)

---

## Installation & Environment Setup

### 1. Clone the Repository
```bash
git clone https://github.com/prashantkumardeveloper/shelfsense.git
cd shelfsense
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env.local` and supply your MongoDB Atlas URI and JWT signing secret:
```bash
cp .env.example .env.local
```

```env
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/shelfsense?retryWrites=true&w=majority
AUTH_SECRET=replace-with-a-secure-random-secret-at-least-32-chars
NEXTAUTH_URL=http://localhost:3000
```

> **Note:** Never commit `.env` or `.env.local` files containing real credentials.

---

## Database Seeding & Local Development

### Seed Realistic Demo Data
Populate MongoDB with **32 demo retail products**, **6 categories**, **6 suppliers**, **95 days of historical sales**, inventory transactions, restock recommendations, notifications, and demo user accounts:
```bash
npm run seed
```

**Demo Login Credentials:**
- **Admin:** `admin@shelfsense.demo` / `Demo@1234`
- **Manager:** `manager@shelfsense.demo` / `Demo@1234`

### Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

### Verification Commands
```bash
npm run typecheck   # TypeScript validation
npm run lint        # ESLint checks
npm run test:run    # Vitest unit, integration & API route tests
npm run build       # Production Next.js build
```

---

## API Documentation

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Database connectivity & service health |
| `POST` | `/api/auth/signup` | Public | Register account, hash password, set JWT cookie |
| `POST` | `/api/auth/login` | Public | Verify credentials & issue JWT session cookie |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |
| `GET` | `/api/auth/me` | Auth | Fetch current authenticated user |
| `POST` / `PATCH` | `/api/auth/forgot-password` | Public | Generate reset code & update password |
| `GET` | `/api/dashboard` | Auth | KPIs & 5 chart datasets (`?days=&categoryId=`) |
| `GET` / `POST` | `/api/categories` | Auth / Admin+Mgr | List categories with counts or create category |
| `GET` / `POST` | `/api/products` | Auth / Admin+Mgr | Paginated search/filter/sort products or create SKU |
| `GET` / `PATCH` / `DELETE` | `/api/products/[id]` | Auth / Admin+Mgr | Product detail, update, or cascade delete |
| `POST` | `/api/products/[id]/adjust` | Auth | Record `INBOUND`, `OUTBOUND`, or `ADJUSTMENT` stock change |
| `GET` / `POST` | `/api/sales` | Auth | Paginated sales history or record sale with auto stock deduction |
| `GET` / `POST` | `/api/suppliers` | Auth / Admin+Mgr | List suppliers with product/order metrics or add supplier |
| `GET` / `PATCH` / `DELETE` | `/api/suppliers/[id]` | Auth / Admin+Mgr | Supplier mapping & purchase history, edit, or safe delete |
| `GET` | `/api/forecasting` | Auth | Product 7d/30d forecast, accuracy, seasonality & portfolio view |
| `GET` / `POST` | `/api/restock` | Auth / Admin+Mgr | List prioritized recommendations or recalculate all SKUs |
| `PATCH` | `/api/restock/[id]` | Admin+Mgr | Apply restock to stock, mark ordered, or dismiss |
| `GET` | `/api/reports` | Auth | Generate JSON or CSV (`?type=...&format=csv`) reports |
| `GET` / `PATCH` | `/api/notifications` | Auth | Fetch alerts or mark read |
| `GET` / `PATCH` / `POST` | `/api/settings` | Auth | Read/update profile & preferences or change password |
| `POST` | `/api/seed` | Admin / Empty DB | Seed demo dataset |

---

## Project Folder Structure

```text
ShelfSense/
├── public/images/                 # Logo, project banner, and live application screenshots
├── scripts/seed.ts                # CLI database seeding script
├── src/
│   ├── app/
│   │   ├── api/                   # 21 Next.js App Router API endpoints
│   │   ├── dashboard/             # Protected SaaS pages (Overview, Inventory, Forecasting, Restock, Sales, Suppliers, Reports, Settings)
│   │   ├── login/                 # Sign In page with Demo Admin access
│   │   ├── signup/                # Account registration page
│   │   ├── forgot-password/       # Password reset flow UI
│   │   └── page.tsx               # Marketing Landing Page
│   ├── components/
│   │   ├── charts/                # Recharts dashboard visualizations
│   │   ├── dashboard/             # Responsive sidebar shell & navigation
│   │   ├── inventory/             # Stock status indicators
│   │   ├── landing/               # Marketing landing page components
│   │   └── ui/                    # Reusable Radix/Tailwind UI primitives
│   ├── config/site.ts             # Centralized branding, developer & support config
│   ├── lib/                       # DB connection, env validation, auth, Zod validators, utilities
│   ├── models/                    # 8 Mongoose schemas & indexes
│   ├── services/                  # Forecasting, restock engine, dashboard aggregation, seed service
│   ├── types/                     # Shared TypeScript interfaces & DTOs
│   └── proxy.ts                   # Next.js 16 route protection middleware
├── tests/                         # Vitest unit, integration & API route tests
├── .env.example                   # Environment variable template
└── package.json
```

---

## Future Improvements

- External LLM / ML forecasting API adapter implementing `RestockAdvisorProvider` (e.g., Gemini API insights for promotional events).
- Multi-warehouse / multi-store location transfers and barcode scanner integration.
- Automated email/Slack/WhatsApp notifications for Critical restock thresholds and scheduled PDF/CSV digests.
- Direct Shopify / Square / WooCommerce webhook synchronization.

---

## Developer Information & Support

<div align="left">

| Field | Details |
| --- | --- |
| **Developer Name** | Prashant Kumar |
| **Role** | Full-Stack Developer & AI Engineer |
| **Email** | [developer.prashant.kumar@gmail.com](mailto:developer.prashant.kumar@gmail.com) |
| **Mobile** | [+91 8102985206](tel:+918102985206) |
| **Support Hours** | Mon – Sat, 9:00 AM – 7:00 PM IST |
| **Repository** | [https://github.com/prashantkumardeveloper/shelfsense](https://github.com/prashantkumardeveloper/shelfsense) |

</div>

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<p align="center">
  <strong>Developed by Prashant Kumar</strong>
</p>
