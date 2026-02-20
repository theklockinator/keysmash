export interface EloResult {
  newRatingA: number;
  newRatingB: number;
  change: number;
}

const K_FACTOR = 32;

export function calculateElo(
  ratingA: number,
  ratingB: number,
  winner: "a" | "b" | "draw"
): EloResult {
  const expectedA = 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
  const expectedB = 1 - expectedA;

  let scoreA: number;
  let scoreB: number;

  if (winner === "a") {
    scoreA = 1;
    scoreB = 0;
  } else if (winner === "b") {
    scoreA = 0;
    scoreB = 1;
  } else {
    scoreA = 0.5;
    scoreB = 0.5;
  }

  const change = Math.round(K_FACTOR * (scoreA - expectedA));
  const newRatingA = Math.max(0, ratingA + change);
  const newRatingB = Math.max(0, ratingB - change);

  return { newRatingA, newRatingB, change: Math.abs(change) };
}

export interface RankTier {
  id: string;
  name: string;
  division: number;
  minElo: number;
  maxElo: number;
  color: string;
}

export const rankTiers: RankTier[] = [
  { id: "bronze-3", name: "Bronze", division: 3, minElo: 0, maxElo: 599, color: "#cd7f32" },
  { id: "bronze-2", name: "Bronze", division: 2, minElo: 600, maxElo: 699, color: "#cd7f32" },
  { id: "bronze-1", name: "Bronze", division: 1, minElo: 700, maxElo: 799, color: "#cd7f32" },
  { id: "silver-3", name: "Silver", division: 3, minElo: 800, maxElo: 899, color: "#c0c0c0" },
  { id: "silver-2", name: "Silver", division: 2, minElo: 900, maxElo: 999, color: "#c0c0c0" },
  { id: "silver-1", name: "Silver", division: 1, minElo: 1000, maxElo: 1099, color: "#c0c0c0" },
  { id: "gold-3", name: "Gold", division: 3, minElo: 1100, maxElo: 1199, color: "#ffd700" },
  { id: "gold-2", name: "Gold", division: 2, minElo: 1200, maxElo: 1299, color: "#ffd700" },
  { id: "gold-1", name: "Gold", division: 1, minElo: 1300, maxElo: 1399, color: "#ffd700" },
  { id: "platinum-3", name: "Platinum", division: 3, minElo: 1400, maxElo: 1499, color: "#00ccaa" },
  { id: "platinum-2", name: "Platinum", division: 2, minElo: 1500, maxElo: 1599, color: "#00ccaa" },
  { id: "platinum-1", name: "Platinum", division: 1, minElo: 1600, maxElo: 1699, color: "#00ccaa" },
  { id: "diamond-3", name: "Diamond", division: 3, minElo: 1700, maxElo: 1799, color: "#b9f2ff" },
  { id: "diamond-2", name: "Diamond", division: 2, minElo: 1800, maxElo: 1899, color: "#b9f2ff" },
  { id: "diamond-1", name: "Diamond", division: 1, minElo: 1900, maxElo: 1999, color: "#b9f2ff" },
  { id: "master", name: "Master", division: 0, minElo: 2000, maxElo: 2299, color: "#ff6b6b" },
  { id: "grandmaster", name: "Grandmaster", division: 0, minElo: 2300, maxElo: 99999, color: "#ff4500" },
];

export function getRankTier(elo: number): RankTier {
  for (let i = rankTiers.length - 1; i >= 0; i--) {
    if (elo >= rankTiers[i].minElo) return rankTiers[i];
  }
  return rankTiers[0];
}

export function getRankLabel(elo: number): string {
  const tier = getRankTier(elo);
  if (tier.division === 0) return tier.name;
  return `${tier.name} ${["", "I", "II", "III"][tier.division]}`;
}

export function softReset(elo: number): number {
  return Math.round(1000 + (elo - 1000) * 0.5);
}
