"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

interface WpmChartProps {
  data: { date: string; wpm: number }[];
}

interface TooltipProps {
  active?: boolean;
  payload?: { value: number }[];
  label?: string;
}

function ChartTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        backgroundColor: "var(--color-bg-secondary)",
        border: "1px solid var(--color-border)",
        borderRadius: 8,
        padding: "8px 12px",
        fontSize: 12,
      }}
    >
      <p style={{ color: "var(--color-text-secondary)", marginBottom: 4 }}>
        {label}
      </p>
      <p style={{ color: "var(--color-accent)", fontWeight: 600 }}>
        {payload[0].value} wpm
      </p>
    </div>
  );
}

export function WpmChart({ data }: WpmChartProps) {
  if (data.length === 0) {
    return (
      <EmptyState message="No data yet. Complete some tests to see your WPM trend." />
    );
  }

  return (
    <div>
      <h3
        className="text-sm font-medium uppercase tracking-widest mb-4"
        style={{ color: "var(--color-text-secondary)" }}
      >
        wpm over time
      </h3>
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--color-border)"
              opacity={0.5}
            />
            <XAxis
              dataKey="date"
              tick={{ fill: "var(--color-text-secondary)", fontSize: 10 }}
              axisLine={{ stroke: "var(--color-border)" }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "var(--color-text-secondary)", fontSize: 10 }}
              axisLine={{ stroke: "var(--color-border)" }}
              tickLine={false}
              width={35}
            />
            <Tooltip content={<ChartTooltip />} />
            <Line
              type="monotone"
              dataKey="wpm"
              stroke="var(--color-accent)"
              strokeWidth={2}
              dot={{ r: 2, fill: "var(--color-accent)" }}
              activeDot={{ r: 4 }}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div
      className="h-52 flex items-center justify-center rounded-xl border border-dashed"
      style={{
        borderColor: "var(--color-border)",
        color: "var(--color-text-secondary)",
      }}
    >
      <p className="text-sm">{message}</p>
    </div>
  );
}
