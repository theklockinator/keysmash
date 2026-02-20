"use client";

import { useTypingStore } from "@/stores/typingStore";
import { TestMode } from "@/lib/typing/engine";
import { wordListOptions, WordListId } from "@/lib/typing/wordlists";

const timeModes = [15, 30, 60, 120];
const wordModes = [10, 25, 50, 100];

export function ModeSelector() {
  const config = useTypingStore((s) => s.config);
  const setConfig = useTypingStore((s) => s.setConfig);
  const status = useTypingStore((s) => s.status);
  const wordListId = useTypingStore((s) => s.wordListId);
  const setWordList = useTypingStore((s) => s.setWordList);

  if (status === "running") return null;

  const activeMode = config.mode;

  return (
    <div
      className="flex flex-wrap items-center justify-center gap-2 rounded-xl px-4 py-2"
      style={{ backgroundColor: "var(--color-bg-secondary)" }}
    >
      <ModeButton
        active={activeMode === "time"}
        onClick={() => setConfig({ mode: "time" as TestMode, duration: config.duration || 30, wordCount: 0 })}
      >
        time
      </ModeButton>
      <ModeButton
        active={activeMode === "words"}
        onClick={() => setConfig({ mode: "words" as TestMode, duration: 0, wordCount: config.wordCount || 25 })}
      >
        words
      </ModeButton>

      <div
        className="w-px h-5 mx-2"
        style={{ backgroundColor: "var(--color-border)" }}
      />

      {activeMode === "time" &&
        timeModes.map((t) => (
          <ModeButton
            key={t}
            active={config.duration === t}
            onClick={() => setConfig({ duration: t })}
          >
            {t}
          </ModeButton>
        ))}

      {activeMode === "words" &&
        wordModes.map((w) => (
          <ModeButton
            key={w}
            active={config.wordCount === w}
            onClick={() => setConfig({ wordCount: w })}
          >
            {w}
          </ModeButton>
        ))}

      <div
        className="w-px h-5 mx-2"
        style={{ backgroundColor: "var(--color-border)" }}
      />

      <select
        value={wordListId}
        onChange={(e) => setWordList(e.target.value as WordListId)}
        className="text-xs rounded-lg px-2 py-1 outline-none cursor-pointer border-0"
        style={{
          backgroundColor: "var(--color-bg)",
          color: "var(--color-text-secondary)",
        }}
      >
        {wordListOptions.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function ModeButton({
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
