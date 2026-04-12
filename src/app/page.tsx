import { Suspense } from "react";
import { AuthPanel } from "@/components/AuthPanel";
import { LeadDashboard } from "@/components/lead-dashboard";
import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl space-y-6 px-4 pt-8">
        <Suspense fallback={null}>
          <AuthPanel />
        </Suspense>
        <div className="flex flex-wrap gap-4 text-sm">
          <Link href="/dashboard" className="font-medium text-primary underline-offset-4 hover:underline">
            Pipeline dashboard (Maps scrape → AI)
          </Link>
          <Link href="/embed" className="text-muted-foreground underline-offset-4 hover:underline">
            Embed view
          </Link>
        </div>
      </div>
      <LeadDashboard />
    </main>
  );
}
