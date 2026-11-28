import type { Challenge } from "../data/challenge";
import type { Prediction } from "../types";

export interface PredictionComparison {
  /** Expected to fail, and did. */
  hits: string[];
  /** Failed although the student didn't expect it. */
  surprises: string[];
  /** Expected to fail, but passed. */
  falseAlarms: string[];
}

/** Null until the student has made a prediction and the AI draft has been run once. */
export function comparePrediction(p: Prediction | null): PredictionComparison | null {
  if (!p || p.skipped || p.actualFail === null) return null;
  const expected = new Set(p.expectedFail);
  const actual = new Set(p.actualFail);
  return {
    hits: p.actualFail.filter((id) => expected.has(id)),
    surprises: p.actualFail.filter((id) => !expected.has(id)),
    falseAlarms: p.expectedFail.filter((id) => !actual.has(id)),
  };
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** One neutral sentence; deliberately no score. */
export function recapSentence(c: PredictionComparison): string {
  const total = c.hits.length + c.surprises.length;
  const parts = [`You predicted ${c.hits.length} of the ${total} checks that fail.`];
  if (c.surprises.length) parts.push(`${plural(c.surprises.length, "failure")} came as a surprise.`);
  if (c.falseAlarms.length) parts.push(`${plural(c.falseAlarms.length, "check")} you expected to fail passed.`);
  if (!c.surprises.length && !c.falseAlarms.length) parts.push("Nothing surprised you.");
  return parts.join(" ");
}

export function labelFor(challenge: Challenge, id: string): string {
  return challenge.checks.find((c) => c.id === id)?.label ?? id;
}

/** Lines for the copyable feedback summary. */
export function predictionSummary(p: Prediction | null, challenge: Challenge): string[] {
  if (!p) return ["Prediction before the first run (optional): not made"];
  if (p.skipped) return ["Prediction before the first run (optional): skipped"];
  const names = (ids: string[]) => (ids.length ? ids.map((id) => labelFor(challenge, id)).join("; ") : "none");
  const c = comparePrediction(p);
  if (!c) return [`Prediction before the first run (optional): expected to fail: ${names(p.expectedFail)} (AI draft not run yet)`];
  return [
    "Prediction before the first run (optional):",
    `  Expected to fail: ${names(p.expectedFail)}`,
    `  Actually failed: ${names(p.actualFail ?? [])}`,
    `  ${recapSentence(c)}`,
  ];
}
