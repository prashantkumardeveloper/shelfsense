import { Badge } from "@/components/ui/badge";
import type { StockStatus } from "@/types";

export function StockStatusBadge({ status }: { status: StockStatus }) {
  if (status === "OUT_OF_STOCK") {
    return <Badge variant="destructive">Out of Stock</Badge>;
  }
  if (status === "LOW_STOCK") {
    return <Badge variant="warning">Low Stock</Badge>;
  }
  return <Badge variant="success">In Stock</Badge>;
}
