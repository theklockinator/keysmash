"use client";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";

export interface WpmSnapshot {
  time: number;
  myWpm: number;
  opponentWpm: number;
}

interface WpmCompareChartProps {
  data: WpmSnapshot[];
  myName: string;
  opponentName: string;
}

interface TooltipProps {
  active?: boolean;
  payload?: { value: number; dataKey: string; name: string; color: string }[];
  label?: number;
}

function CompareTooltip({ active, payload, label }: TooltipProps) {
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
      <p style={{ color: "var(--color-text-secondary)", marginBottom: 6 }}>
        {label}s
      </p>
      {payload.map((entry) => (
        <p key={entry.dataKey} style={{ color: entry.color, fontWeight: 600 }}>
          {entry.name}: {entry.value} wpm
        </p>
      ))}
    </div>
  );
}

export function WpmCompareChart({
  data,
  myName,
  opponentName,
}: WpmCompareChartProps) {
  if (data.length < 2) return null;

  return (
    <div
      className="w-full mt-6 rounded-xl p-4"
      style={{ backgroundColor: "var(--color-bg-secondary)" }}
    >
      <h4
        className="text-xs font-medium uppercase tracking-widest mb-3"
        style={{ color: "var(--color-text-secondary)" }}
      >
        wpm over match
      </h4>
      <div className="h-40">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--color-border)"
              opacity={0.5}
            />
            <XAxis
              dataKey="time"
              tick={{ fill: "var(--color-text-secondary)", fontSize: 10 }}
              axisLine={{ stroke: "var(--color-border)" }}
              tickLine={false}
              tickFormatter={(v) => `${v}s`}
              minTickGap={20}
            />
            <YAxis
              tick={{ fill: "var(--color-text-secondary)", fontSize: 10 }}
              axisLine={{ stroke: "var(--color-border)" }}
              tickLine={false}
              width={30}
            />
            <Tooltip content={<CompareTooltip />} />
            <Legend
              wrapperStyle={{ fontSize: 11, color: "var(--color-text-secondary)" }}
            />
            <Line
              type="monotone"
              dataKey="myWpm"
              name={myName}
              stroke="var(--color-accent)"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="opponentWpm"
              name={opponentName}
              stroke="var(--color-error)"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
