"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    router.push("/");
    router.refresh();
  };

  const handleOAuth = async (provider: "github" | "google") => {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/` },
    });
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <h1
        className="text-2xl font-bold mb-8 text-center"
        style={{ color: "var(--color-accent)" }}
      >
        sign in
      </h1>

      <form onSubmit={handleLogin} className="flex flex-col gap-4">
        <input
          type="email"
          placeholder="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className="rounded-lg px-4 py-3 text-sm outline-none border transition-colors focus:border-current"
          style={{
            backgroundColor: "var(--color-bg-secondary)",
            color: "var(--color-text)",
            borderColor: "var(--color-border)",
          }}
        />
        <input
          type="password"
          placeholder="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          className="rounded-lg px-4 py-3 text-sm outline-none border transition-colors focus:border-current"
          style={{
            backgroundColor: "var(--color-bg-secondary)",
            color: "var(--color-text)",
            borderColor: "var(--color-border)",
          }}
        />

        {error && (
          <p className="text-sm" style={{ color: "var(--color-error)" }}>
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="rounded-lg px-4 py-3 text-sm font-medium transition-opacity hover:opacity-80 disabled:opacity-50 cursor-pointer"
          style={{
            backgroundColor: "var(--color-accent)",
            color: "var(--color-bg)",
          }}
        >
          {loading ? "signing in..." : "sign in"}
        </button>
      </form>

      <div className="flex items-center gap-3 my-6">
        <div className="flex-1 h-px" style={{ backgroundColor: "var(--color-border)" }} />
        <span className="text-xs" style={{ color: "var(--color-text-secondary)" }}>or</span>
        <div className="flex-1 h-px" style={{ backgroundColor: "var(--color-border)" }} />
      </div>

      <div className="flex flex-col gap-3">
        <button
          onClick={() => handleOAuth("github")}
          className="rounded-lg px-4 py-3 text-sm font-medium border transition-opacity hover:opacity-80 cursor-pointer"
          style={{
            backgroundColor: "var(--color-bg-secondary)",
            color: "var(--color-text)",
            borderColor: "var(--color-border)",
          }}
        >
          continue with GitHub
        </button>
        <button
          onClick={() => handleOAuth("google")}
          className="rounded-lg px-4 py-3 text-sm font-medium border transition-opacity hover:opacity-80 cursor-pointer"
          style={{
            backgroundColor: "var(--color-bg-secondary)",
            color: "var(--color-text)",
            borderColor: "var(--color-border)",
          }}
        >
          continue with Google
        </button>
      </div>

      <p
        className="text-sm text-center mt-6"
        style={{ color: "var(--color-text-secondary)" }}
      >
        don&apos;t have an account?{" "}
        <Link
          href="/signup"
          className="font-medium"
          style={{ color: "var(--color-accent)" }}
        >
          sign up
        </Link>
      </p>
    </div>
  );
}
