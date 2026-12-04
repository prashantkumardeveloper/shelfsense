"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  BarChart3,
  BellRing,
  Boxes,
  CheckCircle2,
  ChevronDown,
  Clock,
  Layers,
  Mail,
  Menu,
  PackageCheck,
  Phone,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Truck,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

const FEATURES = [
  {
    icon: Boxes,
    title: "Real-Time Stock Intelligence",
    description:
      "Monitor SKU-level stock counts, safety buffers, and valuation across categories with instant In Stock, Low Stock, and Out of Stock alerts.",
  },
  {
    icon: TrendingUp,
    title: "Time-Series Demand Forecasting",
    description:
      "Project 7-day and 30-day SKU demand using Simple Moving Average, Weighted Moving Average, and Double Exponential Smoothing with accuracy metrics.",
  },
  {
    icon: Sparkles,
    title: "Transparent Restock Engine",
    description:
      "Receive prioritized Critical, High, Medium, and Low reorder recommendations backed by supplier lead time, safety stock, and reorder point math.",
  },
  {
    icon: Activity,
    title: "POS & Sales Sync",
    description:
      "Record in-store, online, and wholesale sales with automatic inventory deduction, audit trail transactions, and real-time revenue analytics.",
  },
  {
    icon: Truck,
    title: "Supplier & Lead Time Tracking",
    description:
      "Map products to vendors, track vendor lead times and ratings, and inspect complete inbound purchase history in one workspace.",
  },
  {
    icon: BarChart3,
    title: "Executive Reports & CSV Exports",
    description:
      "Generate Inventory, Sales, Demand Forecast, Restock, and Revenue reports and export clean spreadsheets in a single click.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Catalog & Supplier Setup",
    description:
      "Import or add your retail SKUs, minimum stock levels, safety stock buffers, and supplier lead times.",
  },
  {
    step: "02",
    title: "Track Sales & Stock Flow",
    description:
      "Every recorded sale or stock adjustment automatically updates inventory levels and logs an audit transaction.",
  },
  {
    step: "03",
    title: "Statistical Demand Modeling",
    description:
      "Our forecasting engine analyzes historical velocity, weekday seasonality, and trend slope to estimate 7-day and 30-day demand.",
  },
  {
    step: "04",
    title: "Act on Smart Restocks",
    description:
      "Review prioritized restock recommendations with transparent formulas and apply purchase orders directly to inventory.",
  },
];

const BENEFITS = [
  {
    metric: "35%",
    label: "Fewer Stockouts",
    detail: "Proactive reorder point alerts before fast-moving SKUs hit zero.",
  },
  {
    metric: "24%",
    label: "Less Overstock Capital",
    detail: "Right-size purchase quantities using 7-day & 30-day demand velocity.",
  },
  {
    metric: "100%",
    label: "Explainable Math",
    detail: "Every restock quantity shows exact ROP, lead-time, and safety stock logic.",
  },
  {
    metric: "< 5 min",
    label: "Weekly Replenishment",
    detail: "One-click restock approvals and downloadable CSV vendor reports.",
  },
];

const DEMO_TESTIMONIALS = [
  {
    quote:
      "ShelfSense cut our weekend stockouts on top-selling desk accessories within the first month. Knowing exact reorder points took the guesswork out of purchasing.",
    author: "Ananya Verma",
    role: "Operations Lead, UrbanDesk Retail (Demo Persona)",
    badge: "Demo Testimonial",
  },
  {
    quote:
      "Instead of guessing quantities in spreadsheets, our store managers see the 7-day forecast, safety buffer, and supplier lead time side by side before ordering.",
    author: "Daniel Brooks",
    role: "Founder, Harbor Home Goods (Demo Persona)",
    badge: "Demo Testimonial",
  },
  {
    quote:
      "Automatic stock deduction when logging sales plus CSV revenue reports saved us hours every Friday. Clean interface and zero clutter.",
    author: "Meera Patel",
    role: "Inventory Manager, PulseFit Supply (Demo Persona)",
    badge: "Demo Testimonial",
  },
];

