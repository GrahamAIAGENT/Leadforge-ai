"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { LeadProfile } from "@/types/lead";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

type LeadRow = {
  id: string;
  created_at: string;
  input: Record<string, unknown>;
  profile: LeadProfile;
  localOnly?: boolean;
};

function FieldList({
  entries,
}: {
  entries: { label: string; value: string | string[] }[];
}) {
  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      {entries.map((e) => (
        <div key={e.label} className="rounded-lg border border-border/80 bg-muted/30 p-3">
          <dt className="text-xs font-medium text-muted-foreground">{e.label}</dt>
          <dd className="mt-1 text-sm text-foreground">
            {Array.isArray(e.value) ? (
              e.value.length ? (
                <ul className="list-inside list-disc space-y-1">
                  {e.value.map((v) => (
                    <li key={v}>{v}</li>
                  ))}
                </ul>
              ) : (
                <span className="text-muted-foreground">—</span>
              )
            ) : e.value ? (
              e.value
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function LeadCard({ row }: { row: LeadRow }) {
  const p = row.profile;
  const conf = Number.parseInt(p.confidence_score, 10);
  const intentColor =
    p.intent.score === "High"
      ? "bg-emerald-600/15 text-emerald-800 dark:text-emerald-200"
      : p.intent.score === "Medium"
        ? "bg-amber-600/15 text-amber-900 dark:text-amber-100"
        : "bg-muted text-muted-foreground";

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-border/80 bg-card">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle className="text-lg">
              {p.contact.name || "Unknown contact"}
            </CardTitle>
            <CardDescription className="mt-1">
              {p.company.name || p.company.domain || "Company unknown"} ·{" "}
              {new Date(row.created_at).toLocaleString()}
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">Score {p.lead_score}</Badge>
            <Badge variant="outline">Confidence {Number.isNaN(conf) ? "—" : conf}</Badge>
            <Badge className={cn("border-0", intentColor)}>{p.intent.score} intent</Badge>
          </div>
        </div>
        {p.low_confidence_fields?.length ? (
          <p className="text-xs text-amber-700 dark:text-amber-300">
            Low confidence: {p.low_confidence_fields.join(", ")}
          </p>
        ) : null}
      </CardHeader>
      <CardContent className="pt-4">
        <Tabs defaultValue="contact">
          <TabsList className="mb-3 w-full justify-start overflow-x-auto">
            <TabsTrigger value="contact">Contact</TabsTrigger>
            <TabsTrigger value="company">Company</TabsTrigger>
            <TabsTrigger value="insights">Insights</TabsTrigger>
            <TabsTrigger value="outreach">Outreach</TabsTrigger>
            <TabsTrigger value="json">JSON</TabsTrigger>
          </TabsList>
          <TabsContent value="contact">
            <FieldList
              entries={[
                { label: "Name", value: p.contact.name },
                { label: "Title", value: p.contact.title },
                { label: "Email", value: p.contact.email },
                { label: "Phone", value: p.contact.phone },
                { label: "LinkedIn", value: p.contact.linkedin },
                { label: "Other profiles", value: p.contact.other_profiles },
              ]}
            />
          </TabsContent>
          <TabsContent value="company">
            <FieldList
              entries={[
                { label: "Company", value: p.company.name },
                { label: "Domain", value: p.company.domain },
                { label: "Industry", value: p.company.industry },
                { label: "Size", value: p.company.size },
                { label: "Revenue", value: p.company.revenue },
                { label: "HQ / location", value: p.company.location },
                { label: "Tech stack", value: p.company.tech_stack },
              ]}
            />
          </TabsContent>
          <TabsContent value="insights" className="space-y-4">
            <p className="text-sm leading-relaxed text-foreground">{p.insights.summary}</p>
            <FieldList
              entries={[
                { label: "Pain points", value: p.insights.pain_points },
                { label: "Goals", value: p.insights.goals },
                { label: "Recent news", value: p.insights.recent_news },
                { label: "Competitors", value: p.insights.competitors },
              ]}
            />
            <FieldList
              entries={[
                { label: "Intent signals", value: p.intent.signals },
                { label: "Scoring rationale", value: p.scoring_rationale },
              ]}
            />
          </TabsContent>
          <TabsContent value="outreach" className="space-y-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Angle</p>
              <p className="text-sm">{p.outreach.angle}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Message</p>
              <pre className="mt-1 whitespace-pre-wrap rounded-lg border border-border bg-muted/40 p-3 text-sm">
                {p.outreach.message}
              </pre>
            </div>
          </TabsContent>
          <TabsContent value="json">
            <pre className="max-h-[420px] overflow-auto rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed">
              {JSON.stringify(p, null, 2)}
            </pre>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function profileToCsvLine(p: LeadProfile): string {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const cells = [
    p.contact.name,
    p.contact.title,
    p.contact.email,
    p.contact.phone,
    p.contact.linkedin,
    p.company.name,
    p.company.domain,
    p.company.industry,
    p.intent.score,
    String(p.lead_score),
    p.confidence_score,
    p.insights.summary.replace(/\s+/g, " ").slice(0, 500),
  ];
  return cells.map((c) => esc(c ?? "")).join(",");
}

export function LeadDashboard({ embed = false }: { embed?: boolean }) {
  const [raw, setRaw] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [domain, setDomain] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [bulk, setBulk] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serverRows, setServerRows] = useState<LeadRow[]>([]);
  const [localRows, setLocalRows] = useState<LeadRow[]>([]);
  const [intentFilter, setIntentFilter] = useState<"all" | "Low" | "Medium" | "High">(
    "all"
  );
  const [minConfidence, setMinConfidence] = useState(0);

  const loadLeads = useCallback(async () => {
    const res = await fetch("/api/enrich-leads");
    const data = await res.json();
    if (data.leads) {
      setServerRows(
        (data.leads as LeadRow[]).map((r) => ({
          ...r,
          profile: r.profile as LeadProfile,
          localOnly: false,
        }))
      );
    }
  }, []);

  useEffect(() => {
    void loadLeads();
  }, [loadLeads]);

  const rows = useMemo(() => {
    const merged = [...localRows, ...serverRows];
    merged.sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    return merged;
  }, [localRows, serverRows]);

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      const p = r.profile;
      if (intentFilter !== "all" && p.intent.score !== intentFilter) return false;
      const c = Number.parseInt(p.confidence_score, 10);
      if (!Number.isNaN(c) && c < minConfidence) return false;
      return true;
    });
  }, [rows, intentFilter, minConfidence]);

  async function runEnrich(body: Record<string, string | undefined>) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/enrich", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Enrich failed");
      if (data.persisted) {
        await loadLeads();
      } else if (data.profile) {
        const row: LeadRow = {
          id: data.id ?? crypto.randomUUID(),
          created_at: new Date().toISOString(),
          input: body,
          profile: data.profile as LeadProfile,
          localOnly: true,
        };
        setLocalRows((prev) => [row, ...prev.filter((r) => r.id !== row.id)]);
      }
      setRaw("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await runEnrich({
      raw: raw || undefined,
      name: name || undefined,
      email: email || undefined,
      company: company || undefined,
      domain: domain || undefined,
      linkedin: linkedin || undefined,
    });
  }

  async function handleBulk() {
    const lines = bulk
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return;
    setLoading(true);
    setError(null);
    try {
      for (const line of lines) {
        const res = await fetch("/api/enrich", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ raw: line }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `Failed: ${line}`);
        if (!data.persisted && data.profile) {
          const row: LeadRow = {
            id: data.id ?? crypto.randomUUID(),
            created_at: new Date().toISOString(),
            input: { raw: line },
            profile: data.profile as LeadProfile,
            localOnly: true,
          };
          setLocalRows((prev) => [row, ...prev.filter((r) => r.id !== row.id)]);
        }
      }
      setBulk("");
      await loadLeads();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Bulk failed");
    } finally {
      setLoading(false);
    }
  }

  function exportCsv() {
    const header =
      "name,title,email,phone,linkedin,company,domain,industry,intent,lead_score,confidence,summary";
    const lines = filtered.map((r) => profileToCsvLine(r.profile));
    const blob = new Blob([[header, ...lines].join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `leadforge-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className={cn("mx-auto w-full max-w-5xl px-4 py-8", embed && "max-w-full py-4")}>
      {!embed && (
        <header className="mb-8 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            LeadForge AI
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">Lead intelligence dashboard</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Enrich a lead from a single line or structured fields. Results are merged from your
            configured APIs, synthesized with OpenAI, and stored in Supabase when credentials are
            present.
          </p>
        </header>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>New lead</CardTitle>
            <CardDescription>
              Paste anything: name, email, domain, or LinkedIn URL. Optional structured fields
              override parsed values.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="raw">Free-form input</Label>
                <Textarea
                  id="raw"
                  rows={3}
                  placeholder='e.g. "Jane Doe, VP Sales at Acme" or acme.com or linkedin.com/in/janedoe'
                  value={raw}
                  onChange={(e) => setRaw(e.target.value)}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="company">Company</Label>
                  <Input id="company" value={company} onChange={(e) => setCompany(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="domain">Domain</Label>
                  <Input id="domain" value={domain} onChange={(e) => setDomain(e.target.value)} />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="linkedin">LinkedIn URL</Label>
                  <Input
                    id="linkedin"
                    value={linkedin}
                    onChange={(e) => setLinkedin(e.target.value)}
                    placeholder="https://www.linkedin.com/in/..."
                  />
                </div>
              </div>
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
              <Button type="submit" disabled={loading}>
                {loading ? "Enriching…" : "Enrich & save"}
              </Button>
            </form>

            <div className="mt-8 space-y-2 border-t border-border pt-6">
              <Label htmlFor="bulk">Bulk (one lead per line)</Label>
              <Textarea
                id="bulk"
                rows={4}
                placeholder={"john@acme.com\nhttps://linkedin.com/in/jane\nBigCo, bigco.com"}
                value={bulk}
                onChange={(e) => setBulk(e.target.value)}
              />
              <Button type="button" variant="secondary" disabled={loading} onClick={handleBulk}>
                Run bulk enrichment
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Filters & export</CardTitle>
            <CardDescription>Narrow saved leads, then export CSV for CRM workflows.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="intent">Intent</Label>
                <select
                  id="intent"
                  className="flex h-9 w-full rounded-lg border border-input bg-transparent px-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  value={intentFilter}
                  onChange={(e) =>
                    setIntentFilter(e.target.value as typeof intentFilter)
                  }
                >
                  <option value="all">All</option>
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="minconf">Min confidence (0–100)</Label>
                <Input
                  id="minconf"
                  type="number"
                  min={0}
                  max={100}
                  value={minConfidence}
                  onChange={(e) => setMinConfidence(Number(e.target.value) || 0)}
                />
              </div>
            </div>
            <Button type="button" variant="outline" onClick={exportCsv}>
              Export filtered CSV ({filtered.length})
            </Button>
            <p className="text-xs text-muted-foreground">
              Embed this view in another site with an iframe pointing to{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-[11px]">/embed</code>.
            </p>
          </CardContent>
        </Card>
      </div>

      <section className="mt-10 space-y-4">
        <h2 className="text-lg font-semibold">Saved leads</h2>
        {filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No leads match filters yet. Run an enrichment to populate Supabase (or check API keys).
          </p>
        ) : (
          <div className="space-y-6">
            {filtered.map((row) => (
              <LeadCard key={row.id} row={row} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
