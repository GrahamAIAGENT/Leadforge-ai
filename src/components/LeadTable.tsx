"use client";

import type { PipelineLeadRow } from "@/types/pipeline";
import { Button } from "@/components/ui/button";

type Props = {
  leads: PipelineLeadRow[];
};

export default function LeadTable({ leads }: Props) {
  function downloadCsv() {
    window.location.href = "/api/export";
  }

  return (
    <div className="mt-8">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">Pipeline leads</h2>
        <Button type="button" variant="outline" size="sm" onClick={downloadCsv}>
          Download CSV
        </Button>
      </div>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-border bg-muted/50">
            <tr>
              <th className="px-3 py-2 font-medium">Name</th>
              <th className="px-3 py-2 font-medium">Score</th>
              <th className="px-3 py-2 font-medium">Intent</th>
              <th className="px-3 py-2 font-medium">Outreach</th>
              <th className="px-3 py-2 font-medium">Phone</th>
              <th className="px-3 py-2 font-medium">Website</th>
            </tr>
          </thead>
          <tbody>
            {leads?.length ? (
              leads.map((lead) => (
                <tr key={lead.id} className="border-b border-border/80 last:border-0">
                  <td className="px-3 py-2 align-top">{lead.name}</td>
                  <td className="px-3 py-2 align-top">{lead.lead_score ?? "—"}</td>
                  <td className="px-3 py-2 align-top">{lead.intent || "—"}</td>
                  <td className="max-w-md px-3 py-2 align-top text-muted-foreground">
                    {lead.outreach}
                  </td>
                  <td className="px-3 py-2 align-top">{lead.phone || "—"}</td>
                  <td className="px-3 py-2 align-top">
                    {lead.website ? (
                      <a
                        href={lead.website}
                        className="text-primary underline-offset-4 hover:underline"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Link
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-muted-foreground">
                  No leads yet. Run a search above.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