const FAQS = [
  {
    q: "How does ShelfSense calculate demand forecasts?",
    a: "ShelfSense aggregates historical daily sales per SKU and runs Simple Moving Average (SMA), Weighted Moving Average (WMA), and Holt's Double Exponential Smoothing with weekday seasonality adjustments. Forecasts are clearly presented as statistical estimates, not guaranteed sales.",
  },
  {
    q: "How are AI Restock Recommendations computed?",
    a: "For every product, the engine calculates Reorder Point = (Average Daily Demand × Supplier Lead Time) + Safety Stock, and compares current stock against projected 7-day demand plus safety buffers to suggest exact quantities and priority levels (Critical, High, Medium, Low).",
  },
  {
    q: "Does recording a sale update inventory automatically?",
    a: "Yes. Recording a sale validates available stock, deducts the sold quantity, creates an outbound InventoryTransaction audit record, and generates low-stock or out-of-stock notifications automatically.",
  },
  {
    q: "Can ShelfSense integrate with external AI models or POS APIs later?",
    a: "Yes. The forecasting and restock recommendation layer uses a modular RestockAdvisorProvider interface in TypeScript so an external AI API or ERP webhook can be connected without changing UI or database logic.",
  },
  {
    q: "Can I export my inventory and forecast reports?",
    a: "Yes. Every report in the Reports & Analytics module (Inventory, Sales, Demand Forecast, Restock, and Revenue) supports instant CSV download.",
  },
];

