"use client";

import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { useAuthStore } from "@/stores/authStore";
import { createClient } from "@/lib/supabase/client";
import { calculateWpm, calculateAccuracy } from "@/lib/typing/engine";
import { getDailyChallenge, getGMTDateString } from "@/lib/typing/daily";
import type { DailyChallenge } from "@/lib/typing/daily";
import Link from "next/link";

const DAILY_DURATION = 60;
const HIDDEN_VISIBLE_RANGE = 10;

interface DailyResult {
  user_id: string;
  wpm: number;
  accuracy: number;
  profiles: { username: string } | null;
}

export default function DailyPage() {
  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);

  const [challenge, setChallenge] = useState<DailyChallenge | null>(null);
  const [results, setResults] = useState<DailyResult[]>([]);
  const [myResult, setMyResult] = useState<{
    wpm: number;
    accuracy: number;
  } | null>(null);
  const [phase, setPhase] = useState<
    "loading" | "ready" | "typing" | "done"
  >("loading");
  const [inputChars, setInputChars] = useState<string[]>([]);
  const [timeLeft, setTimeLeft] = useState(DAILY_DURATION);

  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const startTimeRef = useRef(0);
  const correctRef = useRef(0);
  const totalRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const wpmHistoryRef = useRef<number[]>([]);
  const finishedRef = useRef(false);
  const inputCharsRef = useRef<string[]>([]);

  const [scrollOffset, setScrollOffset] = useState(0);

  const todayStr = useMemo(() => getGMTDateString(), []);

  const fetchResults = useCallback(async () => {
    const supabase = createClient();
    const { data: res } = await supabase
      .from("daily_challenge_results")
      .select("user_id, wpm, accuracy, profiles(username)")
      .eq("challenge_date", todayStr)
      .order("wpm", { ascending: false })
      .limit(50);

    setResults((res as unknown as DailyResult[]) ?? []);
    return (res as unknown as DailyResult[]) ?? [];
  }, [todayStr]);

  useEffect(() => {
    if (!initialized) return;

    const ch = getDailyChallenge(todayStr);
    setChallenge(ch);

    fetchResults().then((res) => {
      if (user) {
        const existing = res.find((r) => r.user_id === user.id);
        if (existing) {
          setMyResult({ wpm: existing.wpm, accuracy: existing.accuracy });
          setPhase("done");
          return;
        }
      }
      setPhase("ready");
    });
  }, [initialized, user, todayStr, fetchResults]);

  const finishTest = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const elapsed = (Date.now() - startTimeRef.current) / 1000;
    const wpm = calculateWpm(correctRef.current, elapsed);
    const accuracy = calculateAccuracy(correctRef.current, totalRef.current);
    setMyResult({ wpm, accuracy });
    setPhase("done");

    if (user && challenge) {
      const supabase = createClient();
      supabase
        .from("daily_challenge_results")
        .insert({
          challenge_date: todayStr,
          user_id: user.id,
          wpm,
          accuracy,
          gimmick: challenge.gimmick.id,
        })
        .then(() => fetchResults());
    }
  }, [user, challenge, todayStr, fetchResults]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (phase !== "typing" || !challenge) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Shift" || e.key === "CapsLock" || e.key === "Tab") return;
      e.preventDefault();

      const chars = challenge.text.split("");

      if (e.key === "Backspace") {
        setInputChars((prev) => {
          if (prev.length === 0) return prev;
          const removed = prev[prev.length - 1];
          const wasCorrect = removed === chars[prev.length - 1];
          if (wasCorrect) correctRef.current--;
          totalRef.current = Math.max(0, totalRef.current - 1);
          const next = prev.slice(0, -1);
          inputCharsRef.current = next;
          return next;
        });
        return;
      }

      if (e.key.length !== 1 && e.key !== " ") return;
      const typed = e.key === " " ? " " : e.key;

      setInputChars((prev) => {
        if (prev.length >= chars.length) return prev;
        const next = [...prev, typed];
        const isCorrect = typed === chars[prev.length];
        if (isCorrect) correctRef.current++;
        totalRef.current++;
        inputCharsRef.current = next;
        return next;
      });
    },
    [phase, challenge]
  );

  useEffect(() => {
    if (phase !== "typing") return;
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener("keydown", handleKeyDown);
    return () => el.removeEventListener("keydown", handleKeyDown);
  }, [phase, handleKeyDown]);

  // Auto-scroll to keep cursor visible in 3-line viewport
  useEffect(() => {
    if (phase !== "typing" || !textRef.current || !innerRef.current) return;

    const fontSize = 20;
    const lineHeight = fontSize * 1.6;
    const cursorIdx = inputChars.length;
    const el = innerRef.current.querySelector(
      `[data-ci="${cursorIdx}"]`
    ) as HTMLElement | null;

    if (el) {
      const innerRect = innerRef.current.getBoundingClientRect();
      const elRect = el.getBoundingClientRect();
      const relTop = elRect.top - innerRect.top;
      const lineIndex = Math.floor(relTop / lineHeight);
      if (lineIndex > 1) {
        setScrollOffset((lineIndex - 1) * lineHeight);
      }
    }
  }, [inputChars.length, phase]);

  const startTyping = () => {
    setPhase("typing");
    setInputChars([]);
    inputCharsRef.current = [];
    correctRef.current = 0;
    totalRef.current = 0;
    finishedRef.current = false;
    wpmHistoryRef.current = [];
    setTimeLeft(DAILY_DURATION);
    setScrollOffset(0);
    startTimeRef.current = Date.now();

    timerRef.current = setInterval(() => {
      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      const remaining = Math.max(0, DAILY_DURATION - elapsed);
      setTimeLeft(Math.ceil(remaining));

      wpmHistoryRef.current.push(
        calculateWpm(correctRef.current, elapsed)
      );

      if (remaining <= 0) {
        finishTest();
      }
    }, 1000);

    setTimeout(() => containerRef.current?.focus(), 50);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  if (phase === "loading") {
    return (
      <div className="w-full max-w-3xl mx-auto text-center py-20">
        <p style={{ color: "var(--color-text-secondary)" }}>loading...</p>
      </div>
    );
  }

  const isHiddenGimmick = challenge?.gimmick.displayEffect === "hidden";

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      className="w-full max-w-3xl mx-auto outline-none"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1
            className="text-2xl font-bold"
            style={{ color: "var(--color-accent)" }}
          >
            daily challenge
          </h1>
          <p
            className="text-sm mt-1"
            style={{ color: "var(--color-text-secondary)" }}
          >
            {new Date().toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        {phase === "typing" && (
          <div
            className="text-3xl font-bold font-mono tabular-nums"
            style={{
              color:
                timeLeft <= 10
                  ? "var(--color-error)"
                  : "var(--color-accent)",
            }}
          >
            {timeLeft}s
          </div>
        )}
      </div>

      {/* Gimmick Badge */}
      {challenge && (
        <div
          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg mb-6 text-sm"
          style={{
            backgroundColor: "var(--color-bg-secondary)",
            border: "1px solid var(--color-border)",
          }}
        >
          <span
            className="font-bold font-mono"
            style={{ color: "var(--color-accent)" }}
          >
            {challenge.gimmick.name}
          </span>
          <span style={{ color: "var(--color-text-secondary)" }}>—</span>
          <span style={{ color: "var(--color-text-secondary)" }}>
            {challenge.gimmick.description}
          </span>
        </div>
      )}

      {/* Ready Phase */}
      {phase === "ready" && (
        <div className="text-center py-12">
          <p
            className="text-sm mb-2"
            style={{ color: "var(--color-text-secondary)" }}
          >
            60 seconds — type as fast as you can
          </p>
          {!user && (
            <p
              className="text-sm mb-4"
              style={{ color: "var(--color-text-secondary)" }}
            >
              <Link href="/login" style={{ color: "var(--color-accent)" }}>
                Sign in
              </Link>{" "}
              to save your result to the leaderboard.
            </p>
          )}
          <button
            onClick={startTyping}
            className="px-8 py-3 rounded-xl text-base font-bold transition-all duration-200 hover:scale-105 cursor-pointer"
            style={{
              backgroundColor: "var(--color-accent)",
              color: "var(--color-bg)",
            }}
          >
            start challenge
          </button>
        </div>
      )}

      {/* Typing Phase */}
      {phase === "typing" && challenge && (
        <TypingDisplay
          text={challenge.text}
          inputChars={inputChars}
          isHidden={isHiddenGimmick ?? false}
          textRef={textRef}
          innerRef={innerRef}
          scrollOffset={scrollOffset}
        />
      )}

      {/* Results Phase */}
      {phase === "done" && myResult && (
        <div className="text-center py-8">
          <p
            className="text-5xl font-bold font-mono"
            style={{ color: "var(--color-accent)" }}
          >
            {myResult.wpm}{" "}
            <span className="text-2xl font-medium">wpm</span>
          </p>
          <p
            className="text-lg mt-2 font-mono"
            style={{ color: "var(--color-text)" }}
          >
            {myResult.accuracy}% accuracy
          </p>
          <p
            className="text-sm mt-4"
            style={{ color: "var(--color-text-secondary)" }}
          >
            Come back tomorrow for a new challenge!
          </p>
        </div>
      )}

      {/* Leaderboard */}
      {(phase === "done" || phase === "ready") && results.length > 0 && (
        <div className="mt-8">
          <h3
            className="text-sm font-medium uppercase tracking-widest mb-4"
            style={{ color: "var(--color-text-secondary)" }}
          >
            today&apos;s leaderboard
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ color: "var(--color-text-secondary)" }}>
                  <th className="text-left py-2 px-3 w-12 text-xs">#</th>
                  <th className="text-left py-2 px-3 text-xs">player</th>
                  <th className="text-right py-2 px-3 text-xs">wpm</th>
                  <th className="text-right py-2 px-3 text-xs">accuracy</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr
                    key={`${r.user_id}-${i}`}
                    className="border-t"
                    style={{ borderColor: "var(--color-border)" }}
                  >
                    <td
                      className="py-2 px-3 font-mono"
                      style={{
                        color:
                          i < 3
                            ? "var(--color-accent)"
                            : "var(--color-text-secondary)",
                      }}
                    >
                      {i + 1}
                    </td>
                    <td
                      className="py-2 px-3"
                      style={{ color: "var(--color-text)" }}
                    >
                      <Link
                        href={`/u/${r.profiles?.username ?? ""}`}
                        className="hover:opacity-80 transition-opacity"
                        style={{ color: "var(--color-text)" }}
                      >
                        {r.profiles?.username ?? "unknown"}
                      </Link>
                    </td>
                    <td
                      className="py-2 px-3 text-right font-mono"
                      style={{ color: "var(--color-accent)" }}
                    >
                      {r.wpm}
                    </td>
                    <td
                      className="py-2 px-3 text-right font-mono"
                      style={{ color: "var(--color-text)" }}
                    >
                      {r.accuracy}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// --- Scrolling text display with gimmick effects ---

function TypingDisplay({
  text,
  inputChars,
  isHidden,
  textRef,
  innerRef,
  scrollOffset,
}: {
  text: string;
  inputChars: string[];
  isHidden: boolean;
  textRef: React.RefObject<HTMLDivElement | null>;
  innerRef: React.RefObject<HTMLDivElement | null>;
  scrollOffset: number;
}) {
  const fontSize = 20;
  const chars = text.split("");

  return (
    <div
      ref={textRef}
      className="relative overflow-hidden rounded-xl p-5"
      style={{
        fontSize,
        lineHeight: 1.6,
        fontFamily: "var(--font-typing)",
        height: `${fontSize * 1.6 * 3}px`,
        backgroundColor: "var(--color-bg-secondary)",
      }}
    >
      <div
        ref={innerRef}
        className="relative transition-transform duration-100 ease-out"
        style={{ transform: `translateY(-${scrollOffset}px)` }}
      >
        {chars.map((char, i) => {
          const isTyped = i < inputChars.length;
          const isCurrent = i === inputChars.length;

          let color = "var(--color-text-secondary)";
          if (isTyped) {
            color =
              inputChars[i] === char
                ? "var(--color-text)"
                : "var(--color-error)";
          }

          let blur = "none";
          let opacity = 1;
          if (isHidden && !isTyped) {
            const dist = i - inputChars.length;
            if (dist > HIDDEN_VISIBLE_RANGE) {
              const blurAmt = Math.min((dist - HIDDEN_VISIBLE_RANGE) * 1.5, 12);
              blur = `blur(${blurAmt}px)`;
              opacity = Math.max(0.15, 1 - (dist - HIDDEN_VISIBLE_RANGE) * 0.06);
            }
          }

          return (
            <span
              key={i}
              data-ci={i}
              style={{
                color,
                filter: blur,
                opacity,
                borderBottom: isCurrent
                  ? "2px solid var(--color-caret)"
                  : "none",
                transition: isHidden ? "filter 0.1s, opacity 0.1s" : undefined,
              }}
            >
              {char}
            </span>
          );
        })}
      </div>
    </div>
  );
}
