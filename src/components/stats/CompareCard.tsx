"use client";

import type { Profile } from "@/stores/authStore";

interface CompareCardProps {
  userA: Profile;
  userB: Profile;
  statsA: { avgWpm: number; avgAccuracy: number; totalTests: number; bestWpm: number };
  statsB: { avgWpm: number; avgAccuracy: number; totalTests: number; bestWpm: number };
}

export function CompareCard({ userA, userB, statsA, statsB }: CompareCardProps) {
  return (
    <div className="w-full">
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="text-right">
          <p className="font-bold text-lg" style={{ color: "var(--color-accent)" }}>
            {userA.username}
          </p>
          <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
            {userA.rank_tier} · {userA.elo_rating} elo
          </p>
        </div>
        <div className="text-center text-xs font-medium uppercase tracking-widest self-center"
          style={{ color: "var(--color-text-secondary)" }}>
          vs
        </div>
        <div className="text-left">
          <p className="font-bold text-lg" style={{ color: "var(--color-accent)" }}>
            {userB.username}
          </p>
          <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
            {userB.rank_tier} · {userB.elo_rating} elo
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <CompareRow label="avg wpm" a={statsA.avgWpm} b={statsB.avgWpm} />
        <CompareRow label="best wpm" a={statsA.bestWpm} b={statsB.bestWpm} />
        <CompareRow label="avg accuracy" a={statsA.avgAccuracy} b={statsB.avgAccuracy} suffix="%" />
        <CompareRow label="total tests" a={statsA.totalTests} b={statsB.totalTests} />
      </div>
    </div>
  );
}

function CompareRow({
  label,
  a,
  b,
  suffix = "",
}: {
  label: string;
  a: number;
  b: number;
  suffix?: string;
}) {
  const aWins = a > b;
  const bWins = b > a;

  return (
    <div
      className="grid grid-cols-3 gap-4 py-2 border-t"
      style={{ borderColor: "var(--color-border)" }}
    >
      <div
        className="text-right font-mono tabular-nums text-lg"
        style={{ color: aWins ? "var(--color-accent)" : "var(--color-text)" }}
      >
        {a}{suffix}
      </div>
      <div
        className="text-center text-xs uppercase tracking-widest self-center"
        style={{ color: "var(--color-text-secondary)" }}
      >
        {label}
      </div>
      <div
        className="text-left font-mono tabular-nums text-lg"
        style={{ color: bWins ? "var(--color-accent)" : "var(--color-text)" }}
      >
        {b}{suffix}
      </div>
    </div>
  );
}
