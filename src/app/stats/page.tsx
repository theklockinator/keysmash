"use client";

import { useEffect, useState, useCallback } from "react";
import { useAuthStore } from "@/stores/authStore";
import { createClient } from "@/lib/supabase/client";
import { WpmChart } from "@/components/stats/WpmChart";
import { AccuracyChart } from "@/components/stats/AccuracyChart";
import { KeyboardHeatmap } from "@/components/stats/KeyboardHeatmap";
import { TestHistory } from "@/components/stats/TestHistory";
import Link from "next/link";

interface TestRecord {
  id: string;
  mode: string;
  wpm: number;
  raw_wpm: number;
  accuracy: number;
  consistency: number;
  duration: number;
  created_at: string;
  config: { duration?: number; wordCount?: number };
  replay_data: { keystrokes?: { key: string; correct: boolean }[] };
}

export default function StatsPage() {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const initialized = useAuthStore((s) => s.initialized);
  const [tests, setTests] = useState<TestRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTests = useCallback(async () => {
    if (!user) return;
    const supabase = createClient();
    const { data } = await supabase
      .from("test_results")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100);

    if (data) setTests(data as TestRecord[]);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    if (initialized && user) fetchTests();
    else if (initialized) setLoading(false);
  }, [initialized, user, fetchTests]);

  if (!initialized || loading) {
    return (
      <div className="w-full max-w-4xl mx-auto text-center py-20">
        <p style={{ color: "var(--color-text-secondary)" }}>loading...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="w-full max-w-4xl mx-auto text-center py-20">
        <h1
          className="text-2xl font-bold mb-4"
          style={{ color: "var(--color-accent)" }}
        >
          statistics
        </h1>
        <p style={{ color: "var(--color-text-secondary)" }} className="mb-6">
          Sign in to track your typing statistics and improvement over time.
        </p>
        <Link
          href="/login"
          className="px-6 py-2.5 rounded-lg text-sm font-medium"
          style={{ backgroundColor: "var(--color-accent)", color: "var(--color-bg)" }}
        >
          sign in
        </Link>
      </div>
    );
  }

  const wpmData = tests
    .slice()
    .reverse()
    .map((t) => ({
      date: new Date(t.created_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      wpm: t.wpm,
    }));

  const accuracyData = tests
    .slice()
    .reverse()
    .map((t) => ({
      date: new Date(t.created_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      accuracy: t.accuracy,
    }));

  const charErrors: Record<string, number> = {};
  tests.forEach((t) => {
    const keystrokes = t.replay_data?.keystrokes;
    if (!keystrokes) return;
    keystrokes.forEach((k) => {
      if (!k.correct && k.key.length === 1) {
        charErrors[k.key.toLowerCase()] = (charErrors[k.key.toLowerCase()] || 0) + 1;
      }
    });
  });
  const maxErrors = Math.max(1, ...Object.values(charErrors));

  const avgWpm = tests.length > 0
    ? Math.round(tests.reduce((s, t) => s + t.wpm, 0) / tests.length)
    : 0;
  const avgAccuracy = tests.length > 0
    ? Math.round((tests.reduce((s, t) => s + t.accuracy, 0) / tests.length) * 100) / 100
    : 0;
  const bestWpm = tests.length > 0 ? Math.max(...tests.map((t) => t.wpm)) : 0;
  const totalTime = Math.round(tests.reduce((s, t) => s + t.duration, 0));

  return (
    <div className="w-full max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h1
          className="text-2xl font-bold"
          style={{ color: "var(--color-accent)" }}
        >
          statistics
        </h1>
        {profile && (
          <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
            {profile.username} · {profile.elo_rating} elo
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        <OverviewStat label="tests" value={tests.length} />
        <OverviewStat label="avg wpm" value={avgWpm} accent />
        <OverviewStat label="best wpm" value={bestWpm} accent />
        <OverviewStat label="avg accuracy" value={`${avgAccuracy}%`} />
        <OverviewStat label="time typed" value={`${Math.floor(totalTime / 60)}m`} />
      </div>

      <div className="space-y-10">
        <WpmChart data={wpmData} />
        <AccuracyChart data={accuracyData} />
        <KeyboardHeatmap charErrors={charErrors} maxErrors={maxErrors} />
        <TestHistory tests={tests} />
      </div>
    </div>
  );
}

function OverviewStat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string | number;
  accent?: boolean;
}) {
  return (
    <div
      className="rounded-xl p-4"
      style={{ backgroundColor: "var(--color-bg-secondary)" }}
    >
      <p
        className="text-xs uppercase tracking-widest mb-1"
        style={{ color: "var(--color-text-secondary)" }}
      >
        {label}
      </p>
      <p
        className="text-2xl font-mono tabular-nums font-bold"
        style={{ color: accent ? "var(--color-accent)" : "var(--color-text)" }}
      >
        {value}
      </p>
    </div>
  );
}
