"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { motion } from "framer-motion";
import type { MatchState } from "@/lib/ranked/realtime";
import {
  WordState,
  initWordStates,
  calculateWpm,
  calculateAccuracy,
} from "@/lib/typing/engine";
import { WordDisplay } from "@/components/typing/WordDisplay";
import { useSettingsStore } from "@/stores/settingsStore";
import { ProgressBar } from "./ProgressBar";
import { RankBadge } from "./RankBadge";
import { WpmCompareChart, type WpmSnapshot } from "./WpmCompareChart";
import { calculateElo } from "@/lib/ranked/elo";

interface MatchArenaProps {
  matchState: MatchState;
  userId: string;
  phase: "countdown" | "racing" | "finished";
  onSendProgress: (progress: number, wpm: number, finished: boolean) => void;
  onPlayAgain: () => void;
}

export function MatchArena({
  matchState,
  userId,
  phase,
  onSendProgress,
  onPlayAgain,
}: MatchArenaProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const fontSize = useSettingsStore((s) => s.fontSize);

  const rawWords = useRef(matchState.text.split(" "));
  const [words, setWords] = useState<WordState[]>(() =>
    initWordStates(rawWords.current)
  );
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [currentCharIndex, setCurrentCharIndex] = useState(0);
  const [correctChars, setCorrectChars] = useState(0);
  const [incorrectChars, setIncorrectChars] = useState(0);
  const [totalTyped, setTotalTyped] = useState(0);

  const [countdown, setCountdown] = useState(3);
  const [timeLeft, setTimeLeft] = useState(matchState.duration);
  const startTimeRef = useRef<number>(0);
  const finishedRef = useRef(false);
  const correctCharsRef = useRef(0);
  const pendingProgressRef = useRef<{
    progress: number;
    wpm: number;
    finished: boolean;
  } | null>(null);
  const wpmHistoryRef = useRef<WpmSnapshot[]>([]);
  const [wpmHistory, setWpmHistory] = useState<WpmSnapshot[]>([]);
  const matchPlayersRef = useRef(matchState.players);

  useEffect(() => {
    correctCharsRef.current = correctChars;
  }, [correctChars]);

  useEffect(() => {
    matchPlayersRef.current = matchState.players;
  }, [matchState.players]);

  // Set the start time and begin the match timer when racing starts
  useEffect(() => {
    if (phase === "racing") {
      startTimeRef.current = Date.now();
      wpmHistoryRef.current = [];
      const interval = setInterval(() => {
        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        const remaining = Math.max(0, matchState.duration - elapsed);
        setTimeLeft(Math.ceil(remaining));

        const players = matchPlayersRef.current;
        const oppPlayer = players.find((p) => p.id !== userId);
        const sec = Math.round(elapsed);
        const liveMyWpm = elapsed > 0.5
          ? calculateWpm(correctCharsRef.current, elapsed)
          : 0;
        if (
          sec > 0 &&
          (wpmHistoryRef.current.length === 0 ||
            wpmHistoryRef.current[wpmHistoryRef.current.length - 1].time < sec)
        ) {
          wpmHistoryRef.current.push({
            time: sec,
            myWpm: liveMyWpm,
            opponentWpm: oppPlayer?.wpm ?? 0,
          });
        }

        if (remaining <= 0 && !finishedRef.current) {
          finishedRef.current = true;
          clearInterval(interval);
          const finalWpm = calculateWpm(correctCharsRef.current, matchState.duration);
          const last = wpmHistoryRef.current[wpmHistoryRef.current.length - 1];
          if (last && last.time === matchState.duration) {
            last.myWpm = finalWpm;
            last.opponentWpm = oppPlayer?.wpm ?? 0;
          } else {
            wpmHistoryRef.current.push({
              time: matchState.duration,
              myWpm: finalWpm,
              opponentWpm: oppPlayer?.wpm ?? 0,
            });
          }
          pendingProgressRef.current = {
            progress: 100,
            wpm: finalWpm,
            finished: true,
          };
          setWpmHistory([...wpmHistoryRef.current]);
        }
      }, 100);
      return () => clearInterval(interval);
    }
  }, [phase, matchState.duration, userId]);

  // Countdown display
  useEffect(() => {
    if (phase === "countdown") {
      const interval = setInterval(() => {
        const remaining = Math.ceil(
          (matchState.countdownEnd - Date.now()) / 1000
        );
        setCountdown(remaining);
      }, 100);
      return () => clearInterval(interval);
    }
  }, [phase, matchState.countdownEnd]);

  // Flush pending progress after render
  useEffect(() => {
    if (pendingProgressRef.current) {
      const { progress, wpm, finished } = pendingProgressRef.current;
      pendingProgressRef.current = null;
      onSendProgress(progress, wpm, finished);
    }
  });

  const totalCharsInText = matchState.text.length;

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (phase !== "racing" || finishedRef.current) return;
      if (e.key === "Escape") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (
        e.key === "Shift" ||
        e.key === "CapsLock" ||
        e.key === "Control" ||
        e.key === "Alt" ||
        e.key === "Meta"
      )
        return;
      e.preventDefault();

      const raw = rawWords.current;

      if (e.key === "Backspace") {
        if (currentCharIndex === 0) return;

        const wordLen = raw[currentWordIndex].length;
        const isExtra = currentCharIndex > wordLen;

        setWords((prevWords) => {
          const newWords = [...prevWords];
          const word = {
            ...newWords[currentWordIndex],
            chars: [...newWords[currentWordIndex].chars],
          };
          if (isExtra) {
            word.chars.pop();
          } else {
            word.chars[currentCharIndex - 1] = {
              ...word.chars[currentCharIndex - 1],
              status: "pending",
            };
          }
          newWords[currentWordIndex] = word;
          return newWords;
        });
        setCurrentCharIndex(currentCharIndex - 1);
        return;
      }

      if (e.key === " ") {
        if (currentCharIndex === 0) return;

        const wordHasError =
          words[currentWordIndex].chars.some(
            (c) => c.status === "incorrect" || c.status === "extra"
          ) || currentCharIndex < raw[currentWordIndex].length;

        setWords((prevWords) => {
          const newWords = [...prevWords];
          const word = { ...newWords[currentWordIndex] };
          word.completed = true;
          word.hasError = wordHasError;
          newWords[currentWordIndex] = word;
          return newWords;
        });

        const nextWordIndex = currentWordIndex + 1;
        if (nextWordIndex >= raw.length) return;

        const spaceCorrect = !wordHasError;
        const newCorrect = correctChars + (spaceCorrect ? 1 : 0);
        setCorrectChars(newCorrect);
        setTotalTyped((t) => t + 1);
        setCurrentWordIndex(nextWordIndex);
        setCurrentCharIndex(0);

        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        const charsSoFar = raw
          .slice(0, nextWordIndex)
          .reduce((sum, w) => sum + w.length + 1, 0);
        const progress = (charsSoFar / totalCharsInText) * 100;
        const wpm = calculateWpm(newCorrect, elapsed);
        pendingProgressRef.current = { progress, wpm, finished: false };
        return;
      }

      if (e.key.length !== 1) return;

      const targetChar = raw[currentWordIndex][currentCharIndex];
      const isWithinWord = currentCharIndex < raw[currentWordIndex].length;

      setWords((prevWords) => {
        const newWords = [...prevWords];
        const word = {
          ...newWords[currentWordIndex],
          chars: [...newWords[currentWordIndex].chars],
        };

        if (isWithinWord) {
          const isCorrect = e.key === targetChar;
          word.chars[currentCharIndex] = {
            char: targetChar,
            status: isCorrect ? "correct" : "incorrect",
          };
          if (!isCorrect) word.hasError = true;
        } else {
          word.chars.push({ char: e.key, status: "extra" });
          word.hasError = true;
        }

        newWords[currentWordIndex] = word;
        return newWords;
      });

      const isCorrect = isWithinWord && e.key === targetChar;
      const newCorrect = correctChars + (isCorrect ? 1 : 0);
      setCurrentCharIndex((ci) => ci + 1);
      setTotalTyped((t) => t + 1);
      if (isCorrect) setCorrectChars(newCorrect);
      if (!isCorrect && isWithinWord) setIncorrectChars((c) => c + 1);

      const elapsed = (Date.now() - startTimeRef.current) / 1000;
      const charsSoFar =
        raw.slice(0, currentWordIndex).reduce((sum, w) => sum + w.length + 1, 0) +
        currentCharIndex +
        1;
      const progress = (charsSoFar / totalCharsInText) * 100;
      const wpm = calculateWpm(newCorrect, elapsed);
      pendingProgressRef.current = { progress, wpm, finished: false };
    },
    [
      phase,
      words,
      currentWordIndex,
      currentCharIndex,
      correctChars,
      totalTyped,
      totalCharsInText,
    ]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener("keydown", handleKeyDown);
    return () => el.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    containerRef.current?.focus();
  }, [phase]);

  const me = matchState.players.find((p) => p.id === userId);
  const opponent = matchState.players.find((p) => p.id !== userId);

  if (phase === "countdown") {
    return (
      <div className="text-center py-20">
        <motion.div
          key={countdown}
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 1.5, opacity: 0 }}
          className="text-7xl font-bold font-mono"
          style={{ color: "var(--color-accent)" }}
        >
          {countdown > 0 ? countdown : "GO!"}
        </motion.div>
        <p
          className="mt-4 text-sm"
          style={{ color: "var(--color-text-secondary)" }}
        >
          vs {opponent?.username ?? "opponent"} · {matchState.duration}s
        </p>
      </div>
    );
  }

  if (phase === "finished") {
    const iWon = me && opponent && me.wpm > opponent.wpm;
    const isDraw = me && opponent && me.wpm === opponent.wpm;
    const eloResult =
      me && opponent
        ? calculateElo(
            me.elo,
            opponent.elo,
            iWon ? "a" : isDraw ? "draw" : "b"
          )
        : null;

    const accuracy = calculateAccuracy(correctChars, totalTyped);

    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <p
          className="text-4xl font-bold mb-2"
          style={{
            color: iWon
              ? "var(--color-accent)"
              : isDraw
              ? "var(--color-text)"
              : "var(--color-error)",
          }}
        >
          {iWon ? "VICTORY" : isDraw ? "DRAW" : "DEFEAT"}
        </p>

        <div className="grid grid-cols-2 gap-8 my-8 max-w-md mx-auto">
          <div className="text-center">
            <p
              className="font-medium mb-1"
              style={{ color: "var(--color-accent)" }}
            >
              {me?.username}
            </p>
            <p
              className="text-3xl font-mono font-bold"
              style={{ color: "var(--color-text)" }}
            >
              {me?.wpm ?? 0}
            </p>
            <p
              className="text-xs"
              style={{ color: "var(--color-text-secondary)" }}
            >
              wpm
            </p>
            <p
              className="text-sm font-mono mt-1"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {accuracy}% accuracy
            </p>
            {eloResult && (
              <div className="mt-2">
                <RankBadge elo={eloResult.newRatingA} size="sm" />
                <p
                  className="text-xs mt-1"
                  style={{
                    color: iWon
                      ? "var(--color-accent)"
                      : "var(--color-error)",
                  }}
                >
                  {iWon ? "+" : "-"}
                  {eloResult.change}
                </p>
              </div>
            )}
          </div>
          <div className="text-center">
            <p
              className="font-medium mb-1"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {opponent?.username}
            </p>
            <p
              className="text-3xl font-mono font-bold"
              style={{ color: "var(--color-text)" }}
            >
              {opponent?.wpm ?? 0}
            </p>
            <p
              className="text-xs"
              style={{ color: "var(--color-text-secondary)" }}
            >
              wpm
            </p>
            {eloResult && opponent && (
              <div className="mt-2">
                <RankBadge elo={eloResult.newRatingB} size="sm" />
              </div>
            )}
          </div>
        </div>

        <WpmCompareChart
          data={wpmHistory}
          myName={me?.username ?? "you"}
          opponentName={opponent?.username ?? "opponent"}
        />

        <button
          onClick={onPlayAgain}
          className="mt-6 px-8 py-2.5 rounded-lg text-sm font-medium transition-opacity hover:opacity-80 cursor-pointer"
          style={{
            backgroundColor: "var(--color-accent)",
            color: "var(--color-bg)",
          }}
        >
          play again
        </button>
      </motion.div>
    );
  }

  return (
    <div ref={containerRef} tabIndex={0} className="w-full outline-none">
      <div className="flex items-center justify-between mb-4">
        <div className="space-y-2 flex-1">
          {matchState.players.map((p) => (
            <ProgressBar
              key={p.id}
              username={p.username}
              progress={p.progress}
              wpm={p.wpm}
              isMe={p.id === userId}
              finished={p.finished}
            />
          ))}
        </div>
        <div
          className="ml-6 text-2xl font-mono font-bold tabular-nums"
          style={{
            color: timeLeft <= 5 ? "var(--color-error)" : "var(--color-accent)",
          }}
        >
          {timeLeft}s
        </div>
      </div>

      <WordDisplay
        words={words}
        currentWordIndex={currentWordIndex}
        currentCharIndex={currentCharIndex}
        status="running"
        fontSize={fontSize}
      />
    </div>
  );
}
