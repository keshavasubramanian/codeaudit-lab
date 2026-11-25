import { ANSWER_KEY } from "../data/challenge";

export interface FlagMatches {
  /** Flagged lines that fall on each issue, in ANSWER_KEY order. */
  perIssue: number[][];
  /** Flagged lines that fall on none of the three issues. */
  unmatched: number[];
}

export function matchFlaggedLines(flagged: number[]): FlagMatches {
  const sorted = [...flagged].sort((a, b) => a - b);
  const perIssue = ANSWER_KEY.map((issue) => sorted.filter((n) => issue.lines.includes(n)));
  const unmatched = sorted.filter((n) => !ANSWER_KEY.some((issue) => issue.lines.includes(n)));
  return { perIssue, unmatched };
}

export function formatLines(lines: number[]): string {
  return lines.length === 1 ? `line ${lines[0]}` : `lines ${lines.join(", ")}`;
}
