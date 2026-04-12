"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

export function AuthPanel() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const configured =
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    const client = getSupabaseBrowserClient();
    if (!client) {
      setMessage("Supabase is not configured in this environment.");
      return;
    }
    setLoading(true);
    const { error } = await client.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    const next = searchParams.get("redirect") || "/dashboard";
    router.push(next);
    router.refresh();
  }

  async function signUp() {
    setMessage(null);
    const client = getSupabaseBrowserClient();
    if (!client) {
      setMessage("Supabase is not configured in this environment.");
      return;
    }
    setLoading(true);
    const { error } = await client.auth.signUp({ email, password });
    setLoading(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    setMessage("Check your email to confirm, then sign in.");
  }

  if (!configured) {
    return (
      <div className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
        Add <code className="rounded bg-muted px-1">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
        <code className="rounded bg-muted px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to{" "}
        <code className="rounded bg-muted px-1">.env.local</code> to enable sign-in.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <h2 className="text-sm font-semibold">Account</h2>
      <p className="mt-1 text-xs text-muted-foreground">
        Sign in to access the pipeline dashboard (Maps → AI → CSV).
      </p>
      <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={signIn}>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="auth-email">Email</Label>
          <Input
            id="auth-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="auth-password">Password</Label>
          <Input
            id="auth-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        {message ? (
          <p className="text-sm text-muted-foreground sm:col-span-2">{message}</p>
        ) : null}
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button type="submit" disabled={loading}>
            Sign in
          </Button>
          <Button type="button" variant="secondary" disabled={loading} onClick={signUp}>
            Sign up
          </Button>
        </div>
      </form>
    </div>
  );
}
