export const RANKS = [
  { minScore: 0, name: 'みならい農家' },
  { minScore: 1000, name: 'いもほり農家' },
  { minScore: 5000, name: 'いもほり職人' },
  { minScore: 8000, name: 'いもほり名人' },
  { minScore: 9000, name: 'いもほり仙人' },
  { minScore: 10000, name: 'いもほり神' },
] as const;

export type Rank = (typeof RANKS)[number];

export function getRank(score: number): Rank {
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (score >= RANKS[i].minScore) return RANKS[i];
  }
  return RANKS[0];
}
