"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { useAuthStore, Profile } from "@/stores/authStore";
import { createClient } from "@/lib/supabase/client";
import { CompareCard } from "@/components/stats/CompareCard";
import Link from "next/link";

interface UserStats {
  avgWpm: number;
  avgAccuracy: number;
  totalTests: number;
  bestWpm: number;
}

export default function ComparePage() {
  const params = useParams();
  const targetUsername = params.user as string;
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const initialized = useAuthStore((s) => s.initialized);

  const [targetProfile, setTargetProfile] = useState<Profile | null>(null);
  const [myStats, setMyStats] = useState<UserStats | null>(null);
  const [theirStats, setTheirStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const fetchComparison = useCallback(async () => {
    if (!user || !profile) return;
    const supabase = createClient();

    const { data: tp } = await supabase
      .from("profiles")
      .select("*")
      .eq("username", targetUsername)
      .single();

    if (!tp) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setTargetProfile(tp as Profile);

    const [myResults, theirResults] = await Promise.all([
      supabase
        .from("test_results")
        .select("wpm, accuracy")
        .eq("user_id", user.id),
      supabase
        .from("test_results")
        .select("wpm, accuracy")
        .eq("user_id", tp.id),
    ]);

    const calcStats = (
      data: { wpm: number; accuracy: number }[] | null
    ): UserStats => {
      if (!data || data.length === 0)
        return { avgWpm: 0, avgAccuracy: 0, totalTests: 0, bestWpm: 0 };
      return {
        avgWpm: Math.round(data.reduce((s, r) => s + r.wpm, 0) / data.length),
        avgAccuracy:
          Math.round(
            (data.reduce((s, r) => s + r.accuracy, 0) / data.length) * 100
          ) / 100,
        totalTests: data.length,
        bestWpm: Math.max(...data.map((r) => r.wpm)),
      };
    };

    setMyStats(calcStats(myResults.data));
    setTheirStats(calcStats(theirResults.data));
    setLoading(false);
  }, [user, profile, targetUsername]);

  useEffect(() => {
    if (initialized && user) fetchComparison();
    else if (initialized) setLoading(false);
  }, [initialized, user, fetchComparison]);

  if (loading) {
    return (
      <div className="w-full max-w-3xl mx-auto text-center py-20">
        <p style={{ color: "var(--color-text-secondary)" }}>loading...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="w-full max-w-3xl mx-auto text-center py-20">
        <p style={{ color: "var(--color-text-secondary)" }}>Sign in to compare stats.</p>
        <Link
          href="/login"
          className="mt-4 inline-block px-6 py-2.5 rounded-lg text-sm font-medium"
          style={{ backgroundColor: "var(--color-accent)", color: "var(--color-bg)" }}
        >
          sign in
        </Link>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="w-full max-w-3xl mx-auto text-center py-20">
        <p style={{ color: "var(--color-error)" }}>User &quot;{targetUsername}&quot; not found.</p>
      </div>
    );
  }

  if (!targetProfile || !profile || !myStats || !theirStats) return null;

  return (
    <div className="w-full max-w-3xl mx-auto">
      <h1
        className="text-2xl font-bold mb-8 text-center"
        style={{ color: "var(--color-accent)" }}
      >
        head to head
      </h1>
      <CompareCard
        userA={profile}
        userB={targetProfile}
        statsA={myStats}
        statsB={theirStats}
      />
    </div>
  );
}
