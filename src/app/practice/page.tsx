"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useAuthStore } from "@/stores/authStore";
import { createClient } from "@/lib/supabase/client";
import { KeyboardHeatmap } from "@/components/stats/KeyboardHeatmap";
import { calculateWpm, calculateAccuracy } from "@/lib/typing/engine";
import Link from "next/link";

export default function PracticePage() {
  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  const [weakChars, setWeakChars] = useState<Record<string, number>>({});
  const [drillText, setDrillText] = useState("");
  const [phase, setPhase] = useState<"loading" | "analysis" | "drilling" | "done">("loading");
  const [inputChars, setInputChars] = useState<string[]>([]);
  const [result, setResult] = useState<{ wpm: number; accuracy: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const startTimeRef = useRef(0);
  const correctRef = useRef(0);
  const totalRef = useRef(0);

  const fetchWeakChars = useCallback(async () => {
    if (!user) {
      setPhase("analysis");
      return;
    }

    const supabase = createClient();
    const { data: tests } = await supabase
      .from("test_results")
      .select("replay_data")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    const charErrors: Record<string, number> = {};
    tests?.forEach((t) => {
      const keystrokes = (t.replay_data as { keystrokes?: { key: string; correct: boolean }[] })
        ?.keystrokes;
      if (!keystrokes) return;
      keystrokes.forEach((k) => {
        if (!k.correct && k.key.length === 1) {
          const ch = k.key.toLowerCase();
          charErrors[ch] = (charErrors[ch] || 0) + 1;
        }
      });
    });

    setWeakChars(charErrors);
    setPhase("analysis");
  }, [user]);

  useEffect(() => {
    if (initialized) fetchWeakChars();
  }, [initialized, fetchWeakChars]);

  const generateDrill = useCallback(() => {
    const sorted = Object.entries(weakChars)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([ch]) => ch);

    if (sorted.length === 0) {
      const defaults = ["t", "h", "e", "a", "n", "s", "r", "i", "o"];
      sorted.push(...defaults.slice(0, 5));
    }

    const words: string[] = [];
    for (let i = 0; i < 30; i++) {
      let word = "";
      const len = 3 + Math.floor(Math.random() * 5);
      for (let j = 0; j < len; j++) {
        const pool = Math.random() < 0.6
          ? sorted
          : "abcdefghijklmnopqrstuvwxyz".split("");
        word += pool[Math.floor(Math.random() * pool.length)];
      }
      words.push(word);
    }

    setDrillText(words.join(" "));
    setInputChars([]);
    correctRef.current = 0;
    totalRef.current = 0;
    setResult(null);
    setPhase("drilling");
    startTimeRef.current = Date.now();
    setTimeout(() => containerRef.current?.focus(), 50);
  }, [weakChars]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (phase !== "drilling") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Shift" || e.key === "CapsLock") return;
      e.preventDefault();

      const chars = drillText.split("");

      if (e.key === "Backspace") {
        setInputChars((prev) => {
          if (prev.length === 0) return prev;
          return prev.slice(0, -1);
        });
        return;
      }

      if (e.key.length !== 1 && e.key !== " ") return;
      const typed = e.key === " " ? " " : e.key;

      setInputChars((prev) => {
        const next = [...prev, typed];
        const isCorrect = typed === chars[prev.length];
        if (isCorrect) correctRef.current++;
        totalRef.current++;

        if (next.length >= chars.length) {
          const elapsed = (Date.now() - startTimeRef.current) / 1000;
          const wpm = calculateWpm(correctRef.current, elapsed);
          const accuracy = calculateAccuracy(correctRef.current, totalRef.current);
          setResult({ wpm, accuracy });
          setPhase("done");
        }
        return next;
      });
    },
    [phase, drillText]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener("keydown", handleKeyDown);
    return () => el.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  const maxErrors = Math.max(1, ...Object.values(weakChars), 0);

  if (phase === "loading") {
    return (
      <div className="w-full max-w-3xl mx-auto text-center py-20">
        <p style={{ color: "var(--color-text-secondary)" }}>analyzing your typing patterns...</p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      className="w-full max-w-3xl mx-auto outline-none"
    >
      <h1
        className="text-2xl font-bold mb-2"
        style={{ color: "var(--color-accent)" }}
      >
        practice mode
      </h1>
      <p className="text-sm mb-8" style={{ color: "var(--color-text-secondary)" }}>
        Targeted drills based on your weakest characters.
        {!user && (
          <>
            {" "}
            <Link href="/login" style={{ color: "var(--color-accent)" }}>Sign in</Link> for personalized drills.
          </>
        )}
      </p>

      {phase === "analysis" && (
        <>
          {Object.keys(weakChars).length > 0 && (
            <div className="mb-8">
              <KeyboardHeatmap charErrors={weakChars} maxErrors={maxErrors} />
            </div>
          )}

          <div className="text-center">
            <button
              onClick={generateDrill}
              className="px-8 py-3 rounded-xl text-base font-bold transition-all duration-200 hover:scale-105 cursor-pointer"
              style={{ backgroundColor: "var(--color-accent)", color: "var(--color-bg)" }}
            >
              start drill
            </button>
            {Object.keys(weakChars).length > 0 && (
              <p className="mt-3 text-xs" style={{ color: "var(--color-text-secondary)" }}>
                Focusing on:{" "}
                {Object.entries(weakChars)
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 5)
                  .map(([ch]) => ch)
                  .join(", ")}
              </p>
            )}
          </div>
        </>
      )}

      {phase === "drilling" && (
        <div
          className="font-mono text-lg leading-relaxed p-4 rounded-xl"
          style={{
            backgroundColor: "var(--color-bg-secondary)",
            fontFamily: "var(--font-typing)",
          }}
        >
          {drillText.split("").map((char, i) => {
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
      )}

      {phase === "done" && result && (
        <div className="text-center py-8">
          <p className="text-4xl font-bold font-mono" style={{ color: "var(--color-accent)" }}>
            {result.wpm} wpm
          </p>
          <p className="text-lg mt-1" style={{ color: "var(--color-text)" }}>
            {result.accuracy}% accuracy
          </p>
          <button
            onClick={generateDrill}
            className="mt-6 px-6 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-80 cursor-pointer"
            style={{ backgroundColor: "var(--color-accent)", color: "var(--color-bg)" }}
          >
            drill again
          </button>
          <button
            onClick={() => setPhase("analysis")}
            className="mt-6 ml-3 px-6 py-2 rounded-lg text-sm font-medium transition-opacity hover:opacity-80 cursor-pointer"
            style={{
              backgroundColor: "var(--color-bg-secondary)",
              color: "var(--color-text-secondary)",
            }}
          >
            back to analysis
          </button>
        </div>
      )}
    </div>
  );
}
