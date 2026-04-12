"use client";

import { useCallback, useEffect, useState } from "react";
import type { PipelineLeadRow } from "@/types/pipeline";
import LeadTable from "@/components/LeadTable";
import RunForm, { type RunFinished } from "@/components/RunForm";

export default function Dashboard() {
  const [leads, setLeads] = useState<PipelineLeadRow[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [listLoading, setListLoading] = useState(true);
  const [runResult, setRunResult] = useState<RunFinished | null>(null);

  const fetchLeads = useCallback(async () => {
    setLoadError(null);
    setListLoading(true);
    try {
      const res = await fetch("/api/leads");
      const data = await res.json();
      if (!res.ok) {
        setLoadError(data.error || "Could not load leads");
        setLeads([]);
        return;
      }
      setLeads((data.leads ?? []) as PipelineLeadRow[]);
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLeads();
  }, [fetchLeads]);

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold tracking-tight">LeadForge AI</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Maps scrape → filter → AI enrich → save to Supabase (signed-in user only).{" "}
        <span className="text-foreground/80">Limit: 5 pipeline runs per day (UTC).</span>
      </p>
      <p className="mt-2 text-xs text-muted-foreground">
        <strong className="font-medium text-foreground">Free testing:</strong> set{" "}
        <code className="rounded bg-muted px-1">TEST_MODE=true</code> or{" "}
        <code className="rounded bg-muted px-1">SCRAPER_MOCK=true</code> in{" "}
        <code className="rounded bg-muted px-1">.env.local</code> — fixed demo leads, no Playwright, no
        OpenAI. Set both to <code className="rounded bg-muted px-1">false</code> for live mode.
      </p>

      {loadError ? (
        <p className="mt-4 text-sm text-destructive">{loadError}</p>
      ) : null}

      {runResult ? (
        <div
          className={`mt-4 rounded-lg border px-4 py-3 text-sm ${
            runResult.ok
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-950 dark:text-emerald-100"
              : "border-destructive/50 bg-destructive/10 text-destructive"
          }`}
        >
          {runResult.ok ? (
            <>
              <p className="font-medium">Run complete</p>
              <p className="mt-1 text-muted-foreground dark:text-emerald-100/90">
                Scraped {runResult.scraped}, qualified {runResult.qualified}, saved{" "}
                {runResult.saved}.
                {runResult.warning ? ` ${runResult.warning}` : ""}
              </p>
            </>
          ) : (
            <p className="font-medium">{runResult.message}</p>
          )}
        </div>
      ) : null}

      <RunForm onRunSuccess={fetchLeads} onRunFinished={setRunResult} />

      {listLoading ? (
        <p className="mt-8 text-sm text-muted-foreground">Loading leads…</p>
      ) : (
        <LeadTable leads={leads} />
      )}
    </div>
  );
}
