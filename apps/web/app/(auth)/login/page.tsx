"use client";

import { useState } from "react";
import Link from "next/link";
import { Zap, ArrowRight, Loader2 } from "lucide-react";
import { signIn } from "@/lib/auth";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const result = await signIn(email, password);

    if (!result.success) {
      setError(result.error ?? "Authentication failed");
      setLoading(false);
      return;
    }

    router.push(result.redirectTo ?? "/dashboard");
    router.refresh();
  };

  return (
    <div className="w-full max-w-md px-6">
      <div className="glass-panel p-8">
        {/* Logo */}
        <div className="mb-8 flex items-center justify-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-voltage">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-semibold tracking-tight">
            CampaignOS
          </span>
        </div>

        {/* Heading */}
        <h1 className="mb-2 text-center text-2xl font-semibold">
          Welcome back
        </h1>
        <p className="mb-8 text-center text-sm text-muted-text">
          Sign in to your intelligence command center
        </p>

        {/* Error */}
        {error && (
          <div className="mb-4 rounded-lg border border-alert/30 bg-alert/10 px-4 py-3 text-sm text-alert">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="mb-1.5 block text-xs font-medium text-muted-text"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@agency.com"
              required
              className="flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-4 py-2 text-sm text-platinum placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-voltage/40 focus:border-voltage/40 transition-all"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-medium text-muted-text"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="flex h-10 w-full rounded-lg border border-voltage/15 bg-ink-surface px-4 py-2 text-sm text-platinum placeholder:text-muted-text focus:outline-none focus:ring-2 focus:ring-voltage/40 focus:border-voltage/40 transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-voltage text-sm font-medium text-white transition-all hover:bg-voltage-hover hover:shadow-lg hover:shadow-voltage/20 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <>
                Sign In
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-muted-text">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="text-voltage hover:underline underline-offset-4"
          >
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
