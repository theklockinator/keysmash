"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useAuthStore } from "@/stores/authStore";

const navLinks = [
  { href: "/ranked", label: "ranked" },
  { href: "/daily", label: "daily" },
  { href: "/practice", label: "practice" },
  { href: "/leaderboard", label: "leaderboard" },
  { href: "/stats", label: "stats" },
  { href: "/settings", label: "settings" },
];

export function Navbar() {
  const pathname = usePathname();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const initialize = useAuthStore((s) => s.initialize);
  const signOut = useAuthStore((s) => s.signOut);
  const initialized = useAuthStore((s) => s.initialized);

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <header className="w-full px-6 py-4">
      <nav className="max-w-5xl mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2 transition-opacity hover:opacity-80 shrink-0"
        >
          <span
            className="text-xl font-bold tracking-tight"
            style={{ color: "var(--color-accent)" }}
          >
            keysmash
          </span>
          <span
            className="hidden sm:inline text-[10px] px-1.5 py-0.5 rounded font-mono"
            style={{
              color: "var(--color-text-secondary)",
              backgroundColor: "var(--color-bg-secondary)",
              border: "1px solid var(--color-border)",
            }}
          >
            home
          </span>
        </Link>

        <div className="flex items-center gap-0.5 overflow-x-auto">
          {navLinks.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 whitespace-nowrap"
                style={{
                  color: active
                    ? "var(--color-accent)"
                    : "var(--color-text-secondary)",
                }}
              >
                {link.label}
              </Link>
            );
          })}

          <div
            className="w-px h-5 mx-1.5 shrink-0"
            style={{ backgroundColor: "var(--color-border)" }}
          />

          {initialized && !user && (
            <Link
              href="/login"
              className="px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 shrink-0"
              style={{
                backgroundColor: "var(--color-accent)",
                color: "var(--color-bg)",
              }}
            >
              sign in
            </Link>
          )}

          {initialized && user && (
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href={`/u/${profile?.username ?? ""}`}
                className="text-xs font-medium transition-opacity hover:opacity-80"
                style={{ color: "var(--color-text)" }}
              >
                {profile?.username ?? "user"}
              </Link>
              <button
                onClick={signOut}
                className="px-2 py-1 rounded-lg text-[11px] transition-opacity hover:opacity-80 cursor-pointer"
                style={{ color: "var(--color-text-secondary)" }}
              >
                out
              </button>
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
