"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";
import { useMatchmaking } from "@/hooks/useMatchmaking";
import { RankBadge } from "@/components/ranked/RankBadge";
import { MatchQueue } from "@/components/ranked/MatchQueue";
import { MatchArena } from "@/components/ranked/MatchArena";
import { calculateElo } from "@/lib/ranked/elo";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

const TIME_OPTIONS = [15, 30, 60, 90] as const;

type Tab = "ranked" | "rooms";

interface Room {
  id: string;
  code: string;
  name: string;
  owner_id: string;
  max_players: number;
  is_ranked: boolean;
  time_control: number;
  password: string | null;
  status: string;
  created_at: string;
  profiles: { username: string } | null;
}

function generateRoomCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export default function MultiPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const fetchProfile = useAuthStore((s) => s.fetchProfile);
  const initialized = useAuthStore((s) => s.initialized);

  const [tab, setTab] = useState<Tab>("ranked");
  const [selectedDuration, setSelectedDuration] = useState(30);
  const eloSavedRef = useRef<string | null>(null);

  const {
    phase,
    matchState,
    queueCount,
    queueTime,
    userElo,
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

  // Room state
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomSearch, setRoomSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [passwordPrompt, setPasswordPrompt] = useState<{ code: string; name: string } | null>(null);
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState(false);

  const [createForm, setCreateForm] = useState({
    name: "",
    hasPassword: false,
    password: "",
    maxPlayers: 4,
    isRanked: false,
    timeControl: 30,
  });

  const loadRooms = useCallback(async () => {
    setRoomsLoading(true);
    const supabase = createClient();
    const query = supabase
      .from("rooms")
      .select("*, profiles!rooms_owner_id_fkey(username)")
      .eq("status", "lobby")
      .order("created_at", { ascending: false })
      .limit(50);

    const { data, error } = await query;
    if (!error && data) {
      setRooms(data as unknown as Room[]);
    }
    setRoomsLoading(false);
  }, []);

  useEffect(() => {
    if (tab === "rooms" && initialized) {
      loadRooms();
    }
  }, [tab, initialized, loadRooms]);

  const filteredRooms = rooms.filter((r) =>
    r.name.toLowerCase().includes(roomSearch.toLowerCase())
  );

  const handleCreateRoom = async () => {
    if (!user || !createForm.name.trim() || creating) return;

    setCreating(true);
    setCreateError(null);
    const supabase = createClient();
    const code = generateRoomCode();

    const { error } = await supabase.from("rooms").insert({
      code,
      name: createForm.name.trim(),
      owner_id: user.id,
      max_players: createForm.maxPlayers,
      is_ranked: createForm.isRanked,
      time_control: createForm.timeControl,
      password: createForm.hasPassword ? createForm.password : null,
    });

    if (error) {
      console.error("Failed to create room:", error);
      setCreateError(error.message);
      setCreating(false);
      return;
    }

    router.push(`/room/${code}`);
  };

  const handleJoinRoom = async (room: Room) => {
    if (room.password) {
      setPasswordPrompt({ code: room.code, name: room.name });
      setPasswordInput("");
      setPasswordError(false);
      return;
    }
    router.push(`/room/${room.code}`);
  };

  const handlePasswordSubmit = async () => {
    if (!passwordPrompt) return;
    const supabase = createClient();
    const { data } = await supabase.rpc("verify_room_password", {
      room_code: passwordPrompt.code,
      attempt: passwordInput,
    });
    if (data) {
      router.push(`/room/${passwordPrompt.code}`);
    } else {
      setPasswordError(true);
    }
  };

  if (!initialized) {
    return (
      <div className="w-full max-w-4xl mx-auto text-center py-20">
        <p style={{ color: "var(--color-text-secondary)" }}>loading...</p>
      </div>
    );
  }

  if (!user || !profile) {
    return (
      <div className="w-full max-w-4xl mx-auto text-center py-20">
        <h1
          className="text-2xl font-bold mb-4"
          style={{ color: "var(--color-accent)" }}
        >
          multi
        </h1>
        <p style={{ color: "var(--color-text-secondary)" }} className="mb-6">
          Sign in to play ranked matches, create rooms, and compete with others.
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

  // Active match states override everything
  if (phase === "queuing") {
    return (
      <div className="w-full max-w-3xl mx-auto">
        <MatchQueue
          queueCount={queueCount}
          queueTime={queueTime}
          userElo={userElo}
          onCancel={leaveQueue}
        />
      </div>
    );
  }

  if (
    matchState &&
    (phase === "countdown" || phase === "racing" || phase === "finished")
  ) {
    return (
      <div className="w-full max-w-3xl mx-auto">
        <MatchArena
          matchState={matchState}
          userId={user.id}
          phase={phase}
          isRanked={true}
          onSendProgress={sendProgress}
          onPlayAgain={() => {
            leaveQueue();
            const latest = useAuthStore.getState().profile;
            const elo = latest?.elo_rating ?? profile.elo_rating;
            joinQueue(
              profile.id,
              profile.username,
              elo,
              selectedDuration
            );
          }}
        />
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1
          className="text-2xl font-bold"
          style={{ color: "var(--color-accent)" }}
        >
          multi
        </h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-8">
        {(["ranked", "rooms"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className="px-5 py-2 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer"
            style={{
              backgroundColor:
                tab === t
                  ? "var(--color-accent)"
                  : "var(--color-bg-secondary)",
              color:
                tab === t ? "var(--color-bg)" : "var(--color-text-secondary)",
              border:
                tab === t
                  ? "1px solid var(--color-accent)"
                  : "1px solid var(--color-border)",
            }}
          >
            {t}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {tab === "ranked" && (
          <motion.div
            key="ranked"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
            className="text-center"
          >
            <div className="mb-8 flex justify-center">
              <RankBadge elo={profile.elo_rating} size="lg" />
            </div>

            <div className="grid grid-cols-3 gap-4 mb-8 max-w-sm mx-auto">
              <StatCard label="games" value={profile.games_played} />
              <StatCard label="wins" value={profile.games_won} />
              <StatCard
                label="win rate"
                value={
                  profile.games_played > 0
                    ? `${Math.round(
                        (profile.games_won / profile.games_played) * 100
                      )}%`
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
                    type="button"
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
              type="button"
              onClick={() =>
                joinQueue(
                  profile.id,
                  profile.username,
                  profile.elo_rating,
                  selectedDuration
                )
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
          </motion.div>
        )}

        {tab === "rooms" && (
          <motion.div
            key="rooms"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
          >
            {/* Search + Create */}
            <div className="flex items-center gap-3 mb-6">
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={roomSearch}
                  onChange={(e) => setRoomSearch(e.target.value)}
                  placeholder="search rooms..."
                  className="w-full px-4 py-2.5 rounded-lg text-sm outline-none"
                  style={{
                    backgroundColor: "var(--color-bg-secondary)",
                    color: "var(--color-text)",
                    border: "1px solid var(--color-border)",
                  }}
                />
                {roomSearch && (
                  <button
                    type="button"
                    onClick={() => setRoomSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs cursor-pointer"
                    style={{ color: "var(--color-text-secondary)" }}
                  >
                    clear
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="px-5 py-2.5 rounded-lg text-sm font-medium transition-opacity hover:opacity-80 cursor-pointer shrink-0"
                style={{
                  backgroundColor: "var(--color-accent)",
                  color: "var(--color-bg)",
                }}
              >
                + create room
              </button>
              <button
                type="button"
                onClick={loadRooms}
                className="px-3 py-2.5 rounded-lg text-sm transition-opacity hover:opacity-80 cursor-pointer shrink-0"
                style={{
                  backgroundColor: "var(--color-bg-secondary)",
                  color: "var(--color-text-secondary)",
                  border: "1px solid var(--color-border)",
                }}
                title="Refresh room list"
              >
                ↻
              </button>
            </div>

            {/* Room List */}
            {roomsLoading ? (
              <div className="text-center py-12">
                <p style={{ color: "var(--color-text-secondary)" }}>
                  loading rooms...
                </p>
              </div>
            ) : filteredRooms.length === 0 ? (
              <div className="text-center py-12">
                <p
                  className="text-sm mb-2"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  {roomSearch
                    ? "no rooms match your search"
                    : "no rooms open right now"}
                </p>
                <p
                  className="text-xs"
                  style={{
                    color: "var(--color-text-secondary)",
                    opacity: 0.6,
                  }}
                >
                  create one and invite friends!
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {filteredRooms.map((room) => (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => handleJoinRoom(room)}
                    className="w-full flex items-center gap-4 px-4 py-3.5 rounded-xl transition-all duration-150 hover:scale-[1.005] cursor-pointer text-left"
                    style={{
                      backgroundColor: "var(--color-bg-secondary)",
                      border: "1px solid var(--color-border)",
                    }}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-medium text-sm truncate"
                          style={{ color: "var(--color-text)" }}
                        >
                          {room.name}
                        </span>
                        {room.password && (
                          <span
                            className="text-[10px] shrink-0"
                            style={{ color: "var(--color-text-secondary)" }}
                            title="Password protected"
                          >
                            🔒
                          </span>
                        )}
                      </div>
                      <p
                        className="text-xs mt-0.5"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        by{" "}
                        {room.profiles?.username ?? "unknown"}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {room.is_ranked ? (
                        <span
                          className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded font-medium"
                          style={{
                            backgroundColor: "var(--color-accent)",
                            color: "var(--color-bg)",
                          }}
                        >
                          ranked
                        </span>
                      ) : (
                        <span
                          className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded font-medium"
                          style={{
                            backgroundColor: "var(--color-bg)",
                            color: "var(--color-text-secondary)",
                            border: "1px solid var(--color-border)",
                          }}
                        >
                          casual
                        </span>
                      )}

                      <span
                        className="text-xs font-mono"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        {room.time_control}s
                      </span>

                      <span
                        className="text-xs font-mono"
                        style={{ color: "var(--color-text-secondary)" }}
                      >
                        {room.max_players} max
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Create Room Modal */}
            <AnimatePresence>
              {showCreate && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-50 flex items-center justify-center px-4"
                  style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
                  onClick={(e) => {
                    if (e.target === e.currentTarget) setShowCreate(false);
                  }}
                >
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    className="w-full max-w-md rounded-2xl p-6"
                    style={{
                      backgroundColor: "var(--color-bg)",
                      border: "1px solid var(--color-border)",
                    }}
                  >
                    <h2
                      className="text-lg font-bold mb-5"
                      style={{ color: "var(--color-text)" }}
                    >
                      create room
                    </h2>

                    <div className="space-y-4">
                      {/* Room Name */}
                      <div>
                        <label
                          className="text-xs uppercase tracking-widest mb-1.5 block"
                          style={{ color: "var(--color-text-secondary)" }}
                        >
                          room name
                        </label>
                        <input
                          type="text"
                          value={createForm.name}
                          onChange={(e) =>
                            setCreateForm((f) => ({
                              ...f,
                              name: e.target.value,
                            }))
                          }
                          placeholder="my typing room"
                          maxLength={40}
                          className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                          style={{
                            backgroundColor: "var(--color-bg-secondary)",
                            color: "var(--color-text)",
                            border: "1px solid var(--color-border)",
                          }}
                        />
                      </div>

                      {/* Max Players */}
                      <div>
                        <label
                          className="text-xs uppercase tracking-widest mb-1.5 block"
                          style={{ color: "var(--color-text-secondary)" }}
                        >
                          max players
                        </label>
                        <div className="flex gap-1.5">
                          {[2, 3, 4, 5, 6, 8].map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() =>
                                setCreateForm((f) => ({
                                  ...f,
                                  maxPlayers: n,
                                }))
                              }
                              className="flex-1 py-1.5 rounded-lg text-sm font-mono cursor-pointer transition-all duration-150"
                              style={{
                                backgroundColor:
                                  createForm.maxPlayers === n
                                    ? "var(--color-accent)"
                                    : "var(--color-bg-secondary)",
                                color:
                                  createForm.maxPlayers === n
                                    ? "var(--color-bg)"
                                    : "var(--color-text-secondary)",
                                border:
                                  createForm.maxPlayers === n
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
                          className="text-xs uppercase tracking-widest mb-1.5 block"
                          style={{ color: "var(--color-text-secondary)" }}
                        >
                          time control
                        </label>
                        <div className="flex gap-1.5">
                          {TIME_OPTIONS.map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() =>
                                setCreateForm((f) => ({
                                  ...f,
                                  timeControl: t,
                                }))
                              }
                              className="flex-1 py-1.5 rounded-lg text-sm font-mono cursor-pointer transition-all duration-150"
                              style={{
                                backgroundColor:
                                  createForm.timeControl === t
                                    ? "var(--color-accent)"
                                    : "var(--color-bg-secondary)",
                                color:
                                  createForm.timeControl === t
                                    ? "var(--color-bg)"
                                    : "var(--color-text-secondary)",
                                border:
                                  createForm.timeControl === t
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
                          className="text-xs uppercase tracking-widest"
                          style={{ color: "var(--color-text-secondary)" }}
                        >
                          ranked
                        </label>
                        <ToggleSwitch
                          checked={createForm.isRanked}
                          onChange={(v) =>
                            setCreateForm((f) => ({ ...f, isRanked: v }))
                          }
                        />
                      </div>
                      {createForm.isRanked && (
                        <p
                          className="text-[11px] -mt-2"
                          style={{
                            color: "var(--color-text-secondary)",
                            opacity: 0.7,
                          }}
                        >
                          ELO will be affected for all players in this room
                        </p>
                      )}

                      {/* Password Toggle */}
                      <div className="flex items-center justify-between">
                        <label
                          className="text-xs uppercase tracking-widest"
                          style={{ color: "var(--color-text-secondary)" }}
                        >
                          password
                        </label>
                        <ToggleSwitch
                          checked={createForm.hasPassword}
                          onChange={(v) =>
                            setCreateForm((f) => ({
                              ...f,
                              hasPassword: v,
                              password: v ? f.password : "",
                            }))
                          }
                        />
                      </div>
                      {createForm.hasPassword && (
                        <input
                          type="text"
                          value={createForm.password}
                          onChange={(e) =>
                            setCreateForm((f) => ({
                              ...f,
                              password: e.target.value,
                            }))
                          }
                          placeholder="enter password"
                          maxLength={20}
                          className="w-full px-3 py-2 rounded-lg text-sm outline-none -mt-2"
                          style={{
                            backgroundColor: "var(--color-bg-secondary)",
                            color: "var(--color-text)",
                            border: "1px solid var(--color-border)",
                          }}
                        />
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3 mt-6">
                      <button
                        type="button"
                        onClick={() => setShowCreate(false)}
                        className="flex-1 py-2.5 rounded-lg text-sm font-medium cursor-pointer transition-opacity hover:opacity-80"
                        style={{
                          backgroundColor: "var(--color-bg-secondary)",
                          color: "var(--color-text-secondary)",
                          border: "1px solid var(--color-border)",
                        }}
                      >
                        cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleCreateRoom}
                        disabled={
                          creating ||
                          !createForm.name.trim() ||
                          (createForm.hasPassword && !createForm.password)
                        }
                        className="flex-1 py-2.5 rounded-lg text-sm font-bold cursor-pointer transition-opacity hover:opacity-80 disabled:opacity-40"
                        style={{
                          backgroundColor: "var(--color-accent)",
                          color: "var(--color-bg)",
                        }}
                      >
                        {creating ? "creating..." : "create"}
                      </button>
                    </div>

                    {createError && (
                      <p
                        className="text-xs text-center mt-4"
                        style={{ color: "var(--color-error)" }}
                      >
                        {createError}
                      </p>
                    )}
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Password Prompt Modal */}
            <AnimatePresence>
              {passwordPrompt && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-50 flex items-center justify-center px-4"
                  style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
                  onClick={(e) => {
                    if (e.target === e.currentTarget) setPasswordPrompt(null);
                  }}
                >
                  <motion.div
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    className="w-full max-w-sm rounded-2xl p-6"
                    style={{
                      backgroundColor: "var(--color-bg)",
                      border: "1px solid var(--color-border)",
                    }}
                  >
                    <h3
                      className="text-base font-bold mb-1"
                      style={{ color: "var(--color-text)" }}
                    >
                      {passwordPrompt.name}
                    </h3>
                    <p
                      className="text-xs mb-4"
                      style={{ color: "var(--color-text-secondary)" }}
                    >
                      this room requires a password
                    </p>
                    <input
                      type="password"
                      value={passwordInput}
                      onChange={(e) => {
                        setPasswordInput(e.target.value);
                        setPasswordError(false);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handlePasswordSubmit();
                      }}
                      placeholder="password"
                      className="w-full px-3 py-2 rounded-lg text-sm outline-none mb-2"
                      style={{
                        backgroundColor: "var(--color-bg-secondary)",
                        color: "var(--color-text)",
                        border: passwordError
                          ? "1px solid var(--color-error)"
                          : "1px solid var(--color-border)",
                      }}
                      autoFocus
                    />
                    {passwordError && (
                      <p
                        className="text-xs mb-2"
                        style={{ color: "var(--color-error)" }}
                      >
                        incorrect password
                      </p>
                    )}
                    <div className="flex gap-3 mt-4">
                      <button
                        type="button"
                        onClick={() => setPasswordPrompt(null)}
                        className="flex-1 py-2 rounded-lg text-sm font-medium cursor-pointer transition-opacity hover:opacity-80"
                        style={{
                          backgroundColor: "var(--color-bg-secondary)",
                          color: "var(--color-text-secondary)",
                          border: "1px solid var(--color-border)",
                        }}
                      >
                        cancel
                      </button>
                      <button
                        type="button"
                        onClick={handlePasswordSubmit}
                        className="flex-1 py-2 rounded-lg text-sm font-bold cursor-pointer transition-opacity hover:opacity-80"
                        style={{
                          backgroundColor: "var(--color-accent)",
                          color: "var(--color-bg)",
                        }}
                      >
                        join
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StatCard({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div
      className="rounded-xl p-3"
      style={{ backgroundColor: "var(--color-bg-secondary)" }}
    >
      <p
        className="text-xs uppercase tracking-widest mb-1"
        style={{ color: "var(--color-text-secondary)" }}
      >
        {label}
      </p>
      <p
        className="text-xl font-mono font-bold"
        style={{ color: "var(--color-text)" }}
      >
        {value}
      </p>
    </div>
  );
}

function ToggleSwitch({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="relative w-10 h-5.5 rounded-full transition-colors duration-200 cursor-pointer"
      style={{
        backgroundColor: checked
          ? "var(--color-accent)"
          : "var(--color-bg-secondary)",
        border: checked
          ? "1px solid var(--color-accent)"
          : "1px solid var(--color-border)",
      }}
    >
      <span
        className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full transition-transform duration-200"
        style={{
          backgroundColor: checked ? "var(--color-bg)" : "var(--color-text-secondary)",
          transform: checked ? "translateX(18px)" : "translateX(0)",
        }}
      />
    </button>
  );
}
