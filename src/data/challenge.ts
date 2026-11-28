import { bill } from "./challenges/bill";
import { grades } from "./challenges/grades";
import { rsvp } from "./challenges/rsvp";

export interface Hint {
  question: string;
}

export interface AnswerKeyIssue {
  id: string;
  title: string;
  affectedCode: string;
  explanation: string;
  fix: string;
  fixCode: string;
  /** 1-based line numbers in codeLines where the defect lives. */
  lines: number[];
}

export interface Challenge {
  /** Stored in the saved session and matched by run_checks() in src/lab/harness.py. */
  id: string;
  title: string;
  /** One or two sentences: who used an AI assistant to write what. */
  scenario: string;
  functionName: string;
  /** Description of the function's inputs; `backticks` mark code. */
  inputsNote: string;
  /** How many checks the harness runs for this challenge. */
  checkCount: number;
  /** The harness checks in the order run_checks() returns them (used for the prediction step). */
  checks: { id: string; label: string }[];
  codeLines: string[];
  requirements: string[];
  hints: Hint[];
  answerKey: AnswerKeyIssue[];
  correctedCode: string;
}

export const DEFAULT_CHALLENGE_ID = "rsvp";

export const CHALLENGES: Challenge[] = [rsvp, bill, grades];

/** Unknown ids (e.g. from an old or edited saved session) fall back to the first challenge. */
export function getChallenge(id: string | null | undefined): Challenge {
  return CHALLENGES.find((c) => c.id === id) ?? CHALLENGES[0];
}
