"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { useAuthStore } from "@/stores/authStore";
import { createClient } from "@/lib/supabase/client";
import { generateWords } from "@/lib/typing/engine";
import { getWordList } from "@/lib/typing/wordlists";
import { ProgressBar } from "@/components/ranked/ProgressBar";
import type { RealtimeChannel } from "@supabase/supabase-js";
import Link from "next/link";

interface RoomPlayer {
  id: string;
  username: string;
  progress: number;
  wpm: number;
  finished: boolean;
  ready: boolean;
}

type RoomPhase = "lobby" | "countdown" | "racing" | "finished";

export default function RoomPage() {
  const params = useParams();
  const code = params.code as string;
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const initialized = useAuthStore((s) => s.initialized);

  const [phase, setPhase] = useState<RoomPhase>("lobby");
  const [players, setPlayers] = useState<RoomPlayer[]>([]);
  const [text, setText] = useState("");
  const [inputChars, setInputChars] = useState<string[]>([]);
  const [countdown, setCountdown] = useState(3);
  const [isHost, setIsHost] = useState(false);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    if (!initialized || !user || !profile) return;

    const supabase = createClient();
    const channel = supabase.channel(`room:${code}`, {
      config: { presence: { key: user.id } },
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
              progress: p.progress ?? 0,
              wpm: p.wpm ?? 0,
              finished: p.finished ?? false,
              ready: p.ready ?? false,
            };
          }
        );
        setPlayers(playerList);
        if (playerList.length > 0 && playerList[0].id === user.id) {
          setIsHost(true);
        }
      })
      .on("broadcast", { event: "start_race" }, ({ payload }) => {
        setText(payload.text);
        setInputChars([]);
        setPhase("countdown");
        setCountdown(3);

        let count = 3;
        const interval = setInterval(() => {
          count--;
          setCountdown(count);
          if (count <= 0) {
            clearInterval(interval);
            setPhase("racing");
            startTimeRef.current = Date.now();
          }
        }, 1000);
      })
      .on("broadcast", { event: "player_update" }, ({ payload }) => {
        setPlayers((prev) =>
          prev.map((p) =>
            p.id === payload.id
              ? { ...p, progress: payload.progress, wpm: payload.wpm, finished: payload.finished }
              : p
          )
        );
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            id: user.id,
            username: profile.username,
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
    };
  }, [initialized, user, profile, code]);

  const startRace = useCallback(() => {
    const words = generateWords(getWordList("english200"), 40);
    const raceText = words.join(" ");
    channelRef.current?.send({
      type: "broadcast",
      event: "start_race",
      payload: { text: raceText },
    });
  }, []);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (phase !== "racing") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Shift" || e.key === "CapsLock") return;
      e.preventDefault();

      const chars = text.split("");

      if (e.key === "Backspace") {
        setInputChars((prev) => prev.slice(0, -1));
        return;
      }

      if (e.key.length !== 1 && e.key !== " ") return;
      const typed = e.key === " " ? " " : e.key;

      setInputChars((prev) => {
        const next = [...prev, typed];
        const correct = next.filter((c, i) => c === chars[i]).length;
        const progress = (correct / chars.length) * 100;
        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        const wpm = elapsed > 0 ? Math.round((correct / 5) / (elapsed / 60)) : 0;
        const finished = next.length >= chars.length;

        channelRef.current?.send({
          type: "broadcast",
          event: "player_update",
          payload: { id: user!.id, progress, wpm, finished },
        });

        if (finished) setPhase("finished");
        return next;
      });
    },
    [phase, text, user]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener("keydown", handleKeyDown);
    return () => el.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    if (phase === "racing") containerRef.current?.focus();
  }, [phase]);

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
        <p style={{ color: "var(--color-text-secondary)" }} className="mb-4">
          Sign in to join this room.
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

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      className="w-full max-w-3xl mx-auto outline-none"
    >
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold" style={{ color: "var(--color-accent)" }}>
            room: {code}
          </h1>
          <p className="text-xs mt-1" style={{ color: "var(--color-text-secondary)" }}>
            {players.length} player{players.length !== 1 ? "s" : ""} · share this URL to invite
          </p>
        </div>

        {isHost && phase === "lobby" && (
          <button
            onClick={startRace}
            disabled={players.length < 2}
            className="px-6 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-80 disabled:opacity-40 cursor-pointer"
            style={{ backgroundColor: "var(--color-accent)", color: "var(--color-bg)" }}
          >
            start race
          </button>
        )}
      </div>

      {phase === "lobby" && (
        <div className="space-y-2">
          {players.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-3 px-4 py-3 rounded-xl"
              style={{ backgroundColor: "var(--color-bg-secondary)" }}
            >
              <div
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: "var(--color-accent)" }}
              />
              <span style={{ color: "var(--color-text)" }}>{p.username}</span>
              {players[0]?.id === p.id && (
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
          ))}
        </div>
      )}

      {phase === "countdown" && (
        <div className="text-center py-20">
          <p
            className="text-7xl font-bold font-mono"
            style={{ color: "var(--color-accent)" }}
          >
            {countdown > 0 ? countdown : "GO!"}
          </p>
        </div>
      )}

      {(phase === "racing" || phase === "finished") && (
        <>
          <div className="space-y-2 mb-6">
            {players.map((p) => (
              <ProgressBar
                key={p.id}
                username={p.username}
                progress={p.progress}
                wpm={p.wpm}
                isMe={p.id === user.id}
                finished={p.finished}
              />
            ))}
          </div>

          <div
            className="font-mono leading-relaxed text-lg p-4 rounded-xl"
            style={{
              backgroundColor: "var(--color-bg-secondary)",
              fontFamily: "var(--font-typing)",
            }}
          >
            {text.split("").map((char, i) => {
              let color = "var(--color-text-secondary)";
              if (i < inputChars.length) {
                color = inputChars[i] === char ? "var(--color-text)" : "var(--color-error)";
              }
              const isCurrent = i === inputChars.length;

              return (
                <span
                  key={i}
                  style={{
                    color,
                    borderBottom: isCurrent ? "2px solid var(--color-caret)" : "none",
                  }}
                >
                  {char}
                </span>
              );
            })}
          </div>

          {phase === "finished" && isHost && (
            <button
              onClick={startRace}
              className="mt-6 px-6 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-80 cursor-pointer"
              style={{ backgroundColor: "var(--color-accent)", color: "var(--color-bg)" }}
            >
              race again
            </button>
          )}
        </>
      )}
    </div>
  );
}