export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [previewTab, setPreviewTab] = React.useState<
    "overview" | "forecasting" | "restock"
  >("overview");
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground overflow-x-hidden">
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <BrandLogo href="/" size="md" />

          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-foreground transition-colors">
              How It Works
            </a>
            <a href="#preview" className="hover:text-foreground transition-colors">
              Preview
            </a>
            <a href="#faq" className="hover:text-foreground transition-colors">
              FAQ
            </a>
            <a href="#contact" className="hover:text-foreground transition-colors">
              Contact
            </a>
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            <ThemeToggle />
            <Button variant="ghost" asChild>
              <Link href="/login">Sign In</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">
                Get Started <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="flex lg:hidden items-center gap-2">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </Button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-border bg-card px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm font-medium">
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 text-muted-foreground hover:text-foreground"
              >
                Features
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 text-muted-foreground hover:text-foreground"
              >
                How It Works
              </a>
              <a
                href="#preview"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 text-muted-foreground hover:text-foreground"
              >
                Dashboard Preview
              </a>
              <a
                href="#faq"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 text-muted-foreground hover:text-foreground"
              >
                FAQ
              </a>
              <a
                href="#contact"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 text-muted-foreground hover:text-foreground"
              >
                Contact & Support
              </a>
            </div>
            <div className="flex gap-2 pt-2 border-t border-border">
              <Button variant="outline" className="flex-1" asChild>
                <Link href="/login">Sign In</Link>
              </Button>
              <Button className="flex-1" asChild>
                <Link href="/signup">Get Started</Link>
              </Button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border/60 py-16 sm:py-24">
          <div className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.12),_transparent_60%)] dark:bg-[radial-gradient(ellipse_at_top,_rgba(59,130,246,0.18),_transparent_60%)]" />
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <Badge variant="info" className="mb-6 px-3.5 py-1 text-xs">
              <Sparkles className="h-3.5 w-3.5" />
              AI-Powered Retail Inventory &amp; Demand Forecasting
            </Badge>

            <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl leading-[1.1]">
              {siteConfig.heroHeadline}
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-muted-foreground leading-relaxed">
              {siteConfig.description}
            </p>

            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Button size="lg" className="w-full sm:w-auto px-7" asChild>
                <Link href="/signup">
                  Get Started <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="w-full sm:w-auto px-7"
                asChild
              >
                <Link href="/dashboard">Explore Dashboard</Link>
              </Button>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Moving Average &amp; Exponential Smoothing
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Automated Stock &amp; Sales Sync
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Instant Demo Workspace Included
              </span>
            </div>
          </div>
        </section>

        {/* Interactive Dashboard Preview Section */}
        <section id="preview" className="py-16 sm:py-20 bg-muted/30 border-b border-border/60">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <Badge variant="default" className="mb-3">
                Interactive Preview
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Built for Modern Retail Operations
              </h2>
              <p className="mt-3 text-muted-foreground">
                Switch views below to preview how ShelfSense turns raw inventory and sales logs into actionable decisions.
              </p>
            </div>

            <div className="flex justify-center gap-2 mb-6 flex-wrap">
              <Button
                variant={previewTab === "overview" ? "default" : "outline"}
                size="sm"
                onClick={() => setPreviewTab("overview")}
              >
                Analytics Overview
              </Button>
              <Button
                variant={previewTab === "forecasting" ? "default" : "outline"}
                size="sm"
                onClick={() => setPreviewTab("forecasting")}
              >
                Demand Forecasting
              </Button>
              <Button
                variant={previewTab === "restock" ? "default" : "outline"}
                size="sm"
                onClick={() => setPreviewTab("restock")}
              >
                Smart Restock Engine
              </Button>
            </div>

            <Card className="overflow-hidden border-border shadow-xl">
              <div className="flex items-center justify-between border-b border-border bg-muted/60 px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-red-400" />
                  <span className="h-3 w-3 rounded-full bg-amber-400" />
                  <span className="h-3 w-3 rounded-full bg-emerald-400" />
                  <span className="ml-2 text-xs font-mono text-muted-foreground">
                    app.shelfsense / dashboard / {previewTab}
                  </span>
                </div>
                <Badge variant="secondary" className="text-[11px]">
                  Sample Preview Data
                </Badge>
              </div>

              <CardContent className="p-6 sm:p-8 bg-card">
                {previewTab === "overview" && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      {[
                        { label: "Total Products", value: "32 SKUs", note: "6 categories" },
                        { label: "Inventory Value", value: "$34,820", note: "At cost basis" },
                        { label: "Low Stock Alerts", value: "9 SKUs", note: "Reorder review" },
                        { label: "90-Day Revenue", value: "$186,450", note: "+14.2% trend" },
                      ].map((kpi) => (
                        <div
                          key={kpi.label}
                          className="rounded-xl border border-border bg-background/60 p-4"
                        >
                          <p className="text-xs font-medium text-muted-foreground">
                            {kpi.label}
                          </p>
                          <p className="mt-1.5 text-2xl font-bold text-foreground">
                            {kpi.value}
                          </p>
                          <p className="mt-1 text-xs text-primary">{kpi.note}</p>
                        </div>
                      ))}
                    </div>
                    <div className="grid md:grid-cols-3 gap-4">
                      <div className="md:col-span-2 rounded-xl border border-border p-4 bg-background/40">
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-sm font-semibold">
                            Monthly Revenue &amp; Unit Velocity
                          </span>
                          <Badge variant="success">Live Sync</Badge>
                        </div>
                        <div className="flex items-end gap-3 h-36 pt-4">
                          {[48, 62, 55, 74, 83, 96].map((h, i) => (
                            <div
                              key={i}
                              className="flex-1 flex flex-col items-center gap-1.5"
                            >
                              <div
                                className="w-full rounded-t-md bg-gradient-to-t from-blue-600 to-sky-400 transition-all duration-300"
                                style={{ height: `${h}%` }}
                              />
                              <span className="text-[11px] text-muted-foreground">
                                M{i + 1}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="rounded-xl border border-border p-4 bg-background/40 space-y-3">
                        <span className="text-sm font-semibold block">
                          Top Alerts
                        </span>
                        {[
                          { name: "USB-C 8-in-1 Hub", status: "Out of Stock", tone: "destructive" as const },
                          { name: "Wireless Mouse", status: "12 left (Low)", tone: "warning" as const },
                          { name: "LED Monitor Light Bar", status: "11 left (Low)", tone: "warning" as const },
                        ].map((a) => (
                          <div
                            key={a.name}
                            className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2 text-xs"
                          >
                            <span className="font-medium truncate mr-2">
                              {a.name}
                            </span>
                            <Badge variant={a.tone}>{a.status}</Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {previewTab === "forecasting" && (
                  <div className="grid md:grid-cols-3 gap-6 items-center">
                    <div className="md:col-span-2 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-base font-semibold">
                            Wireless Mouse (EL-WM-101) — Ensemble Forecast
                          </h3>
                          <p className="text-xs text-muted-foreground">
                            Double Exponential Smoothing + Weighted Moving Average
                          </p>
                        </div>
                        <Badge variant="info">89.4% Est. Accuracy</Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="rounded-lg border border-border p-3">
                          <span className="text-xs text-muted-foreground">Next 7 Days (Est.)</span>
                          <p className="text-xl font-bold mt-1">35 units</p>
                        </div>
                        <div className="rounded-lg border border-border p-3">
                          <span className="text-xs text-muted-foreground">Next 30 Days (Est.)</span>
                          <p className="text-xl font-bold mt-1">152 units</p>
                        </div>
                        <div className="rounded-lg border border-border p-3">
                          <span className="text-xs text-muted-foreground">Trend Slope</span>
                          <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                            +Rising
                          </p>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground bg-muted/60 rounded-lg p-3">
                        Statistical Estimate Disclaimer: Forecasts are modeled from 60–90 days of historical sales velocity and weekday seasonality, not guaranteed sales.
                      </p>
                    </div>
                    <div className="rounded-xl border border-border p-4 bg-background/50 space-y-3">
                      <h4 className="text-sm font-semibold">Weekday Seasonality Index</h4>
                      {[
                        { day: "Mon", pct: 68 },
                        { day: "Wed", pct: 74 },
                        { day: "Fri", pct: 95 },
                        { day: "Sat", pct: 98 },
                      ].map((row) => (
                        <div key={row.day} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span>{row.day}</span>
                            <span className="font-mono">{(row.pct / 80).toFixed(2)}x</span>
                          </div>
                          <div className="h-2 rounded-full bg-muted overflow-hidden">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${row.pct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {previewTab === "restock" && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <h3 className="text-base font-semibold">
                          Transparent Restock Calculation Example
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Formula: Recommended Qty = max(0, Target Stock [7d Demand + Safety Stock + Lead-Time Buffer] - Current Stock)
                        </p>
                      </div>
                      <Badge variant="destructive">Priority: Critical</Badge>
                    </div>
                    <div className="rounded-xl border border-border p-5 bg-background/60 grid sm:grid-cols-5 gap-4 text-center sm:text-left">
                      <div>
                        <span className="text-xs text-muted-foreground">Product</span>
                        <p className="font-semibold mt-1">Wireless Mouse</p>
                      </div>
                      <div>
                        <span className="text-xs text-muted-foreground">Current Stock</span>
                        <p className="font-semibold mt-1 text-amber-600 dark:text-amber-400">
                          12 units
                        </p>
                      </div>
                      <div>
                        <span className="text-xs text-muted-foreground">7-Day Forecast</span>
                        <p className="font-semibold mt-1">35 units</p>
                      </div>
                      <div>
                        <span className="text-xs text-muted-foreground">Safety Stock</span>
                        <p className="font-semibold mt-1">10 units</p>
                      </div>
                      <div>
                        <span className="text-xs text-muted-foreground">Recommended Order</span>
                        <p className="font-bold text-lg text-primary mt-0.5">
                          33 units
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Product Features Section */}
        <section id="features" className="py-16 sm:py-24">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <Badge variant="default" className="mb-3">
                Platform Capabilities
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Everything Retailers Need in One Platform
              </h2>
              <p className="mt-3 text-muted-foreground">
                From daily POS stock updates to multi-algorithm demand forecasting and vendor purchase tracking.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <Card
                    key={feat.title}
                    className="group hover:border-primary/40 hover:shadow-md transition-all duration-200"
                  >
                    <CardHeader>
                      <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
                        <Icon className="h-5 w-5" />
                      </div>
                      <CardTitle>{feat.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {feat.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="py-16 sm:py-20 bg-muted/30 border-y border-border/60">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <Badge variant="info" className="mb-3">
                Workflow
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                How ShelfSense Works
              </h2>
              <p className="mt-3 text-muted-foreground">
                Four connected stages keep your shelves balanced without manual spreadsheets.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS.map((item) => (
                <Card key={item.step} className="relative">
                  <CardHeader>
                    <span className="font-mono text-3xl font-extrabold text-primary/25">
                      {item.step}
                    </span>
                    <CardTitle className="mt-2">{item.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {item.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {BENEFITS.map((b) => (
                <div
                  key={b.label}
                  className="rounded-2xl border border-border bg-card p-6 text-center shadow-xs"
                >
                  <p className="text-4xl font-extrabold text-primary">{b.metric}</p>
                  <p className="mt-2 font-semibold text-foreground">{b.label}</p>
                  <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                    {b.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Demo Testimonials Section */}
        <section className="py-16 sm:py-20 bg-muted/30 border-y border-border/60">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <Badge variant="warning" className="mb-3">
                Illustrative Demo Testimonials
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Built Around Real Retail Workflows
              </h2>
              <p className="mt-3 text-sm text-muted-foreground">
                Note: The cards below are clearly labeled demo testimonials illustrating target SMB retail use cases.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {DEMO_TESTIMONIALS.map((t) => (
                <Card key={t.author} className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="flex items-center justify-between mb-2">
                      <Badge variant="secondary" className="text-[11px]">
                        {t.badge}
                      </Badge>
                      <Layers className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <p className="text-sm text-foreground leading-relaxed italic">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                  </CardHeader>
                  <CardContent className="pt-2 border-t border-border/60">
                    <p className="text-sm font-semibold">{t.author}</p>
                    <p className="text-xs text-muted-foreground">{t.role}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ Section */}
        <section id="faq" className="py-16 sm:py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-10">
              <Badge variant="default" className="mb-3">
                FAQ
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight">
                Frequently Asked Questions
              </h2>
            </div>

            <div className="space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={item.q}
                    className="rounded-xl border border-border bg-card overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between px-5 py-4 text-left font-medium text-sm sm:text-base hover:bg-muted/40 transition-colors cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
                          isOpen && "rotate-180"
                        )}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-muted-foreground leading-relaxed border-t border-border/50 pt-3">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Contact & Support Section */}
        <section
          id="contact"
          className="py-16 sm:py-20 bg-muted/30 border-t border-border/60"
        >
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <Badge variant="info" className="mb-3">
                Contact &amp; Support
              </Badge>
              <h2 className="text-3xl font-bold tracking-tight">
                Developer &amp; Technical Support
              </h2>
              <p className="mt-3 text-muted-foreground text-sm sm:text-base">
                Need help configuring ShelfSense, integrating MongoDB Atlas, or customizing forecasting rules? Reach out directly.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              <Card>
                <CardHeader>
                  <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-2">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base">Developer</CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-1">
                  <p className="font-semibold text-foreground">
                    {siteConfig.developer.name}
                  </p>
                  <p className="text-muted-foreground">
                    {siteConfig.developer.role}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-2">
                    <Mail className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base">Email Support</CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-1.5">
                  <a
                    href={siteConfig.developer.emailHref}
                    className="font-medium text-primary hover:underline break-all"
                  >
                    {siteConfig.developer.email}
                  </a>
                  <p className="text-xs text-muted-foreground">
                    Response time: {siteConfig.support.responseTime}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-2">
                    <Phone className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base">Phone &amp; Hours</CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-1.5">
                  <a
                    href={siteConfig.developer.mobileHref}
                    className="font-medium text-primary hover:underline block"
                  >
                    {siteConfig.developer.mobile}
                  </a>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {siteConfig.support.hours}
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      {/* Professional Footer */}
      <footer className="border-t border-border bg-card text-card-foreground">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-4">
            <div className="md:col-span-2 space-y-3">
              <BrandLogo href="/" size="md" showSubtitle />
              <p className="text-sm text-muted-foreground max-w-md">
                {siteConfig.tagline}. Built with Next.js App Router, TypeScript, MongoDB, and transparent statistical demand forecasting.
              </p>
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1 text-xs font-medium">
                <PackageCheck className="h-3.5 w-3.5 text-primary" />
                Developed by {siteConfig.developer.name}
              </div>
            </div>

            <div className="space-y-2.5 text-sm">
              <h3 className="font-semibold text-foreground">Platform</h3>
              <ul className="space-y-2 text-muted-foreground">
                <li>
                  <Link href="/dashboard" className="hover:text-foreground">
                    Analytics Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard/inventory" className="hover:text-foreground">
                    Inventory Management
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard/forecasting" className="hover:text-foreground">
                    Demand Forecasting
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard/restock" className="hover:text-foreground">
                    AI Restock Advisor
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5 text-sm">
              <h3 className="font-semibold text-foreground">Contact &amp; Support</h3>
              <ul className="space-y-2 text-muted-foreground">
                <li className="text-foreground font-medium">
                  {siteConfig.developer.name}
                </li>
                <li>
                  <a
                    href={siteConfig.developer.emailHref}
                    className="hover:text-primary break-all"
                  >
                    {siteConfig.developer.email}
                  </a>
                </li>
                <li>
                  <a
                    href={siteConfig.developer.mobileHref}
                    className="hover:text-primary"
                  >
                    {siteConfig.developer.mobile}
                  </a>
                </li>
                <li className="text-xs flex items-center gap-1.5">
                  <BellRing className="h-3.5 w-3.5 text-primary" />
                  {siteConfig.support.hours}
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-border pt-6 text-xs text-muted-foreground">
            <p>
              &copy; {new Date().getFullYear()} {siteConfig.appName}. Developed by{" "}
              <span className="font-semibold text-foreground">
                {siteConfig.developer.name}
              </span>
              .
            </p>
            <div className="flex items-center gap-4">
              <a
                href={siteConfig.developer.github}
                target="_blank"
                rel="noreferrer"
                className="hover:text-foreground"
              >
                GitHub Repository
              </a>
              <Link href="/login" className="hover:text-foreground">
                Sign In
              </Link>
              <Link href="/signup" className="hover:text-foreground">
                Create Account
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
