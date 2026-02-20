"use client";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

interface AccuracyChartProps {
  data: { date: string; accuracy: number }[];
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
        {payload[0].value}% accuracy
      </p>
    </div>
  );
}

export function AccuracyChart({ data }: AccuracyChartProps) {
  if (data.length === 0) return null;

  return (
    <div>
      <h3
        className="text-sm font-medium uppercase tracking-widest mb-4"
        style={{ color: "var(--color-text-secondary)" }}
      >
        accuracy over time
      </h3>
      <div className="h-44">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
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
              domain={[80, 100]}
              tick={{ fill: "var(--color-text-secondary)", fontSize: 10 }}
              axisLine={{ stroke: "var(--color-border)" }}
              tickLine={false}
              width={35}
            />
            <Tooltip content={<ChartTooltip />} />
            <Area
              type="monotone"
              dataKey="accuracy"
              stroke="var(--color-accent)"
              fill="var(--color-accent)"
              fillOpacity={0.1}
              strokeWidth={2}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
