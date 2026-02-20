"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";
import { createClient } from "@/lib/supabase/client";
import { generateWords } from "@/lib/typing/engine";
import { getWordList } from "@/lib/typing/wordlists";
import { calculateElo, getRankLabel, getRankTier } from "@/lib/ranked/elo";
import { ProgressBar } from "@/components/ranked/ProgressBar";
import { MatchArena } from "@/components/ranked/MatchArena";
import type { MatchState } from "@/lib/ranked/realtime";
import type { RealtimeChannel } from "@supabase/supabase-js";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

const TIME_OPTIONS = [15, 30, 60, 90] as const;

interface RoomPlayer {
  id: string;
  username: string;
  elo: number;
  progress: number;
  wpm: number;
  finished: boolean;
  ready: boolean;
}

interface RoomSettings {
  id: string;
  code: string;
  name: string;
  owner_id: string;
  max_players: number;
  is_ranked: boolean;
  time_control: number;
  password: string | null;
  status: string;
}

type RoomPhase = "lobby" | "countdown" | "racing" | "finished";

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const code = params.code as string;
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const fetchProfile = useAuthStore((s) => s.fetchProfile);
  const initialized = useAuthStore((s) => s.initialized);

  const [phase, setPhase] = useState<RoomPhase>("lobby");
  const [players, setPlayers] = useState<RoomPlayer[]>([]);
  const [text, setText] = useState("");
  const [countdownEnd, setCountdownEnd] = useState(0);
  const [roomSettings, setRoomSettings] = useState<RoomSettings | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const startTimeRef = useRef<number>(0);
  const eloSavedRef = useRef<boolean>(false);
  const racingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isOwner = roomSettings?.owner_id === user?.id;

  const currentMatchState: MatchState | null = roomSettings && text ? {
    matchId: code,
    text,
    duration: roomSettings.time_control,
    players: players.map(p => ({
      id: p.id,
      username: p.username,
      elo: p.elo,
      progress: p.progress,
      wpm: p.wpm,
      finished: p.finished
    })),
    status: phase === "countdown" ? "countdown" : phase === "racing" ? "racing" : "finished",
    startTime: startTimeRef.current,
    countdownEnd
  } : null;

  // Load room settings from DB
  useEffect(() => {
    if (!initialized) return;
    const supabase = createClient();
    supabase
      .from("rooms")
      .select("*")
      .eq("code", code)
      .single()
      .then(({ data, error }) => {
        if (error || !data) {
          console.error("Room not found:", error);
          return;
        }
        setRoomSettings(data as RoomSettings);
      });
  }, [initialized, code]);

  const roomSettingsRef = useRef(roomSettings);
  useEffect(() => {
    roomSettingsRef.current = roomSettings;
  }, [roomSettings]);

  // Join realtime channel
  useEffect(() => {
    if (!initialized || !user || !profile || !roomSettings) return;

    const supabase = createClient();
    const channel = supabase.channel(`room:${code}`, {
      config: {
        presence: { key: user.id },
        broadcast: { self: true },
      },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        const playerList: RoomPlayer[] = Object.entries(state).map(
          ([, presences]) => {
            const p = (presences as unknown as RoomPlayer[])[0];
            return {
              id: p.id,
              username: p.username,
              elo: p.elo ?? 1000,
              progress: p.progress ?? 0,
              wpm: p.wpm ?? 0,
              finished: p.finished ?? false,
              ready: p.ready ?? false,
            };
          }
        );
        setPlayers(playerList);
      })
      .on("broadcast", { event: "start_race" }, ({ payload }) => {
        if (racingTimerRef.current) clearTimeout(racingTimerRef.current);
        if (finishedTimerRef.current) clearTimeout(finishedTimerRef.current);

        setText(payload.text);
        eloSavedRef.current = false;
        setCountdownEnd(payload.countdownEnd);
        setPhase("countdown");

        setPlayers((prev) =>
          prev.map((p) => ({ ...p, progress: 0, wpm: 0, finished: false }))
        );

        channel.track({
          id: user.id,
          username: profile.username,
          elo: profile.elo_rating,
          progress: 0,
          wpm: 0,
          finished: false,
          ready: false,
        });

        const delay = Math.max(0, payload.countdownEnd - Date.now());
        racingTimerRef.current = setTimeout(() => {
          setPhase("racing");
          startTimeRef.current = Date.now();
        }, delay);

        const durationDelay = delay + (payload.timeControl * 1000);
        finishedTimerRef.current = setTimeout(() => {
          setPhase("finished");
        }, durationDelay);
      })
      .on("broadcast", { event: "room_settings_update" }, ({ payload }) => {
        setRoomSettings((prev) =>
          prev ? { ...prev, ...payload } : prev
        );
      })
      .on("broadcast", { event: "return_to_lobby" }, () => {
        setPhase("lobby");
      })
      .on("broadcast", { event: "player_update" }, ({ payload }) => {
        setPlayers((prev) =>
          prev.map((p) =>
            p.id === payload.id
              ? {
                  ...p,
                  progress: payload.progress,
                  wpm: payload.wpm,
                  finished: payload.finished,
                }
              : p
          )
        );
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            id: user.id,
            username: profile.username,
            elo: profile.elo_rating,
            progress: 0,
            wpm: 0,
            finished: false,
            ready: false,
          });
        }
      });

    channelRef.current = channel;

    return () => {
      channel.untrack();
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [initialized, user, profile, code]); // Removed roomSettings from dependencies

  // Save ELO for ranked rooms
  useEffect(() => {
    if (
      phase !== "finished" ||
      !roomSettings?.is_ranked ||
      !user ||
      !profile ||
      eloSavedRef.current
    )
      return;
    if (players.length < 2) return;

    const allFinished = players.every((p) => p.finished);
    if (!allFinished) return;

    eloSavedRef.current = true;

    const sorted = [...players].sort((a, b) => b.wpm - a.wpm);
    const me = sorted.find((p) => p.id === user.id);
    const myRank = sorted.findIndex((p) => p.id === user.id);
    if (!me || myRank === -1) return;

    const avgOpponentElo =
      sorted
        .filter((p) => p.id !== user.id)
        .reduce((sum, p) => sum + p.elo, 0) /
      (sorted.length - 1);

    const iWon = myRank === 0;
    const result = calculateElo(
      me.elo,
      avgOpponentElo,
      iWon ? "a" : "b"
    );

    const supabase = createClient();
    supabase
      .from("profiles")
      .select("games_played, games_won")
      .eq("id", user.id)
      .single()
      .then(({ data: current, error: fetchErr }) => {
        if (fetchErr) return;
        return supabase
          .from("profiles")
          .update({
            elo_rating: result.newRatingA,
            games_played: (current?.games_played ?? 0) + 1,
            games_won: (current?.games_won ?? 0) + (iWon ? 1 : 0),
          })
          .eq("id", user.id)
          .then(({ error: updateErr }) => {
            if (!updateErr) fetchProfile();
          });
      });
  }, [phase, players, roomSettings, user, profile, fetchProfile]);

  // End race when everyone finishes
  useEffect(() => {
    if (
      phase === "racing" &&
      players.length > 0 &&
      players.every((p) => p.finished)
    ) {
      setPhase("finished");
    }
  }, [phase, players]);

  const startRace = useCallback(async () => {
    if (!roomSettings || !channelRef.current) {
      console.warn("Start race failed: roomSettings or channel not ready", {
        roomSettings: !!roomSettings,
        channel: !!channelRef.current,
      });
      return;
    }

    try {
      // Update room status to racing in DB
      const supabase = createClient();
      const { error } = await supabase
        .from("rooms")
        .update({ status: "racing" })
        .eq("id", roomSettings.id);

      if (error) {
        console.error("Failed to update room status to racing in DB:", error);
      }

      const wordCount = Math.ceil(
        (roomSettings.time_control / 60) * 60 * 2.5
      );
      const words = generateWords(getWordList("english200"), wordCount);
      const raceText = words.join(" ");
      const newCountdownEnd = Date.now() + 3000;

      // Broadcast the race start to all players
      const status = await channelRef.current.send({
        type: "broadcast",
        event: "start_race",
        payload: { 
          text: raceText, 
          timeControl: roomSettings.time_control,
          countdownEnd: newCountdownEnd 
        },
      });

      if (status !== "ok") {
        console.error("Broadcast start_race failed:", status);
      }
    } catch (err) {
      console.error("Unexpected error in startRace:", err);
    }
  }, [roomSettings]);

  const updateRoomSetting = useCallback(
    async (field: string, value: unknown) => {
      if (!roomSettings || !isOwner) return;
      const supabase = createClient();
      const update = { [field]: value };
      const { error } = await supabase
        .from("rooms")
        .update(update)
        .eq("id", roomSettings.id);
      if (!error) {
        setRoomSettings((prev) => (prev ? { ...prev, ...update } : prev));
        channelRef.current?.send({
          type: "broadcast",
          event: "room_settings_update",
          payload: update,
        });
      }
    },
    [roomSettings, isOwner]
  );

  const copyLink = useCallback(() => {
    navigator.clipboard.writeText(window.location.href);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  }, []);

  const sendProgress = useCallback(
    (progress: number, wpm: number, finished: boolean) => {
      if (!user || !channelRef.current) return;
      channelRef.current.send({
        type: "broadcast",
        event: "player_update",
        payload: { id: user.id, progress, wpm, finished },
      });
    },
    [user]
  );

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
        <p
          style={{ color: "var(--color-text-secondary)" }}
          className="mb-4"
        >
          Sign in to join this room.
        </p>
        <Link
          href="/login"
          className="px-6 py-2.5 rounded-lg text-sm font-medium"
          style={{
            backgroundColor: "var(--color-accent)",
            color: "var(--color-bg)",
          }}
        >
          sign in
        </Link>
      </div>
    );
  }

  if (!roomSettings) {
    return (
      <div className="w-full max-w-3xl mx-auto text-center py-20">
        <p style={{ color: "var(--color-text-secondary)" }}>
          loading room...
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="w-full max-w-3xl mx-auto outline-none"
    >
      {/* Room Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Link
              href="/multi"
              className="text-xs transition-opacity hover:opacity-80"
              style={{ color: "var(--color-text-secondary)" }}
            >
              ← multi
            </Link>
          </div>
          <h1
            className="text-xl font-bold mt-1 truncate"
            style={{ color: "var(--color-accent)" }}
          >
            {roomSettings.name}
          </h1>
          <div className="flex items-center gap-2 mt-1">
            <span
              className="text-xs"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {players.length}/{roomSettings.max_players} players
            </span>
            <span
              className="text-[10px] uppercase tracking-widest px-1.5 py-0.5 rounded"
              style={
                roomSettings.is_ranked
                  ? {
                      backgroundColor: "var(--color-accent)",
                      color: "var(--color-bg)",
                    }
                  : {
                      backgroundColor: "var(--color-bg-secondary)",
                      color: "var(--color-text-secondary)",
                      border: "1px solid var(--color-border)",
                    }
              }
            >
              {roomSettings.is_ranked ? "ranked" : "casual"}
            </span>
            <span
              className="text-xs font-mono"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {roomSettings.time_control}s
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={copyLink}
            className="px-3 py-2 rounded-lg text-xs font-medium transition-opacity hover:opacity-80 cursor-pointer"
            style={{
              backgroundColor: "var(--color-bg-secondary)",
              color: linkCopied
                ? "var(--color-accent)"
                : "var(--color-text-secondary)",
              border: "1px solid var(--color-border)",
            }}
          >
            {linkCopied ? "copied!" : "copy link"}
          </button>

          {isOwner && phase === "lobby" && (
            <button
              onClick={() => setShowSettings((s) => !s)}
              className="px-3 py-2 rounded-lg text-xs font-medium transition-opacity hover:opacity-80 cursor-pointer"
              style={{
                backgroundColor: showSettings
                  ? "var(--color-accent)"
                  : "var(--color-bg-secondary)",
                color: showSettings
                  ? "var(--color-bg)"
                  : "var(--color-text-secondary)",
                border: "1px solid var(--color-border)",
              }}
            >
              settings
            </button>
          )}

          {isOwner && phase === "lobby" && (
            <button
              type="button"
              onClick={startRace}
              disabled={players.length < 1}
              className="px-6 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-80 disabled:opacity-40 cursor-pointer"
              style={{
                backgroundColor: "var(--color-accent)",
                color: "var(--color-bg)",
              }}
              title={players.length < 1 ? "Waiting for players" : "Start the race"}
            >
              start race
            </button>
          )}
        </div>
      </div>

      {/* Owner Settings Panel */}
      <AnimatePresence>
        {showSettings && isOwner && phase === "lobby" && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden mb-6"
          >
            <div
              className="rounded-xl p-4 space-y-4"
              style={{
                backgroundColor: "var(--color-bg-secondary)",
                border: "1px solid var(--color-border)",
              }}
            >
              <p
                className="text-xs uppercase tracking-widest font-medium"
                style={{ color: "var(--color-text-secondary)" }}
              >
                room settings
              </p>

              {/* Max Players */}
              <div>
                <label
                  className="text-xs mb-1.5 block"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  max players
                </label>
                <div className="flex gap-1.5">
                  {[2, 3, 4, 5, 6, 8].map((n) => (
                    <button
                      key={n}
                      onClick={() => updateRoomSetting("max_players", n)}
                      className="px-3 py-1 rounded-lg text-xs font-mono cursor-pointer transition-all duration-150"
                      style={{
                        backgroundColor:
                          roomSettings.max_players === n
                            ? "var(--color-accent)"
                            : "var(--color-bg)",
                        color:
                          roomSettings.max_players === n
                            ? "var(--color-bg)"
                            : "var(--color-text-secondary)",
                        border:
                          roomSettings.max_players === n
                            ? "1px solid var(--color-accent)"
                            : "1px solid var(--color-border)",
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              {/* Time Control */}
              <div>
                <label
                  className="text-xs mb-1.5 block"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  time control
                </label>
                <div className="flex gap-1.5">
                  {TIME_OPTIONS.map((t) => (
                    <button
                      key={t}
                      onClick={() => updateRoomSetting("time_control", t)}
                      className="px-3 py-1 rounded-lg text-xs font-mono cursor-pointer transition-all duration-150"
                      style={{
                        backgroundColor:
                          roomSettings.time_control === t
                            ? "var(--color-accent)"
                            : "var(--color-bg)",
                        color:
                          roomSettings.time_control === t
                            ? "var(--color-bg)"
                            : "var(--color-text-secondary)",
                        border:
                          roomSettings.time_control === t
                            ? "1px solid var(--color-accent)"
                            : "1px solid var(--color-border)",
                      }}
                    >
                      {t}s
                    </button>
                  ))}
                </div>
              </div>

              {/* Ranked Toggle */}
              <div className="flex items-center justify-between">
                <label
                  className="text-xs"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  ranked
                </label>
                <button
                  onClick={() =>
                    updateRoomSetting("is_ranked", !roomSettings.is_ranked)
                  }
                  className="relative w-10 h-5.5 rounded-full transition-colors duration-200 cursor-pointer"
                  style={{
                    backgroundColor: roomSettings.is_ranked
                      ? "var(--color-accent)"
                      : "var(--color-bg)",
                    border: roomSettings.is_ranked
                      ? "1px solid var(--color-accent)"
                      : "1px solid var(--color-border)",
                  }}
                >
                  <span
                    className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full transition-transform duration-200"
                    style={{
                      backgroundColor: roomSettings.is_ranked
                        ? "var(--color-bg)"
                        : "var(--color-text-secondary)",
                      transform: roomSettings.is_ranked
                        ? "translateX(18px)"
                        : "translateX(0)",
                    }}
                  />
                </button>
              </div>
              {roomSettings.is_ranked && (
                <p
                  className="text-[11px] -mt-2"
                  style={{
                    color: "var(--color-text-secondary)",
                    opacity: 0.7,
                  }}
                >
                  ELO changes will apply after each race
                </p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lobby - Player List */}
      {phase === "lobby" && (
        <div className="space-y-2">
          {players.map((p) => {
            const tier = getRankTier(p.elo);
            return (
              <div
                key={p.id}
                className="flex items-center gap-3 px-4 py-3 rounded-xl"
                style={{ backgroundColor: "var(--color-bg-secondary)" }}
              >
                <div
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: "var(--color-accent)" }}
                />
                <span
                  className="font-medium text-sm"
                  style={{ color: "var(--color-text)" }}
                >
                  {p.username}
                </span>
                {roomSettings.is_ranked && (
                  <span
                    className="text-[11px] font-mono"
                    style={{ color: tier.color }}
                  >
                    {getRankLabel(p.elo)} ({p.elo})
                  </span>
                )}
                {p.id === roomSettings.owner_id && (
                  <span
                    className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded"
                    style={{
                      backgroundColor: "var(--color-accent)",
                      color: "var(--color-bg)",
                    }}
                  >
                    host
                  </span>
                )}
              </div>
            );
          })}

          {players.length === 0 && (
            <div className="text-center py-8">
              <p
                className="text-sm"
                style={{ color: "var(--color-text-secondary)" }}
              >
                waiting for players...
              </p>
            </div>
          )}

          {players.length === 1 && (
            <div className="text-center py-4">
              <p
                className="text-xs"
                style={{
                  color: "var(--color-text-secondary)",
                  opacity: 0.6,
                }}
              >
                share the room link to invite players
              </p>
            </div>
          )}
        </div>
      )}

      {/* Racing & Finished UI */}
      {(phase === "countdown" || phase === "racing" || phase === "finished") && currentMatchState && (
        <MatchArena
          key={text}
          matchState={currentMatchState}
          userId={user.id}
          phase={phase}
          isRanked={roomSettings.is_ranked}
          onSendProgress={sendProgress}
          onPlayAgain={() => startRace()}
        />
      )}
    </div>
  );
}
