"use client";

interface KeyboardHeatmapProps {
  charErrors: Record<string, number>;
  maxErrors: number;
}

const rows = [
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
  ["a", "s", "d", "f", "g", "h", "j", "k", "l"],
  ["z", "x", "c", "v", "b", "n", "m"],
];

export function KeyboardHeatmap({ charErrors, maxErrors }: KeyboardHeatmapProps) {
  return (
    <div>
      <h3
        className="text-sm font-medium uppercase tracking-widest mb-4"
        style={{ color: "var(--color-text-secondary)" }}
      >
        error heatmap
      </h3>
      <div className="flex flex-col items-center gap-1.5">
        {rows.map((row, ri) => (
          <div
            key={ri}
            className="flex gap-1.5"
            style={{ marginLeft: ri * 16 }}
          >
            {row.map((key) => {
              const errors = charErrors[key] ?? 0;
              const intensity = maxErrors > 0 ? errors / maxErrors : 0;

              return (
                <div
                  key={key}
                  className="w-10 h-10 rounded-lg flex items-center justify-center text-xs font-mono relative transition-colors duration-200"
                  style={{
                    backgroundColor: intensity > 0
                      ? `color-mix(in srgb, var(--color-error) ${Math.round(intensity * 80 + 20)}%, var(--color-bg-secondary))`
                      : "var(--color-bg-secondary)",
                    color: intensity > 0.5
                      ? "var(--color-text)"
                      : "var(--color-text-secondary)",
                    border: `1px solid var(--color-border)`,
                  }}
                  title={`${key}: ${errors} errors`}
                >
                  {key}
                  {errors > 0 && (
                    <span
                      className="absolute -top-1 -right-1 text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center"
                      style={{
                        backgroundColor: "var(--color-error)",
                        color: "var(--color-bg)",
                      }}
                    >
                      {errors}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
