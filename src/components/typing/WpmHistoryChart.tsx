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

interface WpmHistoryChartProps {
  wpmHistory: number[];
}

export function WpmHistoryChart({ wpmHistory }: WpmHistoryChartProps) {
  const data = wpmHistory.map((wpm, i) => ({ second: i + 1, wpm }));

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data}>
        <CartesianGrid
          strokeDasharray="3 3"
          stroke="var(--color-border)"
          opacity={0.5}
        />
        <XAxis
          dataKey="second"
          tick={{ fill: "var(--color-text-secondary)", fontSize: 11 }}
          axisLine={{ stroke: "var(--color-border)" }}
          tickLine={false}
          label={{
            value: "time (s)",
            position: "insideBottom",
            offset: -5,
            fill: "var(--color-text-secondary)",
            fontSize: 11,
          }}
        />
        <YAxis
          tick={{ fill: "var(--color-text-secondary)", fontSize: 11 }}
          axisLine={{ stroke: "var(--color-border)" }}
          tickLine={false}
          width={35}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "var(--color-bg-secondary)",
            border: "1px solid var(--color-border)",
            borderRadius: 8,
            color: "var(--color-text)",
            fontSize: 12,
          }}
          labelFormatter={(v) => `${v}s`}
        />
        <Line
          type="monotone"
          dataKey="wpm"
          stroke="var(--color-accent)"
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, fill: "var(--color-accent)" }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
