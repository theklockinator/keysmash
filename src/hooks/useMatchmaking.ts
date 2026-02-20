"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { joinMatchmakingQueue, joinMatchChannel, MatchState, PlayerProgress } from "@/lib/ranked/realtime";
import type { RealtimeChannel } from "@supabase/supabase-js";

export type MatchPhase = "idle" | "queuing" | "countdown" | "racing" | "finished";

interface UseMatchmakingReturn {
  phase: MatchPhase;
  matchState: MatchState | null;
  queueCount: number;
  queueTime: number;
  userElo: number;
  joinQueue: (userId: string, username: string, elo: number, duration: number) => void;
  leaveQueue: () => void;
  sendProgress: (progress: number, wpm: number, finished: boolean) => void;
}

export function useMatchmaking(): UseMatchmakingReturn {
  const [phase, setPhase] = useState<MatchPhase>("idle");
  const [matchState, setMatchState] = useState<MatchState | null>(null);
  const [queueCount, setQueueCount] = useState(0);
  const [queueTime, setQueueTime] = useState(0);
  const [userElo, setUserElo] = useState(0);

  const queueRef = useRef<{ channel: RealtimeChannel; leave: () => void } | null>(null);
  const matchRef = useRef<{
    channel: RealtimeChannel;
    sendProgress: (p: number, w: number, f: boolean) => void;
    leave: () => void;
  } | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queueStartRef = useRef<number>(0);
  const userIdRef = useRef<string>("");
  const progressCallbackRef = useRef<((prog: PlayerProgress) => void) | null>(null);

  const cleanup = useCallback(() => {
    queueRef.current?.leave();
    queueRef.current = null;
    matchRef.current?.leave();
    matchRef.current = null;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (countdownTimerRef.current) {
      clearTimeout(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  const joinQueue = useCallback(
    (userId: string, username: string, elo: number, duration: number) => {
      cleanup();
      userIdRef.current = userId;
      setUserElo(elo);
      setPhase("queuing");
      setQueueTime(0);
      queueStartRef.current = Date.now();

      timerRef.current = setInterval(() => {
        setQueueTime(Math.floor((Date.now() - queueStartRef.current) / 1000));
      }, 1000);

      const handle = joinMatchmakingQueue(
        { userId, username, elo, joinedAt: Date.now(), duration },
        (match) => {
          setMatchState(match);
          setPhase("countdown");

          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }

          const delay = Math.max(0, match.countdownEnd - Date.now());
          countdownTimerRef.current = setTimeout(() => {
            setPhase("racing");
          }, delay);

          const applyProgress = (prog: PlayerProgress) => {
            setMatchState((prev) => {
              if (!prev) return prev;
              const updated = {
                ...prev,
                players: prev.players.map((p) =>
                  p.id === prog.userId
                    ? { ...p, progress: prog.progress, wpm: prog.wpm, finished: prog.finished }
                    : p
                ),
              };
              if (updated.players.every((p) => p.finished)) {
                updated.status = "finished";
                setTimeout(() => setPhase("finished"), 0);
              }
              return updated;
            });
          };

          const matchHandle = joinMatchChannel(
            match.matchId,
            userId,
            (state) => {
              setMatchState(state);
              if (state.status === "racing") setPhase("racing");
              if (state.status === "finished") setPhase("finished");
            },
            applyProgress
          );
          matchRef.current = matchHandle;
          progressCallbackRef.current = applyProgress;
        },
        setQueueCount
      );
      queueRef.current = handle;
    },
    [cleanup]
  );

  const leaveQueue = useCallback(() => {
    cleanup();
    setPhase("idle");
    setMatchState(null);
    setQueueCount(0);
    setQueueTime(0);
  }, [cleanup]);

  const sendProgress = useCallback(
    (progress: number, wpm: number, finished: boolean) => {
      matchRef.current?.sendProgress(progress, wpm, finished);
      progressCallbackRef.current?.({ userId: userIdRef.current, progress, wpm, finished });
    },
    []
  );

  return {
    phase,
    matchState,
    queueCount,
    queueTime,
    userElo,
    joinQueue,
    leaveQueue,
    sendProgress,
  };
}
