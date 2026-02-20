"use client";

import { useState, useEffect, useRef } from "react";
import { useAuthStore } from "@/stores/authStore";
import { useMatchmaking } from "@/hooks/useMatchmaking";
import { RankBadge } from "@/components/ranked/RankBadge";
import { MatchQueue } from "@/components/ranked/MatchQueue";
import { MatchArena } from "@/components/ranked/MatchArena";
import { calculateElo } from "@/lib/ranked/elo";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

const TIME_OPTIONS = [15, 30, 60, 90] as const;

export default function RankedPage() {
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const fetchProfile = useAuthStore((s) => s.fetchProfile);
  const initialized = useAuthStore((s) => s.initialized);
  const [selectedDuration, setSelectedDuration] = useState(30);
  const eloSavedRef = useRef<string | null>(null);

  const {
    phase,
    matchState,
    queueCount,
    queueTime,
    joinQueue,
    leaveQueue,
    sendProgress,
  } = useMatchmaking();

  const matchStateRef = useRef(matchState);

  useEffect(() => {
    matchStateRef.current = matchState;
  }, [matchState]);

  useEffect(() => {
    if (phase !== "finished" || !user) return;
    const ms = matchStateRef.current;
    if (!ms) return;
    if (eloSavedRef.current === ms.matchId) return;
    eloSavedRef.current = ms.matchId;

    const me = ms.players.find((p) => p.id === user.id);
    const opponent = ms.players.find((p) => p.id !== user.id);
    if (!me || !opponent) return;

    const iWon = me.wpm > opponent.wpm;
    const isDraw = me.wpm === opponent.wpm;
    const result = calculateElo(
      me.elo,
      opponent.elo,
      iWon ? "a" : isDraw ? "draw" : "b"
    );

    const supabase = createClient();
    supabase
      .from("profiles")
      .select("games_played, games_won")
      .eq("id", user.id)
      .single()
      .then(({ data: current, error: fetchErr }) => {
        if (fetchErr) {
          console.error("ELO save: failed to fetch profile", fetchErr);
          return;
        }

        const gamesPlayed = (current?.games_played ?? 0) + 1;
        const gamesWon = (current?.games_won ?? 0) + (iWon ? 1 : 0);

        return supabase
          .from("profiles")
          .update({
            elo_rating: result.newRatingA,
            games_played: gamesPlayed,
            games_won: gamesWon,
          })
          .eq("id", user.id)
          .then(({ error: updateErr }) => {
            if (updateErr) {
              console.error("ELO save: update failed", updateErr);
              return;
            }
            fetchProfile();
          });
      });
  }, [phase, user, fetchProfile]);

  if (!initialized) {
    return (
      <div className="w-full max-w-3xl mx-auto text-center py-20">
        <p style={{ color: "var(--color-text-secondary)" }}>loading...</p>
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="w-full max-w-3xl mx-auto text-center py-20">
        <h1
          className="text-2xl font-bold mb-4"
          style={{ color: "var(--color-accent)" }}
        >
          ranked
        </h1>
        <p style={{ color: "var(--color-text-secondary)" }} className="mb-6">
          Sign in to compete in ranked 1v1 matches and climb the leaderboard.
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

  if (phase === "idle") {
    return (
      <div className="w-full max-w-3xl mx-auto text-center">
        <h1
          className="text-2xl font-bold mb-6"
          style={{ color: "var(--color-accent)" }}
        >
          ranked
        </h1>

        <div className="mb-8">
          <RankBadge elo={profile.elo_rating} size="lg" />
        </div>

        <div className="grid grid-cols-3 gap-4 mb-8 max-w-sm mx-auto">
          <RankedStat label="games" value={profile.games_played} />
          <RankedStat label="wins" value={profile.games_won} />
          <RankedStat
            label="win rate"
            value={
              profile.games_played > 0
                ? `${Math.round((profile.games_won / profile.games_played) * 100)}%`
                : "—"
            }
          />
        </div>

        <div className="mb-6">
          <p
            className="text-xs uppercase tracking-widest mb-3"
            style={{ color: "var(--color-text-secondary)" }}
          >
            time control
          </p>
          <div className="flex items-center justify-center gap-2">
            {TIME_OPTIONS.map((t) => (
              <button
                key={t}
                onClick={() => setSelectedDuration(t)}
                className="px-4 py-2 rounded-lg text-sm font-mono font-medium transition-all duration-150 cursor-pointer"
                style={{
                  backgroundColor:
                    selectedDuration === t
                      ? "var(--color-accent)"
                      : "var(--color-bg-secondary)",
                  color:
                    selectedDuration === t
                      ? "var(--color-bg)"
                      : "var(--color-text-secondary)",
                  border:
                    selectedDuration === t
                      ? "1px solid var(--color-accent)"
                      : "1px solid var(--color-border)",
                }}
              >
                {t}s
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={() =>
            joinQueue(profile.id, profile.username, profile.elo_rating, selectedDuration)
          }
          className="px-10 py-3 rounded-xl text-base font-bold transition-all duration-200 hover:scale-105 cursor-pointer"
          style={{
            backgroundColor: "var(--color-accent)",
            color: "var(--color-bg)",
          }}
        >
          find match
        </button>

        <p
          className="mt-4 text-xs"
          style={{ color: "var(--color-text-secondary)" }}
        >
          1v1 · {selectedDuration}s · ELO matched
        </p>
      </div>
    );
  }

  if (phase === "queuing") {
    return (
      <div className="w-full max-w-3xl mx-auto">
        <MatchQueue
          queueCount={queueCount}
          queueTime={queueTime}
          onCancel={leaveQueue}
        />
      </div>
    );
  }

  if (matchState && (phase === "countdown" || phase === "racing" || phase === "finished")) {
    return (
      <div className="w-full max-w-3xl mx-auto">
        <MatchArena
          matchState={matchState}
          userId={user.id}
          phase={phase}
          onSendProgress={sendProgress}
          onPlayAgain={() => {
            leaveQueue();
            const latest = useAuthStore.getState().profile;
            const elo = latest?.elo_rating ?? profile.elo_rating;
            joinQueue(profile.id, profile.username, elo, selectedDuration);
          }}
        />
      </div>
    );
  }

  return null;
}

function RankedStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div
      className="rounded-xl p-3"
      style={{ backgroundColor: "var(--color-bg-secondary)" }}
    >
      <p className="text-xs uppercase tracking-widest mb-1" style={{ color: "var(--color-text-secondary)" }}>
        {label}
      </p>
      <p className="text-xl font-mono font-bold" style={{ color: "var(--color-text)" }}>
        {value}
      </p>
    </div>
  );
}
