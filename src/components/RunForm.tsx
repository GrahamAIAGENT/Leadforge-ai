"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type RunFinished =
  | {
      ok: true;
      scraped: number;
      qualified: number;
      saved: number;
      warning?: string;
    }
  | { ok: false; message: string };

type Props = {
  onRunSuccess: () => Promise<void> | void;
  onRunFinished?: (result: RunFinished) => void;
};

export default function RunForm({ onRunSuccess, onRunFinished }: Props) {
  const [query, setQuery] = useState("roofing contractor");
  const [location, setLocation] = useState("Kentucky");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRun(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, location }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Run failed";
        setError(msg);
        onRunFinished?.({ ok: false, message: msg });
        return;
      }
      setError(null);
      onRunFinished?.({
        ok: true,
        scraped: data.scraped ?? 0,
        qualified: data.qualified ?? 0,
        saved: data.saved ?? 0,
        warning: data.warning,
      });
      await onRunSuccess();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Run failed";
      setError(msg);
      onRunFinished?.({ ok: false, message: msg });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleRun} className="mt-6 max-w-xl space-y-4">
      <div className="space-y-2">
        <Label htmlFor="query">Search query</Label>
        <Input
          id="query"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. roofing contractor"
          disabled={loading}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="location">Location</Label>
        <Input
          id="location"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="e.g. Kentucky"
          disabled={loading}
        />
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <Button type="submit" disabled={loading}>
        {loading ? "Running…" : "Run lead generation"}
      </Button>
    </form>
  );
}
