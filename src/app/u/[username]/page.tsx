"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useAuthStore, Profile } from "@/stores/authStore";
import { RankBadge } from "@/components/ranked/RankBadge";
import { WpmChart } from "@/components/stats/WpmChart";
import Link from "next/link";

interface ProfileStats {
  avgWpm: number;
  bestWpm: number;
  avgAccuracy: number;
  totalTests: number;
  totalTime: number;
  wpmData: { date: string; wpm: number }[];
  recentAchievements: { achievement_type: string; unlocked_at: string }[];
}

export default function ProfilePage() {
  const params = useParams();
  const username = params.username as string;
  const myProfile = useAuthStore((s) => s.profile);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const fetchProfile = useCallback(async () => {
    const supabase = createClient();

    const { data: p } = await supabase
      .from("profiles")
      .select("*")
      .eq("username", username)
      .single();

    if (!p) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    setProfile(p as Profile);

    const [testsRes, achievementsRes] = await Promise.all([
      supabase
        .from("test_results")
        .select("wpm, raw_wpm, accuracy, duration, created_at")
        .eq("user_id", p.id)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("achievements")
        .select("achievement_type, unlocked_at")
        .eq("user_id", p.id)
        .order("unlocked_at", { ascending: false })
        .limit(10),
    ]);

    const tests = testsRes.data ?? [];
    const achievements = achievementsRes.data ?? [];

    const profileStats: ProfileStats = {
      avgWpm: tests.length > 0
        ? Math.round(tests.reduce((s, t) => s + t.wpm, 0) / tests.length)
        : 0,
      bestWpm: tests.length > 0 ? Math.max(...tests.map((t) => t.wpm)) : 0,
      avgAccuracy: tests.length > 0
        ? Math.round((tests.reduce((s, t) => s + t.accuracy, 0) / tests.length) * 100) / 100
        : 0,
      totalTests: tests.length,
      totalTime: Math.round(tests.reduce((s, t) => s + t.duration, 0)),
      wpmData: tests
        .slice()
        .reverse()
        .map((t) => ({
          date: new Date(t.created_at).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          }),
          wpm: t.wpm,
        })),
      recentAchievements: achievements,
    };

    setStats(profileStats);
    setLoading(false);
  }, [username]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  if (loading) {
    return (
      <div className="w-full max-w-3xl mx-auto text-center py-20">
        <p style={{ color: "var(--color-text-secondary)" }}>loading...</p>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="w-full max-w-3xl mx-auto text-center py-20">
        <p className="text-xl font-bold mb-2" style={{ color: "var(--color-error)" }}>
          user not found
        </p>
        <p style={{ color: "var(--color-text-secondary)" }}>
          &quot;{username}&quot; doesn&apos;t exist.
        </p>
      </div>
    );
  }

  if (!profile || !stats) return null;

  const isMe = myProfile?.id === profile.id;

  return (
    <div className="w-full max-w-3xl mx-auto">
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1
            className="text-2xl font-bold mb-1"
            style={{ color: "var(--color-text)" }}
          >
            {profile.display_name || profile.username}
          </h1>
          <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
            @{profile.username}
          </p>
          <div className="mt-3">
            <RankBadge elo={profile.elo_rating} size="md" />
          </div>
        </div>

        <div className="flex gap-2">
          {!isMe && myProfile && (
            <Link
              href={`/compare/${profile.username}`}
              className="px-4 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-80"
              style={{
                backgroundColor: "var(--color-bg-secondary)",
                color: "var(--color-text)",
                border: "1px solid var(--color-border)",
              }}
            >
              compare
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-10">
        <ProfileStat label="avg wpm" value={stats.avgWpm} accent />
        <ProfileStat label="best wpm" value={stats.bestWpm} accent />
        <ProfileStat label="accuracy" value={`${stats.avgAccuracy}%`} />
        <ProfileStat label="tests" value={stats.totalTests} />
        <ProfileStat
          label="ranked"
          value={`${profile.games_won}W ${profile.games_played - profile.games_won}L`}
        />
      </div>

      {stats.wpmData.length > 0 && (
        <div className="mb-10">
          <WpmChart data={stats.wpmData} />
        </div>
      )}

      {stats.recentAchievements.length > 0 && (
        <div>
          <h3
            className="text-sm font-medium uppercase tracking-widest mb-4"
            style={{ color: "var(--color-text-secondary)" }}
          >
            achievements
          </h3>
          <div className="flex flex-wrap gap-2">
            {stats.recentAchievements.map((a) => (
              <span
                key={a.achievement_type}
                className="px-3 py-1.5 rounded-lg text-xs font-medium"
                style={{
                  backgroundColor: "var(--color-bg-secondary)",
                  color: "var(--color-accent)",
                  border: "1px solid var(--color-border)",
                }}
              >
                {formatAchievement(a.achievement_type)}
              </span>
            ))}
          </div>
        </div>
      )}

      <p
        className="text-xs mt-8"
        style={{ color: "var(--color-text-secondary)" }}
      >
        joined {new Date(profile.created_at).toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
        })}
      </p>
    </div>
  );
}

function ProfileStat({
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
      className="rounded-xl p-3"
      style={{ backgroundColor: "var(--color-bg-secondary)" }}
    >
      <p className="text-[10px] uppercase tracking-widest mb-1" style={{ color: "var(--color-text-secondary)" }}>
        {label}
      </p>
      <p
        className="text-lg font-mono tabular-nums font-bold"
        style={{ color: accent ? "var(--color-accent)" : "var(--color-text)" }}
      >
        {value}
      </p>
    </div>
  );
}

function formatAchievement(type: string): string {
  return type
    .replace(/_/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
