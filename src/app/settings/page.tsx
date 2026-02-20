"use client";

import { useSettingsStore, CursorStyle, SoundPack } from "@/stores/settingsStore";
import { themePresets, Theme } from "@/lib/themes/presets";

const fonts = [
  { id: "'Geist Mono', monospace", label: "Geist Mono" },
  { id: "'Courier New', monospace", label: "Courier New" },
  { id: "monospace", label: "System Mono" },
];

const cursorStyles: { id: CursorStyle; label: string }[] = [
  { id: "line", label: "Line" },
  { id: "block", label: "Block" },
  { id: "underline", label: "Underline" },
];

const soundPacks: { id: SoundPack; label: string }[] = [
  { id: "none", label: "None" },
  { id: "mechanical", label: "Mechanical" },
  { id: "soft", label: "Soft" },
  { id: "typewriter", label: "Typewriter" },
];

export default function SettingsPage() {
  const store = useSettingsStore();

  return (
    <div className="w-full max-w-3xl mx-auto">
      <h1
        className="text-2xl font-bold mb-8"
        style={{ color: "var(--color-accent)" }}
      >
        settings
      </h1>

      <Section title="theme">
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
          {themePresets.map((t: Theme) => (
            <button
              key={t.id}
              onClick={() => store.setTheme(t)}
              className="rounded-lg p-3 text-xs font-medium transition-all duration-150 cursor-pointer border-2"
              style={{
                backgroundColor: t.colors.bg,
                color: t.colors.text,
                borderColor:
                  store.theme.id === t.id
                    ? t.colors.accent
                    : t.colors.border,
              }}
            >
              <div
                className="w-full h-1 rounded mb-2"
                style={{ backgroundColor: t.colors.accent }}
              />
              {t.name}
            </button>
          ))}
        </div>
      </Section>

      <Section title="typography">
        <div className="flex flex-wrap gap-4">
          <div className="flex flex-col gap-2">
            <label
              className="text-xs uppercase tracking-wide"
              style={{ color: "var(--color-text-secondary)" }}
            >
              font
            </label>
            <select
              value={store.fontFamily}
              onChange={(e) => store.setFontFamily(e.target.value)}
              className="rounded-lg px-3 py-2 text-sm outline-none cursor-pointer border"
              style={{
                backgroundColor: "var(--color-bg-secondary)",
                color: "var(--color-text)",
                borderColor: "var(--color-border)",
              }}
            >
              {fonts.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label
              className="text-xs uppercase tracking-wide"
              style={{ color: "var(--color-text-secondary)" }}
            >
              size: {store.fontSize}px
            </label>
            <input
              type="range"
              min={14}
              max={36}
              value={store.fontSize}
              onChange={(e) => store.setFontSize(Number(e.target.value))}
              className="w-40 accent-current"
              style={{ color: "var(--color-accent)" }}
            />
          </div>
        </div>
      </Section>

      <Section title="caret">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex gap-2">
            {cursorStyles.map((c) => (
              <OptionButton
                key={c.id}
                active={store.cursorStyle === c.id}
                onClick={() => store.setCursorStyle(c.id)}
              >
                {c.label}
              </OptionButton>
            ))}
          </div>
          <Toggle
            label="smooth caret"
            checked={store.smoothCaret}
            onChange={store.setSmoothCaret}
          />
        </div>
      </Section>

      <Section title="sound">
        <div className="flex gap-2">
          {soundPacks.map((s) => (
            <OptionButton
              key={s.id}
              active={store.soundPack === s.id}
              onClick={() => store.setSoundPack(s.id)}
            >
              {s.label}
            </OptionButton>
          ))}
        </div>
      </Section>

      <Section title="interface">
        <div className="flex flex-wrap gap-6">
          <Toggle
            label="live WPM"
            checked={store.showLiveWpm}
            onChange={store.setShowLiveWpm}
          />
          <Toggle
            label="timer"
            checked={store.showTimer}
            onChange={store.setShowTimer}
          />
          <Toggle
            label="progress bar"
            checked={store.showProgressBar}
            onChange={store.setShowProgressBar}
          />
          <Toggle
            label="focus mode"
            checked={store.focusMode}
            onChange={store.setFocusMode}
          />
        </div>
      </Section>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-8">
      <h2
        className="text-sm font-medium uppercase tracking-widest mb-4"
        style={{ color: "var(--color-text-secondary)" }}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

function OptionButton({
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
      className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150 cursor-pointer"
      style={{
        backgroundColor: active ? "var(--color-accent)" : "var(--color-bg-secondary)",
        color: active ? "var(--color-bg)" : "var(--color-text-secondary)",
      }}
    >
      {children}
    </button>
  );
}

function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-2 cursor-pointer select-none">
      <div
        className="relative w-9 h-5 rounded-full transition-colors duration-200"
        style={{
          backgroundColor: checked
            ? "var(--color-accent)"
            : "var(--color-bg-secondary)",
        }}
        onClick={() => onChange(!checked)}
      >
        <div
          className="absolute top-0.5 w-4 h-4 rounded-full transition-all duration-200"
          style={{
            left: checked ? 18 : 2,
            backgroundColor: checked ? "var(--color-bg)" : "var(--color-text-secondary)",
          }}
        />
      </div>
      <span
        className="text-sm"
        style={{ color: "var(--color-text-secondary)" }}
      >
        {label}
      </span>
    </label>
  );
}
