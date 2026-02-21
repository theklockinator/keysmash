"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { RankBadge } from "@/components/ranked/RankBadge";
import { getDailyChallenge, getGMTDateString } from "@/lib/typing/daily";
import Link from "next/link";

type LeaderboardTab = "ranked" | "wpm" | "daily";
type TimePeriod = "all" | "monthly" | "weekly" | "daily";
type TimeControl = "all" | 15 | 30 | 60 | 120;

interface RankedEntry {
  id: string;
  username: string;
  elo_rating: number;
  games_played: number;
  games_won: number;
}

interface WpmEntry {
  user_id: string;
  wpm: number;
  accuracy: number;
  created_at: string;
  profiles: { username: string; elo_rating: number } | null;
}

interface DailyEntry {
  user_id: string;
  wpm: number;
  accuracy: number;
  created_at: string;
  profiles: { username: string } | null;
}

export default function LeaderboardPage() {
  const [tab, setTab] = useState<LeaderboardTab>("ranked");
  const [period, setPeriod] = useState<TimePeriod>("all");
  const [timeControl, setTimeControl] = useState<TimeControl>("all");
  const [rankedData, setRankedData] = useState<RankedEntry[]>([]);
  const [wpmData, setWpmData] = useState<WpmEntry[]>([]);
  const [dailyData, setDailyData] = useState<DailyEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const todayStr = useMemo(() => getGMTDateString(), []);
  const todayChallenge = useMemo(() => getDailyChallenge(todayStr), [todayStr]);

  const handleTabChange = useCallback((newTab: LeaderboardTab) => {
    setTab(newTab);
    setLoading(true);
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();

    if (tab === "ranked") {
      const { data } = await supabase
        .from("profiles")
        .select("id, username, elo_rating, games_played, games_won")
        .gt("games_played", 0)
        .order("elo_rating", { ascending: false })
        .limit(100);
      setRankedData((data as RankedEntry[]) ?? []);
    } else if (tab === "wpm") {
      let query = supabase
        .from("test_results")
        .select(
          "user_id, wpm, accuracy, created_at, profiles(username, elo_rating)"
        )
        .eq("mode", "time")
        .order("wpm", { ascending: false })
        .limit(100);

      if (timeControl !== "all") {
        query = query.eq("config->>duration" as string, String(timeControl));
      }

      if (period === "daily") {
        const dayAgo = new Date(Date.now() - 86400000).toISOString();
        query = query.gte("created_at", dayAgo);
      } else if (period === "weekly") {
        const weekAgo = new Date(Date.now() - 604800000).toISOString();
        query = query.gte("created_at", weekAgo);
      } else if (period === "monthly") {
        const monthAgo = new Date(Date.now() - 2592000000).toISOString();
        query = query.gte("created_at", monthAgo);
      }

      const { data } = await query;
      setWpmData((data as unknown as WpmEntry[]) ?? []);
    } else if (tab === "daily") {
      const { data } = await supabase
        .from("daily_challenge_results")
        .select("user_id, wpm, accuracy, created_at, profiles(username)")
        .eq("challenge_date", todayStr)
        .order("wpm", { ascending: false })
        .limit(100);
      setDailyData((data as unknown as DailyEntry[]) ?? []);
    }
    setLoading(false);
  }, [tab, period, timeControl, todayStr]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return (
    <div className="w-full max-w-4xl mx-auto">
      <h1
        className="text-2xl font-bold mb-6"
        style={{ color: "var(--color-accent)" }}
      >
        leaderboard
      </h1>

      <div className="flex items-center gap-4 mb-6 flex-wrap">
        <div
          className="flex gap-1 rounded-xl p-1"
          style={{ backgroundColor: "var(--color-bg-secondary)" }}
        >
          <TabButton
            active={tab === "ranked"}
            onClick={() => handleTabChange("ranked")}
          >
            ranked
          </TabButton>
          <TabButton active={tab === "wpm"} onClick={() => handleTabChange("wpm")}>
            best wpm
          </TabButton>
          <TabButton active={tab === "daily"} onClick={() => handleTabChange("daily")}>
            daily
          </TabButton>
        </div>

        {tab === "wpm" && (
          <>
            <div
              className="flex gap-1 rounded-xl p-1"
              style={{ backgroundColor: "var(--color-bg-secondary)" }}
            >
              {(["all", "monthly", "weekly", "daily"] as TimePeriod[]).map(
                (p) => (
                  <TabButton
                    key={p}
                    active={period === p}
                    onClick={() => setPeriod(p)}
                  >
                    {p}
                  </TabButton>
                )
              )}
            </div>
            <div
              className="flex gap-1 rounded-xl p-1"
              style={{ backgroundColor: "var(--color-bg-secondary)" }}
            >
              {(["all", 15, 30, 60, 120] as TimeControl[]).map((tc) => (
                <TabButton
                  key={tc}
                  active={timeControl === tc}
                  onClick={() => setTimeControl(tc)}
                >
                  {tc === "all" ? "all" : `${tc}s`}
                </TabButton>
              ))}
            </div>
          </>
        )}
      </div>

      {loading ? (
        <p
          className="text-center py-20"
          style={{ color: "var(--color-text-secondary)" }}
        >
          loading...
        </p>
      ) : tab === "ranked" ? (
        <RankedTable data={rankedData} />
      ) : tab === "wpm" ? (
        <WpmTable data={wpmData} />
      ) : (
        <DailyTable
          data={dailyData}
          gimmickName={todayChallenge.gimmick.name}
          gimmickDesc={todayChallenge.gimmick.description}
        />
      )}
    </div>
  );
}

function RankedTable({ data }: { data: RankedEntry[] }) {
  if (data.length === 0) {
    return (
      <EmptyLeaderboard message="No ranked players yet. Be the first to compete!" />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr style={{ color: "var(--color-text-secondary)" }}>
            <th className="text-left py-2 px-3 w-12 text-xs uppercase tracking-wide font-medium">
              #
            </th>
            <th className="text-left py-2 px-3 text-xs uppercase tracking-wide font-medium">
              player
            </th>
            <th className="text-left py-2 px-3 text-xs uppercase tracking-wide font-medium">
              rank
            </th>
            <th className="text-right py-2 px-3 text-xs uppercase tracking-wide font-medium">
              elo
            </th>
            <th className="text-right py-2 px-3 text-xs uppercase tracking-wide font-medium">
              games
            </th>
            <th className="text-right py-2 px-3 text-xs uppercase tracking-wide font-medium">
              win %
            </th>
          </tr>
        </thead>
        <tbody>
          {data.map((entry, i) => (
            <tr
              key={entry.id}
              className="border-t transition-colors"
              style={{ borderColor: "var(--color-border)" }}
            >
              <td
                className="py-2.5 px-3 font-mono"
                style={{
                  color:
                    i < 3
                      ? "var(--color-accent)"
                      : "var(--color-text-secondary)",
                }}
              >
                {i + 1}
              </td>
              <td className="py-2.5 px-3">
                <Link
                  href={`/u/${entry.username}`}
                  className="font-medium hover:opacity-80 transition-opacity"
                  style={{ color: "var(--color-text)" }}
                >
                  {entry.username}
                </Link>
              </td>
              <td className="py-2.5 px-3">
                <RankBadge
                  elo={entry.elo_rating}
                  size="sm"
                  showLabel={false}
                />
              </td>
              <td
                className="py-2.5 px-3 text-right font-mono tabular-nums"
                style={{ color: "var(--color-accent)" }}
              >
                {entry.elo_rating}
              </td>
              <td
                className="py-2.5 px-3 text-right font-mono tabular-nums"
                style={{ color: "var(--color-text)" }}
              >
                {entry.games_played}
              </td>
              <td
                className="py-2.5 px-3 text-right font-mono tabular-nums"
                style={{ color: "var(--color-text)" }}
              >
                {entry.games_played > 0
                  ? `${Math.round((entry.games_won / entry.games_played) * 100)}%`
                  : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function WpmTable({ data }: { data: WpmEntry[] }) {
  if (data.length === 0) {
    return (
      <EmptyLeaderboard message="No test results for this period. Start typing!" />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr style={{ color: "var(--color-text-secondary)" }}>
            <th className="text-left py-2 px-3 w-12 text-xs uppercase tracking-wide font-medium">
              #
            </th>
            <th className="text-left py-2 px-3 text-xs uppercase tracking-wide font-medium">
              player
            </th>
            <th className="text-right py-2 px-3 text-xs uppercase tracking-wide font-medium">
              wpm
            </th>
            <th className="text-right py-2 px-3 text-xs uppercase tracking-wide font-medium">
              accuracy
            </th>
            <th className="text-right py-2 px-3 text-xs uppercase tracking-wide font-medium">
              date
            </th>
          </tr>
        </thead>
        <tbody>
          {data.map((entry, i) => (
            <tr
              key={`${entry.user_id}-${i}`}
              className="border-t transition-colors"
              style={{ borderColor: "var(--color-border)" }}
            >
              <td
                className="py-2.5 px-3 font-mono"
                style={{
                  color:
                    i < 3
                      ? "var(--color-accent)"
                      : "var(--color-text-secondary)",
                }}
              >
                {i + 1}
              </td>
              <td className="py-2.5 px-3">
                <Link
                  href={`/u/${entry.profiles?.username ?? ""}`}
                  className="font-medium hover:opacity-80 transition-opacity"
                  style={{ color: "var(--color-text)" }}
                >
                  {entry.profiles?.username ?? "unknown"}
                </Link>
              </td>
              <td
                className="py-2.5 px-3 text-right font-mono tabular-nums"
                style={{ color: "var(--color-accent)" }}
              >
                {entry.wpm}
              </td>
              <td
                className="py-2.5 px-3 text-right font-mono tabular-nums"
                style={{ color: "var(--color-text)" }}
              >
                {entry.accuracy}%
              </td>
              <td
                className="py-2.5 px-3 text-right"
                style={{ color: "var(--color-text-secondary)" }}
              >
                {new Date(entry.created_at).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DailyTable({
  data,
  gimmickName,
  gimmickDesc,
}: {
  data: DailyEntry[];
  gimmickName: string;
  gimmickDesc: string;
}) {
  if (data.length === 0) {
    return (
      <div>
        <DailyGimmickBadge name={gimmickName} description={gimmickDesc} />
        <EmptyLeaderboard message="No daily results yet. Be the first to complete today's challenge!" />
      </div>
    );
  }

  return (
    <div>
      <DailyGimmickBadge name={gimmickName} description={gimmickDesc} />
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ color: "var(--color-text-secondary)" }}>
              <th className="text-left py-2 px-3 w-12 text-xs uppercase tracking-wide font-medium">
                #
              </th>
              <th className="text-left py-2 px-3 text-xs uppercase tracking-wide font-medium">
                player
              </th>
              <th className="text-right py-2 px-3 text-xs uppercase tracking-wide font-medium">
                wpm
              </th>
              <th className="text-right py-2 px-3 text-xs uppercase tracking-wide font-medium">
                accuracy
              </th>
            </tr>
          </thead>
          <tbody>
            {data.map((entry, i) => (
              <tr
                key={`${entry.user_id}-${i}`}
                className="border-t transition-colors"
                style={{ borderColor: "var(--color-border)" }}
              >
                <td
                  className="py-2.5 px-3 font-mono"
                  style={{
                    color:
                      i < 3
                        ? "var(--color-accent)"
                        : "var(--color-text-secondary)",
                  }}
                >
                  {i + 1}
                </td>
                <td className="py-2.5 px-3">
                  <Link
                    href={`/u/${entry.profiles?.username ?? ""}`}
                    className="font-medium hover:opacity-80 transition-opacity"
                    style={{ color: "var(--color-text)" }}
                  >
                    {entry.profiles?.username ?? "unknown"}
                  </Link>
                </td>
                <td
                  className="py-2.5 px-3 text-right font-mono tabular-nums"
                  style={{ color: "var(--color-accent)" }}
                >
                  {entry.wpm}
                </td>
                <td
                  className="py-2.5 px-3 text-right font-mono tabular-nums"
                  style={{ color: "var(--color-text)" }}
                >
                  {entry.accuracy}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DailyGimmickBadge({
  name,
  description,
}: {
  name: string;
  description: string;
}) {
  return (
    <div
      className="flex items-center gap-3 mb-5 px-4 py-3 rounded-xl"
      style={{
        backgroundColor: "var(--color-bg-secondary)",
        border: "1px solid var(--color-border)",
      }}
    >
      <span
        className="text-xs font-medium uppercase tracking-widest"
        style={{ color: "var(--color-text-secondary)" }}
      >
        today&apos;s gimmick
      </span>
      <span
        className="font-bold font-mono"
        style={{ color: "var(--color-accent)" }}
      >
        {name}
      </span>
      <span
        className="text-sm"
        style={{ color: "var(--color-text-secondary)" }}
      >
        {description}
      </span>
    </div>
  );
}

function TabButton({
  children,
  active,
  onClick,
}: {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="px-3 py-1 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer"
      style={{
        backgroundColor: active ? "var(--color-accent)" : "transparent",
        color: active ? "var(--color-bg)" : "var(--color-text-secondary)",
      }}
    >
      {children}
    </button>
  );
}

function EmptyLeaderboard({ message }: { message: string }) {
  return (
    <div
      className="py-20 text-center rounded-xl border border-dashed"
      style={{
        borderColor: "var(--color-border)",
        color: "var(--color-text-secondary)",
      }}
    >
      <p className="text-sm">{message}</p>
    </div>
  );
}
