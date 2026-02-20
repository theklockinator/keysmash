"use client";

import { getRankTier, getRankLabel } from "@/lib/ranked/elo";

interface RankBadgeProps {
  elo: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

export function RankBadge({ elo, size = "md", showLabel = true }: RankBadgeProps) {
  const tier = getRankTier(elo);
  const label = getRankLabel(elo);

  const sizes = {
    sm: { badge: "w-6 h-6 text-[10px]", text: "text-xs" },
    md: { badge: "w-8 h-8 text-xs", text: "text-sm" },
    lg: { badge: "w-12 h-12 text-base", text: "text-lg" },
  };

  return (
    <div className="flex items-center gap-2">
      <div
        className={`${sizes[size].badge} rounded-lg flex items-center justify-center font-bold`}
        style={{
          backgroundColor: tier.color,
          color: "#000",
          opacity: 0.9,
        }}
      >
        {tier.name[0]}
        {tier.division > 0 && tier.division}
      </div>
      {showLabel && (
        <div>
          <span
            className={`${sizes[size].text} font-medium`}
            style={{ color: tier.color }}
          >
            {label}
          </span>
          <span
            className="text-xs ml-1.5"
            style={{ color: "var(--color-text-secondary)" }}
          >
            {elo}
          </span>
        </div>
      )}
    </div>
  );
}
