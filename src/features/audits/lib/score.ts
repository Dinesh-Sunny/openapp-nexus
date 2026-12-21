// Reads a growth score against the peer average, in plain words.
export type ScoreBand = "behind" | "level" | "ahead";

export function scoreBand(score: number, peerAverage: number): ScoreBand {
  if (score < peerAverage - 5) return "behind";
  if (score > peerAverage + 5) return "ahead";
  return "level";
}

export const BAND_WORDS = {
  behind: "Behind similar businesses nearby",
  level: "About level with similar businesses nearby",
  ahead: "Ahead of similar businesses nearby",
} as const satisfies Record<ScoreBand, string>;
