"use client";

interface TestHistoryEntry {
  id: string;
  mode: string;
  wpm: number;
  raw_wpm: number;
  accuracy: number;
  consistency: number;
  duration: number;
  created_at: string;
  config: { duration?: number; wordCount?: number };
}

interface TestHistoryProps {
  tests: TestHistoryEntry[];
}

export function TestHistory({ tests }: TestHistoryProps) {
  if (tests.length === 0) {
    return (
      <div
        className="py-12 text-center text-sm rounded-xl border border-dashed"
        style={{
          borderColor: "var(--color-border)",
          color: "var(--color-text-secondary)",
        }}
      >
        No test history yet.
      </div>
    );
  }

  return (
    <div>
      <h3
        className="text-sm font-medium uppercase tracking-widest mb-4"
        style={{ color: "var(--color-text-secondary)" }}
      >
        recent tests
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr style={{ color: "var(--color-text-secondary)" }}>
              <th className="text-left py-2 px-3 text-xs uppercase tracking-wide font-medium">wpm</th>
              <th className="text-left py-2 px-3 text-xs uppercase tracking-wide font-medium">raw</th>
              <th className="text-left py-2 px-3 text-xs uppercase tracking-wide font-medium">acc</th>
              <th className="text-left py-2 px-3 text-xs uppercase tracking-wide font-medium">cons</th>
              <th className="text-left py-2 px-3 text-xs uppercase tracking-wide font-medium">mode</th>
              <th className="text-left py-2 px-3 text-xs uppercase tracking-wide font-medium">date</th>
            </tr>
          </thead>
          <tbody>
            {tests.map((test) => (
              <tr
                key={test.id}
                className="border-t transition-colors hover:opacity-80"
                style={{ borderColor: "var(--color-border)" }}
              >
                <td className="py-2 px-3 font-mono tabular-nums" style={{ color: "var(--color-accent)" }}>
                  {test.wpm}
                </td>
                <td className="py-2 px-3 font-mono tabular-nums" style={{ color: "var(--color-text)" }}>
                  {test.raw_wpm}
                </td>
                <td className="py-2 px-3 font-mono tabular-nums" style={{ color: "var(--color-text)" }}>
                  {test.accuracy}%
                </td>
                <td className="py-2 px-3 font-mono tabular-nums" style={{ color: "var(--color-text)" }}>
                  {test.consistency}%
                </td>
                <td className="py-2 px-3" style={{ color: "var(--color-text-secondary)" }}>
                  {test.mode}{" "}
                  {test.config?.duration
                    ? `${test.config.duration}s`
                    : test.config?.wordCount
                    ? `${test.config.wordCount}w`
                    : ""}
                </td>
                <td className="py-2 px-3" style={{ color: "var(--color-text-secondary)" }}>
                  {formatDate(test.created_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
