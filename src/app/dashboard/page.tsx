import { Suspense } from "react";
import Dashboard from "@/components/Dashboard";

/**
 * Pipeline dashboard: auth required (middleware). Uses session user for /api/run, /api/leads, /api/export.
 */
export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading…</div>}>
      <Dashboard />
    </Suspense>
  );
}
