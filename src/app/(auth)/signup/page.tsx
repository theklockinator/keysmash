"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (username.length < 3 || username.length > 20) {
      setError("username must be 3-20 characters");
      setLoading(false);
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      setError("username can only contain letters, numbers, and underscores");
      setLoading(false);
      return;
    }

    try {
      const supabase = createClient();

      const { data: existingUser } = await supabase
        .from("profiles")
        .select("username")
        .eq("username", username.toLowerCase())
        .single();

      if (existingUser) {
        setError("username already taken");
        setLoading(false);
        return;
      }

      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { username: username.toLowerCase() },
        },
      });

      if (error) {
        setError(error.message);
        setLoading(false);
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("unable to connect to server — check your connection and try again");
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <h1
        className="text-2xl font-bold mb-8 text-center"
        style={{ color: "var(--color-accent)" }}
      >
        create account
      </h1>

      <form onSubmit={handleSignup} className="flex flex-col gap-4">
        <input
          type="text"
          placeholder="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          className="rounded-lg px-4 py-3 text-sm outline-none border transition-colors focus:border-current"
          style={{
            backgroundColor: "var(--color-bg-secondary)",
            color: "var(--color-text)",
            borderColor: "var(--color-border)",
          }}
        />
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
          placeholder="password (min 6 characters)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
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
          {loading ? "creating account..." : "create account"}
        </button>
      </form>

      <p
        className="text-sm text-center mt-6"
        style={{ color: "var(--color-text-secondary)" }}
      >
        already have an account?{" "}
        <Link
          href="/login"
          className="font-medium"
          style={{ color: "var(--color-accent)" }}
        >
          sign in
        </Link>
      </p>
    </div>
  );
}
