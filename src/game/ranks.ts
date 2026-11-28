export const RANKS = [
  { minScore: 0, name: 'みならい農家' },
  { minScore: 100, name: 'いもほり農家' },
  { minScore: 500, name: 'いもほり職人' },
  { minScore: 1500, name: 'いもほり名人' },
  { minScore: 3000, name: 'いもほり仙人' },
  { minScore: 5000, name: 'いもほり神' },
] as const;

export type Rank = (typeof RANKS)[number];

export function getRank(score: number): Rank {
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (score >= RANKS[i].minScore) return RANKS[i];
  }
  return RANKS[0];
}
