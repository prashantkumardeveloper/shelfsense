"use client";

import * as React from "react";
import { Download, FileSpreadsheet, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type ReportType = "inventory" | "sales" | "forecast" | "restock" | "revenue";

const REPORT_TABS: { value: ReportType; label: string; desc: string }[] = [
  {
    value: "inventory",
    label: "Inventory Report",
    desc: "Current stock valuation, safety buffers, and SKU status across categories.",
  },
  {
    value: "sales",
    label: "Sales Report",
    desc: "Detailed order log with unit prices, revenue totals, and sales channels.",
  },
  {
    value: "forecast",
    label: "Demand Forecast Report",
    desc: "7-day and 30-day statistical demand estimates with accuracy metrics.",
  },
  {
    value: "restock",
    label: "Restock Report",
    desc: "Prioritized purchase order recommendations and reorder points.",
  },
  {
    value: "revenue",
    label: "Revenue Report",
    desc: "Product-wise gross revenue, estimated COGS, gross profit, and margin %.",
  },
];

interface ReportPayload {
  type: ReportType;
  headers: string[];
  records: Record<string, unknown>[];
  generatedAt: string;
}

export default function ReportsPage() {
  const [activeTab, setActiveTab] = React.useState<ReportType>("inventory");
  const [report, setReport] = React.useState<ReportPayload | null>(null);
  const [loading, setLoading] = React.useState(true);

  const loadReport = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reports?type=${activeTab}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        toast.error("Failed to generate report");
        return;
      }
      setReport(await res.json());
    } catch {
      toast.error("Unable to reach reports service");
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  React.useEffect(() => {
    let active = true;
    fetch(`/api/reports?type=${activeTab}`, { cache: "no-store" })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          toast.error("Failed to generate report");
          return;
        }
        const json = await res.json();
        if (active) setReport(json);
      })
      .catch(() => {
        if (active) toast.error("Unable to reach reports service");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab]);

  function handleExportCsv() {
    const anchor = document.createElement("a");
    anchor.href = `/api/reports?type=${activeTab}&format=csv`;
    anchor.download = `shelfsense-${activeTab}-report.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    toast.success(`Exporting ${activeTab} CSV report...`);
  }

  const currentMeta = REPORT_TABS.find((t) => t.value === activeTab)!;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Reports &amp; Analytics
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Inspect live operational reports and export spreadsheet-ready CSV files.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={loadReport}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Button onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as ReportType)}
      >
        <TabsList className="w-full justify-start overflow-x-auto">
          {REPORT_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-primary" />
                {currentMeta.label}
              </CardTitle>
              <CardDescription className="mt-1">
                {currentMeta.desc}
              </CardDescription>
            </div>
            {report && (
              <span className="text-xs text-muted-foreground">
                Showing {Math.min(50, report.records.length)} of{" "}
                {report.records.length} rows
              </span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3 py-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : !report || report.records.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              No records available for this report.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  {report.headers.map((h) => (
                    <TableHead key={h}>{h}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.records.slice(0, 50).map((row, idx) => (
                  <TableRow key={idx}>
                    {Object.values(row).map((val, colIdx) => (
                      <TableCell key={colIdx} className="text-xs sm:text-sm">
                        {String(val ?? "—")}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
